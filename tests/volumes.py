"""Verify product sales and the market report in the packed game."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import department, found_company, select_language


root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820}, has_touch=True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root / 'dist/Factory.html').as_uri())
    found_company(page)

    # Let the first customer collect a real shipment before opening the market.
    page.evaluate("""()=>{
        replaceGame(startShift(),null,0)
        for(let i=0;i<60*300&&!state.totalSales;i++) tick(state)
        render(state)
        updateUI(true)
    }""")
    assert page.evaluate('state.totalSales===120')
    department(page, 'market')
    page.locator('[data-action="volumes:0"]').click()
    report = page.locator('#win-volumes')
    assert '120 /' in report.inner_text()
    assert page.evaluate('marketShare(state,0).percent>0 && marketShare(state,0).percent<100')
    if '--capture' in sys.argv:
        page.wait_for_function('paymentCanvas.hidden')
        page.mouse.move(450, 70)
        page.screenshot(path=root / 'art/03-spiel/marktanteile.png')
    page.locator('#win-volumes [data-action="volumes:12"]').click()
    assert 'Autos' in page.locator('#win-volumes .report-heading').inner_text()
    select_language(page, 'en')
    assert 'Market shares' in page.locator('#win-volumes .title').inner_text()
    assert not errors, errors[:2]
    print('volume report OK')

    # A new factory can compare the whole assortment without spending its opening balance.
    select_language(page, 'de')
    js = page.evaluate
    js("replaceGame(startShift(),null,0);setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true)")
    # The manual buyer cannot promise a date until enough tinplate is available for both runs.
    assert js("marketQuote(state,0).estimate.plan.issue==='Material fehlt'")
    js("state.stock[0]=state.job.qty+state.contracts[0].qty")
    penalty = js("marketQuote(state,0).estimate.plan.penalty")
    assert penalty > 0
    opening = js('state.money')
    department(page, 'market')
    market = page.locator('#win-market')
    search = market.locator('input[type=search]')

    def action(name, window=market):
        return window.locator(f'[data-action="{name}"]')

    def row_ids():
        return market.locator('.goods-row').evaluate_all("rows=>rows.map(r=>+r.dataset.action.split(':')[1])")

    expected = js('products.map((p,id)=>id)')
    seen = row_ids()
    while action('boardPage:1').is_enabled():
        action('boardPage:1').click()
        seen.extend(row_ids())
        assert len(seen) <= len(expected)
    assert sorted(seen) == expected
    action('boardFilter:now').click()
    for descending in [True, False]:
        action('boardSort:margin').click()
        margins = js('ids=>ids.map(id=>marketQuote(state,id).margin)', row_ids())
        assert len(margins) > 1 and margins == sorted(margins, reverse=descending)
    action('boardFilter:ready').click()
    assert row_ids() == [0]
    assert 'Verzugsabzug' in market.locator('.goods-quote').inner_text()
    action('supplyFor:0').click()
    assert 'Weißblech' in market.inner_text() and action('vendor:1').count()
    action('returnProduct').click()
    action('reviewOffer:0').click()
    assert 'Blechdosen' in page.locator('#win-product .offer-slip.picked').inner_text()
    action('returnProduct', page.locator('#win-product')).click()
    assert row_ids() == [0]

    # The route to a competitor's product starts with the first missing prerequisite.
    action('boardFilter:all').click()
    market.locator('.market-tools select').select_option('road')
    search.fill('Karosserieblech')
    action('boardPick:12').click()
    assert 'Spiegelbeschichtung' in market.locator('.board-tools').inner_text()
    action('upgradePath:22', market.locator('.market-next')).click()
    lab = page.locator('#win-lab')
    assert lab.locator('.upgrade-steps button').count() == js('researchPath(state,productTech(12)).steps.length')
    assert 'Biegen und Fügen' in lab.locator('.upgrade-steps .next').inner_text()
    action('returnProduct', lab).click()
    assert search.input_value() == 'Karosserieblech' and market.locator('select').input_value() == 'road'
    assert action('boardPick:12').get_attribute('aria-pressed') == 'true'
    action('supplyFor:12').click()
    assert 'Karosserieblech' in market.inner_text() and action('marketItem:0').is_enabled()
    action('returnProduct').click()
    assert js('state.money') == opening and not js('state.research')
    search.fill('Spiegelbeschichtung')
    assert 12 in row_ids()
    search.fill('Smartphone')
    action('boardClear').click()
    search.fill('Smartphone')
    assert 55 in row_ids() and not market.locator('.goods-quote').count()
    assert 'Noch kein Handel' in market.inner_text()

    # Future materials never redirect to another order. Changing products requires an explicit action.
    search.fill('Werkzeugstahl')
    cnc = js("products.findIndex(p=>p.name==='CNC-Fräsen')")
    action(f'boardPick:{cnc}').click()
    before = js('serialize(state)')
    action(f'supplyFor:{cnc}').click()
    assert js('marketIndex') == cnc and 'Werkzeugstahl' in market.inner_text()
    assert not market.locator('[data-action^="buy:"]').count()
    assert 'Blechdosen · Weißblech' in action('supplyFor:0').inner_text()
    action('supplyFor:0').click()
    assert js('marketIndex===0')
    action('returnProduct').click()
    assert js('marketIndex') == cnc and 'Noch kein Handel' in market.inner_text()
    action('returnProduct').click()
    assert search.input_value() == 'Werkzeugstahl'
    assert js('serialize(state)') == before
    search.fill('')

    # Touch uses a separate detail view. All controls must fit, including long translations.
    page.set_viewport_size({'width': 390, 'height': 844})
    js('fit();updateUI(true)')
    for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        js('code=>{languageChoice=code;updateLanguage()}', language)
        assert market.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), language
        assert market.locator('button[data-action]').evaluate_all('buttons=>buttons.every(b=>buttonHelp(b))'), language
        action('boardPick:0').click()
        assert market.locator('.goods-sheet').is_visible() and not market.locator('.board-list').is_visible()
        assert market.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), language
        action('boardList').click()
    action('boardFilter:ready').click()
    js('state.skills=products.map((p,id)=>id);updateUI(true)')
    search.fill('Blechdosen')
    action('supplyFor:0').click()
    assert market.locator('.buy-selector option').count() == len(expected)
    market.locator('.buy-selector').select_option('12')
    assert 'Karosserieblech' in market.inner_text()
    action('boardOpen:12').click()
    assert market.locator('.goods-sheet').is_visible()
    assert 'Autos' in market.locator('.goods-preview').inner_text()

    # The supplier applies to future orders across products. Keep the paid lorry's terms visible separately.
    js('''()=>{
        panels.replaceChildren()
        state=startShift(state.identity)
        state.skills.push(1)
        state.autoBuy=false
        marketIndex=1
        openPanel('market')
        updateUI(true)
    }''')
    before = js('state.purchase')
    market.locator('[data-fold=vendors] > summary').tap()
    for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        select_language(page, language)
        assert ('ab nächster Bestellung' in market.inner_text()) == (language == 'de')
        assert market.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), language
    assert 'Lieferant für alle Produkte' in market.inner_text()
    action('vendor:2').tap()
    assert js('state.vendor===2 && marketIndex===1') and js('state.purchase') == before
    assert 'Stahlblech' in market.locator('.desk-focus').inner_text()
    assert all(t in market.locator('.incoming-order').inner_text() for t in ('Weißblech', 'Meyer', '150 M'))
    action('marketItem:0').tap()
    assert js('unitMark(offer(state,0,2))') in market.inner_text()
    js("for(let i=0;i<1500&&supplierPurchases(state).length;i++) tick(state,step/secondsPerDay);updateUI(true)")
    opening = js('state.money')

    # A price change during a held click requires a fresh, deliberate purchase at the new price.
    action('buy:12').hover()
    page.mouse.down()
    js("state.materials[0]+=0.5;updateUI(true)")
    page.mouse.up()
    assert js('!supplierPurchases(state).length') and js('state.money') == opening
    cost = js('blankCost(state,0,12)')
    assert '12 × Weißblech' in action('buy:12').inner_text()
    assert str(cost)+'\u00a0M' in action('buy:12').inner_text()
    action('buy:12').tap()
    quote = '()=>{const p=nextSupplierTruck(state);return [p.product,p.vendor,p.qty,state.money]}'
    assert js(quote) == [0, 2, 12, opening-cost]
    assert action('buy:12').is_visible()
    action('buy:12').tap()
    assert js('supplierQuantity(state,0)') == 24 and js('state.money') == opening-2*cost
    assert not errors, errors[:2]
    print('market comparison, purchasing, research, languages and mobile OK')
