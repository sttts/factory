"""Visit each donated monument in the packed game, including a save with an occupied gate."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1420, 'height': 902}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js('setSpeed(0);state=startShift();for(let i=0;i<900;i++)tick(state)')
        office = page.locator('#win-office')
        paper = page.locator('#win-paper')

        # Check the expected monument site against the unobstructed map beside the office.
        def check_tribute(x, y):
            page.wait_for_function('!sceneDirty')
            assert office.is_visible()
            assert js("""([x,y])=>{
                const b=world.getBoundingClientRect(),dock=document.querySelector('#win-office').getBoundingClientRect()
                const [u,v]=iso(x,y,1.24)
                const left=b.left+camera.x+u*camera.scale,top=b.top+camera.y+v*camera.scale
                return camera.zoom>2 && Math.abs(left-(dock.right+b.right)/2)<4 &&
                    Math.abs(top-(b.top+b.bottom)/2)<4 && document.elementFromPoint(left,top)===world
            }""", [x, y])

        # A player starting out sees neither a wreath at the gate nor a preview of the surprise.
        js("render(state);openPanel('office')")
        assert not js("hits.some(item=>item.summary==='Ehrenplatz am Werkstor')")
        assert 'Ehrenplatz' not in office.inner_text()
        assert 'Steinbüste' not in office.inner_text()
        page.keyboard.press('Escape')
        sizes = []
        for amount, name in [(15000, 'Steinbüste'), (100000, 'Kupferstatue'), (580000, 'Goldstatue')]:
            point = js("""amount=>{
                state.money+=amount-wealth(state)
                state.time=++state.month*MONTH+1
                publish(state)
                showSite(0)
                render(state)
                updateUI(true)
                const h=hits.find(item=>item.id==='office'&&item.summary===officeStatus(state).gift.name)
                const b=world.getBoundingClientRect()
                return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale,h.h]
            }""", amount)
            sizes.append(point[2])

            # Select the actual in-world sculpture and compare it with the office and the newspaper.
            page.mouse.click(*point[:2])
            assert office.locator('.dedication b').inner_text() == name
            assert js("document.querySelector('.dedication img').src===assets[state.news[0].tribute].src")
            office.locator('[data-action=focusTribute]').click()
            check_tribute(.5, 12.5)
            page.keyboard.press('Escape')
            js('showSite(0)')
            page.locator('header [data-panel=paper]').click()
            assert paper.locator('article h3').first.inner_text() == js('state.news[0].headline')
            paper.locator('[data-action=focusTribute]').click()
            assert js('camera.zoom>2')
            page.keyboard.press('Escape')
        assert sizes[0] < sizes[1] < sizes[2]

        # A pre-existing road moves the monument and its focus button together.
        js("""addBuilding(state,footprint('road',1,12,0))
              state.objects[0].x=0
              state=deserialize(serialize(state))
              openPanel('office')""")
        office.locator('[data-action=focusTribute]').click()
        check_tribute(-2.5, 19.5)
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh'):
            select_language(page, code)
            assert 'Goldstatue' not in office.inner_text()
            assert 'Gestiftet von der Belegschaft' not in office.inner_text()
            assert 'Die Dose' not in office.inner_text()
        assert not errors, errors[:2]
        print(engine.name, 'OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
