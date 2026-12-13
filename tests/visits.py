"""Walk out of the office, save on the road, negotiate and return along the proper lane."""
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
        page.set_default_timeout(6500)
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator('[data-action="appointment:'+action+'"]').last.click()

        def run(seconds):
            js("""seconds=>{
                for(let i=0;i<Math.ceil(seconds*60);i++)tick(state,step/secondsPerDay)
                scrollMap(.016)
                render(state)
                updateUI(true)
            }""", seconds)
            page.wait_for_function('!sceneDirty')

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=root / ('art/03-spiel/besuch-'+name+'.png'))

        js('setSpeed(0);state=startShift(state.identity);visitSite(8);updateUI(true)')
        click('boss:8')
        assert js("!state.visit && state.message.includes('keine Zeit')")
        js("visitSite(1);window.neighbour=$('#win-plant')")
        click('boss:1')
        assert js("neighbour===document.querySelector('#windows #win-plant')")
        assert js("state.visit.stage==='out' && state.visit.carpet && following===state.visit")
        run(1.3)
        assert js("visitWhere(state).stage==='toCar' && hits.some(h=>h.id==='visit')")
        assert js("""()=>{
            const v=state.visit,remaining=v.trip.total-v.elapsed
            return Math.abs(v.elapsed-1.3)<1e-6 && $('#win-visit').innerText.includes(Math.ceil(remaining)+' s') &&
              $('[data-deal="visit"] b').innerText===dealClock(remaining)
        }""")
        capture('treppe')
        run(js('state.visit.trip.toCar+state.visit.trip.road*.52-state.visit.elapsed'))
        assert js("visitWhere(state).stage==='road'")
        capture('fahrt')
        js('saveLocal("resume")')
        page.reload(timeout=30000)
        page.wait_for_function("typeof state!=='undefined' && state.visit?.stage==='out'")
        assert js("!speed && visitWhere(state).stage==='road'")
        run(js('state.visit.trip.total-state.visit.elapsed+.2'))
        for _ in range(25):
            if js("state.visit.stage==='meeting'"):
                break
            run(1)
        assert js("state.visit.stage==='meeting' && receivingDirector(state,1)")
        page.keyboard.press('Escape')
        assert js("decisionDesk.open && decisionDesk.classList.contains('waiting')")
        assert not page.locator('#win-visit [data-action=close]').is_visible()
        capture('empfang')
        assert not page.locator('[data-action^="appointment:tour:"]').count()
        click('pick:10')

        # Signing, haggling, taking a risk and leaving the meeting have distinct consequences.
        visit = page.locator('#win-visit')
        assert visit.locator('.primary-action').get_attribute('data-action') == 'appointment:sign:0'
        assert visit.locator('[data-intent=accept]').get_attribute('data-action') == 'appointment:sign:0'
        assert visit.locator('[data-action="appointment:bribe"]').get_attribute('data-intent') == 'danger'
        assert visit.locator('[data-action="appointment:return"]').get_attribute('data-intent') == 'decline'
        click('sign:0')
        assert visit.locator('.primary-action').get_attribute('data-action') == 'appointment:return'
        assert not visit.locator('[data-intent=decline]').count()
        assert js("holding(plantAt(state,1))===10 && state.visit.result.type==='stake'")
        assert js("decisionDesk.open && !decisionDesk.classList.contains('waiting')")
        click('return')
        assert js('!decisionDesk.open')
        # A red light freezes travel progress. The dialog must explain the wait and the return must finish.
        waited = False
        for _ in range(50):
            run(1)
            if not js("!!state.visit"):
                break
            if js("state.visit.waiting"):
                assert js("document.getElementById('win-visit').innerText.includes('Wartet auf freien Weg')")
                waited = True
        assert waited
        assert js("!state.visit && !document.getElementById('win-visit')")
        # A friendly meeting still needs explicit consent. Returning home must leave the camera at the works.
        js("changeTrust(plantAt(state,1),4);visitSite(1);updateUI(true)")
        click('boss:1')
        js("state.visit.elapsed=state.visit.trip.total;advanceVisits(state,.1);updateUI(true)")
        assert js("!canSeeWorks(state,plantAt(state,1))")
        click('tour:1')
        js("render(state)")
        assert js("!decisionDesk.open && !following && state.visit.stage==='back' && hits.some(h=>h.id==='site:1:0')")
        page.locator('[data-action="worksFocus:0"]').first.click()
        js("state.month=plantAt(state,1).rival.tourUntil;updateUI(true);render(state)")
        assert js("!hits.some(h=>h.id==='site:1:0') && !document.querySelector('[data-action^=worksFocus]')")
        assert not errors, errors[:2]
        print(engine.name, 'visits OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
