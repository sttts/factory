"""Verify product sales and the market report in the packed game."""
from pathlib import Path
from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820})
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root / 'dist/Factory.html').as_uri())
    page.evaluate('setSpeed(0);state=startShift();recordSales(state,0,26);updateUI(true)')
    page.locator('header [data-panel=market]').click()
    page.locator('[data-action="volumes:0"]').click()
    assert '26 /' in page.locator('#win-volumes').inner_text()
    page.locator('#win-volumes [data-action="volumes:12"]').click()
    assert 'Autos' in page.locator('#win-volumes .report-heading').inner_text()
    page.locator('#language').select_option('en')
    assert 'Market shares' in page.locator('#win-volumes .title').inner_text()
    assert not errors, errors[:2]
    print('volume report OK')
