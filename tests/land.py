"""Bid against neighbours, found a new plant and reach its loading dock after a reload."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1500, 'height': 914}, locale='de-DE')
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        found_company(page)
        ready = 'typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)'
        page.wait_for_function(ready)
        js = page.evaluate

        def advance(seconds):
            js('n=>{for(let i=0;i<60*n;i++) tick(state);render(state);updateUI(true)}', seconds)

        def click(action):
            page.locator(f'[data-action="{action}"]:visible').first.click()

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(900, 85)
                page.screenshot(path=root / f'art/03-spiel/{name}.png')

        def reload():
            assert js('saveLocal("resume")!==false')
            page.reload(timeout=30000)
            page.wait_for_function(ready)
            js('panels.replaceChildren();setSpeed(0);render(state);updateUI(true)')

        js('setSpeed(0);state=startShift(state.identity);state.money=3000;updateUI(true)')
        page.locator('[data-tool=district]').click()
        click('panel:land')
        assert page.locator('#win-land').inner_text().count('Direktkauf') == 2
        click('lot:100')
        click('buyLot:100')
        advance(4)
        assert js('state.network.auction.leader===2')
        capture('bieterrennen')
        reload()
        page.locator('[data-tool=region]').click()
        click('panel:land')
        click('passLot')
        assert js('state.network.land[100].owner>0 && !state.network.auction')
        assert not page.locator('[data-action^="buildBranch"]').count()

        # Select a second site by clicking its actual sign in the game world.
        click('lot:0')
        click('lot:103')
        click('close')
        point = js("""()=>{
            render(state)
            const h=hits.find(item=>item.id==='lot:103')
            const b=world.getBoundingClientRect()
            return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        page.mouse.click(*point)
        click('buyLot:103')
        advance(4)
        click('raiseLot:100')
        advance(21)
        assert js('state.network.land[103].owner===0')
        lot = page.locator('[data-deal="lot:103"]')
        assert lot.get_attribute('data-tone') == 'ready'
        page.locator('#win-land [data-action=close]').click()
        lot.click()
        assert js("selectedLot===103 && !state.network.land[103].showResult")
        click('buildBranch:0')
        advance(12)
        reload()
        assert js('state.network.land[103].plan.product===0')
        assert lot.get_attribute('data-tone') == 'normal'
        assert lot.evaluate("b=>b.deal.filling && b.deal.duration>b.deal.left && b.deal.left>0")
        advance(80)
        assert js('plantAt(state,103).sold>0')
        branch = page.locator('[data-deal="plant:103"]')
        assert not lot.count() and branch.get_attribute('data-tone') == 'ready'
        branch.click()
        assert js('siteIndex===103 && !plantAt(state,103).handover')
        page.locator('#win-plant [data-action=close]').click()
        page.locator('[data-tool=region]').click()
        click('visit:103')
        js('render(state)')
        assert 'Blechdosen' in page.locator('#win-plant').inner_text()
        capture('zweigwerk')
        click('feedPlant:0')
        assert js('toSite===103 && fromSite===0')

        # Use the compact layout to compare products and start a different second branch.
        page.set_viewport_size({'width': 390, 'height': 844})
        js('state.skills.push(9);updateUI(true)')
        page.locator('[data-tool=district]').click()
        click('panel:land')
        click('lot:105')
        click('buyLot:105')
        click('lotProduct:9')
        click('buildBranch:9')
        assert js('state.network.land[105].plan.product===9 && !state.network.auction')
        advance(64)
        page.locator('#win-land [data-action=close]').click()
        page.locator('[data-tool=fleet]').click()
        click('from:105')
        assert js('shippingMaterial===10 && freeStock(state,105,10)>0')
        click('drive')
        assert js('state.network.trips[0].from===105 && state.network.trips[0].material===10')
        assert not errors, errors[:2]
        print(engine.name, 'land OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
