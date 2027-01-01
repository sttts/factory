"""Meet real moving residents by mouse and touch in the offline build."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check_fences(page):
    # Compare the real queue with the same panels painted before the two passing neighbours.
    page.evaluate("""()=>{
        const previous=ctx,canvas=document.createElement('canvas'),s=startShift()
        canvas.width=480
        canvas.height=320
        setup(canvas.getContext('2d',{willReadFrequently:true}))
        try {
            for(const vertical of [false,true]) for(const zoom of [1,2.4]) {
                const p=vertical?6:9
                const [u,v]=vertical?iso(15.5,p,.7):iso(p,14.7,.7)
                focusMap(u,v,zoom,false)
                projectCamera()
                ctx.setTransform(zoom,0,0,zoom,240-u*zoom,160-v*zoom)
                const sample=items=>{
                    ctx.clearRect(u-240,v-160,480,320)
                    for(const item of items) item.draw()
                    return ctx.getImageData(0,0,480,320).data
                }
                const byDepth=(a,b)=>a.depth-b.depth
                for(const grade of [0,3]) {
                    const panels=[]
                    yardEdges(s,(depth,draw)=>panels.push({depth,draw}),grade,0)
                    panels.sort(byDepth)
                    if(!panels.length) throw Error('Missing fence')
                    for(const offset of [0,.28,.62,.94]) {
                        const walkers=[0,2].map(lane=>({lane:lane+Number(vertical),serial:8+lane,
                            p:p+offset+(lane?1:-1),waiting:false}))
                        const people=[]
                        pavementScene(0,{walkers},(depth,draw)=>people.push({depth,draw}))
                        const passers=people.slice(-2)
                        if(passers.length!==2) throw Error('Missing pedestrians')
                        const expected=sample(panels.concat(passers.sort(byDepth)))
                        const actual=sample(passers.concat(panels).sort(byDepth))
                        if(actual.some((n,i)=>n!==expected[i])) throw Error('Fence covered a passer-by '+[vertical,grade,offset])
                    }
                }
            }

            // Both lanes of a new dock must stay open in the plank and garden fences after reload.
            focusMap(...iso(9,14),1,false)
            projectCamera()
            const countAtGate=state=>[0,3,'lamps'].map(grade=>{
                let count=0
                const enqueue=()=>count++
                if(grade==='lamps') drawStreetLamps(state,enqueue,0)
                else yardEdges(state,enqueue,grade,0)
                return count
            })
            // The rear approach needs room to turn. A gantry also clears the street lamp at tile 10.
            for(const x of [6,9]) {
                const yard=startShift(),dock=footprint('dock',x,10,0)
                yard.money=10000
                yard.network.upgrades.push(10)
                const before=countAtGate(yard)
                const plan=newRemodel(yard)
                editRemodel(plan,{kind:'add',cells:[dock]})
                if(x===9) editRemodel(plan,{kind:'add',cells:[craneSite(dock)]})
                const quote=reviewRemodel(plan)
                if(quote.issue) throw Error(quote.issue)
                applyRemodel(yard,plan.draft,quote,false)
                for(const state of [yard,deserialize(serialize(yard))]) {
                    const after=countAtGate(state)
                    if(after.some((n,i)=>before[i]-n!==[2,2,x===9?1:0][i])) throw Error('Obstructed driveway '+[before,after])
                }
            }
        } finally {setup(previous)}
    }""")


def check(engine, touch=False):
    with engine.launch() as browser:
        viewport = {'width': 390, 'height': 844} if touch else {'width': 1360, 'height': 850}
        page = browser.new_page(locale='de-DE', viewport=viewport, has_touch=touch)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri())
        page.set_default_timeout(5500)
        found_company(page)
        js = page.evaluate
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity)
            for(let i=0;i<60*7;i++) tick(state,step/secondsPerDay)
            focusMap(...iso(17.5,16.9,1),1.7,false)
            render(state)
            updateUI(true)
        }""")
        if '--capture' in sys.argv and not touch:
            page.screenshot(path='/private/tmp/factory-ped-check.png')
        if not touch:
            check_fences(page)

        # Use the actual hit map and keep the mouse down while the car moves out from under it.
        for mode, route in [('Im Auto', 0), ('Im Auto', 1), ('Mit dem Rad', 2), ('Zu Fuß', 3), ('Mit dem E-Roller', 7)]:
            x, y, name, teaser = js("""route=>{
                panels.replaceChildren()
                if(route===2) for(let i=0;i<60*4;i++) tick(state,step/secondsPerDay)
                if(route===7) {
                    state.month=scooterDebut+12
                    state.time=state.month*MONTH+16.5
                    state.network.traffic=initialTraffic(motionTime(state),true,[],state.month)
                }
                const road=state.network.traffic
                const nearest=items=>items.sort((a,b)=>Math.abs(a.p-14)-Math.abs(b.p-14))[0]
                const car=route===3?null:nearest(road.cars.filter(c=>c.lane===(route===7?2:route)&&(route!==7||c.scooter===1)))
                const walker=nearest(road.walkers.filter(w=>w.lane===route-3))
                const {x,y}=car?streetBody(car,true):{x:walker.p,y:walkingLanes[walker.lane].fixed}
                focusMap(...iso(x,y,1),1.55,false)
                render(state)
                updateUI(true)
                const box=world.getBoundingClientRect()
                for(const h of hits) {
                    if(h.citizen?.route!==route) continue
                    const u=h.u+h.w/2,v=h.v+h.h/2
                    if(mapHit(u,v)?.citizen!==h.citizen) continue
                    const left=box.left+camera.x+u*camera.scale,top=box.top+camera.y+v*camera.scale
                    if(left>innerWidth*.22&&left<innerWidth*.72&&top>180&&top<innerHeight-160)
                        return [left,top,h.citizen.name,h.detail]
                }
                throw Error('No visible target on route '+route)
            }""", route)
            if touch:
                page.touchscreen.tap(x, y)
            else:
                page.mouse.move(x, y)
                tip = page.locator('#tip')
                tip.wait_for(state='visible')
                assert all(t in tip.inner_text() for t in (name, mode, teaser)), tip.inner_text()
                page.mouse.down()
                if route == 0:
                    js("""()=>{
                        for(let i=0;i<120;i++) tick(state,step/secondsPerDay)
                        render(state)
                        updateUI(true)
                    }""")
                page.mouse.up()
            panel = page.locator('#win-street')
            panel.wait_for(state='visible')
            assert name in panel.inner_text() and mode in panel.inner_text(), panel.inner_text()
            assert panel.locator('.speech p').inner_text() != teaser
            if route in (2, 7):
                assert js("""()=>{
                    const win=document.getElementById('win-street'),person=win.interview.person
                    const data=win.querySelector('.speech canvas').getContext('2d').getImageData(0,0,160,160).data
                    return person.rider===0&&!person.female&&data.filter((alpha,i)=>i%4===3&&alpha>100).length>6000
                }""")
            for question in ('brand', 'goods', 'town', 'brand'):
                panel.locator(f'[data-action="askStreet:{question}"]').click()
                assert panel.locator('blockquote p').inner_text()
            assert js('state.streetPoll.length') == (route + 1 if route < 7 else 5)
            if route == 3:
                assert js("meetMayor(state,'donate')")
                panel.locator('[data-action="askStreet:town"]').click()
                assert 'Feuerwehr' in panel.locator('blockquote').inner_text()
                assert 'Nachfrage durch Spenden' in panel.locator('.street-report').inner_text()
                if '--capture' in sys.argv and not touch:
                    page.mouse.move(150, 200)
                    page.screenshot(path='/private/tmp/factory-ped-survey.png')
                panel.locator('[data-action="volumes:0"]').click()
                assert '1 / 4' in page.locator('#win-volumes .street-report').inner_text()

        # All seven languages have real stories, questions and replies.
        assert js("""()=>{
            for(const code of Object.keys(languageNames)) {
                if(code==='de') continue
                setLanguage(code)
                for(const line of [...streetTales.flat(),...Object.values(streetReplies).flat(),...Object.values(streetQuestions).flat()])
                    if(tr(line)===line) throw Error(code+' '+line)
            }
            setLanguage('de')
            return deserialize(serialize(state)).streetPoll.length===5
        }""")
        assert not errors, errors[:2]
        print(engine.name, 'touch' if touch else 'mouse', 'street interviews and donations OK')


with sync_playwright() as pw:
    engines = [pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]
    for engine in engines:
        check(engine)
        check(engine, touch=True)
