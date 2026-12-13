"""Visit the mayor, witness a scandal and check recovery in the packaged game."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1500, 'height': 914}, locale='de-DE')
        page.set_default_timeout(6500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page)
        ready = 'typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)'
        page.wait_for_function(ready)
        js = page.evaluate
        mayor = page.locator('#win-mayor')

        def click(action):
            page.locator(f'[data-action="{action}"]:visible').first.click()

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(900, 89)
                page.wait_for_function('paymentCanvas.hidden')
                page.screenshot(path=root / f'art/03-spiel/{name}.png')

        js('setSpeed(0);state=startShift(state.identity);state.money=3000;updateUI(true)')
        page.locator('[data-tool=region]').click()
        click('panel:mayor')
        js('render(state)')
        assert 'Bruno Stempel' in mayor.inner_text()
        capture('rathaus')
        click('civic:gift')
        assert js('state.mayor.favor===57 && state.money===2988')
        assert not mayor.locator('[data-action="civic:donate"]').count()
        click('townFocus')

        # Open the mayor through the town hall's own map hitbox.
        point = js("""()=>{
            render(state)
            const h=hits.find(item=>item.id==='mayor')
            const b=world.getBoundingClientRect()
            return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        page.mouse.click(*point)
        assert mayor.is_visible()
        js('state.month=3;state.time=90;state.seed=1;render(state);updateUI(true)')
        click('civic:bribe')
        assert js('state.visits.scandals===1 && state.money===2638 && state.network.reputation===4')
        assert 'Bewährung' in mayor.inner_text()
        capture('rathausskandal')
        assert js('saveLocal("resume")!==false')
        page.reload(timeout=30000)
        page.wait_for_function(ready)
        assert js('state.mayor.remaining===12 && state.mayor.favor===0')
        js('panels.replaceChildren();setSpeed(0);state.nextIncident=50;state.time=120;monthEnd(state);openPanel("paper")')
        assert 'Umschlag im Rathaus' in page.locator('#win-paper').inner_text()
        click('panel:mayor')
        assert '1 / 12' in mayor.inner_text()

        # Donations are accepted during recovery. Gifts and further bribes stay locked.
        page.set_viewport_size({'width': 390, 'height': 844})
        js('state.month=6;state.time=180;updateUI(true)')
        select_language(page, 'en')
        assert 'Mayor Bruno Stempel' in mayor.inner_text()
        assert mayor.locator('[data-action="civic:gift"]').is_disabled()
        assert not mayor.locator('[data-action="civic:bribe"]').count()
        click('civic:donate')
        assert js('state.mayor.favor===7 && state.network.reputation===8')

        # On a phone, locate the shelter, tap its door and fund the next quarter during probation.
        js('state.month=9;state.time=270;updateUI(true)')
        assert 'Animal shelter' in mayor.inner_text()
        click('shelterFocus')
        page.wait_for_function('!sceneDirty && hits.some(h=>h.summary==="Tierheim")')
        box = page.locator('#world').bounding_box()
        page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
        assert mayor.is_visible()
        assert 'Donate food' in mayor.inner_text()
        before = js('state.money')
        click('civic:shelter')
        assert js('state.money') == before-25
        assert js('shelterStocked(state) && state.mayor.favor===12 && state.network.reputation===9')
        assert 'dachshund' in mayor.inner_text()
        assert 'Demand from donations' in mayor.inner_text() and '+10 %' in mayor.inner_text()
        assert not mayor.locator('[data-action="civic:shelter"]').count()
        assert js("saveLocal('resume')!==false")
        page.reload(timeout=30000)
        page.wait_for_function(ready)
        assert js('shelterStocked(state) && state.mayor.remaining && !canMeetMayor(state,"shelter")')
        js('setSpeed(0);setHints("off");panels.replaceChildren();openPanel("mayor")')
        click('shelterFocus')
        page.wait_for_function('!sceneDirty && hits.some(h=>h.summary==="Tierheim"&&h.detail.includes("Futter reicht bis"))')

        # Reopen the same address each quarter. Both additions and the tower must be clickable.
        for level, title in enumerate(['Cat conservatory', 'Veterinary clinic', 'Small animal ward', 'Dovecote'], 1):
            page.mouse.click(box['x'] + box['width']/2, box['y'] + box['height']/2)
            assert mayor.is_visible()
            assert title in mayor.inner_text()
            assert js('state.mayor.shelterLevel') == level
            assert js('document.querySelector("#win-mayor .content").scrollWidth<=document.querySelector("#win-mayor .content").clientWidth+1')
            if level < 4:
                js('state.month+=3;state.time+=3*MONTH;updateUI(true)')
                click('civic:shelter')
            else:
                assert 'Fully expanded.' in mayor.inner_text()
            click('shelterFocus')
            page.wait_for_function('!sceneDirty && hits.some(h=>h.summary==="Tierheim")')
        assert js("""()=>{
            const titles=hits.map(h=>h.summary)
            const visible=[0,1,3].every(i=>titles.includes(shelterProjects[i]))
            const top=iso(shelterDoor[0],shelterDoor[1]-1.26,8.15)[1]
            return visible&&camera.y+top*camera.scale>=0&&layers.pixels<=layers.limit
        }""")
        # The market reports real extra units for the player's goods, even on a narrow phone.
        page.locator('header [data-panel=market]').click()
        click('boardPick:0')
        actual = page.locator('#win-market .goods-quote').inner_text()
        extra = js('state.contracts[0].extraDemand')
        assert extra > 0 and 'Demand from donations' in actual and f'+{extra}' in actual, actual
        assert not errors, errors[:2]
        print(engine.name, 'mayor OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
