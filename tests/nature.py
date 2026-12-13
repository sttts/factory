"""Exercise the countryside, seasons and occlusion in the packed game."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(engine):
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': 1280, 'height': 820}, locale='de-DE')
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto(game.as_uri())
        found_company(page)
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js("setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true);dismissButtonHelp()")

        # Count actual actors at the pond. Neither a pause nor a pan should change their poses.
        js("""()=>{
            const actors=[pondAngler,pondSwimmer,pondSkater]
            let count
            const wrap=i=>(...args)=>{count[i]++;actors[i](...args)}
            ;[pondAngler,pondSwimmer,pondSkater]=actors.map((_,i)=>wrap(i))
            const s=state
            s.rail={start:0,buildUntil:0}
            function frame(month,time,expected) {
                focusMap(...iso(...bathingPond),2.4,false)
                count=[0,0,0]
                s.time=time/secondsPerDay
                s.month=month
                render(s)
                if(String(count)!==expected) throw Error('Visitors '+count+' in month '+month)
                return world.toDataURL()
            }
            const summer=frame(8,1,'1,2,0')
            if(summer===frame(8,3,'1,2,0')) throw Error('Still water')
            frame(8,60,'0,0,0')
            frame(5,1,'1,0,0')
            frame(0,1,'1,0,0')
            const winter=frame(1,1,'0,0,2')
            if(winter===frame(1,2,'0,0,2')) throw Error('Skaters stood still')
            focusMap(...iso(-71,63),.4,false)
            render(s)
            if(summer!==frame(8,1,'1,2,0')) throw Error('Pond changed after panning')
            ;[pondAngler,pondSwimmer,pondSkater]=actors
            delete s.rail
        }""")

        # Compare actual pixels of the masonry and the upper fence rail with and without wildlife.
        js("""()=>{
            const s=state=startShift(state.identity),animals=meadowAnimals
            s.month=5
            focusMap(...iso(8,-3),2.7,false)
            function sample(x,y,z) {
                const [u,v]=iso(x,y,z)
                const p=ctx.getTransform().transformPoint({x:u,y:v})
                return ctx.getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data.join()
            }
            function image() {
                render(s)
                const wall=[],rail=[],field=[]
                for(let i=0;i<78;i++) {
                    const x=6+i*.05
                    rail.push(sample(x,-2.98,.55))
                    wall.push(sample(x+2.9,0,3.01))
                    field.push(sample(x,-4.3,.25))
                }
                return [wall.join(),rail.join(),field.join()]
            }
            let moved=false
            for(let t=0;t<20;t+=.5) {
                s.time=t/secondsPerDay
                meadowAnimals=()=>{}
                const [wall,rail,field]=image()
                meadowAnimals=animals
                const [w,r,f]=image()
                if(w!==wall||r!==rail) throw Error('Herd in front of wall or fence at '+t)
                moved||=f!==field
            }
            if(!moved) throw Error('Missing herd')

            // Put a passing sow right at the wall to force a projection overlap even on a short run.
            meadowAnimals=()=>{}
            const [wall]=image()
            meadowAnimals=(x,y,t,boars,enqueue)=>{if(x===8) animals(7,-2.6,0,true,enqueue)}
            if(image()[0]!==wall) throw Error('Animal or shadow painted on masonry')
            meadowAnimals=animals
            s.money=10000
            buyPlot(s,1)
            const runs=[]
            meadowAnimals=(x,y)=>runs.push([x,y])
            render(s)
            if(!s.parcels.includes(1)||runs.some(([x,y])=>plotAt(x,y)===1)) throw Error('Occupied field')
            meadowAnimals=animals
        }""")
        assert not errors, errors[:2]
        print(engine.name, 'nature OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
