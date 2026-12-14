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
    assert plan.locator('progress').evaluate('el=>el.value') == 5
    assert plan.locator('button').evaluate_all('bs=>bs.every(b=>buttonHelp(b))')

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
    assert orders.locator('.proposals progress').evaluate('el=>el.value') == 5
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
    assert plan.locator('progress').evaluate('el=>el.value') == 6
    action(plan, 'returnProduct')
    assert orders.locator('.proposals progress').evaluate('el=>el.value') == 6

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
    assert not errors, errors[:2]
    page.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, 1366, 810, False)
    check(browser, 375, 667, True)
    print('offer preparation with mouse and touch OK')
