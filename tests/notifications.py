"""Check the notification stack, wall-clock expiry and the actions that clear live alarms."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')


def check_action_column(stack):
    # A release has one full-row link and the same painted action as every other memo.
    assert stack.evaluate("""shelf=>{
        const memo=shelf.querySelector('.notice[data-action="prepare:1"]')
        const face=getComputedStyle(memo)
        const height=parseFloat(getComputedStyle(memo,'::after').height)
        const edge=memo.getBoundingClientRect().right-parseFloat(face.borderRightWidth)-parseFloat(face.paddingRight)
        const alerts=[...shelf.querySelectorAll('.alarm button')]
        const extras=memo.parentElement.querySelectorAll('button:not(.clear-notice)')
        const aligned=el=>Math.abs(el.getBoundingClientRect().right-edge)<1
        const rows=[...shelf.children]
        return height>0 && height<=28 && alerts.length>=2 && extras.length===1 && extras[0]===memo &&
          !shelf.querySelector('.launch-card') && memo.querySelector('img') && memo.dataset.caption==='Ansehen' &&
          rows.every(el=>el.offsetHeight===47) && (shelf.clientHeight-2)%52===0 &&
          alerts.every(el=>el.offsetHeight===height&&aligned(el))
    }""")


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
        assert stack.locator('.notice[data-action="prepare:1"]').get_attribute('data-level') == 'success'
        assert 'Löhne' in stack.inner_text() and 'Bewerbungen' in stack.inner_text()

        check_action_column(stack)
        page.set_viewport_size({'width': 390, 'height': 844})
        js("openPanel('bank');updateUI(true)")
        check_action_column(stack)
        page.set_viewport_size({'width': 1366, 'height': 768})
        js("panels.replaceChildren();updateUI(true)")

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
        dragged = page.locator('#win-bank .title').bounding_box()
        js("openPanel('exchange');openPanel('stats');openPanel('tax')")
        assert page.locator('#win-bank .title').bounding_box() == dragged
        assert page.locator('#windows .window:visible').count() == 4
        assert page.locator('#win-account').is_hidden() and page.locator('#win-tax .desk-nav').is_visible()

        # A portrait tablet can keep the full notification column by taking smaller steps.
        page.set_viewport_size({'width': 834, 'height': 1194})
        js("panels.replaceChildren();openPanel('account');openPanel('bank');openPanel('exchange');openPanel('crew');updateUI(true)")
        assert js("""()=>{
            const wins=[...panels.querySelectorAll('.window:not(.stowed)')]
            return !notificationShelf.classList.contains('compact') && wins.length===4 &&
              wins.every((w,i)=>w.offsetLeft+w.offsetWidth<notificationShelf.offsetLeft &&
                (!i||wins[i-1].offsetLeft>w.offsetLeft && wins[i-1].offsetTop<w.offsetTop))
        }""")

        # A compact notice above a tablet stack must not push the active window below the map.
        page.set_viewport_size({'width': 768, 'height': 650})
        js("openPanel('tax');openPanel('crew');updateUI(true)")
        assert js("""()=>{
            const rect=selector=>$(selector).getBoundingClientRect()
            const front=rect('#win-crew')
            return notificationShelf.classList.contains('compact') && rect('#notifications').bottom<front.top &&
              front.bottom<rect('.zoom').top && front.left>rect('#tools').right &&
              [...panels.querySelectorAll('.window:not(.stowed) .title')].every(title=>{
                const r=title.getBoundingClientRect()
                return title.contains(document.elementFromPoint(r.left+34,r.top+14))
              })
        }""")
        page.set_viewport_size({'width': 1366, 'height': 768})
        page.locator('#win-crew [data-action=closeAll]').click()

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
        release = stack.locator('.notice[data-action="prepare:1"]')
        warning = stack.locator('.notice[data-level=warning][data-panel=market]')
        assert release.count() and inspection.count()
        page.clock.fast_forward(15000)
        assert inspection.count() and release.count() and warning.count()
        assert not stack.locator('.notice[data-level=info]').count()
        warning.click()
        assert warning.count() and page.locator('#win-market').is_visible()
        page.locator('#win-market .title [data-action=close]').click()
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
        assert inspection.is_visible() and release.count() and warning.count()
        assert not stack.locator('.notice[data-level=info]').count()
        for item in (release, warning):
            item.locator('..').locator('.clear-notice').click()
        assert not stack.locator('.memo').count()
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
        assert js("floorPlan && protection(state)<3")
        page.locator('#planner [data-edit=order]').click()
        assert js('state.remodel && !floorPlan')
        js("while(state.remodel)tick(state);updateUI(true)")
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
