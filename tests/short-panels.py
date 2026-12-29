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
        strike = page.locator('[data-event=strike] .alarm-action')
        union = page.locator('#win-union')

        # Record the first layout in the opening click, before a later frame can remove a stale alarm row.
        js("""window.addEventListener('click',()=>{
            window.openingHeight=$('#win-union .content').clientHeight
        },{once:true})""")
        strike.tap()
        assert 'Streik seit' in union.inner_text()
        capture('strike')
        height = union.locator('.content').evaluate('el=>el.clientHeight')
        print(engine.name, 'negotiation space', height, flush=True)
        assert height == js('openingHeight') and height >= 120 and strike.is_hidden()
        assert union.evaluate("""el=>{
            const r=el.getBoundingClientRect(),dock=$('.zoom').getBoundingClientRect()
            return r.left>dock.right && dock.left>$('#tools').getBoundingClientRect().right &&
                r.top<=world.getBoundingClientRect().top+10 && r.bottom<$('footer').getBoundingClientRect().top
        }""")
        assert js("state.strike===1&&!activePact(state)")
        assert union.locator('.desk-nav').is_hidden()
        union.locator('.title [data-action=close]').tap()
        assert page.locator('#win-market').is_visible() and strike.is_visible()

        # Other emergencies must remain actionable, even while the negotiations are open.
        strike.tap()
        js("disaster(state,'Feuer');updateUI(true)")
        fire = page.locator('[data-event=incident] .alarm-action')
        assert fire.is_visible() and strike.is_hidden()
        fire.tap()
        assert fire.is_hidden() and union.is_visible()
        union.locator('[data-action="pact:bonus"]').tap()
        assert js("!state.strike&&activePact(state)?.kind==='bonus'")
        union.locator('.title [data-action=close]').tap()
        assert strike.is_hidden() and page.locator('#win-market').is_visible()
        page.locator('#win-market .title [data-action=close]').tap()

        # A report uses the space over the map keys while the header and business strip stay live.
        def covers_keys(panel, *keys):
            assert panel.evaluate("""(el,keys)=>{
                const r=el.getBoundingClientRect(),map=world.getBoundingClientRect()
                const body=el.querySelector('.content'),top=map.top+deskTop()
                return r.width>=innerWidth*.94 && r.left>=0 && r.right<=innerWidth &&
                    r.top>=top && r.top<=top+10 && r.bottom<map.bottom &&
                    body.scrollWidth<=body.clientWidth+1 && keys.every(selector=>{
                        const b=$(selector).getBoundingClientRect()
                        return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
                    })
            }""", keys)

        page.set_viewport_size({'width': 390, 'height': 844})
        page.locator('#counter').tap()
        covers_keys(page.locator('#win-order'), '[data-tool=region]')
        page.locator('#win-order [data-action="panel:product"]').tap()
        offers = page.locator('#win-product')
        capture('offers')

        # WebKit can round a dynamic viewport unit down by 1/64 of a pixel.
        def fills_phone(panel):
            return panel.evaluate("""el=>{
                const r=el.getBoundingClientRect()
                return !r.left && !r.top && el.offsetWidth===innerWidth && el.offsetHeight===innerHeight
            }""")

        # A map focus still leaves room for the career card above another window on a narrow phone.
        page.set_viewport_size({'width': 320, 'height': 480})
        page.locator('#guide').tap()
        guide = page.locator('#win-guide')
        covers_keys(guide, '#planToggle', '#center')
        guide.locator('[data-action="followGoal:truck"]:visible').tap()
        assert guide.evaluate("""el=>{
            const r=el.getBoundingClientRect()
            return el.classList.contains('map-preview') && r.left>$('#tools').getBoundingClientRect().right &&
                r.bottom<$('.zoom').getBoundingClientRect().top
        }""")
        head = guide.locator('.title')
        more = head.locator('[data-action=windowOptions]')
        assert head.locator(':scope > span').inner_text() == 'Aktuelles Ziel' and head.locator('button:visible').count() == 2
        assert more.evaluate("""key=>{
            const close=key.closest('.title').querySelector('[data-action=close]').getBoundingClientRect()
            return Math.abs(close.left-key.getBoundingClientRect().right-close.width/2)<.5
        }""")
        assert guide.locator('.desk-nav').is_hidden() and guide.locator('.content').evaluate('el=>el.clientHeight') >= 100
        capture('career')
        more.tap()
        assert head.locator('.window-keys button:visible').count() == 3
        assert not head.locator('[data-action=back],[data-action=closeAll]').count()
        capture('career-menu')
        head.locator('[data-action=panelStar]').tap()
        assert js("state.quickPanels.includes('guide')") and more.get_attribute('aria-expanded') == 'false'
        more.tap()
        head.locator('[data-action=readingSize]').tap()
        assert fills_phone(guide)
        more.press('Space')
        page.keyboard.press('Escape')
        assert more.get_attribute('aria-expanded') == 'false' and fills_phone(guide) and js('!speed')
        more.tap()
        head.locator('[data-action=readingSize]').tap()
        more.tap()
        head.locator('[data-hint=recall]').tap()
        assert page.locator('#coach').is_visible() and more.get_attribute('aria-expanded') == 'false'
        page.locator('#coach .dismiss').tap()
        page.locator('#guide').tap()
        assert guide.evaluate("el=>el.offsetTop<=10 && !el.classList.contains('map-preview')")
        covers_keys(guide, '#planToggle', '#center')
        guide.locator('.title [data-action=close]').tap()
        assert offers.is_visible()
        assert offers.locator('.title button:visible').count() == 2
        offers.locator('[data-action=windowOptions]').tap()
        assert offers.locator('[data-action=readingSize]').is_visible()
        offers.locator('.title > span').tap()
        assert offers.locator('[data-action=readingSize]').is_hidden()
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_function('camera.width===innerWidth && !sceneDirty')

        # Give a long list the whole phone, then restore its size without losing the route back.
        size = offers.locator('[data-action=readingSize]')
        initial = offers.bounding_box()
        size.tap()
        assert fills_phone(offers)
        assert size.get_attribute('aria-pressed') == 'true'
        assert offers.locator('.content').evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        size.tap()
        assert offers.bounding_box() == initial, (initial, offers.bounding_box())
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

        # A market report from the works map uses the whole desk, then returns to the sites beside the map.
        group.locator('[data-action="boardOpen:0"]').first.tap()
        market = page.locator('#win-market')
        covers_keys(market, '#planToggle', '#center')
        market.locator('.desk-nav button').first.tap()
        desk('groupDesk', 'locate:0')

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
        page.locator('#desk-production').tap()
        page.locator('[data-destination=fleet]').tap()
        # The map opens from the ordinary route list and must still fit beside the register.
        page.locator('#win-fleet [data-action=freightMap]').tap()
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
