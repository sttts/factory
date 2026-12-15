"""Exercise role-specific callbacks in a real district and transfer the same meeting to another tab."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company

root = Path(__file__).resolve().parents[1]


def play(engine):
    with engine.launch() as browser:
        context = browser.new_context(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        # A shared origin is necessary for reliable storage events on WebKit as well as Chromium.
        url = 'https://factory.example.test/'
        context.route(url, lambda route: route.fulfill(path=root / 'dist/Factory.html', content_type='text/html'))
        page = context.new_page()
        page.set_default_timeout(6500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        director = 'Wilhelmine von Blechschmidt-Kupfer'
        found_company(page, director, 'Walzwerk Blechschmidt & Partner')
        js = page.evaluate

        def click(action):
            button = page.locator(f'[data-action="appointment:{action}"]').last
            assert button.evaluate('b=>!!buttonHelp(b)'), action
            button.click()

        def arrive():
            js("state.visit.elapsed=state.visit.trip.total;advanceVisits(state,.1);updateUI(true)")

        def capture(tag, win='visit'):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(6, 6)
                page.locator('#win-'+win).screenshot(path=Path(gettempdir()) / f'factory-rivals-D-{tag}.png')

        js("setSpeed(0);panels.replaceChildren();visitSite(9);updateUI(true)")
        assert not page.locator('[data-action^="worksFocus:"]').count()
        click('boss:9')
        assert js("!state.visit && rivalContact(state,plantAt(state,9)).door.startsWith('snub')")
        assert director in page.locator('#win-plant .visit-question').inner_text()
        page.locator('#win-plant .visit-answer').scroll_into_view_if_needed()
        capture('snub', 'plant')
        js("state.money=100000;updateUI(true)")
        click('boss:9')
        arrive()
        assert js("state.visit.line.startsWith('return')")
        js('saveLocal("resume")')
        snapshot = """()=>JSON.stringify([state.network.district,state.network.plants.map(rivalOffice),
            state.visit.line,state.visits.recent,rivalContact(state,plantAt(state,9))])"""
        before = js(snapshot)
        page.reload(timeout=30000)
        page.wait_for_function("state.visit?.stage==='meeting' && hasControl")
        assert js(snapshot) == before

        # A browser handover must not redraw from a new district or advance the exchange.
        sibling = context.new_page()
        sibling.set_default_timeout(6500)
        sibling.on('pageerror', lambda error: errors.append(str(error)))
        sibling.goto(url, timeout=30000)
        sibling.bring_to_front()
        slot = js('gameId')
        sibling.locator(f'#gameList [data-game="{slot}"]').click(timeout=6500)
        sibling.wait_for_function('hasControl && !games.open')
        assert sibling.evaluate(snapshot) == before
        page.bring_to_front()
        js("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function('hasControl')
        sibling.close()
        assert js(snapshot) == before

        # Older saves may have exhausted the topic. Redraw it without changing the saved meeting.
        assert js("""()=>{
            const previous=state.visit.line
            delete state.visit.line
            const before=JSON.stringify(state.visits)
            const html=visitSpeech(state,state.visit)
            const fresh=rivalLines.get(liveMeetingLine(state,state.visit)).every(text=>html.includes(text))
            state.visit.line=previous
            return fresh&&before===JSON.stringify(state.visits)
        }""")

        for width, height in [(1366, 850), (768, 1024), (390, 844)]:
            page.set_viewport_size({'width': width, 'height': height})
            for code in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
                js('code=>{languageChoice=code;updateLanguage()}', code)
                assert js(snapshot) == before
                assert js("""()=>{
                    const win=$('#win-visit'),host=siteAt(state,9)
                    return rivalLines.get(state.visit.line).every(text=>win.innerText.includes(tr(text)))&&
                      win.innerText.includes(tr(host.owner))&&win.innerText.includes(tr(host.name))&&
                      win.querySelector('.visit-question').textContent.includes(state.identity.directorName)&&
                      [...win.querySelectorAll('.visit-question,.speech,.visit-sheet')].every(e=>e.scrollWidth<=e.clientWidth+1)
                }"""), (width, code, page.locator('#win-visit').inner_text())
                assert js("""()=>Object.entries(visitReplies).every(([type,text])=>{
                    const html=visitSpeech(state,{...state.visit,result:{type}})
                    return html.includes(text)&&messages.get(text)[language]
                })""")
                if (width, code) in [(1366, 'de'), (390, 'ja'), (768, 'fr')]:
                    capture(f'{width}-{code}')
        js("languageChoice='de';updateLanguage()")
        click('sign:0')
        assert js("state.visit.line.startsWith('acquired')&&holding(plantAt(state,9))===51")
        capture('acquired')
        click('return')
        arrive()
        assert js("!state.visit && visitRecord(state,plantAt(state,9),'refusals')===0")
        assert not errors, errors[:2]
        print(engine.name, 'rival return, district handover, 21 layouts and controlling stake OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
