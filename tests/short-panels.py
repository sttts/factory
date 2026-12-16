"""Preserve the route back and leave room to negotiate on short phones."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import department, found_workshop


def check(engine):
    with engine.launch() as browser:
        errors = []

        def workshop(width, height, touch):
            tab = browser.new_page(viewport={'width': width, 'height': height}, has_touch=touch, locale='de-DE')
            tab.set_default_timeout(12000)
            tab.on('pageerror', lambda error: errors.append(str(error)))
            tab.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
            found_workshop(tab)
            tab.evaluate("setHints('off');panels.replaceChildren();updateUI(true)")
            return tab

        page = workshop(568, 320, touch=True)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'ftd-short-{name}.png')

        # Open the live alarm on top of a report. A visit alone must never settle the strike.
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
        assert union.locator('.desk-nav').is_hidden()
        union.locator('.title [data-action=close]').tap()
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
        union.locator('.title [data-action=close]').tap()
        assert strike.is_hidden() and page.locator('#win-market').is_visible()
        page.locator('#win-market .title [data-action=close]').tap()

        # A labelled back button already restores the order book on a small screen.
        page.set_viewport_size({'width': 390, 'height': 844})
        page.locator('#counter').tap()
        page.locator('#win-order [data-action="panel:product"]').tap()
        offers = page.locator('#win-product')
        capture('offers')

        # WebKit can round a dynamic viewport unit down by 1/64 of a pixel.
        def fills_phone(panel):
            return panel.evaluate("""el=>{
                const r=el.getBoundingClientRect()
                return !r.left && !r.top && el.offsetWidth===innerWidth && el.offsetHeight===innerHeight
            }""")

        # Give a long list the whole phone, then restore its size without losing the route back.
        size = offers.locator('[data-action=readingSize]')
        initial = offers.bounding_box()
        size.tap()
        assert fills_phone(offers)
        assert size.get_attribute('aria-pressed') == 'true'
        assert offers.locator('.content').evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        size.tap()
        assert offers.bounding_box() == initial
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
        page.locator('#win-order [data-action=close]').first.tap()

        # At 46% height a title and history used to leave the player just 16 pixels.
        def desk(name, action=None):
            panel = page.locator('#win-' + name)
            details = panel.evaluate("""el=>{
                const body=el.querySelector('.content'),box=body.getBoundingClientRect(),room=flowRoom(el)
                const controls=[...body.querySelectorAll('button:enabled')].filter(b=>{
                    const r=b.getBoundingClientRect()
                    return r.height>0&&r.top>=box.top&&r.bottom<=box.bottom&&
                        b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
                })
                return [body.clientHeight,room.right-room.left,
                    room.right<el.offsetLeft,body.scrollWidth<=body.clientWidth+1,
                    controls.map(b=>b.dataset.action)]
            }""")
            height, width, beside, fits, commands = details
            print(engine.name, name, height, width, commands, flush=True)
            capture('bids' if action == 'visit:' else name)
            assert height >= 120 and width >= 150 and beside and fits and commands, (name, details)
            if action:
                assert any(command and command.startswith(action) for command in commands), details
            return panel

        page.locator('[data-tool=region]').tap()
        atlas = desk('region')
        atlas.locator('[data-action="panel:groupDesk"]').tap()
        group = desk('groupDesk', 'locate:0')

        # Showing the site from a maximised window must free the map and leave the next action usable.
        size = group.locator('[data-action=readingSize]')
        size.tap()
        assert fills_phone(group)
        group.locator('[data-action="locate:0"]').tap()
        assert size.get_attribute('aria-pressed') == 'false'
        desk('groupDesk', 'locate:0')
        group.locator('[data-action="groupView:bids"]').tap()
        desk('groupDesk', 'visit:')
        group.locator('.title [data-action=close]').tap()
        atlas.locator('[data-action=close]').first.tap()
        page.locator('[data-tool=fleet]').tap()
        desk('fleet')

        # Keep the width and bottom edge while dragging. Remember the new height when reopened.
        page.close()
        page = workshop(1366, 820, touch=False)
        department(page, 'paper')
        report = page.locator('#win-paper')
        before = report.bounding_box()
        grip = report.locator('.height-grip.upper').bounding_box()
        page.mouse.move(grip['x'] + 80, grip['y'] + 2)
        page.mouse.down()
        page.mouse.move(grip['x'] + 80, grip['y'] + 102, steps=4)
        page.mouse.up()
        after = report.bounding_box()
        assert before['width'] == after['width']
        assert abs(before['height'] - after['height'] - 100) <= 1
        assert abs(after['y'] - before['y'] - 100) <= 1
        report.locator('[data-action=close]').click()
        department(page, 'paper')
        assert report.bounding_box()['height'] == after['height']
        size = report.locator('[data-action=readingSize]')
        size.press('Space')
        assert report.bounding_box()['height'] > after['height'] and not page.evaluate('speed')
        size.press('Enter')
        assert report.bounding_box()['height'] == after['height']
        assert not errors, errors[:2]


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
