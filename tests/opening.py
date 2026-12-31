"""Found a real workshop and compare the editable doorway, breaks and waiting in the offline game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_workshop, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(browser, choice, width, height):
    mobile = width < 800
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
    page.set_default_timeout(10000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.goto(game.as_uri(), timeout=30000)
    found_workshop(page, company='Krone & Töchter')
    guide = page.locator('#win-guide')
    primary = guide.locator('.primary-action')

    def activate(target):
        if mobile:
            target.tap()
        else:
            target.focus()
            page.keyboard.press('Enter')
        assert not errors, errors[:2]

    def capture(name):
        if '--capture' in sys.argv:
            page.mouse.move(2, 2)
            page.screenshot(path=Path(gettempdir()) / f'factory-opening-{choice}-{name}.png')

    def check_phone_sheet(sheet):
        if mobile:
            assert sheet.evaluate("""el=>{
                const r=el.getBoundingClientRect(),keys=document.querySelector('.zoom').getBoundingClientRect()
                const gap=document.querySelector('footer').getBoundingClientRect().top-r.bottom
                return gap>=0&&gap<=8&&r.left>keys.right&&r.bottom>keys.top
            }""")

    def advance(seconds):
        js("""seconds=>{
            const s=state
            while(!s.lost && motionTime(s)+1e-6<seconds) tick(s,step/secondsPerDay)
            updateUI(true)
            render(s)
        }""", seconds)
        assert not errors, errors[:2]

    def unobstructed(point):
        return page.wait_for_function("""coord=>{
            const [u,v]=iso(...coord)
            const x=camera.x+u*camera.scale, y=camera.y+v*camera.scale+world.getBoundingClientRect().top
            return document.elementFromPoint(x,y)===world&&[x,y]
        }""", arg=point).json_value()

    def follow_material(target, label):
        # The main button leads to the order. The adjacent map shortcut follows the material.
        assert js("""()=>{
            const star=$('#guide'),head=startGuide.querySelector('.guide-head')
            return star.dataset.score==='' && head.dataset.score==='' &&
                star.lastElementChild.textContent==='Ersten Auftrag verfolgen' &&
                head.querySelector('b').textContent===star.lastElementChild.textContent
        }""")
        assert guide.locator('.workshop-picture[data-step=flow]').is_visible()
        assert primary.get_attribute('data-action') == 'followGoal:order-1'
        location = primary.locator('..').locator(f'[data-action="followGoal:{target}"]')
        assert location.inner_text() == label
        assert not guide.locator('[data-action=compareDoor]').count()
        activate(location)
        assert js("startGuide===$('#win-guide') && !speed && !floorPlan && state.money===foundingCash")

    def check_passages(rows):
        # Inspect a full redraw after the pointer preview is gone. Only new openings get the mint box.
        painted = js("""()=>{
            const frame=passageFrame,wire=wireBox,frames=[],boxes=[]
            passageFrame=(x,y,rot,era,leaf)=>{
                if(x===wallX&&rot&&!leaf&&ctx.globalAlpha<1) frames.push(y)
                frame(x,y,rot,era,leaf)
            }
            wireBox=(part,color,hot)=>{
                if(part.type==='door'&&color==='#a7ffd8') boxes.push(part.y)
                wire(part,color,hot)
            }
            try { render(state) }
            finally { passageFrame=frame; wireBox=wire }
            return [frames,boxes]
        }""")
        assert painted == [rows, rows], painted

    def standard_plan():
        assert js("!floorPlan.compare && !floorPlan.choices && !floorPlan.result.issue")
        check_passages(js('floorPlan.result.doorsAdded'))
        assert not page.locator('.holiday-trial').count()
        assert page.locator('#planner .plan-head strong').inner_text() == 'Bauen · 25 M'
        assert page.locator('#planner .plan-cost').first.locator('b').all_inner_texts() == ['25 M', '0 M', '0 M']
        assert page.locator('#planner [data-edit=undo]').is_enabled()
        assert page.locator('#planner .plan-actions [data-edit=discard]').inner_text() == 'Verwerfen'
        assert page.locator('#planner [data-edit=order]').inner_text().startswith('Umbau beauftragen')
        assert page.locator('#planner [data-edit=order]').is_enabled()

    def place_door(target):
        if not js('floorPlan.catalogue'):
            activate(page.locator('#catalogue [data-edit=palette]'))
        activate(page.locator('#catalogue [data-category=hall]'))
        activate(page.locator('#catalogue [data-plan=door]'))
        page.touchscreen.tap(*unobstructed([5.5, target + .5, 0]))
        assert js("floorPlan.result.doorsAdded[0]") == target
        unobstructed([5.5, target + .5, 0])
        standard_plan()

    # Move the camera from the paid load to the machine. Keep the same guide and its expanded route.
    page.locator('#coach[data-topic="tour:0"]').wait_for()
    assert js("coach.innerText.includes(state.job.name) && coach.innerText.includes('120') && !speed")
    page.wait_for_timeout(200)
    capture('welcome')

    # A hand-placed door must remain in view when the standard quote opens on a phone.
    if mobile:
        activate(page.locator('#planToggle'))
        place_door(6)
        capture('manual')
        activate(page.locator('#planner [data-edit=discard]'))
        assert js("!floorPlan && state.money===foundingCash && state.doors.size===1 && state.talks")
    activate(page.locator('#guide'))
    js("window.startGuide=$('#win-guide')")
    capture('flow')
    follow_material('truck', 'Anlieferung zeigen')
    unobstructed(js('receivingBay(state.purchase.dock,state)'))
    check_phone_sheet(guide)
    advance(7)
    assert js('!state.purchase && !state.cart.load')
    follow_material('machine', 'Maschine zeigen')
    unobstructed(js('[state.presses[0].x+1,state.presses[0].y+1,1.3]'))
    advance(22)
    assert js("state.cart.load>0 && state.cart.stopped && state.chatting && coach.hidden")
    assert guide.locator('.workshop-picture[data-step=layout]').is_visible()
    assert guide.locator('.guide-head b').inner_text() == 'Durchgang verbessern'
    assert page.locator('#guide span').inner_text() == 'Durchgang verbessern'
    capture('passage')
    activate(guide.locator('details[data-fold=material] summary'))
    assert primary.get_attribute('data-action') == 'compareDoor'
    activate(guide.locator('.group [data-action="followGoal:cart"]').first)
    unobstructed(js('[state.cart.x+.5,state.cart.y+.5,.8]'))
    assert js("startGuide===$('#win-guide') && startGuide.querySelector('details').open")
    assert js("startGuide.innerText.includes(employee(state,5).name) && startGuide.innerText.includes(employee(state,6).name)")
    capture('jam')

    # Keyboard, translated text and tap controls share one preview. Starting the trial buys nothing.
    if choice == 'stagger':
        for code in ('en', 'fr', 'es', 'it', 'ja', 'zh', 'de'):
            select_language(page, code)
            assert js("""()=>{
                const body=startGuide.querySelector('.content'),title=tr('Durchgang verbessern')
                return body.scrollWidth<=body.clientWidth+1 && body.innerText.includes(tr(openingJam(state))) &&
                  $('#guide').lastElementChild.textContent===title && body.querySelector('.guide-head b').textContent===title &&
                  body.querySelector('.primary-action').innerText===tr('Durchgang planen') &&
                  [...body.querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), code
    before = js('serialize(state)')

    def compare():
        standard_plan()
        activate(page.locator('#planner [data-edit=compare]'))
        page.locator('.holiday-trial').wait_for(timeout=40000)
        assert page.locator('#planner .plan-head strong').inner_text() == 'Bauen · 25 M'

    def check_trial_controls(language):
        assert js("""()=>{
            const quote=$('#planner')
            const rows=quote.querySelectorAll('.holiday-trial button,.plan-actions button')
            return rows.length===6&&quote.scrollWidth<=quote.clientWidth+1&&[...rows].every(btn=>{
                btn.scrollIntoView({block:'center'})
                const r=btn.getBoundingClientRect()
                return buttonHelp(btn)&&r.height>=38&&btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            })
        }"""), language

    activate(primary)
    standard_plan()
    capture('plan')
    marker = page.locator('.goal-route.visible')
    marker.wait_for(timeout=2500)
    assert marker.evaluate('''el=>{
        const r=el.getBoundingClientRect()
        return document.querySelector('#planToggle').contains(document.elementFromPoint(r.x,r.y))
    }''')
    check_phone_sheet(page.locator('#planner'))
    keys = page.locator('#planner .plan-head button').evaluate_all("bs=>bs.map(b=>[b.offsetWidth,b.offsetHeight])")
    side = 38 if mobile else 26
    assert keys == [[side, side]] * 2, keys
    assert page.locator('#planner .plan-head').evaluate("""head=>[...head.querySelectorAll('button')]
        .sort((a,b)=>a.offsetLeft-b.offsetLeft).map(b=>b.textContent)""") == ['?', '−']
    assert page.locator('#planner [data-edit=discard]').count() == 1
    assert js("state.money===foundingCash && state.doors.size===1")
    assert js('serialize(state)') == before
    assert js("floorPlan.draft.doors.has(6) && floorPlan.result.cost===25 && !floorPlan.result.issue")
    unobstructed([5.5, 6.5, 0.4])
    compare()

    # The summary compares the same month. December figures live in the detailed calculation.
    assert not page.locator('.trial-details').evaluate('el=>el.open')
    assert page.locator('.holiday-trial [aria-pressed] b').all_inner_texts() == ['6', '17', '18']
    note = page.locator('#planner .passage-note')
    assert note.get_attribute('data-line') == 'betterBreaks' and '1 Stück' in note.inner_text()
    activate(page.locator('.trial-details summary'))
    activate(page.locator('[data-edit=pickStagger]'))
    activate(page.locator('#planner [data-edit=fold]'))
    assert page.locator('.holiday-trial').is_hidden()
    activate(page.locator('#planner [data-edit=fold]'))
    assert page.locator('[data-edit=pickStagger]').get_attribute('aria-pressed') == 'true'
    assert page.locator('.trial-details').evaluate('el=>el.open')
    forecast = []
    for option in ('pickWait', 'pickDoor', 'pickStagger'):
        activate(page.locator(f'[data-edit={option}]'))
        detail = page.locator('.trial-cutoff')
        assert detail.is_visible()
        text = detail.inner_text()
        forecast.append([int(text.split(' · ')[1].split(' / ')[0]), '32 M' in text, int(text.split('Stimmung ')[1].split()[0])])
    activate(page.locator('[data-edit=pickDoor]'))
    activate(page.locator('.trial-details summary'))
    js("document.querySelector('#planner').scrollTop=0")
    assert forecast == [[18, False, 78], [29, True, 78], [30, True, 74]], forecast
    assert js("""[...document.querySelectorAll('#planner .plan-head button')].every(btn=>{
        const r=btn.getBoundingClientRect()
        return buttonHelp(btn)&&btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })""")
    check_trial_controls('de')
    js("$('.holiday-trial').scrollIntoView({block:'start'})")
    capture('choice')
    if mobile:
        # The diagnosis also opens the ordinary draft. Free alternatives remain available in the trial.
        activate(page.locator('#planner [data-edit=discard]'))
        activate(page.locator('#tools [data-tool=constraints]'))
        activate(page.locator('#win-constraints [data-action="floorPeriod:live"]'))
        activate(page.locator('#win-constraints [data-action="meterPick:cause"]'))
        note = page.locator('#win-constraints .meter-note')
        assert js("$('#win-constraints').leadId==='cart'"), note.inner_text()
        assert 'Durchgang blockiert' in note.inner_text(), note.inner_text()
        activate(page.locator('#win-constraints .meter-remedy > summary'))
        activate(page.locator('#win-constraints [data-action^="remedy:plan:door:"]').first)
        compare()
        target = js("floorPlan.result.doorsAdded[0]")
        unobstructed([5.5, target + .5, .4])
        capture('diagnosis')
        for language in ('en', 'fr', 'es', 'it', 'ja', 'zh', 'de'):
            js("code=>{setLanguage(code);planBoard()}", language)
            check_trial_controls(language)
        activate(page.locator('#planner [data-edit=pickStagger]'))
        assert page.locator('#planner [data-edit=order]').is_disabled()
        activate(page.locator('#planner [data-edit=compare]'))
        assert js("!floorPlan.compare&&floorPlan.result.doorsAdded.length===1")

        # A player-placed door survives an accidental close, even at the original location.
        activate(page.locator('#planner [data-edit=undo]'))
        check_passages([])
        place_door(target)
        activate(page.locator('#planToggle'))
        assert js("floorPlan.confirmExit&&floorPlan.draft.doors.size===2")
        activate(page.locator('#planner [data-edit=resume]'))
        standard_plan()
        activate(page.locator('#planToggle'))
        activate(page.locator('#planner .plan-buttons [data-edit=discard]'))
        activate(page.locator('#win-constraints [data-action=close]'))
        assert js('serialize(state)') == before
        activate(primary)
        compare()
    option = {'order': 'pickDoor', 'stagger': 'pickStagger', 'discard': 'pickWait'}[choice]
    activate(page.locator(f'#planner [data-edit={option}]'))
    assert js('serialize(state)') == before
    assert page.locator(f'[data-edit={option}]').get_attribute('aria-pressed') == 'true'
    if choice == 'order':
        activate(page.locator('#planner [data-edit=order]'))
    else:
        assert page.locator('#planner [data-edit=order]').is_disabled()
        activate(page.locator('#planner [data-edit=discard]'))
        assert js('serialize(state)') == before
    if choice == 'stagger':
        activate(guide.locator('.group [data-action="panel:shift"]').first)
        assert js("state.talks && !floorPlan && panels.lastElementChild.id==='win-shift'")
        activate(page.locator('#win-shift [data-action=talks]'))
        activate(page.locator('#win-shift .title [data-action=close]'))
    assert js("startGuide===$('#win-guide') && !floorPlan && !speed && startGuide.querySelector('details').open")
    assert js('[state.money,state.talks,state.doors.size]') == [275 if choice == 'order' else 300, choice != 'stagger',
                                                                 2 if choice == 'order' else 1]
    if choice == 'discard':
        assert js('serialize(state)') == before
    else:
        assert js('!!state.problemFollowup')
        assert primary.get_attribute('data-action') == ('panel:shift' if choice == 'order' else 'compareDoor')
        assert primary.inner_text() == ('Pausen regeln' if choice == 'order' else 'Durchgang planen')
    advance(50)
    if choice != 'discard':
        assert guide.locator('.intervention').is_visible()
        assert page.locator('#guide').get_attribute('data-score') == '1 / 2'
        assert guide.locator('.workshop-choices i').all_inner_texts() == ['✓']
        capture('result')
    advance(121)
    if page.locator('#win-paper').is_visible():
        page.keyboard.press('Escape')
    observed = js('[state.delivered,state.network.holiday==="geliefert",state.mood]')
    assert observed == forecast[['discard', 'order', 'stagger'].index(choice)], observed
    assert js("""state.job.qty===120 && !state.deliveries && !state.accounts.length &&
        state.ledger.filter(b=>b.amount===32).length===Number(state.network.holiday==='geliefert')""")
    activate(page.locator('#counter'))
    activate(page.locator('#win-order .order-slip').first)
    assert page.locator('#win-order .order-steps b').all_text_contents() == js("""[
        Math.min(...state.presses.map(p=>p.made)),
        state.packed+state.lift.load+state.delivered,state.delivered].map(String)""")
    assert ('Papiertüten' in page.locator('#win-order').inner_text()) == (choice == 'discard')
    if choice != 'discard':
        detail = page.locator('#win-order').inner_text()
        assert 'Teilrechnung' in detail and '72 M' in detail and 'Restzahlung' in detail and '288 M' in detail, detail
        assert js("state.ledger.filter(b=>b.amount===72&&b.reason===state.job.name).length===1")
    activate(page.locator('#win-order .title [data-action=close]').first)
    assert guide.locator('.opening-investment').is_hidden()
    activate(guide.locator('[data-fold=next-investment] > summary'))
    assert 'Werkzeugkästen' in guide.inner_text() and '90 M · 2 Mon.' in guide.inner_text()
    capture('bonus')

    # A missing bonus leaves the signed order intact. Let the same customer pay and reinvest once.
    if choice == 'discard':
        js("""()=>{
            const s=state
            for(let i=0;i<60*600&&!s.deliveries;i++) tick(s,step/secondsPerDay)
            updateUI(true)
        }""")
        assert js("state.achievements.invoice.amount===360 && !state.achievements.receipt")
        assert js("state.accounts.some(a=>a.amount===360) && $('#guide').dataset.goal==='order'")
        capture('invoice')

        # Inspect the follow-up without signing. A manual stock purchase alone cannot accept it.
        assert js('!state.autoBuy && !state.autoOrder && !state.job')
        assert primary.get_attribute('data-action') == 'reviewOffer:0'
        activate(primary)
        assert page.locator('#win-product').is_visible() and js('!state.job && !state.orderQueue.length')
        activate(page.locator('#win-product .title [data-action=close]').first)
        activate(page.locator('[data-deal=purchase]'))
        activate(page.locator('#purchaseLots button[value="72"]'))
        assert js('state.purchase?.product===0 && state.purchase.qty===72')
        page.keyboard.press('Escape')
        js("""()=>{
            const s=state
            // The invoice and manual delivery have independent clocks. Observe both within the same deadline.
            for(let i=0;i<60*120&&(!s.achievements.receipt||s.purchase||s.stock[0]<72);i++) tick(s,step/secondsPerDay)
            updateUI(true)
        }""")
        assert js("state.achievements.receipt.amount===360 && !speed")
        assert 'Zahlung erhalten' not in guide.inner_text() and '+360' not in guide.inner_text()
        assert js('!state.job && !state.orderQueue.length && !state.purchase && state.stock[0]>=72')
        assert 'Weitere Serie prüfen' not in guide.inner_text() and not guide.locator('.opening-investment').count()
        capture('receipt')
        # A receipt is cash today. It enters the three-month comparison at the next closing.
        assert js("nextGuideGoal(state).title==='Folgeauftrag wählen' && !nextGuideGoal(state).score")
        before = js('state.money')

        # A locked research chapter still leaves the lab open for reinvesting the receipt.
        activate(guide.locator('[data-action="panel:career"]').first)
        career = page.locator('#win-career')
        assert career.locator('#chapter-1[aria-disabled=true]').is_visible()
        assert not career.locator('[data-action="ambition:invention"],[data-fold=all-goals]').count()
        activate(career.locator('[data-fold=career-more] > summary'))
        activate(career.locator('[data-action="panel:lab"]'))
        lab = page.locator('#win-lab')
        activate(lab.locator('.lab-stack [data-action="labPick:1"]'))
        assert js('state.money') == before and not js('state.research')
        activate(lab.locator('[data-action="research:1"].press-pick'))
        assert js('state.money') == before - 90 and js("state.research.id===1")
        activate(lab.locator('.title [data-action=close]'))
        assert career.locator('[data-fold=career-more]').evaluate('el=>el.open')
        activate(career.locator('.title [data-action=close]'))
        assert js("!state.ambition && currentGoalKey(state)==='order' && activeChapter(state)===0")
        assert primary.get_attribute('data-action') == 'reviewOffer:0'
    else:
        # Finish the other half without buying the door twice. Paused actions update the star too.
        money = js('state.money')
        if choice == 'stagger':
            assert primary.evaluate('b=>buttonHelp(b)') == 'Öffnet einen änderbaren Bauplan. Erst der Auftrag kostet Geld.'
        activate(primary)
        if choice == 'stagger':
            assert js('floorPlan.draft.doors.has(6) && !state.doors.has(6)')
            activate(page.locator('#planner [data-edit=order]'))
            assert js("state.money===%s-25 && !!state.doorWork && $('#guide').dataset.score==='1 / 2'" % money)
            assert primary.get_attribute('data-action') == 'followGoal:doorSite'
            assert 'Baue eine zweite Tür' not in guide.inner_text()
            activate(primary)
            unobstructed(js('[wallX+.5,state.doorWork[0].y+.5,.4]'))
            assert js("startGuide===$('#win-guide') && !speed && !floorPlan")
            advance(135)
        else:
            assert js("state.talks && panels.lastElementChild.id==='win-shift'")
            activate(page.locator('#win-shift [data-action=talks]'))
            activate(page.locator('#win-shift .title [data-action=close]'))
            assert js('state.money') == money
        assert js("!state.talks && openDoorCount(state)===2 && $('#guide').dataset.goal==='order'")
        assert primary.get_attribute('data-action') == 'reviewOffer:0'
    assert not errors, errors[:2]
    print(choice, width, 'Christmas forecast and observed results agree', observed, flush=True)
    page.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    play(browser, 'order', 1366, 768)
    play(browser, 'stagger', 390, 844)
    play(browser, 'discard', 1366, 768)
