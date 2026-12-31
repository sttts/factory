"""A time-limited launch notice opens an optional plan, never a signed order."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_workshop


def check(browser, width, height, touch):
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=60000)
    found_workshop(page)
    js = page.evaluate

    def choose(target):
        target.tap() if touch else target.click()

    def action(win, key):
        choose(win.locator(f'[data-action="{key}"]:visible').first)

    js("""()=>{
        setHints('off')
        setSpeed(0)
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.money=900
        s.time=30
        s.research={id:1,remaining:1,months:2}
        monthEnd(s)
        updateUI(true)
    }""")
    patents = page.locator('#win-patents')
    if patents.count():
        action(patents, 'close')
    notice = page.locator('#notifications .notice:has([data-action="prepare:1"])')
    assert 'Werkzeugkästen' in notice.inner_text()
    before = js('serialize(state)')
    cash = js('state.money')
    choose(notice.locator('.notice-link'))
    plan = page.locator('#win-prepare')
    assert plan.is_visible() and notice.count() and js('serialize(state)') == before
    assert not page.locator('dialog[open]').count()
    assert all(t in plan.inner_text() for t in ('Werkzeugkästen', 'Stahlblech', 'Schweißrahmen', '95 M'))
    assert plan.locator('.proposal-next [data-action="finishPlan:1"]').count() == 1
    frames = plan.locator('.proposal-step').filter(has_text='Schweißrahmen')
    qty = js('offerQuote(state,1).order.qty')
    assert f'0 / {qty}' in frames.inner_text() and f'{qty} Zukauf' in frames.inner_text()
    assert 'pending' in (frames.get_attribute('class') or '').split()
    assert plan.locator('progress').evaluate('el=>el.value') == 4
    assert plan.locator('button').evaluate_all('bs=>bs.every(b=>buttonHelp(b))')

    # Profit includes stock already purchased. The cash needed also includes the new machine.
    cards = plan.locator('.proposal-totals')
    breakdown = plan.locator('[data-fold="quote-1"]')
    expected = js("""()=>{
        const e=offerQuote(state,1)
        const needed=95+startFunds(state,1,e)
        return [unitMark(e.plan.gross),unitMark(e.income-e.net),flowAmount(e.net,true),
                unitMark(needed),unitMark(state.money),unitMark(state.money-needed)]
    }""")
    assert cards.is_visible() and cards.locator('.row b').all_text_contents() == expected
    assert cards.locator('.proposal-result.plus').count() == 2
    assert not plan.locator('details details').count()
    assert 'Materialkosten' not in plan.inner_text()
    choose(breakdown.locator('summary'))
    assert all(t in breakdown.inner_text() for t in ('Materialkosten', 'Lohnanteil', 'Energieanteil', 'Fracht und Wartung'))
    assert js('serialize(state)') == before

    # A shortage must match the checklist, even if the contract itself would turn a profit.
    js("state.money=100;updateUI(true)")
    shortfall = cards.locator('.proposal-result.minus')
    assert 'Fehlbetrag' in shortfall.inner_text()
    assert shortfall.locator('b').text_content() == js('unitMark(95+startFunds(state,1,offerQuote(state,1))-100)')
    action(plan, 'panel:bank')
    action(page.locator('#win-bank'), 'returnProduct')
    assert breakdown.get_attribute('open') is not None
    choose(breakdown.locator('summary'))
    js('cash=>{state.money=cash;updateUI(true)}', cash)
    assert cards.locator('.row b').all_text_contents() == expected

    # Saving the proposal resolves the opportunity before its timer expires.
    assert js("inbox(state).notes.get('launch:1').until>performance.now()")
    action(plan, 'rememberOffer:1')
    assert not notice.count() and plan.is_visible()
    assert js("state.proposals.length===1 && !state.orderQueue.length") and js('state.money') == cash
    assert js("saveLocal('resume')")
    js("""()=>{
        panels.replaceChildren()
        state=deserialize(localStorage.getItem(slotKey('resume')))
        updateUI(true)
    }""")
    assert not notice.count()
    choose(page.locator('#counter'))
    orders = page.locator('#win-order')
    assert 'Vorhaben' in orders.inner_text()
    assert orders.locator('.proposals progress').evaluate('el=>el.value') == 4
    action(orders, 'prepare:1')

    # Follow the proposed job even while the running order produces a different item.
    action(plan, 'proposalParts:1')
    parts = page.locator('#win-parts')
    assert 'Schweißrahmen' in parts.inner_text() and 'Werkzeugkästen' in parts.inner_text()
    action(parts, 'returnProduct')
    action(plan, 'supplyFor:1')
    assert js("marketIndex===1")
    action(page.locator('#win-market'), 'returnProduct')
    assert plan.is_visible() and js("prepareId===1 && !state.orderQueue.length")
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{languageChoice=code;updateLanguage();updateUI(true)}', code)
        assert plan.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
        assert breakdown.locator('summary').inner_text() == js("tr('Kosten im Detail')"), code
        assert cards.locator('.row b').count() >= 6, code
        if code == 'en':
            assert 'Remove plan' in plan.inner_text() and 'Accept order' in plan.inner_text()

    # Build only the missing equipment. Cancelling leaves the checklist and the budget intact.
    action(plan, 'finishPlan:1')
    assert js("floorPlan.forProduct===1 && floorPlan.result.cost===95") and js('state.money') == cash
    choose(page.locator('#planner [data-edit=discard]'))
    assert plan.is_visible() and js("!floorPlan && state.proposals.length===1") and js('state.money') == cash
    action(plan, 'finishPlan:1')
    choose(page.locator('#planner [data-edit=order]'))
    assert plan.is_visible() and js('!state.orderQueue.length') and js('state.money') == cash - 95
    assert not plan.locator('[data-action="finishPlan:1"]').count()
    js("""()=>{
        const days=state.remodel.until-state.time+1
        for(let i=0;i<days*secondsPerDay/step&&state.remodel;i++) tick(state,step/secondsPerDay)
        updateUI(true)
    }""")
    assert plan.locator('progress').evaluate('el=>el.value') == 5
    action(plan, 'returnProduct')
    assert orders.locator('.proposals progress').evaluate('el=>el.value') == 5

    # A different month must require an explicit review before any order can be placed.
    js("state.month++;refreshMarket(state);updateUI(true)")
    assert 'Konditionen geändert' in orders.locator('.proposals').inner_text()
    action(orders, 'prepare:1')
    assert 'Bisher' in plan.inner_text() and not plan.locator('[data-action="accept:1"]').count()
    action(plan, 'reviewTerms:1')
    assert js("!state.orderQueue.length && !proposalChanged(state,1)")
    action(plan, 'accept:1')
    assert js("state.orderQueue.length===1 && state.orderQueue[0].product===1 && !state.proposals.length")
    assert 'Angenommen' in plan.inner_text()
    assert js("document.getElementById('win-prepare').preparedLot===state.orderQueue[0]")

    # Prepare a particular lot, not another batch of the same product at the current market price.
    js('''()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.autoBuy=true
        selectOrder(s,s.contracts[0])
        selectOrder(s,marketLot(s,0))
        openPanel('order')
        updateUI(true)
    }''')
    queued = orders.locator('article[data-stage=queued]')
    choose(queued.first.locator('.order-slip'))

    def prepare_lot(position):
        ticket = queued.nth(position-1)
        comparison = ticket.locator('.deadline-comparison').inner_text()
        chart_date, label, detail_date, *totals = js('''n=>{
            const o=state.orderQueue[n-1]
            const {net,plan}=orderCost(state,o)
            const delta=settlement(state,extendedOrder(o),plan.load).income-plan.income
            const month=dateAt(Math.floor(plan.load/MONTH)),day=1+Math.floor(plan.load%MONTH)
            return [day+'. '+month,orderLabel(o),month+' · Tag '+day,
                    dateAt(plan.payment),flowAmount(net,true),flowAmount(net+delta,true),flowAmount(delta)]
        }''', position)

        # The timeline owns the last loading date. The preparation sheet still uses the accounting format.
        load = ticket.locator('.race-caption').first
        assert load.is_visible() and load.locator('span').inner_text() == 'Versand ≈'
        assert load.locator('strong').inner_text() == chart_date
        assert all(t in ticket.inner_text() for t in totals), (ticket.inner_text(), totals)
        before = js('serialize(state)')
        action(ticket, 'prepare:lot')
        assert js('n=>document.getElementById("win-prepare").preparedLot===state.orderQueue[n-1]', position)
        assert 'Warteliste · '+str(position) in plan.inner_text()
        assert cards.locator('.proposal-result b').first.inner_text() == totals[1]
        assert plan.locator('.deadline-comparison').inner_text() == comparison
        expected = [label, detail_date, *totals]
        assert all(t in plan.inner_text() for t in expected), (plan.inner_text(), expected)
        assert not plan.locator('[data-action^="accept:"]').count()
        assert js('serialize(state)') == before

    prepare_lot(1)
    action(plan, 'returnProduct')
    choose(queued.first.locator('[data-queue=down]'))
    prepare_lot(2)
    js('state.month++;state.time+=MONTH;refreshMarket(state);updateUI(true)')
    assert js('orderLabel(state.orderQueue[1])') in plan.inner_text()
    assert not plan.locator('[data-action^="accept:"]').count()
    action(plan, 'returnProduct')
    prepare_lot(2)

    # Reopen the same agreement from a save, then explicitly add the replacement month's offer.
    js('panels.replaceChildren();state=deserialize(serialize(state));openPanel("order");updateUI(true)')
    choose(queued.nth(1).locator('.order-slip'))
    prepare_lot(2)
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{languageChoice=code;updateLanguage()}', code)
        assert ('Gewinndifferenz' in plan.inner_text()) == (code == 'de')
        assert plan.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
    action(plan, 'reviewOffer:0')
    book = page.locator('#win-product')
    assert 'Zusätzlicher Auftrag' in book.inner_text()
    action(book, 'accept:0')
    assert js('state.orderQueue.length===3 && state.orderQueue[2].price===state.contracts[0].price')
    action(book, 'returnProduct')
    assert js('orderLabel(state.orderQueue[1])') in plan.inner_text()
    js("editOrder(state,state.orderQueue[1],'remove');updateUI(true)")
    assert 'nicht mehr offen' in plan.inner_text() and not plan.locator('[data-action^="accept:"]').count()
    assert not errors, errors[:2]
    page.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, 1366, 810, False)
    check(browser, 375, 667, True)
    print('offer preparation with mouse and touch OK')
