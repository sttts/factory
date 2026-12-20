"""Exercise the order book, production desk, shift editor and staff file with mouse and touch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_company, prepare_shared_lines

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

        book = page.locator('#win-order')
        # A second tin press enables a real choice, including the busy main workshop.
        prepare_shared_lines(page, side=2)
        js("""() => {
          state=deserialize(serialize(state))
          panels.replaceChildren()
          updateUI(true)
          openPanel('order')
        }""")
        assert js('lineChoices(state,state.orderQueue[0]).map(q=>q.id).sort()') == [0, 1]
        assert book.locator('.plan-lane > .lane-tag').all_inner_texts() == ['H', '1']
        assert book.locator('.plan-lot').count() == 3
        assert book.locator('.order-plan').evaluate('d=>d.open')
        before = js('serialize(state)')
        click('[data-queue=queued]')
        assert book.locator('.plan-lot.dim').count() == 1
        assert book.locator('#orderRows article').count() == 1
        click('.plan-lot.queued')
        assert book.locator('article.plan-selection .queue-warning').is_visible()
        assert book.locator('.order-slip i:visible').count() == 0
        click('.order-plan > summary')
        assert not book.locator('.order-plan').evaluate('d=>d.open')
        assert book.locator('.queue-warning').is_visible()
        click('.order-routing [data-action^="chooseLane:"]')
        click('[data-action="laneChoice:0"]')
        assert page.locator('#win-lineOrder .plan-result').count() == 2
        assert 'Vorschau · Hauptlinie' in page.locator('#win-lineOrder .plan-result').last.inner_text()
        assert page.locator('#win-lineOrder .plan-lot.picked').get_attribute('data-show-lot') == str(js('state.orderQueue[0].lotId'))
        photo('line-comparison')
        click('[data-action="cancelStaff"]')
        assert book.locator('.queue-warning').is_visible()
        assert not book.locator('.order-plan').evaluate('d=>d.open')
        assert js('serialize(state)') == before
        click('.order-routing [data-action^="chooseLane:"]')
        click('[data-action="laneChoice:0"]')
        click('[data-action="reserveLane"]')
        assert js('state.orderQueue[0].routeLine===0')
        click('[data-queue=all]')
        click('.order-plan > summary')
        assert book.locator('.order-terms .lane-tag').all_inner_texts() == ['H', '1', 'H']

        # A real vacancy opens the affected line without changing the staffing decision.
        js("state.lines[0].crew[2]=null;updateUI(true)")
        before = js('serialize(state)')
        click('[data-action="orderLine:1"]')
        assert page.locator('#win-production .desk-lines').input_value() == '1'
        click('#win-production .title [data-action=close]')
        assert book.is_visible() and js('serialize(state)') == before

        prepare_shared_lines(page)
        js("""() => {
          state=deserialize(serialize(state))
          panels.replaceChildren()
          updateUI(true)
          openPanel('order')
        }""")
        assert js('orderEntries(state).map(e=>[e.stage,e.order.product])') == [
            ['active', 0], ['active', 1], ['queued', 0]]
        # A vacancy on a station still opens the usual applicant or recruitment action.
        assert js("""staffingAction(state,'Transport').includes('data-action')""")
        photo('orders')

        # The active toolbox line cannot take tins. The badge alone shows the only route.
        assert js('lineChoices(state,state.orderQueue[0]).map(q=>q.id)') == [0]
        assert not book.locator('[data-action^="chooseLane:"]').count()
        assert book.locator('.order-terms .lane-tag').all_inner_texts() == ['H', '1', 'H']
        assert not book.locator('[data-action^="orderLine:"]').count()
        assert 'Wartet auf ' + js('state.workers[0].name') in book.locator('.order-routing').nth(1).inner_text()

        assert js('assignOrderLine(state,state.orderQueue[0],0)')

        # The order book reports the wait. The matching line in production opens the roster.
        roster = ':is([data-action="panel:staffing"],[data-action^="staffFor:"])'
        assert not page.locator('#win-order ' + roster).count()
        waiting = 'Wartet auf ' + js('state.workers[0].name')
        assert waiting in page.locator('.order-routing').nth(1).inner_text()
        click('[data-deal=production]')
        click('#win-production [data-action="floorTab:summary"]')
        cards = page.locator('#win-production .desk-card')
        assert cards.count() == 2 and cards.locator(roster).count() == 2
        assert cards.locator('.desk-staff .lane-tag').all_inner_texts() == ['H', '1']
        assert waiting in cards.last.inner_text()
        click('#win-production .desk-card [data-action="panel:staffing"]')
        click('#win-staffing .title [data-action=close]')
        lines = page.locator('#win-production .desk-lines')
        assert lines.input_value() == '-1'
        lines.select_option('1')
        assert cards.count() == 1 and waiting in cards.first.inner_text()
        assert cards.locator('.desk-staff button').evaluate("""button => {
          const label = document.createRange()
          label.selectNodeContents(button)
          return label.getClientRects().length === 1 && button.scrollWidth <= button.clientWidth
        }""")
        photo('production')
        click('#win-production .desk-card [data-action="staffFor:Fertigung"]')
        assert page.locator('#win-staffing [data-action="staffTrade:0"]').get_attribute('aria-pressed') == 'true'
        assert lines.input_value() == '1'
        assert js('state.orderQueue[0].routeLine===0 && state.workers.every(w=>!w.assignment)')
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
        click('#win-staffing .title [data-action=close]')
        assert lines.input_value() == '1'
        assert cards.count() == 1 and cards.first.is_visible()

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
