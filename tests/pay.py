"""Exercise payroll decisions with mouse, keyboard and touch in the packaged game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, press


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


def check_application(browser):
    with browser.new_context(viewport={'width': 1280, 'height': 820}, locale='de-DE') as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game)
        found_company(page)
        js = page.evaluate
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity)
            state.workers.forEach((w,i)=>w.wage=i?3:2)
            Object.assign(state.applicants[0],{name:'Helga Kurz',wage:3.5})
            state.applicants[1].name='Max Kurz'
            openPanel('hire')
        }""")
        page.set_default_timeout(7000)
        plus = page.locator('#win-hire [data-action=newAdvert]')
        plus.click()
        page.locator('#win-hire .job-stars [data-locked]').hover()
        page.locator('#buttonHelp', has_text='fünften Stern').wait_for()
        page.keyboard.press('Escape')
        assert not page.locator('#win-hire .job-popup').count()
        letters = page.locator('#win-hire .letter')
        applications = page.locator('#win-hire [data-fold=applications]')
        assert applications.locator('summary').inner_text() == 'Bewerbungen · 0'
        assert applications.evaluate('el=>el.childElementCount===1')
        unsolicited = page.locator('#win-hire [data-fold=spontaneous] > summary')
        assert unsolicited.inner_text() == 'Initiativbewerbungen · 3' and letters.first.is_hidden()
        unsolicited.press('Enter')
        assert letters.first.is_visible()
        offer = letters.first.locator('.hire-pay')
        summary = offer.locator('summary')
        costs = offer.locator('.hire-costs')
        bubble = page.locator('#buttonHelp')

        # Hover exposes the two totals without enlarging the letter or hiring anyone.
        before = js('serialize(state)')
        assert js('payroll(state)') == 26 and costs.is_hidden()
        assert 'Helgas Monatslohn' in summary.inner_text() and '13,5' in summary.inner_text()
        assert 'Max’ Monatslohn' in letters.nth(1).inner_text()
        assert '100 %' not in offer.text_content() and '29,50' not in offer.inner_text()

        # Scroll the current summary synchronously. A refresh can detach it during Playwright's stability wait.
        page.mouse.move(1, 1)
        summary.evaluate("el=>el.scrollIntoView({block:'nearest'})")
        box = summary.bounding_box()
        summary.hover()
        bubble.locator('.hire-costs').wait_for()
        assert '26,00 M → 29,50 M' in bubble.inner_text().replace('\xa0', ' ')
        assert costs.is_hidden() and summary.bounding_box() == box
        page.keyboard.press('Escape')
        assert bubble.is_hidden() and summary.is_visible()
        page.mouse.move(1, 1)

        # Space and Enter pin or collapse the same details without unpausing the simulation.
        summary.press('Space')
        assert costs.is_visible() and not js('speed')
        page.set_viewport_size({'width': 320, 'height': 640})
        for code in ('fr', 'it', 'es', 'ja', 'zh', 'en', 'de'):
            js('code=>{languageChoice=code;updateLanguage()}', code)
            assert costs.is_visible() and 'Helga' in summary.inner_text(), code
            assert ('Lohnkosten' in offer.inner_text()) == (code == 'de'), code
            assert js("tr(unitMark(29.50))") in costs.text_content(), code
            assert offer.evaluate("el=>el.scrollWidth<=el.clientWidth+1"), code

            # Keep keyboard order and the physical positions consistent even on the narrowest phone.
            assert letters.first.locator(':scope > .group:last-child button').evaluate_all("""buttons=>{
                if(buttons.map(b=>b.dataset.action).join()!=='reject:0,counter:0,hire:0') return false
                const [no,offer,yes]=buttons.map(b=>b.getBoundingClientRect())
                return no.right<=offer.left && offer.right<=yes.left && no.top===yes.top &&
                  buttons.every(b=>b.scrollWidth<=b.clientWidth+1)
            }"""), code
        summary.press('Enter')
        assert costs.is_hidden() and js('serialize(state)') == before

        # A successful counteroffer updates the same person's preview before the hire.
        js('state.seed=1000')
        letters.first.locator('[data-action="counter:0"]').click()
        assert js("state.applicants[0].wage===3 && payroll(state)===26")
        assert '11,5' in summary.inner_text() and '29,00' in costs.text_content()
        letters.first.locator('[data-action="hire:0"]').click()
        assert js("payroll(state)===29 && state.workers.at(-1).name==='Helga Kurz'")
        check_negotiation(page, touch=False)
        assert not errors, errors[:2]


def check_negotiation(page, *, touch):
    js = page.evaluate
    width = 320 if touch else 1366
    page.set_viewport_size({'width': width, 'height': 640 if touch else 768})

    def capture(name):
        if '--capture' in sys.argv and page.context.browser.browser_type.name == 'chromium':
            page.screenshot(path=Path(__file__).resolve().parents[1] / 'dist' / f'pay-{name}-{width}.png')

    # Give the rest of the crew market pay so there is just one genuine request.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        Object.assign(s,{month:2,time:2*MONTH,seed:1000})
        for(const w of s.workers) w.wage=startingWage(w.ability)
        Object.assign(s.applicants[0],{ability:4,wage:4,job:'Fertigung'})
        updateUI(true)
        openPanel('hire')
    }""")
    press(page.locator('#win-hire [data-fold=spontaneous] > summary'), touch=touch)
    letter = page.locator('#win-hire .letter').first
    terms = letter.locator('.counter-terms')
    before = js('serialize(state)')
    codes = ('fr', 'it', 'es', 'ja', 'zh', 'en', 'de')
    for code in codes:
        js('code=>{languageChoice=code;updateLanguage()}', code)
        assert terms.is_visible() and terms.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
        assert js('tr(unitMark(3.50))') in terms.text_content() and '−4' in terms.text_content(), code
        assert ('Stimmung nach 6 Monaten' in terms.inner_text()) == (code == 'de'), code
    assert js('serialize(state)') == before
    letter.evaluate("el=>el.scrollIntoView({block:'nearest'})")
    capture('offer')
    press(letter.locator('[data-action="counter:0"]'), touch=touch)
    assert 'Vereinbart' in terms.inner_text() and '−4' in terms.inner_text()
    press(letter.locator('[data-action="hire:0"]'), touch=touch)
    assert js('state.workers.at(-1).negotiated && state.workers.at(-1).wage===3.5')

    # The visit keeps its original speaker, quoted wage and morale after saving and resuming.
    js("""()=>{
        panels.replaceChildren()
        const s=state
        for(let i=0;i<6;i++) {s.time+=MONTH;monthEnd(s)}
        tick(s)
        const t=staffDemand(s)
        if(t?.cause!=='market'||t.speaker!==s.workers.at(-1).serial) throw Error('Wrong pay request')
        s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:t.key,phase:'knock',start:s.time,serial:t.speaker}}
        updateUI(true)
    }""")
    office = page.locator('#win-briefing')
    press(office.locator('[data-action="briefing:admit"]'), touch=touch)
    assert js("saveLocal('resume')")
    page.reload(timeout=30000)
    page.wait_for_function('hasControl')
    pay = office.locator('.personal-pay')
    for code in codes:
        js('code=>{languageChoice=code;updateLanguage()}', code)
        quote = office.locator('.briefing-quote').inner_text()
        assert js('tr(trialPayRemark(state,state.workers.at(-1)))') in quote, (code, quote)
        assert ('Probelohn' in quote) == (code == 'de'), code
        assert ('Stimmung durch niedrigen Lohn' in pay.inner_text()) == (code == 'de'), code
        assert '−4' in pay.inner_text() and pay.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
        assert pay.evaluate("""el=>{
            const area=el.closest('.content').getBoundingClientRect()
            return [...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().bottom<=area.bottom+1)
        }"""), code
    capture('visit')
    press(pay.locator('[data-action="briefing:raise"]'), touch=touch)
    press(pay.locator('[data-action="grantRaise"]'), touch=touch)
    assert js("""()=>{
        const w=state.workers.at(-1)
        return monthlyWage(state,w)===4 && !payMoodLoss(state,w) && !trialPayRemark(state,w)
    }""")


def check_postings(page):
    js = page.evaluate
    win = page.locator('#win-hire')
    popup = win.locator('.job-popup')
    trigger = win.locator('[data-action=newAdvert]')
    js("""()=>{
        panels.replaceChildren()
        state=startShift(state.identity)
        state.applicants[0].job="Transport"
        state.hours=10
        state.wage=115
        openPanel('hire')
    }""")
    before = js('serialize(state)')
    page.set_viewport_size({'width': 360, 'height': 740})
    assert win.locator('[data-fold=applications]').evaluate('el=>el.open')
    assert not win.locator('.hire-choices').count()
    assert trigger.get_attribute('data-intent') == 'view'

    # Editing or cancelling a posting neither hires a person nor spends cash.
    trigger.press('Enter')
    popup.locator('[data-action=jobMenu]').press('Space')
    choices = popup.locator('.job-options button')
    assert choices.count() == 8
    assert choices.locator('.job-icon > *').count() == 8
    popup.locator('[data-action="jobChoice:Forschung"]').press('Enter')
    popup.locator('[data-action="jobLevel:4"]').press('Space')
    assert js("tr(unitMark(monthlyWage(state,{wage:4})))") in popup.inner_text()
    assert js('tr(dateAt(state.month+3))') in popup.inner_text()
    page.keyboard.press('Escape')
    assert not popup.count() and js('serialize(state)') == before and not js('speed')
    trigger.tap()
    win.locator('[data-fold=applications] > summary').focus()
    assert not popup.count() and js('serialize(state)') == before
    trigger.tap()
    win.locator('.row').first.tap()
    assert not popup.count() and js('serialize(state)') == before
    trigger.tap()
    popup.locator('[data-action="jobLevel:5"]').tap()
    page.locator('#buttonHelp', has_text='fünften Stern').wait_for()
    assert popup.locator('[data-action="jobLevel:3"]').get_attribute('aria-pressed') == 'true'
    post = popup.locator('[data-action="advertiseJob:Transport"]')
    assert post.get_attribute('data-intent') == 'accept' and 'primary-action' in post.get_attribute('class')
    post.tap()
    assert not popup.count() and win.is_visible()
    assert js("state.jobSearch.Transport.level===3 && state.jobSearch.Transport.due===state.month+2")
    ad = win.locator('.job-ad')
    assert ad.locator('div svg').count() == 3 and js('dateAt(state.month+2)') in ad.inner_text()

    # Both the open menu and the translated form must fit in the viewport.
    def check_popup(code):
        assert popup.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
        assert popup.evaluate("""el=>{
            const r=el.getBoundingClientRect()
            return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth
        }"""), (code, popup.bounding_box())

    # Each role and the locked star have an explanation in the same popup on small screens.
    for code in ('fr', 'it', 'es', 'ja', 'zh', 'en', 'de'):
        page.set_viewport_size({'width': 320, 'height': 568})
        js('code=>{languageChoice=code;updateLanguage()}', code)
        trigger.tap()
        check_popup(code)
        assert ('Ausschreibungen' in win.inner_text()) == (code == 'de'), code
        assert ('Mindesterfahrung' in popup.inner_text()) == (code == 'de'), code
        assert popup.evaluate("""el=>[...el.querySelectorAll('button')].every(b=>buttonHelp(b))"""), code
        popup.locator('[data-action=jobMenu]').tap()
        check_popup(code)
        assert popup.locator('[data-action="jobChoice:Transport"]').is_disabled()
        assert choices.evaluate_all('rows=>rows.every(r=>r.scrollWidth<=r.clientWidth+1)'), code
        popup.locator('[data-action="jobChoice:Instandhaltung"]').tap()
        assert win.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
        check_popup(code)
        page.keyboard.press('Escape')

    # In landscape neither side of the heading alone has enough vertical space.
    page.set_viewport_size({'width': 640, 'height': 320})
    trigger.tap()
    popup.locator('[data-action=jobMenu]').tap()
    popup.locator('[data-action="jobChoice:Versand"]').tap()
    assert win.locator('.job-anchor.job-side').is_visible()
    check_popup('landscape')
    page.keyboard.press('Escape')

    # Delegation opens the existing personnel mandate and leaves the collapsed section alone.
    page.set_viewport_size({'width': 360, 'height': 740})
    summary = win.locator('[data-fold=applications] > summary')
    summary.tap()
    win.locator('[data-action="routineDesk:staff"]').tap()
    assert js("deskRole==='staff' && panels.lastElementChild.id==='win-management'")
    page.locator('#win-management [data-action=close]').tap()
    assert win.is_visible() and summary.evaluate('el=>!el.parentElement.open')
    undo = ad.locator('[data-action="withdrawAdvert:Transport"]')
    assert undo.get_attribute('data-intent') == 'decline'
    undo.tap()
    assert not ad.count() and js('!state.jobAds && !state.jobSearch && state.applicants.length===3')


def check_inbox(page):
    js = page.evaluate
    win = page.locator('#win-hire')
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.workers=s.workers.filter(w=>w.serial!==0&&w.serial!==3)
        roster(s,mapOf(s))
        s.applicants[0].job='Lager'
        s.applicants[1].job='Verpackung'
        s.applicants[2].job='Fertigung'
        s.applicants.push({...candidate(s),job:'Verpackung',advertised:true})
        openPanel('hire')
    }""")
    headings = win.locator('[data-fold=applications] > summary, [data-fold=spontaneous] > summary')
    trades = win.locator('.hire-inbox h3')
    assert headings.all_inner_texts() == ['Bewerbungen · 3', 'Initiativbewerbungen · 1']
    assert trades.all_inner_texts() == ['Verpackung', 'Fertigung']
    # Two letters for one trade can have different origins.
    pair = win.locator('.hire-inbox').first.locator('.letter')
    assert pair.count() == 2 and 'Auf deine Ausschreibung' not in pair.first.inner_text()
    assert 'Auf deine Ausschreibung' in pair.last.inner_text()
    targets = win.locator('.letter [data-action^="hire:"]')
    assert targets.evaluate_all('buttons=>buttons.map(b=>b.dataset.action)') == ['hire:1', 'hire:3', 'hire:2', 'hire:0']
    before = js('JSON.stringify(state.applicants)')
    assert targets.first.is_visible() and targets.last.is_hidden()
    headings.last.tap()
    headings.first.tap()
    assert targets.first.is_hidden() and targets.last.is_visible()
    for code in ('fr', 'it', 'es', 'ja', 'zh', 'en', 'de'):
        js('code=>{languageChoice=code;updateLanguage()}', code)
        assert ('Initiativbewerbungen' in headings.last.inner_text()) == (code == 'de')
        assert pair.last.locator('.hire-source').text_content() == js("tr('Auf deine Ausschreibung')"), code
        assert targets.first.is_hidden() and targets.last.is_visible(), code
        assert win.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
    headings.first.tap()
    headings.last.tap()
    assert targets.last.is_hidden() and targets.first.is_visible()
    assert before == js('JSON.stringify(state.applicants)')

    # Keep the original application indices through visual reordering and a successful hire.
    chosen = js('state.applicants[3].serial')
    targets.nth(1).tap()
    assert js('employee(state,3).serial') == chosen
    assert headings.all_inner_texts() == ['Bewerbungen · 1', 'Initiativbewerbungen · 2']
    assert trades.all_inner_texts() == ['Fertigung']
    assert targets.first.get_attribute('data-action') == 'hire:2'

    # An advert for a future line still has a direct reply after the posting disappears.
    win.locator('[data-action=newAdvert]').tap()
    win.locator('[data-action="jobLevel:1"]').tap()
    win.locator('[data-action="advertiseJob:Transport"]').tap()
    assert 'Transport' in win.locator('.job-ad').inner_text()
    js('state.month++;state.time+=MONTH;labourMonth(state);updateUI(true)')
    assert not win.locator('.job-ad').count()
    assert 'Transport' in trades.all_inner_texts()
    assert js('state.applicants.at(-1).advertised && state.applicants.at(-1).job==="Transport"')
    assert js('deserialize(serialize(state)).applicants.at(-1).advertised')

    # Only the heading remains after the last application is gone.
    js('state.applicants=[];updateUI(true)')
    assert headings.first.inner_text() == 'Bewerbungen · 0'
    applications = win.locator('[data-fold=applications]')
    assert applications.evaluate('el=>el.open && el.childElementCount===1')
    headings.first.tap()
    assert applications.evaluate('el=>!el.open')


def check(engine):
    with engine.launch() as browser:
        check_application(browser)
        page = browser.new_page(viewport={'width': 1280, 'height': 820}, locale='de-DE', has_touch=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game)
        found_company(page)
        js = page.evaluate
        page.set_default_timeout(7000)
        js("""setSpeed(0);setHints('off');panels.replaceChildren()
            state=startShift(state.identity);state.wage=125;state.hours=10;updateUI(true)
            openPanel('pay')""")
        win = page.locator('#win-pay')

        def action(name):
            return win.locator(f'[data-action="{name}"]')

        # Legacy values are never rounded to a preset. A preview is private to the open window.
        assert '125 %' in win.inner_text() and win.locator('.pay-levels button').count() == 4
        before = js('serialize(state)')
        action('wage:115').click()
        assert '115 %' in action('wageApply:115').inner_text()
        assert 'Heute keine Zahlung' in win.inner_text()
        assert js('serialize(state)') == before
        action('wageCancel').click()
        assert not win.locator('.primary-action').count()
        action('wage:85').focus()
        page.keyboard.press('Enter')
        action('wageApply:85').press('Enter')
        assert js('state.wage===85 && state.money===foundingCash && state.ledger.length===0')
        assert win.is_visible() and action('wage:85').is_disabled()
        action('wage:130').click()
        action('close').click()
        js("openPanel('pay')")
        assert not action('wageApply:130').count() and js('state.wage===85')

        # A binding minimum blocks only lower offers. Confirmations remain reachable on short screens.
        js("""Object.assign(state,{wage:108.16,pact:{until:6,wage:108.16},money:1});updateUI(true)""")
        assert action('wage:100').is_disabled() and 'Apr 1951' in win.inner_text()
        action('wage:130').tap()
        assert 'Fehlbetrag' in win.inner_text()
        for code, size in zip(('fr', 'it', 'es', 'ja', 'zh', 'en', 'de'),
                              ((375, 700), (760, 360), (820, 940), (375, 650), (768, 390), (390, 844), (1280, 800))):
            page.set_viewport_size(dict(zip(('width', 'height'), size)))
            js('code=>{languageChoice=code;updateLanguage()}', code)
            assert action('wageApply:130').get_attribute('data-intent') == 'accept'
            assert win.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
            buttons = js("""[...document.querySelectorAll('#win-pay .content button')].map(
                b=>[b.dataset.action,b.offsetHeight,buttonHelp(b)])""")
            assert all(height >= 44 and help_text for _, height, help_text in buttons), (code, buttons)
            assert js("state.wage===108.16 && state.money===1 && !speed"), code
            assert ('Tarifminimum' in win.inner_text()) == (code == 'de'), code
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-pay-{code}.png')

        page.set_viewport_size({'width': 760, 'height': 360})
        action('wageCancel').tap()
        action('wage:130').tap()
        assert action('wageApply:130').evaluate("""button=>{
            const r=button.getBoundingClientRect(),box=button.closest('.content').getBoundingClientRect()
            return r.top>=box.top-1 && r.bottom<=box.bottom+1
        }""")
        action('wageApply:130').tap()
        assert js('state.wage===130 && state.money===1')
        action('close').tap()
        js("""state=startShift(state.identity);state.wage=115;state.hours=10;openPanel('hire')""")

        # The amount on the application must match payroll after hiring.
        first = page.locator('#win-hire .letter').first
        page.locator('#win-hire [data-fold=spontaneous] > summary').tap()
        assert js('tr(unitMark(monthlyWage(state,state.applicants[0])))') in first.text_content()
        assert js('tr(unitMark(payroll(state)+monthlyWage(state,state.applicants[0])))') in first.text_content()
        first.locator('.hire-pay summary').tap()
        details = first.locator('.hire-costs')
        assert details.is_visible() and '115 %' in details.inner_text() and '+32 %' in details.inner_text()
        after = js('bankAmount(payroll(state)+monthlyWage(state,state.applicants[0]))')
        assert js('v=>tr(unitMark(v))', after) in details.text_content()
        first.locator('[data-action="hire:0"]').tap()
        assert js('state.workers.length===10') and js('payroll(state)') == after
        js('state.plots=1;updateUI(true)')
        amount = js('payroll(state)')
        win = page.locator('#win-hire')
        # Owning land must not create a shortcut around individual applications.
        def open_applications():
            js("openPanel('crew')")
            crew = page.locator('#win-crew')
            assert not crew.locator('[data-action=hireTeam]').count()
            assert 'Gruppe einstellen' not in crew.inner_text()
            press(crew.locator('[data-action="panel:hire"]'), touch=True)
            assert win.is_visible() and win.locator('[data-action=newAdvert]').is_visible()
            assert not win.locator('[data-action^=groupHire], [data-action^=hirePreview], .hire-choices').count()

        def apply(count):
            return js("""n=>{
                const people=Array.from({length:n},()=>candidate(state))
                state.applicants.unshift(...people)
                updateUI(true)
                return people.map(w=>[w.serial,w.name,w.job,w.wage])
            }""", count)

        def hire_each(people):
            spontaneous = win.locator('[data-fold=spontaneous]')
            if not spontaneous.evaluate('el=>el.open'):
                spontaneous.locator('summary').tap()
            for serial, name, job, wage in people:
                letter = win.locator(f'[data-candidate="{serial}"]')
                assert name in letter.text_content() and job in letter.text_content()
                due = js('wage=>tr(unitMark(monthlyWage(state,{wage})))', wage)
                assert due in letter.locator('.hire-wage').text_content()
                letter.locator('[data-action="hire:0"]').tap()
                assert js('state.workers.at(-1).serial') == serial

        open_applications()
        hires = apply(10)
        quoted = js('payroll({...state,workers:state.applicants.slice(0,10)})')
        hire_each(hires)
        assert js('state.workers.length===20') and round(js('payroll(state)') - amount, 2) == quoted

        # Revisiting either window keeps the original applications, even with 15 free places.
        page.set_viewport_size({'width': 1366, 'height': 768})
        js('panels.replaceChildren();state=startShift(state.identity);arrangeWorkshop(state,0)')
        before = js('serialize(state)')
        letters = js('JSON.stringify(state.applicants)')
        open_applications()
        assert win.locator('.letter').count() == 3 and not win.locator('.primary-action').count()
        assert '9 / 24' in win.inner_text()
        win.locator('[data-fold=spontaneous] > summary').click()
        open_applications()
        assert first.is_visible() and before == js('serialize(state)')

        # Use the same 15 applicants and final payroll as the former group, one signed letter at a time.
        expected = apply(15)
        js('state.hours=10;updateUI(true)')
        assert js('tr(unitMark(monthlyWage(state,state.applicants[0])))') in first.locator('.hire-wage').text_content()
        js('state.hours=8;random(state);updateUI(true)')
        assert js('state.workers.length===9')
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.screenshot(path=Path(gettempdir()) / 'factory-hiring-desktop.png')

        for code in ('fr', 'it', 'es', 'ja', 'zh', 'en', 'de'):
            page.set_viewport_size({'width': 320, 'height': 568})
            js('code=>{languageChoice=code;updateLanguage()}', code)
            assert win.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
            assert ('Initiativbewerbungen' in win.inner_text()) == (code == 'de'), code
            assert js("""[...document.querySelectorAll('#win-hire .content button')].every(b=>buttonHelp(b))""")
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-hiring-{code}.png')

        hire_each(expected)
        assert win.is_visible() and 'Alle Plätze belegt' in win.inner_text() and '24 / 24' in win.inner_text()
        assert win.locator('.hire-wage').count() == 3 and not win.locator('.hire-pay summary').count()
        assert win.locator('[data-action^="hire:"]:disabled').count() == 3
        assert js('state.workers.slice(9).map(w=>[w.serial,w.name,w.job,w.wage])') == expected
        assert js('JSON.stringify(state.applicants)') == letters
        assert js('payroll(state)===65 && state.routines.counts.staff===15')
        assert not js('state.noticeBoard.some(n=>n.key==="groupHire")')
        assert not page.locator('#notifications .notice', has_text='Verstärkung eingestellt').count()
        check_postings(page)
        check_inbox(page)
        check_negotiation(page, touch=True)
        assert not errors, errors
        print(engine.name, 'pay preview, cancellation, agreement, binding minimum, hiring and seven layouts OK', flush=True)


with sync_playwright() as playwright:
    for engine in (playwright.chromium, playwright.webkit, playwright.firefox):
        check(engine)
