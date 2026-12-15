"""Start two real companies, inspect the neighbours and move between saved districts."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company

root = Path(__file__).resolve().parents[1]


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        js = page.evaluate

        def district():
            page.wait_for_function('state.network.district && !registry.open')
            return js("""()=>{
                setSpeed(0)
                return [state.network.district.seed,...state.network.plants.map(p=>{
                    const f=siteFor(p)
                    return [f.name,f.owner,f.product,p.level,directorProfile(p).bio]
                })]
            }""")

        found_company(page, 'Ida Kern', 'Am Mühlbach')
        first = district()
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        page.locator('#industries input[value="16"]').check()
        found_company(page, 'Grete Saum', 'Am Bahnhof')
        second = district()
        assert first[0] != second[0] and first[1:] != second[1:]
        assert {16, 17} <= {p[2] for p in second[1:]}
        page.reload(timeout=30000)
        assert district() == second
        for company, expected in [('Am Mühlbach', first), ('Am Bahnhof', second)]:
            page.locator('header [data-panel=clock]').click()
            page.locator('#gameList button', has_text=company).click()
            page.wait_for_function('name=>state.identity.companyName===name', arg=company)
            assert district() == expected
            js("panels.replaceChildren();openPanel('region');updateUI(true)")
            atlas = page.locator('#win-region').inner_text()
            assert all(p[0] in atlas for p in expected[1:]), atlas
            js('panels.replaceChildren()')

        # Use the actual shop plans, including a tour behind the gates, at every occupied address.
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        for i in range(1, 10):
            js("""id=>{
                panels.replaceChildren()
                const p=plantAt(state,id)
                p.rival.tourUntil=state.month+1
                showSite(id)
                visitSite(id)
                render(state)
                updateUI(true)
            }""", i)
            details = page.locator('#win-plant').inner_text()
            assert second[i][0] in details and second[i][1] in details, details
            assert js('id=>directorProfile(plantAt(state,id)).label', i) in details
            if '--capture' in sys.argv and i == next(j for j in range(4, 9) if second[j][2] == 17):
                page.screenshot(path=Path(gettempdir()) / 'factory-regional-shirts.png')
        assert not errors, errors[:2]
        print(engine.name, 'two new districts, reload, slot switch, atlas and all nine tours OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
