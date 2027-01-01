"""Follow real transfers and check the artwork at high and low zoom in the offline game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import acknowledge_party, found_company


game = Path(__file__).resolve().parents[1] / "dist/Factory.html"


def check_benches(page):
    # Sample both ends of a real tabletop, then approach the corner from either side.
    points = page.evaluate("""()=>{
        const s=state=startShift(state.identity),table=s.fittings[1],w=employee(s,3)
        assignPosts(s)
        s.time=50
        const pose=(x,y)=>({x,y,targetX:x,targetY:y,frac:0,dx:0,dy:0,face:1,distance:0,activity:'pack'})
        const order=(actor,behind,desk='table0')=>{
            const i=hits.findIndex(h=>h.id===actor),j=hits.findIndex(h=>h.id===desk)
            if(i<0||j<0||(i<j)!==behind) throw Error('Wrong layer for '+actor+' at '+desk)
        }
        const pixel=(x,y)=>{
            const [u,v]=iso(table.x+x,table.y+y,.85)
            const p=ctx.getTransform().transformPoint({x:u,y:v})
            return ctx.getImageData(Math.round(p.x)-1,Math.round(p.y)-1,3,3).data
        }
        const unchanged=(a,b)=>a.every((c,i)=>Math.abs(c-b[i])<=1)
        const [u,v]=iso(8,5.5,.5)
        for(const zoom of [1.1,2.4]) {
            Object.assign(camera,{u,v,zoom})
            delete w.agent
            s.lastAudit=null
            render(s)
            const left=pixel(.12,.83),right=pixel(1.73,.91),centre=pixel(1.35,.91)
            s.lastAudit={time:s.time-(13-5.55)/secondsPerDay,authority:'Gewerbeaufsicht'}
            w.agent=pose(8,6)
            w.pastime='cot'
            render(s)
            order('audit',true)
            order('worker:3',true)
            if(!unchanged(left,pixel(.12,.83))||!unchanged(right,pixel(1.73,.91))) throw Error('Paint over tabletop')

            // A packer standing in front must cover the wood again after waking.
            delete w.pastime
            s.lastAudit.time=s.time-(13-6.65)/secondsPerDay
            render(s)
            order('audit',false)
            order('worker:3',false)
            if(unchanged(centre,pixel(1.35,.91))) throw Error('Packer behind the desk')
        }

        // A walker can share the depth of the centre while still being behind the far edge.
        for(const rot of [0,1]) {
            Object.assign(table,footprint('bench',7,5,rot))
            for(const [x,y,behind] of [[2.2,-.5,true],[-.2,1.5,false]]) {
                const step=Math.floor(x-.5)
                const start=rot?pose(7+y-.5,5+step):pose(7+step,5+y-.5)
                w.agent={...start,dx:rot?0:1,dy:rot?1:0,frac:x-.5-step}
                render(s)
                order('worker:3',behind)
            }
        }

        // An extra packing line uses a purchased bench and a shift worker without a fixed post.
        s.lastAudit=null
        const extra=installBuilding(s,footprint('bench',7,8,1))
        commission(s,installBuilding(s,footprint('press',8,8,0)),extra)
        const hand={...candidate(s),post:-1,station:1,lineId:extra.lineId,pastime:'cot',
            agent:{...pose(8,8),activity:'work'}}
        const index=s.workers.push(hand)-1
        render(s)
        order('worker:'+index,true,'obj:'+s.objects.indexOf(extra))

        // Leave the rotated main bench in view for pointer checks.
        w.agent=pose(8,5)
        w.pastime='cot'
        render(s)
        order('worker:3',true)
        const bounds=world.getBoundingClientRect(),[x,y]=iso(table.x,table.y)
        return [[13,42],[-21,-4]].map(([a,b])=>[bounds.x+camera.x+(x+a)*camera.scale,
            bounds.y+camera.y+(y+b)*camera.scale])
    }""")

    # Clicking through the gap selects the sleeper. The wooden surface still selects the bench.
    original_view = page.evaluate('cameraPosition()')
    for (x, y), panel in zip(points, ("workerTalk", "table0")):
        page.mouse.click(x, y)
        window = page.locator('#win-' + panel)
        window.wait_for()
        if panel == "workerTalk":
            assert page.evaluate("personIndex===3")
            assert window.evaluate("win=>win.talkSerial===state.workers[3].serial")
            page.wait_for_function("flowFrame?.personnel?.id==='win-workerTalk'")
        page.keyboard.press("Escape")
        if panel == "workerTalk":
            page.wait_for_function("!flowFrame&&!sceneDirty")
            assert page.evaluate('cameraPosition()') == original_view
    page.wait_for_function("!flowFrame&&!sceneDirty")


def dense_floor(browser, engine, viewport, touch, errors):
    mobile = touch and engine.name != "firefox"
    page = browser.new_page(viewport=viewport, has_touch=touch, is_mobile=mobile, locale="de-DE",
                            device_scale_factor=2 if touch else 1)
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error.stack)))
    page.goto(game.as_uri(), timeout=30000)
    found_company(page)
    js = page.evaluate
    js("setSpeed(0);setHints('off');panels.replaceChildren()")
    page.wait_for_function("Object.values(assets).every(img=>img.naturalWidth)")

    def capture(name):
        if "--capture" in sys.argv and engine.name == "chromium":
            path = Path(gettempdir()) / f"factory-graphics-{name}-{viewport['width']}.png"
            page.screenshot(path=path, scale="css")

    # The first response to sustained slow paints must preserve display size and the active clock.
    js("""()=>{
        const before=serialize(state),initial=mode
        for(let i=1;i<=12;i++) measurePaint(60*i,48)
        if(mode!==initial||!reduceEffects||serialize(state)!==before) throw Error('Wrong response to slow frames')
    }""")

    # A stationary overview must not evict and repaint the terrain and halls every frame.
    js("""()=>{
        showDistrict()
        render(state)
        render(state)
        const warm=new Map(layers)
        render(state)
        for(const [key,img] of layers) {
            if(img.width*img.height>180000&&warm.get(key)!==img) throw Error('Repeated redraw of '+key)
        }
        if(layers.pixels>layers.limit) throw Error('District exceeded the canvas budget')
    }""")
    capture("district")

    # Let multiple building crews work at the same time. A whole fence gets one sign.
    js("""()=>{
        const s=state=startShift(state.identity)
        s.money=100000
        while(s.workers.length<36) s.workers.push(candidate(s))
        for(let i=0;i<60;i++) tick(s)
        if(!placeOrder(s,'press',[[8,8,0],[9,7,0]])) throw Error('New line failed')
        for(const [x,y] of [[1,1],[10,2],[8,4],[4,9],[11,7]]) {
          if(!addBuilding(s,footprint('stamp',x,y,0))) throw Error('Occupied '+[x,y])
        }
        const row=layout(s,'fence',[1,11],[11,11]).cells.filter(o=>!buildingIssue(s,o))
        buildRow(s,row)
        for(let i=0;i<60*4;i++) tick(s)

        // The group follows the more damaged press, regardless of draw order.
        Object.assign(camera,{zoom:.405/baseScale(),u:-55,v:195})
        s.presses[0].health=16
        s.presses[1].health=14
        render(s,0)
        if(!hits.some(h=>h.marker===2&&h.id==='press1')) throw Error('Wrong warning target')
        s.presses[0].health=6
        render(s,0)
        drawPayments(s,1700)
        updateUI(true)
        const markers=hits.filter(h=>h.marker)
        if(!markers.some(h=>h.marker===2&&h.id==='press0')) throw Error('Critical warning hidden')
        if(!markers.some(h=>h.marker>1&&h.id.startsWith('obj:'))) throw Error('Construction not grouped')
        for(const a of markers) for(const b of markers) {
            if(a!==b&&a.u+a.w>b.u&&b.u+b.w>a.u&&a.v+a.h>b.v&&b.v+b.h>a.v) throw Error('Overlapping signs')
        }
        for(const m of markers) {
            const x=camera.x+m.u*camera.scale
            if(x<0||x+m.w*camera.scale>camera.width) throw Error('Clipped sign')
        }
        const fence=hits.filter(h=>h.marker&&h.summary==='Schutzzaun')
        if(fence.length!==1||!fence[0].detail.includes(' s')) throw Error('Row lost its clock')
    }""")
    acknowledge_party(page, touch=touch)
    capture("dense")

    def activate(selector):
        point = js("""selector=>{
            const h=hits.find(item=>item.marker&&item.id===selector),r=world.getBoundingClientRect()
            return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""", selector)
        if touch:
            page.touchscreen.tap(*point)
        else:
            page.mouse.click(*point)

    activate("press0")
    page.locator("#win-press0").wait_for()
    page.locator("#win-press0 [data-action=close]").click()
    page.wait_for_function("!flowFrame&&!sceneDirty")

    # Zoom in on the second load. The sign opens the very section it belongs to.
    index = js("""()=>{
        const s=state,index=s.objects.findIndex(o=>o.type==='press')
        const [u,v]=iso(9,9,2)
        Object.assign(camera,{u,v,zoom:1.12/baseScale()})
        render(s)
        const marker=hits.find(h=>h.marker&&h.id==='obj:'+index)
        if(!marker?.detail.includes('Pressenantrieb')) throw Error('Wrong module')
        return index
    }""")
    capture("near")
    activate("obj:" + str(index))
    panel = page.locator("#win-object")
    panel.wait_for()
    assert "Pressenantrieb" in panel.inner_text() and "Anlieferung" in panel.inner_text(), panel.inner_text()
    panel.locator("[data-action=close]").click()
    page.wait_for_function("!flowFrame&&!sceneDirty")

    # Follow real traffic through an obscured section, a turn and the lights at the east junction.
    for stage in ("tree", "turn", "junction"):
        js("""stage=>{
            if(stage!=='turn') {
                const s=state=startShift(state.identity)
                s.autoBuy=false
                s.purchase=null
                const id=stage==='tree'?1:2
                plantAt(s,id).owned=true
                if(!dispatchTrip(s,id,0,id===1?0:2,1)) throw Error('Dispatch failed')
                following=s.network.trips[0]
            }
            const s=state,t=following
            camera.zoom=(stage==='tree'?1.25:.85)/baseScale()
            for(let i=0;i<60*45;i++) {
                tick(s)
                const pose=tripPose(t)
                const found=stage==='tree'?t.leg===1&&pose.x>-1.9:stage==='turn'?t.returning&&pose.turn&&t.offset>.38:
                    t.leg===1&&pose.x<17.65
                if(!found) continue
                scrollMap(.01)
                const before=serialize(s)
                render(s,0)
                drawPayments(s,1700)
                if(serialize(s)!==before) throw Error('Camera changed traffic')
                updateUI(true)
                if(!hits.some(h=>h.trip===t)) throw Error('Lost vehicle')
                if(stage!=='junction'&&!focusPoints.some(p=>p.hidden)) throw Error('Obscured lorry lost its highlight')
                return
            }
            throw Error('Missing road scene '+stage)
        }""", stage)
        capture(stage)

    # Aim the camera at each scroll limit and sample the actual canvas close to the far corner.
    js("""()=>{
        const s=state=startShift(state.identity)
        // Clear both kinds of moving traffic. A pedestrian's coat can cover the cycle track at minimum zoom.
        s.network.traffic={seconds:0,cars:[],walkers:[]}
        const sample=(x,y,test)=>{
            const [u,v]=iso(x,y)
            const p=ctx.getTransform().transformPoint({x:u,y:v})
            const [r,g,b]=ctx.getImageData(Math.round(p.x),Math.round(p.y),1,1).data
            if(!test(r,g,b)) throw Error('Missing continuation at '+[x,y]+' · '+[r,g,b])
        }
        const asphalt=(r,g,b)=>b>g&&r>80&&r<160
        const water=(r,g,b)=>b>r+38&&g>r+38
        const scale=baseScale()*.32
        const [along,across]=unproject(camera.width*.46/scale,camera.height*.46/scale)
        for(const sign of [-1,1]) {
            for(const vertical of [false,true]) {
                const position=(p,q)=>vertical?[q,p]:[p,q]
                // Centre each track separately so the outer sample still lands inside a phone screen.
                const lanes=[vertical?17:16,...streetLanes.slice(2).filter(t=>t.vertical===vertical).map(t=>t.fixed)]
                for(const [index,lane] of lanes.entries()) {
                    focusMap(...iso(...position(sign*250,lane-sign*across)),.32,false)
                    clampCamera()
                    render(s)
                    const edge=unproject(camera.u,camera.v)[Number(vertical)]+sign*along
                    sample(...position(edge,lane),index?(r,g,b)=>r>g+18&&g>b:asphalt)
                }
            }
        }

        // Both outlets and the curved reach behind Morgenrot must carry water, even at minimum zoom.
        for(const [x,y,a,b] of [[-85,68,-106,68],[0,115,0,136],[-80,48,-80,48],[0,33,0,33]]) {
            focusMap(...iso(x,y),.32,false)
            clampCamera()
            render(s)
            sample(a,b,water)
        }
    }""")
    page.close()


def check_quality(page):
    # A steady 50 Hz clock has no missing refreshes. Alternating single and double intervals do.
    js = page.evaluate
    native = js("""()=>{
        const s=serialize(state),point=screenToMap(325,150).join()
        let now=performance.now()+60000
        function paint(n,step,cost=6) {
            for(let i=0;i<n;i++) {
                measurePaint(now+=step(i),cost)
                if(resizePending) sizeCanvas()
            }
        }
        const stable=()=>1000/60,miss=i=>i%5===4?2000/60:1000/60
        const native=world.width
        paint(700,()=>20)
        if(mode||reduceEffects||world.width!==native) throw Error('Blurred a steady 50 Hz view')
        now+=1000
        paint(90,miss)
        const medium=world.width
        if(mode||medium>=native) throw Error('Missed the intermediate desktop resolution')
        paint(60,miss)
        if(mode||world.width>=medium||world.width<native*.79) throw Error('Invalid low resolution')
        paint(210,()=>25,12)
        if(mode||mapLevel!==2) throw Error('Capped a 40 FPS scene at 30 FPS')
        paint(480,stable,13)
        if(mode||world.width!==medium) throw Error('No recovery at 13 ms per frame')
        paint(480,stable,13)
        if(mode||world.width!==native) throw Error('Did not restore full desktop resolution')

        // A CPU-bound 30 or 20 FPS mode must not spend its last headroom on a sharper map.
        now+=10000
        paint(405,()=>1000/30,21)
        if(mode!==1||mapLevel!==2) throw Error('Raised resolution at 30 FPS')
        paint(250,()=>50,40)
        if(mode!==2||mapLevel!==2) throw Error('Raised resolution at 20 FPS')
        paint(2000,stable,6)
        if(mode||world.width!==native) throw Error('Missing recovery from the slowest mode')

        // A fast main thread can still have a slow compositor. A failed 30 FPS attempt must not loop.
        now+=31000
        paint(150,()=>50,7)
        if(mode!==2) throw Error('Missing reduction to 20 FPS')
        let attempts=0
        for(let i=0;i<600;i++) {
            const previous=mode
            paint(1,()=>50,7)
            if(previous===2&&mode===1) attempts++
        }
        if(attempts!==1||mode!==2) throw Error('Repeated 30 FPS trials under sustained load')
        paint(2500,stable,6)
        if(mode||world.width!==native) throw Error('No recovery after a failed frame rate trial')
        if(serialize(state)!==s||screenToMap(325,150).join()!==point) throw Error('Resize changed the game or hit test')
        return native
    }""")

    # Click a live press through the real pointer path after both a backing-store change and a wheel zoom.
    js("""()=>{
        state=startShift(state.identity,0,22)
        arrangeWorkshop(state,0)
        panels.replaceChildren()
        setSpeed(1)
        focusMap(0,204,1,false)
        mapLevel=2
        resizePending=true
    }""")
    page.wait_for_function('!resizePending&&mapLevel===2')
    page.mouse.move(640, 410)
    page.mouse.wheel(0, -120)
    page.wait_for_function('camera.zoom>1&&!sceneDirty')
    point = js("""()=>{
        const h=hits.find(h=>h.id==='press0'&&!h.marker),r=world.getBoundingClientRect()
        const u=h.u+h.w/2,v=h.v+h.h/2
        if(mapHit(u,v)?.id!=='press0'||!mapLevel) throw Error('Missing press after zoom')
        return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
    }""")
    page.mouse.click(*point)
    panel = page.locator('#win-press0')
    panel.wait_for(timeout=4000)
    panel.locator('.title [data-action=close]').click()
    js("setSpeed(0)")
    page.wait_for_function('width=>world.width===width&&!reduceEffects&&!sceneDirty', arg=native)
    js("setSpeed(1);mapLevel=2;resizePending=true")
    page.wait_for_function('!resizePending&&mapLevel===2')
    page.locator('#tools [data-tool=plan]').click()
    page.wait_for_function('width=>floorPlan&&world.width===width&&!reduceEffects&&!sceneDirty', arg=native)


def check_worker_edges(page):
    # Paint beyond the cache rectangle and look for clipped outlines, including scarves, caps and helmets.
    page.evaluate("""()=>{
        const original=cached,scale=camera.scale,detail=reduceEffects
        const canvas=document.createElement('canvas')
        canvas.width=128
        canvas.height=140
        const test=canvas.getContext('2d',{willReadFrequently:true})
        const seen=new Set()
        cached=(key,left,top,w,h,draw,density)=>{
            if(!/^(actor|face|pedestrian)-/.test(key)||seen.has(key)) return
            seen.add(key)
            const target=ctx
            setup(test)
            try {
                test.resetTransform()
                test.clearRect(0,0,128,140)
                test.translate(8,8)
                test.scale(density,density)
                test.translate(-left,-top)
                draw()
                test.resetTransform()
                test.clearRect(9,9,w*density-2,h*density-2)
                const pixels=test.getImageData(0,0,128,140).data
                for(let i=3;i<pixels.length;i+=4) if(pixels[i]) throw Error('Clipped artwork '+key)
            } finally {setup(target)}
        }
        ctx.save()
        try {
            reduceEffects=false
            camera.scale=1
            for(const id of crew.keys()) for(const era of [0,1,2,3]) for(const back of [false,true]) {
                const variant=(id+era)%7
                person(id,0,0,0,1,'idle',0,0,0,variant,era,null,back)
                for(let i=0;i<12;i++)
                    cachedWorker({look:id},1,0,0,0,'walk',(i+.1)*Math.PI/6,variant,era,back,0)
                for(let i=0;i<3;i++)
                    cachedWorker({look:id},1,0,0,i/3,'idle',0,variant,era,back,0)
            }
            if(seen.size!==crew.length*4*2*16) throw Error('Missing poses '+seen.size)
            for(const look of [0,1,2,3]) for(const dir of [-1,1]) for(const female of [false,true]) {
                ctx.save()
                pedestrian({look,female,hair:0,tone:0},1,1,dir,false,false)
                ctx.restore()
            }
            if(seen.size!==crew.length*4*2*16+16) throw Error('Missing pedestrians '+seen.size)
        } finally {ctx.restore();cached=original;camera.scale=scale;reduceEffects=detail}
    }""")


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={"width": 1510, "height": 935}, locale="de-DE")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error.stack)))
        page.goto(game.as_uri())
        found_company(page)
        js = page.evaluate
        js("setSpeed(0);setHints('off');panels.replaceChildren()")
        page.wait_for_function("Object.values(assets).every(img=>img.naturalWidth)")

        def capture(name):
            if "--capture" in sys.argv and engine.name == "chromium":
                page.screenshot(path=Path(gettempdir()) / f"factory-graphics-{name}.png")

        # Measure the actual draw transforms on each road, including the mirrored view and zoom.
        js("""()=>{
            const original=ctx,canvas=document.createElement('canvas')
            canvas.width=canvas.height=420
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            try {
                // Longitudinal and transverse endpoints, then wheel hubs where visible, in the 1024 px sheets.
                // For the rear pallet trucks measure across the tips of the two forks.
                const edges=[
                    [[91,194,376,312,348,340,468,265],[645,310,878,402,638,309,728,240],
                     [215,671,405,747,188,690,215,672],[511,525,710,618,517,515,639,452,558,625,779,719],
                     [15,849,147,924,151,929,238,878,252,1022,356,1087],[578,876,798,986,578,871,691,820],
                     [46,1299,227,1402,344,1390,432,1342],[565,1252,792,1379,798,1385,933,1317]],
                    [[59,161,272,290,301,284,413,224],[541,150,747,290,553,148,632,100],
                     [45,514,207,629,65,508,145,463],[669,567,815,661,817,661,968,599,599,626,770,717],
                     [243,982,377,1073,377,1072,468,1024,63,943,142,979],[578,856,769,980,594,854,703,805],
                     [74,1271,195,1356,291,1366,435,1301],[567,1209,770,1352,531,1198,655,1128]]
                ]

                function centre(pixels,channel){
                    let x=0,y=0,mass=0
                    for(let i=0;i<pixels.length;i+=4) {
                        const weight=pixels[i+channel]*pixels[i+3]
                        x+=weight*(i/4%420)
                        y+=weight*Math.floor(i/4/420)
                        mass+=weight
                    }
                    return [x/mass,y/mass]
                }

                // Send coloured registration marks through the actual drawing and cache, including the wheels.
                const sheet=document.createElement('canvas'),source=sheet.getContext('2d')
                sheet.naturalWidth=sheet.width=1024
                sheet.naturalHeight=sheet.height=1536
                for(const away of [false,true]) {
                    const key=away?'transportwagen-hinten':'transportwagen-vorne',image=assets[key]
                    assets[key]=sheet
                    try {
                        for(const stage of cartStages) {
                            const edge=edges[+away][stage.art]
                            for(let k=0;k<edge.length;k+=4) {
                                const [x,y,u,v]=edge.slice(k,k+4)
                                source.clearRect(0,0,1024,1536)
                                source.fillStyle='red'
                                source.fillRect(x-5,y-5,10,10)
                                source.fillStyle='blue'
                                source.fillRect(u-5,v-5,10,10)
                                layers.clear()
                                for(const face of [-1,1]) {
                                    ctx.resetTransform()
                                    ctx.clearRect(0,0,420,420)
                                    ctx.setTransform(3.8,0,0,3.8,210,270)
                                    cartPainting(stage,face,away)
                                    const pixels=ctx.getImageData(0,0,420,420).data
                                    const [a,b]=centre(pixels,0),[c,d]=centre(pixels,2)
                                    const angle=Math.atan((d-b)/(c-a))*180/Math.PI
                                    const target=30*face*(away?-1:1)*(k===4?-1:1)
                                    if(!Number.isFinite(angle)||Math.abs(angle-target)>=1) throw Error('Cart edge '+[stage.name,away,face,k,angle,target])
                                }
                            }
                        }
                    } finally {assets[key]=image;layers.clear();ctx.resetTransform()}
                }

                // Both the animated bench handover and ordinary supply trips use one pallet on loaded forks.
                const pallet=receivingPalletAtCentre,s=startShift(null,0,112350)
                arrangeWorkshop(s,0)
                let pallets=0
                receivingPalletAtCentre=()=>{pallets++;pallet()}
                try {
                    for(const stage of cartStages) {
                        if(stage.id) grantTechnology(s,stage.id)
                        for(const away of [false,true]) for(const face of [-1,1]) for(const load of [0,5]) {
                            const expected=load&&[73,74].includes(stage.id)?1:0
                            Object.assign(s.cart,{heading:face,away,load})
                            pallets=0
                            trolley(s)
                            if(pallets!==expected) throw Error('Bench pallet '+[stage.name,away,face,load,pallets])
                            pallets=0
                            partsCart(s,{face,distance:0},load?{type:'blank',product:1}:null,0,0,away)
                            if(pallets!==expected) throw Error('Supply pallet '+[stage.name,away,face,load,pallets])
                        }
                    }
                } finally {receivingPalletAtCentre=pallet}

                for(const zoom of [.65,2]) for(const lane of [0,1]) for(const [model] of carReleases) {
                    ctx.resetTransform()
                    ctx.clearRect(0,0,420,420)
                    ctx.setTransform(lane?-zoom:zoom,0,0,zoom,210,270)
                    const frame=motor(model,lane,.5)
                    const matrix=ctx.getTransform()
                    const [a,b]=frame.axles.map(([x,y])=>matrix.transformPoint({x,y}))
                    if(Math.abs(b.y-a.y-(lane?-1:1)*(b.x-a.x)*dy/dx)>.001) throw Error('Tilted '+model)
                    for(const wheel of [a,b]) {
                        if(ctx.getImageData(wheel.x,wheel.y,1,1).data[3]<180) throw Error('Missing wheel '+model)
                    }

                    // Wheel alignment alone missed the nearly horizontal grilles of the 1960
                    // saloon and 1974 hatchback. Locate the bright lenses in the final pixels.
                    const lenses={fins:[[29,-1],[70,-25]],compact1:[[30,6],[65,-14]],compact2:[[33,5],[70,-16]]}
                    if(lenses[model]&&zoom===2) {
                        const [near,far]=lenses[model].map(([x,y])=>{
                            const left=210+(lane?-x:x)*zoom-10,top=270+y*zoom-10
                            const pixels=ctx.getImageData(left,top,20,20).data
                            let u=0,v=0,n=0
                            for(let i=0;i<pixels.length;i+=4) {
                                if(pixels[i]<210||pixels[i+1]<205||pixels[i+2]<175) continue
                                u+=left+i/4%20
                                v+=top+Math.floor(i/80)
                                n++
                            }
                            if(n<30) throw Error('Missing headlight '+model+' '+n)
                            return [u/n,v/n]
                        })
                        const error=far[1]-near[1]+(lane?-1:1)*(far[0]-near[0])*dy/dx
                        if(Math.abs(error)>2) throw Error('Grille angle '+model+' '+error)
                    }
                }
            } finally {setup(original)}
        }""")

        check_worker_edges(page)

        # A static camera reuses terrain only. Foundations follow the press and a new view gets a new bitmap.
        js("""()=>{
            const s=startShift(state.identity,0,22),before={...camera}
            const draw=()=>{
                projectCamera()
                const k=world.width/camera.width
                ctx.resetTransform()
                ctx.clearRect(0,0,world.width,world.height)
                ctx.setTransform(k*camera.scale,0,0,k*camera.scale,k*camera.x,k*camera.y)
                drawTerrain(s,true)
            }
            const sample=()=>{
                const {x,y}=s.presses[0]
                const [u,v]=iso(x+1,y)
                const p=ctx.getTransform().transformPoint({x:u,y:v})
                return ctx.getImageData(p.x-5,p.y-5,10,10).data.join()
            }
            ctx.save()
            try {
                focusMap(0,90,1,false)
                draw()
                draw()
                const first=layers.get('terrain-view'),outline=sample()
                draw()
                if(!first||sample()!==outline) throw Error('Terrain copy changed the projected image')
                s.presses[0].x+=6
                draw()
                s.presses[0].x-=6
                if(layers.get('terrain-view')!==first||sample()===outline) throw Error('Cached a moving foundation')
                for(const change of [()=>camera.u+=80,()=>camera.zoom*=.8,
                        ()=>s.extendedHall=!s.extendedHall,()=>s.eastGate=!s.eastGate]) {
                    change()
                    draw()
                    if(layers.has('terrain-view')) throw Error('Stale terrain during a change')
                    draw()
                    if(!layers.has('terrain-view')) throw Error('No terrain after settling')
                }
            } finally {ctx.restore();Object.assign(camera,before)}
        }""")

        # Reuse a single walking frame across changes of mood. Only the face and its slender gauge change.
        js("""()=>{
            const s=startShift(),w=s.workers[0],old=camera.scale
            const paint=(mood,cache)=>{
                s.mood=mood
                ctx.fillStyle='white'
                ctx.fillRect(-50,-120,100,130)
                crewSprite(s,w,0,0,1,'walk',{cache})
                const pixels=(y,height,color)=>{
                    const data=ctx.getImageData(80,130+y,40,height).data
                    let count=0
                    for(let i=0;i<data.length;i+=4) if((data[i]*65536+data[i+1]*256+data[i+2])===color) count++
                    return count
                }
                return [pixels(-90,12,0xff483a),pixels(-90,12,0xffbf31),pixels(-90,12,0x7de769),pixels(-72,24,0xff7350)]
            }
            ctx.save()
            ctx.setTransform(1,0,0,1,100,130)
            try {
                for(const cache of [false,true]) {
                    camera.scale=1
                    const red=paint(35,cache),yellow=paint(52,cache),green=paint(90,cache)
                    if(!red[0]||red[3]<8||yellow[3]||green[3]||yellow[1]<=red[0]||green[2]<=yellow[1])
                        throw Error('Wrong bar or stale face '+JSON.stringify([cache,red,yellow,green]))
                    camera.scale=.32
                    if(paint(90,cache)[2]) throw Error('Gauge crowded the district')
                }
            } finally {ctx.restore();camera.scale=old}
        }""")

        # Sample the actual night pass over a neutral surface, independent of workers or weather animation.
        js("""()=>{
            const s=startShift(),old={...camera}
            const sample=(x,y)=>{
                const [u,v]=iso(x,y),p=ctx.getTransform().transformPoint({x:u,y:v})
                return ctx.getImageData(p.x,p.y,1,1).data[0]
            }
            const lights=()=>{
                rect(camera.u-1500,camera.v-1500,3000,3000,'#ddd',null)
                paintWeather(s,{night:1,season:1,dusk:0,shower:0})
                return [sample(7,6),sample(7,-4.5),sample(7,14)]
            }
            try {
                for(const extended of [false,true]) {
                    s.extendedHall=extended
                    s.revision++
                    focusMap(...iso(7,5),.9,false)
                    render(s)
                    const [floor,rear,street]=lights()
                    if(floor-street<30||(rear-street>20)!==extended) throw Error('Wrong night floor plan')
                    const mask=workshopShade(s)
                    lights()
                    if(workshopShade(s)!==mask) throw Error('Night mask rebuilt without changes')
                    s.incident={kind:'Stromausfall'}
                    if(lights().some(c=>Math.abs(c-street)>2)) throw Error('Lights still on during outage')
                    s.incident=null
                }
            } finally {Object.assign(camera,old)}
        }""")

        # A cutaway wall belongs in front of the adjacent shed and chimney in both views.
        js("""()=>{
            const previous=state,oldCamera={...camera},paintWall=wall,paintProp=paintFitting
            const s=state=startShift(state.identity),calls=[]
            const [u,v]=iso(-2.8,3.8,1.1)
            s.parcels.push(3)
            s.plots++
            s.money=1000
            for(let y=1;y<=6;y++) for(const x of [-2,-1]) installBuilding(s,footprint('hall',x,y,0))
            Object.assign(s.fittings.find(o=>o.type==='shed'),{x:-6,y:3})
            Object.assign(s.fittings.find(o=>o.type==='boiler'),{x:-3,y:1})
            Object.assign(camera,{u,v,zoom:1.75})
            try {
                wall=(x,y,n,side,h,...args)=>{
                    if(x===-2&&y>=1&&y<=6&&side===-1&&h===1.52) calls.push(y)
                    paintWall(x,y,n,side,h,...args)
                }
                paintFitting=(s,o,...args)=>{
                    if(o.type==='shed'||o.type==='boiler') calls.push(o.type)
                    paintProp(s,o,...args)
                }
                for(const planning of [false,true]) {
                    if(planning) initPlan()
                    calls.length=0
                    render(s)
                    if(calls.filter(Number.isInteger).join()!=='1,2,3,4,5,6'||
                       calls.indexOf('boiler')>=calls.indexOf(1)||calls.indexOf('shed')>=calls.indexOf(4)||
                       !calls.includes('boiler')||!calls.includes('shed'))
                        throw Error('Wrong hall edge order '+planning+' '+calls.join())
                }
            } finally {
                wall=paintWall
                paintFitting=paintProp
                if(floorPlan) closePlanner(false)
                state=previous
                Object.assign(camera,oldCamera)
            }
        }""")

        check_benches(page)

        # The rollers and a queued pallet must both stay behind the adjacent wooden crate.
        js("""()=>{
            const s=startShift(),old={...camera}
            const [u,v]=iso(11.18,8.88,.84)
            const sample=(x,n)=>{
                s.fittings[4].x=x
                s.atLift=n
                render(s)
                return ctx.getImageData(world.width/2-3,world.height/2-2,6,4).data
            }
            try {
                for(const zoom of [1,2.4]) {
                    Object.assign(camera,{u,v,zoom})

                    // All three layouts have a crate at (11,8). Only the first lacks the feed.
                    const wood=sample(11,0)
                    for(const x of [10,9]) for(const n of [0,12,24]) {
                        if(sample(x,n).some((c,i)=>c!==wood[i])) throw Error('Rollers over crate at '+[zoom,x,n])
                    }
                }
            } finally {Object.assign(camera,old)}
        }""")

        # Start with a paid supply of lacquered metal. A short last pallet should get the final seal.
        js("""()=>{
            const s=state=startShift(state.identity)
            s.skills.push(1,2)
            s.product=2
            s.job=labelOrder(s,{...s.contracts[2],qty:19,price:6,since:s.time})
            Object.assign(s.purchase,{product:2,qty:19})
            s.money=900
            s.autoOrder=s.autoBuy=false
            s.network.upgrades.push(9)
            installBuilding(s,footprint('conveyor',7,4,0))
            camera.zoom=1.36
        }""")
        for stage in ("belt", "bench", "porter", "cart", "lift", "lorry", "final", "leaving", "return"):
            assert js("""stage=>{
                const s=state
                for(let i=0;i<8000;i++) {
                    tick(s)
                    const w=employee(s,6)
                    const covered={belt:!!packingBelt(s),bench:s.packed-s.toLift-s.atLift>1,
                        porter:w.agent?.cargo==='goods'&&carriedLot(s,w)?.id===2,
                        cart:s.atLift>0,lift:s.lift.load>0,lorry:s.delivered>0,
                        final:isFinalPallet(s,s.lift.load),leaving:!s.job,return:!s.job&&shippingPosition(s).departure>5}
                    if(!covered[stage]) continue
                    const before=serialize(s)
                    render(s)
                    if(before!==serialize(s)) throw Error('Rendering changed the simulation')
                    if(stage==='leaving'&&(s.shipment.id!==2||s.shipment.n!==19)) throw Error('Wrong lorry')
                    if(stage==='final') state=deserialize(before)
                    return true
                }
                return false
            }""", stage), (stage, js("[state.time,state.message,state.delivered]"))
            capture(stage)

        # The same package, lid and vehicle must change independently of labels or background motion.
        js("""()=>{
            const previous=ctx
            const canvas=document.createElement('canvas')
            canvas.width=500
            canvas.height=450
            const paint=canvas.getContext('2d',{willReadFrequently:true})
            setup(paint)
            try {
                for(const k of [.52,1.65]) {
                    const frame=draw=>{
                        paint.resetTransform()
                        paint.clearRect(0,0,500,450)
                        paint.translate(250,300)
                        paint.scale(k,k)
                        draw()
                        return canvas.toDataURL()
                    }
                    const unique=sets=>{
                        if(new Set(sets).size!==sets.length) throw Error('Duplicate artwork at '+k)
                    }
                    unique([0,2].map(id=>frame(()=>goods(id,0,0,0))))
                    unique([0,2,9,11,13,14,15,16,40,49].map(id=>frame(()=>printedCarton(id,8))))
                    unique([1,5,12].map(n=>frame(()=>printedCarton(2,n))))
                    unique([true,false].map(last=>frame(()=>printedCarton(2,7,last))))
                    // Keep the parked collection and the commuter fleet distinct even at overview zoom.
                    unique(sportsSeries.flat().map(car=>frame(()=>sportsBody(car))))
                    unique(coachReleases.map(([model])=>frame(()=>motor(model,0,.4))))
                    // Replace only the drawing at the model change. Time and camera stay fixed.
                    const years=[0,...compactDebuts]
                    for(const [car,body] of directorCars.entries()) {
                        unique(years.map((month,era)=>carPortrait(body,era)))
                        const bends=[[.707,.707],[-.707,-.707],[.707,-.707],[-.707,.707]]
                        unique(bends.map(([vx,vy])=>frame(()=>visitBend(car,vx,vy,5,3))))
                        for(const [vx,vy] of [[1,0],[0,-1]]) {
                            const pose={stage:'road',car:{x:0,y:0,distance:5,vx,vy}}
                            unique(years.map(month=>frame(()=>visitCar({month,time:10},pose,{night:0},{car}))))
                        }
                    }
                    const pair=[{month:0,time:10},{month:releaseMonth(2020),time:10}]
                    unique(pair.map(s=>frame(()=>bayFloor(s,-2,-2,5,4,true,-1))))
                    const press={...state.presses[0],x:0,y:0}
                    const control=age=>frame(()=>drawPress({...press,age},0,false))
                    unique([control(0),control(releaseMonth(2010))])
                    if(control(undefined)!==control(0)) throw Error('Legacy press acquired new controls')
                    unique(pair.map(s=>frame(()=>worksMotorbike(s,0,0,0,0))))
                    unique(pair.map(s=>frame(()=>worksAutomobile(s,0,0,0,true,0))))
                    unique(pair.map(s=>frame(()=>harborFreighter(0,year(s)))))
                    unique(pair.map(s=>frame(()=>harborTug(0,0,0,1,year(s)))))
                    unique(pair.map(s=>frame(()=>at(0,-railY,0,()=>shunter(s,0,{cars:2,elapsed:1})))))
                    for(const period of [1950,1985,2016]) {
                        unique([0,1,6,12,24,36].map(n=>frame(()=>freightTruck(0,0,240,period,{id:2,n,total:36}))))
                    }
                    for(const period of [1950,1990]) for(const type of [0,1]) for(const [vx,vy,turn] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[-1,0,1],[-1,0,-1]]) {
                        unique([0,1,vehicles[type].lot].map(qty=>frame(()=>{
                            const t={type,offset:1,material:2,qty,returning:!qty},pose={vx,vy,turn}
                            worksTruck(t,pose,freightFrame(t,pose,period))
                        })))
                    }
                }
            } finally {setup(previous)}
        }""")

        # Reuse the same view and season for both periods, with a worn machine beside a newer model.
        js("""()=>{
            const s=state=startShift(state.identity)
            for(let i=0;i<60;i++) tick(s)
            Object.assign(s.presses[0],{health:11,grime:.84,auto:false})
            Object.assign(s.presses[1],{health:96,grime:0})
            Object.assign(camera,{zoom:1.55,u:-50,v:120})
            render(s)
            updateUI(true)
        }""")
        capture("early")

        # A healthy machine has one compact gauge. Only hovering expands it into an inspector.
        point, compact = js("""()=>{
            const h=hits.find(item=>item.id==='press1'&&!item.marker),r=world.getBoundingClientRect()
            const markers=shopMarkers.filter(m=>m.hit?.id==='press1')
            if(markers.length!==1||markers[0].kind!=='station:press1'||!hits.some(m=>m.id==='press1'&&m.marker))
                throw Error('Expected one compact station gauge')
            return [[r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale],markers[0].height]
        }""")
        page.mouse.move(*point)
        page.wait_for_function("""height=>shopMarkers.some(m=>m.hit?.id==='press1'&&m.kind==='inspect'&&m.height>height)
            && hits.some(h=>h.marker&&h.id==='press1')""", arg=compact, timeout=5000)

        # A hover shows both local readings, even without an overlay or with a different layer selected.
        badge = js("""()=>{
            const s=state,p=s.presses[1],r=world.getBoundingClientRect()
            const [x,y]=equipmentPoint(p)
            const read=()=>{
                render(s)
                const markers=shopMarkers.filter(m=>m.hit?.id==='press1')
                if(markers.length!==1||markers[0].kind!=='inspect') throw Error('Duplicate or missing gauges')
                const labels=[],bars=[],text=ctx.fillText,bar=machineBar
                try {
                    ctx.save()
                    ctx.fillText=value=>labels.push(value)
                    machineBar=(x,y,w,ratio,color)=>bars.push({ratio,color})
                    markers[0].paint()
                } finally {
                    ctx.fillText=text
                    machineBar=bar
                    ctx.restore()
                }
                if(bars.length!==4||labels[0]!=='Zustand'||labels[2]!=='Auslastung') throw Error(labels)
                return {climate:labels.slice(4).join(' '),heat:bars[2],air:bars[3]}
            }
            const cool=read()
            if(cool.climate!=='Hitze 20 °C Smog 0 %'||cool.heat.ratio||cool.air.ratio) throw Error(cool.climate)
            s.air={[cell(x,y)]:[370,480]}
            for(const view of ['Wartung','Hitze','Abluft','Keine']) {
                overlay=view
                const hot=read()
                if(hot.climate!=='Hitze 34 °C Smog 37 %'||hot.heat.ratio!==.48||hot.air.ratio!==.37||
                   hot.heat.color===cool.heat.color||hot.air.color===cool.air.color) throw Error(view+' '+hot.climate)
            }
            const h=hits.find(item=>item.id==='press1'&&item.marker)
            for(const a of hits.filter(item=>item.marker&&item!==h)) {
                if(a.u+a.w>h.u&&h.u+h.w>a.u&&a.v+a.h>h.v&&h.v+h.h>a.v) throw Error('Hover covers warning')
            }

            // An expense rising from the same press must not cross its smog reading.
            const payment={u:h.u+h.w/2,v:h.v+h.h+50/camera.scale,cents:-500}
            const [label]=paymentPositions([payment],camera)
            const left=camera.x+h.u*camera.scale,bottom=camera.y+(h.v+h.h)*camera.scale
            if(label.x>left-90&&label.x<left+h.w*camera.scale+90&&label.y<bottom+90) throw Error('Expense covers gauges')
            return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        page.mouse.move(*badge)
        page.wait_for_function("pointer.over?.marker && pointer.over.id==='press1' && !sceneDirty", timeout=5000)
        assert js("""()=>{
            const h=pointer.over
            return $('#tip').getBoundingClientRect().top>=world.getBoundingClientRect().top+camera.y+(h.v+h.h)*camera.scale
        }""")
        capture("machine-air")
        js("delete state.air")
        page.mouse.move(10, 10)
        page.wait_for_function("""height=>shopMarkers.some(m=>m.kind==='station:press1'&&m.height===height)
            && !shopMarkers.some(m=>m.kind==='inspect')""", arg=compact, timeout=5000)
        js("""()=>{
            overlay='Wartung'
            render(state)
            if(!hits.some(h=>h.marker&&h.id==='press1')||shopMarkers.some(m=>m.kind==='inspect')) throw Error('Wrong maintenance gauge')
            overlay='Keine'
            render(state)
        }""")
        js("""()=>{
            const s=state
            const first=world.toDataURL()
            s.month=12*65
            s.presses[1].age=s.month
            render(s)
            updateUI(true)
            if(first===world.toDataURL()) throw Error('Factory stuck in 1950')
        }""")
        capture("late")

        # A real pause provides the time window for a drink or a bite. No snack while working.
        js("""()=>{
            const s=deserialize(serialize(state)),w=employee(s,5)
            Object.assign(w.agent,{x:5,y:5,targetX:5,targetY:5,dx:0,dy:0,activity:'talk'})
            const poses=new Set()
            for(const duration of [5,6]) {
                s.time=1.5
                s.meeting={until:s.time+duration}
                for(let i=0;i<duration*10;i++) {
                    poses.add(breakPose(s,w,'talk'))
                    s.time+=.1
                }
                delete s.meeting
            }
            if(!poses.has('coffee')||!poses.has('lunch')||breakPose(s,w,'talk')!=='talk') throw Error('Bad break')
        }""")

        check_quality(page)
        page.close()
        for width, height in ((1440, 900), (390, 844), (1024, 768)):
            dense_floor(browser, engine, {"width": width, "height": height}, width < 1400, errors)
        assert not errors, errors[:2]
        print(engine.name, "graphics OK")


with sync_playwright() as pw:
    check(pw.chromium)
    if "--all" in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
