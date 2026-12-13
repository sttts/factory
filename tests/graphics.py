"""Follow real transfers and check the artwork at high and low zoom in the offline game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


game = Path(__file__).resolve().parents[1] / "dist/Factory.html"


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
                    for(const period of [1950,1985,2016]) {
                        unique([0,1,6,12,24,36].map(n=>frame(()=>freightTruck(0,0,240,period,{id:2,n,total:36}))))
                    }
                    for(const type of [0,1]) for(const [vx,vy,turn] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[-1,0,1],[-1,0,-1]]) {
                        unique([0,1,vehicles[type].lot].map(qty=>frame(()=>{
                            const t={type,offset:1,material:2,qty,returning:!qty},pose={vx,vy,turn}
                            worksTruck(t,pose,freightFrame(t,pose))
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
        assert not errors, errors[:2]
        print(engine.name, "graphics OK")


with sync_playwright() as pw:
    check(pw.chromium)
    if "--all" in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
