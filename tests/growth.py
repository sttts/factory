"""Exercise chapter three in the packaged game through the same previews players use."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


def play(browser, width, out):
    touch = width < 600
    page = browser.new_page(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(9000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=50000)
    found_company(page, company='Kleineisen & Co.')
    guide = page.locator('#win-guide')
    catalog = page.locator('#win-catalog')
    planner = page.locator('#planner')
    palette = page.locator('#catalogue')
    project = page.locator('#project')
    primary = guide.locator('.primary-action').first

    titles = {}

    def press(control):
        control.tap() if touch else control.click()
        assert not errors, errors

    def snapshot(key):
        if out:
            page.mouse.move(2, 2)
            # Let the tap highlight fade before capturing the illustration.
            page.wait_for_timeout(350)
            guide.screenshot(path=out / f'chapter3-{key}-{width}.png')

    def start(founder, setup, panel):
        js("""([founder,panel])=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            const s=state=startShift(state.identity,founder,112350)
            arrangeWorkshop(s,0)
            careerFirst(s,'chapter1')
            careerFirst(s,'chapter2')
            s.deliveries=2
            s.lastBill={name:'Z',product:founder,qty:12}
            """ + setup + """
            chooseAmbition(s,'auto')
            updateUI(true)
            openPanel(panel)
        }""", [founder, panel])
        assert not errors, errors

    def check(key, setup, founder=1):
        start(founder, setup, 'career')
        career = page.locator('#win-career')
        assert career.locator('#chapter-2[aria-selected=true]').is_visible()
        assert career.locator('[role=tab][aria-disabled=true]').count() == 2
        assert not career.locator('[data-fold=all-goals]').count()

        # Leave the automatic lesson through the chapter checklist, then select it again by its picture.
        preview = page.locator('#win-goalPreview')
        if key in ('expansion', 'parallel', 'paidDuo'):
            assert career.locator('.goal-card[aria-current]').get_attribute('data-goal') == key
            press(career.locator('.chapter-checks [data-action="goalPreview:capital"]'))
            press(preview.locator('[data-action="ambition:capital"]'))
            assert js("state.ambition==='capital'")
        candidate = career.locator(f'.goal-card[data-goal={key}] .card-read')
        if key == 'capital':
            assert not candidate.count()
            candidate = career.locator('.chapter-checks [data-action="goalPreview:capital"]')
        assert candidate.is_visible(), (key, js('[...careerOptions(state).keys()]'))
        before = js('serialize(state)')
        press(candidate)
        widget = f'.workshop-picture[data-step={key}]'
        contents = preview.locator(widget).text_content()
        assert contents and js('serialize(state)') == before
        press(preview.locator(f'[data-action="ambition:{key}"]'))
        assert js('[state.ambition,state.guideTarget.key]') == [key, key]
        active = career.locator('.goal-card[aria-current]')
        assert active.get_attribute('data-goal') == key
        press(active.locator('.card-read'))
        assert guide.locator(widget).text_content() == contents
        if width == 360:
            for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
                select_language(page, lang)
                title = guide.locator('.guide-head b').inner_text()
                assert title and title not in titles.setdefault(lang, set()), (key, lang, title)
                titles[lang].add(title)
                assert title == page.locator('#guide span').inner_text(), (key, lang)
                assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (key, lang)
        assert not errors, errors
        snapshot(key)

    def follow(action, target):
        assert primary.get_attribute('data-action') == action, guide.inner_text()
        before = js('serialize(state)')
        press(primary)
        assert page.locator(target).first.is_visible() and js('serialize(state)') == before, action

    def place(x, y):
        # Centre the real map on the tile, then let its normal hit test and drafting rules handle the click.
        point = js("""([x,y])=>{
            focusPlan([x+.5,y+.5,0],1.45)
            render(state)
            const [u,v]=iso(x+.5,y+.5,0),b=world.getBoundingClientRect()
            const pos=[b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
            if(document.elementFromPoint(...pos)!==world) throw Error('Obstructed floor tile '+pos)
            return pos
        }""", [x, y])
        page.touchscreen.tap(*point) if touch else page.mouse.click(*point)

    def order(cost):
        assert js('floorPlan.result.cost') == cost
        assert not planner.locator('[data-line-product], .line-project').count()
        assert planner.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        cash = js('state.money')
        press(planner.locator('[data-edit=order]'))
        assert js('!!state.remodel && !floorPlan && state.money') == cash - cost

    def complete_build():
        js("""()=>{
            for(let i=0;i<2400&&state.remodel;i++) tick(state,step/secondsPerDay,true)
            updateUI(true)
        }""")
        assert js("!state.remodel && !careerDone(state,'parallel')")

    def book_spot(product, main=0):
        follow(f'followGoal:spot-{product}', f'#win-product [data-action="spot:{product}"]')
        book = page.locator('#win-product')
        offer = book.locator(f'[data-action="spot:{product}"]')
        assert offer.evaluate('el=>el.getBoundingClientRect().bottom<=el.closest(".content").getBoundingClientRect().bottom+1')
        press(offer)
        assert js('state.job.product') == main
        if book.is_visible():
            press(book.locator('.title [data-action=close]'))

    def first_pack(product):
        assert js("""id=>{
            const l=state.lines[0]
            return l.product===id && l.remaining===24 && !l.done && !careerDone(state,'parallel')
        }""", product)
        assert js("""()=>{
            const s=state=deserialize(serialize(state))
            for(let i=0;i<22000&&!s.lines[0].done;i++) tick(s,step/secondsPerDay,true)
            updateUI(true)
            return s.lines[0].done===1 && careerDone(s,'parallel') && currentGoalKey(s)==='paidDuo'
        }""")

    def pick_next():
        follow('followGoal:nextLot-1', '#win-object [data-action="lineProduct:2"]')
        machine = page.locator('#win-object')
        assert machine.locator('.lot-pulse').inner_text() == 'Nächstes Los'
        press(machine.locator('[data-action="lineProduct:2"]'))
        assert js('state.lines[0].nextProduct===2 && state.product===0')
        press(machine.locator('.title [data-action=close]'))
        assert 'Schmuckdosen' in guide.inner_text()

    check('expansion', 's.skills.push(9)')
    assert js("!('product' in state.guideTarget) && expansionQuote(state).product===9")
    press(guide.locator('[data-fold=funding-expansion] summary'))
    assert js("""()=>{
        const q=expansionQuote(state),el=$('#win-guide [data-fold=funding-expansion]')
        return el.textContent.includes(bankMark(q.required))&&el.textContent.includes(products[q.product].name)
    }""")
    assert 'Beispielrechnung' in guide.inner_text() and 'Bau und Anlauf' in guide.inner_text()

    # Each new production line starts with a profitable first quarter.
    funded = """
        grantTechnology(s,productTech(2))
        s.mainMargins=[12,10]
        s.month=3
        s.time=MONTH*3
        s.history=[2,1,0].map(month=>({month,operating:10,profit:10}))
        s.autoBuy=true
        s.purchase=null
        s.autoOrder=s.talks=false
    """
    check('parallel', funded + """
        grantTechnology(s,productTech(1))
        s.money=1300
        refreshMarket(s)
        checkExpansion(s)
    """, founder=0)
    assert js("!('product' in state.guideTarget) && careerDone(state,'expansion')")
    assert 'Schmuckdosen' not in guide.inner_text() and 'Werkzeugkästen' not in guide.inner_text()
    assert guide.locator('.growth-lanes .rig .node').count() == 3
    before = js('serialize(state)')

    # The catalogue compares equipment without choosing a product, reserving stock or charging the player.
    follow('followGoal:catalog', '#win-catalog .catalog-matches [data-action="catalog:1"]')
    assert js("""()=>{
        const c=$('#win-catalog').catalog
        return catalogId===state.product && c.extra && c.filter==='ready' && c.sector==='all'
    }""")
    products_list = catalog.locator('[data-fold=catalog-list]')
    assert products_list.evaluate('el=>el.open')
    assert catalog.locator('.content').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    for product, machine, total in [(2, 'press', 230), (1, 'finish-metal', 165)]:
        if product == 1:
            press(products_list.locator('summary'))
        press(catalog.locator(f'.catalog-matches [data-action="catalog:{product}"]'))
        assert js("$('#win-catalog').catalog.extra && catalogId") == product
        assert f'{total} M' in catalog.locator('.catalog-sheet').first.inner_text().replace('\xa0', ' ')
        assert js("id=>expansionBudget(state,id).cost", product) == total
        press(catalog.locator(f'[data-action="construct:{machine}"]').first)
        assert js('building') == machine and js('floorPlan.result.empty && !state.lines.length')
        assert not page.locator('[data-line-product], #project .plan-product').count()
        assert js('serialize(state)') == before
        if product == 2:
            press(page.locator('#planToggle'))
            assert catalog.is_visible() and js('catalogId===2 && !floorPlan')

    # The cell can stand on its own. Only the later bench purchase creates a line.
    place(1, -4)
    assert js("count(worksite(),'finish-metal')===1 && !count(state,'finish-metal') && !state.lines.length")
    assert js('serialize(state)') == before
    order(95)
    assert catalog.is_visible() and js('catalogId===1 && !state.lines.length')
    press(catalog.locator('.title [data-action=close]'))
    assert 'Im Bau' in guide.inner_text() and 'Form- und Schneidlinie' in guide.inner_text()
    follow('panel:staffing', '#win-staffing')
    press(page.locator('#win-staffing .title [data-action=close]'))
    complete_build()
    snapshot('machine')

    # A paid machine does not waive the reserve or the quarter check before buying the bench.
    installed = js('serialize(state)')
    js('state.money=70;updateUI(true)')
    assert js("nextGuideGoal(state).need==='cash' && nextGuideGoal(state).line.type==='finish-metal'")
    assert js('bankMark(nextGuideGoal(state).funding.required-state.money)') in guide.inner_text()
    assert primary.get_attribute('data-action') != 'construct:bench'
    assert guide.locator('[data-action="construct:bench"]').first.is_visible()
    js('state.money=8000;state.history[0].operating=-50;updateUI(true)')
    assert js("nextGuideGoal(state).need==='quarter'")
    assert primary.get_attribute('data-action') == 'panel:account'
    assert guide.locator('[data-action="construct:bench"]').first.is_visible()
    js('save=>{state=deserialize(save);updateUI(true)}', installed)
    follow('construct:bench', '#project')
    assert js("building==='bench' && project.connection.machine.type==='finish-metal' && !state.lines.length")
    place(2, -3)
    assert not project.locator('.plan-product').count()
    assert project.locator('.plan-team figure').count() == 3
    press(project.locator('#orderPlan'))
    assert js('worksite().lines[0].product===1 && !state.lines.length')
    order(70)
    assert js('state.lines[0].product===1 && state.job.product===0 && state.product===0')
    complete_build()
    assert guide.is_visible() and 'Werkzeugkästen' in guide.inner_text()
    book_spot(1)
    first_pack(1)

    # The normal palette builds a press and bench together. The product is set at the machine afterwards.
    for idle in (True, False):
        start(0, funded + ("s.job=null" if idle else "") + """
            s.money=8000
            s.stock[2]=60
            refreshMarket(s)
            checkExpansion(s)
        """, 'guide')
        assert js("expansionQuote(state).lot.spot && expansionQuote(state).lot.product===2")
        before = js('serialize(state)')
        press(guide.locator('[data-action="followGoal:parallel"]'))
        tile = palette.locator('[data-plan=press]')
        assert 'Schmuckdosen' in tile.locator('.makes').inner_text()
        assert not palette.locator('[data-edit=line]').count()
        assert js("floorPlan.category==='machines' && floorPlan.result.empty && !building")
        press(page.locator('#planToggle'))
        assert guide.is_visible() and js('serialize(state)') == before
        press(guide.locator('.title [data-action=close]'))
        press(page.locator('#tools [data-tool=plan]'))
        press(palette.locator('[data-category=machines]'))
        press(tile)
        place(1, -4)
        place(3, -3)
        assert not project.locator('.plan-product').count()
        press(project.locator('#orderPlan'))
        assert js('worksite().lines[0].product===0 && !state.lines.length')
        assert js('serialize(state)') == before
        order(230)
        complete_build()
        press(page.locator('#guide'))
        ready = js('serialize(state)')
        pick_next()
        assert js('!state.lines[0].remaining')

        # Manual purchasing must open on the raw material for the next order, even while the other line is busy.
        original = js('serialize(state)')
        needed = 0 if idle else 2
        js("""id=>{
            state.autoBuy=false
            state.guidance={...newGuidance(),buyingIntroduced:id!==0}
            state.stock[id]=0
            state.purchase=null
            delete state.purchaseQueue
            updateUI(true)
        }""", needed)
        material = js(f'products[{needed}].material')
        assert js(f'products[{needed}].name') in guide.inner_text() and material in guide.inner_text()
        follow(f'supplyFor:{needed}', '#win-market')
        market = page.locator('#win-market')
        assert js('marketIndex') == needed
        assert market.locator('.desk-focus strong').first.inner_text() == material
        press(market.locator('[data-action="buy:36"]'))
        assert js('id=>supplierQuantity(state,id)', needed) == 36
        press(market.locator('.title [data-action=close]'))
        js('save=>{state=deserialize(save);updateUI(true)}', original)
        if idle:
            book_spot(0)

        # Parts purchases remain a separate decision in the normal sourcing window.
        js('state.network.buyParts=false;updateUI(true)')
        follow('proposalParts:2', '#win-parts')
        parts = page.locator('#win-parts')
        assert 'Schmuckdosen' in parts.inner_text()
        press(parts.locator('[data-action="buyParts:1"]'))
        assert js("state.network.buyParts && !state.lines[0].remaining")
        press(parts.locator('.title [data-action=close]'))

        book_spot(2)
        first_pack(2)

    # A crew dedicated to decorative tins can start there even with a pending order for plain tins.
    js("""saved=>{
        const s=state=deserialize(saved)
        for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
        for(const job of lineJobs) {
            Object.assign(s.applicants[0],{job,trait:0})
            if(!hire(s,0)) throw Error('missing specialist')
            assignScope(s,s.workers.at(-1),{product:2})
        }
        selectOrder(s,marketLot(s,0))
        tick(s,.1,false)
        updateUI(true)
    }""", ready)
    assert js('state.orderQueue[0].product===0 && !state.lines[0].remaining')
    pick_next()
    js('state=deserialize(serialize(state));updateUI(true)')
    book_spot(2)
    assert js('state.orderQueue[0].product===0 && state.lines[0].product===2')
    first_pack(2)

    # The automatic desk takes the first tin order on the newly built press. Switch only the next lot.
    js("""saved=>{
        const s=state=deserialize(saved)
        s.autoOrder=true
        s.contracts[0].declined=true
        for(let i=0;i<120&&!s.lines[0].remaining;i++) tick(s,step/secondsPerDay,true)
        updateUI(true)
    }""", ready)
    line = js('state.lines[0]')
    assert line['remaining'] == 24 and line['product'] == 0 and line['source'] == 'auto', line
    assert 'Laufendes Los' in guide.inner_text() and 'Schmuckdosen' not in guide.inner_text()
    pick_next()
    assert js('state.lines[0].lotId') == line['lotId']
    assert js('state.lines[0].product===0 && state.lines[0].remaining===24')
    assert 'Blechdosen' in guide.locator('.rig').inner_text()
    assert 'Schmuckdosen' in guide.locator('.growth-evidence').inner_text()
    follow('panel:order', '#win-order')

    # The workshop now makes tools. Selling a retired tin press must not demand a replacement.
    start(0, """
        s.money=8000
        s.autoOrder=false
        s.autoBuy=true
        s.stock[1]=100
        s.stock[0]=300
        grantTechnology(s,productTech(1))
        installBuilding(s,footprint('finish-metal',1,-4,0))
        for(let i=0;s.job&&i<3000;i++) tick(s,.2,false)
        selectOrder(s,marketLot(s,1))
        tradePress(s,s.presses[0])
        careerFirst(s,'expansion')
        if(!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('missing spare press')
    """, 'guide')
    complete_build()
    js('state=deserialize(serialize(state));updateUI(true)')
    assert js('state.presses[0].removed && productiveMain(state)')
    book_spot(0, main=1)
    first_pack(0)

    # The machine selected for a later batch does not override the ordinary dispatch decision.
    start(0, """
        s.money=8000
        s.autoOrder=false
        s.autoBuy=true
        s.stock[2]=100
        s.stock[0]=300
        grantTechnology(s,productTech(2))
        careerFirst(s,'expansion')
        for(let n=0;n<2;n++) {
            if(!orderRemodel(s,parallelPlan(s,0).plan)) throw Error('missing line')
            for(let i=0;s.remodel&&i<500;i++) tick(s,.1,false)
        }
        s.lines[0].nextProduct=2
    """, 'guide')
    assert 'Linie 1' in guide.locator('.growth-lanes').inner_text()
    assert 'voraussichtlich Linie 2' in guide.inner_text()
    book_spot(2)
    assert js('!state.lines[0].remaining && state.lines[1].product===2 && state.lines[1].remaining===24')

    check('paidDuo', """
        s.money=8000
        s.autoOrder=s.talks=false
        s.skills.push(9)
        s.stock[9]=s.stock[s.product]=200
        for(const job of lineJobs) {
            Object.assign(s.applicants[0],{job,trait:0})
            hire(s,0)
        }
        const machine=installBuilding(s,footprint('finish-wood',8,8,0))
        const table=installBuilding(s,footprint('bench',9,5,0))
        if(!commission(s,machine,table,9)) throw Error('missing line')
        // Wait for the main invoice after the first side payment, before its own due date.
        s.job.qty=72
        s.job.price=12
        s.autoBuy=true
        for(let i=0;i<16000;i++) {
            if(paidDuoProgress(s,true)&&s.accounts.some(a=>a.product===1&&a.qty===72)) break
            if(!s.lines[0].remaining&&!s.orderQueue.length&&!s.freight?.length)
                selectOrder(s,{...automaticOrder(s,9),qty:24,price:12,routeLine:1})
            tick(s)
        }
    """)
    assert js("paidDuoProgress(state,true)===1 && nextGuideGoal(state).score==='1 / 2'")
    assert js("state.accounts.some(a=>a.product===1 && a.qty===72 && a.month>state.month)")
    assert guide.locator('.growth-time').count() == 2

    # The unfinished pair lesson reconnects a retired line using its existing equipment.
    js("""()=>{
        retireLine(state,state.lines[0].id)
        chooseAmbition(state,'auto')
        updateUI(true)
        refreshPanel($("#win-guide"))
    }""")
    assert js("lessonSatisfied(state,'parallel') && currentGoalKey(state)==='paidDuo'")
    assert guide.locator('[data-step=paidDuo] .rig').is_visible()
    follow('followGoal:looseDrive', '#win-object [data-action=commission]')
    press(page.locator('#win-object [data-action=commission]'))
    assert js("state.lines.length===1 && state.lines[0].product===9")
    check('capital', """
        s.month=6
        s.time=MONTH*6
        s.history=[-50,10,5,6,-3,14].map((profit,i)=>({month:5-i,profit,operating:profit}))
        s.money+=760-earnedWealth(s)
    """)
    assert guide.locator('.growth-chart .negative').count() == 2
    assert guide.locator('.growth-chart .positive').count() == 4
    assert guide.locator('.growth-capital .meter i').evaluate('i=>parseFloat(i.style.width)') == 76
    press(guide.locator('[data-fold=growth-months] summary'))
    assert guide.locator('[data-fold=growth-months] > .row').count() == 6
    press(guide.locator('.primary-action').first)
    assert page.locator('#win-account').is_visible()
    press(page.locator('#win-account .title [data-action=close]'))
    assert guide.locator('[data-fold=growth-months]').evaluate('el=>el.open')

    # Use a real constrained run and change the amount through the normal production window.
    start(1, """
        s.autoBuy=s.autoOrder=true
        for(const p of s.presses) p.auto=true
        s.productionMode='rope'
        s.paceStation='cart'
        s.reserveSize='small'
        for(let i=0;i<7200;i++) tick(s,step/secondsPerDay,true)
    """, 'career')
    assert not page.locator('#win-career [data-goal=buffer], #win-career [data-action="goalPreview:buffer"]').count()
    js("openPanel('production')")
    board = page.locator('#win-production')
    board.locator('[data-field=buffer]').select_option('normal')
    assert js("!state.packingTrial && !careerDone(state,'buffer')")
    js("""()=>{
        for(let i=0;i<3600;i++) tick(state,step/secondsPerDay,true)
        updateUI(true)
    }""")
    assert js("!careerDone(state,'buffer') && state.reserveSize==='normal'")
    assert js("controlComparison(state).after.packed > 0 && controlComparison(state).after.tableWait < controlComparison(state).before.tableWait")
    assert not board.locator('.packing-wait').count()
    assert not errors, errors
    print(browser.browser_type.name, width, 'growth previews, selection, ledger and buffer passed')
    page.close()


parser = ArgumentParser()
parser.add_argument('--out', type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    for engine, width in [(pw.chromium, 1366), (pw.chromium, 390), (pw.webkit, 360)]:
        with engine.launch() as browser:
            play(browser, width, args.out)
