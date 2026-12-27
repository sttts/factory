"""Compare workshop sprites in the actual game canvas renderer, including rotation and build year."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from founding import found_company


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE')
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        count = page.evaluate("""()=>{
            setSpeed(0)
            const s=startShift(),old=ctx
            const c=document.createElement('canvas')
            c.width=c.height=320
            setup(c.getContext('2d'))
            const stamp=(type,age,progress=.17,rot=0,mode='running')=>{
                ctx.clearRect(0,0,c.width,c.height)
                const o={...footprint(type,0,0,rot),age,progress,health:100,status:'Läuft'}
                if(isFinisher(type)) {
                    const id=finishFamilies[type.slice(7)].products[0]
                    const phase=mode==='running'?progress:0
                    s.product=id
                    o.assetId=3
                    s.finishRun={assetId:3,steps:[{phase,state:phase?'Läuft':'Wartet'}]}
                    s.setup=mode==='setup'?{duration:5,remaining:2}:undefined
                    if(mode==='service') o.service=3
                    if(mode==='broken') o.health=0
                }
                local(160-(o.w-o.d)*dx/2,140,()=>paintBuildSample(s,o))
                return c.toDataURL()
            }
            const signatures=new Map()
            try {
                for(const type of [...Object.keys(departments),'control','press','fan','gen','well','filter',
                    'treatment','transformer','crane','conveyor','spares','store','seat',...finishTypes]) {
                    s.month=0
                    const start=stamp(type,0)
                    if(signatures.has(start)) throw Error(type+' shares the sprite of '+signatures.get(start))
                    signatures.set(start,type)
                    s.month=releaseMonth(2025)
                    if(start!==stamp(type,0)) throw Error(type+' changed with the calendar')
                    if(start===stamp(type,s.month)) throw Error(type+' has no new equipment in 2025')
                    if(type!=='press'&&start===stamp(type,0,.17,1)) throw Error(type+' ignored rotation')
                    if(type==='crane') {
                        // Only the installed crane at the active dock follows a hoist.
                        const dock=footprint('dock',9,10,0),crane={...craneSite(dock),age:0}
                        const bay={...s,objects:[dock,...dockRoads(s,dock),crane],lift:{targetDock:9,progress:.4,load:0}}
                        const shot=()=>{
                            ctx.clearRect(0,0,c.width,c.height)
                            const [u,v]=iso(crane.x,crane.y)
                            local(140-u,170-v,()=>paintBuildSample(bay,crane))
                            return c.toDataURL()
                        }
                        const parked=shot()
                        bay.lift.hoist='direct'
                        const lifting=shot()
                        if(parked===lifting) throw Error('Stationary trolley and chain')
                        bay.lift.targetDock=6
                        if(parked!==shot()) throw Error('Crane followed another dock')
                    }
                    if(isFinisher(type)) {
                        const states=['running','idle','setup','service','broken'].map(mode=>stamp(type,0,.17,0,mode))
                        if(new Set(states).size!==5) throw Error(type+' has indistinguishable states')
                    }
                    if(isFinisher(type)||departments[type]||type==='control') {
                        if(start===stamp(type,0,.39)) throw Error(type+' does not move while running')
                    }
                    if(isFinisher(type)||departments[type]||['control','seat','store','gen','crane','spares'].includes(type)) {
                        const eras=[1950,1970,1985,2005].map(y=>stamp(type,releaseMonth(y,11)))
                        if(new Set(eras).size!==4) throw Error(type+' has identical artwork in different eras')
                    }
                }
            } finally {
                setup(old)
            }
            return signatures.size
        }""")
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        exits = page.evaluate("""()=>{
            const s=state
            s.water.dock=true
            s.rail={product:0,cars:2,auto:false,train:null,received:0}
            s.month=releaseMonth(2010)
            s.time=MONTH*s.month
            const ids=products.map((p,id)=>id).filter(id=>{
                const r=productionRecipe(id)
                return r.delivery!=='truck'||r.family==='vehicle'
            })
            for(const product of ids) {
                const {delivery}=productionRecipe(product)
                const duration=handoverSeconds[delivery]
                const position=()=>{
                    if(delivery==='heavy'||delivery==='truck') {
                        const {x,y}=shippingPosition(s)
                        return [x,y,1]
                    }
                    const exit=dispatchMotion(s)
                    if(exit.product!==product||exit.delivery!==delivery) throw Error('Wrong handover '+product)
                    return departurePoint(exit)
                }
                const frame=zoom=>{
                    const [x,y,z]=position()
                    const [u,v]=iso(x,y,z)
                    Object.assign(camera,{u,v,zoom})
                    render(s)
                }
                s.product=product
                s.job={product,qty:12,name:products[product].name}
                s.delivered=12
                if(duration) {
                    s.outbound={product,delivery,duration,remaining:duration*.87}
                    frame(.75)
                    s.outbound.remaining=duration*.23
                    frame(1.55)
                    s.outbound.remaining=0
                }
                const before=position()
                delete s.outbound
                s.lastBill={...s.job,delivery}
                s.job=null
                s.lastShipment=s.time
                s.shipment={id:product,n:12}
                if(String(position())!==String(before)) throw Error('Jump at dispatch '+product)
                frame(1.55)
                s.time+=1.75/secondsPerDay
                if(String(position())===String(before)) throw Error('Stalled departure '+product)
                frame(.75)
                s.time+=6/secondsPerDay
                if(dispatchMotion(s)) throw Error('Stale handover '+product)
            }
            return ids.length
        }""")
        print(engine.name, count, "workshop sprites and", exits, "dispatch variants OK")


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.firefox)
        check(pw.webkit)
