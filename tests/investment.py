"""Compare a make-or-buy quote, a list of products and an uncommitted construction plan."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
from founding import found_company


def check(browser, width, height, touch):
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
    found_company(page)
    js = page.evaluate
    js("""setSpeed(0); hintBook.off=true; hideHint(); panels.replaceChildren()
        state=startShift(state.identity); state.money=10000; updateUI(true); showCatalog(2)""")
    before = js('JSON.stringify(state)')
    summary = page.locator('#win-catalog [data-fold=catalog-tools] > summary')
    if touch:
        summary.tap()
    else:
        summary.focus()
        page.keyboard.press('Enter')
    quote = page.locator('#win-catalog [data-action="invest:2-coat"]').first
    if touch:
        quote.tap()
    else:
        quote.focus()
        page.keyboard.press('Enter')
    panel = page.locator('#win-invest')
    panel.wait_for()
    assert 'Mehrmarge je Stück' in panel.inner_text()
    assert 'Kasse danach' in panel.inner_text() and 'Geschätzter Mehrgewinn' in panel.inner_text()
    panel.locator('[data-fold="component-cost"] summary').click()
    assert '600 Stück' in panel.inner_text() and 'Ausschuss' in panel.inner_text()
    assert 'Lackhülsen' in panel.inner_text()
    panel.screenshot(path=Path(gettempdir()) / f'factory-invest-{width}.png')
    panel.locator('[data-action="invest:list"]').click()
    assert panel.locator('[data-action="component:mirror"]').count()
    assert panel.locator('[data-action="catalog:12"]').count()
    assert js('JSON.stringify(state)') == before
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{setLanguage(code);updateUI(true)}', code)
        assert panel.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
    js('panels.replaceChildren();startPlanner();queueChange({kind:"add",cells:[footprint("press",8,8,0)]})')
    assert 'Gebundenes Kapital' in page.locator('#planner').inner_text()
    assert js('state.money===10000')
    assert not errors, errors[:2]
    page.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        check(browser, 1366, 768, False)
        check(browser, 390, 844, True)
        print('investment comparisons OK')
