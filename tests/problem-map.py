"""Verify the live isometric problem layer, floor occlusion and independent badge targets."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_workshop, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def block_door(js):
    # Use the actual trolley blockage, the people in the doorway and a full press.
    js("""()=>{
        setHints('off')
        setSpeed(0)
        panels.replaceChildren()
        for(let i=0;i<5000&&!(state.cart.stopped&&state.presses[0].state==='Ausgabe voll');i++)
            tick(state,step/secondsPerDay)
        render(state)
        updateUI(true)
    }""")


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1440, 'height': 860}, locale='de-DE', has_touch=True)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_workshop(page)
        js = page.evaluate

        block_door(js)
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
            for(const [i,[x,y]] of lane.points.entries()) {
                if(!i) continue
                const [u,v]=lane.points[i-1]
                if(Math.abs(x-u)+Math.abs(y-v)!==1) throw Error('Cart cutting a corner')
            }
            const id='problem:'+root.id
            if(!hits.some(h=>h.marker&&h.id===id&&h.detail)) throw Error('Unlabelled pin')
            const [u,v]=iso(5.5,5.5,.035)
            const hot=hits.findLast(h=>h.id===id&&h.contains?.(u,v))
            if(!hot||hot.contains(hot.u,hot.v)||hot.contains(...iso(6.5,5.5,.035))) throw Error('Diamond picking')
            for(let x=Math.floor(liftHome);x<=Math.floor(liftBay);x++) {
                if(!hits.some(h=>h.id===id&&h.contains?.(...iso(x+.5,liftLane,.035)))) throw Error('Lift lane '+x)
            }
        }""")
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.screenshot(path=Path(gettempdir()) / 'factory-problem-door.png')

        # Dye the entire ground pass white, then black. Only bare pavement should change appreciably.
        js("""()=>{
            const draw=drawProblemFloor
            const p=state.presses[0],truck=shippingPosition(state)
            const staff=staffPoint(state,employee(state,0))
            const probes=[[p.x+1,p.y+1,1.3],staff,[truck.x,truck.y,1.25],[6.5,8.5,0]]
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
                target:machine,stage:'feed',point:equipmentPoint(machine),effects:new Map(),workers:new Set([s.posts[0]])}
            const b={...base,id:'pack:2',kind:'overload',stage:'pack',target:'pack',point:equipmentPoint(s.fittings[1]),
                level:'fault',workers:new Set([s.posts[3]]),effects:new Map()}
            const [x,y,t,rev]=[machine.x,machine.y,s.time,s.revision]
            const hot=point=>hits.some(h=>h.id==='problem:'+a.id&&h.contains?.(...iso(...point,.035)))
            try {
                report.ranked=[a,b]
                problemSelection=()=>a.id
                problemReducedMotion=()=>false
                reduceEffects=false

                // Read the small alpha mask at the live centres of a machine and its operator.
                const mask=flowShade.getContext('2d')
                const dim=id=>{
                    const h=hits.find(h=>h.id===id&&!h.marker&&!h.contains)
                    const x=(camera.x+camera.scale*(h.u+h.w/2))*flowShade.width/camera.width
                    const y=(camera.y+camera.scale*(h.v+h.h/2))*flowShade.height/camera.height
                    return mask.getImageData(x,y,1,1).data[3]
                }
                render(s)
                if(dim('problem:'+a.id)>8||dim('worker:0')>8||dim('problem:'+b.id)<60) throw Error('Press focus')
                problemSelection=()=>b.id
                render(s)
                if(dim('problem:'+b.id)>8||dim('worker:3')>8||dim('problem:'+a.id)<60) throw Error('Packing focus')
                problemSelection=()=>a.id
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
                const floor=drawProblemFloor,marks=drawProblemMarks
                const timed=draw=>(...args)=>{
                    const t=performance.now(),result=draw(...args)
                    paint+=performance.now()-t
                    return result
                }
                drawProblemFloor=timed(floor)
                drawProblemMarks=timed(marks)
                try {
                    for(let i=0;i<60;i++) {
                        tick(s,step/secondsPerDay)
                        render(s)
                        maxHits=Math.max(maxHits,hits.filter(h=>h.id.startsWith('problem:')).length)
                    }
                } finally {
                    setSpeed(0)
                    drawProblemFloor=floor
                    drawProblemMarks=marks
                    flowFrame.graph=graph
                }
                return {ms:(performance.now()-begin)/60,heat:paint/60,paths,maxHits,
                    people:s.workers.length,onShift:s.shiftSize,history:flowFrame.heat.size}
            }""")
            assert 0 < bench['paths'] <= 10 and 0 < bench['maxHits'] < 128 and bench['history'] <= 24, bench
            print('busy factory', bench)
        assert not errors, errors[:2]
        print(engine.name, 'isometric floor, routes, badges, zoom, layout change and fade OK')


def check_devices(engine):
    with engine.launch() as browser:
        for width, height, languages in ((390, 844, ('fr', 'it', 'es', 'zh', 'en', 'ja', 'de')),
                                         (667, 375, ('es',)), (844, 390, ('fr',)),
                                         (1024, 768, ('ja',)), (1440, 860, ('en',))):
            touch = width < 1300
            page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch,
                                    is_mobile=touch, device_scale_factor=2 if touch else 1)
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.set_default_timeout(10000)
            page.goto(game.as_uri(), timeout=30000)
            found_workshop(page)
            js = page.evaluate
            block_door(js)

            def activate(selector):
                control = page.locator(selector)
                if touch:
                    control.tap()
                else:
                    control.click()
                page.wait_for_function('!sceneDirty')

            def anchor():
                return js("""()=>{
                    const root=pressureHistory.get(state).ranked[0]
                    const h=hits.find(h=>h.marker&&h.id==='problem:'+root.id)
                    if(!h||h.w*camera.scale<36) throw Error('Missing or small pin')
                    const screen=([u,v])=>[camera.x+u*camera.scale,world.getBoundingClientRect().top+camera.y+v*camera.scale]
                    const badge=screen([h.u+h.w/2,h.v+h.h/2])
                    const point=screen(iso(...root.point))
                    if([point,badge].some(p=>document.elementFromPoint(...p)!==world)) throw Error('Obstructed '+[point,badge])
                    if(mapHit(...iso(...root.point.slice(0,2),.035))?.id!==h.id) throw Error('Missed floor')
                    const shelf=notificationShelf.getBoundingClientRect()
                    for(const mark of hits) if(mark.id.startsWith('problem:')&&mark.marker) {
                        const [x,y]=screen([mark.u+mark.w/2,mark.v+mark.h/2])
                        if(x+14>shelf.left&&x-14<shelf.right&&y-14<shelf.bottom) throw Error('Pin under notification')
                    }
                    const panel=$('#win-constraints')
                    const clipped=[...panel.querySelectorAll('button,h4,b,small,.content')]
                        .find(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1)
                    if(clipped) throw Error('Clipped '+clipped.textContent)
                    const bare=[...panel.querySelectorAll('button')].find(n=>!buttonHelp(n))
                    if(bare) throw Error('Missing help '+bare.dataset.action)
                    return badge
                }""")

            for language in languages:
                select_language(page, language)
                toolbar = '#tools [data-tool=constraints]'
                assert js("""sel=>{
                    const t=document.querySelector(sel)
                    const b=t.getBoundingClientRect()
                    return t.dataset.count==='1'&&t.getAttribute('aria-label')?.includes('1')&&b.left<40&&b.width>=36&&b.height>=36
                }""", toolbar), (width, language)
                activate(toolbar)
                page.wait_for_function('flowFrame?.overview && !sceneDirty')
                pin = anchor()
                if '--capture' in sys.argv and engine.name == 'chromium':
                    page.screenshot(path=Path(gettempdir()) / f'factory-problems-{width}-{language}.png', scale='css')

                # Activate the pin itself using a mouse or a finger. Both paths lead to the selected cause.
                if touch:
                    page.touchscreen.tap(*pin)
                else:
                    page.mouse.move(*pin)
                    page.locator('#tip').wait_for(state='visible')
                    wait = js('clockText(Math.floor(pressureHistory.get(state).ranked[0].age))')
                    assert wait in page.locator('#tip').inner_text()
                    page.mouse.click(*pin)
                page.wait_for_function("problemSelection(state)==='cart' && !sceneDirty")
                anchor()
                assert page.locator('#win-constraints .meter-station.watched').count() == 1
                activate('#win-constraints [data-action="floorPeriod:quarter"]')
                assert js('!problemSelection(state) && speed===0')
                activate('#win-constraints [data-action="floorPeriod:live"]')
                activate('#win-constraints [data-action="meterPick:cause"]')
                assert js("problemSelection(state)==='cart'")
                anchor()
                if language == languages[0]:
                    zoom = js('camera.zoom')
                    activate('#plus')
                    assert js('camera.zoom') > zoom
                    activate('#minus')
                    anchor()
                    still = js('problemReducedMotion()')
                    activate('.problem-guide summary')
                    activate('[data-action=problemMotion]')
                    assert js('problemReducedMotion()') != still
                activate('#win-constraints [data-action=close]')
                assert js('!flowFrame && speed===0')
                assert not errors, errors[:2]
            page.close()
            print(engine.name, width, 'toolbar, floor and pin, framing, translation and touch OK')


with sync_playwright() as pw:
    check(pw.chromium)
    check_devices(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check_devices(pw.webkit)
        check(pw.firefox)
