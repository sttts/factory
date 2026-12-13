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
            c.width=c.height=224
            setup(c.getContext('2d'))
            const stamp=(type,age,progress=.17,rot=0)=>{
                ctx.clearRect(0,0,c.width,c.height)
                const o={...footprint(type,0,0,rot),age,progress,health:100,status:'Läuft'}
                local(112-(o.w-o.d)*dx/2,120,()=>paintBuildSample(s,o))
                return c.toDataURL()
            }
            const signatures=new Map()
            try {
                for(const type of [...Object.keys(departments),'control','press','fan','gen','well','filter',
                    'treatment','transformer','crane','conveyor','spares','store','seat']) {
                    s.month=0
                    const start=stamp(type,0)
                    if(signatures.has(start)) throw Error(type+' shares the sprite of '+signatures.get(start))
                    signatures.set(start,type)
                    s.month=releaseMonth(2025)
                    if(start!==stamp(type,0)) throw Error(type+' changed with the calendar')
                    if(start===stamp(type,s.month)) throw Error(type+' has no new equipment in 2025')
                    if(type!=='press'&&start===stamp(type,0,.17,1)) throw Error(type+' ignored rotation')
                    if(type==='crane') {
                        s.lift.progress=.4
                        if(start===stamp(type,0)) throw Error('Stationary trolley and chain')
                    }
                    if(departments[type]||type==='control') {
                        if(start===stamp(type,0,.39)) throw Error(type+' does not move while running')
                    }
                    if(departments[type]||['control','seat','store','gen','crane','spares'].includes(type)) {
                        const eras=[1950,1970,1985,2005].map(y=>stamp(type,releaseMonth(y,11)))
                        if(new Set(eras).size!==4) throw Error(type+' has identical artwork in different eras')
                    }
                }
            } finally {
                setup(old)
            }
            return signatures.size
        }""")
        print(engine.name, count, "workshop sprites OK")


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.firefox)
        check(pw.webkit)
