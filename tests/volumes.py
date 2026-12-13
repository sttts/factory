"""Verify product sales and the market report in the packed game."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820})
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
    page.locator('header [data-panel=market]').click()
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
    opening = js('state.money')
    page.locator('header [data-panel=market]').click()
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
    assert not errors, errors[:2]
    print('market comparison, purchasing, research, languages and mobile OK')
