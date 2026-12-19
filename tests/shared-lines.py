"""Exercise the actual order book, shift editor and staff file with mouse and touch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_company

dist = Path(__file__).resolve().parents[1] / 'dist'


def check(engine, width, touch):
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': width, 'height': 820}, has_touch=touch, locale='de-DE')
        page.on('pageerror', lambda e: (errors.append(str(e)), print(e.stack)))
        page.set_default_timeout(4500)
        page.goto((dist / 'Factory.html').as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def click(selector):
            button = page.locator(selector).first
            (button.tap if touch else button.click)()

        def photo(name):
            page.screenshot(path=dist / f'shared-{width}-{name}.png')

        js("""() => {
          setSpeed(0)
          const s=state=startShift(undefined,0,112350)
          arrangeWorkshop(s,0)
          s.skills.push(1)
          s.money=8000
          s.stock[1]=100
          s.talks=false
          const plan=parallelPlan(s,1)
          if(!orderRemodel(s,plan.plan)) throw Error('cannot build')
          for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
          selectOrder(s,{...marketLot(s,1),qty:18})
          selectOrder(s,{...marketLot(s,0),qty:36})
          for(let i=0;i<20;i++) tick(s,.1,false)
          state=deserialize(serialize(s))
          panels.replaceChildren()
          updateUI(true)
          openPanel('order')
        }""")
        assert js('orderEntries(state).map(e=>[e.stage,e.order.product])') == [
            ['active', 0], ['active', 1], ['queued', 0]]
        # A vacancy on a station still opens the usual applicant or recruitment action.
        assert js("""staffingAction(state,'Transport').includes('data-action')""")
        photo('orders')
        click('[data-action^="chooseLane:"]')
        click('[data-action="laneChoice:0"]')
        click('[data-action="reserveLane"]')
        assert js('state.orderQueue[0].routeLine===0')
        click('.order-routing :is([data-action="panel:staffing"],[data-action^="staffFor:"])')
        click('[data-action="staffTrade:2"]')
        photo('roster')
        click('[data-action="staffScope:2"]')
        click('[data-action="staffMode:lines"]')
        click('[data-action="lanePopup"]')
        click('.lane-grid input[value="1"]')
        if not touch:
            page.locator('.lane-grid input[value="1"]').hover()
        assert js('lanePreview?.markers[0].id===1')
        page.wait_for_function('lanePreview && !sceneDirty', timeout=5000)
        photo('picker')
        click('[data-action="laneDone"]')
        photo('preview')
        assert not js('state.workers[2].assignment')
        click('[data-action="applyStaff"]')
        assert js('(state.workers[2].assignment||state.workers[2].pendingScope).lines.join()==="1"')
        click('[data-action="staffScope:2"]')
        click('[data-action="staffMode:all"]')
        click('[data-action="applyStaff"]')
        assert js('!state.workers[2].assignment&&!state.workers[2].pendingScope')
        # A fixed list of all current lines remains a draft after closing the popup.
        click('[data-action="staffScope:2"]')
        click('[data-action="staffMode:lines"]')
        assert page.locator('.staffScope [data-action="applyStaff"]').is_disabled()
        click('[data-action="lanePopup"]')
        click('.lane-grid input[value="0"]')
        click('.lane-grid input[value="1"]')
        assert page.locator('.lane-grid input:checked').count() == 2
        if touch:
            click('.staffScope .shift-head')
        else:
            page.keyboard.press('Escape')
        assert page.locator('.lane-select .lane-tag').count() == 2
        click('[data-action="lanePopup"]')
        assert page.locator('.lane-grid input:checked').count() == 2
        click('[data-action="laneDone"]')
        click('[data-action="cancelStaff"]')
        assert js('!state.workers[2].assignment&&!state.workers[2].pendingScope')

        # Reach the same editor in the normal staff file and transfer Karl without retraining him.
        js("""() => {
          panels.replaceChildren()
          plantAt(state,1).owned=true
          personIndex=2
          openPanel('worker')
        }""")
        click('.worker [data-action="staffScope:2"]')
        click('[data-action="staffMode:product"]')
        page.locator('select[data-roster="product"]').select_option('1')
        click('[data-action="applyStaff"]')
        assert js('(state.workers[2].assignment||state.workers[2].pendingScope).product===1')
        click('.worker [data-action="staffTransfer:2"]')
        assert page.locator('.staffTransfer .shift-warning .lane-tag').all_inner_texts() == ['H', '1']
        photo('transfer')
        click('[data-action="applyStaff"]')
        assert js('state.workers[2].plantId===1||state.workers[2].pendingPlant===1')

        # The localized, keyboard-operable selector still fits the narrowest viewport.
        labels = set()
        for code in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
            js("""code => {
              setLanguage(code)
              panels.replaceChildren()
              openStaffDraft(state,'staffScope',state.workers[3])
            }""", code)
            labels.add(page.locator('[data-action="staffMode:all"]').inner_text())
            click('[data-action="staffMode:lines"]')
            click('[data-action="lanePopup"]')
            assert js("""[...document.querySelectorAll('.lane-popup,.shift-modes')].every(el=>el.scrollWidth<=el.clientWidth+1)"""), code
            assert js('laneTags([0,1,2,3,4,5]).endsWith("<b>+3</b>")')
        assert len(labels) >= 6, labels
        assert not errors, errors
        print(engine.name, width, 'OK')


with sync_playwright() as playwright:
    check(playwright.chromium, 1366, False)
    check(playwright.webkit, 360, True)
