"""A second shift, covering the interactive district, freight, land and technology."""
from pathlib import Path
from math import ceil
from tempfile import gettempdir
import sys
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768})
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=15000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator('[data-action="'+action+'"]').last.click()

        def tool(key):
            page.locator('[data-tool="'+key+'"]').click()

        def shot(name):
            assert not errors, errors[:2]
            page.screenshot(path=Path(gettempdir()) / f'factory-district-{engine.name}-{name}.png')

        def run(*, days=0, seconds=0):
            js("""([days,seconds])=>{
                const total=motionSeconds(days)+seconds
                for(let i=0;i<60*total;i++) tick(state,step/secondsPerDay)
                render(state)
                updateUI(true)
            }""", [days, seconds])

        def at(x,y):
            pos = js('''([x,y])=>{
              render(state)
              const [u,v]=iso(x,y),b=world.getBoundingClientRect()
              return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
            }''',[x,y])
            page.mouse.click(*pos)

        # The price, counterbid, ownership and cash must all agree. Time advances in fixed steps.
        page.keyboard.press('Space')
        assert js('speed===0')
        page.locator('header [data-panel=bank]').click()
        click('fixed:300')
        page.keyboard.press('Escape')
        tool('region')
        shot('region')
        click('visit:1')
        # Every district keeps the mill within reach of the first loan. Check its actual director's premium.
        ask, style, reputation = js("""()=>{
            const p=state.network.plants[0]
            return [p.ask,p.charter.style,state.network.reputation]
        }""")
        premium = [.024, -.021, -.014, .012][style]
        counter = ceil(ask * (.978 + premium - reputation / 1000))
        assert ask - 50 < counter <= 500
        click('adjust:-50')
        click('bid')
        run(days=5)
        assert js('!state.network.plants[0].owned && state.network.plants[0].counter') == counter
        shot('offer')
        click('counterBid')
        run(days=5)
        assert js('state.network.plants[0].owned && state.money') == 500 - counter
        click('shipFrom:1')
        click('drive')
        run(seconds=3)
        assert js('state.network.trips.length===1 && state.network.plants[0].stock[0]===18')
        shot('drive')

        # Watch the handover itself. Signals and traffic change the arrival time.
        for _ in range(30):
            if js('state.network.mileage'):
                break
            run(seconds=1)
        assert js('state.network.mileage===1&&state.network.trips[0].returning')
        click('shuttle')
        assert js('state.network.routes.length===1')
        click('shuttle')
        assert js('state.network.routes.length===0')
        page.keyboard.press('Escape')

        # Use the map itself for a land purchase followed by a hall tile and machinery.
        js('state=startShift();state.money=3000;layers.clear();updateUI(true)')
        tool('district')
        shot('land')
        click('mapLots')
        at(2.5,-3.5)
        assert js('state.parcels.includes(0)&&state.money===2860')
        tool('hall')
        page.locator('[data-choice=hall]').click()
        at(2.5,-3.5)
        assert js('state.objects[0].type==="hall"')
        page.keyboard.press('Escape')
        page.locator('#center').click()
        tool('machines')
        shot('tools')
        page.locator('[data-choice=stamp]').click()
        at(8.5,8.5)
        assert js('count(state,"stamp")===1')
        page.keyboard.press('Escape')
        page.locator('#business [data-deal=lab]').click()
        assert page.locator('.tech').count()==18
        assert page.locator('.tree > svg > path').count()==20
        assert page.locator('[data-action="research:17"]').is_disabled()
        shot('tree')
        click('research:1')
        assert js('state.research.id===1')
        page.keyboard.press('Escape')
        run(days=61)
        assert js('state.skills.includes(1)')
        page.locator('header [data-panel=order]').click()
        click('panel:parts')
        shot('parts')
        click('buyParts')
        assert js('state.network.buyParts===false')

        # Inspect the bottleneck, switch to a paced release and reassign a real rack on the factory floor.
        js('panels.replaceChildren();state=startShift();layers.clear();updateUI(true)')
        page.locator('#center').click()
        tool('cargo')
        page.locator('[data-choice=production]').click()
        assert page.locator('[data-action="productionMode:jit"]').is_disabled()
        click('productionMode:rope')
        click('pace:pack')
        assert js("state.paceStation==='pack'&&state.productionMode==='rope'")
        click('construct:buffer')
        # This plot is nearer to the forklift, but also within reach of the selected packing table.
        at(9.5,7.5)
        assert js("state.money===155&&state.objects[0].station==='pack'&&bufferLimit(state,'pack')===20")
        page.keyboard.press('Escape')
        at(9.5,7.5)
        click('rack:lift')
        assert js("bufferLimit(state,'pack')===8&&bufferLimit(state,'lift')===36")
        shot('rack')
        click('panel:production')
        click('pace:auto')
        js('state.network.upgrades.push(14,17);updateUI(true)')
        click('productionMode:jit')
        assert js('useJit(state)&&!state.paceStation')
        run(days=15)
        shot('jit')
        assert not errors, errors[:2]
        print(engine.name, 'district OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
