"""Run a 200 M workshop, change its product and compare the second-line equipment with the savings goal."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import department, found_workshop


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


def check_injury(browser, touch):
    """Keep the saved target and the order's own counter separate during an emergency and a tab handover."""
    width, height = (390, 844) if touch else (1366, 830)
    context = browser.new_context(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    errors = []
    context.on('page', lambda p: p.on('pageerror', lambda error: errors.append(error.stack)))
    page = context.new_page()
    page.goto(game, timeout=60000)
    page.set_default_timeout(7000)
    found_workshop(page, company='Zink & Co.')
    slot = page.evaluate('gameId')

    def activate(selector, tab=page):
        button = tab.locator(selector).first
        (button.tap if touch else button.click)()
        assert not errors, errors[:2]

    signature = """[state.guideTarget,$('#guide').dataset.goal,$('#guide').dataset.score,$('#guide').getAttribute('aria-label')]"""
    for key, score in (('routines', '2 / 3'), ('paidStreak', '1 / 3'), ('layout', '0 / 2')):
        before = page.evaluate("""key=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,1)
            arrangeWorkshop(s,0)
            s.settlements.company=gameId
            s.job.qty=60
            for(const press of s.presses) press.made=60
            s.delivered=54
            s.lift.load=6
            if(key==='routines') {
                noteAchievement(s,'chapter1')
                s.autoOrder=s.autoBuy=true
                grantTechnology(s,9)
                installBuilding(s,remedySite(s,'conveyor','pack',[9,7]).cells[0])
                if(!packingMachine(s)) throw Error('missing conveyor')
                s.job.autoPacks=4
            }
            if(key==='paidStreak') {
                const sale={name:'Z',product:1,amount:42,month:0,mainMargin:2,qty:1,spot:true}
                ensureLot(s,sale,'manual')
                settleCustomer(s,sale)
            }
            s.purchasesLearned=2
            s.network.holiday='offen'
            if(key!=='layout') chooseAmbition(s,key)
            updateUI(true)
            return """ + signature + "}", key)
        assert before[1:3] == [key, score], before
        assert page.evaluate("""()=>{
            const s=state
            s.workers[0].name='Horst Zink'
            workplaceAccident(s,'Schnittverletzung',s.workers[0])
            render(s)
            updateUI(true)
            return saveLocal('resume')&&!speed&&s.incident.name==='Horst Zink'
        }""")
        assert page.evaluate(signature) == before
        page.reload(timeout=60000)
        page.wait_for_function('hasControl && !games.open && !speed')
        assert page.evaluate(signature) == before
        accident = page.locator('#notifications [data-event=accident]')
        assert 'Horst Zink' in accident.inner_text()
        assert accident.evaluate("a=>[...a.querySelectorAll('strong,span')].every(e=>e.scrollWidth<=e.clientWidth+1)")
        assert page.evaluate('state.delivered===54 && state.lift.load===6 && state.job.qty===60 && state.purchasesLearned===2')
        if key == 'routines':
            assert page.evaluate("state.job.autoPacks===4 && !careerDone(state,'automatic')")
        activate('#guide')
        assert page.locator('.guide-head').get_attribute('data-score') == score
        if '--capture' in sys.argv and key == 'routines':
            page.screenshot(path=Path(gettempdir()) / f'factory-journey-{width}-horst.png')
        activate('#counter')
        activate('#win-order .order-slip')
        assert page.locator('#win-order .order-steps b').all_text_contents() == ['60', '60', '54']
        assert '54 / 24' not in page.locator('body').inner_text()

        # The second window gets the actual paused save and its emergency, including on mobile.
        other = context.new_page()
        other.goto(game, timeout=60000)
        activate(f'#gameList [data-game="{slot}"]', other)
        other.wait_for_function('hasControl && !games.open && !speed')
        page.wait_for_function('!hasControl')
        assert other.evaluate(signature) == before and other.evaluate("state.incident.name==='Horst Zink'")
        page.evaluate("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function('hasControl && !speed')
        other.close()
        assert page.evaluate(signature) == before
        if touch:
            page.evaluate("while(state.incident) tick(state,step/secondsPerDay);updateUI(true)")
        else:
            cost, money = page.evaluate('[state.incident.cost,state.money]')
            activate('#notifications [data-event=accident] .alarm-action')
            activate('#win-safety [data-action=releaseFloor]')
            assert page.evaluate('state.money') == money - cost
        assert page.evaluate(signature) == before
        assert not page.locator('#notifications [data-event=accident]').count()

        # Add demand before testing a broken press. A completed lot needs no more press strokes.
        page.evaluate("""panels.replaceChildren();state.job.qty=72;state.presses[0].health=0;state.revision++;updateUI(true)""")
        activate('#notifications [data-event=production] .alarm-action')
        assert page.locator('#win-press0').is_visible() and page.evaluate(signature) == before
        assert not errors, errors[:2]
    print(width, 'injury, reload, handover, recovery and press failure preserve all three targets', flush=True)
    context.close()


def play(browser, touch):
    width, height = (390, 844) if touch else (1366, 830)
    context = browser.new_context(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    context.set_default_timeout(10000)
    errors = []
    context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(e.stack)))

    # Only the first four bytes of a save ID seed the district. Keep unique slots and real ownership tokens.
    # The desktop route includes a returning car that used to block the steel delivery.
    seed = 1 if touch else 6
    context.add_init_script("""{
        const draw = crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues = bytes => {
            draw(bytes)
            if (bytes instanceof Uint8Array && bytes.length === 12) bytes.set([0, 0, 0, %d])
            return bytes
        }
    }""" % seed)
    page = context.new_page()
    page.goto(game, timeout=60000)
    js = page.evaluate
    guide = page.locator('#win-guide')
    primary = '#win-guide .primary-action'

    def click(selector, tab=page):
        button = tab.locator(selector).first
        button.tap() if touch else button.click()
        assert not errors, errors[:2]

    def close_windows():
        for _ in range(js('panels.children.length')):
            click('#windows .window:last-child [data-action=close]')
        assert js('!panels.children.length')

    def capture(name):
        if '--capture' in sys.argv:
            page.mouse.move(2, 2)
            page.wait_for_timeout(200)
            page.locator('.receipt-goods img:visible').evaluate_all('els=>Promise.all(els.map(img=>img.decode()))')
            page.screenshot(path=Path(gettempdir()) / f'factory-journey-{width}-{name}.png')

    # Only the clock is accelerated. Stop on the actual incident or invoice, before an automatic repeat.
    def advance(seconds, until=None):
        js("""([seconds,until])=>{
            const s=state
            while(!s.lost && motionTime(s)+1e-6<seconds) {
                tick(s,step/secondsPerDay)
                if(until==='repeat' && !s.job && s.accounts.length && s.time-s.lastShipment>5) break
                if(until==='third' && s.settlements.rows.length===3 && s.job) break
                if(until==='product' && s.job?.product===1) break
                if(until==='loaded' && s.job?.product===1 && s.delivered && (!s.houseMark||s.job.imprint?.qty)) break
                if(until==='incident' && s.incident || until==='invoice' && s.runNotes?.sold ||
                    until==='customer' && workshopInvoice(s)) break
            }
            updateUI(true)
            render(s)
        }""", [seconds, until])
        if js('!!pendingInspection(state)'):
            click('#decisionDesk [data-action="inspection:accept"]')
        assert js('!state.lost && hasControl && !speed')
        assert not errors, errors[:2]

    # The long-term title has its own counter. The primary action must belong to the small, visible goal.
    def goal(key, action=None):
        if not guide.is_visible():
            click('#guide')
        label = page.locator('#guide').get_attribute('aria-label')
        assert 'Erste Mehrheit' not in label and '0 / 7' not in label, label
        assert '0 / 7' in guide.locator('[data-fold=guide-stages] .magnate').text_content()
        assert js("""key=>{
            const star=$('#guide'),head=$('#win-guide .guide-head')
            return star.dataset.goal===key && head.dataset.goal===key && head.dataset.score===star.dataset.score &&
                head.querySelector('b').innerText===star.lastElementChild.textContent &&
                (key==='expansion'?!head.querySelector('.goal-score'):
                    (head.querySelector('.goal-score')?.innerText||'')===star.dataset.score) &&
                star.getAttribute('aria-label').includes(star.dataset.score)
        }""", key), (key, label)
        titles = {'order': 'Folgeauftrag wählen', 'supply': 'Material nachbestellen',
                  'care': 'Maschine warten', 'paidStreak': 'Rentabel wirtschaften'}
        if key in titles:
            assert guide.locator('.guide-head b').inner_text() == titles[key], label
            assert guide.locator('.workshop-picture').get_attribute('data-step') == key, label
            assert bool(guide.locator('.workshop-progress').count()) == (key == 'paidStreak'), label
        button = page.locator(primary)
        assert button.is_visible() and button.is_enabled(), label
        actual = button.get_attribute('data-action')
        assert not action or action == actual, (label, action, actual)
        return actual

    def career(choice=None, photo=None):
        click('#win-guide [data-action="panel:career"]')
        cards = page.locator('#win-career .goal-list > .goal-card')
        order = cards.evaluate_all('cards=>cards.map(c=>c.dataset.goal)')
        assert 1 <= len(order) <= 3
        assert not page.locator('#win-career [data-fold=all-goals]').count()
        assert js("keys=>keys.every(k=>chapters[activeChapter(state)].goals.includes(k))", order)
        if choice:
            # Preview a later step from the current chapter even when it is outside the shortlist.
            previous = js('state.guideTarget')
            click(f'#win-career .chapter-checks [data-action="goalPreview:{choice}"]')
            preview = page.locator('#win-goalPreview')
            assert preview.locator('.guide-head').get_attribute('data-goal') == choice
            assert js('state.guideTarget') == previous
            if choice == 'parallel':
                quote = preview.locator('.growth-lanes, .line-crew, .growth-budget').all_text_contents()
            click(f'#win-goalPreview [data-action="ambition:{choice}"]')
            assert js('state.ambition') == choice
            assert page.locator('.goal-card[aria-current]').get_attribute('data-goal') == choice
            revised = cards.evaluate_all('cards=>cards.map(c=>c.dataset.goal)')
            assert revised[:len(order)] == order, (order, revised)
            assert len(revised) <= 3 and len(set(revised)) == len(revised)
        assert js("""()=>{
            const star=$('#guide'),card=$('#win-career .goal-card[aria-current]')
            return card.dataset.goal===star.dataset.goal && card.dataset.score===star.dataset.score &&
                card.querySelector('strong').innerText===star.lastElementChild.textContent
        }"""), page.locator('.goal-card[aria-current]').inner_text()
        if photo:
            capture(photo)

        # The preview and the working view must quote the same crew, tools and cash.
        click('#win-career .goal-card[aria-current] button:last-child')
        action = page.locator(primary).get_attribute('data-action')
        if choice == 'parallel':
            assert quote == guide.locator('.growth-lanes, .line-crew, .growth-budget').all_text_contents()
            before = js('serialize(state)')
            if js('!!state.remodel'):
                # The tool cell is still being fitted on the late route. No competing plan may open.
                assert action == 'panel:staffing'
                click(primary)
                assert js("!floorPlan && panels.lastElementChild.id==='win-staffing'")
                click('#win-staffing .title [data-action=close]')
            elif js('!!benchConnection(state)'):
                # With only one paid win, the current order comes first. The bench can still be planned.
                assert js("""()=>{
                    const g=nextGuideGoal(state)
                    return g.need==='proof' && mainWins(state)===1 && g.line.lot.lotId===state.orderQueue[0].lotId
                }""")
                assert action == 'followGoal:order-' + str(js('state.job.lotId'))
                click(primary)
                assert js("$('#win-order').expandedOrder===state.job")
                click('#win-order .title [data-action=close]')
                click('#win-guide [data-action="construct:bench"]')
                assert js("project.connection.order===state.orderQueue[0] && building==='bench'")
                assert 'Werkzeugkästen' in page.locator('#project .plan-product').inner_text()
                click('#planToggle')
            else:
                # A cell occupied by the main job cannot be borrowed. Return to the same expanded estimate.
                funding = guide.locator('[data-fold=funding-parallel]')
                assert not funding.evaluate('e=>e.open')
                click('#win-guide [data-fold=funding-parallel] > summary')
                click('#win-guide [data-action="followGoal:parallel"]')
                assert js("floorPlan.category==='machines' && floorPlan.returnDesk.win.id==='win-guide'")
                click('#planToggle')
                assert funding.evaluate('e=>e.open')
                click('#win-guide [data-fold=funding-parallel] > summary')
            assert guide.is_visible() and js('serialize(state)') == before
        assert page.locator(primary).get_attribute('data-action') == action

    def start(company, legacy=False):
        found_workshop(page, company=company)
        assert js('state.network.district.seed') == seed
        assert js('state.money===foundingCash && !state.autoOrder && !state.autoBuy && !state.ambition')
        assert js('state.presses.every(p=>p.auto===false)')

        # Retain the pre-grant 200 M route with all three original routines delegated.
        if legacy:
            js("""()=>{
                state.money=200
                state.autoBuy=state.autoOrder=true
                for(const p of state.presses) p.auto=true
                delete state.startingCash
                delete state.collection
                state=deserialize(serialize(state))
                updateUI(true)
            }""")
            assert js("""state.money===200 && state.startingCash==null && state.autoBuy &&
                state.autoOrder && state.presses.every(p=>p.auto)""")
        advance(22)
        goal('layout', 'compareDoor')
        if touch:
            click('#win-guide [data-action="panel:shift"]')
            assert js("state.talks && !floorPlan")
            click('#win-shift [data-action=talks]')
        else:
            click(primary)
            assert js("!floorPlan.compare && floorPlan.draft.doors.has(6) && !state.doors.has(6)")
            click('#planner [data-edit=order]')
        close_windows()
        advance(121)
        # New workshops request full loads. The earlier save keeps its original pickup rhythm.
        expected = (24 if touch else 28) if legacy else (30 if touch else 29)
        assert js('state.delivered') == expected, (company, touch, js('state.delivered'))
        assert js("""state.achievements.premium.amount===32 && state.achievements.invoice.amount===72 &&
            state.achievements.receipt.amount===72 && state.achievements.receipt.qty===24 &&
            state.achievements.receipt.month===2 && !state.settlements.rows.length""")
        goal('layout', 'compareDoor' if touch else 'panel:shift')
        assert js("$('#guide').dataset.score==='1 / 2'")

    # Financial fixtures keep the pre-grant terms. Supply only the previous chapter certificates
    # to test a later chapter at the same prices and simulation times as the original save.
    def legacy_chapter(index):
        js("""index=>{
            const s=state
            if(s.startingCash!=null) throw Error('Expected legacy workshop')
            for(let i=1;i<=index;i++) noteAchievement(s,'chapter'+i)
            chooseAmbition(s,'auto')
            updateUI(true)
        }""", index)
        assert js('activeChapter(state)') == index

    def research(action):
        before = js('state.money')
        click(f'#win-guide [data-action="{action}"]')
        assert js('state.money') == before and not js('state.research')
        click('#win-lab .press-pick[data-action="research:1"]')
        assert js('state.money') == round(before - 90, 2) and js('state.research.id===1')
        close_windows()

    # A new owner selects all three orders in the offers desk. Only restocking and maintenance are delegated.
    start('Drei & Co.')
    advance(421)
    assert js("""state.achievements.receipt.amount===72 && personalWindow(state).length===0 &&
        state.settlements.rows.length===1 && state.settlements.rows[0].proceeds===36000""")
    assert js('state.ledger.filter(b=>b.reason===state.achievements.receipt.customer).map(b=>b.amount)') == [288, 72]
    settled = guide.locator('.workshop-picture .receipt-goods span > i:not(.open-receipt)')
    pending = guide.locator('.workshop-picture .receipt-pictures .open-receipt')
    lots = []
    for paid in range(3):
        goal('paidStreak' if paid else 'order', 'reviewOffer:0')
        assert settled.count() == paid and not pending.count()
        click(primary)
        assert js("!state.job && !state.orderQueue.length && orderCost(state,state.contracts[0]).net>0")
        if page.locator('#win-product [data-action="reviewTerms:0"]').is_visible():
            click('#win-product [data-action="reviewTerms:0"]')
            assert js("!state.job && !state.orderQueue.length")
        click('#win-product .primary-action[data-action="accept:0"]')
        assert js("state.job.source==='manual' && !state.autoOrder")
        lots.append(js('state.job.lotId'))
        click('#win-product .title [data-action=close]')

        # The first manual job reveals the missing material and the worn drive, without buying either.
        if not paid:
            cash = js('state.money')
            goal('supply', 'followGoal:vendors')
            click(primary)
            assert page.locator('#win-market [data-fold=vendors]').evaluate('e=>e.open')
            click('#win-market [data-fold=reorder] > summary')
            click('#win-market [data-action=autoBuy]')
            click('#win-market .title [data-action=close]')
            goal('care', 'followGoal:care-' + js('machineKey(state.presses[0])'))
            click(primary)
            click('#win-press0 [data-action=care]')
            click('#win-press0 .title [data-action=close]')
            assert js("state.autoBuy && state.presses[0].auto && !state.purchase && !state.presses[0].service")
            assert js('state.money') == cash

        # A delivered order is still pending. Reload with two profitable payments and the last invoice open.
        advance(1500, 'customer')
        goal('paidStreak', 'panel:cash')
        lot, customer, date, due = js("""()=>{
            const bill=workshopInvoice(state)
            return [bill.lotId,bill.name,dateAt(bill.month),motionSeconds(bill.month*MONTH)]
        }""")
        assert lot == lots[-1] and date in guide.inner_text() and customer in guide.inner_text()
        if paid == 2:
            # Compare the real invoice and paid lots with each column, also after loading the saved game.
            figures = guide.locator('.workshop-picture .order-figures dd')
            expected = js('''()=>{
                const paid=personalWindow(state).reverse(),open=workshopInvoice(state)
                const rows=[...paid,{qty:open.qty,cost:Math.round((open.amount-open.mainMargin)*100),
                    margin:Math.round(open.mainMargin*100)}]
                return [...rows.map(r=>String(r.qty)),...rows.map(r=>bankMark(r.cost/100)),
                    ...rows.map(r=>(r.margin>0?'+':'')+bankMark(r.margin/100))]
            }''')
            assert figures.all_text_contents() == expected
            capture('third-invoice')
            page.reload(timeout=60000)
            page.wait_for_function('hasControl && !games.open && !speed')
            goal('paidStreak', 'panel:cash')
            assert figures.all_text_contents() == expected
        marks = js("personalWindow(state).reverse().map(r=>r.operating>r.before?'✓':'✕')")
        assert settled.all_text_contents() == marks and pending.all_text_contents() == ['']
        assert js('personalWindow(state).length') == paid and not js("careerDone(state,'chapter1')")
        assert js("$('#guide').dataset.score") == f'{paid} / 3'
        click(primary)
        assert page.locator('#win-cash').is_visible()
        click('#win-cash .title [data-action=close]')
        advance(due + 1)
        assert js('personalWindow(state).map(r=>r.lotId)') == lots[::-1]
        assert js("careerDone(state,'chapter1')") == (paid == 2)

    assert js('state.achievements.paidStreak.payments.map(p=>p.lotId)') == lots[::-1]
    assert js("state.achievements.paidStreak.source==='manual' && activeChapter(state)===1")

    # The first chapter only needed one maintained press. Hand off the remaining tasks at their own desks.
    goal('routines', 'guideAuto:sales')
    assert js("$('#guide').dataset.score==='1 / 3' && state.autoBuy && !state.autoOrder")
    cash = js('state.money')
    click(primary)
    assert page.locator('#win-product [data-action=autoOrder]').is_visible() and not js('state.autoOrder')
    click('#win-product [data-action=autoOrder]')
    click('#win-product .title [data-action=close]')
    goal('routines', 'followGoal:care-' + js('machineKey(state.presses[1])'))
    assert js("$('#guide').dataset.score==='2 / 3' && state.autoOrder && !state.presses[1].auto")
    click(primary)
    assert not js('state.presses[1].auto')
    click('#win-press1 [data-action=care]')
    click('#win-press1 .title [data-action=close]')
    assert js("routineStatus(state).count===3 && careerDone(state,'routines')")
    assert js('state.money') == cash
    assert js("state.achievements.reserve.required===300 && reserveStatus(state).days===90")
    goal('invention', 'readTech:1')
    click('#win-guide [data-action="panel:career"]')
    click('#win-career [data-fold=memories] > summary')
    assert not page.locator('#win-career [data-fold=keepsake-paidStreak]').count()
    click('#win-career [data-fold=keepsake-chapter1] > summary')
    proof = page.locator('#win-career [data-fold=keepsake-chapter1]')
    marks = js("state.achievements.paidStreak.payments.slice().reverse().map(r=>r.change>0?'✓':'✕')")
    assert proof.locator('.receipt-goods span > i').all_text_contents() == marks
    assert '✓' in proof.locator('.receipt-pictures figcaption').inner_text()
    assert js('state.achievements.paidStreak.payments.at(-1).customer') in proof.inner_text()
    assert proof.locator('.order-figures dd').all_text_contents() == expected
    assert js('signedCents(state.achievements.paidStreak.net)') in proof.inner_text()
    proof.evaluate("e=>e.scrollIntoView({block:'center'})")
    assert page.locator('#coach').is_hidden()
    capture('three-orders')
    page.keyboard.press('?')
    help_box = page.locator('#coach')
    assert help_box.is_visible()
    assert help_box.evaluate("""e=>{
        const ask=e.querySelector('[data-hint=ask]'),close=e.querySelector('.dismiss').getBoundingClientRect()
        const box=ask.getBoundingClientRect()
        return box.width>0 && (box.right<=close.left || box.top>=close.bottom) && ask.scrollWidth<=ask.clientWidth+1
    }""")
    click('#coach .dismiss')
    assert proof.is_visible()
    click('#win-career [data-action="careerTab:0"]')
    click('#win-career [data-action="goalMemory:paidStreak"]')
    assert proof.is_visible() and proof.evaluate('el=>el.open')
    close_windows()
    print(width, 'three personally accepted orders paid', lots, flush=True)

    # Invest before the balance clears on desktop. On touch, wait for the final pickup before reserving another order.
    start('Gold & Dose', legacy=True)
    if touch:
        js('state.autoOrder=false;updateUI(true)')
    budget = guide.locator('.opening-investment')
    assert budget.is_hidden()
    click('#win-guide [data-fold=next-investment] > summary')
    assert all(t in budget.inner_text() for t in ('Werkzeugkästen', '90 M', '95 M', 'Tiefster Kontostand'))
    assert js('openingInvestment(state).budget.minimum<0')
    assert budget.locator('.loss').inner_text() == js('unitMark(openingInvestment(state).budget.minimum)')
    capture('budget')
    click('#win-guide [data-fold=material] > summary')
    click('#win-guide [data-action="followGoal:shipping"]')
    assert guide.is_visible() and js('!speed && !state.research')
    if not touch:
        research('followGoal:lab')
        advance(245)
        assert js('state.skills.includes(1) && !installedFinish(state,1)')

        # Compare Hilde's affordable spot sale with the owner's deliberate choice of a larger contract.
        js('state.autoOrder=false;updateUI(true)')
        advance(405, 'repeat')
        assert js("""()=>{
            const next=automaticFollowUp({...state,autoOrder:true})
            return !state.job && !state.orderQueue.length && state.contracts[0].qty===48 &&
                !next.issue && next.order.spot && next.order.qty===24
        }""")
        js("selectOrder(state,state.contracts[0]);updateUI(true)")
        assert js("state.job.source==='manual' && state.job.qty===48")
    advance(405)
    close_windows()
    assert js("""state.accounts.some(a=>a.amount===288 && a.qty===96 && a.firstDrop.amount===72 &&
        a.lotId===state.achievements.invoice.lotId) && !state.settlements.rows.length""")
    if touch:
        assert js('!state.job && !state.orderQueue.length')
        js('state.autoOrder=true;updateUI(true)')
        # The free staggered breaks already earned a profit month from the rush order.
        assert js("!!state.achievements.profit")
        goal('paidStreak', 'panel:order')
        click('#win-guide [data-fold=guide-stages] > summary')
        click('#win-guide .guide-page [data-action="panel:cash"]')
    else:
        # The first shipment now covers the early research. Check the debit shortcut in a copy with one extra bill.
        assert js('state.money>0 && state.money<72 && state.money===bankAmount(200+state.ledger.reduce((n,b)=>n+b.amount,0))')
        assert not page.locator('#notifications [data-event=debit]').count()
        goal('paidStreak', 'followGoal:order-2')
        js("""()=>{
            window.beforeRepair=state
            state=deserialize(serialize(state))
            book(state,-50,'Reparatur')
            updateUI(true)
        }""")
        assert js('state.money<0')
        click('#notifications [data-event=debit] .alarm-action')
    panel = '#win-cash' if touch else '#win-bank'
    assert page.locator(panel).is_visible()
    click(panel + ' [data-action=close]')
    if not touch:
        js('state=window.beforeRepair;delete window.beforeRepair;updateUI(true)')
    due = js('dateAt(state.lastBill.due)')
    if touch:
        details = guide.inner_text()
        assert 'Teilrechnung · 24 × Blechdosen' in details and '72 M · Zahlung erhalten' in details
        assert 'Restzahlung · 96 × Blechdosen' in details and '288 M · ' + due in details
        click('#win-guide [data-fold=guide-stages] > summary')
    else:
        assert 'Rechnung gestellt' not in guide.inner_text()
        assert js('state.accounts.some(a=>a.amount===288 && a.month===state.lastBill.due)')
    advance(421)
    assert all(value not in guide.inner_text() for value in ('Zahlung erhalten', '+360', '+288', '+72'))
    assert js("""state.achievements.receipt.amount===72 && state.settlements.rows.length===1 &&
        state.settlements.rows[0].qty===120 && state.settlements.rows[0].proceeds===36000""")
    assert js("nextGuideGoal(state).key==='paidStreak' && !personalWindow(state).length && !workshopPayments(state).length")
    capture('receipt')
    assert js('state.job.product===0 && !state.orderQueue.length')
    if touch:
        # Reserve only one repeat. Wait a full month after the receipt before investing.
        js('state.autoOrder=false;updateUI(true)')
        advance(481)
        assert js("""()=>{
            const r=reserveStatus(state)
            return state.achievements.quarter.amount>0 && !state.achievements.reserve &&
                r.cash>=r.limit && r.limit===300 && r.days>=30 && r.days<31
        }""")
        legacy_chapter(1)
        career('invention')
        goal('invention', 'readTech:1')
        research('readTech:1')
        advance(605)
    else:
        advance(451)
    capture('learned')
    close_windows()
    assert js('state.skills.includes(1) && !installedFinish(state,1) && !state.runNotes?.sample')

    # The guide can recommend waiting. Inspect that alternative, then buy just the missing 95 M cell.
    cash = js('state.money')
    if touch:
        # A tight contract deadline and a weak spot market leave no safe first order for the faster line.
        spot_price = js('state.prices[1]')
        js('state.contracts[1].due--;state.prices[1]=3.10;updateUI(true)')
    legacy_chapter(2)
    goal('expansion', 'panel:product')
    career()
    goal('expansion', 'panel:product')
    assert js("""(()=>{
        const g=nextGuideGoal(state)
        return state.job && g.id===1 && g.score===expansionScore(state) && !('product' in state.guideTarget) &&
            !careerOptions(state).has('series') && !careerDone(state,'parallel')
    })()""")
    assert 'Expansion finanzieren' in guide.inner_text() and '95 M' not in guide.inner_text()
    if touch:
        # The regular quote would miss its deadline. The alternative at the weak spot price is not profitable.
        assert js("""(()=>{
            const g=nextGuideGoal(state)
            return g.phase==='offer' && g.line.issue==='Liefertermin gefährdet' && !expansionQuote(state) &&
                orderCost(state,marketLot(state,1)).net<0 && orderCost(state,state.contracts[1]).net>0
        })()""")
        assert 'Werkzeugkästen' in guide.inner_text() and 'Liefertermin gefährdet' in guide.inner_text()
        assert not guide.locator('.growth-budget').count()
    else:
        assert js("nextGuideGoal(state).need==='cash'")
        amounts = js("""()=>{
            const q=expansionQuote(state)
            return [q.required,q.launch,q.reserve,-q.minimum].map(n=>bankMark(n))
        }""")
        budget = guide.locator('.growth-budget').text_content()
        assert all(amount in budget for amount in amounts), budget
        click('#win-guide [data-fold=funding-expansion] > summary')
        assert 'Werkzeugkästen' in guide.inner_text() and 'Mindestrücklage' in guide.inner_text()
        click('#win-guide [data-fold=expansion-left] > summary')
        assert 'Fehlbetrag' in guide.inner_text() and amounts[-1] in guide.inner_text()
    capture('guide')

    # Use the normal offer and preparation windows to retool the existing line instead of buying a second one.
    click(primary)
    click('#win-product [data-fold=plant-offers] > summary')
    bid = '#win-product [data-offer="1"]'
    click(bid + ' .bid-head')
    assert '95 M' in page.locator(bid + ' .bid-total').inner_text()
    click(bid + ' [data-action="prepare:1"]')
    assert page.locator('#win-prepare .proposal-result').first.locator('b').text_content() == js(
        'flowAmount(offerQuote(state,1).net,true)')
    assert js('!state.orderQueue.length') and js('state.money') == cash
    click('#win-prepare [data-action="finishPlan:1"]')
    assert js('floorPlan.forProduct===1 && floorPlan.result.cost===95') and js('state.money') == cash
    click('#planner [data-edit=order]')
    assert js('state.money') == round(cash - 95, 2) and js('!state.orderQueue.length'), js('[state.money,state.orderQueue]')
    assert page.locator('#win-prepare').is_visible()
    if touch:
        # The market recovers. The contractual price is unchanged throughout the comparison.
        js('price=>{state.prices[1]=price;updateUI(true)}', spot_price)
    else:
        advance(476)
        # Keep the on-time loss case below the cost of 145.73 M for 48 units, even with prefetched steel.
        js("state.sales[0].bids[1]=state.contracts[1].price=3.00;updateUI(true)")
    buyer, qty = js('[state.contracts[1].name,state.contracts[1].qty]')
    assert qty == (60 if touch else 48)
    click('#win-prepare [data-action="reviewOffer:1"]')
    offer = page.locator(bid)
    assert offer.evaluate("e=>e.classList.contains('picked')")
    assert f'{qty} × Werkzeugkästen' in offer.inner_text() and buyer in offer.inner_text()
    assert offer.locator('.bid-result b').text_content() == js('flowAmount(offerQuote(state,1).net,true)')

    # Reviewing the smaller spot lot never signs it. Its payment is immediate even when the regular invoice is not.
    assert offer.locator('[data-fold=picked-terms-1]').evaluate('e=>e.open')
    quote = offer.locator('[data-action="spot:1"][data-intent=accept]')
    assert quote.is_visible() and quote.is_enabled() and '24 ×' in quote.inner_text()
    assert js('unitMark(state.prices[1])') in quote.text_content()
    assert js("""(()=>{
        const small=openingBudget(state,1,marketLot(state,1)),full=openingBudget(state,1,state.contracts[1])
        return small.affordable && small.net>0 && small.minimum>=0 && small.order.qty===24 &&
            openingBudgetRows(state,small).includes('Der Käufer zahlt bei Abholung.') &&
            openingBudgetRows(state,full).includes('Offene Rechnungen zählen erst am erwarteten Zahlungstag.') &&
            full.order.qty>small.order.qty && !state.orderQueue.length
    })()""")
    capture('alternative')
    click('#win-product .title [data-action=close]')
    assert page.locator('#win-prepare').is_visible() and js('!state.orderQueue.length')
    click('#win-prepare [data-action="reviewOffer:1"]')
    assert quote.is_visible() and js('!state.orderQueue.length')

    # The player can still deliberately take the larger contract after reading both offers.
    click(bid + ' .primary-action[data-action="accept:1"]')
    assert js('state.job.product===0 && !state.runNotes?.sample')
    assert js('state.orderQueue.map(o=>[o.product,o.name,o.qty])') == [[1, buyer, qty]]
    js('state.autoOrder=true;updateUI(true)')
    close_windows()

    # Inspect the reservation before the first free press can start the overlapping lot.
    goal('expansion')
    click('#counter')
    click('#win-order [data-stage=queued] .order-slip')
    assert js("$('#win-order').expandedOrder===state.orderQueue[0]")
    assert 'Werkzeugkästen' in page.locator('#win-order [data-stage=queued]').inner_text()
    click('#win-order [data-action=close]')

    # Track the second line across reload. Packaging research remains available at the real table.
    saved = js('[state.money,state.time,state.orderQueue[0].qty]')
    career('parallel', 'line-choice')
    route = goal('parallel')
    pinned = page.locator('#guide').get_attribute('aria-label')
    assert 'Zweite Linie aufbauen' in pinned
    close_windows()
    goal('parallel', route)
    career(photo='reopened')
    click('#win-guide [data-action="panel:career"]')
    click('#win-career [data-fold=career-more] > summary')
    click('#win-career [data-action="panel:table0"]')
    click('#win-table0 [data-action="stationTab:improve"]')
    click('#win-table0 [data-action="upgradePath:9"]')
    assert 'Rollenbahnen' in page.locator('#win-lab .upgrade-route').inner_text()
    assert js("!state.research && !careerDone(state,'automatic')")
    close_windows()

    # Rely on normal page-hide saving. Hand the slot to a second tab and take it back.
    slot = js('gameId')
    page.reload(timeout=60000)
    page.wait_for_function('hasControl && !games.open && !speed')
    assert page.locator('#guide').get_attribute('aria-label') == pinned
    other = context.new_page()
    other.goto(game, timeout=60000)
    select = f'#gameList [data-game="{slot}"]'
    click(select, other)
    other.wait_for_function('hasControl && !games.open')
    page.wait_for_function('!hasControl')
    assert other.locator('#guide').get_attribute('aria-label') == pinned
    click('#guide', other)
    assert other.locator(primary).get_attribute('data-action') == route
    js("window.dispatchEvent(new Event('focus'))")
    page.wait_for_function('hasControl')
    other.close()

    # An independent workshop can wait for fifteen minutes without inheriting the pin or the new tooling.
    if touch:
        start('Bügel & Brett', legacy=True)
        close_windows()

        # The opening invoice does not count towards the three follow-ups.
        advance(900, 'third')
        assert js('state.skills.length===1 && !state.research && !state.ambition && state.deliveries>=2')
        assert js("""!!state.careerChoices.layout && !careerDone(state,'paidStreak') && !careerDone(state,'chapter1') &&
            personalWindow(state).length===0 && state.settlements.rows.length===3 && workshopPayments(state).length===2""")
        goal('paidStreak', 'followGoal:order-4')
        career()
        assert js("activeChapter(state)===0 && !careerOptions(state).has('invention')")

        # The fourth payment now arrives within fifteen minutes. Hilde's three repeats count.
        advance(900)
        assert js('state.skills.length===1 && !state.research && !state.ambition && state.deliveries===4')
        assert js("""!personalWindow(state).length && state.settlements.rows.length===4 &&
            workshopPayments(state).length===3 && paidWindow(state,workshopPayments(state))>0 &&
            careerDone(state,'paidStreak') && careerDone(state,'chapter1') && activeChapter(state)===1""")

        # Advance reservations change when the presses back up. Test the packaging recommendation at a real backlog.
        js("""()=>{
            const s=state,end=s.time+MONTH
            while(s.time<end&&!s.lost&&workshopProject(s).tech!==9) tick(s,step/secondsPerDay)
            updateUI(true)
        }""")
        assert js('!state.lost && workshopProject(state).tech===9')
        if js("state.guideTarget.key!=='invention'"):
            career('invention')
        goal('invention', 'readTech:9')
        assert guide.locator('.project-pair b').all_text_contents() == ['Rollenbahnen', 'Rolleneinzug']
        capture('waiting')
        before = js('state.money')
        click(primary)
        assert page.locator('#win-lab .press-pick[data-action="research:9"]').is_enabled()
        assert js('state.money') == before and not js('state.research')
        close_windows()
        click('#gameMenu')
        click(select)
        page.wait_for_function('hasControl && !games.open')
    assert js('[state.money,state.time,state.orderQueue[0].qty]') == saved
    goal('parallel')
    close_windows()

    # Label the first toolboxes before the last pieces are packed, even when steel arrives ahead of production.
    if not touch:
        advance(750, 'product')
        assert js('state.job.product===1 && !state.incident && !state.delivered')
        department(page, 'market', 'catalog')
        assert js("catalogId===1 && state.product===1 && !state.houseMark")
        assert not page.locator('#win-catalog [data-action=returnProduct]').count()
        click('#win-catalog .models [data-action="catalog:0"]')
        assert js("catalogId===0 && !state.houseMark")
        click('#win-catalog [data-action=returnProduct]')
        assert js("catalogId===1 && state.guideTarget.key==='parallel'")
        click('#win-catalog [data-fold=catalog-study] > summary')
        click('#win-catalog [data-action="imprint:1"]')
        click('#win-catalog .title [data-action=close]')
        assert js('state.houseMark.product===1 && !state.achievements.brand')

    # Let the simulation produce an accident, then pay to reopen the hall through its alert.
    advance(750, 'incident')
    cost = js('state.incident.cost')
    cash = js('state.money')
    goal('parallel')
    career()
    capture('incident')
    click('#notifications [data-event=accident] .alarm-action')
    click('#win-safety .primary-action[data-action=releaseFloor]')
    assert js('!state.incident') and js('state.money') == round(cash - cost, 2)
    click('#win-safety [data-action=close]')
    goal('parallel')
    assert page.locator('#guide').get_attribute('aria-label') == pinned
    capture('resumed')

    # A house label is earned on shipment. A sample or a signed order alone cannot clear the goal.
    career('expansion')
    goal('expansion', 'panel:product')
    assert js("nextGuideGoal(state).id===0 && !('product' in state.guideTarget) && !careerDone(state,'series')")
    advance(900, 'loaded')
    assert js("""state.job?.product===1 && state.runNotes?.sample?.product===1 && !state.runNotes.sold &&
        installedFinish(state).health<100 && state.delivered>0 && state.delivered<state.job.qty"""), js(
        '[state.time,state.job?.product,state.runNotes,state.delivered,state.packed,state.money,workProblem(state)?.title]'
    )
    if not touch:
        assert js('state.job.imprint.qty>0 && !state.achievements.brand')
    goal('expansion')
    assert js("!careerDone(state,'series') && !careerDone(state,'parallel') && !state.lines.length")
    capture('running')
    click('#counter')
    click('#win-order [data-stage=active] .order-slip')
    assert js("$('#win-order').expandedOrder===state.job")
    assert 'Werkzeugkästen' in page.locator('#win-order [data-stage=active]').inner_text()
    click('#win-order [data-action=close]')

    # Match the customer and the amount before and after the month rolls over.
    advance(900, 'invoice')
    assert js("""state.lastBill.product===1 && state.runNotes.sold.qty===state.lastBill.qty && !state.runNotes.paid &&
        state.accounts.some(a=>a.product===1 && a.amount===state.lastBill.income && a.name===state.lastBill.name)""")
    if not touch:
        assert js("""state.ambition==='expansion' && state.achievements.brand.product===1 && state.achievements.regular.qty===2 &&
            state.achievements.regular.customer===state.lastBill.name""")
        goal('expansion')
        career()
    goal('expansion')
    assert js("!careerDone(state,'series') && !careerDone(state,'parallel')")
    department(page, 'bank', 'cash', touch=touch)
    assert js('mark(state.lastBill.income)') in page.locator('#win-cash').inner_text()
    capture('invoice')
    close_windows()

    # The customer's payment month depends on dispatch. Cross its actual boundary by one second.
    due = js('state.lastBill.due*MONTH*secondsPerDay')
    advance(due)
    advance(due + 1)
    assert js("""state.runNotes.paid.product===1 && !state.accounts.some(a=>a.product===1) &&
        state.ledger.filter(b=>b.month===state.lastBill.due && b.reason===state.lastBill.name &&
            b.amount===state.lastBill.income).length===1""")

    # Only the paid profit earns the sales milestone. Neither result opens a second line or binds a product.
    assert js("""touch=>{
        const row=state.settlements.rows.find(r=>r.lotId===state.runNotes.sold.lotId)
        if(touch) return row.margin>0 && state.achievements.series?.lotId===row.lotId
        return row.margin<0 && !careerDone(state,'series') &&
            (!state.job||state.job.product===1 && state.job.lotId!==row.lotId)
    }""", touch), js('[state.guideTarget,state.settlements.rows[0]]')
    assert js("""state.ambition==='expansion' && !('product' in state.guideTarget) &&
        !careerDone(state,'parallel') && !careerDone(state,'expansion') && !state.lines.length""")
    next_goal = 'parallel'
    goal('expansion')
    if not touch and not js('!!state.job'):
        # The loss can leave the line idle. Sign a fresh order before checking guidance for a signed lot.
        assert not js('state.orderQueue.length')
        click('[data-deal="offers"]')
        click(bid + ' .bid-head')
        click(bid + ' [data-action="accept:1"]')
        assert js("state.job?.product===1 && state.job.source==='manual'")
        click('#win-product .title [data-action=close]')
    if touch:
        career('capital')
    career('parallel')

    # The current order comes before a free construction preview while proof or funding is still missing.
    need = js('nextGuideGoal(state).need')
    assert need == ('cash' if touch else 'proof')
    goal(next_goal, 'followGoal:order-' + str(js('state.job.lotId')))
    assert js("""(()=>{
        const q=expansionQuote(state),g=nextGuideGoal(state)
        return state.mainMargins.length===2 && q.minimum<0 && g.funding.required>state.money &&
            state.ambition==='parallel' && g.title==='Zweite Linie aufbauen' && g.need===(q.wins<2?'proof':q.proof||'cash') &&
            !careerOptions(state).has('control') && !businessAdvice(state).some(c=>c.parallel)
    })()""")
    requirements = guide.locator('[data-fold=funding-parallel]')
    assert not requirements.evaluate('e=>e.open')
    assert guide.locator('.growth-lanes .rig .node.planned').count() == 3
    assert 'Noch zu verladen' not in guide.inner_text() and 'Blechdosen' not in guide.inner_text()
    capture('paid')
    click('#win-guide [data-fold=funding-parallel] > summary')

    # Tins are the live example on both routes, since the main line now makes toolboxes.
    assert js("state.product===1 && nextGuideGoal(state).id===0 && !('product' in state.guideTarget)")
    assert js("$('#guide').dataset.score==='1 / 2' && !careerDone(state,'parallel')")
    assert 'Blechdosen' in requirements.inner_text() and 'Beispielrechnung' in requirements.inner_text()
    assert guide.locator('.rig [data-sample=press]').is_visible()
    assert guide.locator('.rig [data-sample=bench]').is_visible()
    assert guide.locator('.line-crew [data-job]').count() == 3
    assert 'Es fehlen' in requirements.inner_text()
    assert guide.locator('.growth-evidence > div').last.locator('.passed').is_visible()
    assert requirements.locator('.row .gain').first.is_visible()
    assert guide.locator('.growth-budget .funds-track').is_visible()
    capture('paid-details')
    click('#win-guide [data-fold=budget-parallel] > summary')
    details = guide.locator('[data-fold=budget-parallel]')
    assert 'Mindestrücklage' in details.inner_text() and 'Beide Linien' in details.inner_text()
    required = js('bankMark(expansionQuote(state).required)')
    assert required in details.text_content()
    click('#win-guide [data-fold=budget-parallel] > summary')
    before = js('serialize(state)')

    # Reviewing the signed order leaves the budget open, including when a phone stows its parent window.
    click(primary)
    assert page.locator('#win-order').is_visible() and js("$('#win-order').expandedOrder===state.job")
    if touch:
        assert guide.evaluate("e=>e.classList.contains('stowed')")
    else:
        assert guide.is_visible()
    click('#win-order .title [data-action=close]')
    assert guide.is_visible() and requirements.evaluate('e=>e.open')
    assert js('serialize(state)') == before

    # Compare both tools against the estimate, then try the normal press tool without ordering anything.
    click('#win-guide [data-action="followGoal:catalog"]')
    catalog = page.locator('#win-catalog')
    assert js("catalogId===1 && $('#win-catalog').catalog.extra && $('#win-catalog').catalog.filter==='ready'")
    click('#win-catalog .catalog-matches [data-action="catalog:0"]')
    assert js("catalogId===0 && $('#win-catalog .catalog-sheet').innerText.includes(mark(expansionQuote(state).cost))")
    assert catalog.locator('.catalog-flow [data-action="construct:bench"]').is_visible()
    click('#win-catalog .catalog-flow [data-action="construct:press"]')
    assert js("building==='press' && floorPlan.result.empty && project.positions.length===0")
    assert not page.locator('[data-line-product], #project .plan-product').count()
    assert js('serialize(state)') == before
    capture('parallel')
    click('#planToggle')
    assert catalog.is_visible() and js('catalogId===0')
    click('#win-catalog .title [data-action=close]')
    assert guide.is_visible() and requirements.evaluate('e=>e.open')
    assert required in details.text_content() and js('serialize(state)') == before
    receipt = js('[state.lastBill.qty,state.lastBill.name,state.lastBill.income]')
    assert receipt[:2] == [qty, buyer]
    print(width, 'toolboxes, customer, receipt, next goal', receipt, next_goal, flush=True)
    context.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    play(browser, False)
    play(browser, True)
    check_injury(browser, False)
    check_injury(browser, True)
