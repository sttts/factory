"""Non-modal company calls, durable preferences and live handoff of the same invitation."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_workshop, select_language


url = 'https://factory.test/'
game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def run(engine):
    errors = []
    with engine.launch() as browser, browser.new_context(locale='de-DE', has_touch=True) as context:
        context.set_default_timeout(18000)
        context.route(url, lambda route: route.fulfill(path=game, content_type='text/html'))
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        page = context.new_page()
        page.goto(url)
        found_workshop(page)
        js = page.evaluate
        slot = js('gameId')
        card = page.locator('#officeCall')
        js('setSpeed(1);advanceClock(2.2);updateUI(true);setSpeed(0)')
        call = js('state.guidance.call')
        assert call['topic'] == 'first' and card.is_visible()
        assert '120 × Blechdosen' in card.inner_text() and '200 M' in card.inner_text()
        assert js("!decisionDesk.open && coach.hidden && state.job && state.purchase && state.money===200")
        original = card.inner_text()

        # A separate optional survey may hold focus. No call control can answer it or dismiss the call.
        js("""()=>{
            const form=document.createElement('dialog')
            form.id='testSurvey'
            form.innerHTML='<button>Ja</button><button>Nein</button>'
            document.body.append(form)
            form.showModal()
            updateUI(true)
        }""")
        assert card.is_hidden()
        js("officeCard.querySelector('[data-call=read]').click()")
        assert js("document.querySelector('#testSurvey').open && state.guidance.history.length===0")
        js("document.querySelector('#testSurvey').remove();updateUI(true)")
        card.wait_for()
        assert js('state.guidance.call') == call

        # Keyboard navigation opens the exact signed order. Looking at it is not acceptance.
        order = card.locator('[data-call=do-order]')
        order.focus()
        page.keyboard.press('Enter')
        assert page.locator('#win-order').is_visible() and card.is_hidden()
        page.locator('#win-order .title [data-action=close]').first.click()
        assert card.is_visible() and js('state.guidance.call') == call
        assert js('state.orderQueue.length===0 && state.money===200 && state.purchase.qty===120')
        page.set_viewport_size({'width': 390, 'height': 844})
        seen = set()
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            card.wait_for()
            assert js('state.guidance.call') == call
            assert card.evaluate("""card=>card.scrollWidth<=card.clientWidth+1&&
                [...card.querySelectorAll('button')].every(b=>buttonHelp(b)&&buttonHelp(b)!==b.textContent&&
                    b.getBoundingClientRect().height>=36)""")
            seen.add(card.locator('p').first.inner_text())
        assert len(seen) == 7 and card.inner_text() == original
        card.locator('[data-call=settings]').tap()
        settings = page.locator('#win-reception [data-fold=guidance]')
        assert settings.evaluate('el=>el.open')
        for level in (1, 2, 3, 0):
            control = settings.locator(f'[data-call=level-{level}]')
            control.tap()
            assert js('state.guidance.level') == level
            assert control.get_attribute('aria-pressed') == 'true'
        page.locator('#win-reception .title [data-action=close]').first.tap()
        card.locator('[data-call=later]').tap()
        assert card.is_hidden() and js('state.guidance.later.key') == call['key']
        js('setSpeed(1);advanceClock(16.2);updateUI(true);setSpeed(0)')
        assert js('state.guidance.call.key') == call['key']
        card.locator('[data-call=mute]').tap()
        assert js('state.guidance.muted') == ['first']
        page.locator('[data-panel=help]').tap()
        page.locator('#win-help [data-fold=guidance] summary').tap()
        page.locator('#win-help [data-call=restore]').tap()
        assert js('!state.guidance.muted.length && state.guidance.level===0')
        page.locator('#win-help .title [data-action=close]').first.tap()

        # A bank call can pre-empt the quiet period. Neither a reload nor the second tab rebooks it.
        js("book(state,-245,'Miete','service');setSpeed(1);advanceClock(2.1);updateUI(true);setSpeed(0)")
        debt = js('state.guidance.call')
        assert debt['topic'] == 'cash' and js('state.hilde.called')
        assert js("saveLocal('resume')")
        page.reload()
        page.wait_for_function('hasControl && !games.open && !officeCard.hidden')
        assert js('state.guidance.call') == debt
        other = context.new_page()
        other.goto(url)
        other.locator(f'#gameList [data-game="{slot}"]').click()
        other.wait_for_function('hasControl && !games.open && !officeCard.hidden')
        assert other.evaluate('state.guidance.call') == debt
        assert js('!hasControl && !saveLocal("resume")')
        js("officeCard.querySelector('[data-call=read]')?.click()")
        assert other.evaluate('state.guidance.call') == debt
        other.locator('#officeCall [data-call=read]').click()
        assert other.evaluate("state.guidance.history.filter(n=>n.topic==='cash').length===1 && state.money===-45")

        # A new company in this tab gets a fresh welcome. The original slot keeps its own history.
        found_workshop(other, company='Zweitwerk', layout=2)
        assert other.evaluate('gameId') != slot
        assert other.evaluate('state.guidance.welcome && !state.guidance.history.length && state.money===200')
        other.locator('#gameMenu').click()
        other.locator(f'#gameList [data-game="{slot}"]').click()
        other.wait_for_function('hasControl && !games.open')
        assert other.evaluate('gameId') == slot
        assert other.evaluate("state.guidance.history.filter(n=>n.topic==='cash').length===1 && state.money===-45")
        assert not errors, errors[:2]
        print(engine.name, 'non-modal calls, seven languages, settings, reload, handover OK', flush=True)


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
