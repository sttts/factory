"""Only the majority owner can fit a drive at a branch. Retain the list and the original home machines."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_workshop


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 850}, locale='de-DE', has_touch=True)
        page.set_default_timeout(6500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
        found_workshop(page)
        js = page.evaluate

        # Use the same sawmill and the same public drawing on both sides of the takeover.
        js("""()=>{
            setHints('off')
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.money=10000
            grantTechnology(s,productTech(10))
            tradeShares(s,plantAt(s,4),50)
            showSite(4)
            render(s)
            openPanel('labMachines')
        }""")
        machines = page.locator('#win-labMachines')
        item = machines.locator('[data-key="w4t0"]')
        assert not item.count()

        # Redraw a paused list, then change stock, staff, research and purchasing power independently.
        assert js("""()=>{
            const s=startShift()
            const key=machineKey(s.presses[0])
            const label=()=>retrofitLabel(s,s.presses[0])
            const first=rankedMachines(s)
            if(rankedMachines(s)!==first||label()!==label()) return false
            grantTechnology(s,1)
            if(label().status!=='ready'||rankedMachines(s)===first) return false
            s.money=1
            if(label().status!=='funds'||rankedMachines(s,'ready').length) return false
            s.money=200
            s.stock[0]=114
            const ready=rankedMachines(s,'ready')
            s.posts[2]=null
            const absent=rankedMachines(s,'ready')
            return absent!==ready&&absent.find(x=>x.q.key===key).q.nextBottleneck==='Personal'
        }""")
        assert not js("hits.some(h=>h.id.startsWith('site:4:')&&h.retrofit)")
        before = js("""()=>{
            tradeShares(state,plantAt(state,4),1)
            updateUI(true)
            return state.money
        }""")
        assert 'Gattersäge' in item.inner_text()
        item.locator('[data-action="labLocate:w4t0"]').click()
        assert js("""()=>{
            render(state)
            return hits.some(h=>h.id==='site:4:0'&&h.retrofit==='ready')
        }""")
        item.locator('[data-action="inspectRetrofit:w4t0"]').click()
        plant = page.locator('#win-plant')
        assert 'Stufe I von IV' in plant.inner_text()
        assert js('state.money') == before
        plant.locator('[data-action^="orderRetrofit:w4t0-"]').tap()
        assert js('state.money') == before - 24

        # A cancelled fitting restores the original branch equipment and the whole price.
        plant.locator('[data-action^="cancelRetrofit:w4t0-"]').tap()
        assert js('state.money') == before
        assert js("!machineByKey(deserialize(serialize(state)),'w4t0').fitting")
        plant.locator('[data-action^="orderRetrofit:w4t0-"]').tap()
        assert js('state.money') == before - 24
        assert 'Umbau' in plant.locator('.retrofit-offer').inner_text()
        js("advanceRetrofits(state,3);render(state);updateUI(true)")
        assert js("!state.presses.some(p=>p.fitting||p.retrofit)")
        js("advanceRetrofits(state,3);render(state);updateUI(true)")
        assert 'Stufe II von IV' in plant.inner_text()
        plant.locator('[data-action="stationBack"]').click()
        assert item.is_visible() and 'Stufe II von IV' in item.inner_text()
        assert js("machineByKey(deserialize(serialize(state)),'w4t0').retrofit.id==='guide'")
        assert not errors, errors
        print(engine.name, 'upgraded a controlled sawmill by touch, main works untouched')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
