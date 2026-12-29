"""Follow the representative from the lunch break to the gate and back in the packaged game."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import found_company, select_language


dist = Path(__file__).resolve().parents[1] / 'dist'


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 810}, locale='de-DE', has_touch=True)
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((dist / 'Factory.html').as_uri(), timeout=60000)
        found_company(page)
        page.wait_for_function('Object.values(assets).every(img=>img.naturalWidth)')
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=dist / f'{name}.png')

        # Use the normal election, route planning and briefing clock. Only force the downturn and ballot draw.
        js("""()=>{
            setHints('off')
            setSpeed(0)
            panels.replaceChildren()
            state=startShift(state.identity)
            const s=state
            window.advance=days=>{
                for(let i=0;i<days*secondsPerDay/step;i++) {
                    tick(s,step/secondsPerDay)
                    if(i%6===0) advanceBriefings(s)
                }
            }
            window.focusAt=(x,y,z,zoom)=>{
                updateUI(true)
                focusMap(...iso(x,y,z),zoom,false)
                render(s)
            }
            window.rep=()=>{
                const w=unionRepresentative(s)
                return hits.find(h=>h.id==='worker:'+s.workers.indexOf(w))
            }
            s.mood=31
            unionMonth(s)
            advance(7)
            focusAt(5.7,5.5,1.1,2.4)
        }""")
        assert js("state.unionWarned&&!state.union&&state.meeting?.until>state.time")
        capture('union-lunch')
        js("""()=>{
            const s=state
            unionMonth(s)
            const seed=s.seed
            s.seed=0
            if(!bargain(s,'refuse')||!s.refusal.walkout) throw Error('ballot')
            s.seed=seed
            for(let i=0;i<200&&!briefingPose(s)?.waiting;i++) advance(.1)
            focusAt(8,2,2.2,2.4)
        }""")
        assert js("briefingPose(state)?.waiting&&rep()?.summary===unionRepresentative(state).name&&!pendingBriefing(state)")
        capture('union-office')

        # The real next payday starts the strike. Wait for the last colleague before checking their hands.
        js("""()=>{
            const s=state
            advance(MONTH-s.time+10)
            window.gate=()=>focusAt(6.7,13,1.3,2.05)
            window.boards=()=>{
                const drawn=[]
                const orig=drawPlacard
                drawPlacard=c=>{drawn.push([tr(c.line),c.wind]);orig(c)}
                try {gate()} finally {drawPlacard=orig}
                return drawn
            }
            gate()
        }""")
        assert js("state.strike&&state.workers.every(w=>atWork(w,'talk'))")
        assert js("new Set(state.workers.map(w=>cell(w.agent.x,w.agent.y))).size===state.workers.length")
        assert js("rep()?.summary===unionRepresentative(state).name&&rep()?.detail==='Streik'")
        capture('gate-rally')
        first = js("boards().map(([line])=>line)")
        assert len(set(first)) == 3, first
        js("advance(5)")
        assert js("boards().map(([line])=>line)") != first
        capture('gate-placards')

        # On the reduced-motion setting the signs stay steady and all translations fit two lines.
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function("problemReducedMotion()")
        for code in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
            select_language(page, code)
            assert js("""()=>{
                const cards=boards()
                return cards.length===3&&cards.every(([label,wind])=>!wind&&label.split('/').length<=2)&&
                    picketLines.every(k=>tr(k).split('/').length===2&&(language==='de'||tr(k)!==k))
            }"""), code
        select_language(page, 'de')
        # Firefox's touch emulation sends mouse events without pointer events. Replay the very same
        # saved strike in a mouse context and check both actual canvas inputs against the elected serial.
        def select_delegate(target, touch):
            x, y = target.evaluate("""()=>{
                focusMap(...iso(6.7,13,1.3),2.05,false)
                render(state)
                const id='worker:'+state.workers.indexOf(unionRepresentative(state))
                const h=hits.find(item=>item.id===id),r=world.getBoundingClientRect()
                return [r.left+camera.x+(h.u+h.w/2)*camera.scale,r.top+camera.y+(h.v+h.h/2)*camera.scale]
            }""")
            (target.touchscreen.tap if touch else target.mouse.click)(x, y)
            target.locator('#win-workerTalk').wait_for()
            assert target.evaluate("state.workers[personIndex]===unionRepresentative(state)")

        mouse = browser.new_page(viewport={'width': 1280, 'height': 810}, locale='de-DE')
        mouse.set_default_timeout(12000)
        mouse.on('pageerror', lambda error: errors.append(str(error)))
        mouse.goto((dist / 'Factory.html').as_uri(), timeout=60000)
        found_company(mouse)
        mouse.evaluate("""data=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=deserialize(data)
            updateUI(true)
        }""", js('serialize(state)'))
        select_delegate(mouse, False)
        mouse.close()
        page.bring_to_front()
        select_delegate(page, True)

        # A paid lunch clears the pickets immediately. Both drivers actually walk back to their vehicles.
        js("panels.replaceChildren();updateUI(true)")
        page.locator('[data-event="strike"] .alarm-action').tap()
        page.locator('#win-union [data-action="pact:meal"]').tap()
        assert js("!state.strike&&state.pact.meal&&boards().length===0")
        js("panels.replaceChildren();advance(.65);gate()")
        assert js("[2,7].every(i=>employee(state,i).agent?.activity==='board')")
        capture('gate-return')
        js("advance(10);focusAt(6,5.5,1,1.43)")
        assert js("[2,7].every(i=>!employee(state,i).agent)&&state.presses.some(p=>p.state!=='Streik')")
        capture('gate-after')
        assert not errors, errors
        print(engine.name, 'Lunch, reception, rotating signs, employee selection and return OK', flush=True)


with sync_playwright() as playwright:
    for browser_engine in (playwright.chromium, playwright.webkit, playwright.firefox):
        check(browser_engine)
