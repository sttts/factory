"""Check the notification stack, wall-clock expiry and the actions that clear live alarms."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company, playback, press, select_language


game = Path(__file__).resolve().parents[1] / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')


def check_action_column(stack):
    # A release has one dedicated link and the same painted action as every other memo.
    assert stack.evaluate("""shelf=>{
        const memo=shelf.querySelector('.notice:has([data-action="prepare:1"])')
        const face=getComputedStyle(memo)
        const label=memo.querySelector('.notice-link')
        const height=label.offsetHeight
        const arrow=el=>getComputedStyle(el,'::after').content.includes('↗')
        const edge=memo.getBoundingClientRect().right-parseFloat(face.borderRightWidth)-parseFloat(face.paddingRight)
        const alerts=[...shelf.querySelectorAll('.alarm .alarm-action')]
        const extras=memo.parentElement.querySelectorAll('button:not(.clear-notice)')
        const aligned=el=>Math.abs(el.getBoundingClientRect().right-edge)<1
        const rows=[...shelf.children]
        return height>0 && height<=28 && alerts.length>=2 && extras.length===1 && extras[0]===label &&
          !shelf.querySelector('.launch-card') && memo.querySelector('img') && label.dataset.caption==='Ansehen' &&
          rows.every(el=>el.offsetHeight===47) && (shelf.clientHeight-2)%52===0 &&
          arrow(label)&&alerts.every(el=>el.offsetHeight===height&&aligned(el)&&arrow(el)===!!el.dataset.panel)
    }""")


def check_celebrations(page):
    js = page.evaluate
    shelf = page.locator('#notifications')
    story = shelf.locator('.notice[data-view^="moment:"]')
    entry = page.locator('#win-archive .celebration').first

    def open_journal():
        page.locator('#desk-paper').tap()
        page.locator('[data-destination=archive]').tap()

    # One real shipment earns a lead, the thousandth sale and the first label at the same instant.
    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity,9)
        const s=state
        s.totalSales=995
        setHouseMark(s,9)
        careerPack(s,s.job,s.workers[4])
        openPanel('lab')
        updateUI(true)
    }""")
    search = page.locator('#win-lab input[type=search]')
    search.fill('Holz')
    assert js("""()=>{
        const before=JSON.stringify(camera),focus=document.activeElement,win=panels.lastElementChild
        const s=state
        s.delivered=s.job.qty
        dispatch(s)
        updateUI(true)
        return focus===document.activeElement&&focus.value==='Holz'&&win===panels.lastElementChild&&
            JSON.stringify(camera)===before&&!speed&&s.accounts.length===1&&s.accounts[0].amount===324
    }""")
    assert story.count() == 1 and '1.000 und Platz eins' in story.inner_text()
    assert not shelf.locator('[data-panel=career],[data-panel=cash]').count()
    assert not story.locator('..').locator('button').count()
    js("panels.replaceChildren();updateUI(true)")
    open_journal()
    assert entry.locator('p').count() == 4
    assert all(t in entry.inner_text() for t in ('Marktführer', 'Verkaufsstück', 'Eigenmarke', '324 M', 'Dez 1950'))
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        assert ('Platz eins' in story.inner_text()) == (code == 'de')
        assert ('Schnittholz' in entry.inner_text()) == (code == 'de')
        assert story.locator('span').text_content() == entry.locator('h3').text_content()

        # Check the two available lines. Firefox reports ink above a single line for some CJK fonts.
        assert story.locator('span').evaluate('el=>el.scrollHeight<=2*parseFloat(getComputedStyle(el).lineHeight)+1')
        assert entry.evaluate('el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll("button")].every(b=>buttonHelp(b))')
    entry.locator('[data-action="panel:career"]').tap()
    assert page.locator('#win-career [data-fold=keepsake-brand]').count()
    page.locator('#win-career [data-action=close]').first.tap()
    assert entry.is_visible()
    entry.locator('[data-action="panel:cash"]').tap()
    assert page.locator('#win-cash').is_visible()
    js("panels.replaceChildren();state=deserialize(serialize(state));updateUI(true)")
    assert not story.count()
    open_journal()
    assert entry.locator('p').count() == 4

    # Six acquisitions and a title must not hide the rest of the map after closing the desk.
    js("""()=>{
        panels.replaceChildren()
        const s=state
        s.money=100000
        s.time+=step
        tradeShares(s,plantAt(s,1),51)
        s.time+=step
        for(let i=2;i<=magnateGoal;i++) tradeShares(s,plantAt(s,i),51)
        updateUI(true)
    }""")
    acquisitions = story.filter(has_text='6 neue Mehrheiten')
    assert acquisitions.count() == 1 and page.locator('#nextNotice').is_visible()
    assert shelf.evaluate('el=>el.clientHeight===54')
    open_journal()
    assert 'Factory Tycoon' in entry.inner_text()
    assert all(firm in entry.inner_text() for firm in js('state.network.plants.slice(1,7).map(p=>siteFor(p).name)'))
    entry.locator('[data-action="panel:exchange"]').tap()
    assert page.locator('#win-exchange').is_visible()

    # The bonus arrives immediately. The first 24 goods have their own open invoice.
    page.set_viewport_size({'width': 1366, 'height': 800})
    js("""()=>{
        panels.replaceChildren()
        state=startShift(state.identity)
        const s=state
        s.delivered=24
        holidayDelivery(s)
        updateUI(true)
    }""")
    bonus = shelf.locator('div.notice').filter(has_text='32 M')
    invoice = shelf.locator('[data-view^="receivable:"]')
    assert '32 M' in bonus.inner_text() and '72 M' in invoice.inner_text()
    assert js("""()=>{
        const s=deserialize(serialize(state)),a=s.achievements
        return s.money===foundingCash+32 && a.premium.amount===32 && a.invoice.amount===72 &&
          a.invoice.qty===24 && !a.receipt && s.accounts.length===1 && s.accounts[0].instalment &&
          s.ledger.filter(l=>l.amount===32).length===1
    }""")
    page.clock.fast_forward(16000)
    assert not bonus.count() and invoice.count()==1

    # A late final collection cannot charge the already-paid 24 units a second time.
    js("""()=>{
        const s=state
        s.time=MONTH
        monthEnd(s)
        s.job.due=0
        openPanel('estimate')
        updateUI(true)
    }""")
    estimate = page.locator('#win-estimate')
    estimate.locator('[data-fold=dates-0] > summary').tap()
    assert '−58 M' in estimate.locator('[data-fold=dates-0]').inner_text()
    js("""()=>{
        const s=state
        s.delivered=s.job.qty
        dispatch(s)
        state=deserialize(serialize(s))
        updateUI(true)
    }""")
    assert '+230 M' in invoice.inner_text()
    assert '72 M · Zahlung erhalten' in estimate.inner_text() and '230 M · Jan 1951' in estimate.inner_text()
    estimate.locator('.title [data-action=close]').first.tap()
    page.locator('[data-deal=cash]').tap()
    receipt = page.locator('#win-account .receipt-cards')
    assert 'Restzahlung' in receipt.inner_text() and js('flowAmount(230,true)') in receipt.inner_text()
    assert 'Verzugsabzug von 58 M berücksichtigt' in receipt.inner_text()
    page.locator('#win-account .title [data-action=close]').first.tap()
    js("state.time=2*MONTH;monthEnd(state);updateUI(true)")
    assert js("state.settlements.rows[0].proceeds===30200 && state.settlements.rows[0].penalty===5800")
    assert '+230 M eingegangen' in shelf.locator('[data-view=settled]').inner_text()

    # A separate cash sale combines the invoice and receipt without leaving a receivable.
    js("""()=>{
        const s=state=startShift(state.identity)
        s.job.spot=true
        s.delivered=s.job.qty
        dispatch(s)
        announce(s,'Serienreif','success','lab','launch:1')
        disaster(s,'Lieferantenpleite')
        updateUI(true)
    }""")
    release = shelf.locator('.notice:has([data-action="prepare:1"])')
    assert not shelf.locator('[data-view^="receivable:"]').count()
    assert 'Geliefert und bezahlt' in story.inner_text()
    assert js("notificationShelf.firstElementChild.dataset.event==='supplier'")
    assert release.is_visible()
    open_journal()
    assert 'Erste Rechnung beglichen' in entry.inner_text() and 'Keksfabrik Krümel' in entry.inner_text()
    entry.locator('[data-action="panel:account"]').click()
    assert page.locator('#win-account .scene-receipt').is_visible()
    page.clock.fast_forward(16000)
    assert not story.count() and not bonus.count() and release.count() == 1
    assert js("""()=>{
        const s=deserialize(serialize(state)),a=s.achievements
        return s.money===foundingCash+360&&!a.premium&&a.invoice.amount===360&&a.receipt.amount===360&&
          a.invoice.time===a.receipt.time&&s.ledger.filter(l=>l.amount===360).length===1&&
          s.messages.some(m=>m.text.includes('sofort bezahlt'))&&['invoice','receipt'].every(k=>s.noticeBoard.some(n=>n.key===k))
    }""")

    # Tapping an audit text focuses the fence without opening the report. The adjacent link opens it.
    page.set_viewport_size({'width': 390, 'height': 844})
    js("""panels.replaceChildren();state=startShift(state.identity);
        state.checks=[{authority:'Gewerbeaufsicht',due:3,answered:true}];updateUI(true)""")
    audit = shelf.locator('[data-event^="audit:"]')
    audit_text = audit.locator('[role=button]')
    audit_text.tap()
    assert js('!panels.childElementCount&&camera.zoom===1.4')
    audit.locator('.alarm-action').tap()
    assert page.locator('#win-audit').is_visible()
    audit_text.tap()
    assert page.locator('#win-audit').is_visible() and audit.is_visible()
    page.locator('#win-audit [data-action=close]').first.tap()
    assert audit.is_visible() and not page.locator('#win-audit').count()


def remaining(card):
    bar = card.locator('[role=progressbar]')
    assert bar.get_attribute('aria-label') == 'Restzeit'
    return float(bar.get_attribute('aria-valuenow')), bar.get_attribute('aria-valuetext')


def double_speed(card):
    # Read both clocks in one frame so the simulation cannot advance between the speed change and the assertion.
    return card.evaluate("""row=>{
        setSpeed(2)
        updateUI(true)
        const bar=row.querySelector('[role=progressbar]')
        const timing=[bar.getAttribute('aria-valuenow'),bar.getAttribute('aria-valuetext'),row.innerText]
        setSpeed(0)
        updateUI(true)
        return timing
    }""")


def check_pond_notice(page, touch=False):
    js = page.evaluate
    page.set_viewport_size({'width': 320, 'height': 568} if touch else {'width': 1366, 'height': 768})
    shelf = page.locator('#notifications')
    card = shelf.locator('[data-event="appeal:8"]')
    reminder = card.locator('.pond-reminder')
    panel = page.locator('#win-mayor')

    # Only the incoming letter pulses. A UI refresh must preserve the animation and game speed.
    def receive(motion):
        page.emulate_media(reduced_motion=motion)
        page.wait_for_function('reduce=>reducedDeals.matches===reduce', arg=motion == 'reduce')
        assert js("""animate=>{
            panels.replaceChildren()
            setHints('off')
            const s=state=startShift(state.identity)
            s.network.holiday='verpasst'
            s.job.due=20
            s.month=7
            s.time=7*MONTH
            updateUI(true)
            s.month=8
            s.time=8*MONTH
            setSpeed(2)
            mayorMonth(s)
            updateUI(true)
            const icon=$('.pond-alarm canvas'),pulse=icon.getAnimations()[0],running=speed===2
            setSpeed(0)
            updateUI(true)
            return running&&!panels.childElementCount&&!!pulse===animate&&icon.getAnimations()[0]===pulse
        }""", motion == 'no-preference')

    receive('no-preference')
    assert remaining(card)[0] == 100 and not reminder.count()
    assert card.get_attribute('data-level') == 'warning'
    press(card.locator('[data-panel=mayor]'), touch=touch)
    js('state.month=9;state.time=285-.01;updateUI(true)')
    assert remaining(card)[0] > 25 and not reminder.count()

    # Cross the boundary with an open town hall. Keep the card, action and list order.
    assert card.evaluate("""card=>{
        const rows=[...notificationShelf.children],link=card.querySelector('button')
        state.time=285
        updateUI(true)
        return rows.length===notificationShelf.childElementCount&&rows.every((r,i)=>r===notificationShelf.children[i])&&
            link===card.querySelector('button')&&card.querySelector('.alert-icon').getBoundingClientRect().right<=
                card.querySelector('div').getBoundingClientRect().left
    }""")
    assert remaining(card)[0] == 25 and reminder.locator('.official').is_visible()
    assert 'inzwischen grün' in reminder.inner_text()
    if touch:
        assert js("notificationShelf.getBoundingClientRect().bottom<$('#win-mayor').getBoundingClientRect().top")
        assert shelf.evaluate("s=>s.clientHeight===s.querySelector('.pond-alarm').offsetHeight+7")
        press(page.locator('#nextNotice'), touch=True)
        page.wait_for_function('notificationShelf.scrollTop>47&&notificationShelf.clientHeight===54')
        press(page.locator('#nextNotice'), touch=True)
        page.wait_for_function('notificationShelf.scrollTop<5&&notificationShelf.clientHeight>54')
    press(panel.locator('.title [data-action=close]').first, touch=touch)

    # Rebuild from the save, show the pond and answer in the same window.
    js("renderNotices(state,[]);state=deserialize(serialize(state));updateUI(true)")
    assert remaining(card)[0] == 25 and reminder.count() == 1
    assert not card.locator('canvas').evaluate('el=>el.getAnimations().length')
    press(card.locator('[data-panel=mayor]'), touch=touch)
    original = panel.element_handle()
    press(panel.locator('.appeal [data-action=pondFocus]'), touch=touch)
    page.wait_for_function('!sceneDirty && hits.some(h=>h.summary==="Fischsterben")')
    assert js("""()=>{
        const b=world.getBoundingClientRect(),[u,v]=iso(...bathingPond)
        return document.elementFromPoint(b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale)===world
    }""")
    assert original.is_visible() and not js('state.mayor.appeal.answer')
    action = 'appealGive' if touch else 'appealNo'
    press(panel.locator(f'[data-action="{action}:8"]'), touch=touch)
    assert js('state.mayor.appeal.answer') == (20 if touch else -1)
    assert not card.count() and original.is_visible()

    # A newer message and emergency keep their place when the reminder appears.
    receive('reduce')
    assert js("""()=>{
        announce(state,'Neue Meldung','info')
        updateUI(true)
        disaster(state,'Feuer')
        updateUI(true)
        const rows=[...notificationShelf.children]
        state.month=9
        state.time=285
        updateUI(true)
        return rows[0].matches('.urgent[data-event=incident]')&&rows[1].innerText.includes('Neue Meldung')&&
            rows[2].querySelector('.pond-reminder')&&rows.every((r,i)=>r===notificationShelf.children[i])
    }""")

    # The final appeal has a fresh countdown and the only action pays the exact shortfall.
    js("""() => {
        delete state.incident
        state.time=300;state.month=10
        for(const reply of state.mayor.appeal.replies) reply.paid=false
        mayorMonth(state)
        state.money=0
        state=deserialize(serialize(state))
        updateUI(true)
    }""")
    assert not card.count() and js('state.mayor.appeal.answer===-1')
    follow_up = shelf.locator('[data-event="appeal:8:follow-up"]')
    assert follow_up.get_attribute('data-level') == 'opportunity'
    assert remaining(follow_up)[0] == 100
    press(follow_up.locator('[data-panel=mayor]'), touch=touch)
    pay = panel.locator('[data-action="appealTopUp:8"]')
    assert pay.is_visible() and pay.is_disabled()
    assert not panel.locator('[data-action^="appealGive:"]').count()
    assert 'Nachfrage · +10 %' in panel.locator('.appeal').inner_text()
    assert js("""() => {
        const paid={...state.mayor.appeal,answer:townCauses.pond.cost}
        const {gap}=appealBalance(paid)
        return !appealChoices(state,paid,gap,'').includes('Nachfrage')
    }""")
    gap = js('appealBalance(state.mayor.appeal).gap')
    assert f'{gap} M' in pay.inner_text()
    js('gap=>{state.money=gap;updateUI(true)}', gap)
    press(pay, touch=touch)
    assert not follow_up.count() and not pay.count() and panel.is_visible()
    assert js('state.money===0&&state.mayor.appeal.aeration===300&&state.mayor.favor===49&&donationUntil(state)===13')
    press(panel.locator('.title [data-action=close]').first, touch=touch)

    # The school collection next summer remains an ordinary warning.
    js("state.time=600;state.month=20;mayorMonth(state);state.time+=45;state.month++;updateUI(true)")
    assert shelf.locator('[data-event="appeal:20"]').count() == 1 and not shelf.locator('.pond-alarm').count()


def check_notice_press(page, touch=False):
    js = page.evaluate
    fire = page.locator('#notifications [data-event=incident] .alarm-action')

    def during_press(button, change):
        button.evaluate("""b=>b.addEventListener('pointerdown',()=>{
            """ + change + """
            updateUI(true)
        },{once:true})""")
        (button.tap if touch else button.click)()

    # Two saved quotes expire as new mail arrives. The bank and the payment share the same button.
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        setHints('off')
        const s=state=startShift(state.identity,0,112350)
        s.money=33
        invoiceCustomer(s,{name:'Kunde',qty:30,product:0,price:3,due:2})
        s.time=MONTH-.001
        disaster(s,'Feuer')
        updateUI(true)
        s.skills.push(1)
        rememberOffer(s,0)
        rememberOffer(s,1)
        updateUI(true)
    }""")
    assert fire.get_attribute('data-panel') == 'bank' and js('state.money===30')
    incident = page.evaluate_handle('state.incident')
    during_press(fire, 'tick(state,step/secondsPerDay,true)')
    assert js('state.month===1&&!state.accounts.length&&state.money===99&&!panels.childElementCount')
    assert js('previous=>state.incident===previous', incident) and '55 M' in fire.inner_text()

    # Even on a stationary button, a different price or incident needs a new gesture.
    during_press(fire, 'state.incident.cost=40')
    assert js('state.money===99') and '40 M' in fire.inner_text()
    during_press(fire, 'state.incident={...state.incident}')
    assert js('previous=>state.incident&&state.incident!==previous&&state.money===99', incident)

    # Losing the funds does not turn an attempted payment into a visit to the bank.
    during_press(fire, 'state.money=30')
    assert fire.get_attribute('data-panel') == 'bank' and js('!panels.childElementCount')
    during_press(fire, "book(state,69,'Kunde','sale')")
    assert js('state.money===99&&!panels.childElementCount')

    # A fresh press survives a countdown refresh and pays for the same incident exactly once.
    during_press(fire, 'state.time++')
    assert js('!state.incident&&state.money===59')

    # A newly inserted alarm may occupy the bank shortcut's original screen position.
    js("state=startShift(state.identity);state.money=-3;updateUI(true)")
    during_press(page.locator('#notifications [data-event=debit] .alarm-action'), "disaster(state,'Lieferantenpleite')")
    assert js('!panels.childElementCount')
    supplier = page.locator('#notifications [data-event=supplier] .alarm-action')
    (supplier.tap if touch else supplier.click)()
    assert page.locator('#win-market').is_visible()


def check_map_notices(page, touch=False):
    js = page.evaluate
    page.set_viewport_size({'width': 390, 'height': 844} if touch else {'width': 1366, 'height': 768})
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity,0,112350)
        s.time=2
        s.skills.push(1)
        rememberOffer(s,0)
        rememberOffer(s,1)
        updateUI(true)
    }""")
    press(page.locator('#desk-production'), touch=touch)
    press(page.locator('[data-destination=fleet]'), touch=touch)
    press(page.locator('[data-action=freightMap]'), touch=touch)
    page.wait_for_function("!sceneDirty && notificationShelf.inert && !!$('#win-fleet')")

    # Use physical coordinates. An inert control has no click handler and does not receive focus.
    cue = page.locator('#fleetCue')
    exit_key = page.locator('#win-fleet .title [data-action=close]')

    def tap(x, y):
        (page.touchscreen.tap if touch else page.mouse.click)(x, y)

    for selector in ('#desk-crew', '#counter', '#account'):
        rect = page.locator(selector).bounding_box()
        tap(rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] / 2)
        assert cue.is_visible() and cue.inner_text() == 'Erst Werksverkehr schließen.', selector
        assert cue.bounding_box()['y'] + cue.bounding_box()['height'] < exit_key.bounding_box()['y']
        assert js("deskMenu.hidden && panels.childElementCount===1 && !speed")
        toggle = page.locator('#playMenuButton')
        press(toggle, touch=touch)
        assert cue.is_hidden()
        press(toggle, touch=touch)

    # Put an actual neighbouring plant behind each target, then press the screen coordinate.
    def hit(selector, gap=False):
        x, y = js("""([selector,gap])=>{
            const r=$(selector).getBoundingClientRect(),map=world.getBoundingClientRect()
            const x=r.left+r.width/2,y=gap?r.bottom+2:r.top+r.height/2
            const site=hits.find(h=>h.id==='site:1')
            const [u,v]=screenToMap(x-map.left,y-map.top)
            camera.u+=site.u+site.w/2-u
            camera.v+=site.v+site.h/2-v
            projectCamera()
            render(state)
            if(mapHit(...screenToMap(x-map.left,y-map.top))?.id!=='site:1') throw Error('Plant out of reach')
            return [x,y]
        }""", [selector, gap])
        if not touch and not gap:
            page.mouse.move(x, y)
            page.wait_for_function("!sceneDirty && $('#tip').hidden && pointer.x<0")
        tap(x, y)
        assert page.locator('#win-plant').is_visible() == gap, (selector, gap)
        assert cue.is_visible() != gap, (selector, gap)
        if not gap:
            assert js("!keyboardStation && $('#tip').hidden"), selector

    # Neither a visible inactive message nor its pager may dispatch a tap to the map.
    first = '#notifications > :first-child'
    hit(first + ' .notice-link')
    hit(first + ' .clear-notice')
    if touch:
        assert page.locator('#nextNotice').is_visible()
        hit('#nextNotice')
    assert js("panels.childElementCount===1 && notificationShelf.childElementCount===2"), js("notificationShelf.innerText")

    # The gap between rows (below the single visible row on phones) is still map space.
    hit(first, gap=True)
    press(page.locator('#win-plant .title [data-action=close]'), touch=touch)
    press(exit_key, touch=touch)
    assert not js("notificationShelf.inert || $('footer').inert || $('#desk-crew').closest('[inert]')")
    press(page.locator(first + ' .notice-link'), touch=touch)
    assert page.locator('#win-product').is_visible()
    press(page.locator('#win-product .title [data-action=close]'), touch=touch)

    # Running and pausing the clock must not close Transport or reinstate the locked shortcuts.
    fleet = page.locator('[data-action=freightMap]')
    press(fleet, touch=touch)
    for speed in (2, 0):
        playback(page, speed, touch=touch)
        assert js("speed") == speed and exit_key.is_visible() and js("notificationShelf.inert")
    press(exit_key, touch=touch)
    assert exit_key.is_visible() and not js("toolView || notificationShelf.inert")
    press(exit_key, touch=touch)
    assert exit_key.is_hidden() and not js("toolView || notificationShelf.inert")


def check_payments(page):
    js = page.evaluate
    shelf = page.locator('#notifications')
    invoice = shelf.locator('[data-view^="receivable:"]')
    paid = shelf.locator('[data-view=settled]')

    # Freight leaves immediately. The invoice stays until the customer pays, even while paused.
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity,1)
        s.time=9
        s.delivered=s.job.qty
        dispatch(s)
        updateUI(true)
    }""")
    assert invoice.get_attribute('data-level') == 'info' and not invoice.locator('button').count()
    assert '84 × Werkzeugkästen ausgeliefert' in invoice.inner_text()
    assert '+361 M in 0:42 · Handel Klein & Menge' in invoice.inner_text()
    assert js('state.money===foundingCash-3') and not paid.count()
    page.clock.fast_forward(16000)
    assert remaining(invoice) == (100, '0:42')
    invoice.hover()
    js("state.time=19.5;openPanel('account');updateUI(true)")
    assert remaining(invoice) == (50, '0:21')
    assert invoice.locator('.notice-time').evaluate('bar=>bar.offsetHeight===3&&bar.parentElement.offsetHeight===47')
    js("panels.replaceChildren();state=deserialize(serialize(state));updateUI(true)")
    assert remaining(invoice) == (50, '0:21')
    percent, timer, text = double_speed(invoice)
    assert (percent, timer) == ('50', '0:11') and timer in text
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        label = invoice.inner_text()
        assert ('ausgeliefert' in label) == (code == 'de') and '361' in label and '0:21' in label

    # Only the actual booking earns a green receipt with a finite reading time.
    page.set_viewport_size({'width': 390, 'height': 844})
    page.mouse.move(1, 1)
    page.clock.pause_at(js('Date.now()/1000') + 2)
    js("state.time=MONTH;monthEnd(state);updateUI(true)")

    # The receipt is newest. It starts the clock after freight left the till below 300 M.
    assert js("!careerDone(state,'reserve') && reserveStatus(state).since===MONTH")
    assert paid.evaluate('row=>row.parentElement===notificationShelf.firstElementChild')
    page.wait_for_function('notificationShelf.scrollTop===0')
    assert not invoice.count() and paid.get_attribute('data-level') == 'success'
    assert '+361 M eingegangen' in paid.inner_text() and 'Handel Klein & Menge hat bezahlt.' in paid.inner_text()
    assert not paid.locator('button,[role=progressbar]').count()
    page.clock.fast_forward(14000)
    assert paid.count()
    page.clock.fast_forward(2000)
    assert not paid.count()
    page.clock.resume()
    js("state=deserialize(serialize(state));updateUI(true)")
    assert not invoice.count() and not paid.count()

    # Only three uninterrupted months earn a new green receipt. A reload must not replay it.
    assert js("""()=>{
        const s=state
        for(let i=0;i<2;i++) {
            s.time+=MONTH
            monthEnd(s)
        }
        s.time=4*MONTH-.01
        checkChapters(s)
        if(careerDone(s,'reserve')) return false
        s.time=4*MONTH
        monthEnd(s)
        updateUI(true)
        const row=notificationShelf.firstElementChild
        return s.achievements.reserve.time===4*MONTH&&row.key.endsWith(':career:reserve')&&
          row.firstElementChild.dataset.level==='success'
    }""")
    js("state=deserialize(serialize(state));updateUI(true)")
    assert js("careerDone(state,'reserve')&&![...notificationShelf.children].some(el=>el.key.endsWith(':career:reserve'))")

    # Two side-line sales fall due before a delayed legacy invoice. Never sum across different due dates.
    page.set_viewport_size({'width': 1366, 'height': 820})
    js("""()=>{
        const s=state=startShift(state.identity,1)
        s.crisis=2
        s.time=6
        s.delivered=s.job.qty
        dispatch(s)
        delete s.accounts[0].qty
        delete s.accounts[0].since
        s.crisis=0
        for(const qty of [24,10]) {
            s.time+=4
            s.freight=[{customer:'Blecher',line:1,elapsed:0,product:0,qty,price:3,due:2}]
            handlePickups(s,9)
        }
        state=deserialize(serialize(s))
        updateUI(true)
    }""")
    assert invoice.count() == 1 and '3 Rechnungen offen' in invoice.inner_text()
    assert '+102 M in 0:32' in invoice.inner_text() and remaining(invoice) == (80, '0:32')
    tile = page.locator('[data-deal=cash]')
    assert '2 Eingänge' in invoice.inner_text() and '2 Eingänge' in tile.inner_text()
    tile.click()
    receipts = page.locator('#win-account .receipt-cards')
    assert '2 Eingänge' in receipts.inner_text() and js('flowAmount(102,true)') in receipts.inner_text()
    receipts.locator('summary').click()
    assert receipts.locator('[data-receipt] strong').all_inner_texts() == js('[72,30,361].map(n=>flowAmount(n,true))')
    page.locator('#win-account .title [data-action=close]').first.click()
    js("state.time=MONTH;monthEnd(state);updateUI(true)")
    assert '+102 M eingegangen' in paid.inner_text() and '2 Rechnungen bezahlt' in paid.inner_text()
    assert 'Zahlung ausstehend' in invoice.inner_text() and '+361 M in 1:00' in invoice.inner_text()
    invoice.click()
    assert not invoice.count() and js('state.accounts.length===1')
    js("state.time=2*MONTH;monthEnd(state);updateUI(true)")
    assert not invoice.count() and '+361 M eingegangen' in paid.inner_text()


def check_deadlines(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 820})
    shelf = page.locator('#notifications')
    offer = shelf.locator('.notice:has([data-action="reviewOffer:0"])')
    inspection = shelf.locator('[data-event^="audit:"]')
    fire = shelf.locator('[data-event=incident]')

    # Three independent clocks share the same lower edge. The quote expires before delivery is due.
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity)
        audit(s,'Gewerbeaufsicht')
        acceptInspection(s)
        updateUI(true)
        s.time=6
        disaster(s,'Feuer')
        updateUI(true)
        s.time=12
        rememberOffer(s,0)
        updateUI(true)
    }""")
    assert offer.get_attribute('data-level') == 'opportunity'
    assert inspection.get_attribute('data-level') == 'warning'
    assert fire.get_attribute('data-level') == 'critical'
    page.clock.fast_forward(65000)
    assert remaining(offer) == (60, '0:36')
    assert remaining(inspection) == (80, '1:36')
    assert remaining(fire) == (75, '0:36')
    assert shelf.evaluate("""el=>[...el.querySelectorAll('[role=progressbar]')].every(bar=>{
        const bounds=bar.getBoundingClientRect(),row=bar.parentElement.getBoundingClientRect()
        const label=bar.parentElement.querySelector('span').getBoundingClientRect()
        return row.height===47&&bounds.height===3&&bounds.width>row.width*.9&&
          row.bottom-bounds.bottom===4&&bounds.top>label.bottom
    })""")
    link = offer.locator('button')
    link.hover()
    js('state.time=18;updateUI(true)')
    assert remaining(offer) == (40, '0:24')
    assert remaining(fire) == (50, '0:24')
    assert js("notificationShelf.firstElementChild.item.offerId===0")
    link.click()
    assert page.locator('#win-product').is_visible() and offer.count()
    page.locator('#win-product .title [data-action=close]').click()
    js('state=deserialize(serialize(state));updateUI(true)')
    assert remaining(offer) == (40, '0:24')
    assert remaining(inspection) == (70, '1:24')
    assert remaining(fire) == (50, '0:24')
    js('selectOrder(state,state.contracts[0]);updateUI(true)')
    assert not offer.count() and js('state.orderQueue.length===1')

    # Hover cannot extend a market price. A deadline turns red without restarting or moving the bar.
    js("""()=>{
        const s=state=startShift(state.identity)
        audit(s,'Gewerbeaufsicht')
        acceptInspection(s)
        rememberOffer(s,0)
        s.time=MONTH-1
        updateUI(true)
    }""")
    link.hover()
    assert remaining(offer) == (3.4, '0:02')
    js('state.time=MONTH;monthEnd(state);updateUI(true)')
    assert not offer.count() and js('!!savedProposal(state,0)&&proposalChanged(state,0)')
    assert inspection.get_attribute('data-level') == 'critical' and remaining(inspection) == (50, '1:00')
    js('rememberOffer(state,0);updateUI(true)')
    assert remaining(offer) == (100, '1:00')
    js('forgetOffer(state,0);updateUI(true)')
    assert not offer.count()

    # A shop-floor suggestion spans a year. A reload must preserve its remaining window, not replay a toast.
    patent = shelf.locator('.notice:has([data-panel=patents])')
    js("""()=>{
        const s=state=startShift(state.identity)
        recordPatentWork(s,'press',s.workers[0],0)
        patentSuggestion(s)
        updateUI(true)
    }""")
    page.clock.fast_forward(65000)
    assert remaining(patent) == (100, '12:00')
    js('state.month=6;state.time=6*MONTH;state=deserialize(serialize(state));updateUI(true)')
    assert remaining(patent) == (50, '6:00')
    assert double_speed(patent)[:2] == ['50', '3:00']
    js('changeLawyers(state,1);filePatent(state,"mpress");updateUI(true)')
    assert not patent.count() and js('state.patents.cases.mpress.filed===6')


def check_application_mail(page, touch=False):
    js = page.evaluate
    win = page.locator('#win-hire')
    replies = page.locator('#notifications .memo:has([data-candidate])')
    digest = page.locator('#notifications .memo:has([data-panel=hire]):not(:has([data-candidate]))')
    serial, name = js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        setHints('off')
        const s=state=startShift(state.identity)

        // Receive the opening truck before the month jump so its notice can't move the digest off the pointer.
        while(s.purchase&&s.time<MONTH-1) tick(s,step/secondsPerDay)
        s.applicants=[]
        advertiseJob(s,'Transport')
        advertiseJob(s,'Verpackung')
        s.time=MONTH
        monthEnd(s)
        updateUI(true)
        const w=s.applicants.at(-1)
        return [w.serial,w.name]
    }""")
    assert js('!state.purchase')
    assert replies.count() == 2 and digest.count() == 1
    assert replies.locator('.clear-notice:visible').count() == 2
    assert digest.locator('.clear-notice:visible').count() == 1
    assert digest.locator('span').inner_text().replace('\u00ad', '') == '3 neue Initiativbewerbungen'
    assert digest.locator('.notice-link i').inner_text() == 'Öffnen'
    assert replies.first.locator('.notice-link i').inner_text() == 'Bewerbung'
    assert replies.first.locator('strong').inner_text() == 'Verpackung'
    assert name in replies.first.inner_text() and remaining(replies.first) == (100, '1:00')
    assert replies.first.locator('[data-level=opportunity] small svg').count() == js('state.applicants.at(-1).ability')
    if touch:
        # A tap on the text has the same destination as the purple shortcut.
        replies.first.locator('strong').tap()
        assert win.locator('.letter:focus').get_attribute('data-candidate') == str(serial)
        for width in (390, 360, 320):
            page.set_viewport_size({'width': width, 'height': 820})
            page.wait_for_function('camera.width===innerWidth')
            for code in ('de', 'fr', 'en', 'it', 'es', 'ja', 'zh'):
                js("code=>{languageChoice=code;updateLanguage();updateUI(true)}", code)
                assert win.evaluate("""w=>{
                    const r=w.getBoundingClientRect(),body=w.querySelector('.content')
                    return r.left>=0 && r.right<=innerWidth && r.width>=innerWidth-18 &&
                      r.left<$('#tools').getBoundingClientRect().right && body.scrollWidth<=body.clientWidth+1 &&
                      !!w.querySelector('.reply-time [role=progressbar]')
                }"""), (width, code)
                assert page.locator('#notifications [data-panel=hire] i').evaluate_all("""labels=>labels.length===3 &&
                    labels.every(i=>i.textContent===tr(i.closest('[data-candidate]')?'Bewerbung':'Öffnen') &&
                      i.scrollWidth<=i.clientWidth+1)"""), (width, code)
                assert digest.locator('span').evaluate('el=>el.scrollHeight<=el.clientHeight+1'), (width, code)
                assert replies.first.evaluate("""card=>{
                    const rect=sel=>card.querySelector(sel).getBoundingClientRect()
                    return rect('strong').top>=rect('.notice').top && rect('small').bottom<rect('.notice-time').top &&
                      rect('strong').right<=rect('button').left && rect('strong').width>0 && !card.querySelector('time')
                }"""), (width, code)

                # Exercise the wider Linux fallback even when the local browser has Trebuchet MS.
                if width == 390 and code == 'fr':
                    assert replies.first.locator('.notice-link i').evaluate("""label=>{
                        label.style.letterSpacing='1.5px'
                        const fits=label.scrollWidth<=label.clientWidth+1
                        label.style.removeProperty('letter-spacing')
                        return fits
                    }""")
        js("languageChoice='de';updateLanguage()")
        win.locator(f'[data-candidate="{serial}"] [data-action^="hire:"]').tap()
        assert js('state.workers.at(-1).serial') == serial and replies.count() == 1
        assert win.is_visible()
        win.locator('.title [data-action=close]').tap()
        assert js("$('#tools button').contains(document.elementFromPoint(25,$('#tools').getBoundingClientRect().top+22))")
        page.set_viewport_size({'width': 390, 'height': 844})
        return

    # A digest arriving while paused keeps its full minute. No candidate can depart on a wall clock.
    page.mouse.move(2, 2)
    page.clock.fast_forward(61000)
    assert digest.count() == 1 and remaining(digest) == (100, '1:00')
    assert remaining(replies.first) == (100, '1:00') and js('state.applicants.length') == 5

    # Releasing pause while hovering must leave the digest held until the pointer moves away.
    digest.locator('button.notice-link').hover()
    assert digest.evaluate("card=>card.matches(':hover')")
    js('setSpeed(1);updateUI(true)')
    page.clock.fast_forward(61000)
    assert digest.count() == 1 and remaining(digest) == (100, '1:00')
    assert digest.evaluate("card=>card.matches(':hover')")
    digest.locator('.notice-link').click()
    assert win.locator('[data-fold=spontaneous][open] .letter:focus').count() == 1
    page.mouse.move(2, 2)
    page.clock.pause_at(js('Date.now()/1000') + 1)
    page.clock.fast_forward(30000)
    js('setSpeed(0);updateUI(true)')
    frozen = remaining(digest), remaining(replies.first)
    assert 40 < frozen[0][0] <= 50
    page.clock.fast_forward(90000)
    js('updateUI(true)')
    assert (remaining(digest), remaining(replies.first)) == frozen

    # Resume at a different speed without resetting the digest or scaling its reading time.
    js('setSpeed(2);updateUI(true)')
    page.clock.fast_forward(18000)
    js('updateUI(true)')
    assert 10 < remaining(digest)[0] <= 20
    page.clock.fast_forward(13000)
    js('setSpeed(0);updateUI(true)')
    assert not digest.count() and replies.count() == 2
    page.clock.resume()
    assert js('state.applicants.length') == 5

    # Dismiss one alert and shift indices. Only the remaining personal alert returns on reload.
    replies.last.locator('.clear-notice').click()
    assert replies.count() == 1 and js('state.applicants.length') == 5
    js("""()=>{
        state.applicants.shift()
        panels.replaceChildren()
        state.time=1.5*MONTH
        state=deserialize(serialize(state))
        openPanel('hire')
        $('#win-hire [data-fold=applications]').open=false
        updateUI(true)
    }""")
    assert replies.count() == 1 and not digest.count() and remaining(replies.first) == (50, '0:30')
    replies.first.locator('.notice-link').click()
    letter = win.locator('[data-fold=applications][open] .letter:focus')
    assert letter.get_attribute('data-candidate') == str(serial)
    assert letter.locator('.reply-time').text_content() == 'Antwortfrist'
    assert remaining(letter) == (50, '0:30')
    assert win.count() == 1
    replies.first.locator('span').hover()
    js('state.time=2*MONTH;monthEnd(state);updateUI(true)')
    assert not replies.count() and not win.locator('.reply-time').count()
    assert '30 Tage' not in win.locator('[data-fold=applications]').inner_text()
    assert name in win.locator('.withdrawn').filter(has_text=name).inner_text()
    assert not win.locator('.withdrawn button').count() and js('state.applicants.length') == 2
    win.locator('.title [data-action=close]').click()
    js("openPanel('hire')")
    assert not win.locator('.withdrawn').count()


def game_page(browser, errors, touch=False):
    viewport = {'width': 390, 'height': 844} if touch else {'width': 1366, 'height': 768}
    page = browser.new_page(viewport=viewport, locale='de-DE', has_touch=touch)
    page.set_default_timeout(6500)
    page.clock.install()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(game.as_uri(), timeout=30000)
    found_company(page)
    return page


def check_dismissal(page, touch=False):
    js = page.evaluate
    shelf = page.locator('#notifications')
    js("""()=>{
        setHints('off')
        setSpeed(0)
        panels.replaceChildren()
        state=startShift(state.identity,0,112350)
        state.time=2
        state.money=900
        announce(state,'Löhne · 20 M','info','cash')
        updateUI(true)
    }""")
    receipt = shelf.locator('.notice').filter(has_text='Löhne · 20 M')
    assert receipt.count() == 1 and not receipt.locator('button').count()
    if touch:
        receipt.tap()
    else:
        receipt.get_by_role('button', name='Schließen · Löhne · 20 M').press('Enter')
    assert not receipt.count() and js("state.messages.some(n=>n.text==='Löhne · 20 M')&&!panels.childElementCount")

    # A paid intervention is still available after collapsing it. The same deadline and quote apply.
    js("disaster(state,'Feuer');updateUI(true)")
    fire = shelf.locator('[data-event=incident]')
    button = fire.locator('.alarm-action')
    close = fire.locator('.clear-notice')
    balance = js('state.money')
    original = remaining(fire)
    press(close, touch=touch)
    assert 'collapsed-notice' in fire.get_attribute('class')
    assert not button.is_visible() and not close.is_visible()
    assert js("!!state.incident&&!panels.childElementCount") and js('state.money') == balance
    js('state.time+=2;updateUI(true)')
    later = remaining(fire)
    assert later[0] < original[0]
    reopen = fire.get_by_role('button', name='Öffnen · Feuer', exact=False)
    if touch:
        reopen.tap()
    else:
        assert reopen.evaluate('el=>el===document.activeElement')
        reopen.press('Space')
    assert button.is_visible() and close.is_visible() and remaining(fire) == later
    press(button, touch=touch)
    assert not fire.count() and js('state.money') == balance - 55

    # A new incident can take the same card slot before any frame has drawn the recovery.
    js("disaster(state,'Feuer');updateUI(true)")
    press(close, touch=touch)
    assert not button.is_visible()
    js("respondToIncident(state);disaster(state,'Wasserschaden');updateUI(true)")
    assert button.is_visible() and close.is_visible() and 'Wasserschaden' in fire.inner_text()
    balance = js('state.money')
    press(button, touch=touch)
    assert not fire.count() and js('state.money') == balance - 22

    # A fresh receipt and an actionable map jump have deliberately different click paths.
    js("""()=>{
        state.cart.stopped=true
        focusMap(...iso(45,34),.75,false)
        updateUI(true)
    }""")
    jam = shelf.locator('.notice.jam')
    target = jam.get_by_role('button', name='Auf der Karte zeigen · Durchgang blockiert')
    assert jam.count() == 1 and not jam.locator('.notice-link').count()
    assert jam.locator('..').locator('.clear-notice').is_visible()
    press(target, touch=touch)
    assert jam.is_visible() and js("""()=>{
        const row=notificationShelf.querySelector('.jam').parentElement
        return camera.zoom===1.4&&!panels.childElementCount&&String(row.point)===String(cartPoint(state,.4))
    }""")

    js("""()=>{
        state.cart.stopped=false
        announce(state,'Neu als Standard · Probe','success','lab','standards')
        updateUI(true)
    }""")
    standards = shelf.locator('.notice').filter(has_text='Neu als Standard · Probe')
    assert standards.get_attribute('data-level') == 'success' and not standards.locator('button').count()
    press(standards, touch=touch)
    assert not standards.count() and not jam.count()
    assert js("state.noticeBoard.some(n=>n.key==='standards')&&!panels.childElementCount")

    # A shortage and a machine failure share the slot, but each has its own action.
    js("""()=>{
        const s=state=startShift(state.identity,0,112350)
        s.time=2
        s.purchase=null
        s.money=900
        s.presses[0].state='Material fehlt'
        updateUI(true)
    }""")
    production = shelf.locator('[data-event=production]')
    production_action = production.locator('.alarm-action')
    assert production_action.get_attribute('data-action') == 'followGoal:market'
    press(production.locator('.clear-notice'), touch=touch)
    js('state.time+=1;updateUI(true)')
    assert not production_action.is_visible()
    js("""()=>{
        const s=state
        s.stock[0]=100
        s.feeder.qty=36
        Object.assign(s.presses[0],{health:0,state:'Defekt'})
        updateUI(true)
    }""")
    assert production_action.is_visible() and production_action.get_attribute('data-panel') == 'press0'
    press(production_action, touch=touch)
    assert page.locator('#win-press0').is_visible()


def check(engine):
    with engine.launch() as browser:
        errors = []
        page = game_page(browser, errors)
        js = page.evaluate
        js("""()=>{
            setHints('off')
            setSpeed(0)
            state=startShift(state.identity)
            panels.replaceChildren()
            state.money=900
            state.time=30
            state.research={id:1,remaining:1,months:2}
            monthEnd(state)
            state.checks=[{authority:'Gewerbeaufsicht',due:3,answered:true}]
            disaster(state,'Lieferantenpleite')
            updateUI(true)
        }""")
        stack = page.locator('#notifications')
        supplier = stack.locator('[data-event=supplier]')
        inspection = stack.locator('[data-event^="audit:"]')
        assert supplier.get_attribute('data-level') == 'critical'
        assert inspection.get_attribute('data-level') == 'warning'
        assert stack.locator('.notice:has([data-action="prepare:1"])').get_attribute('data-level') == 'opportunity'
        assert 'Löhne' in stack.inner_text() and '3 neue Initiativbewerbungen' in stack.inner_text().replace('\u00ad', '')

        check_action_column(stack)
        page.set_viewport_size({'width': 390, 'height': 844})
        js("openPanel('bank');updateUI(true)")
        check_action_column(stack)
        page.set_viewport_size({'width': 1366, 'height': 768})
        js("panels.replaceChildren();updateUI(true)")

        # Automatic placement leaves the notification column clear.
        js("openPanel('account');openPanel('bank');updateUI(true)")
        assert js("""()=>[...panels.querySelectorAll('.window:not(.stowed)')].every(win=>
            win.getBoundingClientRect().right<notificationShelf.getBoundingClientRect().left)""")
        title = page.locator('#win-bank .title').bounding_box()
        page.mouse.move(title['x'] + 60, title['y'] + 10)
        page.mouse.down()
        page.mouse.move(1320, 110)
        page.mouse.up()

        # A manual drag reaches the screen edge and keeps the title clickable above live notices.
        assert js("""()=>{
            const title=$('#win-bank .title'),r=title.getBoundingClientRect()
            const shelf=notificationShelf.getBoundingClientRect()
            const x=shelf.right-30,y=r.top+r.height/2
            return Math.abs($('#win-bank').getBoundingClientRect().right-world.parentElement.getBoundingClientRect().right)<1 &&
              y>shelf.top && y<shelf.bottom && title.contains(document.elementFromPoint(x,y))
        }""")
        dragged = page.locator('#win-bank .title').bounding_box()
        js("openPanel('exchange');openPanel('stats');openPanel('tax')")
        assert page.locator('#win-bank .title').bounding_box() == dragged
        assert page.locator('#windows .window:visible').count() == 4
        assert page.locator('#win-account').is_hidden() and page.locator('#win-tax .desk-nav').is_hidden()
        assert page.locator('#win-tax .title [data-action=close]').is_visible()

        # A portrait tablet can keep the full notification column by taking smaller steps.
        page.set_viewport_size({'width': 834, 'height': 1194})
        js("panels.replaceChildren();openPanel('account');openPanel('bank');openPanel('exchange');openPanel('crew');updateUI(true)")
        assert js("""()=>{
            const wins=[...panels.querySelectorAll('.window:not(.stowed)')]
            return !notificationShelf.classList.contains('compact') && wins.length===4 &&
              wins.every((w,i)=>w.offsetLeft+w.offsetWidth<notificationShelf.offsetLeft &&
                (!i||wins[i-1].offsetLeft>w.offsetLeft && wins[i-1].offsetTop<w.offsetTop))
        }""")

        # A compact notice above a tablet stack must not push the active window below the map.
        page.set_viewport_size({'width': 768, 'height': 650})
        js("openPanel('tax');openPanel('crew');updateUI(true)")
        assert js("""()=>{
            const rect=selector=>$(selector).getBoundingClientRect()
            const front=rect('#win-crew')
            return notificationShelf.classList.contains('compact') && rect('#notifications').bottom<front.top &&
              front.bottom<rect('.zoom').top && front.left>rect('#tools').right &&
              [...panels.querySelectorAll('.window:not(.stowed) .title')].every(title=>{
                const r=title.getBoundingClientRect()
                return title.contains(document.elementFromPoint(r.left+34,r.top+14))
              })
        }""")
        page.set_viewport_size({'width': 1366, 'height': 768})
        for _ in range(js('panels.children.length')):
            page.locator('#windows .window:last-child .title [data-action=close]').click()
        assert not page.locator('#windows .window').count()

        # A burst of freight updates must never replace a warning or add a card per pallet.
        js("""()=>{
            for(let i=1;i<=12;i++) announce(state,i+' Einheiten Weißblech angekommen.','info','market','receipt:0')
            disaster(state,'Lieferengpass')
            updateUI(true)
        }""")
        receipt = stack.locator('div.notice[data-level=info]').filter(has_text='Weißblech')
        assert receipt.count() == 1 and '12 Einheiten' in receipt.inner_text()
        assert js("state.messages.filter(m=>m.text.includes('Einheiten')).length===12")
        stack.locator('.memo:has(.notice-link[data-panel=hire]) .clear-notice').click()
        assert not stack.locator('.notice-link[data-panel=hire]').count() and not page.locator('#win-hire').count()
        assert js("""()=>[...notificationShelf.querySelectorAll('button:not([hidden])')].every(btn=>buttonHelp(btn))""")

        # Newest first even across urgency levels. Hover holds only this one card with the game paused.
        js("""()=>{
            announce(state,'Umbau abgeschlossen.','info','archive','remodel',undefined,[2,4,1.7])
            state.briefings??={count:0,bonuses:0,heard:[],next:0}
            briefingReceipt(state,{name:'Lotte Kurz',serial:6},'twenty')
            announce(state,'Monatsrekord beim Verpacken','success')
            announce(state,'Jahresendlotterie · Dein Los · № 39','info','kiosk')
            updateUI(true)
        }""")
        assert stack.locator(':scope > *').first.inner_text().startswith('Jahresendlotterie')
        assert not stack.locator('[data-panel=archive], [data-caption=Chronik]').count()
        assert not stack.locator('.memo:has([data-level=info],[data-level=success]) button').count()
        assert supplier.evaluate("""el=>{
            const box=el.getBoundingClientRect(),shelf=el.parentNode.getBoundingClientRect()
            return box.bottom<=shelf.bottom&&box.top>=shelf.top
        }""")
        lot = stack.locator('div.notice').filter(has_text='Jahresendlotterie')
        assert lot.locator('[role=button]').count() == 1
        assert '20 M Prämie erhalten' in stack.inner_text() and 'Schweben fällt auf.' in stack.inner_text()
        assert stack.locator('em').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        lot.hover()
        page.clock.fast_forward(11000)
        assert not receipt.count() and lot.count() and 'Monatsrekord' in stack.inner_text()
        assert 'Umbau abgeschlossen.' not in stack.inner_text() and 'Lotte Kurz' not in stack.inner_text()
        page.clock.fast_forward(5000)
        assert lot.count() and 'Monatsrekord' not in stack.inner_text()
        page.mouse.move(350, 350)
        page.clock.fast_forward(16000)
        assert not lot.count()
        release = stack.locator('.notice:has([data-action="prepare:1"])')
        warning = stack.locator('.notice[data-level=warning] [data-panel=market]')
        assert release.count() and inspection.count()
        page.clock.fast_forward(30000)
        assert inspection.count() and not release.count() and warning.count()
        assert not stack.locator('.notice[data-level=info]').count()
        warning.click()
        assert warning.count() and page.locator('#win-market').is_visible()
        page.locator('#win-market .title [data-action=close]').click()
        assert supplier.is_visible() and js('state.time===30')
        js("state.month++;updateUI(true)")
        assert inspection.get_attribute('data-level') == 'critical'
        supplier.locator('.alarm-action').click()
        assert supplier.is_visible() and page.locator('#win-market').is_visible()
        page.locator('#win-market [data-action="vendor:1"]').click()
        assert not supplier.count() and inspection.count()

        # A fresh load restores the unresolved task without replaying the entire history.
        js("""()=>{
            panels.replaceChildren()
            state.time=60
            state=deserialize(serialize(state))
            updateUI(true)
        }""")
        assert inspection.is_visible() and not release.count() and warning.count()
        assert not stack.locator('.notice[data-level=success]').count()
        assert not stack.locator('.notice[data-level=info]').count()
        js('state.shortage=0;updateUI(true)')
        assert not warning.count()
        assert not stack.locator('.memo').count()
        js("disaster(state,'Feuer');updateUI(true)")
        assert js("$('#alarmBand').dataset.event==='incident' && notificationShelf.querySelectorAll('.alarm').length===2")
        assert js("""()=>[...notificationShelf.querySelectorAll('.alarm .alarm-action')].every(b=>
            getComputedStyle(b,'::after').content.includes('↗')===!!b.dataset.panel)""")
        page.clock.fast_forward(65000)
        before = js('state.money')
        fire = stack.locator('[data-event=incident] [role=button]')
        js("focusMap(...iso(45,34),.75,false);render(state)")
        fire.click()
        assert js("!!state.incident&&camera.zoom===1.4&&!panels.childElementCount") and js('state.money') == before
        fire.press('Space')
        assert js('!speed&&!!state.incident') and js('state.money') == before
        stack.locator('[data-event=incident] .alarm-action').click()
        assert js('state.money') == before - 55 and not stack.locator('[data-event=incident]').count()
        assert inspection.count() and 'behoben' in stack.inner_text()

        # A phone still exposes every action without a stack covering the open window.
        page.set_viewport_size({'width': 390, 'height': 844})
        inspection.locator('.alarm-action').click()
        more = page.locator('#nextNotice')
        assert more.is_visible()
        assert js("notificationShelf.scrollTop>=47")
        assert js("notificationShelf.getBoundingClientRect().bottom<$('#win-audit').getBoundingClientRect().top")
        more.click()
        page.wait_for_function('notificationShelf.scrollTop<5')
        more.click()
        page.wait_for_function('notificationShelf.scrollTop>=47')
        page.locator('#win-audit [data-action="inspection:fence"]').click()
        assert js("floorPlan && protection(state)<3")
        page.locator('#planner [data-edit=order]').click()
        assert js('state.remodel && !floorPlan')
        js("while(state.remodel)tick(state);updateUI(true)")
        assert not inspection.count()
        done = stack.locator('.notice').filter(has_text='Umbau abgeschlossen.')
        assert done.get_attribute('data-level') == 'info' and not done.locator('button').count()
        assert done.locator('[role=button]').count() == 1
        js("state=startShift(state.identity);panels.replaceChildren();updateUI(true)")
        assert not stack.locator('.alarm').count() and 'behoben' not in stack.inner_text()
        check_deadlines(page)
        check_payments(page)
        check_application_mail(page)
        check_notice_press(page)
        check_map_notices(page)
        check_pond_notice(page)
        check_dismissal(page)
        page.close()
        phone = game_page(browser, errors, touch=True)
        check_application_mail(phone, touch=True)
        check_celebrations(phone)
        check_notice_press(phone, touch=True)
        check_map_notices(phone, touch=True)
        check_pond_notice(phone, touch=True)
        check_dismissal(phone, touch=True)
        assert not errors, errors[:2]
        print(engine.name, 'notifications OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
