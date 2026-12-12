"""Confirm a public offering, reload the game, lose a board vote and start over."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(6000)
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator('[data-action="'+action+'"]').last.click()

        def advance(months):
            js("""months=>{
                for(let i=0;i<months;i++){
                    state.time+=MONTH
                    monthEnd(state)
                    advanceNetwork(state,.01)
                    updateUI(true)
                }
            }""", months)

        js('replaceGame(startShift(state.identity),null,0);openPanel("bank");updateUI(true)')
        click('panel:exchange')
        click('equity:51')
        assert not js('!!state.listing')
        assert '40 %' in page.locator('.share-ticket').inner_text()
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.screenshot(path=root / 'art/03-spiel/boerse.png')
        click('equity:confirm')
        assert js('state.listing.outside===51 && !state.lost')
        advance(6)
        assert 'Letzte Warnung' in page.locator('.board-vote').inner_text()
        js('saveLocal("resume")')
        page.reload(timeout=30000)
        page.wait_for_function("typeof state!=='undefined' && state.listing?.trust===15")
        advance(3)
        assert 'Abberufung' in page.locator('#win-lost .title').inner_text()
        assert js('state.money>0 && state.lost && !speed')
        page.reload(timeout=30000)
        page.locator('#win-lost').wait_for()
        page.keyboard.press('Space')
        assert js('state.lost && !speed')
        click('reset')
        found_company(page)
        assert js('!state.lost && !state.listing && speed===1')
        assert not errors, errors[:2]
        print(engine.name, 'board OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
