"""Follow real transfers and check the artwork at high and low zoom in the offline game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


game = Path(__file__).resolve().parents[1] / "dist/Factory.html"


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
        s.presses[0].health=6
        s.presses[1].health=14
        Object.assign(camera,{zoom:.405/baseScale(),u:-55,v:195})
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
    page.close()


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
                }
            } finally {setup(original)}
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
            Object.assign(s.job,{product:2,qty:19,price:6})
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

        # A healthy machine stays quiet until the pointer or maintenance view asks for details.
        point = js("""()=>{
            const h=hits.find(item=>item.id==='press1'),r=world.getBoundingClientRect()
            if(hits.some(item=>item.id==='press1'&&item.marker)) throw Error('Permanent gauge')
            return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        page.mouse.move(*point)
        page.wait_for_function("hits.some(h=>h.marker&&h.id==='press1')", timeout=5000)
        page.mouse.move(10, 10)
        page.wait_for_function("!hits.some(h=>h.marker&&h.id==='press1')", timeout=5000)
        js("""()=>{
            overlay='Wartung'
            render(state)
            if(!hits.some(h=>h.marker&&h.id==='press1')) throw Error('Missing maintenance gauge')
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
