"""Exercise the actual district renderer, including construction, contact layers and changes of era."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 820}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
        found_company(page)
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js("setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true);render(state)")

        # An exterior wall used to cover both contacts from head to ankle at supplier gates.
        for plant in (1, 2, 3):
            js("""id=>{
                showSite(id)
                render(state)
                const p=plantAt(state,id),site=siteFor(p),[x,y]=worksOrigin(id)
                const halls=[],people=[]
                enqueueMachineHall(state,site,id,x,y,depth=>halls.push(depth),p)
                gateHands(state,p,depth=>people.push(depth))
                if(!halls.length||!people.length||Math.max(...halls)>=Math.min(...people)) {
                    throw Error('Gate contacts hidden by '+site.name)
                }
            }""", plant)

        # Render the same stacks at three build stages. The last stage must taper and fit its cache.
        js("""()=>{
            const original=ctx,canvas=document.createElement('canvas')
            canvas.width=128
            canvas.height=196
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            try {
                const stacks=new Set()
                for(const era of [0,1,2,3]) {
                    let previous=0
                    for(const f of [.2,.6,1]) {
                        ctx.clearRect(0,0,128,196)
                        local(64,160,()=>stackShell(era,f))
                        const data=ctx.getImageData(0,0,128,196).data
                        const opaque=(x,y)=>data[4*(128*y+x)+3]>0
                        let height=0
                        for(let y=0;y<196;y++) for(let x=0;x<128;x++) {
                            if(!opaque(x,y)) continue
                            if(x<37||x>=91||y<38||y>=177) throw Error('Clipped stack')
                            height=Math.max(height,160-y)
                        }
                        if(height<=previous) throw Error('Stack did not grow')
                        previous=height
                        if(f===1&&(!opaque(44,150)||opaque(44,96))) throw Error('Missing taper')
                    }
                    stacks.add(canvas.toDataURL())
                }
                if(stacks.size!==4) throw Error('Indistinguishable eras')

                // Static fan housings can be cached independently from spinning blades.
                const blades=t=>{
                    ctx.clearRect(0,0,128,196)
                    local(34,90,()=>roofFans(0,0,0,1,t))
                    return canvas.toDataURL()
                }
                if(blades(0)===blades(.08)) throw Error('Frozen fan')

                // Cutting an opening must preserve glazing on the opposite wall and never leave a floating clock.
                const probe=(gap,x,y,z)=>{
                    const s={...state,openings:[cell(gap,0)]}
                    const [u,v]=iso(x,y,z)
                    ctx.clearRect(0,0,128,196)
                    local(64-u,98-v,()=>{boundary(s);workshopDetails(s)})
                    return ctx.getImageData(64,98,1,1).data
                }
                if(probe(11,11.5,.2,1.6)[3]||probe(2,2.65,.24,2.26)[3]) throw Error('Obstructed opening')
                const [r,g,b,a]=probe(11,.2,9.17,2.49)
                if(!a||r>=b) throw Error('Lost window in unmodified wall')
            } finally {setup(original)}
        }""")

        # Revisit the works after changing decades. Keep reusable views inside the cache budget.
        for year in (1950, 1975, 1995, 2025):
            for plant in (0, 1, 2, 3, 7):
                js("""([year,id])=>{
                    state.month=releaseMonth(year,11)
                    showSite(id)
                    render(state)
                    updateUI(true)
                    if(layers.pixels>layers.limit) throw Error('Cache budget exceeded')
                }""", [year, plant])
                if '--capture' in sys.argv and engine.name == 'chromium':
                    page.screenshot(path=Path(gettempdir()) / f'factory-architecture-{year}-{plant}.png')
        assert not errors, errors
        print(engine.name, 'architecture OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.firefox)
        check(pw.webkit)
