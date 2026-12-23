"""Production graph, local works, rail and environmental protection on an offline page."""
from pathlib import Path
from tempfile import gettempdir
import sys
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1510, 'height': 935}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=20000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator('[data-action="' + action + '"]').last.click()

        def reset():
            js('panels.replaceChildren();state=startShift(state.identity);state.money=30000;showSite(0);updateUI(true)')

        def shot(name):
            assert not errors, errors[:2]
            page.screenshot(path=Path(gettempdir()) / f'factory-{engine.name}-industry-{name}.png')

        page.keyboard.press('Space')
        reset()
        page.locator('#business [data-deal=lab]').click()
        click('panel:catalog')
        assert js('catalogId===12')
        assert 'Marge' in page.locator('#win-catalog .margin').inner_text()
        catalog = page.locator('#win-catalog')
        catalog.locator('[data-fold=catalog-tools] > summary').click()
        assert 'Rentabel ab' in catalog.locator('[data-fold=catalog-tools]').inner_text()
        catalog.locator('[data-command=catalogPart]').select_option('mirror')
        page.locator('.chain [data-action="catalog:20"]').click()
        assert js('catalogId===20')
        catalog.locator('[data-fold=catalog-uses] > summary').click()
        catalog.locator('.catalog-downstream [data-action="catalog:12"]').click()
        catalog.locator('[data-fold=catalog-tools] [data-action="component:mirror"]').click()
        click('component:glass')
        assert js("selectedPart==='glass'")
        page.keyboard.press('Escape')
        click('visit:7')
        assert js("siteIndex===7")
        shot('cars')
        click('catalog:12')
        catalog.locator('[data-command=catalogSector]').select_option('wood')
        catalog.locator('[data-fold=catalog-study] > summary').click()
        assert js('catalogId===9')
        click('research:19')
        assert js("state.research.id===19")
        js("monthEnd(state);monthEnd(state);updateUI(true)")
        assert js("state.skills.includes(9)&&!hasTech(state,9)")
        page.locator('#win-patents .title [data-action="close"]').click()
        if not catalog.locator('[data-fold=catalog-uses]').evaluate('el=>el.open'):
            catalog.locator('[data-fold=catalog-uses] > summary').click()
        click('ownBatch:9')
        assert js("state.orderQueue[0].internal&&state.orderQueue[0].qty===12")

        # Switch languages with a graph and all manufacturing branches open.
        reset()
        js("state.skills=products.map((p,i)=>i);showCatalog(53)")
        for lang in ['de', 'en', 'fr', 'es', 'it', 'ja', 'zh']:
            select_language(page, lang)
            assert js("document.querySelector('.catalog-product b').textContent===tr(products[53].name)")
            assert js("document.querySelector('.margin span').textContent===tr('Marge · Schätzung')")
        assert js("""()=>{
            for(let i=0;i<products.length;i++) {
              showCatalog(i)
              if(!document.querySelector('.models [aria-pressed=true] img')||!document.querySelector('.margin')) return false
            }
            return true
        }""")
        select_language(page, 'de')

        # Reach the dock through the toolbar, build at the fixed harbour and pollute the river.
        reset()
        js("state.skills.push(14)")
        page.locator('#planToggle').click()
        page.locator('[data-category=utilities]').click()
        page.locator('[data-prerequisite=water]').click()
        click('buildDock')
        assert js("!state.water.dock && worksite().water.dock && floorPlan.result.cost===dockCost")
        page.locator('[data-edit=order]').click()
        assert js("state.water.dock")
        js("for(let i=0;i<3;i++){recordWaste(state,14,18);waterMonth(state)};render(state);updateUI(true)")
        assert js("hits.some(h=>h.summary==='Giftiges Wasser')&&hits.some(h=>h.summary==='Fischsterben')")
        shot('pollution')
        click('construct:treatment')
        assert js("building==='treatment'&&camera.zoom===1")
        pos = js("""()=>{
            render(state)
            const [u,v]=iso(8.5,8.5),b=world.getBoundingClientRect()
            return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
        }""")
        page.mouse.click(*pos)
        assert js("count(worksite(),'treatment')===1 && !count(state,'treatment')")
        page.locator('[data-edit=order]').click()
        assert js("count(state,'treatment')===1")
        page.keyboard.press('Escape')

        # Use the actual lab, build the siding, unload one car and resume from a saved train.
        reset()
        js("state.month=110;state.network.upgrades.push(9,10)")
        page.locator('#business [data-deal=lab]').click()
        page.locator('#win-lab .lab-tools input').fill('Gleisanschluss')
        page.locator('#win-lab .tech[data-action="labPick:18"]').click()
        click('research:18')
        js("for(let i=0;i<4;i++)monthEnd(state);state.available[0]=100;updateUI(true)")
        assert js("hasTech(state,18)&&!state.skills.includes(18)")
        page.locator('#win-patents .title [data-action="close"]').click()
        click('panel:rail')
        click('railBuild')
        assert js("!state.rail && worksite().rail && floorPlan.result.cost===railCost")
        page.locator('[data-edit=order]').click()
        click('railOrder')
        js("advanceRail(state,19);render(state);updateUI(true)")
        assert js("state.stock[0]===24&&railInbound(state,0)===24")
        shot('train')
        js("restore(serialize(state));advanceRail(state,45);render(state)")
        assert js("!state.rail.train&&state.stock[0]===48")

        # Inspect a frame on the way to the presses and follow the actual porter from the machine.
        js("""()=>{
            setSpeed(0)
            panels.replaceChildren()
            state=startShift(state.identity,1)
            state.talks=state.network.buyParts=false
            for(let i=0;i<5000;i++) {
                tick(state,step/secondsPerDay)
                const load=inputLoad(state,0,'join')
                const a=load?.carrying&&employee(state,load.worker).agent
                if(a?.cargo==='trolley'&&a.frac>.55) break
            }
            showSite(0)
            openPanel('press0')
            render(state)
            updateUI(true)
        }""")
        assert js("inputLoad(state,0,'join').carrying>0 && state.presses.every(p=>!p.made)")
        press = page.locator('#win-press0')
        assert 'Teile unterwegs' in press.inner_text()
        press.locator('[data-action^="worker:"]').click()
        assert 'Schweißrahmen' in page.locator('#win-worker').inner_text()
        assert not errors, errors[:3]
        print(engine.name, 'industry OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
