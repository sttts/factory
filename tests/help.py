"""Check real button explanations, waiting visitors and long-press purchases in the packed game."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 800}, locale='de-DE', has_touch=engine.name == 'chromium')
        page.set_default_timeout(4500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        js = page.evaluate
        bubble = page.get_by_role('tooltip')

        def hover(selector, expected):
            target = page.locator(selector).first
            target.hover()
            bubble.wait_for()
            assert expected in bubble.inner_text(), (selector, bubble.inner_text())
            assert target.get_attribute('aria-describedby') == 'buttonHelp'
            assert bubble.evaluate("""el=>{
                const r=el.getBoundingClientRect()
                return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight
            }""")

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-help-{name}.png')

        hover('#reportToggle', 'Fehlermeldungen')
        page.locator('#reportToggle').click()
        hover('#reportLink', 'GitHub-Formular')
        page.keyboard.press('Escape')
        hover('#showImprint', 'Anschrift')
        hover('#showAbout', 'Interview')
        page.locator('#showAbout').click()
        hover('#nextQuestion', 'nächsten Frage')
        page.locator('#backToMenu').click()
        page.locator('#newCompany').click()
        hover('#register', 'erste Schicht')
        # Keep mouse input through the hover checks, even on a touch-capable desktop.
        found_company(page, touch=False)
        js('setSpeed(0);state=startShift(state.identity);panels.replaceChildren();updateUI(true)')

        # Hovering a single segment previews all live shares without shifting the controls.
        js("""logFloorWork(state,0)
              state.floorLog.machines[shiftKey(state,state.presses[0])]='w'.repeat(28)+'s'.repeat(18)+'i'.repeat(14)
              openPanel('press0');updateUI(true)""")
        bar = page.locator('#win-press0 .time-bar')

        # Bring the whole report header below the buffer history into view before measuring hover movement.
        page.locator('#win-press0 .work-slices summary').scroll_into_view_if_needed()
        before = bar.bounding_box()
        hover('#win-press0 .work-slices summary', 'Wartet auf Teile')
        bar.hover()
        assert bubble.locator('.time-legend b').all_inner_texts() == ['47 %', '30 %', '23 %']
        assert page.locator('#win-press0 .time-legend').is_hidden() and bar.bounding_box() == before
        js("state.floorLog.machines[shiftKey(state,state.presses[0])]='wwsi';updateUI(true)")
        bubble.get_by_text('50 %').wait_for()
        page.mouse.move(1, 1)
        bubble.wait_for(state='hidden')
        page.locator('#win-press0 .title [data-action=close]').click()

        # A real mouse over the earned stars reveals the same progress as the touch dossier.
        js("""for(let i=0;i<27;i++) { state.month++;labourMonth(state) }
              openPanel('crew');updateUI(true)""")
        before = js('serialize(state)')
        hover('#win-crew [data-action="staffFile:4"]', 'Lotte Kurz')
        info = bubble.inner_text()
        assert 'Verpackung' in info and 'Geschickt' in info
        assert '2 Jahre 3 Monate' in info and '9 Monate bis zum nächsten Stern' in info
        assert 'Packtempo am Tisch · 105 %' in info and 'Personalakte öffnen' in info
        assert bubble.locator('svg').count() == 5 and bubble.locator('.skill-scale > svg').count() == 3
        assert bubble.locator('.meter i').evaluate("e=>e.style.width") == '50%'

        # A late scroll event can follow pointerover on the last visible row.
        # The same star must keep its card, but moving it away must dismiss it.
        stars = page.locator('#win-crew [data-action="staffFile:4"]').first
        stars.evaluate("""async b=>{
            const list=b.closest('.content')
            const y=list.scrollTop
            list.scrollTop+=y>0?-1:1
            await new Promise(requestAnimationFrame)
            if(list.scrollTop===y||!b.matches(':hover')||!b.hasAttribute('aria-describedby'))
                throw Error('Lost help while hovering the same employee')
            list.scrollTop=y<(list.scrollHeight-list.clientHeight)/2?list.scrollHeight:0
        }""")
        bubble.wait_for(state='hidden')
        assert js('serialize(state)') == before
        page.locator('#win-crew [data-action=close]').click()
        js('state=startShift(state.identity);updateUI(true)')

        # Repeated quantity and stock changes must never drop the hover state, even for one frame.
        js("openPanel('market')")
        for overview, action in [(False, 'catalog:0'), (True, 'boardPick:0')]:
            if overview:
                js("openPanel('market','overview')")
            target = page.locator(f'#win-market [data-action="{action}"]').first
            target.hover()
            bubble.wait_for()
            target.evaluate("""(button,overview)=>{
                const win=button.closest('.window')
                const color=getComputedStyle(button).backgroundColor
                for(let i=0;i<6;i++) {
                    const previous=win.textContent
                    if(overview) state.contracts[0].qty++
                    else state.stock[0]++
                    updateUI(true)
                    if(win.textContent===previous) throw Error('Frozen market values')
                    if(!button.isConnected||!button.matches(':hover')||getComputedStyle(button).backgroundColor!==color)
                        throw Error('Hover lost on '+button.dataset.action)
                    if(!helpBubble.isConnected||button.getAttribute('aria-describedby')!==helpBubble.id)
                        throw Error('Interrupted button help')
                }
            }""", overview)
        js("panels.replaceChildren();state=startShift(state.identity);updateUI(true)")

        # A vacant stamping machine leads to the right letter, even across a save and an open inbox.
        js("""() => {
            addBuilding(state,footprint('stamp',8,8,0))
            for(let i=0;i<60*13;i++) tick(state)
            for(const w of state.applicants) w.job='Forschung'
            selected=state.objects.find(o=>o.type==='stamp')
            openPanel('object')
            updateUI(true)
        }""")
        advertise = '#win-object [data-action="advertiseJob:Fertigung"]'
        hover(advertise, 'Monatswechsel')
        page.locator(advertise).click()
        assert 'Stelle ausgeschrieben' in page.locator('#win-object').inner_text()
        js("""() => {
            state=deserialize(serialize(state))
            selected=state.objects.find(o=>o.type==='stamp')
            openPanel('hire')
            // Supply the new shop separately once the opening tinplate delivery frees the lorry.
            for(let i=0;state.purchase&&i<2000;i++) tick(state)
            if(!orderMaterials(state,1,shopMaterials.stamp[0])) throw Error('No steel delivery')
            for(let i=0;state.month===0&&i<2000;i++) tick(state)
            updateUI(true)
        }""")
        assert js("state.applicants.length===4 && !state.jobAds && state.applicants[3].job==='Fertigung'")

        # Each applicant has independent choices. No applicant is recommended by list position.
        assert not page.locator('#win-hire .primary-action').count()
        assert page.locator('#win-hire .letter').first.evaluate("""letter=>{
            const yes=letter.querySelector('[data-action^="hire:"][data-intent=accept]')
            const no=letter.querySelector('[data-action^="reject:"][data-intent=decline]')
            const mark=b=>getComputedStyle(b,'::before').clipPath
            return yes && no && mark(yes)!=='none' && mark(no)!=='none' && mark(yes)!==mark(no) &&
                getComputedStyle(yes).backgroundImage!==getComputedStyle(no).backgroundImage
        }""")

        # Bring the machine forward by its exposed title, leaving the same inbox open underneath.
        page.locator('#win-object .title span').click()
        page.wait_for_function("panels.lastElementChild.id==='win-object' && $('#win-hire').classList.contains('stowed')")
        page.locator('#win-object [data-action^="showApplicant:"]').click()
        page.locator('#win-hire .letter:focus [data-action="hire:3"]').click()
        assert js("selected.operator===state.workers.at(-1).serial")
        assert not page.locator(advertise).count()
        page.locator('#win-hire [data-action="close"]').click()

        # A full bin points to a compatible recipe. Selling its contents must keep the machine.
        js("""() => {
            // The cart finishes its press run before supplying the newly staffed shop.
            const input=()=>inputLoad(state,-cell(selected.x,selected.y),'blank')
            const deadline=state.time+3*MONTH
            while(!state.lost&&state.time<deadline&&!readyQty(input())&&!selected.cuts) tick(state)
            if(!readyQty(input())&&!selected.cuts) throw Error('No sheet at the machine')
            for(let i=0;i<60*15&&!state.network.parts.stamp;i++) tick(state)
            if(!state.network.parts.stamp||state.stock[shopMaterials.stamp[0]]||!selected.cuts)
                throw Error('Machine did not start on the delivered sheet')
            state.network.parts.stamp=partsTarget(state,'stamp')
            updateUI(true)
        }""")
        machine = page.locator('#win-object')
        assert 'Fach voll' in machine.inner_text()
        assert 'Gehäuse → Schweißerei → Werkzeugkästen' in machine.inner_text()
        hover('#win-object [data-action="flowFit"]', 'Produktionskette')
        assert js("hits.some(h=>h.flow && h.detail.includes('Kein Abnehmer im Werk') && h.detail.includes('Fach voll'))")
        machine.locator('[data-action="upgradePath:1"]').click()
        assert 'Biegen und Fügen' in page.locator('#win-lab .upgrade-route').inner_text()
        assert js('!state.research')
        page.locator('#win-lab [data-action="close"]').click()
        goods = machine.locator('[data-action="partSale:stamp"]')
        assert '36 × Gehäuse verkaufen' in goods.inner_text()
        cash = js('state.money')
        goods.click()
        assert js('!state.network.parts.stamp && state.objects.includes(selected) && state.money') > cash
        assert 'Fach voll' not in machine.inner_text()
        page.wait_for_function("hits.some(h=>h.flow && h.detail.includes('0 / 36') && !h.detail.includes('Fach voll'))")

        # A known recipe opens its own offer. Equipment requires a separate, reversible review.
        js('state.skills.push(1);updateUI(true)')
        assert machine.locator('[data-action="construct:join"]').is_visible()
        machine.locator('[data-action="reviewOffer:1"]').click()
        assert page.locator('#win-product [data-offer]').first.get_attribute('data-offer') == '1'
        page.locator('#win-product [data-action="close"]').click()
        machine.locator('[data-action="reviewSale"]').click()
        assert js('state.objects.includes(selected)')
        machine.locator('[data-action="cancelSale"]').click()
        assert js('state.objects.includes(selected)')
        machine.locator('[data-action="reviewSale"]').click()
        machine.locator('[data-action="sell"]').click()
        assert js('!state.objects.includes(selected)')
        js('panels.replaceChildren();state=startShift(state.identity);updateUI(true)')

        # Inspect a connected station via its on-map label. Closing the windows restores the original view.
        original = js("cameraPosition()")
        js("openPanel('press0');render(state)")
        page.mouse.click(*js("""()=>{
            const h=hits.find(item=>item.flow && item.id==='table0'),r=world.getBoundingClientRect()
            return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
        }"""))
        page.locator('#win-table0 .flow-key').wait_for()
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        page.wait_for_function("!hits.some(h=>h.flow)")
        assert js("cameraPosition()") == original

        # Moving along the graph must refresh the existing tooltip without leaving the account.
        js("""book(state,37,'Eingang','sale');state.time=MONTH;state.month=1
              book(state,-6,'Ausgabe');closePlantMonth(state);updateUI(true)""")
        graph = page.locator('#flowGraph svg').bounding_box()
        assert graph['width'] >= 80, graph
        page.mouse.move(graph['x'] + 1, graph['y'] + 8)
        bubble.wait_for()
        assert 'Nov 1950 · Tag 1 · +37,00' in bubble.inner_text()
        page.mouse.move(graph['x'] + graph['width'] - 1, graph['y'] + 8)
        assert 'Dez 1950 · Tag 1 · −6,00' in bubble.inner_text()
        js('state=startShift(state.identity);updateUI(true)')

        # Render the actual menus, including disabled buttons, the toolbar and every construction tool.
        missing = js("""()=>{
            const missing=new Set()
            const scan=root=>{
              for(const b of root.querySelectorAll('button')) {
                if(!buttonHelp(b)) missing.add(b.dataset.action||b.dataset.choice||b.id||b.outerHTML.slice(0,100))
              }
            }
            scan(document)
            const panel=document.createElement('section')
            panel.className='window'
            for(const id of Object.keys(titles)) {
              panel.dataset.kind=id
              panel.innerHTML=panelText(id,state)
              scan(panel)
            }
            for(const type of Object.keys(buildables)) if(!constructionHelp(type)) missing.add(type)
            for(const name of mapModes) {
              overlay=name
              panel.innerHTML=viewsPanel(state)
              scan(panel)
            }
            overlay='Keine'
            openTool('plan')
            for(const key of Object.keys(toolGroups)) {
              document.querySelector('[data-category="'+key+'"]').click()
              scan(document.getElementById('catalogue'))
              scan(document.getElementById('planner'))
            }
            closePlanner(false)
            return [...missing]
        }""")
        assert not missing, missing

        # A localized hint explains the effect, even on an unavailable action.
        for code, text in [('en', 'Compare rates'), ('fr', 'taux'), ('it', 'tassi'), ('es', 'tipos'),
                           ('ja', '利率'), ('zh', '利率'), ('de', 'Zinsen')]:
            select_language(page, code, touch=False)
            page.mouse.move(350, 370)
            hover('header [data-panel=bank]', text)
        page.keyboard.press('Escape')
        bubble.wait_for(state='hidden')

        # Each direct shortcut precedes its own menu. Research precedes Help in the footer.
        page.locator('header [data-panel=paper]').focus()
        page.keyboard.press('Tab')
        assert js("document.activeElement===$('#desk-paper')")
        page.keyboard.press('Tab')

        # A window redraw can fire pointerover without the player moving the mouse.
        page.locator('header [data-panel=bank]').dispatch_event('pointerover', {'pointerType': 'mouse'})
        bubble.wait_for()

        # The same rich goal hint is available on keyboard focus and hover.
        assert js("document.activeElement===$('#guide')")
        assert js("tr(nextGuideGoal(state).title)") in bubble.locator('.goal-hint').inner_text()
        page.keyboard.press('Escape')
        page.locator('#business [data-deal=lab]').focus()
        page.keyboard.press('Tab')
        bubble.wait_for()
        assert 'Spielziel' in bubble.inner_text()
        page.mouse.move(350, 370)
        hover('header [data-panel=bank]', 'Zinsen')
        page.keyboard.press('Escape')
        js("state.money=0;openPanel('overlays')")
        hover('[data-action="inspection:fence"]', 'Zu wenig Geld')
        capture('disabled')
        page.locator('[data-action="overlay:Wartung"]').click()
        hover('[data-action="inspection:service0"]', 'Wartet die Anlage')
        js("state.presses[0].health-=1;updateUI(true)")
        page.wait_for_timeout(550)
        assert bubble.is_visible()
        page.locator('#win-overlays [data-action=close]').click()

        # Only a response dismisses the visitor. Paused simulation time is separate from the portrait clock.
        js("""setSpeed(4);audit(state,'Gewerbeaufsicht');updateUI(true)""")
        frozen = js('state.time')
        page.keyboard.press('Escape')
        page.mouse.click(15, 15)
        assert page.locator('#decisionDesk').is_visible()
        assert not page.locator('#win-audit .title [data-action=close]').is_visible()

        # With no money to fix the fence, the next available step is accepting the deadline.
        assert page.locator('#win-audit .primary-action').get_attribute('data-action') == 'inspection:accept'
        assert page.locator('#win-audit .title button:visible').evaluate("b=>b.dataset.hint==='recall'")
        hover('[data-action="inspection:accept"]', 'Bußgeld')
        assert js("""()=>{
            const note=helpBubble.getBoundingClientRect(),dialog=decisionDesk.getBoundingClientRect()
            return decisionDesk.contains(helpBubble)&&(note.left>=dialog.right||note.right<=dialog.left)
        }""")
        face = page.locator('#win-audit .cheeks')
        colors = face.evaluate("""el=>{
            const animation=el.getAnimations()[0]
            animation.pause()
            return [0,10000,20000].map(time=>{animation.currentTime=time;return getComputedStyle(el).fill})
        }""")
        assert len(set(colors)) == 3 and colors[-1] == 'rgb(245, 65, 50)', colors
        assert js('state.time') == frozen
        capture('waiting')
        js("saveLocal('resume')")
        page.reload(timeout=30000)
        page.locator('#decisionDesk[open]').wait_for()
        page.locator('[data-action="inspection:accept"]').click()
        page.wait_for_function('t=>state.time>t', arg=frozen)
        assert js('speed===4 && state.checks[0].answered')
        js("setSpeed(0);saveLocal('resume')")
        page.reload(timeout=30000)
        page.locator('#alarmBand .alarm-action').wait_for()
        assert not page.locator('#decisionDesk').is_visible()

        # Use a physical touch sequence in Chromium. A held purchase never spends money.
        if engine.name == 'chromium':
            page.set_viewport_size({'width': 390, 'height': 740})
            js("state.money=200;openPanel('overlays')")
            page.locator('[data-action="overlay:Gefahren"]').tap()
            buy = page.locator('[data-action="inspection:fence"]')
            session = page.context.new_cdp_session(page)

            def touch(phase, target=None):
                points = []
                if target:
                    box = target.bounding_box()
                    points.append({'x': box['x'] + box['width']/2, 'y': box['y'] + box['height']/2})
                session.send('Input.dispatchTouchEvent', {'type': phase, 'touchPoints': points})

            # Holding inside a scrolling list reserves the gesture for scrolling.
            buy.tap(trial=True)
            assert page.locator('#win-overlays .content').evaluate('c=>c.scrollHeight>c.clientHeight')
            touch('touchStart', buy)
            page.wait_for_timeout(650)
            assert bubble.is_hidden()
            touch('touchEnd')
            assert js('state.money===200 && !floorPlan && !protection(state)')

            # Coming from the toolbar, the same purchase shows its help without starting construction.
            touch('touchStart', page.locator('header [data-panel=bank]'))
            touch('touchMove', buy)
            bubble.wait_for()
            assert buy.get_attribute('aria-describedby') == 'buttonHelp'
            capture('touch')
            touch('touchEnd')
            page.wait_for_timeout(400)
            assert js('state.money===200 && !floorPlan && !protection(state)') and bubble.is_hidden()
            buy.tap()
            assert js('state.money===200 && floorPlan && !protection(state)')
            page.locator('#planner [data-edit=order]').tap()
            assert js('state.money===191 && state.remodel && !floorPlan')
            js("while(state.remodel)tick(state);updateUI(true)")
            assert js('state.money===191 && protection(state)===3')

        # Incident cards stay within two lines and keep the remedy clickable beside a small screen's tools.
        page.set_viewport_size({'width': 320, 'height': 480})

        # Let the intro memo share the shelf with the active alarms.
        js("""setHints('off');panels.replaceChildren();state=startShift(state.identity)
              state.vacancies='Lager, Versand, Fertigung'
              updateUI(true)""")
        band = page.locator('#alarmBand')
        assert band.get_attribute('data-level') == 'warning' and band.get_attribute('data-event') == 'vacancy'
        js("state.checks=[{authority:'Gewerbeaufsicht',due:2,answered:true}];updateUI(true)")
        assert band.get_attribute('data-level') == 'warning' and band.get_attribute('data-event').startswith('audit:')
        js("disaster(state,'Feuer');updateUI(true)")
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert js("""()=>{
                const card=$('#alarmBand'),button=card.querySelector('.alarm-action'),note=$('#notice span')
                const box=card.getBoundingClientRect()
                return card.dataset.level==='critical' && card.querySelectorAll('.alert-icon').length===1 &&
                  box.height<=50 && box.left>$('#tools').getBoundingClientRect().right && box.right<=innerWidth &&
                  button.scrollWidth<=button.clientWidth+1 && button.offsetHeight<=37 && button.innerText.includes('55') &&
                  note.clientHeight<=2*parseFloat(getComputedStyle(note).lineHeight)+1
            }"""), lang
        band.locator('.alarm-action').click()
        assert js("!state.incident && state.money===foundingCash-55 && $('#notice').dataset.level==='success'")
        assert band.get_attribute('data-level') == 'warning'
        assert not errors, errors[:2]
        print(engine.name, 'button help, compact alerts and waiting visitor OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
