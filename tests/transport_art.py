"""Check period sprites and cargo handovers in the packed game at two zoom levels."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE')
        page.goto(game.as_uri())
        found_company(page)
        page.evaluate("setSpeed(0);setHints('off')")
        page.wait_for_function('Object.values(assets).every(img=>img.naturalWidth)')
        page.evaluate("""() => {
            const previous=ctx,pallet=railPallet,s=startShift()
            const canvas=document.createElement('canvas')
            canvas.width=700
            canvas.height=510
            setup(canvas.getContext('2d'))
            const t={elapsed:1,unloaded:0,cars:3,product:0}
            try {
                // A sealed batch changes hands exactly once, including on an exact tick boundary.
                for(let i=0;i<t.cars;i++) {
                    const pickup=railRun+(i+.3)*railCycle
                    const drop=railRun+(i+railDrop)*railCycle
                    for(const elapsed of [pickup-.01,pickup,drop-.01,drop]) {
                        const owners=[]
                        layers.clear()
                        Object.assign(t,{elapsed,unloaded:elapsed<drop?i:i+1})
                        railPallet=()=>owners.push('wagon')
                        railWagon(t,0,i,0)
                        railPallet=()=>owners.push('hoist')
                        railHoist(t,(_,paint)=>paint(),0,0)
                        if(t.unloaded>i) owners.push('platform')
                        if(owners.length!==1) throw Error('Batch '+i+' at '+elapsed+' held by '+owners)
                    }
                }
                railPallet=pallet
                Object.assign(t,{elapsed:1,unloaded:0})
                s.water.dock=true

                // The pedal path drives both knees through a full revolution.
                const length=([x,y],[a,b])=>Math.hypot(a-x,b-y)
                for(let i=0;i<64;i++) {
                    const {hip,knee,ankle,x,y}=cyclingPose(i*Math.PI/32)
                    if(!(Math.abs(length(hip,knee)-14)<1e-6&&Math.abs(length(knee,ankle)-14)<1e-6&&
                         Math.abs(Math.hypot(x+2,y+13)-6)<1e-6)) throw Error('Rider lost a pedal')
                }

                // A quarter wheel turn follows a quarter circumference on the road.
                const wheel=cycleWheel,turns=[]
                try {
                    cycleWheel=(axle,angle,era)=>{
                        turns.push(angle)
                        wheel(axle,angle,era)
                    }
                    cyclist(Math.PI*cycleRadius/(2*unit),1955)
                } finally {cycleWheel=wheel}
                if(turns.length!==2||turns.some(a=>Math.abs(a-Math.PI/2)>.0001)) throw Error('Sliding bicycle')
                for(const zoom of [.6,1.7]) {
                    const frame=draw=>{
                        ctx.resetTransform()
                        ctx.clearRect(0,0,canvas.width,canvas.height)
                        ctx.translate(350,348)
                        ctx.scale(zoom,zoom)
                        draw()
                        return canvas.toDataURL()
                    }
                    const unique=(label,frames)=>{
                        if(new Set(frames).size!==frames.length) throw Error('Duplicate '+label+' at '+zoom)
                    }
                    const years=[1955,1977,1998,2025]
                    const captures={}

                    // Measure both projected wheel hubs in the real traffic queue and compare
                    // them to forward motion. A mirrored front view cannot stand in for a back.
                    const hubs=[],views=[],rider=riderSprite
                    try {
                        cycleWheel=(axle,...args)=>{
                            hubs.push(ctx.getTransform().transformPoint({x:axle,y:-cycleRadius}))
                            wheel(axle,...args)
                        }
                        riderSprite=(img,id)=>{
                            views.push(img)
                            rider(img,id)
                        }
                        for(const lane of [2,3,4,5]) {
                            const car=streetCar(lane,0,0,0)
                            const pos=p=>{
                                const {x,y}=streetBody({...car,p},false)
                                return iso(x,y)
                            }
                            const [u,v]=pos(0),[a,b]=pos(1)
                            focusMap(u,v,zoom,false)
                            projectCamera()
                            const road={cars:[car],walkers:[],seconds:0}
                            const scene={network:{traffic:road},month:0}
                            frame(()=>local(-u,-v,()=>traffic(0,1950,(_,paint)=>paint(),scene)))
                            const [rear,front]=hubs.splice(0)
                            const k=(cycleAxles[1]-cycleAxles[0])*zoom/unit
                            if(Math.hypot(front.x-rear.x-k*(a-u),front.y-rear.y-k*(b-v))>.001)
                                throw Error('Cycle wheels not following lane '+lane)
                            if(views.pop()!==(b>v?assets.radfahrer:assets['radfahrer-ruecken']))
                                throw Error('Rider facing backwards on lane '+lane)
                        }
                    } finally {cycleWheel=wheel;riderSprite=rider}
                    const wagon=()=>at(0,-railY,0,()=>railWagon(t,0,0,shopEra(s)))
                    for(const year of years) {
                        s.month=releaseMonth(year)
                        const cart=(angle,load)=>{
                            s.lift.load=load
                            return frame(()=>forklift(s,{x:0,y:0,d:1,angle,gear:load?1:-1,reach:.24,steer:.12}))
                        }
                        const views=[0,1,2,3,4,5,6,7].map(i=>i*Math.PI/4)
                        unique('forklift and cargo',views.flatMap(a=>[cart(a,0),cart(a,5)]))
                        const samples={
                            wagon:frame(wagon),
                            forklift:cart(0,5),
                            port:frame(()=>{ctx.scale(.7,.7);latticeCrane(2,0,0,false,shopEra(s))}),
                            dock:frame(()=>at(4.7,-26,0,()=>dockConstruction(s))),
                            cyclist:frame(()=>cyclist(1,year))
                        }

                        // A stopped rider holds the same pose. The stem joins the handlebars
                        // and the frame even at the extremes of the weight shift.
                        if(frame(()=>cyclist(1,year))!==samples.cyclist) throw Error('Pedals moved at rest')
                        unique('pedalling',[0,.47,1.2].map(d=>{
                            const image=frame(()=>cyclist(d,year))
                            if(zoom>1) for(let height=43;height<=46;height++) {
                                const [x,y]=iso(10/unit,0,height/unit)
                                if(ctx.getImageData(350+x*zoom,348+y*zoom,1,1).data[3]<160)
                                    throw Error('Detached handlebar '+year)
                            }
                            return image
                        }))
                        for(const [key,value] of Object.entries(samples)) (captures[key]??=[]).push(value)
                    }
                    for(const [label,images] of Object.entries(captures)) unique(label,images)
                    // Sample the painted deck under the heel and toe of each shoe. Applying
                    // the isometric transform twice used to leave the front shoe in mid-air.
                    if(zoom>1) {
                        frame(()=>scooterChassis(0))
                        for(const near of [false,true]) {
                            const foot=scooterFoot(near,0)
                            if(foot.z!==scooterDeck.height) throw Error('Sole above deck')
                            for(const a of [-2,6]) for(const b of [-1.6,1.6]) {
                                const [u,v]=iso((foot.x+a)/unit,(foot.y+b)/unit,foot.z/unit)
                                const pixel=ctx.getImageData(350+u*zoom,348+v*zoom,1,1).data
                                if(pixel[3]<220) throw Error('Missing deck under shoe '+[near,a,b])
                            }
                        }
                        for(let i=0;i<=32;i++) {
                            const rear=scooterFoot(true,i/32)
                            if(rear.z<scooterDeck.height&&rear.y-2.5<scooterDeck.halfWidth)
                                throw Error('Shoe through deck')
                        }
                        if(scooterFoot(true,1).z>.01||scooterFoot(false,1).z!==scooterDeck.height)
                            throw Error('Scooter stance at red light')
                    }

                    // Both riders put a foot down at a stop and the wheels roll with distance.
                    unique('scooter poses',[1,2].flatMap(scooter=>[
                        {p:0,speed:0},{p:0,speed:1.72},{p:.12,speed:1.72}
                    ].map(pose=>frame(()=>electricScooter({lane:2,scooter,...pose})))))
                    unique('wagon contents',[0,2,3,4].map(product=>{
                        t.product=product
                        return frame(wagon)
                    }))
                    t.product=0
                }
            } finally {railPallet=pallet;setup(previous)}
        }""")

        # Follow the real draw queue through dusk. Reflected lanes must carry the headlight ahead of the tail.
        page.evaluate("""()=>{
            const s=state,lamp=vehicleLamp,detail=reduceEffects
            const cars=streetLanes.map(({dir},lane)=>streetCar(lane,dir*13,0,0))
            const lights=[]
            vehicleLamp=(x,y,power,tail,...rest)=>{
                const p=ctx.getTransform().transformPoint({x,y})
                lights.push({x:p.x,y:p.y,power,tail})
                lamp(x,y,power,tail,...rest)
            }
            try {
                for(const zoom of [.6,1.8]) for(const seconds of [0,30,60]) for(const car of cars) {
                    const {x,y}=streetBody(car,false)
                    focusMap(...iso(x,y),zoom,false)
                    s.time=seconds/secondsPerDay
                    s.network.traffic={seconds,walkers:[],cars:[car]}
                    lights.length=0
                    reduceEffects=zoom<1
                    render(s)
                    const power=factoryWeather(s).night
                    const count=power?(car.lane<2?3:2):0
                    if(lights.length!==count||lights.some(l=>l.power!==power))
                        throw Error('Wrong lights on lane '+car.lane+' at '+seconds)
                    if(!power) continue
                    const {vertical,dir}=streetLanes[car.lane]
                    const side=vertical?-dir:dir
                    const tail=lights.find(l=>l.tail)
                    const front=lights.filter(l=>!l.tail)
                    if(!tail||front.length!==count-1||front.some(l=>(l.x-tail.x)*side<=0||(l.y-tail.y)*dir<=0))
                        throw Error('Tail ahead on lane '+car.lane)
                }
            } finally {vehicleLamp=lamp;reduceEffects=detail}
        }""")
        print(engine.name, 'transport eras, cycling, turning forklift, cargo transfer and lights OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
