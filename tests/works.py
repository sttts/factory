"""Click every neighbour's machines, then acquire and stop a real station."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1450, 'height': 910}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri())
        page.set_default_timeout(7000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js("""setSpeed(0)
              hintBook.off=true
              hideHint()
              state=startShift(state.identity)
              state.money=300000
              state.month=state.network.lastMonth=900
              state.time=state.month*MONTH+3
              refreshMarket(state)
              openIndustries(state)
              advanceNetwork(state,3)
              state=deserialize(serialize(state))
              updateUI(true)""")

        # A hall behind another hall must still receive the clicks on its cabinet doors.
        plant = page.locator('#win-plant')
        for site in [4, 5, 6, 8, 9, 10, 11, 12, 7]:
            points = js("""id=>{
                panels.replaceChildren()
                showSite(id)
                render(state)
                const b=world.getBoundingClientRect()
                return worksPlan(sites[id]).stations.map(({index})=>{
                    const h=hits.find(item=>item.id==='site:'+id+':'+index)
                    return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
                })
            }""", site)
            for index, point in enumerate(points):
                page.mouse.click(*point)
                assert js('[siteIndex,siteTool]') == [site, index], (site, index, point, js('pointer.over?.id'))
                assert not plant.locator('[data-action^="worksPause:"]').count()

        # Switch from inspecting the competitor to controlling the same equipment.
        before = js('JSON.stringify(plantAt(state,7).shop)')
        plant.locator('[data-action="shares:51"]').click()
        assert js('JSON.stringify(plantAt(state,7).shop)') == before
        plant.locator('[data-action="worksFocus:3"]').last.click()
        power = plant.locator('[data-action="worksPause:3"]')
        power.click()
        assert js('plantAt(state,7).shop.tools[3].paused')
        assert power.inner_text() == 'Einschalten'
        power.click()
        assert not js('plantAt(state,7).shop.tools[3].paused')
        assert not errors, errors[:2]
        print(engine.name, 'neighbouring works OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
