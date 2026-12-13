"""Follow the first blocked delivery, compare refits and keep watches attached to the right machine."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1440, 'height': 850}, locale='de-DE', has_touch=True)
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-machines-{name}.png')

        def act(action, window='#windows > :last-child'):
            return page.locator(window + ' [data-action="' + action + '"]')

        # Use the real opening order and an actual coffee break, with no manufactured shortage.
        js("""()=>{
            setSpeed(0)
            panels.replaceChildren()
            state=startShift(state.identity)
            for(let i=0;i<5000&&!(state.cart.stopped&&state.presses[0].state==='Ausgabe voll');i++)
                tick(state,step/secondsPerDay)
            openPanel('press0')
            render(state)
            updateUI(true)
        }""")
        before = js('serialize(state)')
        assert js('state.cart.stopped && state.chatting && state.presses[0].buffer===6')
        head = page.locator('#win-press0 .station-summary')
        assert 'Durchgang blockiert' in head.inner_text()
        capture('jam')
        act('stationTab:improve').click()
        assert 'Werkzeugbau' in page.locator('#win-press0 .upgrades').inner_text()
        assert 'Durchgang blockiert' in head.inner_text()
        act('stationTab:staff').focus()
        page.keyboard.press('Enter')
        assert 'Stimmung' in page.locator('#win-press0').inner_text()
        act('stationCause').click()
        assert page.locator('#win-cart').is_visible()
        act('stationBack').click()
        assert page.locator('#win-press0 .station-person').is_visible()
        act('stationCause').click()
        act('compareDoor').click()
        page.locator('.projection.routes').wait_for(timeout=20000)
        capture('trial')
        assert js('serialize(state)') == before
        expected = js("""()=>{
            const rows=document.querySelectorAll('.projection span')
            return [rows[1],rows[3]].map(row=>parseInt(row.nextElementSibling.nextElementSibling.textContent))
        }""")
        page.locator('[data-edit=order]').click()
        assert js('state.money===175 && state.doors.has(6) && !!state.remodel')
        js("""()=>{
            state=deserialize(serialize(state))
            for(let i=0;i<MONTH*secondsPerDay/step;i++) tick(state,step/secondsPerDay)
            openPanel('production')
            render(state)
            updateUI(true)
        }""")
        actual = js('[refitResult(state).loaded,Math.round(refitResult(state).waits)]')
        assert actual == expected and actual[0] > 0 and actual[1] == 0, (actual, expected)
        assert 'Seit dem Umbau' in page.locator('#win-production .refit-result').inner_text()

        # Desktop comparison, compact tab bar and keyboard/touch controls in every language.
        js("panels.replaceChildren();openPanel('press0')")
        act('stationPin').click()
        act('panelStar').click()
        js("openPanel('press1');render(state);updateUI(true)")
        assert js("""()=>{
            const a=$('#win-press0'),b=$('#win-press1')
            return !a.classList.contains('stowed')&&a.offsetLeft>=b.offsetLeft+b.offsetWidth
        }""")
        capture('pinned')
        page.set_viewport_size({'width': 390, 'height': 844})
        act('switchWindow:win-press0').tap()
        assert js("panels.lastElementChild.id==='win-press0'")
        for language in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            page.locator('#language').select_option(language)
            act('stationTab:staff').tap()
            act('stationTab:improve').tap()
            act('stationTab:run').tap()
            assert js("""()=>{
                const c=$('#win-press0 .content')
                return c.scrollWidth<=c.clientWidth+1&&[...$('#win-press0').querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), language
            if language == 'fr':
                capture('phone')
        act('stationTab:staff').tap()
        act('stationTrain:0').tap()
        assert 'Im Lehrgang' in head.inner_text() and js('state.workers[0].training===1')
        page.set_viewport_size({'width': 1440, 'height': 850})

        # Two identical movable machines must never share actions, stars or pinned windows.
        js("""()=>{
            panels.replaceChildren()
            state=startShift(state.identity)
            state.money=2200
            for(const [x,y] of [[1,1],[8,8]]) addBuilding(state,footprint('stamp',x,y,0))
            for(let i=0;i<900;i++) tick(state)
            openStation(state,state.objects[0])
            render(state)
            updateUI(true)
        }""")
        act('stationPin').click()
        act('panelStar').click()
        js('openStation(state,state.objects[1]);updateUI(true)')
        act('machinePower', '.window[id^=held-object]').click()
        assert js('state.objects[0].stopped && !state.objects[1].stopped')
        js("""()=>{
            const draft=newRemodel(state)
            editRemodel(draft,{kind:'move',target:draft.draft.objects[0],x:1,y:2,rot:0})
            if(!orderRemodel(state,draft)) throw Error(reviewRemodel(draft).issue)
            const saved=deserialize(serialize(state))
            enterGame(saved,null,0)
            updateUI(true)
        }""")
        page.locator('[data-panel="shortcuts"]').click()
        assert '2 / 3' in page.locator('#win-shortcuts').inner_text()
        act('jumpFavorite:0').click()
        assert js('selected===state.objects[0]')
        act('reviewSale').click()
        act('sell').click()
        assert js('state.objects.length===1 && shortcutList(state).length===0')
        # A saved works shortcut must open that same site, even after visiting a neighbour.
        js("panels.replaceChildren();openPanel('production')")
        act('panelStar').click()
        js("visitSite(1)")
        act('panelStar').click()
        js("visitSite(2);enterGame(deserialize(serialize(state)),null,0)")
        page.locator('[data-panel="shortcuts"]').click()
        act('jumpFavorite:1').click()
        assert js("siteIndex===1&&panels.lastElementChild.id==='win-plant'")
        page.locator('[data-panel="shortcuts"]').click()
        act('jumpFavorite:0').click()
        assert js("panels.lastElementChild.id==='win-production'")
        assert not errors, errors[:3]
        print(engine.name, 'machine windows and test run OK', actual)


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
