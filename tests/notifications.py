"""Check the notification stack, wall-clock expiry and the actions that clear live alarms."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
        page.set_default_timeout(6500)
        page.clock.install()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        js("""()=>{
            setHints('off')
            setSpeed(0)
            state=startShift(state.identity)
            panels.replaceChildren()
            state.money=900
            state.time=30
            state.research={id:1,remaining:1,months:2}
            monthEnd(state)
            state.checks=[{authority:'Gewerbeaufsicht',due:3,answered:true}]
            disaster(state,'Lieferantenpleite')
            updateUI(true)
        }""")
        stack = page.locator('#notifications')
        supplier = stack.locator('[data-event=supplier]')
        inspection = stack.locator('[data-event^="audit:"]')
        assert supplier.get_attribute('data-level') == 'critical'
        assert inspection.get_attribute('data-level') == 'warning'
        assert stack.locator('.notice[data-panel=lab]').get_attribute('data-level') == 'success'
        assert 'Löhne' in stack.inner_text() and 'Bewerbungen' in stack.inner_text()

        # Several windows must fit to the left of the stack, including a hand-dragged one.
        js("openPanel('account');openPanel('bank');updateUI(true)")
        assert js("""()=>[...panels.querySelectorAll('.window:not(.stowed)')].every(win=>
            win.getBoundingClientRect().right<notificationShelf.getBoundingClientRect().left)""")
        title = page.locator('#win-bank .title').bounding_box()
        page.mouse.move(title['x'] + 60, title['y'] + 10)
        page.mouse.down()
        page.mouse.move(1320, 110)
        page.mouse.up()
        assert js("$('#win-bank').getBoundingClientRect().right<notificationShelf.getBoundingClientRect().left")

        # A burst of freight updates must never replace a warning or add a card per pallet.
        js("""()=>{
            for(let i=1;i<=12;i++) announce(state,i+' Einheiten Weißblech angekommen.','info','market','receipt:0')
            disaster(state,'Lieferengpass')
            updateUI(true)
        }""")
        receipt = stack.locator('.notice[data-panel=market][data-level=info]')
        assert receipt.count() == 1 and '12 Einheiten' in receipt.inner_text()
        assert js("state.messages.filter(m=>m.text.includes('Einheiten')).length===12")
        stack.locator('.memo:has(.notice[data-panel=hire]) .clear-notice').click()
        assert not stack.locator('.notice[data-panel=hire]').count() and not page.locator('#win-hire').count()
        assert js("""()=>[...notificationShelf.querySelectorAll('button:not([hidden])')].every(btn=>buttonHelp(btn))""")

        # Expire only the appropriate cards even with paused simulation and no render loop.
        page.clock.fast_forward(31000)
        assert not receipt.count() and stack.locator('.notice[data-level=success]').count()
        page.clock.fast_forward(15000)
        assert not stack.locator('.notice[data-level=success]').count() and inspection.count()
        page.clock.fast_forward(15000)
        assert not inspection.count() and not stack.locator('.notice').count()
        assert supplier.is_visible() and js('state.time===30')
        js("state.month++;updateUI(true)")
        assert inspection.get_attribute('data-level') == 'critical'
        supplier.locator('button').click()
        assert supplier.is_visible() and page.locator('#win-market').is_visible()
        page.locator('#win-market [data-action="vendor:1"]').click()
        assert not supplier.count() and inspection.count()

        # A fresh load restores the unresolved task without replaying the entire history.
        js("""()=>{
            panels.replaceChildren()
            state.time=60
            state=deserialize(serialize(state))
            updateUI(true)
        }""")
        assert inspection.is_visible() and not stack.locator('.memo').count()
        js("disaster(state,'Feuer');updateUI(true)")
        assert js("$('#alarmBand').dataset.event==='incident' && notificationShelf.querySelectorAll('.alarm').length===2")
        page.clock.fast_forward(65000)
        before = js('state.money')
        stack.locator('[data-event=incident] button').click()
        assert js('state.money') == before - 55 and not stack.locator('[data-event=incident]').count()
        assert inspection.count() and 'behoben' in stack.inner_text()

        # A phone still exposes every action without a stack covering the open window.
        page.set_viewport_size({'width': 390, 'height': 844})
        inspection.locator('button').click()
        more = page.locator('#nextNotice')
        assert more.is_visible()
        assert js("notificationShelf.scrollTop<5")
        assert js("notificationShelf.getBoundingClientRect().bottom<$('#win-audit').getBoundingClientRect().top")
        more.click()
        page.wait_for_function('notificationShelf.scrollTop>=47')
        more.click()
        page.wait_for_function('notificationShelf.scrollTop<5')
        page.locator('#win-audit [data-action="inspection:fence"]').click()
        assert not inspection.count()
        js("state=startShift(state.identity);panels.replaceChildren();updateUI(true)")
        assert not stack.locator('.alarm').count() and 'behoben' not in stack.inner_text()
        assert not errors, errors[:2]
        print(engine.name, 'notifications OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
