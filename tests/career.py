"""Follow one signed employee, two product lines and a neighbouring director through two game slots."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company

root = Path(__file__).resolve().parents[1]
url = 'https://factory.example.test/'
legacy = (root / 'tests/fixtures/factory-1.json').read_text()


def play(engine):
    with engine.launch() as browser:
        errors = []
        context = browser.new_context(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        context.route(url, lambda route: route.fulfill(path=root / 'dist/Factory.html', content_type='text/html'))
        context.route(url + 'previous', lambda route: route.fulfill(body='Factory'))
        page = context.new_page()
        page.set_default_timeout(10000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        js = page.evaluate

        def act(action, scope=''):
            control = page.locator(f'{scope} [data-action="{action}"]').last
            assert control.evaluate('b=>!!buttonHelp(b)'), action
            control.click()

        def capture(tag, scope):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(7, 7)
                page.locator(scope).screenshot(path=Path(gettempdir()) / f'factory-career-{tag}.png')

        def found(name):
            page.locator('#gameMenu').click()
            page.locator('#newCompany').click()
            found_company(page, 'Anne von der langen Werkbank', name)
            js("setSpeed(0);setHints('off');panels.replaceChildren()")
            return js('gameId')

        # Use the normal migration and keep the original checkpoint readable.
        page.goto(url + 'previous')
        js("text=>localStorage.setItem('factory-autosave',text)", legacy)
        page.goto(url, timeout=30000)
        page.locator('#gameList [data-game="main"]').click()
        page.wait_for_function('hasControl')
        assert js("state.debt===100 && state.doors.has(6) && gameId==='main'")
        page.locator('#registrySecondary').click()
        first = found('Westfälische Blechwaren & Maschinenbau AG')

        # A recently hired colleague with high trust reports an actual problem, walks up and returns.
        js("openPanel('hire')")
        page.locator('#win-hire [data-fold=spontaneous] > summary').click()
        serial = js('state.applicants[0].serial')
        act(f'askApplicant:{serial}:how', '#win-hire')
        act('hire:0', '#win-hire')
        worker = js("""serial=>{
            panels.replaceChildren()
            const w=state.workers.find(a=>a.serial===serial)
            w.goodwill=40
            state.hours=10

            // A shared break can jam the doorway and trigger a different, mandatory visit first.
            sharedBreaks(state,false)

            // Make the slower drive urgent so the visit precedes routine shift advice.
            Object.assign(state.presses[0],{health:9,speed:.5,auto:false})
            advanceChronicle(state)
            window.walkToMeeting=until=>{
                for(let i=0;i<6800&&!until();i++) {
                    tick(state,step/secondsPerDay)
                    advanceWindowClock(state,step)
                    advanceBriefings(state)
                }
                if(!until()) throw Error(JSON.stringify(state.briefings))
            }

            // Follow one uninterrupted visit from the shop floor to the knock at reception.
            let visit,distance
            walkToMeeting(()=>{
                const v=state.briefings?.current
                if(!v) return false
                if(!visit&&v.phase==='walk') {
                    visit=v
                    distance=w.agent.distance
                }
                if(v!==visit||v.serial!==serial||v.key!=='wear-0') throw Error(JSON.stringify(v))
                return v.phase==='climb'
            })
            if(w.agent.distance<=distance||!atWork(w,'report')||cell(w.agent.x,w.agent.y)!==cell(...officeExit(state)))
                throw Error('Visitor did not walk to the stairs')
            walkToMeeting(()=>state.briefings.current===visit&&visit.phase==='knock')
            const o=state.fittings[0]
            focusMap(...iso(o.x+2,o.y+2,1.96),1.25,false)
            render(state)
            updateUI(true)
            return [w.name,w.application.story]
        }""", serial)
        assert js('briefingPose(state).waiting && decisionDesk.open')
        page.wait_for_function('briefingFocus?.arrived && briefingFocus.site.office')
        assert js("""()=>{
            const desk=decisionDesk.getBoundingClientRect(),map=world.getBoundingClientRect()
            return officeStairs(state).every(point=>{
                const [u,v]=iso(...point)
                const x=map.left+camera.x+u*camera.scale,y=map.top+camera.y+v*camera.scale
                return x<desk.left-12 && x>map.left && y>map.top && y<map.bottom
            })
        }""")
        page.wait_for_function('paymentCanvas.hidden')
        capture('reception', 'body')
        act('briefing:admit')
        page.wait_for_function('!admissions.has(state.briefings.current)')
        act('briefing:advice')
        act('briefing:thanks')
        js("walkToMeeting(()=>!state.briefings.current);panels.replaceChildren();state.hours=8;saveLocal('resume')")
        record = js("state.chronicle[0].id")
        page.reload(timeout=30000)
        page.wait_for_function('hasControl')
        assert js('state.chronicle[0].id') == record
        second = found('Werkstatt am Bach')
        assert second != first and js('!state.chronicle?.length && !state.hilde?.deals && !state.brandBook?.wolf')
        page.locator('#gameMenu').click()
        page.locator(f'#gameList [data-game="{first}"]').click()
        page.wait_for_function('id=>gameId===id && hasControl', arg=first)
        assert js('state.chronicle[0].id') == record

        # Advance to the launch dates and fill the physical lot. Contract, dispatch and mail use the game actions.
        js("""()=>{
            setSpeed(0)
            state.job=null
            state.autoOrder=false
            state.skills=products.map((_,i)=>i)
            window.careerMonth=m=>{
                panels.replaceChildren()
                state.month=m
                state.time=m*MONTH
                refreshMarket(state)
                advanceChronicle(state)
                publish(state)
            }
            window.shipLot=()=>{
                state.delivered=state.job.qty
                dispatch(state)
                state=deserialize(serialize(state))
                panels.replaceChildren()
            }
            careerMonth(278)
            showOffer(12)
        }""")
        assert 'Kolf I' in page.locator('#win-product [data-offer="12"]').inner_text()
        act('accept:12', '#win-product')
        js('shipLot()')
        buyer = js('state.lastBill.name')
        js('careerMonth(327);showOffer(25)')
        act('accept:25', '#win-product')
        js("shipLot();careerMonth(328);openPanel('paper')")
        assert 'Beschlag' in page.locator('#win-paper .buyer-letter').inner_text()
        act('panel:clients', '#win-paper .buyer-letter')
        act('findFitting', '#win-clients')
        js("careerMonth(329);openPanel('paper')")
        assert 'Regalboden' in page.locator('#win-paper .buyer-letter').inner_text()
        js("careerMonth(386);openPanel('paper')")
        assert buyer in page.locator('#win-paper .buyer-letter').inner_text()
        js('careerMonth(393);showOffer(20)')
        capture('mirror', '#win-product [data-offer="20"]')
        act('accept:20', '#win-product')
        js("shipLot();saveLocal('resume')")
        assert js('state.brandBook.wolf.replaced && state.chronicle.some(e=>e.end!=null)')

        # The visitor remembers the same slight when the company signs a controlling stake.
        js("state.money=20;visitSite(9);updateUI(true)")
        act('appointment:boss:9')
        assert js('!state.visit && !!state.hilde.refused[9]')
        js("state.money=100000;updateUI(true)")
        act('appointment:boss:9')
        js("state.visit.elapsed=state.visit.trip.total;advanceVisits(state,.1);updateUI(true);saveLocal('resume')")
        assert js("state.visit.line.startsWith('return')")
        snapshot = """()=>JSON.stringify([state.network.district,state.chronicle,state.brandBook,state.visit,
            state.news[0],state.workers.map(w=>[w.serial,w.name,w.application])])"""
        signed = js(snapshot)
        sibling = context.new_page()
        sibling.on('pageerror', lambda error: errors.append(str(error)))
        sibling.goto(url, timeout=30000)
        sibling.bring_to_front()
        sibling.locator(f'#gameList [data-game="{first}"]').click(timeout=10000)
        sibling.wait_for_function('hasControl && !games.open')
        sibling.evaluate("setLanguage('ja')")
        assert sibling.evaluate(snapshot) == signed
        page.bring_to_front()
        js("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function('hasControl')
        sibling.close()
        assert js(snapshot) == signed
        js("setLanguage('de');updateUI(true)")
        act('appointment:sign:0')
        assert js('holding(plantAt(state,9))===51')
        act('appointment:return')
        js("state.visit.elapsed=state.visit.trip.total;advanceVisits(state,.1);updateUI(true);saveLocal('resume')")
        page.reload(timeout=30000)
        page.wait_for_function('hasControl && !state.visit')
        js("setLanguage('de');panels.replaceChildren();openPanel('reception')")
        assert js("state.hilde.deals[9].tone==='snub' && hildeGesture(state)==='chair'")
        assert js("document.querySelector('.hilde-caption').textContent.includes(siteAt(state,9).owner)")
        capture('callback', '#win-reception')
        assert js("""serial=>{
            const w=state.workers.find(a=>a.serial===serial)
            return [w.name,w.application.story]
        }""", serial) == worker
        assert js("readSlot('autosave','main')") == legacy
        assert not errors, errors[:2]
        print(engine.name, 'legacy game, two companies, employee visit, Kolf, WILLI, control and callback OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
