"""Verify product sales and the market report in the packed game."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company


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
    page.locator('#language').select_option('en')
    assert 'Market shares' in page.locator('#win-volumes .title').inner_text()
    assert not errors, errors[:2]
    print('volume report OK')
