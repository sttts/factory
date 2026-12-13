"""One-off purchasing approval and per-site authority in the real management desk."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
from founding import found_company


def check(browser, width, height):
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=width < 800)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
    found_company(page)
    js = page.evaluate
    js("""setSpeed(0); hintBook.off=true; hideHint(); panels.replaceChildren()
        state=startShift(state.identity); state.money=100000
        tradeShares(state,plantAt(state,7),51)
        plantAt(state,7).stock.fill(0)
        visitSite(7); updateUI(true)""")
    desk = page.locator('#win-management')

    def action(key):
        target = desk.locator(f'[data-action="{key}"]').first
        if width < 800:
            target.tap()
        else:
            target.focus()
            page.keyboard.press('Enter')

    page.locator('#win-plant [data-action="manageSite:7"]').click()
    action('officer:buying-1')
    action('mandate:2')
    action('manageTab:limits')
    action('limitDown:price')
    action('limitDown:price')
    assert js('managementPolicy(state,7).price===20 && managementPolicy(state,0).price===100')
    js('runExecutives(state);updateUI(true)')
    assert js('!plantAt(state,7).stock[12]')
    action('manageTab:report')
    assert 'Preisgrenze' in desk.inner_text()
    desk.screenshot(path=Path(gettempdir()) / f'management-{width}.png')
    approve = desk.locator('[data-action^="authorize:buying-7-"]')
    approve.click()
    assert js('plantAt(state,7).stock[12]===5 && managementPolicy(state,7).price===20')
    assert not approve.count()
    js('state=deserialize(serialize(state));runExecutives(state);updateUI(true)')
    assert js('state.management.reports.length===1 && state.management.reports[0].count===1')
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{setLanguage(code);updateUI(true)}', code)
        for tab in ('production', 'sales', 'buying', 'technical', 'limits', 'report'):
            action('manageTab:'+tab)
            assert desk.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (code, tab)
    assert not errors, errors[:2]
    page.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        check(browser, 1366, 768)
        check(browser, 390, 844)
        print('management desk OK')
