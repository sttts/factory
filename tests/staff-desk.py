"""Verify the live Staff menu in a real, paused founding shift."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import department, department_menu, found_workshop, prepare_shared_lines


def check(engine, *, touch):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 820}, locale='de-DE', has_touch=touch)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
        found_workshop(page)
        js = page.evaluate
        js("setHints('off');updateUI(true)")
        menu = page.locator('#deskMenu')
        press = page.keyboard.press

        def badge(key):
            return menu.locator(f'[data-destination={key}] small').inner_text()

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium' and not touch:
                page.screenshot(path=Path(gettempdir()) / f'ftd-staff-{name}.png')

        # Employment includes sick leave, training and the entire notice period.
        department_menu(page, 'crew')
        assert badge('crew') == '9' and badge('hire') == '3'
        assert badge('pay') == '100 %' and badge('shift') == '8 h'
        assert menu.locator('[data-destination=union]').is_hidden()
        capture('menu')
        js("""()=>{
            const s=state
            window.original=serialize(s)
            if(!hire(s,0)||!giveNotice(s,s.workers.at(-1).serial)) throw Error('Notice')
            s.workers[0].sick=1
            s.workers[1].training=1
            s.workers[2].onDuty=false
            updateUI(true)
        }""")
        assert badge('crew') == '10' and badge('hire') == '2'
        crew = menu.locator('[data-destination=crew]')
        # Firefox touch emulation emits no mouse pointer events. Test keyboard and mouse separately.
        if touch:
            press('End')
            press('Home')
            assert crew.evaluate('b=>document.activeElement===b')
        else:
            crew.hover()
        help_card = page.get_by_role('tooltip')
        help_card.wait_for()
        assert '7 im Dienst' in help_card.inner_text()
        for reason in ('Krankgeschrieben', 'Im Lehrgang', 'Schichtfrei'):
            assert reason + ' · 1' in help_card.inner_text()
        js("finishNotice(state,state.workers.at(-1));updateUI(true)")
        assert badge('crew') == '9'
        js("state.workers=[];updateDeskMenu(state,true)")
        assert badge('crew') == '0'
        js("state=deserialize(original);updateUI(true)")
        press('Escape')

        # Both break patterns remain available. A preview is reversible, even above the shift window.
        department(page, 'crew', 'shift', touch=touch)
        shift = page.locator('#win-shift')
        assert 'Gemeinsame Pause' in shift.inner_text()
        breaks = shift.locator('[data-action=talks]')
        toggle = breaks.tap if touch else breaks.click
        toggle()
        assert js('!state.talks') and 'Versetzte Pausen' in shift.inner_text()
        toggle()
        assert js('state.talks')
        shift.locator('[data-panel=pay],[data-action="panel:pay"]').first.click()
        pay = page.locator('#win-pay')
        before = js('serialize(state)')
        pay.locator('[data-action="wage:115"]').press('Enter')
        capture('pay')
        pay.locator('[data-action=wageCancel]').click()
        assert js('serialize(state)') == before
        pay.locator('[data-action=close]').first.click()
        assert shift.is_visible()
        press('Escape')

        # Visit one employee and the cook through the same menu.
        department(page, 'crew')
        page.locator('#win-crew [data-action="worker:0"]').click()
        page.locator('#win-worker [data-action^="offerRaise:"]').first.click()
        page.locator('#win-worker [data-action=grantRaise]').click()
        assert js('state.workers[0].lastRaise.voluntary&&state.money===foundingCash')
        department(page, 'crew', 'canteen')
        assert page.locator('#win-canteen .menu-dish').count()
        js("panels.replaceChildren();state=deserialize(original);updateUI(true)")

        # Unions remain reachable during peace. A dinner alone never earns a meal badge.
        js("state.union=true;state.mood=30;state.strike=1;state.dinner={month:0,tier:0};updateUI(true)")
        department_menu(page, 'crew')
        assert badge('union') == '! Streik' and not badge('canteen')
        menu.locator('[data-destination=union]').click()
        capture('terms')
        lunch = page.locator('#win-union [data-action="pact:meal"]')
        (lunch.tap if touch else lunch.click)()
        assert js('!state.strike&&activePact(state)?.meal')
        department_menu(page, 'crew')
        assert badge('union') == '24 Monate' and 'Tarifessen' in badge('canteen')
        capture('peace')
        press('Escape')

        # Daily staffing balances stay unchanged while the activity shown under Now changes.
        if touch:
            page.set_viewport_size({'width': 360, 'height': 780})
        prepare_shared_lines(page)
        js("""()=>{
            state.time=29.25
            state.month=0
            state.workers[0].activityDays=[[27,3,1,0],[28,1,1,2],[29,0,0,8]]
            updateUI(true)
        }""")
        department(page, 'production', 'staffing', touch=touch)
        staffing = page.locator('#win-staffing')
        fabrication = staffing.locator('[data-action="staffTrade:0"]')
        (fabrication.tap if touch else fabrication.click)()
        employee = staffing.locator('section:has(.shift-now)').first
        assert 'Letzte 30 abgeschlossene Spieltage' in staffing.inner_text()
        balance = employee.locator('small').last
        expected = '2 Tage erfasst · Arbeit 50 % · Weg 25 % · Wartezeit 25 %'
        assert balance.inner_text().replace('\xa0', ' ') == expected
        js("""()=>{
            state.workers[0].onDuty=false
            state.workers[0].sick=1
            state.workers[0].activityDays.at(-1)[3]++
            updateUI(true)
        }""")
        assert 'Krankgeschrieben' in employee.locator('.shift-now').inner_text()
        assert balance.inner_text().replace('\xa0', ' ') == expected
        js('state.time=30.25;state.month=1;state=deserialize(serialize(state));updateUI(true)')
        assert balance.inner_text().replace('\xa0', ' ') == '3 Tage erfasst · Arbeit 24 % · Weg 12 % · Wartezeit 65 %'
        assert not errors, errors[:2]
        print(engine.name, 'touch' if touch else 'mouse', 'headcount, breaks, pay, union and completed-day staffing history OK')


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        check(engine, touch=False)
        check(engine, touch=True)
