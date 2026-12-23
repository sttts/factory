"""Follow a company target, inspect the receipts and return from the order desk with the chapter intact."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, select_language

game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(engine, width, height):
    with engine.launch() as browser:
        mobile = width < 600
        page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
        js = page.evaluate
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=40000)
        found_company(page, company='Froschwerke')
        panel = page.locator('#win-career')
        content = panel.locator('.content')

        def act(locator):
            if mobile:
                locator.tap()
            else:
                locator.click()

        def fold(key):
            return panel.locator(f'[data-fold="{key}"]')

        def capture(name, element=None, window=panel):
            if element:
                element.evaluate("el=>el.scrollIntoView({block:'start'})")
            if '--capture' in sys.argv:
                page.locator('.receipt-goods img:visible').evaluate_all('els=>Promise.all(els.map(img=>img.decode()))')
                page.screenshot(path=Path(gettempdir()) / f'factory-career-{name}-{width}.png')
            assert not errors, errors
            assert window.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')

        # A preview never changes the goal. Checking the card geometry before any subsequent click
        # catches WebKit moving a just-selected card out of sight when an open list is rebuilt.
        js("setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true)")
        act(page.locator('#desk-guide'))
        entries = page.locator('#deskMenu [role=menuitem]').all_text_contents()
        assert entries == ['Aktuelles Ziel', 'KarriereKapitel 1 · Die ersten Gewinne'], entries
        act(page.locator('#deskMenu [data-destination=career]'))
        assert panel.locator('[role=tab]').count() == 5
        assert panel.locator('[role=tab][aria-disabled=true]').count() == 4
        assert not panel.locator('[data-action="ambition:auto"]').count()
        assert not fold('all-goals').count()
        assert panel.locator('.goal-card').count() == 1
        assert panel.locator('.goal-card[aria-current]').get_attribute('data-goal') == 'layout'

        # A healthy opening never offers emergency work or unrelated milestones.
        for key in ('punctual', 'gain', 'crossing', 'wear', 'repair', 'automatic', 'capital', 'brand'):
            assert not panel.locator(f'.goal-list [data-goal="{key}"]').count(), key
        assert not panel.locator('.last-party:visible').count()
        assert not js('state.ambition')

        # Even with no personal payments yet, the first milestone leads to the current workshop action.
        act(panel.locator('.chapter-checks button'))
        assert page.locator('#win-guide .guide-head').get_attribute('data-goal') == 'layout'
        assert page.locator('#win-guide .primary-action').get_attribute('data-action') == 'followGoal:order-1'
        act(page.locator('#win-guide .title [data-action=close]'))
        assert panel.is_visible()

        js("noteAchievement(state,'chapter1');chooseAmbition(state,'auto');updateUI(true)")
        assert panel.locator('[aria-selected=true]').get_attribute('id') == 'chapter-1'
        order = panel.locator('.goal-card').evaluate_all('cards=>cards.map(c=>c.dataset.goal)')
        assert order == ['routines', 'reserve'], order
        for key in ('reserve', 'routines'):
            card = panel.locator(f'.goal-card[data-goal="{key}"]')
            card.evaluate("e=>e.scrollIntoView({block:'center'})")
            top = card.bounding_box()['y']
            previous = js('JSON.stringify(state.guideTarget)')
            if key == 'reserve':
                act(card.locator('.card-read'))
                assert page.locator('#win-goalPreview .title span').first.inner_text() == 'Zielvorschau'
                assert js('JSON.stringify(state.guideTarget)') == previous
                assert not page.locator('#win-goalPreview .title [data-action=panelStar]').count()
                act(page.locator('#win-goalPreview [data-action=goalBack]'))
                assert abs(card.bounding_box()['y'] - top) < 4
                act(card.locator('.card-read'))
                act(page.locator('#win-goalPreview .goal-select button').first)
            else:
                act(card.locator('button:last-child'))
            assert js('state.guideTarget.key') == key
            assert panel.locator('.goal-card').evaluate_all('cards=>cards.map(c=>c.dataset.goal)') == order
            assert panel.locator('.goal-star').count() == 1 and card.locator('.goal-star').count() == 1
            assert not panel.locator('button .goal-star').count()
            assert abs(card.bounding_box()['y'] - top) < 4, (key, top, card.bounding_box())

        # A later lesson is reachable through its chapter checklist without a global picker.
        js("grantTechnology(state,productTech(1));noteAchievement(state,'chapter2');chooseAmbition(state,'auto');updateUI(true)")
        assert panel.locator('.goal-card[aria-current]').get_attribute('data-goal') == 'expansion'
        assert not panel.locator('[data-action="goalPreview:series"]').count()
        act(panel.locator('.chapter-checks [data-action="goalPreview:capital"]'))
        assert js("state.guideTarget.key==='expansion' && state.guideTarget.product==null && !state.ambition")
        act(page.locator('#win-goalPreview [data-action="ambition:capital"]'))
        card = panel.locator('.goal-card[aria-current][data-goal=capital]')
        card.evaluate("e=>e.scrollIntoView({block:'center'})")
        top = card.bounding_box()['y']
        act(card.locator('button:last-child'))
        assert page.locator('#win-guide .guide-head').get_attribute('data-goal') == 'capital'
        assert page.locator('#win-guide .goal-voice').is_visible()
        assert 'Noch zu verladen' not in page.locator('#win-guide').inner_text()
        assert page.locator('#win-guide .growth-capital .meter').count() == 1
        assert page.locator('#win-guide .growth-chart .unknown').count() == 6
        aside = page.locator('#win-guide .goal-voice.beside')
        assert aside.count() == int(not mobile)
        if not mobile:
            win = page.locator('#win-guide')
            assert aside.bounding_box()['x'] + aside.bounding_box()['width'] < win.bounding_box()['x']
            pos = win.bounding_box()
            js("moveWindow($('#win-guide'),120,20)")
            assert aside.bounding_box()['x'] > win.bounding_box()['x'] + pos['width']
            js("moveWindow($('#win-guide'),400,20)")
            assert aside.bounding_box()['x'] + aside.bounding_box()['width'] < win.bounding_box()['x']
        act(page.locator('#win-guide [data-action=close]'))
        assert abs(card.bounding_box()['y'] - top) < 4
        assert panel.locator('[aria-selected=true]').get_attribute('id') == 'chapter-2'
        assert panel.locator('[role=tab][aria-disabled=true]').count() == 2
        assert panel.locator('.chapter-checks .meter').count() == 1
        act(panel.locator('#chapter-0'))
        assert panel.locator('#chapter-0').get_attribute('aria-selected') == 'true'
        assert not panel.locator('.goal-list').count()
        act(panel.locator('#chapter-2'))
        assert panel.locator('.goal-card[aria-current]').get_attribute('data-goal') == 'capital'
        capture('chapters')

        # Inspect another goal from the career page without consuming the original details window.
        act(card.locator('button:last-child'))
        guide = page.locator('#win-guide')
        stage = guide.locator('[data-fold=guide-stages]')
        act(stage.locator(':scope > summary'))
        career_link = guide.locator('[data-action="panel:career"]').first
        career_link.evaluate("e=>e.scrollIntoView({block:'center'})")
        origin = guide.locator('.content').evaluate('e=>e.scrollTop')
        act(career_link)
        for how in ('goalBack', 'close', 'Escape'):
            act(panel.locator('.chapter-checks [data-action="goalPreview:expansion"]'))
            assert page.locator('#win-goalPreview .guide-head').get_attribute('data-goal') == 'expansion'
            assert page.locator('#win-goalPreview [data-step=expansion] .growth-budget').is_visible()
            assert not page.locator('#win-goalPreview [data-line-product]').count()
            if how == 'Escape':
                page.keyboard.press('Escape')
            else:
                act(page.locator(f'#win-goalPreview [data-action={how}]'))
            assert js('[...panels.children].map(w=>w.id)') == ['win-guide', 'win-career']
        act(panel.locator('.title [data-action=close]'))
        assert stage.evaluate('e=>e.open') and guide.is_visible()
        # A taller returning window can show more at the end of the document.
        assert guide.locator('.content').evaluate(
            '(e,y)=>Math.abs(e.scrollTop-Math.min(y,e.scrollHeight-e.clientHeight))<4', origin)
        assert js('state.guideTarget.key') == 'capital'

        # Use real posting callbacks and resume a pinned personal run with its third invoice open.
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity,1,112350)
            const s=state
            arrangeWorkshop(s,0)
            s.autoOrder=s.autoBuy=false
            s.time=15
            chooseAmbition(s,'paidStreak')
            for (const [name,amount,margin] of [['Blechmann',38,14],['Stahl & Sohn',24,8]]) {
                const a={name,amount,product:1,month:0,mainMargin:margin,qty:12,since:10}
                ensureLot(s,a,'manual')
                settleCustomer(s,a)
            }
            book(s,-52,'Löhne','payroll')
            const pending={name:'Emil Eisen',product:1,month:1,amount:17,mainMargin:5,qty:8,since:15}
            ensureLot(s,pending,'manual')
            s.accounts.push(pending)
            state=deserialize(serialize(s))
            updateUI(true)
            openPanel('career')
        }""")
        capture('goal')
        act(fold('career-finances').locator(':scope > summary'))
        act(fold('career-payments').locator(':scope > summary'))
        act(fold('career-forecast').locator(':scope > summary'))
        capture('forecast', fold('career-forecast'))
        assert '2 / 3' in fold('career-payments').inner_text()
        assert '+27,00' in fold('career-forecast').inner_text(), fold('career-forecast').inner_text()
        act(fold('career-forecast').locator('[data-action="panel:order"]'))
        page.locator('#win-order').wait_for()
        assert fold('career-forecast').evaluate('el=>el.open')
        act(page.locator('#win-order [data-action=close]').first)
        assert fold('career-forecast').evaluate('el=>el.open')
        assert js("state.guideTarget.key==='paidStreak' && state.accounts.length===1 && !state.achievements.paidStreak")

        # Verify the same three paid orders against the two possible operating results.
        js("""()=>{
            const s=state
            s.time=MONTH-.001
            tick(s,step/secondsPerDay,true)
            refreshPanel(document.querySelector('#win-career'))
        }""")
        assert js('paidWindow(state)===2700&&personalWindow(state).length===3')
        capture('settled', fold('career-payments'))
        act(fold('memories').locator(':scope > summary'))
        act(fold('keepsake-chapter1').locator(':scope > summary'))
        capture('certificate', fold('keepsake-chapter1'))
        certificate = fold('keepsake-chapter1')
        text = certificate.inner_text()
        assert 'Blechmann' in text and '+27,00' in text and 'Werkzeugkästen' in text and '+5,00' not in text, text
        assert certificate.locator('.receipt-pictures img').count() == 3
        assert certificate.locator('.receipt-goods span > i').all_text_contents() == ['✓', '✓', '✕']
        assert '✓' in certificate.locator('.receipt-pictures figcaption').inner_text()
        figures = certificate.locator('.receipt-pictures.itemized .order-figures')
        assert figures.locator('dd').all_text_contents() == [
            '12', '12', '8', '24 M', '16 M', '12 M', '+14 M', '+8 M', '+5 M']
        act(fold('album-proof-chapter1').locator(':scope > summary'))
        assert '+14,00' in certificate.inner_text() and '+5,00' in certificate.inner_text()
        capture('certificate-details', fold('album-proof-chapter1'))
        act(fold('album-proof-chapter1').locator(':scope > summary'))

        # The third payment releases the pin and opens the first unmet lesson of chapter two.
        assert js("activeChapter(state)===1 && state.guideTarget.key==='routines' && !state.ambition")
        assert not fold('keepsake-chapter2').count()
        assert panel.locator('.chapter-checks button').count() == 6

        # Protect the balance through payroll. Neither three routines nor 90 days alone finish chapter two.
        assert js('''()=>{
            const s=state
            book(s,500,'Einlage','capital')
            s.autoOrder=s.autoBuy=true
            for(const o of workshopMotors(s)) o.auto=true
            checkChapters(s)
            while(!s.lost&&s.time<3*MONTH-.25) tick(s,.25,false)
            const early=careerDone(s,'reserve')
            tick(s,.25,false)
            state=deserialize(serialize(s))
            refreshPanel(document.querySelector('#win-career'))
            return !early&&state.achievements.reserve.since===0&&reserveStatus(state).days===90&&
              careerDone(state,'routines')&&!careerDone(state,'chapter2')
        }''')
        assert panel.locator('.chapter-checks i.passed').count() == 2
        assert not fold('keepsake-chapter2').count()

        # Complete a paid research project and install its drive. Only a good piece proves the new stage.
        assert js('''()=>{
            const s=state
            const project=workshopProject(s)
            learn(s,project.tech)
            for(let i=0;i<600&&s.research;i++) tick(s,.25,false)
            const q=retrofitQuote(s,s.presses[0],true)
            if(!orderRetrofit(s,q.token)) return false
            updateUI(true)
            return s.achievements.invention.tech===project.tech&&!careerDone(s,'modernize')&&!careerDone(s,'chapter2')
        }''')
        act(page.locator('#win-patents .title [data-action=close]'))
        assert panel.is_visible() and fold('memories').evaluate('el=>el.open')
        assert panel.locator('.chapter-checks i.passed').count() == 3
        assert js('''()=>{
            const s=state
            for(let i=0;i<250&&!careerDone(s,'modernize');i++) tick(s,.1,false)
            if(careerDone(s,'chapter2')||s.guideTarget.key!=='cover') return false
            careerFirst(s,'cover',{name:'Erna',qty:3})
            if(careerDone(s,'chapter2')||s.guideTarget.key!=='doubleOutput') return false
            careerFirst(s,'doubleOutput',{qty:workshopTarget,since:0})
            checkChapters(s)
            refreshPanel(document.querySelector('#win-career'))

            // The earlier cash injection funded expansion before research and installation consumed the reserve.
            const funded=s.achievements.expansion
            return s.achievements.modernize.machine===machineKey(s.presses[0])&&
              s.achievements.chapter2.time===s.achievements.doubleOutput.time&&activeChapter(s)===2&&
              funded.time<s.achievements.chapter2.time&&funded.amount>=funded.required&&s.money<expansionQuote(s).required&&
              s.guideTarget.key==='parallel'&&s.guideTarget.product==null&&!s.ambition
        }''')

        # The second certificate also has a readable story without unfolding the accounts.
        second = fold('keepsake-chapter2')
        act(second.locator(':scope > summary'))
        evidence = fold('album-proof-chapter2')
        assert js('chapterStories[1]') in second.inner_text() and not evidence.evaluate('el=>el.open')
        act(evidence.locator(':scope > summary'))
        for label in ('Routine automatisieren', 'Rücklagen bilden', 'In die Zukunft investieren', 'Maschine modernisieren',
                      'Vertretung sicherstellen', 'Produktion verdoppeln'):
            assert label in evidence.inner_text(), evidence.inner_text()
        act(evidence.locator(':scope > summary'))
        act(second.locator(':scope > summary'))
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert js("""()=>Object.values(chapterTitles).every(t=>language==='de'||messages.has(t))""")
            assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
            if lang != 'de':
                text = content.inner_text()
                assert not any(key in text for key in ['Erinnerungen', 'Erster Gewinnmonat', 'Kein Zufallstreffer',
                                                        'Folgeauftrag', 'Drei Aufträge mit Gewinn', 'Dein Gewinn mit',
                                                        'Drei Aufträge in Folge', 'Abrechnung zeigen']), (lang, text)

        # The star must point to the missing cash, even if an earlier period already earned the reserve.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.job=s.purchase=null
            s.autoOrder=s.autoBuy=false
            book(s,200,'Einlage','capital')
            for(let i=0;i<3;i++) {
                book(s,payroll(s)+costOfEnergy(s),'Erlös','sale')
                s.time=(s.month+1)*MONTH
                monthEnd(s)
            }
            if(!careerDone(s,'reserve')) throw Error('Missing reserve certificate')
            s.time+=15
            s.deliveries=3
            chooseAmbition(s,'auto')
            book(s,8,'Erlös','sale')
            book(s,-21,'Löhne','payroll')
            for(const amount of [38,24,17]) {
                if(amount===17) book(s,-82,'Löhne','payroll')
                const sale={name:'Z',product:1,month:s.month,amount,mainMargin:2,qty:1,spot:true}
                ensureLot(s,sale,'manual')
                settleCustomer(s,sale)
            }
            book(s,83-s.money,'Umbau','investment')
            checkChapters(s)
            state=deserialize(serialize(s))
            updateUI(true)
        }""")
        star = page.locator('#guide')
        assert star.get_attribute('data-goal') == 'paidStreak'
        if mobile:
            act(star)
        else:
            star.focus()
            page.keyboard.press('Enter')
        guide = page.locator('#win-guide')
        guide.wait_for()
        text = guide.inner_text()
        assert '41,01' in text and all(n not in text for n in ('-16,00', '-41,00', '83,00')), text
        assert guide.locator('.receipt-pictures img').count() == 3

        # All three orders had positive margins. Only the first two intervals grew the till.
        marks = guide.locator('.receipt-pictures span > i')
        assert marks.all_text_contents() == ['✓', '✓', '✕']
        status = guide.locator('.receipt-pictures figcaption').inner_text()
        assert 'Betrieb im Minus' in status and '✕' in status and '✓' not in status
        colors = marks.evaluate_all('els=>els.map(el=>getComputedStyle(el).backgroundColor)')
        assert colors[0] == colors[1] != colors[2]
        bars = guide.locator('.receipt-bars')
        assert bars.locator('.positive').count() == 2 and bars.locator('.negative').count() == 1

        # Product labels and costs must never shift the bars away from their products or zero.
        assert bars.evaluate('''root=>{
            const frame=root.getBoundingClientRect()
            const zero=frame.y+frame.height/2
            const tickets=root.closest('.receipt-pictures').querySelectorAll('.receipt-goods > span')
            return Array.from(root.children).every((bar,i)=>{
                const r=bar.getBoundingClientRect(),t=tickets[i].getBoundingClientRect()
                const origin=bar.classList.contains('negative')?r.top:r.bottom
                return Math.abs(origin-zero)<1 && Math.abs(r.x+r.width/2-t.x-t.width/2)<1
            })
        }''')
        assert all(n in bars.get_attribute('aria-label') for n in ('+25,00', '+24,00', '-65,00'))
        assert guide.locator('[data-action="followGoal:compare"]').first.is_visible()
        capture('shortfall', window=guide)
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
            if lang != 'de':
                text = guide.inner_text()
                assert all(n not in text for n in ['Vom nächsten Auftrag', 'Betrieb im Minus', 'Abrechnung zeigen']), text
        proof = guide.locator('[data-fold=guide-cash-proof] > summary')
        if mobile:
            act(proof)
        else:
            proof.focus()
            page.keyboard.press('Enter')
        text = guide.inner_text()
        assert all(n in text for n in ('-16,00', '-41,00', '41,01', '83,00', '300,00', 'Fehlbetrag', '217,00')), text
        act(guide.locator('[data-action="followGoal:compare"]').first)
        page.locator('#win-product').wait_for()
        assert js("state.money===83 && state.guideTarget.key==='paidStreak' && !state.job")

        # A receivable is conditional. The same three actual receipts remain in the picture.
        js('''()=>{
            const s=state
            const bill={name:'Z',product:1,amount:42,month:s.month+1,mainMargin:2,qty:1}
            ensureLot(s,bill,'manual')
            s.accounts.push(bill)
            panels.replaceChildren()
            openPanel('guide')
        }''')
        assert 'Zahlt der Kunde wie erwartet' in guide.inner_text()
        assert '41,01' not in guide.inner_text()
        assert guide.locator('.receipt-pictures img').count() == 3
        assert not errors, errors

        # A break-even interval misses the target. Unpaid slots carry neither a tick nor a cross.
        for paid, wages, expected in [(0, 0, ''), (1, 0, '✓'), (1, 42, '✕'), (2, 0, '✓✓')]:
            js('''([n,wages])=>{
                const s=state=startShift(state.identity)
                chooseAmbition(s,'paidStreak')
                if(wages) book(s,-wages,'Löhne','payroll')
                for(let i=0;i<n;i++) {
                    const a={name:'Z',product:1,amount:42,month:0,mainMargin:2,qty:1,spot:true}
                    ensureLot(s,a,'manual')
                    settleCustomer(s,a)
                }
                const bill={name:'Z',product:1,amount:42,month:1,mainMargin:2,qty:1}
                ensureLot(s,bill,'manual')
                s.accounts.push(bill)
                panels.replaceChildren()
                updateUI(true)
                openPanel('guide')
            }''', [paid, wages])
            assert guide.locator('.receipt-pictures .unpaid').count() == 2 - paid
            assert guide.locator('.receipt-pictures .open-receipt').count() == 1
            assert guide.locator('.receipt-pictures span > i:not(.open-receipt)').all_text_contents() == list(expected)
            assert guide.locator('.receipt-bars').count() == 0
            assert 'Zahlt der Kunde wie erwartet' not in guide.inner_text()
            assert guide.locator('.guide-head').get_attribute('data-score') == f'{paid} / 3'
            assert guide.locator('.primary-action').first.get_attribute('data-action') == 'panel:cash'

        # A pinned second line can be planned for free while the main order is still in progress.
        js('''()=>{
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            s.deliveries=2
            s.lastBill={name:'Z',product:1,qty:24,due:0}
            s.mainMargins=[12,-1]
            cancelLot(s,s.job)
            s.job=null
            selectOrder(s,{...s.contracts[1],qty:60})
            s.delivered=12

            // Reserve the existing crew to exercise the vacancy and application routes.
            for(const w of s.workers) if(shiftTrade(w)) assignScope(s,w,{lines:[0]})
            s.money=83
            s.stock[1]=100
            s.purchase=null
            chooseAmbition(s,'parallel')
            panels.replaceChildren()
            updateUI(true)
            openPanel('guide')
        }''')
        primary = guide.locator('.primary-action')
        plan = guide.locator('.growth-lanes')
        funding = guide.locator('[data-fold=funding-parallel]')
        evidence = plan.locator('.growth-evidence')
        follow = f"followGoal:order-{js('state.job.lotId')}"
        assert 'Noch zu verladen' not in guide.inner_text() and '48 ×' not in guide.inner_text()
        assert primary.get_attribute('data-action') == follow
        assert js("label=>goalHelp().includes(label)", primary.inner_text())
        assert not guide.locator('[data-action="followGoal:compare"]').count()
        assert js('state.guideTarget.product==null && expansionQuote(state).product===0 && state.job.product===1')
        assert plan.locator('.rig .node.planned').count() == 3
        assert not plan.locator('.rig img').count() and 'Blechdosen' not in plan.inner_text()
        assert plan.locator('.rig canvas').count() == 2
        assert evidence.locator('.pending').evaluate_all(
            "els=>els.map(e=>e.style.getPropertyValue('--part'))") == ['50%', '0%']
        assert '1 / 2' in evidence.inner_text()
        act(funding.locator(':scope > summary'))
        assert funding.locator('.line-crew [data-job]').count() == funding.locator('.line-crew .pending').count() == 3
        progress = funding.locator('.growth-budget .funds-track i').evaluate('e=>parseFloat(e.style.width)')
        assert abs(progress - js('100*state.money/expansionQuote(state).required')) < .01
        before = js('serialize(state)')
        act(primary)
        assert js("$('#win-order').expandedOrder===state.job")
        act(page.locator('#win-order .title [data-action=close]'))
        assert plan.is_visible() and funding.evaluate('e=>e.open')

        # Browse both pieces of equipment at the real price even when the company cannot afford them.
        act(guide.locator('[data-action="followGoal:catalog"]'))
        catalog = page.locator('#win-catalog')
        act(catalog.locator('.catalog-matches [data-action="catalog:0"]'))
        sheet = catalog.locator('.catalog-sheet').first
        assert 'Blechdosen' in catalog.locator('.catalog-product').inner_text()
        prices = sheet.inner_text().replace('\xa0', ' ')
        assert all(t in prices for t in ('Zusatzpresse', 'Packtisch', '230 M', '160 M', '70 M'))
        for gear in ['press', 'bench']:
            act(sheet.locator(f'[data-action="construct:{gear}"]'))
            assert js("building") == gear and js("floorPlan.result.empty && state.money===83")
            assert not page.locator('[data-line-product], #project .plan-product').count()
            act(page.locator('#planToggle'))
            assert catalog.is_visible() and js("catalogId===0 && $('#win-catalog').catalog.extra")
        act(catalog.locator('.title [data-action=close]'))
        assert guide.is_visible() and funding.evaluate('e=>e.open')
        assert js('serialize(state)') == before

        # Viewing an application or posting a vacancy never signs a contract.
        act(funding.locator('[data-job="0"]'))
        assert not js("state.jobAds?.includes('Fertigung')")
        assert not guide.locator('[data-action^="advertiseJob:"]').count()
        act(page.locator('#win-hire [data-action="advertiseJob:Fertigung"]'))
        assert js("state.jobAds.includes('Fertigung') && state.money===83")
        act(page.locator('#win-hire .title [data-action=close]'))
        js("state.applicants[0].job='Transport';updateUI(true)")
        serial = js('state.applicants[0].serial')
        act(funding.locator('[data-job="2"]'))
        assert js('state.applicants[0].serial') == serial
        act(page.locator('#win-hire [data-action="hire:0"]'))
        act(page.locator('#win-hire [data-action=close]'))
        assert funding.locator('[data-job="2"] .passed').is_visible()
        assert funding.locator('[data-job="2"]').get_attribute('data-action') == f'staffFile:{serial}'
        assert funding.locator('.line-crew .pending').count() == 2
        act(funding.locator('[data-job="2"]'))
        assert page.locator('#win-worker').is_visible() and js('state.workers[personIndex].serial') == serial
        page.locator('.goal-route.visible').wait_for(timeout=2500)
        assert page.locator('.goal-route').inner_text().endswith('Mitarbeiter')
        act(page.locator('#win-worker [data-action=close]'))
        assert plan.is_visible()

        # The same order should lead to its missing supplies, not a new order or a duplicate purchase.
        js("""chooseAmbition(state,'paidStreak');updateUI(true)""")
        assert '48 × Werkzeugkästen' in guide.inner_text()
        assert guide.locator('.meter i').first.evaluate('e=>parseFloat(e.style.width)') == 20
        assert 'Vergleiche die Kalkulation mit der Abrechnung.' in guide.inner_text()
        assert 'Über drei Aufträge' in guide.inner_text() and 'Monatsergebnis' not in guide.inner_text()
        pinned = guide.locator('.workshop-picture[data-step=paidStreak] .workshop-progress')
        assert pinned.is_visible()
        assert primary.get_attribute('data-action') == follow
        js("""state.stock[1]=0;for(const p of state.presses) p.state='Material fehlt';updateUI(true)""")
        assert primary.get_attribute('data-action') == 'followGoal:vendors'
        assert pinned.is_visible() and not guide.locator('.workshop-stock').count()
        act(primary)
        assert page.locator('#win-market').is_visible() and js('marketIndex===1 && !state.purchase')
        act(page.locator('#win-market [data-action=close]'))
        assert guide.is_visible() and primary.get_attribute('data-action') == 'followGoal:vendors'
        js("""state.purchase=startShift(state.identity,1,112350).purchase;updateUI(true)""")
        assert js('state.purchase.product===1')
        assert primary.get_attribute('data-action') == follow
        assert 'Wartet auf Lieferung' in guide.inner_text()
        js("""state.purchase=null;state.stock[1]=100;state.presses[0].health=0;updateUI(true)""")
        assert pinned.is_visible() and not guide.locator('.workshop-service').count()
        assert primary.get_attribute('data-action') == 'followGoal:care-a1'
        act(primary)
        assert page.locator('#win-press0 [data-action=service]').first.is_visible()
        act(page.locator('#win-press0 .title [data-action=close]').first)
        assert guide.is_visible() and js("state.guideTarget.key==='paidStreak' && state.money===83")

        # A commissioned machine and table each lead to their own inspector. Tick only on completion.
        js('''()=>{
            const s=state
            s.presses[0].health=100
            s.money=1500
            chooseAmbition(s,'parallel')
            if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
            updateUI(true)
        }''')
        assert plan.locator('.rig [data-tooling] .pending').count() == 2
        assert 'Im Bau' in plan.inner_text() and primary.get_attribute('data-action') == 'panel:staffing'
        for gear, label in [('bench', 'Packtisch'), ('finish-metal', 'Abkantbank → Nietbank')]:
            act(plan.locator(f'[data-tooling="{gear}"]'))
            assert js('selected.type') == gear and label in page.locator('#win-object .machine-head').inner_text()
            act(page.locator('#win-object [data-action=close]'))
            assert plan.is_visible()
        js("for(let i=0;i<1000&&state.lines[0].buildUntil;i++) tick(state);updateUI(true)")
        assert plan.locator('.rig [data-tooling] .passed').all_text_contents() == ['✓', '✓']
        act(guide.locator('[data-fold=team-new-line] > summary'))
        assert guide.locator('[data-job="2"] .passed').is_visible()
        assert guide.locator('.line-crew .pending').count() == 2

        # A second toolbox station still needs another compatible product before its team can be the next step.
        assert primary.get_attribute('data-action') == 'followGoal:catalog'
        js('''()=>{
            const id=finishFamilies.metal.products.find(id=>id!==state.product && lineSupports(lineMachine(state,1),id))
            grantTechnology(state,productTech(id))
            updateUI(true)
        }''')
        assert primary.get_attribute('data-action') == 'panel:staffing', guide.inner_text()
        act(primary)
        assert page.locator('#win-staffing').is_visible()
        act(page.locator('#win-staffing .title [data-action=close]'))
        assert guide.locator('[data-fold=team-new-line]').evaluate('e=>e.open')

        # A paid partner on another line should point to this order and then to this invoice.
        js('''()=>{
            const s=state=startShift(state.identity)
            s.skills.push(1)
            s.money=1000
            s.lastBill={name:'Z',product:s.product,qty:12,due:0}
            const machine=installBuilding(s,footprint('finish-metal',8,8,0))
            const table=installBuilding(s,footprint('bench',9,5,0))
            if(!commission(s,machine,table,1)) throw Error('missing second line')
            Object.assign(s.lines[0],{done:12,qty:12})
            recordParallelPack(s,s.lines[0])
            const side={name:'Z',line:1,product:1,qty:12,amount:42,month:0,lineMargin:12}
            ensureLot(s,side,'manual')
            linkLots(s,side.lotId,s.job.lotId)
            settleCustomer(s,side)
            chooseAmbition(s,'paidDuo')
            updateUI(true)
        }''')
        assert js("paidDuoProgress(state)===1")
        assert primary.get_attribute('data-action') == 'followGoal:order-1'
        js("""state.accounts.push({...state.job,amount:55,month:1});state.job=null;updateUI(true)""")
        assert primary.get_attribute('data-action') == 'panel:cash'
        js('state.product=1;updateUI(true)')
        assert js("nextGuideGoal(state).score==='0 / 2' && state.accounts[0].amount===55")
        assert primary.get_attribute('data-action') != 'panel:cash'

        # Cash can cover the entire quote even when the quarter prevents a recommendation.
        js('''()=>{
            const s=state=startShift(state.identity)
            s.lastBill={name:'Z',product:s.product,qty:24,due:0}
            s.deliveries=2
            s.mainMargins=[12,13]
            s.skills.push(1)
            s.money=820
            s.month=3
            s.history=[0,1,2].map((n)=>({month:2-n,operating:n===0?-91.25:0}))
            chooseAmbition(s,'parallel')
            panels.replaceChildren()
            updateUI(true)
            openPanel('guide')
        }''')
        assert js("nextGuideGoal(state).need==='quarter' && state.money>nextGuideGoal(state).funding.required")
        assert primary.get_attribute('data-action') == 'panel:account'
        assert guide.locator('.growth-evidence .missed').is_visible()
        act(guide.locator('[data-fold=funding-parallel] > summary'))
        assert 'Finanzierung gesichert' in guide.inner_text() and 'Ziel erreicht' not in guide.inner_text()
        assert 'mehr aus, als er einnimmt' in guide.inner_text()
        assert evidence.locator('.passed').all_text_contents() == ['✓']
        assert evidence.locator('.missed').all_text_contents() == ['✕']
        assert funding.locator('.row .loss').is_visible()
        before = js('serialize(state)')
        act(primary)
        assert page.locator('#win-account').is_visible()
        act(page.locator('#win-account .title [data-action=close]'))
        assert guide.is_visible() and funding.evaluate('e=>e.open') and js('serialize(state)') == before
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            text = guide.inner_text()
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
            if lang != 'de':
                assert all(n not in text for n in ('Finanzierung gesichert', 'mehr aus, als er einnimmt', 'In Planung')), text
        assert not errors, errors
        print(engine.name, width, 'chapter evidence, back, payment dates and seven languages passed', flush=True)


with sync_playwright() as pw:
    play(pw.chromium, 1366, 810)
    play(pw.webkit, 360, 800)
