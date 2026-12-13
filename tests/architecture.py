"""Exercise the actual district renderer, including construction, contact layers and changes of era."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


def check_lighting(js):
    # Compare identical pixels with the shift running and stopped, keeping ambient light constant.
    js("""()=>{
        const s=startShift(state.identity),p=plantAt(s,2),[x,y]=worksOrigin(2)
        const front=y+worksPlan(siteFor(p)).front
        const sample=([u,v])=>{
            const point=ctx.getTransform().transformPoint({x:u,y:v})
            const data=ctx.getImageData(point.x-2,point.y-2,5,5).data
            const rgb=[0,0,0]
            for(let i=0;i<data.length;i+=4) for(let j=0;j<3;j++) rgb[j]+=data[i+j]/25
            return rgb
        }
        const windowPoint=iso(x+2.74,front,2.06)
        focusMap(...windowPoint,2,false)
        function glazing(time,open) {
            s.time=time
            p.open=open
            render(s)
            return sample(windowPoint)
        }
        const day=glazing(0,false),runningDay=glazing(0,true)
        if(day.some((v,i)=>Math.abs(v-runningDay[i])>2)) throw Error('Daytime glazing changed')
        const off=glazing(25,false),on=glazing(25,true)
        if(off[2]<off[0]+10||on[0]<on[2]+30||off[2]-on[2]<20) throw Error('Dark factory window: '+[off,on])
        if(canSeeWorks(s,p)) throw Error('Window lighting granted access')

        // A single pane must survive different twilight strengths without allocating more sprites.
        const panes=()=>Array.from(layers).filter(([id])=>id.startsWith('pane-'))
        const warm=panes()
        for(const t of [16,18,21,24,28]) glazing(t,true)
        if(!warm.length||warm.length!==panes().length||warm.some(([id,img])=>layers.get(id)!==img))
            throw Error('Glazing cache churn at dusk')

        // Isolate both lamp heads from the ambient tint, once per road and generation.
        const lamps=drawStreetLamps
        try {
            for(const modern of [false,true]) for(const axis of [0,1]) {
                s.month=modern?releaseMonth(2025,11):0
                const {u,v,side}=streetLamps.find(lamp=>lamp.side===(axis?1:-1)&&lamp.depth>18)
                const beam=[u+side*35,v-98]
                focusMap(...beam,1.9,false)
                drawStreetLamps=(state,enqueue)=>lamps(state,enqueue,0)
                render(s)
                const dark=sample(beam)
                drawStreetLamps=lamps
                render(s)
                const bright=sample(beam)
                const channel=modern?2:0
                if(bright[channel]<dark[channel]+10) throw Error('Unlit street lamp: '+[axis,modern,dark,bright])
            }
        } finally { drawStreetLamps=lamps }
    }""")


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
                const plant=plantAt(state,id),site=siteFor(plant),[x,y]=worksOrigin(id)
                for(const level of [1,2]) {
                    const p={...plant,level},halls=[],people=[]
                    enqueueMachineHall(state,site,id,x,y,depth=>halls.push(depth),p)
                    gateHands(state,p,depth=>people.push(depth))
                    if(halls.length!==level||people.length!==2||Math.max(...halls)>=Math.min(...people)) {
                        throw Error('Gate contacts hidden by '+site.name+' at level '+level)
                    }
                }
            }""", plant)

        # Compare the completed frame with the same empty pavement. A queue check alone
        # misses a second hall, a parked limousine or a sign painted across a contact.
        js("""()=>{
            const s=startShift(state.identity),draw=gateHands
            const sample=(x,y,z)=>{
                const [u,v]=iso(x,y,z)
                const point=ctx.getTransform().transformPoint({x:u,y:v})
                return ctx.getImageData(point.x-3,point.y-3,6,6).data
            }
            for(const id of [1,2,3,7,9]) for(const level of [1,2]) {
                const p=plantAt(s,id),site=siteFor(p)
                s.month=releaseMonth(level===1?1976:2025,11)
                p.level=level
                p.earnings=level===1?0:plantCapital(p)/10
                showSite(id)
                render(s)
                const pair=visitingHands.filter(h=>h.p===p)
                if(pair.length!==2) throw Error('Missing gate contacts at '+site.name)
                focusMap(...iso(pair[0].x,pair[0].y,.7),level===1?1.1:2.1,false)
                render(s)
                const {a,b,vx,garden:[u,v]}=forecourt(id)
                const spots=pair.flatMap(({x,y})=>{
                    if(Math.abs(x-a)<(vx?2.1:1.05)&&Math.abs(y-b)<(vx?1.05:2.1)||
                       Math.abs(x-u)<1&&Math.abs(y-v)<1) throw Error('Occupied pavement at '+site.name)
                    return [1.16,.72,.16].map(z=>({x,y,z,body:sample(x,y,z)}))
                })
                try {
                    gateHands=()=>{}
                    render(s)
                } finally { gateHands=draw }
                for(const {x,y,z,body} of spots) {
                    const empty=sample(x,y,z)
                    if(!body.some((n,i)=>Math.abs(n-empty[i])>20))
                        throw Error('Hidden contact at '+[site.name,level,x,y,z])
                }
            }
        }""")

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

        check_lighting(js)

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
