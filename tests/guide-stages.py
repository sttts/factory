"""Try the five optional guide pages, the four founding industries and the majority handoff."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(engine, width, height):
    with engine.launch() as browser:
        mobile = width < 800
        page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-machines-{name}-{width}.png')

        def act(command):
            btn = page.locator(f'#win-guide [data-action="{command}"]').first
            if mobile:
                btn.tap()
            else:
                btn.focus()
                page.keyboard.down('Enter')
                if command.startswith('guideAuto:'):
                    # The next focused control would enable automation on a repeated key event.
                    page.keyboard.down('Enter')
                page.keyboard.up('Enter')
            assert not errors, errors[:2]

        def check_marker(selector):
            marker = page.locator('.goal-route.visible')
            marker.wait_for(timeout=2500)
            assert marker.evaluate('''(el,selector)=>{
                const r=el.getBoundingClientRect()
                return !!document.elementFromPoint(r.x,r.y).closest(selector)
            }''', selector), selector

        def chapters():
            fold = page.locator('#win-guide [data-fold=guide-stages]')
            if not fold.evaluate('e=>e.open'):
                summary = fold.locator('summary').first
                (summary.tap if mobile else summary.click)()
            assert fold.locator('.guide-page').is_visible()

        def guide(browse=False):
            page.locator('#guide').click()
            assert js("panels.lastElementChild.id==='win-guide'")
            if browse:
                chapters()

        js("""()=>{
            setSpeed(0)
            hintBook.off=true
            hideHint()
            panels.replaceChildren()
            state=startShift(state.identity)
            updateUI(true)
        }""")
        guide()
        chapter = page.locator('#win-guide .guide-page')
        assert chapter.is_hidden()
        chapters()
        assert 'Die ersten Gewinne' in chapter.locator('h4').inner_text()
        assert page.locator('#win-guide .primary-action').get_attribute('data-action') == 'followGoal:order-1'
        assert not page.locator('#win-guide [data-action=compareDoor]').count()
        capture('workshop')

        # Browsing the strategy or investment pages on day one has no cost or progression effect.
        before = js('serialize(state)')
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            for index in range(5):
                act(f'guideStep:{index}')
                assert js("""i=>{
                    const panel=$('#win-guide .content')
                    return panel.querySelector('h4').textContent===tr(guideStages[i])&&
                        [...panel.querySelectorAll('button')].every(b=>buttonHelp(b))&&
                        panel.scrollWidth<=panel.clientWidth+1
                }""", index), (code, index)
        act('guideStep:auto')
        assert js('serialize(state)') == before
        act('guideView:Verkehr')
        check_marker('[data-tool=overlays]')
        assert js("overlay==='Verkehr' && panels.lastElementChild.id==='win-overlays'")

        # Every founding industry quotes a genuine order and a project that can be started now.
        for product in (0, 1, 9, 16):
            expected = js("""product=>{
                panels.replaceChildren()
                const s=state=startShift(state.identity,product)
                s.month=2
                s.time=s.month*MONTH
                s.deliveries=1
                s.network.holiday='geliefert'
                const id=guideProduct(s), o=s.contracts[id]
                if(techIssue(s,productTech(id))) throw Error('unavailable')
                openPanel('guide')
                updateUI(true)
                return [id,products[id].name,o.name,orderLabel(o),unitMark(orderCost(s,o).net)]
            }""", product)
            chapters()
            act('guideStep:1')
            assert 'Auf eigenen Beinen' in chapter.locator('h4').inner_text()
            assert all(value in chapter.inner_text() for value in expected[1:]), (product, expected, chapter.inner_text())
            capture('factory')
            act('prepare:'+str(expected[0]))
            check_marker('header [data-panel=market]')
            assert js('id=>prepareId===id && panels.lastElementChild.id==="win-prepare"', expected[0])

        # Keep the same leading repair as the heatmap, with the other decision still reachable.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            for(let i=0;i<60*22;i++) tick(s,step/secondsPerDay)
            s.presses[1].health=0
            openPanel('guide')
            updateUI(true)
        }""")
        assert js("state.cart.load>0 && state.cart.stopped && state.chatting")
        assert js("productionDiagnosis(state).primary.target===state.presses[1]")
        alarm = page.locator('#notifications [data-event=production] button')
        assert alarm.get_attribute('data-panel') == 'press1'
        assert js("$('#guide').dataset.goal==='layout'")
        assert page.locator('#win-guide [data-action=compareDoor]').is_visible()
        assert js("state.money===foundingCash && state.doors.size===1")
        (alarm.tap if mobile else alarm.click)()
        assert js("panels.lastElementChild.id==='win-press1'")

        # Incidents remain actionable without a current order, including a cash shortfall.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.job=null
            s.money=0
            s.incident={kind:'Stromausfall',cost:22,until:10}
            openPanel('guide')
            updateUI(true)
        }""")
        alarm = page.locator('#notifications [data-event=incident] button')
        assert alarm.get_attribute('data-panel') == 'bank'
        (alarm.tap if mobile else alarm.click)()
        assert page.locator('#win-bank').is_visible()
        js('state.money=100;updateUI(true)')
        assert '22 M' in alarm.inner_text() and not alarm.get_attribute('data-panel')
        (alarm.tap if mobile else alarm.click)()
        assert js('!state.incident && state.money===78') and not alarm.count()

        # A known product still needs a machine. Compare the live goal across all three views after a language switch.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.deliveries=1
            s.skills.push(1)
            chooseAmbition(s,'expansion')
            openPanel('guide')
            updateUI(true)
        }""")
        before = js('serialize(state)')
        check_plan = """goal=>{
            const q=expansionQuote(state),body=goal.closest('.content'),star=$('#guide')
            const title=tr('Expansion finanzieren'),score=tr(expansionScore(state,q))
            const details=body.querySelector('[data-fold=funding-expansion]')
            return q.product===1&&star.dataset.goal==='expansion'&&star.getAttribute('aria-label').includes(title+' · '+score)&&
                body.querySelector('[data-step=expansion] .funds-track')&&
                goal.dataset.goal==='expansion'&&goal.dataset.score===score&&goal.textContent.includes(title)&&
                details.textContent.includes(tr(bankMark(q.required)))&&details.textContent.includes(tr('Werkzeugkästen'))&&
                details.textContent.includes(tr('Material und Zukaufteile'))&&!details.open&&
                body.querySelector('[data-action="panel:product"]').textContent.includes(tr('Angebote vergleichen'))&&
                body.scrollWidth<=body.clientWidth+1
        }"""
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            act('panel:career')
            select_language(page, code)
            card = page.locator('#win-career .goal-card[aria-current]')
            assert card.get_attribute('data-goal') == 'expansion' and card.get_attribute('data-score') == js('tr(expansionScore(state))')
            assert js("tr('Expansion finanzieren')") in card.inner_text(), code
            if mobile:
                assert page.locator('#win-career .desk-nav').is_hidden()
                page.locator('#win-career .title [data-action=close]').tap()
            else:
                page.keyboard.press('Escape')
            assert page.locator('#win-guide .guide-head').evaluate(check_plan), code
        assert js('serialize(state)') == before

        # A process project does not teach a tin works how to make toolboxes. Inspect both real routes.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.deliveries=2
            s.money=900
            s.month=16
            s.time=s.month*MONTH
            grantTechnology(s,9)
            chooseAmbition(s,'expansion')
            openPanel('guide')
            updateUI(true)
        }""")
        assert page.locator('#win-guide .primary-action').get_attribute('data-action') == 'readTech:1'
        capture('expansion-research')
        before = js('serialize(state)')
        for command, destination in (('readTech:1', 'lab'), ('boardOpen:1', 'market')):
            act(command)
            window = page.locator('#win-' + destination)
            assert window.is_visible()
            if destination == 'lab':
                assert window.locator('[data-action="research:1"].press-pick').is_enabled()
            else:
                assert window.evaluate('w=>w.board.id===1 && w.board.detail')
            close = window.locator('.title [data-action=close]')
            (close.tap if mobile else close.click)()
            assert js('serialize(state)') == before
            assert page.locator('#win-guide [data-step=expansion]').is_visible()

        # Let the guide find recurring tasks and the purchase/production comparison.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.money=100000
            s.deliveries=2
            s.skills.push(1)
            openPanel('guide')
            updateUI(true)
        }""")
        chapters()
        act('guideStep:2')
        assert 'Der wachsende Betrieb' in chapter.locator('h4').inner_text()
        assert js("mark(guideInvestmentDemo(state).estimate.investment)") in chapter.inner_text()
        capture('industry')
        act('invest:1-join')
        check_marker('header [data-panel=market]')
        assert js("investmentView.id===1 && investmentView.type==='join' && panels.lastElementChild.id==='win-invest'")
        guide(browse=True)
        act('guideAuto:buying')
        assert js("panels.lastElementChild.id==='win-market' && !state.autoBuy")
        page.locator('#win-market [data-action=autoBuy]').click()
        assert js("state.autoBuy && !state.autoOrder")
        guide(browse=True)
        act('guideAuto:sales')
        assert js("panels.lastElementChild.id==='win-product' && !state.autoOrder")
        page.locator('#win-product [data-action=autoOrder]').click()
        assert js("state.autoOrder && state.autoBuy && !state.orderQueue.length")
        guide(browse=True)
        act('manageSite:0')
        assert js("panels.lastElementChild.id==='win-management' && deskUnit===0")

        js("appointExecutive(state,0,'buying',1);deskRole='sales';updateUI(true)")
        guide(browse=True)
        act('guideAuto:buying')
        assert js("panels.lastElementChild.id==='win-market' && supervision(state,0,'buying')===1")
        assert page.locator('#win-market [data-action="delegate:buying"]').get_attribute('aria-pressed') == 'true'
        page.locator('#win-market [data-action=autoBuy]').click()
        assert js("state.autoBuy && !supervision(state,0,'buying') && managementSalary(state)===5")
        page.locator('#win-market .title [data-action=close]').click()
        assert chapter.is_visible()

        # The paid supply covers the job. A later shortage makes a real route useful.
        assert js("!purchaseWindow(state,stockForecast(state,0)).missing")
        js("tradeShares(state,plantAt(state,1),51);updateUI(true)")
        guide(browse=True)
        act('guideStep:3')
        assert 'Vom Werk zum Konzern' in chapter.locator('h4').inner_text() and 'Weißblech' in chapter.inner_text()
        assert chapter.locator('[data-action="visitSales:1"]').is_visible()
        js("state.purchase=null;state.stock[0]=state.feeder.qty=0;updateUI(true)")
        assert js("purchaseWindow(state,stockForecast(state,0)).missing>0")
        capture('group')
        before = js('[state.money,camera.u,camera.v,camera.zoom]')
        act('supplyRoute:1')
        check_marker('[data-tool=fleet]')
        assert js("fromSite===1 && toSite===0 && shippingMaterial===0 && !state.network.trips.length")

        # Freight takes the map temporarily. Closing it must restore the guide on the same chapter.
        assert js("toolView.key==='fleet' && document.querySelector('footer').inert")
        close = page.locator('#win-fleet [data-action=close]')
        if mobile:
            close.tap()
        else:
            close.click()
        assert js("!toolView && panels.lastElementChild.id==='win-guide' && !document.querySelector('footer').inert")
        assert js('[state.money,camera.u,camera.v,camera.zoom]') == before
        assert 'Vom Werk zum Konzern' in chapter.locator('h4').inner_text()
        act('groupView:bids')
        check_marker('[data-tool=region]')
        assert js("$('#win-groupDesk').groupPage==='bids'")

        # Looking at strategy before and after the seventh majority must never close free play.
        js("tradeShares(state,plantAt(state,2),51);updateUI(true)")
        guide(browse=True)
        act('guideStep:4')
        assert 'Aufstieg zum Factory Tycoon' in chapter.locator('h4').inner_text()
        act('groupView:strategy')
        assert js("$('#win-groupDesk').groupPage==='strategy'")
        js("for(let i=3;i<=magnateGoal;i++) tradeShares(state,plantAt(state,i),51);updateUI(true)")
        guide(browse=True)
        capture('empire')
        assert '7 / 7' in page.locator('#win-guide').inner_text()
        act('patentOffice')
        check_marker('[data-deal=lab]')
        assert js("panels.lastElementChild.id==='win-patents' && !state.lost")
        assert not errors, errors

        # Two running tin lines still need a different product. Preview the toolbox cell without paying.
        cash = js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,0,1)
            s.money=8000
            s.autoBuy=true
            s.autoOrder=s.talks=false
            s.skills.push(1)
            for(let i=0;i<3;i++) hire(s,0)
            if(!orderRemodel(s,parallelPlan(s).plan)) throw Error('missing line')
            selectOrder(s,{...marketLot(s,0),routeLine:s.lines[0].id})
            for(let i=0;i<3500&&(!s.lastBill||!s.lines[0].done);i++) tick(s,.1,false)
            noteAchievement(s,'chapter1')
            noteAchievement(s,'chapter2')
            chooseAmbition(s,'paidDuo')
            state=deserialize(serialize(s))
            updateUI(true)
            return state.money
        }""")
        guide()
        assert js("""$('#guide').dataset.goal==='paidDuo' && $('#guide').dataset.score==='0 / 2' &&
            state.lastBill.product===0 && state.lines[0].done>0 && !state.achievements.duo &&
            activeChapter(state)===2 && !careerDone(state,'paidDuo')""")
        assert page.locator('#win-guide .primary-action').get_attribute('data-action') == 'finishPlan:1'
        assert 'Noch nicht parallel verpackt' in page.locator('#win-guide [data-step=paidDuo]').inner_text()
        capture('duo')
        act('finishPlan:1')
        assert js('floorPlan.forProduct===1 && floorPlan.result.cost===95 && state.lines[0].product===0')
        assert js('state.money') == cash and not errors, errors
        print(engine.name, width, 'five guide stages, four founding industries and simultaneous products OK')


with sync_playwright() as pw:
    play(pw.chromium, 1366, 800)
    play(pw.chromium, 390, 844)
    if '--all' in sys.argv:
        play(pw.webkit, 390, 844)
        play(pw.firefox, 1366, 800)
