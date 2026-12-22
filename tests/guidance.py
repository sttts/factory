"""Non-modal company calls, durable preferences and live handoff of the same invitation."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import acknowledge_party, found_workshop, select_language


url = 'https://factory.test/'
game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check_menu_arrow(button, up):
    # The marker stays on the menu edge even when its direction flips.
    assert button.evaluate("""(button,up)=>{
        const arrow=getComputedStyle(button,'::before')
        const edge=button.id==='callClock' ? arrow.top : arrow.bottom
        return arrow.content!=='none' && parseFloat(arrow.borderTopWidth)>0 &&
            parseFloat(edge)<button.clientHeight/2 && (arrow.transform!=='none')===up
    }""", up)


def check_desktop(browser, errors):
    # Use a mouse profile for real pointer capture. Firefox touch emulation sends only legacy mouse events.
    page = browser.new_page(locale='de-DE', viewport={'width': 1280, 'height': 900})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(game.as_uri())
    found_workshop(page)
    js = page.evaluate
    js("advanceWindowClock(state,90);setSpeed(1);advanceClock(2.2);updateUI(true);setSpeed(0)")
    card = page.locator('#officeCall')
    title = card.locator('.title')

    # Keyboard, hover and opening the duration picker cannot postpone the call on their own.
    clock = card.locator('[data-call=later]')
    check_menu_arrow(clock, up=True)
    clock.hover()
    page.wait_for_function("document.querySelector('#buttonHelp')?.textContent.includes('2, 5 oder 10 Minuten')")
    clock.focus()
    page.keyboard.press('Enter')
    assert card.locator('#callOptions button:visible').all_text_contents() == ['2 Min.', '5 Min.', '10 Min.']
    check_menu_arrow(clock, up=False)
    assert js("document.activeElement.dataset.call==='remind-2'")
    page.keyboard.press('Escape')
    assert clock.evaluate('el=>el===document.activeElement')
    assert js("!state.guidance.reminders && state.guidance.call.topic==='first'")

    def drag(dx, dy):
        bar = title.bounding_box()
        x, y = bar['x'] + 90, bar['y'] + 14
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y + dy, steps=4)
        page.mouse.up()
        return bar, title.bounding_box()

    # Allow a full drag even when Hilde's opening line wraps onto an extra line.
    bar, position = drag(52, -72)
    assert abs(position['x'] - bar['x'] - 52) < 2 and abs(position['y'] - bar['y'] + 72) < 2, (bar, position)
    page.mouse.move(1, 1)
    js("openPanel('bank');updateUI(true)")
    bank = page.locator('#win-bank')
    assert bank.is_visible() and title.bounding_box() == position
    bank.locator('.title [data-action=close]').first.click()
    assert title.bounding_box() == position

    # Drag past the top of a shorter desk. The entire title must stay below the toolbar.
    page.set_viewport_size({'width': 1280, 'height': 720})
    page.wait_for_function('officeCard.offsetTop + officeCard.offsetHeight <= world.parentElement.clientHeight')
    bar, position = drag(52, -title.bounding_box()['y'])
    assert abs(position['x'] - bar['x'] - 52) < 2 and js('officeCard.offsetTop===0'), (bar, position)
    assert title.evaluate('el=>el.getBoundingClientRect().top >= document.querySelector("header").getBoundingClientRect().bottom')
    page.keyboard.press('Escape')
    assert card.is_hidden() and js("state.guidance.history[0].topic==='first'")

    # Let the delivery celebration finish and check the same project before and after a cash receipt.
    js("""()=>{
        const s=state
        dispatch(s)
        s.autoOrder=true
        s.guidance.muted=['invoice']
        s.guidance.next=0
        s.money=100
        setSpeed(1)
        updateUI(true)
        const later=performance.now()+readingTime.success+1
        performance.now=()=>later
        updateUI(true)
        delete performance.now
        setSpeed(0)
    }""")
    assert js("!callsBlocked(state) && !state.guidance.call")
    js("""state.month=3;state.time=3*MONTH;advanceWindowClock(state,180)
       state.history=[2,1,0].map(month=>({month,operating:10}))""")

    # Keep 300 M for operations, 90 M for the design and 24 M for the first fitting.
    def receive(amount):
        js("""amount=>{
            book(state,amount,'Kunde','sale')
            setSpeed(1);advanceClock(2.2);updateUI(true);setSpeed(0)
        }""", amount)

    receive(100)
    assert js("state.money===200 && !state.guidance.call && state.guideTarget.key==='paidStreak'")

    # Finish any toast and give the desk its full quiet minute before testing the price boundary.
    acknowledge_party(page)
    js("advanceWindowClock(state,60)")
    receive(213.99)
    assert js("state.money===413.99 && !state.guidance.quiet && !callsBlocked(state) && !state.guidance.call")
    receive(.01)
    assert js("state.guidance.call.topic==='research' && officeCard.offer.tech===1 && officeCard.offer.remaining===0")
    assert 'Frei nach Forschung und Rücklagen' in card.inner_text()
    card.locator('[data-call=do-research]').click()
    assert page.locator('#win-lab [data-action="research:1"].press-pick').is_visible()
    assert js("!state.research && state.money===414 && activeChapter(state)===0 && state.guideTarget.key==='paidStreak'")

    # A proposal can expire in its linked file. Closing the lab must not bring back the old quote.
    js("book(state,-1,'Miete','service');updateUI(true)")
    page.locator('#win-lab .title [data-action=close]').first.click()
    assert js("""officeCard.hidden && !state.guidance.call && state.guidance.history[0].topic==='research' &&
        state.guidance.history[0].outdated && !state.research && state.money===413 && !speed""")
    page.close()


def check_reading_time(browser, errors):
    page = browser.new_page(locale='de-DE', viewport={'width': 360, 'height': 740}, has_touch=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(game.as_uri(), timeout=30000)
    page.set_default_timeout(5000)
    found_workshop(page)
    js = page.evaluate
    card = page.locator('#officeCall')
    ok = card.locator('[data-call=read]')

    # A full month at 4× uses just 16.5 seconds of exploration. Pause and a reload preserve the rest.
    js("""()=>{
        // Freeze the print delay until the reload so this test is independent of CPU speed.
        const now=performance.now()
        performance.now=()=>now
        setSpeed(4)
        for(let i=0;i<165&&clockRunning();i++) {
            advanceClock(.1)
            updateUI(true)
        }
        setSpeed(0)
    }""")
    assert js("""state.time>30 && officeCard.hidden && !panels.childElementCount && partyCard.hidden &&
        state.guidance.waiting.includes('first.0') && Math.abs(state.guidance.quiet-73.5)<.001 && saveLocal('resume')""")
    page.reload()
    page.wait_for_function('hasControl')
    assert js('!speed && Math.abs(state.guidance.quiet-73.5)<.001 && officeCard.hidden')
    # Read the first tin before Hilde. The pause does not spend the remaining exploration time.
    js("""()=>{
        frame=()=>{}
        setSpeed(1)
        const now=performance.now()+2000
        performance.now=()=>now
        updateUI(true)
    }""")
    assert js("!clockRunning() && !!specialReading() && officeCard.hidden")
    page.locator('#win-paper .title [data-action=close]').first.tap()
    assert js('clockRunning() && Math.abs(state.guidance.quiet-73.5)<.001'), js('[speed,state.guidance.quiet,clockRunning()]')
    js("""()=>{
        for(let i=0;i<730;i++){
            advanceClock(.1)
            if(i%5===0) updateUI(true)
            if(!officeCard.hidden||!partyCard.hidden||panels.childElementCount) throw Error('Early interruption')
        }
        advanceClock(.6)
        updateUI(true)
        setSpeed(0)
    }""")
    assert js("""state.time>60 && !officeCard.hidden && officeCard.dataset.subject==='first' &&
        state.guidance.history.length===0 && !state.briefings.current && callTimer.hidden && callPause.hidden""")
    welcome = js('state.guidance.call')

    # A real emergency borrows the desk. Following its link must not spend any of the player's time.
    card.locator('[data-fold=first-route] summary').tap()
    js("book(state,-foundingCash-45,'Miete','service');setSpeed(4);advanceClock(.6);updateUI(true)")
    assert js("!clockRunning() && speed===4 && state.guidance.call.topic==='cash' && !callPause.hidden")
    assert js('state.guidance.interrupted') == welcome
    frozen = js('state.time')
    card.locator('[data-call=do-bank]').tap()
    bank = page.locator('#win-bank')
    assert bank.locator('.title.call-hold').is_visible() and js('!clockRunning()')
    bank.locator('.title [data-action=close]').first.tap()
    assert card.is_visible() and js('state.time') == frozen
    ok.tap()
    assert js('clockRunning() && speed===4 && callPause.hidden') and js('state.guidance.call') == welcome
    assert card.locator('[data-fold=first-route]').evaluate('details=>details.open')

    # An expired call closes its reminder picker without changing the player's pause or answering another call.
    card.locator('#callClock').focus()
    page.keyboard.press('Enter')
    assert js("!callOptions.hidden && document.activeElement.dataset.call==='remind-2'")
    js("setSpeed(0);state.job=null;state.time+=2;updateUI(true)")
    assert card.is_hidden() and js("callOptions.hidden && !state.guidance.reminders && !state.guidance.call")
    page.wait_for_function('!officeCard.contains(document.activeElement)')
    for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        js('l=>{setLanguage(l);updateUI(true)}', language)
        assert js("officeCard.hidden && !speed && !state.guidance.call && state.guidance.history[0].outdated")
    assert js("state.guidance.history.map(n=>n.topic).join()==='first,cash'")

    # Neither a held Space key nor a cancelled WebKit tap may close the returning call.
    js("""()=>{
        const s=state=startShift(state.identity)
        s.time=2
        s.guidance=newGuidance(true)
        setSpeed(4)
        updateUI(true)
        book(s,-foundingCash-45,'Miete','service')
        updateGuidance(s,true)
    }""")
    assert js("!clockRunning() && state.guidance.call.topic==='cash' && state.guidance.interrupted.topic==='first'")
    close = card.locator('[data-call=close]')
    close.focus()
    page.keyboard.down('Space')
    close.evaluate("""button=>{
        button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true}))
        book(state,100,'Kunde','sale')
        updateUI(true)
        if(state.guidance.call.topic!=='cash') throw Error('Swapped a pressed call')
        button.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,isPrimary:true}))
        updateUI(true)
        button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))
    }""")
    page.keyboard.up('Space')
    assert js("""clockRunning() && speed===4 && !officeCard.hidden && callPause.hidden &&
        state.guidance.call.topic==='first' && !state.guidance.interrupted &&
        state.guidance.history.length===1 && state.guidance.history[0].topic==='cash' && state.guidance.history[0].outdated""")
    ok.tap()
    assert js("!state.guidance.call && state.guidance.history.map(n=>n.topic).join()==='first,cash'")

    # A grouped success notice delays the welcome but a forecast miss still interrupts until expiry.
    js("""()=>{
        const s=state=startShift(state.identity)
        s.time=2
        advanceWindowClock(s,90)
        celebrate(s,'Erste Palette','archive','pallet')
        celebrate(s,'Erster Gewinnmonat','archive','profit')
        setSpeed(1)
        updateUI(true)
        setSpeed(0)
    }""")
    assert page.locator('#notifications [data-view^="moment:"]').is_visible()
    assert card.is_hidden() and js('!state.guidance.call')
    js("""state.month=state.job.due;state.time=(state.month+1)*MONTH-1
        setSpeed(1);updateUI(true);setSpeed(0)""")
    assert js("state.guidance.call.topic==='order' && !officeCard.hidden && !callPause.hidden && partyCard.hidden")
    js("state.month++;state.time=state.month*MONTH;updateUI(true)")
    assert js("!state.guidance.call && officeCard.hidden && $('#counter').hasAttribute('data-overdue')")
    page.close()


def check_deadlines(browser, errors, touch):
    width = 320 if touch else 1366
    page = browser.new_page(locale='de-DE', viewport={'width': width, 'height': 568 if touch else 844}, has_touch=touch)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(game.as_uri())
    found_workshop(page)
    js = page.evaluate
    card = page.locator('#officeCall')

    def press(selector):
        button = page.locator(selector).first
        (button.tap if touch else button.click)()

    def photo(name):
        if '--photos' in sys.argv:
            page.screenshot(path=game.parent / f'frist-{width}-{name}.png')

    def prepare(age, done, rate, stock):
        js("""([age,done,rate,stock])=>{
            const s=state=startShift(undefined,0,112350)
            arrangeWorkshop(s,0)
            s.money=250
            s.autoOrder=true
            s.deliveries=2
            s.network.holiday='verpasst'
            s.time=40*MONTH+age
            s.month=Math.floor(s.time/MONTH)
            s.purchase=null
            s.stock[0]=s.feeder.qty=stock
            s.delivered=done
            for(const p of s.presses) Object.assign(p,{health:95,made:done})
            Object.assign(s.job,{qty:60,name:'Kaufhaus Soll & Haben',price:3.36,due:42,started:1170,since:1170,
                hauled:done,source:'manual',charges:{materials:done*1.25},actual:done*1.25})
            s.rates={0:[rate]}
            s.guidance=newGuidance()
            setSpeed(1)
            updateUI(true)
            setSpeed(0)
        }""", [age, done, rate, stock])

    # The same calendar deadline needs no call for good or tight margins, nor once it has passed.
    for rate, age, attr in [(45, 60, None), (30, 60, 'data-tight'), (30, 90, 'data-overdue')]:
        prepare(age, 36, rate, 24)
        assert card.is_hidden() and js('!state.guidance.call')
        assert js("['data-tight','data-overdue'].filter(a=>$('#counter').hasAttribute(a))") == ([attr] if attr else [])
        photo(attr or 'safe')

    # A forecast outside the last month may justify an extension. Only the signed lot can change.
    prepare(30, 12, 24, 48)
    assert card.is_visible()
    text = card.inner_text().replace(' ', ' ')
    assert all(t in text for t in ['5 Tage zu spät', '41 M', '8 %', '24 M', '5. Juni']), text
    photo('late')
    press('[data-call=do-order]')
    assert js("$('#win-order').expandedOrder===state.job && state.job.due===42 && state.money===250")
    photo('order')
    press('#win-order [data-action="extend:1"]')
    press('#win-order .title [data-action=close]')
    assert card.is_hidden() and js('state.job.due===45 && !state.guidance.call')

    # No direct order from the call. The actual truck must match the comparison and forecast.
    prepare(30, 12, 26.6, 4)
    assert card.is_visible() and card.locator('.group [data-intent=view]').count() == 2
    assert not card.locator('[data-call^=do-buy]').count()
    text = card.inner_text().replace(' ', ' ')
    assert all(t in text for t in ['44 × Weißblech', '66 M statt 55 M', 'Eil & Teuer', '29. Mai', '41 M']), text
    photo('supply')
    js('state.money=58;updateUI(true)')
    assert 'Mit Meyer' in card.inner_text() and 'Aufschub' not in card.inner_text() and 'Eil & Teuer' not in card.inner_text()
    js('state.money=250;updateUI(true)')
    for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
        js('l=>{setLanguage(l);updateUI(true)}', lang)
        text = card.inner_text()
        assert ('kommt das Material' in text) == (lang == 'de') and '{0}' not in text, text
        assert js('officeCard.scrollWidth<=officeCard.clientWidth+1')
    press('[data-call=do-suppliers]')
    assert js("$('#win-market [data-fold=vendors]').open && state.money===250 && !state.purchase")
    photo('suppliers')
    assert js("""()=>{
        const option=$('#win-market [data-action="vendor:2"]'), r=option.getBoundingClientRect()
        return [r.top+2,r.bottom-2].every(y=>option.contains(document.elementFromPoint(r.x+r.width/2,y)))
    }""")
    press('#win-market [data-action="vendor:2"]')
    assert js('state.vendor===2 && state.money===250 && !state.purchase')
    press('#win-market [data-action="buy:44"]')
    press('#win-market .title [data-action=close]')
    assert card.is_hidden() and js("""state.money===184 && state.purchase.qty===44 && state.purchase.vendor===2 &&
        lotDate(Math.floor(orderOutlook(state).get(state.job).load))==='29. Mai'""")
    page.close()


def check_book_advice(browser, errors, touch):
    viewport = {'width': 390, 'height': 844} if touch else {'width': 1280, 'height': 900}
    page = browser.new_page(locale='de-DE', viewport=viewport, has_touch=touch)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(game.as_uri(), timeout=30000)
    page.set_default_timeout(6000)
    found_workshop(page)
    js = page.evaluate
    card = page.locator('#officeCall')

    def press(selector):
        button = page.locator(selector).first
        if touch:
            button.tap()
        else:
            button.click()

    # A legacy bubble counts as read. New readers get an ordinary, deferrable call after the quiet period.
    js("""()=>{
        const s=state
        s.month=7
        s.time=7*MONTH
        s.deliveries=1
        s.job.due=12
        s.network.holiday='geliefert'
        const tick=Math.floor(s.time*secondsPerDay)
        s.problemHistory={tick,since:tick-59,rows:[],scenes:[{start:tick-7,end:tick,id:'cart',cause:'traffic',
            product:s.product,places:[['cart','cause',4,4],['table:0','waiting',8,5]]}]}
        s.guidance=newGuidance()
        s.guidance.muted=['supply']
        s.guidance.quiet=60
        hintBook.seen.push('event:hilde-reading-2')
        if(readingCall(s)) throw Error('Repeated a chapter from an older game')
        hintBook.seen.pop()
        setSpeed(1)
        updateUI(true)
        setSpeed(0)
    }""")
    assert js("""officeCard.hidden && state.guidance.waiting.includes('reading.2.cart.traffic.0') &&
        ![...availableEvents(state,()=>true)].some(t=>t.key.includes('hilde-reading'))""")
    js("advanceWindowClock(state,60);setSpeed(1);updateUI(true);setSpeed(0)")
    assert card.is_visible() and js("coach.hidden && state.guidance.call.topic==='reading'")
    assert js("saveLocal('resume')")
    page.reload(timeout=30000)
    page.wait_for_function('hasControl && !officeCard.hidden')
    for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        js('l=>{setLanguage(l);updateUI(true)}', language)
        assert card.locator('[data-call=do-review]').inner_text() == js("tr('Engpass zeigen')")
        assert js("officeCard.scrollWidth<=officeCard.clientWidth+1")
        if language != 'de':
            assert js("Object.values(readingSteps).every(step=>tr(step)!==step)")
            assert '„' not in card.locator('.call-heading p').inner_text()
    assert card.locator('.call-heading strong').inner_text() == 'Teilewagen · Letzte 30 Tage'
    assert all(t in card.locator('.call-heading p').inner_text() for t in ['4 Tage', 'Packtisch'])
    assert card.inner_text().index('Packtisch') < card.inner_text().index('»Das Ziel«')

    # Both links preserve the call on return. A cleared diagnosis cannot reappear after snoozing.
    press('[data-call=do-review]')
    assert js("""()=>{const win=panels.lastElementChild,r=win.review
        return coach.hidden && officeCard.hidden && win.id==='win-constraints' &&
            r.days===MONTH && r.rows[r.index].key==='cart/traffic/0'}""")
    press('#win-constraints .title [data-action=close]')
    press('[data-call=do-book]')
    assert js("coach.hidden && officeCard.hidden && panels.lastElementChild.handbook.answer.key==='cart'")
    press('#win-reception .title [data-action=close]')
    press('#callClock')
    press('[data-call=remind-2]')
    assert js("officeCard.hidden && state.guidance.reminders['reading.2.cart.traffic.0']===120")
    js("""state.problemHistory.scenes=[];advanceReminders(state,120);advanceWindowClock(state,60)
        state.time+=6;setSpeed(1);updateUI(true);setSpeed(0)""")
    assert js("officeCard.hidden && !state.guidance.reminders")
    page.close()


def run(engine):
    errors = []
    with engine.launch() as browser, browser.new_context(locale='de-DE', has_touch=True) as context:
        context.set_default_timeout(18000)
        context.route(url, lambda route: route.fulfill(path=game, content_type='text/html'))
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        page = context.new_page()
        page.goto(url)
        found_workshop(page)
        js = page.evaluate
        slot = js('gameId')
        card = page.locator('#officeCall')
        # A first-day decision to delegate sales changes the call, never the signed opening lot.
        assert js("!state.autoOrder && !state.autoBuy && state.presses.every(p=>!p.auto)")
        js("openPanel('product')")
        page.locator('#win-product [data-action=autoOrder]').tap()
        page.locator('#win-product .title [data-action=close]').first.tap()
        assert js("state.autoOrder && !state.orderQueue.length && state.job.source==='opening'")
        # Exercise the prepaid shipment before it arrives, with the independent reading clock advanced.
        js('advanceWindowClock(state,90);setSpeed(1);advanceClock(2.2);updateUI(true);setSpeed(0)')
        call = js('state.guidance.call')
        assert call['topic'] == 'first' and card.is_visible()
        assert '120 × Blechdosen' in card.inner_text() and '300 M' in card.inner_text()
        assert js("!decisionDesk.open && coach.hidden && state.job && state.purchase && state.money===foundingCash")

        # The order is already signed. None of the visible choices commits more money.
        assert 'rentable Folgeaufträge' in card.inner_text() and 'Kundenanfragen' in card.inner_text()
        assert 'Auftrag angenommen.' in card.inner_text()
        assert 'Die ersten 24 von 120' in card.inner_text() and '32 M' in card.inner_text()
        assert 'Die erste Lieferung ist bezahlt. Danach kaufen Sie selbst ein.' in card.inner_text()
        js('state.autoBuy=true;updateUI(true)')
        assert 'Du musst nichts bestellen' in card.inner_text()
        js('state.autoBuy=false;updateUI(true)')
        assert card.locator('.group button[data-intent=view]:visible').all_text_contents() == [
            'Auftrag zeigen', 'Lieferung verfolgen', 'Kundenanfragen'
        ]
        replies = card.locator('.call-replies')
        assert replies.locator('button:visible').all_text_contents() == ['Zur Kenntnis genommen', '']
        assert replies.get_by_role('button', name='Später erinnern').is_visible()
        assert replies.evaluate("""el=>{
            const [read,later]=el.children
            return read.dataset.intent==='accept' && getComputedStyle(read,'::before').clipPath.startsWith('polygon(') &&
                later.dataset.intent==='snooze' && later.querySelector('svg') && buttonHelp(later).includes('Fristen laufen weiter') &&
                read.offsetLeft<later.offsetLeft && later.offsetWidth===later.offsetHeight
        }""")
        gear = card.locator('#callGear')
        options = card.locator('#callOptions')
        assert options.is_hidden() and gear.get_attribute('aria-expanded') == 'false'
        original = card.inner_text()
        title = card.locator('.title')
        assert card.get_by_text('Deine Chefsekretärin', exact=True).is_visible()
        assert card.get_attribute('role') == 'dialog' and title.locator('#callTitle').inner_text() == 'Hilde Band'

        # Half a minute with no focus or pointer over the call must not mark it as read.
        position = title.bounding_box()
        page.mouse.move(1, 1)
        assert not card.evaluate("el=>el.matches(':hover,:focus-within')")
        js("""()=>{
            let now=performance.now()
            performance.now=()=>now
            setSpeed(1)
            for(let i=0;i<60;i++) {
                now+=500
                updateGuidance(state)
            }
            setSpeed(0)
            delete performance.now
        }""")
        assert card.is_visible() and js('state.guidance.call') == call

        # A map drag and a browser focus change are not acknowledgements.
        js("drag={};updateGuidance(state);drag=null")
        assert card.is_visible()
        js("window.dispatchEvent(new Event('blur'));updateUI(true)")
        assert card.is_visible() and js('!focused')
        js("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function('focused && hasControl')
        assert card.is_visible() and title.bounding_box() == position
        assert js('state.guidance.call') == call and js('!state.guidance.history.length')

        # A separate optional survey may hold focus. No call control can answer it or dismiss the call.
        js("""()=>{
            const form=document.createElement('dialog')
            form.id='testSurvey'
            form.innerHTML='<button>Ja</button><button>Nein</button>'
            document.body.append(form)
            form.showModal()
            updateUI(true)
        }""")
        assert card.is_hidden()
        js("officeCard.querySelector('[data-call=read]').click()")
        assert js("document.querySelector('#testSurvey').open && state.guidance.history.length===0")
        js("document.querySelector('#testSurvey').remove();updateUI(true)")
        card.wait_for()
        assert js('state.guidance.call') == call

        # Hilde only previews demand. Browsing and leaving sales on automatic keeps her original call.
        assert js("state.guidance.call.subject==='firstAuto'")
        card.locator('[data-call=do-alternatives]').tap()
        book = page.locator('#win-product')
        assert book.is_visible() and 'Kundenanfragen' in book.inner_text()
        assert 'bevor das Material ausgeht' in book.locator('.sales-preview').inner_text()
        toggle = book.locator('[data-action=autoOrder]')
        assert toggle.get_attribute('aria-pressed') == 'true'
        book.locator('[data-action="manual:sales"]').tap()
        assert book.is_visible() and toggle.get_attribute('aria-pressed') == 'false'
        assert 'Wähle den nächsten Auftrag selbst.' in book.inner_text()
        toggle.tap()
        book.locator('.title [data-action=close]').first.tap()
        assert card.is_visible() and js('state.guidance.call') == call
        assert js('state.autoOrder && !state.orderQueue.length && state.money===300')

        # Erna's route remains readable while the order card refreshes.
        route = card.locator('[data-fold=first-route]')
        route.locator('summary').click()
        assert 'Erna Kroll' in route.inner_text() and 'Packtisch' in route.inner_text()
        js('officeCard.check=-1;officeCard.html=null;updateUI(true)')
        assert route.evaluate('el=>el.open')
        route.locator('summary').click()

        # Keyboard navigation opens the exact signed order. Looking at it is not acceptance.
        order = card.locator('[data-call=do-order]')
        order.focus()
        page.keyboard.press('Enter')
        assert page.locator('#win-order').is_visible() and card.is_hidden()
        page.locator('#win-order .title [data-action=close]').first.click()
        assert card.is_visible() and js('state.guidance.call') == call
        assert js('state.orderQueue.length===0 && state.money===foundingCash && state.purchase.qty===120')

        # WebKit can report the new viewport before the game's resize handler has fitted the map.
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_function('camera.width===390')
        assert card.evaluate("""el=>{
            const r=el.getBoundingClientRect(),dock=$('.zoom').getBoundingClientRect()
            return r.width>=innerWidth*.94 && Math.abs(r.left+r.right-innerWidth)<1 &&
                r.bottom<world.getBoundingClientRect().bottom && r.bottom>dock.top
        }""")

        # A pending reminder choice must leave the workshop free for construction.
        replies.locator('#callClock').tap()
        assert options.is_visible()
        page.locator('#planToggle').tap()
        assert card.is_hidden() and js('!!floorPlan && callOptions.hidden')
        page.locator('#planner [data-edit=fold]').tap()
        page.locator('#planner [data-edit=discard]').tap()
        assert card.is_visible() and js('state.guidance.call') == call
        assert js('!floorPlan && !state.guidance.reminders && !state.guidance.history.length')

        check_menu_arrow(gear, up=False)
        gear.focus()
        page.keyboard.press('Enter')
        assert options.locator('button:visible').all_text_contents() == ['Thema ausblenden', 'Hinweise anpassen']
        assert gear.get_attribute('aria-expanded') == 'true'
        check_menu_arrow(gear, up=True)
        page.keyboard.press('Escape')
        assert gear.evaluate('el=>el===document.activeElement') and options.is_hidden() and card.is_visible()
        gear.tap()
        card.locator('.call-heading strong').tap(position={'x': 2, 'y': 5})
        assert options.is_hidden() and card.is_visible() and js('state.guidance.call') == call
        seen = set()
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            card.wait_for()
            assert js('state.guidance.call') == call
            assert js("""()=>officeCard.querySelector('#callTitle').textContent===tr('Hilde Band')&&
                officeCard.querySelector('.call-heading strong').textContent===tr('Deine Chefsekretärin')&&
                officeCard.querySelector('[data-call=close]').getAttribute('aria-label')===tr('Schließen')""")
            clock = replies.locator('[data-call=later]')
            clock.tap()
            assert options.evaluate("""el=>{
                const help=buttonHelp(document.getElementById('callClock'))
                return help.includes('10') && !help.includes('{0}') && (language==='de')===help.includes('erneut erinnern') &&
                    el.scrollWidth<=el.clientWidth+1 && [...el.querySelectorAll('button')].every(b=>
                        b.getBoundingClientRect().height>=36 && buttonHelp(b).includes(b.dataset.call.slice(7)) &&
                        !buttonHelp(b).includes('{0}') && !b.textContent.includes('{0}'))
            }""")
            clock.tap()
            gear.tap()
            assert options.is_visible()
            assert card.evaluate("""card=>card.scrollWidth<=card.clientWidth+1&&
                [...card.querySelectorAll('button')].every(b=>buttonHelp(b)&&buttonHelp(b)!==b.textContent&&
                    b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height>=36)""")
            seen.add(card.locator('p').first.inner_text())
            gear.tap()
        assert len(seen) == 7 and card.inner_text() == original
        gear.tap()
        card.locator('[data-call=settings]').tap()
        settings = page.locator('#win-reception [data-fold=guidance]')
        assert settings.evaluate('el=>el.open')
        for level in (1, 2, 3, 0):
            control = settings.locator(f'[data-call=level-{level}]')
            control.tap()
            assert js('state.guidance.level') == level
            assert control.get_attribute('aria-pressed') == 'true'
        page.locator('#win-reception .title [data-action=close]').first.tap()
        contract = js('[state.job,state.purchase,state.money]')
        clock.tap()
        assert card.is_visible() and js("!state.guidance.reminders")
        options.locator('[data-call=remind-2]').tap()
        assert card.is_hidden() and js('state.guidance.reminders') == {call['key']: 120}
        assert js('[state.job,state.purchase,state.money]') == contract

        # A simulated second at any playback rate costs exactly one second of the timer.
        assert js("""()=>[0,1,2,4].map(rate=>{
            setSpeed(rate)
            advanceClock(1)
            setSpeed(0)
            return state.guidance.reminders['first.0']
        })""") == [120, 119, 118, 117]
        js('setSpeed(1);advanceClock(9.2);updateUI(true);setSpeed(0)')
        assert card.is_hidden()
        js('advanceReminders(state,108);advanceWindowClock(state,108);setSpeed(1);advanceClock(2.2);updateUI(true);setSpeed(0)')
        assert js('state.guidance.call.key') == call['key']
        assert card.locator('[data-call=mute]').is_hidden()
        gear.tap()
        card.locator('[data-call=mute]').tap()
        assert js('state.guidance.muted') == ['first']
        page.locator('[data-panel=help]').tap()
        page.locator('#win-help [data-fold=guidance] summary').tap()
        page.locator('#win-help [data-call=restore]').tap()
        assert js('!state.guidance.muted.length && state.guidance.level===0')
        page.locator('#win-help .title [data-action=close]').first.tap()

        # A bank call can pre-empt the quiet period. Neither a reload nor the second tab rebooks it.
        js("book(state,-foundingCash-45,'Miete','service');setSpeed(1);advanceClock(2.1);updateUI(true);setSpeed(0)")
        # Replay an old save past the end of the cash lines and keep the same spoken words in both tabs.
        js("state.guidance.call.line=officeLines.cash.length;officeCard.check=-1;updateUI(true)")
        words = card.locator('.call-heading p').inner_text()
        assert any(line in words for line in js('officeLines.cash'))
        assert any(step in words for step in js('officeProposals.cash'))
        debt = js('state.guidance.call')
        assert debt['topic'] == 'cash' and js('state.hilde.called')
        gear.tap()
        assert options.locator('button:visible').all_text_contents() == ['Hinweise anpassen']
        assert gear.evaluate('el=>buttonHelp(el)') == 'Lege fest, wann Hilde sich melden soll.'
        gear.tap()
        assert js("saveLocal('resume')")
        page.reload()
        page.wait_for_function('hasControl && !games.open && !officeCard.hidden')
        assert js('state.guidance.call') == debt
        assert card.locator('.call-heading p').inner_text() == words
        other = context.new_page()
        other.goto(url)
        other.locator(f'#gameList [data-game="{slot}"]').click()
        other.wait_for_function('hasControl && !games.open && !officeCard.hidden')
        assert other.evaluate('state.guidance.call') == debt
        assert other.locator('#officeCall .call-heading p').inner_text() == words
        assert js('!hasControl && !saveLocal("resume")')
        js("officeCard.querySelector('[data-call=read]')?.click()")
        assert other.evaluate('state.guidance.call') == debt
        other.locator('#officeCall [data-call=read]').click()
        assert other.evaluate("state.guidance.history.filter(n=>n.topic==='cash').length===1 && state.money===-45")

        # A new company in this tab gets a fresh welcome. The original slot keeps its own history.
        found_workshop(other, company='Zweitwerk', layout=2)
        assert other.evaluate('gameId') != slot
        assert other.evaluate('state.guidance.welcome && !state.guidance.history.length && state.money===foundingCash')
        other.evaluate('advanceWindowClock(state,90);setSpeed(1);advanceClock(2.2);updateUI(true);setSpeed(0)')
        other.locator('#officeCall .title [data-call=close]').tap()
        assert other.evaluate("officeCard.hidden && state.guidance.history[0].topic==='first' && state.money===foundingCash")
        other.locator('#gameMenu').click()
        other.locator(f'#gameList [data-game="{slot}"]').click()
        other.wait_for_function('hasControl && !games.open')
        assert other.evaluate('gameId') == slot
        assert other.evaluate("state.guidance.history.filter(n=>n.topic==='cash').length===1 && state.money===-45")
        check_desktop(browser, errors)
        check_reading_time(browser, errors)
        check_deadlines(browser, errors, touch=False)
        check_deadlines(browser, errors, touch=True)
        check_book_advice(browser, errors, touch=False)
        check_book_advice(browser, errors, touch=True)
        assert not errors, errors[:2]
        print(engine.name, 'non-modal calls, seven languages, settings, reload, handover OK', flush=True)


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
