"""Check both freight sprites in motion, with cargo and on the empty return."""
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

from founding import acknowledge_party, found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check_dock(page, touch=False):
    # Compare both bays in the existing plan, then pay and follow the first delivery.
    page.evaluate("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity,0,112350)
        state.money=10000
        updateUI(true)
    }""")

    def click(selector):
        item = page.locator(selector)
        item.tap() if touch else item.click()

    click('#planToggle')
    if not page.evaluate('floorPlan.catalogue'):
        click('#catalogue [data-edit=palette]')
    click('#catalogue [data-category=cargo]')
    click('#catalogue [data-plan=dock]')
    x, y = page.evaluate("""()=>{
        focusPlan([6.5,10.5,0],1.2)
        projectCamera()
        render(state)
        const [u,v]=iso(6.5,10.5),r=world.getBoundingClientRect()
        return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
    }""")
    if touch:
        page.touchscreen.tap(x, y)
    else:
        page.mouse.click(x, y)

    assert page.evaluate('floorPlan.result.cost===100&&!floorPlan.result.issue')
    click('#planner [data-edit=compare]')
    page.wait_for_function('floorPlan.compare.includes("Probefahrt")')

    assert page.evaluate('state.money===10000&&floorPlan.compare.includes("9,00")')
    click('#planner [data-edit=order]')
    assert page.evaluate('!floorPlan&&state.money===9900')
    result = page.evaluate("""()=>{
        let s=state
        const seen=new Set()
        for(let i=0;i<6000;i++){
            tick(s,step/secondsPerDay,false)
            const p=liftPosition(s)
            const phase=s.lift.rolling?'roll':p.pitch>.1?'incline':s.lift.withdraw?'empty':''
            if(phase&&!seen.has(phase)){
                state=s=deserialize(serialize(s))
                seen.add(phase)
                render(s)

                // Changing the next assignment must leave the active trip on its incline.
                if(phase==='incline'){
                    const dock=s.objects.find(o=>o.type==='dock'&&o.x===6)
                    const mode=dock.mode,draw=dispatchSlope
                    let slope=false
                    try{
                        dock.mode='Eingang'
                        dispatchSlope=()=>{slope=true}
                        paintPaving(s,dock)
                    }finally{dispatchSlope=draw;dock.mode=mode}
                    if(!slope)throw Error('Missing ramp under the lift')
                }
            }
            if(s.delivered&&seen.size===3&&!s.lift.withdraw)break
        }
        const body=shipmentBody(shippingPosition(s))
        return [s.delivered,Array.from(seen),body.y-body.d,body.y+body.d,s.lift.blocked]
    }""")
    assert result == [6, ['roll', 'incline', 'empty'], 10.5, 14, None], result



def check_loading(page):
    # Keep the pointer over the loading bay while the quantities change under it.
    point = page.evaluate("""()=>{
        state=startShift(state.identity)
        const {x,y}=shippingPosition(state),[u,v]=iso(x,y)
        Object.assign(camera,{u,v:v-35,zoom:1.5})
        render(state)
        return {x:camera.width/2,y:camera.height/2}
    }""")
    page.locator('#world').hover(position=point)
    tip = page.locator('#tip')
    expect(tip).to_contain_text('0 / 48 geladen')
    expect(tip).to_contain_text('Blechdosen')
    expect(tip).to_contain_text('0 / 120')
    page.evaluate('state.delivered=24;holidayDelivery(state);render(state);updateUI(true)')
    acknowledge_party(page)
    page.locator('#world').hover(position=point)
    expect(tip).to_contain_text('24 / 48 geladen')
    expect(tip).to_contain_text('24 / 120')
    expect(tip).to_contain_text('Abfahrt – Weihnachts-Eilauftrag')
    page.evaluate('state.time+=3;render(state);updateUI(true)')
    expect(tip).to_contain_text('0 / 48 geladen')
    expect(tip).to_contain_text('24 / 120')
    page.evaluate('state.delivered=36;render(state);updateUI(true)')
    expect(tip).to_contain_text('12 / 48 geladen')
    expect(tip).to_contain_text('36 / 120')
    expect(tip.locator('.truck-reason')).to_have_count(0)

    # A full truck can leave before the contract is complete.
    page.evaluate('state.delivered=72;collectGoods(state);render(state);updateUI(true)')
    expect(tip).to_contain_text('48 / 48 geladen')
    expect(tip).to_contain_text('72 / 120')
    expect(tip).to_contain_text('Abfahrt – Lkw voll')
    assert page.evaluate('state.accounts.length===1 && state.accounts[0].instalment')

    # The outgoing lorry keeps its own completed lot even after the job has been cleared.
    page.evaluate('state.time+=3;state.delivered=120;completeShipment(state);render(state);updateUI(true)')

    # This delivery can also win market leadership. Return to the same truck after the toast.
    acknowledge_party(page)
    page.locator('#world').hover(position=point)
    expect(tip).to_be_visible()
    expect(tip).to_contain_text('48 / 48 geladen')
    expect(tip).to_contain_text('120 / 120')
    expect(tip).to_contain_text('Abfahrt – Blechdosen vollständig')
    page.evaluate('state.time+=3;render(state);updateUI(true)')
    expect(tip).to_be_visible()
    expect(tip).to_contain_text('Kein Auftrag')

    # A missed December pickup still requires all 120 units, spread across three trucks.
    page.evaluate('state=startShift(state.identity);state.month=2;holidayDelivery(state);render(state);updateUI(true)')
    expect(tip).to_contain_text('0 / 120')
    page.evaluate('state.delivered=48;collectGoods(state);state.time+=3;state.delivered=96;collectGoods(state);state.time+=3')
    page.evaluate('state.delivered=120;completeShipment(state);render(state);updateUI(true)')
    acknowledge_party(page)
    page.locator('#world').hover(position=point)
    expect(tip).to_contain_text('24 / 48 geladen')
    expect(tip).to_contain_text('120 / 120')
    expect(tip).to_contain_text('Abfahrt – Blechdosen vollständig')

    # At the side gate use the same loading stage as the painted cargo.
    page.evaluate("""()=>{
        state.freight=[{line:2,customer:'Großhandel',product:1,qty:24,elapsed:4.5}]
        const {x,y}=pickupPosition(state),[u,v]=iso(x,y)
        Object.assign(camera,{u,v:v-35})
        render(state)
        updateUI(true)
    }""")
    expect(tip).to_contain_text('Linie 2 · Großhandel')
    expect(tip).to_contain_text('12 von 24 Werkzeugkästen verladen.')


def check_mixed(page, touch=False):
    # Two real orders at one dock. Keep the product icons and the shipper in view at both zoom levels.
    point = page.evaluate("""()=>{
        const s=state=startShift(state.identity)
        s.month=42
        s.time=42*MONTH
        s.network.holiday='verpasst'
        Object.assign(s.job,{name:'Kaufhaus Soll & Haben',qty:60,due:44})
        s.delivered=24
        s.skills.push(1)
        const machine=installBuilding(s,footprint('finish-metal',8,8,0))
        const bench=installBuilding(s,footprint('bench',9,5,0))
        if(!commission(s,machine,bench,1)) throw Error('missing second line')
        const l=s.lines[0]
        startSideOrder(s,l,{...s.contracts[1],name:'Versandhaus Eil & Weile',qty:48,due:42})
        l.remaining=42
        l.truckReady=6
        const {x,y}=shippingPosition(s),[u,v]=iso(x,y)
        Object.assign(camera,{u,v:v-35,zoom:1.55})
        render(s)
        updateUI(true)
        return {x:camera.width/2,y:camera.height/2}
    }""")
    world = page.locator('#world')
    if touch:
        world.tap(position=point)
    else:
        world.hover(position=point)
    tip = page.locator('#win-vehicle .order-truck' if touch else '#tip')
    expect(tip).to_contain_text('Sammelladung')
    expect(tip).to_contain_text('30 / 48 geladen')
    expect(tip).to_contain_text('Kaufhaus Soll & Haben')
    expect(tip).to_contain_text('Versandhaus Eil & Weile')
    expect(tip.locator('.truck-reason')).to_have_count(0)
    expect(tip.locator('img')).to_have_count(2)
    assert page.evaluate("truckCases(truckCargo(state,5)).join()") == "0,0,0,0,0,1"
    for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        page.evaluate('code=>{setLanguage(code);render(state);updateUI(true)}', language)
        assert tip.evaluate("el=>el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().right<=innerWidth")
        assert ('Sammelladung' in tip.inner_text()) == (language == 'de')
    page.evaluate("""()=>{
        state.delivered=36
        state.lines[0].remaining=36
        state.lines[0].truckReady=12
        collectGoods(state)
        state=deserialize(serialize(state))
        camera.zoom=.88
        render(state)
        updateUI(true)
    }""")
    expect(tip).to_contain_text('Abfahrt – Lkw voll')
    expect(tip).to_contain_text('36 / 60')
    expect(tip).to_contain_text('12 / 48')
    assert page.evaluate("truckCases(truckCargo(state,0)).join()") == "0,0,0,0,0,0,0,1,1"
    page.evaluate("""()=>{
        state.time+=3
        state.delivered=60
        state.lines[0].remaining=30
        state.lines[0].truckReady=18
        completeShipment(state)
        render(state)
        updateUI(true)
    }""")
    acknowledge_party(page)
    if not touch:
        world.hover(position=point)
    expect(tip).to_contain_text('30 / 48 geladen')
    expect(tip).to_contain_text('Abfahrt – Blechdosen vollständig')
    expect(tip).to_contain_text('18 / 48')
    expect(tip.locator('.truck-done')).to_have_count(1)
    if not touch:
        world.click(position=point)
    orders = page.locator('#win-vehicle [data-action="panel:order"]')
    (orders.tap if touch else orders.click)()
    expect(page.locator('#win-order')).to_be_visible()
    expect(page.locator('#orderRows')).to_contain_text('Werkzeugkästen')
    slip = page.locator('#orderRows .order-slip').filter(has_text='Werkzeugkästen')
    (slip.tap if touch else slip.click)()
    progress = page.locator('#orderRows .order-load:visible')
    expect(progress).to_contain_text('Schon abgefahren')
    expect(progress).to_contain_text('12 Stück')
    expect(progress).to_contain_text('Auf diesem Lkw')
    expect(progress).to_contain_text('6 Stück')
    close = page.locator('#win-order .title [data-action=close]')
    (close.tap if touch else close.click)()
    vehicle_close = page.locator('#win-vehicle .title [data-action=close]')
    (vehicle_close.tap if touch else vehicle_close.click)()


def check_motor_art(page):
    # Compare alpha silhouettes so that a paint swap can never pass as a new model.
    page.evaluate("""() => {
        const years=Array.from({length:9},(_,i)=>1950+i*10),history=new Map()
        function compare(pixels,area,others,detail) {
            for(const other of others) {
                let changed=0
                for(let i=3;i<pixels.length;i+=4) if((pixels[i]>150)!==(other[i]>150)) changed++
                if(changed<area*.07) throw Error('Only the paint changed '+detail+' '+(changed/area))
            }
            others.push(pixels)
        }
        for(const year of years) for(const key of ['lift','fleet','truck']) {
            const shapes=[]
            for(const size of [0,1,2]) {
                const picture=document.createElement('div')
                picture.innerHTML=motorPicture(state,key,{year,size})
                paintBusinessArt(picture)
                const canvas=picture.firstChild,{width,height}=canvas
                const pixels=canvas.getContext('2d').getImageData(0,0,width,height).data
                let area=0,clipped=0
                for(let i=3;i<pixels.length;i+=4) if(pixels[i]>150) {
                    area++
                    if(i<width*4||i>pixels.length-width*4||i%(width*4)===3||i%(width*4)===width*4-1) clipped++
                }
                const detail=[key,year,size,area,clipped].join(' ')
                if(area<5000||clipped) throw Error('Missing or clipped model '+detail)
                compare(pixels,area,shapes,detail)
                const id=key+size
                if(!history.has(id)) history.set(id,[])
                if(key!=='lift'||(year-1950)%20===0) compare(pixels,area,history.get(id),detail)
            }
        }

        // Compare parked lorries against their actual click target and the space reserved in traffic.
        state=startShift(state.identity)
        const dock=shippingPosition(state),[u,v]=iso(dock.x,dock.y),body=shipmentBody(dock)
        Object.assign(camera,{u,v,zoom:1.5})
        render(state)
        const target=hits.find(h=>h.id==='order'&&h.manifest)
        if(!target) throw Error('Missing shipping truck')
        const original=ctx,canvas=document.createElement('canvas')
        canvas.width=canvas.height=600
        setup(canvas.getContext('2d',{willReadFrequently:true}))
        try {
            // Validate every hub, including the steering axle ahead of a rear tandem.
            function roadSlope(frame,detail) {
                const hubs=frame.axles.map(([x,y])=>matrix.transformPoint({x,y}))
                const left=hubs[0],right=hubs.at(-1)
                const slope=(right.y-left.y)/(right.x-left.x)
                for(const hub of hubs) {
                    if(Math.abs(Math.abs(slope)-Math.tan(Math.PI/6))>.00001||
                       Math.abs(hub.y-left.y-slope*(hub.x-left.x))>.001)
                        throw Error('Hub outside 30 degree road axis '+detail)
                }
                return slope
            }

            // Both the painted rim and the footprint used for the load must follow the roads.
            function checkBed(frame,deck,detail,rail=frame.rail) {
                const slope=roadSlope(frame,detail)
                function edge(x,y,a,b,expected) {
                    const start=matrix.transformPoint({x,y}),end=matrix.transformPoint({x:a,y:b})
                    const actual=(end.y-start.y)/(end.x-start.x)
                    if(!Number.isFinite(actual)||Math.abs(actual-expected)>.00001)
                        throw Error('Bed outside 30 degree road axis '+detail)
                }
                if(deck) {
                    const [x,y,a,b,c,d]=deck
                    edge(x,y,a,b,-slope)
                    edge(x,y,c,d,slope)
                }
                if(rail) {
                    const [x,y,a,b,c,d]=rail
                    edge(x,y,a,b,slope)
                    if(rail.length===6) edge(a,b,c,d,-slope)
                }
                return slope
            }
            let matrix,dropSides
            const paint=ctx.drawImage.bind(ctx)
            ctx.drawImage=(img,...args)=>{
                if(!matrix) matrix=ctx.getTransform()
                if(img===assets.bordwaende) dropSides++
                paint(img,...args)
            }
            // The estate cars use the same axle projection in both directions and at either zoom.
            const views=new Set()
            for(const vintage of years) for(const zoom of [.75,1.4]) {
                for(const pose of [{vx:1},{vx:-1},{vy:1},{vy:-1},{turn:1},{turn:-1}]) {
                    const t={vintage,type:0,qty:6,material:0,returning:zoom<1}
                    const frame=freightFrame(t,pose)
                    matrix=null
                    ctx.resetTransform()
                    ctx.clearRect(0,0,600,600)
                    ctx.translate(300,300)
                    ctx.scale(zoom,zoom)
                    local(0,0,()=>worksTruck(t,pose,frame))
                    if(!matrix||!frame.estate) throw Error('Missing estate car '+vintage)
                    if(!pose.turn&&roadSlope(frame,vintage)*(pose.vy?-1:1)<=0) throw Error('Wrong estate axis')
                    views.add([frame.estate,...frame.crop].join('/'))
                }
            }
            if(views.size!==36) throw Error('Missing decade or view')
            const bumpers={
                1950:[[122,530],[168,600],[540,906]],1960:[[496,708],[485,678],[874,1142]],
                1970:[[906,1138],[457,655],[845,1127]],1980:[[75,338],[441,665],[842,1151]],
                1990:[[109,340],[587,909],[547,891]],2000:[[905,1160],[442,666],[824,1139]],
                2010:[[82,335],[426,656],[817,1141]],2020:[[486,727],[471,675],[876,1160]],
                2030:[[904,1170],[465,686],[868,1132]]
            }
            for(const size of [2,1,0]) for(const year of years) {
                const model={size,year},detail=[size,year].join(' ')
                matrix=null
                ctx.resetTransform()
                ctx.clearRect(0,0,600,600)
                ctx.translate(300,300)
                const n=motorLoad('truck',model)
                freightTruck(0,0,290,year,{n,id:0,total:n},model)
                const {frame,deck,rail}=shippingDeck(model)
                if(checkBed(frame,deck,detail,rail)>=0) throw Error('Reversed loading bay '+detail)
                // Front and rear bumper centres in the painted views, measured on the road axis.
                const [tail,nose]=bumpers[year][size]
                const longitudinal=x=>Math.abs(matrix.transformPoint({x,y:0}).x-300)/dx
                const [left,near,right,far]=deck
                const rear=matrix.transformPoint({x:(left+right)/2,y:(near+far)/2})
                if(Math.abs(rear.y-300+(rear.x-300)*dy/dx+truckDeckHeight(model)*unit)>.001)
                    throw Error('Crane hook misses truck bed '+detail)
                if(Math.max(longitudinal(nose),longitudinal(tail))>body.d||Math.abs(matrix.a)*(right-left)>2*body.w*dx)
                    throw Error('Truck larger than its traffic reservation '+detail)
                const rgba=ctx.getImageData(0,0,600,600).data
                for(let i=3;i<rgba.length;i+=4) if(rgba[i]>150) {
                    const j=(i-3)/4,x=u+j%600-300,y=v+Math.floor(j/600)-300
                    if(x<target.u||x>target.u+target.w||y<target.v||y>target.v+target.h)
                        throw Error('Shipping truck outside click target '+detail)
                }

                // Compare the same parked load under direct crane, relay and forklift access.
                const s={...state,motorPool:{truck:model}}
                const load={n:12,id:0,total:n,items:[{product:0,now:12}]}
                function gate(hoist,down,progress=.82) {
                    s.lift={...state.lift,progress,hoist}
                    ctx.clearRect(-300,-300,600,600)
                    dropSides=0
                    outgoingVehicle(s,0,0,load,false)
                    if(dropSides!==Number(down)) throw Error('Wrong drop side '+[detail,hoist,down])
                    return ctx.getImageData(180,180,240,200).data
                }
                const up=gate('direct',false),relay=gate('relay',false),down=gate(undefined,true)
                let changed=0
                for(let i=0;i<down.length;i+=4) {
                    if(up[i]!==relay[i]) throw Error('Relay changed the truck '+detail)
                    if(Math.abs(up[i]-down[i])+Math.abs(up[i+1]-down[i+1])>32) changed++
                }
                if(changed<350) throw Error('Drop side obscured '+detail)
                if(year===1950&&!size) {
                    // Sample the painted panel above and below the hinge, excluding the cab.
                    const {rail,span}=shippingDeck(model),[x,y,a,b]=rail
                    function turquoise(view,offset) {
                        let found=0
                        for(let j=2;j<18;j++) for(let h=5;h<=8;h++) {
                            const p=matrix.transformPoint({x:x+(a-x)*j/20,y:y+(b-y)*j/20+(offset+h)*fleetSheets[0].width/span})
                            const i=4*((Math.floor(p.y)-180)*240+Math.floor(p.x)-180)
                            if(view[i+1]>view[i]+30&&view[i+2]>view[i]+30) found++
                        }
                        return found
                    }
                    const raised=turquoise(up,0),lowered=turquoise(down,13)
                    if(raised<32||lowered<32) throw Error('Lost turquoise drop side '+[raised,lowered])
                }
                gate(undefined,true,0)

                // Only the forklift needs the tailgate as a bridge. Both berths face the same way.
                const ramp={...footprint('dock',6,10,0),rear:true},portal=craneSite()
                s.objects=state.objects.concat(ramp,portal,dockRoads(s,ramp))
                for(const berth of [portal,ramp]) {
                    s.lift={...state.lift,targetDock:berth.x,progress:.82,hoist:berth===portal?'direct':undefined}
                    ctx.clearRect(-300,-300,600,600)
                    outgoingVehicle(s,0,rearLength/2,load,false)
                    const actual=ctx.getImageData(120,140,360,280).data
                    ctx.clearRect(-300,-300,600,600)
                    freightTruck(0,0,290,year,load,model,false,{open:berth===ramp})
                    const expected=ctx.getImageData(120,140,360,280).data
                    if(actual.some((v,i)=>v!==expected[i])) throw Error('Wrong tailgate '+berth.type+' '+detail)
                }
                s.shipment={...load,departed:s.time,motor:model}
                gate(undefined,false,0)
            }

            // Watch the painted roof and the side of the beam as the first load crosses the cab.
            const portal=craneSite()
            const crane={...state,objects:state.objects.concat(portal),motorPool:{truck:{size:2,year:1970}}}
            function suspended(progress) {
                crane.lift={...state.lift,load:6,progress,targetDock:portal.x,hoist:'direct'}
                ctx.setTransform(2,0,0,2,310,320)
                ctx.clearRect(-180,-190,360,540)
                rollerGantry(crane,portal,'rear')
                outgoingVehicle(crane,1.5,rearStop-portal.y+rearLength/2,{id:0,n:0},false)
                rollerGantry(crane,portal,'front')
                const sample=(x,y)=>ctx.getImageData(x,y,12,8).data
                return [sample(122,414),sample(164,275),sample(166,366)]
            }
            const parked=suspended(.42),crossing=suspended(.86)
            const changed=k=>parked[k].some((v,i)=>Math.abs(v-crossing[k][i])>15)
            if(!changed(2)) throw Error('Missing suspended load')
            if(changed(0)) throw Error('Pallet obscured cab')
            if(changed(1)) throw Error('Trolley obscured beam')

            // Both receiving lanes reverse on the same axis. Compare the visible cab and side with the empty return.
            for(const vintage of years) for(const eastGate of [false,true]) {
                const month=releaseMonth(vintage,11),time=month*MONTH+10
                const order={qty:120,product:0,vendor:0,ordered:time-8,arrives:time+.8}
                const s={...state,eastGate,month,time,lastReceipt:time,unloadYear:vintage}
                const [u,v]=iso(...receivingBay(null,s).slice(0,2)),zoom=eastGate?1.6:.85
                Object.assign(camera,{u,v,zoom})
                projectCamera()
                function receipt(purchase) {
                    s.purchase=purchase
                    matrix=null
                    ctx.resetTransform()
                    ctx.clearRect(0,0,600,600)
                    ctx.setTransform(zoom,0,0,zoom,300-u*zoom,300-v*zoom)
                    receiving(s,(_,draw)=>draw(),()=>1)
                    return ctx.getImageData(0,0,600,600).data
                }
                const detail=[vintage,eastGate].join(' ')
                const {frame,deck,rail}=shippingDeck({year:vintage,size:1})
                const empty=receipt(null),loaded=receipt(order)
                if(!matrix||checkBed(frame,deck,detail,rail)>=0) throw Error('Wrong receiving axis '+detail)
                let changed=0
                for(let i=0;i<loaded.length;i+=4) if(Math.abs(loaded[i]-empty[i])>30) changed++
                if(changed<250*zoom*zoom) throw Error('Missing supplier cargo '+detail)
                const rim=i=>matrix.transformPoint({x:rail[i],y:rail[i+1]})
                for(let i=0;i<rail.length-2;i+=2) {
                    const a=rim(i),b=rim(i+2),w=b.x-a.x,h=b.y-a.y
                    const inward=3*zoom/Math.hypot(w,h)
                    for(let j=1;j<10;j++) {
                        const x=Math.floor(a.x+w*j/10+h*inward),y=Math.floor(a.y+h*j/10-w*inward)
                        const p=4*(x+600*y)
                        if(Math.abs(loaded[p]-empty[p])+Math.abs(loaded[p+1]-empty[p+1])>32)
                            throw Error('Load painted over cab or side '+[detail,i,j])
                    }
                }
            }
            Object.assign(camera,{u,v,zoom:1.5})
            projectCamera()

            // Measure the gold visor itself. The 1970 cab used to sit at 11 degrees
            // even with both axles correctly aligned to the loading bay.
            ctx.resetTransform()
            ctx.clearRect(0,0,600,600)
            ctx.setTransform(2,0,0,2,300,300)
            freightTruck(0,0,290,1970,{n:0},{year:1970,size:2})
            function visor(x) {
                const pixels=ctx.getImageData(x,100,1,150).data
                let sum=0,count=0
                for(let i=0;i<pixels.length;i+=4) {
                    const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
                    if(r>160&&g>122&&g-b>56&&r-b>72&&pixels[i+3]>190) {
                        sum+=i/4
                        count++
                    }
                }
                if(count<6) throw Error('Missing painted visor at '+x)
                return sum/count
            }
            const rise=visor(232)-visor(152)
            if(Math.abs(rise-80*dy/dx)>3) throw Error('Cab outside 30 degree road axis '+rise)

            // Both night lights must land on the painted red lenses, even on the mirrored road.
            for(const [year,series] of Object.entries(truckSeries)) for(const [size,{rear}] of series.fleet.entries()) {
                const t={type:1,qty:0,offset:0,motor:{size,year:+year}}
                for(const pose of [{vx:-1},{vy:-1}]) {
                    const zoom=3*(size===1?.9:1)
                    function lenses(night) {
                        ctx.resetTransform()
                        ctx.clearRect(0,0,600,600)
                        ctx.setTransform(3,0,0,3,300,300)
                        local(0,0,()=>worksTruck(t,pose,rear,night))
                        return [0,2].map(i=>{
                            const x=300+(pose.vy?-1:1)*zoom*rear.lamps[i],y=300+zoom*rear.lamps[i+1]
                            return ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data
                        })
                    }
                    const day=lenses(0),night=lenses(1)
                    for(const [i,[r,g,b]] of day.entries()) {
                        if(r<100||r-g<35||r-b<35||night[i][0]<240)
                            throw Error('Tail light misses its lens '+[year,size,i,r,g,b,night[i][0]])
                    }
                }
            }

            // Read the full painted vehicle and its margins. WebKit occasionally
            // rounds a handful of edge channels differently on identical empty runs.
            function checkEmpty(pixels,unloaded,detail) {
                let noise=0
                for(let i=0;i<pixels.length;i++) if(pixels[i]!==unloaded[i]) {
                    if(Math.abs(pixels[i]-unloaded[i])>4||++noise>64)
                        throw Error('Return carrying goods '+detail+' at '+i+' '+pixels[i]+' vs '+unloaded[i])
                }
            }
            for(const zoom of [.65,1.8]) for(const size of [0,1,2]) for(const year of years) {
                const motor={year,size}
                const half=Math.ceil(zoom*130),above=Math.ceil(zoom*155),below=Math.ceil(zoom*80)
                for(const [leg,offset] of [[0,.3],[1,6],[1,.25],[1,-.8],[2,.3]]) {
                    const frames=new Set()
                    let unloaded
                    for(const returning of [false,true]) for(const fraction of [0,.5,1]) {
                        const t={type:1,from:returning?0:1,to:returning?1:0,material:0,motor,offset,leg,returning,wait:0}
                        if(offset<0) t.offset+=tripPose(t).length
                        t.qty=tripLimit(t)*fraction
                        const pose=tripPose(t),frame=freightFrame(t,pose),[x,y]=iso(pose.x,pose.y)
                        const detail=JSON.stringify({year,leg,offset,size,zoom,returning,fraction})
                        matrix=null
                        ctx.resetTransform()
                        ctx.clearRect(0,0,600,600)
                        ctx.setTransform(zoom,0,0,zoom,300-zoom*x,370-zoom*y)
                        hits.length=0
                        const paintLot=materialLot
                        let lots=0
                        materialLot=id=>{lots++;paintLot(id)}
                        try {freightCar(state,t,pose)} finally {materialLot=paintLot}
                        if((returning||!fraction)&&lots) throw Error('Painted cargo on empty run '+detail)
                        if(!returning&&fraction&&frame.bed&&lots!==Math.ceil(fraction*frame.bed.length))
                            throw Error('Missing cargo on open truck '+detail)
                        const next={...t}
                        drive(state,next,.05)
                        const dest=tripPose(next),[a,b]=iso(dest.x,dest.y)
                        if(pose.turn) {
                            if(pose.turn>0?Math.abs(b-y)>.001||a>=x:Math.abs(a-x)>.001||b>=y)
                                throw Error('Turn crossed road '+detail)
                        } else {
                            const slope=checkBed(frame,frame.deck,detail)
                            if(Math.abs(Math.abs(slope)-dy/dx)>.00001||Math.abs((a-x)*slope-(b-y))>.001)
                                throw Error('Wheelbase crossed road '+detail)
                        }
                        if(!hits.some(h=>h.trip===t&&x>=h.u&&x<=h.u+h.w&&y-20>=h.v&&y-20<=h.v+h.h))
                            throw Error('Missing truck target '+detail)
                        const rgba=ctx.getImageData(300-half,370-above,2*half,above+below).data
                        if(returning) checkEmpty(rgba,unloaded,detail)
                        else {
                            if(!fraction) unloaded=rgba
                            const pixels=new Uint32Array(rgba.buffer)
                            let hash=0
                            for(let i=0;i<pixels.length;i++) hash=Math.imul(31,hash)+pixels[i]|0
                            frames.add(hash)
                        }
                    }
                    if(frames.size!==3) throw Error('Wrong load or return view '+[leg,offset,size,zoom,frames.size])
                }
            }
        } finally {setup(original)}
    }""")


def check_motors(page, touch=False):
    # The calendar moves ahead, the inherited fleet stays in the founding decade.
    page.evaluate("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        tick(s,step/secondsPerDay,true)
        s.month=releaseMonth(1995,6)
        s.time=s.month*MONTH+5
        s.job.due=s.month+3
        s.network.holiday='verpasst'
        s.purchase=null
        s.money=9000
        const supplier=plantAt(s,1)
        tradeShares(s,supplier,51)
        supplier.stock[0]=84
        updateUI(true)
        render(s)
    }""")
    acknowledge_party(page, touch=touch)

    def click(selector):
        item = page.locator(selector)
        (item.tap if touch else item.click)(timeout=8000)

    def upgrade(kind, size):
        host = '#win-shipping'
        click(f'{host} [data-action="motorOpen:{kind}"]')
        offer = page.locator(host + ' .motor-offer')
        expect(offer).to_contain_text('Im Einsatz 1950')
        expect(offer).to_contain_text('Modell 1990')
        assert page.locator(host + ' [data-action^="motor"]').evaluate_all("bs=>bs.every(b=>buttonHelp(b))")
        click(f'{host} [data-action="motorSize:{kind}/{size}"]')
        cost, start = page.evaluate('([k,i])=>[motorQuote(state,k,i).cost,state.money]', [kind, size])
        assert offer.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        purchase = host + ' [data-action^="motorBuy:"]'
        expect(page.locator(purchase)).to_contain_text(f'Kaufen · {cost} M')
        click(purchase)
        expect(page.locator(purchase)).to_be_disabled()
        expect(offer).to_contain_text('Im Einsatz 1990')
        balance = page.evaluate('state.money')
        assert round(balance * 100) == round(start * 100) - cost * 100
        click(f'{host} [data-action="motorOpen:{kind}"]')

    def open_routes():
        click('#desk-production')
        click('[data-destination=fleet]')

    def compare(trips, buy=False):
        click('#desk-production')
        click('[data-destination=garage]')
        click('#win-garage [data-action="inspectMotor:2"]')
        click('#win-vehicle [data-action="vehicleTab:1"]')
        offer = page.locator('#win-vehicle')
        expect(offer).to_contain_text(trips)
        expect(offer).to_contain_text('1950')
        expect(offer).to_contain_text('1990')
        assert offer.locator('.content').evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        assert offer.locator('button').evaluate_all("bs=>bs.every(b=>buttonHelp(b))")
        if buy:
            cost, start = page.evaluate('[motorQuote(state,"fleet",1).cost,state.money]')
            purchase = '#win-vehicle [data-action^="fleetBuy:"]'
            expect(page.locator(purchase)).to_contain_text(f'Kaufen · {cost} M')
            click(purchase)
            assert round(page.evaluate('state.money') * 100) == round(start * 100) - cost * 100
            expect(offer).to_contain_text('1990')
            click('#win-vehicle [data-action="vehicleTab:1"]')
            click('#win-vehicle [data-action="fleetClass:2"]')
            expect(page.locator(purchase)).to_be_disabled()
        else:
            expect(offer).to_contain_text('Ladegrenze · 24')
        click('#win-vehicle [data-action=close]')
        click('#win-garage [data-action=close]')

    # Buying and selling a separate estate car must leave the fleet list open.
    click('#desk-production')
    click('[data-destination=garage]')
    click('#win-garage [data-action="inspectMotor:lift"]')
    expect(page.locator('#win-vehicle')).not_to_contain_text('Blechdosen')
    click('#win-vehicle [data-action=close]')
    click('#win-garage [data-action="panel:vehicleShop"]')
    click('#win-vehicleShop [data-action="fleetClass:0"]')
    # Switching the foreground window must preserve both title bars and the selected model.
    for name in ('garage', 'vehicleShop'):
        click(f'#win-{name} .title span')
        page.wait_for_function("id=>panels.lastElementChild.id==='win-'+id", arg=name)
        for peer in ('garage', 'vehicleShop'):
            expect(page.locator(f'#win-{peer} .title')).to_be_visible()
    before = page.evaluate('state.money')
    click('#win-vehicleShop [data-action^="fleetBuy:"]')
    assert page.evaluate('state.money') == before - 75
    click('#win-garage [data-action="inspectMotor:3"]')
    click('#win-vehicle [data-action="vehicleTab:1"]')
    click('#win-vehicle [data-action^="fleetSale:"]')
    click('#win-vehicle [data-action=fleetCancel]')
    assert page.evaluate('state.network.fleet.cars.length') == 3
    click('#win-vehicle [data-action^="fleetSale:"]')
    click('#win-vehicle [data-action^="fleetSell:"]')
    assert page.evaluate('state.money') == before
    click('#win-garage [data-action=close]')

    open_routes()
    click('#win-fleet [data-action=newRoute]')
    assert page.evaluate("$('#win-routeEdit').schedule.interval===1")
    if page.evaluate('fromSite===0'):
        click('#win-routeEdit [data-action="routeField:from"]')
        click('#win-routeEdit [data-action="from:1"]')
    click('#win-routeEdit [data-fold=service] summary')
    auto = page.locator('#win-routeEdit [data-action="loadLimit:auto"]')
    expect(auto).to_be_disabled()
    expect(auto).to_contain_text('Fahrzeuglimit · 24')
    click('#win-routeEdit [data-action="loadLimit:24"]')
    compare('4 → 4 Fahrten')
    click('#win-routeEdit [data-action="loadLimit:auto"]')
    compare('4 → 3 Fahrten', True)
    expect(auto).to_contain_text('Fahrzeuglimit · 36')
    click('#win-routeEdit [data-action="routeField:interval"]')
    click('#win-routeEdit [data-action="interval:0"]')
    click('#win-routeEdit [data-action=drive]')
    assert page.evaluate('state.network.trips[0].qty') == 36
    click('#win-fleet [data-action="panel:shipping"]')

    # The offer must follow the actual state of the presses while it is open.
    page.evaluate("()=>{for(const p of state.presses) p.stopped=true;updateUI(true)}")
    click('#win-shipping [data-action="motorOpen:lift"]')
    offer = page.locator('#win-shipping .motor-offer')
    expect(offer).to_contain_text('Stillstand')
    expect(offer).not_to_contain_text('Versand / Monat')
    page.evaluate("()=>{for(const p of state.presses) p.stopped=false;updateUI(true)}")
    expect(offer).to_contain_text('Versand / Monat')
    click('#win-shipping [data-action="motorOpen:lift"]')
    upgrade('lift', 2)
    upgrade('truck', 1)
    for post in (6, 7):
        click(f'#win-shipping [data-action^="motorPerson:{post}/"]')
        expect(page.locator('#win-shipping .station-person')).to_contain_text(page.evaluate('p=>employee(state,p).name', post))

        # Wait for the camera transform to reach the next painted frame as well as the selected portrait.
        page.wait_for_function("""p=>{
            const w=employee(state,p)
            if(following?.workerSerial!==w.serial) return false
            const [x,y]=iso(...staffPoint(state,w)),room=locationRoom(following.win)
            const px=camera.x+x*camera.scale,py=camera.y+y*camera.scale
            return px>room.left&&px<room.right&&py>room.top&&py<room.bottom
        }""", arg=post, timeout=5000)
    assert page.evaluate("""()=>{
        const s=deserialize(serialize(state))
        const t=s.network.trips[0]
        if(liftLimit(s)!==24||truckLimit(s)!==72||tripLimit(t)!==36) return false
        const prior=s.stock[0]||0
        for(let i=0;i<2000&&!t.returning;i++) drive(s,t,.05)
        return t.returning&&s.stock[0]===prior+36
    }""")


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE')
        page.goto(game.as_uri())
        found_company(page)
        page.evaluate("setSpeed(0);setHints('off')")
        page.wait_for_function('Object.values(assets).every(img=>img.naturalWidth)')

        # Isolate the actual sprites so a different label or shadow cannot pass as a change of cargo.
        page.evaluate("""() => {
            const original=ctx,canvas=document.createElement('canvas')
            canvas.width=canvas.height=400
            const isolated=canvas.cloneNode().getContext('2d',{willReadFrequently:true})
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            const paint=ctx.drawImage.bind(ctx)
            // Both roads in both directions, plus the two intermediate headings at the northern gates.
            const winter={type:0,departure:releaseMonth(1989,12)}
            if(freightFrame(winter,{vx:1},1990)!==fleetSheets[0].front) throw Error('Truck changed mid-trip')
            const views=[[1,0,0,.3],[1,0,1,6],[1,0,2,.3],[0,1,1,6],[0,1,1,.25],[0,1,1,-.8]]
            for(const modern of [false,true]) for(const zoom of [.65,1.8]) for(const type of [0,1]) {
                state.month=modern?releaseMonth(1990):0
                camera.zoom=zoom
                projectCamera()
                const frames=[],sheet=(modern?cabOverSheets:fleetSheets)[type]
                let matrix,crop,sprite,lots
                ctx.drawImage=(img,...args)=>{
                    paint(img,...args)

                    // The freight overlay is its own cached image. Count it independently of the chassis.
                    if(img===layers.get('stock-0')) {
                        lots++
                        return
                    }
                    sprite=img
                    matrix=ctx.getTransform()
                    crop=args
                    isolated.setTransform(matrix)
                    isolated.drawImage(img,...args)
                }
                for(const returning of [false,true]) for(const [a,b,leg,offset] of views) {
                    const [from,to]=returning?[b,a]:[a,b]
                    const trip={from,to,type,leg,returning,offset,material:0,qty:vehicles[type].lot,wait:0}
                    if(offset<0) trip.offset+=tripPose(trip).length
                    const pose=tripPose(trip),[u,v]=iso(pose.x,pose.y)
                    const scale=camera.scale
                    ctx.resetTransform()
                    ctx.clearRect(0,0,400,400)
                    ctx.setTransform(scale,0,0,scale,200-scale*u,240-scale*v)
                    hits.length=0
                    isolated.resetTransform()
                    isolated.clearRect(0,0,400,400)
                    lots=0
                    sprite=null
                    freightCar(state,trip,pose)
                    const detail=JSON.stringify({modern,type,zoom,returning,pose})
                    if(lots!==(returning?0:type+1)) throw Error('Wrong load '+detail)

                    // Compare the painted wheelbase to a real step on the same road, independent of zoom.
                    const next={...trip}
                    drive(state,next,.15)
                    const moved=tripPose(next),[p,q]=iso(moved.x,moved.y)
                    if(leg===1&&offset<1) {
                        const side=offset>0
                        const parallel=side?p<u&&Math.abs(q-v)<.001:q<v&&Math.abs(p-u)<.001
                        if(!parallel||sprite!==(modern?assets.frontlenker:assets.abbiegen)||(crop[2]>crop[3])!==side)
                            throw Error('Wrong turning direction '+detail)
                    } else {
                        const rear=q<v
                        const frame=rear?sheet.rear:sheet.front
                        if(modern) {
                            if(sprite!==assets.frontlenker||crop[4]!==frame.crop[0]||crop[5]!==frame.crop[1])
                                throw Error('Wrong cab-over view '+detail)
                        } else if(sprite!==assets[sheet.name]||(crop[0]>0)!==rear||(crop[1]>0)!==returning)
                            throw Error('Wrong view '+detail)
                        const [left,right]=frame.axles.map(([x,y])=>matrix.transformPoint({x,y}))
                        const slope=(right.y-left.y)/(right.x-left.x)
                        if(Math.abs(Math.abs(slope)-1/Math.sqrt(3))>.00001||Math.abs(slope*(p-u)-(q-v))>.001)
                            throw Error('Wheelbase not parallel to travel '+detail)
                        const transverse=(matrix.b-frame.cross*matrix.d)/matrix.a
                        if(Math.abs(slope+transverse)>.00001||matrix.c!==0)
                            throw Error('Non-isometric body '+detail)
                    }

                    // Cab-over loads are separate objects painted directly onto the empty bed.
                    const pixels=(modern?ctx:isolated).getImageData(0,0,400,400).data
                    if(!hits.some(h=>h.id==='fleet'&&u>=h.u&&u<=h.u+h.w&&v-20>=h.v&&v-20<=h.v+h.h))
                        throw Error('Unclickable vehicle '+detail)
                    let opaque=0
                    for(let i=3;i<pixels.length;i+=4) if(pixels[i]>150) opaque++
                    if(opaque<1500*scale*scale) throw Error('Empty freight frame '+detail)
                    for(const frame of frames) {
                        let differences=0
                        for(let i=0;i<pixels.length;i+=4) {
                            if(Math.abs(pixels[i]-frame[i])+Math.abs(pixels[i+1]-frame[i+1])>50) differences++
                        }
                        if(differences<opaque*.03) throw Error('Duplicate freight frame '+detail)
                    }
                    frames.push(pixels)
                }
            }
            setup(original)
        }""")

        check_motor_art(page)
        check_loading(page)
        check_mixed(page)

        # A real click at the projected centre of the moving vehicle must open the fleet panel.
        point = page.evaluate("""() => {
            state=startShift(state.identity)
            plantAt(state,1).owned=true
            dispatchTrip(state,1,0,0,1)
            const trip=state.network.trips[0]
            Object.assign(trip,{leg:1,offset:6,wait:0})
            const {x,y}=tripPose(trip),[u,v]=iso(x,y)
            Object.assign(camera,{u,v:v-20,zoom:1.5})
            render(state)
            return {x:camera.width/2,y:camera.height/2}
        }""")
        page.locator('#world').click(position=point)
        page.locator('#win-vehicle').wait_for(timeout=4000)
        assert page.evaluate("$('#win-vehicle').vehicle===state.network.trips[0].vehicle")
        print(engine.name, '96 freight views, 81 model previews, 27 drop sides, 1620 class views, wheel alignment and fleet click OK')
        check_motors(page)
        check_dock(page)
        page.close()

        phone = browser.new_page(locale='de-DE', viewport={'width': 360, 'height': 820}, has_touch=True)
        phone.goto(game.as_uri())
        found_company(phone, touch=True)
        phone.evaluate("setSpeed(0);setHints('off')")
        check_mixed(phone, touch=True)
        check_motors(phone, touch=True)
        check_dock(phone, touch=True)
        phone.close()
        print(engine.name, 'mixed loads, pickup and touch order book OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
