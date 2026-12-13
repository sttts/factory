"""Preserve the route back and leave room to negotiate on short phones."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import department, found_workshop


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 568, 'height': 320}, has_touch=True, locale='de-DE')
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
        found_workshop(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'ftd-short-{name}.png')

        # Open the live alarm on top of a report. A visit alone must never settle the strike.
        js("setHints('off');panels.replaceChildren();updateUI(true)")
        department(page, 'market', 'market', touch=True)
        js("Object.assign(state,{union:true,strike:1,strikeSince:state.month,mood:30});updateUI(true)")
        strike = page.locator('[data-event=strike] button')
        union = page.locator('#win-union')
        strike.tap()
        assert 'Streik seit' in union.inner_text()
        capture('strike')
        height = union.locator('.content').evaluate('el=>el.clientHeight')
        print(engine.name, 'negotiation space', height, flush=True)
        assert height >= 120 and strike.is_hidden()
        assert js("state.strike===1&&!activePact(state)")
        union.locator('[data-action=back]').tap()
        assert page.locator('#win-market').is_visible() and strike.is_visible()

        # Other emergencies must remain actionable, even while the negotiations are open.
        strike.tap()
        js("disaster(state,'Feuer');updateUI(true)")
        fire = page.locator('[data-event=incident] button')
        assert fire.is_visible() and strike.is_hidden()
        fire.tap()
        assert fire.is_hidden() and union.is_visible()
        union.locator('[data-action="pact:bonus"]').tap()
        assert js("!state.strike&&activePact(state)?.kind==='bonus'")
        union.locator('[data-action=closeAll]').tap()
        assert strike.is_hidden()

        # A labelled back button already restores the order book on a small screen.
        page.set_viewport_size({'width': 390, 'height': 844})
        page.locator('#counter').tap()
        page.locator('#win-order [data-action="panel:product"]').tap()
        offers = page.locator('#win-product')
        capture('offers')
        back = offers.locator('[data-action=returnProduct]')
        assert back.count() == 1 and 'Auftragsbuch' in back.inner_text()
        assert not offers.locator('[data-action=back]').count()

        # Resizing hands the same route to the title arrow and then back to the phone.
        page.set_viewport_size({'width': 1366, 'height': 820})
        offers.locator('.title [data-action=returnProduct]').wait_for()
        assert back.count() == 1
        back.click()
        assert page.locator('#win-order').is_visible()
        page.locator('#win-order [data-action="panel:product"]').click()
        page.set_viewport_size({'width': 568, 'height': 320})
        offers.locator('.desk-nav [data-action=returnProduct]').wait_for()
        assert back.count() == 1 and 'Auftragsbuch' in back.inner_text()
        back.tap()
        assert page.locator('#win-order').is_visible()
        assert not errors, errors[:2]


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
