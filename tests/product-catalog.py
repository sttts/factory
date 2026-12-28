"""Compare main and additional lines, inspect inputs and return from the normal building tool."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from founding import department, found_workshop, press, select_language


def check(engine, width):
    touch = width <= 400
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': width, 'height': 800}, has_touch=touch, locale='de-DE')
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=50000)
        js = page.evaluate
        found_workshop(page)
        js("""setHints('off'); panels.replaceChildren()
              state.money=900; grantTechnology(state,productTech(1)); updateUI(true)""")
        before = js('serialize(state)')

        # A tin line has no parts to buy, but other machines are still discoverable.
        department(page, 'production', 'parts', touch=touch)
        parts = page.locator('#win-parts')
        expect(parts.locator('[data-action^="buyParts:"]')).to_have_count(0)
        expect(parts.get_by_text('Keine Vorprodukte nötig', exact=True)).to_be_visible()
        other = parts.locator('[data-fold=other-parts]')
        assert not other.evaluate('el=>el.open')
        press(other.locator('summary'), touch=touch)
        expect(other.locator('[data-action^="component:"]').first).to_be_visible()
        press(parts.locator('.title [data-action=close]'), touch=touch)
        assert js('serialize(state)') == before

        department(page, 'market', 'catalog', touch=touch)
        catalog = page.locator('#win-catalog')
        root = catalog.locator('.content')

        def hit(locator):
            press(locator, touch=touch)

        def action(key):
            hit(catalog.locator(f'[data-action="{key}"]:visible').first)

        def line(*expected):
            sheet = catalog.locator('.catalog-sheet').first
            text = sheet.inner_text().replace('\xa0', ' ')
            assert all(t in text for t in expected), text
            assert sheet.locator('.catalog-flow button').count() == 3

        assert catalog.evaluate('w=>w.offsetWidth<=360')
        line('Bodenpresse', 'Deckelpresse', 'Packtisch', '0 M')
        action('catalogLine:extra')
        line('Zusatzpresse', '160 M', '70 M', '230 M')
        action('catalog:1')
        line('Form- und Schneidlinie', '95 M', '70 M', '165 M')
        action('catalogLine:main')
        line('Form- und Schneidlinie', '95 M', '✓ Vorhanden')
        assert js('serialize(state)') == before
        assert root.evaluate("""e=>e.querySelector('.chain').getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1""")

        # An external selection must not silently show a different product under an old filter.
        action('catalogFilter:ready')
        action('boardOpen:1')
        market = page.locator('#win-market')
        market.locator('.market-tools input').fill('Autos')
        hit(market.locator('[data-action="boardPick:12"]'))
        hit(market.locator('[data-action="catalog:12"]'))
        assert js('catalogId===12') and catalog.locator('.catalog-product b').inner_text() == 'Autos'
        assert catalog.locator('[data-action="catalogFilter:all"]').get_attribute('aria-pressed') == 'true'
        catalog.locator('[data-command=catalogPart]').select_option('mirror')
        products_list = catalog.locator('[data-fold=catalog-list] > summary')
        hit(products_list)
        expect(catalog.locator('.catalog-matches button')).to_have_count(js('products.length'))
        hit(products_list)
        assert catalog.locator('[data-command=catalogPart]').input_value() == 'mirror'
        action('catalogFilter:later')
        assert catalog.locator('[data-command=catalogPart]').input_value() == 'mirror'
        action('catalogFilter:all')
        action('proposalParts:12')
        assert parts.locator('.part-chain').first.get_attribute('data-output') == 'mirror'
        assert 'Alle Teile je Endprodukt' in parts.inner_text()
        expect(parts.get_by_role('group', name='Teileversorgung für alle Linien')).to_have_count(1)
        expect(parts.locator('[data-action="buyParts:0"]')).to_have_attribute('aria-pressed', 'false')
        expect(parts.locator('[data-action="buyParts:1"]')).to_have_attribute('aria-pressed', 'true')
        assert js("""$('#win-parts .part-chain summary').innerText.includes(unitMark(payback(state,12,'mirror').buying))""")
        hit(parts.locator('[data-action=returnProduct]').first)
        assert catalog.locator('[data-command=catalogPart]').input_value() == 'mirror'

        # A filter may have no matches. Clearing it must return to the whole catalogue.
        catalog.locator('[data-command=catalogSector]').select_option('wood')
        action('catalogFilter:ready')
        action('catalogReset')
        action('catalogFilter:lab')
        assert js('catalogId===9')
        hit(catalog.locator('.margin'))
        assert js("""()=>{
          const {job,profit,margin}=marketQuote(state,9)
          const text=$('#win-catalog [data-fold=margin]').innerText
          return [unitMark(profit),margin+' %',job.qty+' Stück'].every(t=>text.includes(t))
        }""")
        study = catalog.locator('[data-fold=catalog-study] > summary').inner_text().replace('\xa0', ' ')
        assert '65 M' in study and '2 Mon.' in study
        hit(catalog.locator('.margin'))
        action('catalogFilter:all')
        hit(products_list)
        expect(catalog.locator('.catalog-matches button')).to_have_count(js('products.length'))
        hit(catalog.locator('.catalog-matches [data-action="catalog:1"]'))
        assert not catalog.locator('.catalog-results button').count()
        action('returnProduct')
        assert catalog.locator('[data-fold=catalog-list]').evaluate('el=>el.open')
        hit(catalog.locator('.catalog-matches [data-action="catalog:1"]'))
        hit(catalog.locator('[data-fold=catalog-tools] > summary'))
        root.evaluate('el=>el.scrollTop=el.scrollHeight')
        machine = catalog.locator('[data-action="construct:join"]').first
        machine.scroll_into_view_if_needed()
        top = root.evaluate('el=>el.scrollTop')
        assert top > 0
        hit(machine)
        assert abs(js('floorPlan.returnDesk.scroll')-top) <= 1
        assert js("!!floorPlan && building==='join' && !state.remodel")
        hit(page.locator('#planToggle' if touch else '#planner [data-edit=discard]'))
        assert js('!floorPlan && catalogId===1')
        assert catalog.locator('[data-fold=catalog-tools]').evaluate('el=>el.open')
        assert abs(root.evaluate('el=>el.scrollTop')-top) <= 1, (top, root.evaluate('el=>el.scrollTop'))
        assert js('serialize(state)') == before

        # The harbour opens a sector from outside the catalogue, even under an incompatible filter.
        action('catalogFilter:ready')
        if touch:
            hit(catalog.locator('.title [data-action=close]'))
            hit(market.locator('.title [data-action=close]'))
        hit(page.locator('[data-tool=region]'))
        hit(page.locator('#win-region [data-action="atlasTab:routes"]'))
        hit(page.locator('#win-region [data-action="panel:water"]'))
        hit(page.locator('#win-water [data-action="sector:sea"]'))
        assert js("panels.lastElementChild.id==='win-catalog' && products[catalogId].sector==='sea'"), errors
        assert catalog.locator('[data-command=catalogSector]').input_value() == 'sea'
        assert catalog.locator('[data-action="catalogFilter:all"]').get_attribute('aria-pressed') == 'true'
        if touch:
            action('returnProduct')
        else:
            hit(catalog.locator('.title [data-action=close]'))
        assert js("panels.lastElementChild.id==='win-water'")
        hit(page.locator('#win-water .title [data-action=close]'))
        hit(page.locator('#win-region .title [data-action=close]'))
        assert js('!toolView && serialize(state)') == before
        if not touch:
            assert js('catalogId===1') and catalog.locator('[data-action="catalogFilter:ready"]').get_attribute('aria-pressed') == 'true'

        # Test all input branches against the real recipe graph, including kit alternatives.
        assert js("""()=>{
          for(let id=0;id<products.length;id++) {
            showCatalog(id)
            const c=$('#win-catalog')
            for(const type of partLists[id]) {
              const pick=c.querySelector('[data-command=catalogPart]')
              if(pick) {pick.value=type;pick.dispatchEvent(new Event('change',{bubbles:true}))}
              const actual=[...c.querySelectorAll('.chain [data-plan]')].map(e=>e.dataset.plan)
              if(actual.join()!==machineChain(type).join()) throw Error(id+' '+type+' '+actual)
            }
          }
          return true
        }""")
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code, touch=touch)
            assert js("""()=>{
              for(const id of [0,1,9,10,12,24,53]) {
                showCatalog(id)
                const el=$('#win-catalog .content')
                for(const d of el.querySelectorAll('details'))d.open=true
                if(el.scrollWidth>el.clientWidth+1) throw Error(language+' '+id+' '+[el.scrollWidth,el.clientWidth])
                if(el.querySelector('.catalog-product b').textContent!==tr(products[id].name)) return false
              }
              return true
            }"""), code
        assert js('serialize(state)') == before
        # Follow a machine into the regular plan. Only ordering it may debit the account.
        js("panels.replaceChildren();showCatalog(1);updateUI(true)")
        action('construct:join')
        pos = js("""()=>{
          focusPlan([2.5,-2.5,0],1.45)
          render(state)
          const [u,v]=iso(2.5,-2.5,0),b=world.getBoundingClientRect()
          return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
        }""")
        if touch:
            page.touchscreen.tap(*pos)
        else:
            page.mouse.click(*pos)
        assert js("count(worksite(),'join')===1 && !count(state,'join') && state.money===900")
        hit(page.locator('#planner [data-edit=order]'))
        assert js("count(state,'join')===1 && state.money===900-buildables.join[1]")
        js("for(let i=0;i<2400&&state.remodel;i++)tick(state,step/secondsPerDay,true);updateUI(true)")
        assert 'Vorhanden' in catalog.locator('.chain [data-action^="locateTool:join-"]').inner_text()
        assert '95 M' in catalog.locator('.chain').inner_text().replace('\xa0',' ')

        # Each founding industry owns the right pair. Research may finish under an open filter.
        for founder in (0, 1, 9, 16):
            js('''id=>{
                panels.replaceChildren()
                state=startShift(state.identity,id,112350)
                arrangeWorkshop(state,0)
                showCatalog(id)
                updateUI(true)
            }''', founder)
            line(*js('state.presses.map(o=>o.name)'), '0 M')
            action('catalogLine:extra')
            line(js('buildables[parallelTool(state,catalogId)][0]'), 'Packtisch', js("mark(parallelEquipment(state,catalogId).cost)").replace('\xa0', ' '))
        action('catalogFilter:lab')
        chosen = js('catalogId')
        assert js("!state.skills.includes(catalogId)")
        js('grantTechnology(state,productTech(catalogId));updateUI(true)')
        assert js('catalogId') == chosen and 'Serienreif' in catalog.locator('.catalog-product').inner_text()
        # Match the application's native disclosure markers in both states on the same browser.
        assert js('''()=>{
            const titles=[...document.querySelectorAll('#win-catalog .content > .desk-fold > summary')]
            openPanel('hire')
            const reference=document.querySelector('#win-hire [data-fold=applications] > summary')
            const style=el=>{
                const css=getComputedStyle(el)
                return [css.color,css.fontSize,css.fontWeight,css.listStyleType].join()
            }
            return titles.length>=5 && [false,true].every(open=>{
                for(const el of [reference,...titles]) el.parentElement.open=open
                return titles.every(el=>style(el)===style(reference))
            })
        }''')
        assert not errors, errors[:2]
        print(engine.name, width, 'catalogue routes, costs, components and seven languages OK')


with sync_playwright() as pw:
    check(pw.chromium, 1366)
    check(pw.webkit, 360)
