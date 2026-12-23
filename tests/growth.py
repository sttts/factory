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

    def check(key, setup):
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            careerFirst(s,'chapter1')
            careerFirst(s,'chapter2')
            s.deliveries=2
            s.lastBill={name:'Z',product:1,qty:12}
            """ + setup + """
            chooseAmbition(s,'auto')
            updateUI(true)
            openPanel('career')
        }""")
        assert not errors, errors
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

    check('expansion', 's.skills.push(9)')
    assert js("!('product' in state.guideTarget) && expansionQuote(state).product===9")
    press(guide.locator('[data-fold=funding-expansion] summary'))
    assert js("""()=>{
        const q=expansionQuote(state),el=$('#win-guide [data-fold=funding-expansion]')
        return el.textContent.includes(bankMark(q.required))&&el.textContent.includes(products[q.product].name)
    }""")
    check('parallel', """
        s.skills.push(9)
        s.mainMargins=[12,10]
        s.money=1100
        s.month=3
        s.time=MONTH*3
        s.history=[2,1,0].map(month=>({month,operating:10,profit:10}))
        for(const job of lineJobs) {
            Object.assign(s.applicants[0],{job,trait:0})
            hire(s,0)
        }
        checkExpansion(s)
    """)
    assert js("!('product' in state.guideTarget) && careerDone(state,'expansion')")
    before = js('serialize(state)')
    press(guide.locator('.primary-action[data-action="followGoal:parallel"]'))
    planner = page.locator('#planner')
    selector = planner.locator('[data-line-product]')
    assert selector.is_visible()
    assert js("""floorPlan.lineBudget.product===expansionQuote(state).product &&
        floorPlan.lineBudget.required===expansionQuote(state).required""")
    start = int(selector.input_value())
    other = 0 if start == 9 else 9
    selector.select_option(str(other))
    assert js(f"""floorPlan.lineBudget.product==={other} && floorPlan.result.lines[0].product==={other} &&
        floorPlan.lineBudget.required===expansionBudget(state,{other}).required""")
    press(planner.locator('[data-fold=line-budget] summary'))
    assert js("$('#planner').textContent.includes(bankMark(floorPlan.lineBudget.required))")
    assert planner.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    press(planner.locator('[data-edit=discard]'))
    assert guide.is_visible() and js('serialize(state)') == before

    # A player can make exactly the same decision without going through a lesson.
    press(guide.locator('.title [data-action=close]'))
    press(page.locator('#tools [data-tool=plan]'))
    press(page.locator('#catalogue [data-category=machines]'))
    press(page.locator('#catalogue [data-edit=line]'))
    assert int(selector.input_value()) == start
    selector.select_option(str(other))
    press(planner.locator('[data-edit=order]'))
    assert js(f"state.lines[0].product==={other} && !!state.remodel && state.job.product===1 && state.product===1")

    # Both presses can make tins. Start the regular business first if it would otherwise take the jewellery order.
    for idle in (True, False):
        js("""idle=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,0,112350)
            arrangeWorkshop(s,0)
            grantTechnology(s,productTech(2))
            s.autoBuy=true
            s.autoOrder=s.talks=false
            s.money=8000
            if(idle) s.job=null
            s.purchase=null
            s.lastBill={product:0}
            s.deliveries=2
            s.stock[2]=60
            s.month=3
            s.time=90
            s.mainMargins=[12,10]
            s.history=[2,1,0].map(month=>({month,operating:10,profit:10}))
            careerFirst(s,'chapter1')
            careerFirst(s,'chapter2')
            refreshMarket(s)
            checkExpansion(s)
            chooseAmbition(s,'auto')
            updateUI(true)
            openPanel('guide')
        }""", idle)
        press(guide.locator('[data-action="followGoal:parallel"]').first)
        assert js('floorPlan.lineBudget.lot.spot && floorPlan.lineBudget.lot.product===2')
        press(planner.locator('[data-edit=order]'))
        js("""()=>{
            for(let i=0;i<220&&state.remodel;i++) tick(state,.1,false)
            updateUI(true)
        }""")

        # Manual purchasing must open on the raw material for the next order, even while the other line is busy.
        original = js('serialize(state)')
        needed = 0 if idle else 2
        js("""id=>{
            state.autoBuy=false
            state.guidance={...newGuidance(),buyingIntroduced:id!==0}
            state.stock[id]=0
            state.purchase=null
            updateUI(true)
        }""", needed)
        primary = guide.locator('.primary-action').first
        assert primary.get_attribute('data-action') == f'supplyFor:{needed}', guide.inner_text()
        material = js(f'products[{needed}].material')
        assert js(f'products[{needed}].name') in guide.inner_text() and material in guide.inner_text()
        before = js('serialize(state)')
        press(primary)
        market = page.locator('#win-market')
        assert market.is_visible() and js('marketIndex') == needed
        assert market.locator('.desk-focus strong').first.inner_text() == material
        assert js('serialize(state)') == before
        press(market.locator('[data-action="buy:36"]'))
        assert js('state.purchase.product') == needed
        press(market.locator('.title [data-action=close]'))
        js('save=>{state=deserialize(save);updateUI(true)}', original)
        for product in ([0, 2] if idle else [2]):
            command = f'followGoal:spot-{product}'
            primary = guide.locator('.primary-action').first
            assert primary.get_attribute('data-action') == command, guide.inner_text()
            before = js('serialize(state)')
            press(primary)
            book = page.locator('#win-product')
            offer = book.locator(f'[data-action="spot:{product}"]')
            assert offer.is_visible() and js('serialize(state)') == before
            assert offer.evaluate('el=>el.getBoundingClientRect().bottom<=el.closest(".content").getBoundingClientRect().bottom+1')
            press(offer)
            assert js("state.job.product===0")
            if book.is_visible():
                press(book.locator('.title [data-action=close]'))
        assert js("state.lines[0].product===2 && state.lines[0].remaining===24 && !careerDone(state,'parallel')")
        assert js("""()=>{
            const s=state=deserialize(serialize(state))
            for(let i=0;i<20000&&!s.lines[0].done;i++) tick(s,step/secondsPerDay,true)
            return s.lines[0].done===1 && careerDone(s,'parallel') && currentGoalKey(s)==='paidDuo'
        }""")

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
        s.job.qty=48
        s.job.price=12
        s.autoBuy=true
        for(let i=0;i<16000&&!paidDuoProgress(s,true);i++) {
            if(!s.lines[0].remaining&&!s.orderQueue.length&&!s.freight?.length)
                selectOrder(s,{...automaticOrder(s,9),qty:24,price:12,routeLine:1})
            tick(s)
        }
    """)
    assert js("nextGuideGoal(state).score==='1 / 2'")
    assert guide.locator('.growth-time').count() == 2

    # Removing a productive line must offer a new plan within the unfinished pair lesson.
    js("""()=>{
        retireLine(state,state.lines[0].id)
        chooseAmbition(state,'auto')
        updateUI(true)
        refreshPanel($("#win-guide"))
    }""")
    assert js("lessonSatisfied(state,'parallel') && currentGoalKey(state)==='paidDuo'")
    assert guide.locator('[data-step=paidDuo] .growth-lanes').is_visible()
    assert guide.locator('[data-action="followGoal:parallel"]').first.is_visible()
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
    check('buffer', """
        s.autoBuy=s.autoOrder=true
        for(const p of s.presses) p.auto=true
        s.productionMode='rope'
        s.paceStation='cart'
        s.reserveSize='small'
        for(let i=0;i<7200;i++) tick(s,step/secondsPerDay,true)
    """)
    press(guide.locator('.primary-action').first)
    board = page.locator('#win-production')
    press(board.locator('[data-action="reserveSize:normal"]'))
    assert js("!!state.packingTrial && !careerDone(state,'buffer')")
    js("""()=>{
        for(let i=0;i<3600;i++) tick(state,step/secondsPerDay,true)
        updateUI(true)
    }""")
    assert js("state.achievements.buffer.afterWait < state.achievements.buffer.beforeWait")
    assert board.locator('.packing-wait').count() == 2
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
