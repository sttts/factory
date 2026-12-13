"""Verify the live isometric problem layer, floor occlusion and independent badge targets."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1440, 'height': 860}, locale='de-DE', has_touch=True)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        # Use the actual trolley blockage, the people in the doorway and a full press.
        js("""()=>{
            setHints('off')
            setSpeed(0)
            panels.replaceChildren()
            state=startShift(state.identity)
            for(let i=0;i<5000&&!(state.cart.stopped&&state.presses[0].state==='Ausgabe voll');i++)
                tick(state,step/secondsPerDay)
            render(state)
            updateUI(true)
        }""")
        page.locator('#tools [data-tool=constraints]').click()
        page.wait_for_function('flowFrame?.overview && !sceneDirty')
        js("""()=>{
            const root=pressureHistory.get(state).ranked.find(r=>r.reason==='Durchgang blockiert')
            if(!root) throw Error('Missing crossing')
            const {nodes,problemPaths}=flowFrame.data
            for(const role of ['back','waiting','limit']) {
                if(!nodes.some(n=>n.role===role)) throw Error('Missing '+role)
            }
            const lane=problemPaths.find(p=>p.from.id==='cart'&&p.to.id==='cart')
            if(!lane.points.some(([x,y])=>x===5.5&&y===5.5)) throw Error('Missed real doorway')
            const id='problem:'+root.id
            if(!hits.some(h=>h.marker&&h.id===id&&h.detail)) throw Error('Unlabelled pin')
            const [u,v]=iso(5.5,5.5,.035)
            const hot=hits.findLast(h=>h.id===id&&h.contains?.(u,v))
            if(!hot||hot.contains(hot.u,hot.v)||hot.contains(...iso(6.5,5.5,.035))) throw Error('Diamond picking')
            if(!hits.some(h=>h.id===id&&h.contains?.(...iso(7.5,liftLane,.035)))) throw Error('Lift lane')
        }""")
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.screenshot(path=Path(gettempdir()) / 'factory-problem-door.png')

        # Dye the entire ground pass white, then black. Only bare pavement should change appreciably.
        js("""()=>{
            const draw=drawProblemFloor
            const p=state.presses[0],truck=shippingPosition(state)
            const [a,b]=staffPoint(state,employee(state,0))
            const probes=[[p.x+1,p.y+1,1.3],[a,b,.7],[truck.x,truck.y,1.25],[6.5,8.5,0]]
            const measure=fill=>{
                drawProblemFloor=s=>{
                    const result=draw(s)
                    tile(-9,-12,.055,32,32,fill,null)
                    return result
                }
                render(state)
                return probes.map(point=>{
                    const [x,y]=iso(...point)
                    const px=ctx.getTransform().transformPoint({x,y})
                    const data=ctx.getImageData(px.x-2,px.y-2,5,5).data
                    return data.reduce((n,x)=>n+x,0)
                })
            }
            try {
                const light=measure('#ffffff'),dark=measure('#000000')
                const diff=light.map((n,i)=>Math.abs(n-dark[i]))
                if(diff[3]<8000||diff.slice(0,3).some(d=>d>.15*diff[3])) throw Error('Floor over a sprite '+diff)
            } finally {drawProblemFloor=draw}
        }""")

        # The symbols still have distinct shapes if every colour is replaced with the same grey.
        js("""()=>{
            const saved=ctx,canvas=document.createElement('canvas'),prints=new Set()
            canvas.width=canvas.height=48
            setup(canvas.getContext('2d'))
            try {
                for(const role of ['limit','waiting','back','staff','risk']) {
                    const old=problemColors[role]
                    problemColors[role]='#999999'
                    try {
                        ctx.clearRect(0,0,48,48)
                        local(24,24,()=>problemBadge(role))
                        prints.add(canvas.toDataURL())
                    } finally {problemColors[role]=old}
                }
            } finally {setup(saved)}
            if(prints.size!==5) throw Error('Colour is the only cue')
        }""")

        # Move the same station and advance time. Its earlier footprint must never intercept taps.
        js("""()=>{
            const s=state,report=pressureHistory.get(s),saved=report.ranked
            const base={...saved[0],age:0,repeats:0,waitingShare:0},machine=s.presses[0]
            const selected=problemSelection,motion=problemReducedMotion,low=reduceEffects
            const ledger=serialize(s)
            const a={...base,id:'gauge:1',kind:'wear',level:'risk',reason:'Wartung nötig',
                target:machine,stage:'feed',point:equipmentPoint(machine),effects:new Map()}
            const b={...base,id:'pack:2',kind:'overload',stage:'pack',target:'pack',point:equipmentPoint(s.fittings[1]),
                level:'fault',workers:new Set([s.posts[3]]),effects:new Map()}
            const [x,y,t,rev]=[machine.x,machine.y,s.time,s.revision]
            const hot=point=>hits.some(h=>h.id==='problem:'+a.id&&h.contains?.(...iso(...point,.035)))
            try {
                report.ranked=[a,b]
                problemSelection=()=>a.id
                problemReducedMotion=()=>false
                reduceEffects=false
                const strong=problemStrength(a,0,null,true)
                if(problemStrength({...a,age:30,repeats:4},0,null,true)<=strong||
                    problemStrength(b,0,a.id,true)>=strong) throw Error('Intensity or isolation')
                for(const zoom of [.61,1.3,2.1]) {
                    focusMap(...iso(x+1,y+1,1),zoom,false)
                    render(s)
                    if(!hot([x+.5,y+.5])) throw Error('Lost hot spot at '+zoom)
                    const roles=new Set(flowFrame.data.nodes.map(n=>n.role))
                    if(!roles.has('staff')||!roles.has('risk')) throw Error('Lost independent causes')
                }
                machine.y=y-2
                a.point=equipmentPoint(machine)
                s.revision++
                render(s)
                if(hot([x+.5,y+.5])||!hot([machine.x+.5,machine.y+.5])) throw Error('Old hot spot')
                report.ranked=[]
                render(s)
                if(!flowFrame.heat.size||hits.some(h=>h.id.startsWith('problem:'))) throw Error('Stale action')
                s.time+=1/secondsPerDay
                render(s)
                if(flowFrame.heat.size) throw Error('Unbounded fade')
                problemReducedMotion=()=>true
                if(problemStrength(a,0,null,true)!==problemStrength(a,1,null,true)) throw Error('Unexpected pulse')
            } finally {
                Object.assign(machine,{x,y})
                s.time=t
                s.revision=rev
                report.ranked=saved
                problemSelection=selected
                problemReducedMotion=motion
                reduceEffects=low
            }
            if(serialize(s)!==ledger) throw Error('Inspecting changed saved data')
        }""")

        # Count graph rebuilds, rather than testing wall-clock speed on a shared CI runner.
        if engine.name == 'chromium':
            bench = js("""()=>{
                const s=state
                s.money=1000000
                for(let i=0;i<plots.length;i++)buyPlot(s,i)
                while(s.workers.length<2000)s.workers.push(candidate(s))
                s.revision++
                for(let i=0;i<120;i++)tick(s)
                readPressure(s)
                setSpeed(1)
                render(s)
                const graph=flowFrame.graph
                let paths=0,paint=0,maxHits=0
                flowFrame.graph=()=>{paths++;return graph()}
                const begin=performance.now()
                const floor=drawProblemFloor
                drawProblemFloor=s=>{
                    const t=performance.now(),data=floor(s)
                    paint+=performance.now()-t
                    return data
                }
                try {
                    for(let i=0;i<60;i++) {
                        tick(s,step/secondsPerDay)
                        render(s)
                        maxHits=Math.max(maxHits,hits.filter(h=>h.id.startsWith('problem:')).length)
                    }
                } finally {
                    setSpeed(0)
                    drawProblemFloor=floor
                    flowFrame.graph=graph
                }
                return {ms:(performance.now()-begin)/60,heat:paint/60,paths,maxHits,
                    people:s.workers.length,onShift:s.shiftSize,history:flowFrame.heat.size}
            }""")
            assert 0 < bench['paths'] <= 10 and 0 < bench['maxHits'] < 128 and bench['history'] <= 24, bench
            print('busy factory', bench)
        assert not errors, errors[:2]
        print(engine.name, 'isometric floor, routes, badges, zoom, layout change and fade OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
