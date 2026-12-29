"""Follow a rival's car, expose an alliance and buy a running factory through real buttons."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import department, found_company


root = Path(__file__).resolve().parents[1]


def check_rescue(page, touch):
    js = page.evaluate
    hit = 'tap' if touch else 'click'
    page.set_viewport_size({'width': 390, 'height': 844} if touch else {'width': 1330, 'height': 820})
    notice = page.locator('#notifications .notice:has([data-panel=plant])')
    plant = page.locator('#win-plant')
    atlas = page.locator('#win-region')
    paper = page.locator('#win-paper')

    def choose(target):
        getattr(target, hit)()

    # Two unrelated firms ask for help in the same issue. Neither interrupts the first order.
    js("""()=>{
        setHints('off')
        setSpeed(0)
        panels.replaceChildren()
        state=startShift(state.identity)
        for(const p of state.network.plants.slice(0,2)) {
            rivalAccount(p).cash=-10
            rescueCall(state,p)
        }
        updateUI(true)
    }""")
    assert not page.locator('#deals [data-deal^="rival:"], #notifications [data-level=warning]').count()
    assert js('!decisionDesk.open && !state.noticeBoard?.length')
    department(page, 'paper', touch=touch)
    assert paper.inner_text().count('Kapital gesucht') == 2
    article = paper.locator('aside:has([data-action="visit:1"])')
    assert '49 M · Frist bis Feb 1951' in article.inner_text()
    assert article.locator('img.manager').count() == 1
    choose(article.locator('[data-action="visit:1"]'))
    assert js('siteIndex===1 && state.money===foundingCash')
    assert 'Kapital gesucht' in plant.inner_text()
    choose(plant.locator('[data-action=close]'))
    choose(paper.locator('[data-action=close]'))

    # The atlas preserves the offer and its deadline. A deliberate early share purchase stays possible.
    choose(page.locator('[data-tool=region]'))
    entry = atlas.locator('[data-map="1"]')
    assert 'Kapital gesucht' in entry.inner_text() and '49 M · Frist bis Feb 1951' in entry.inner_text()
    choose(entry.locator('[data-action="visit:1"]'))
    choose(plant.locator('[data-action="aid:haggle"]'))
    assert js('plantAt(state,1).rival.deal.counter && state.money===foundingCash')
    choose(plant.locator('[data-action=returnAtlas]'))
    assert js("toolView.chosen===1")
    choose(entry.locator('[data-action="stakeAt:1"]'))
    choose(plant.locator('[data-action="shares:1"]'))
    assert js('holding(plantAt(state,1))===1 && state.money===foundingCash-4.8')
    assert 'Beteiligung · 1 %' in notice.inner_text()
    choose(plant.locator('[data-action="shares:-1"]'))
    assert not notice.count()

    # A signed delivery creates a live alert. Reload also removes the old unspecific card for the other firm.
    assert js("""()=>{
        panels.replaceChildren()
        state.purchase=null
        beginVisit(state,2,'sell')
        advanceVisits(state,state.visit.trip.total)
        if(!signVisit(state,0)) return false
        returnFromVisit(state)
        advanceVisits(state,state.visit.trip.total)
        onAnnouncement(state,'Kroll & Söhne · Kapital gesucht','warning','region','rival-help')
        return state.purchase.source===2 && saveLocal('resume')
    }""")
    page.reload(timeout=30000)
    notice.wait_for()
    assert not page.locator('#notifications [data-panel=region]').count()
    assert notice.count() == 1 and 'Schön & Färber' in notice.inner_text()
    for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{languageChoice=code;updateLanguage()}', lang)
        assert js("tr('Geldnot · Dein Lieferant')") in notice.inner_text()
        assert ('Geldnot' in notice.inner_text()) == (lang == 'de')
        assert notice.locator('span').evaluate('el=>el.scrollWidth<=el.clientWidth'), lang
    choose(notice.locator('.notice-link'))
    assert js('siteIndex===2 && !decisionDesk.open && !speed')
    assert '102 M · Frist bis Feb 1951' in plant.inner_text()
    page.wait_for_function("""()=>{
        const [u,v]=iso(...plantPoint(2)),map=world.getBoundingClientRect()
        return document.elementFromPoint(map.left+camera.x+u*camera.scale,map.top+camera.y+v*camera.scale)===world
    }""")
    choose(plant.locator('[data-action="aid:decline"]'))
    assert not notice.count() and js('plantAt(state,2).rival.deal.declined && state.purchase.source===2')


def check_boycott(page):
    js = page.evaluate
    prompt = page.locator('#decisionDesk #win-boycott')
    notice = page.locator('#notifications .notice:has([data-panel=plant])')
    plant = page.locator('#win-plant')
    for touch in (False, True):
        # A demand must not target the other firm that was already open under the modal.
        width, height = (390, 844) if touch else (1330, 820)
        page.set_viewport_size({'width': width, 'height': height})
        js("""()=>{
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity)
            state.month=state.network.lastMonth=24
            state.time=state.month*MONTH
            state.money=1000
            publish(state)
            showSite(1)
            visitSite(1)
            finishTalks(state,{from:2,to:6,kind:'alliance'})
            setSpeed(3)
            updateUI(true)
        }""")
        assert prompt.is_visible() and not notice.count()
        for text in ('Schön & Färber', 'Kein Handel', 'Flink Motorradbau', 'Weißblech', '40 M', 'Blech & Co.'):
            assert text in prompt.inner_text(), text
        page.keyboard.press('Escape')
        page.mouse.click(1, 1)
        assert js('decisionDesk.open && !clockRunning() && siteIndex===1 && speed===3')
        js('advanceBackground()')
        assert js('state.time===24*MONTH && state.money===1000')
        js('setSpeed(0)')
        if not touch:
            assert js("saveLocal('resume')")
            page.reload()
            prompt.wait_for()
            js('setHints("off"); visitSite(1); updateUI(true)')
        hit = 'tap' if touch else 'click'
        getattr(prompt.locator('[data-action="aid:decline"]'), hit)()
        assert js('!decisionDesk.open && speed===0 && siteIndex===1 && state.network.boycott.id===2')
        assert 'Boykott gegen dich' in notice.inner_text() and 'Schön & Färber' in notice.inner_text()
        assert not page.locator('#win-region').count()
        page.wait_for_function("""()=>{
            const el=$('#notifications .notice:has([data-panel=plant]) span')
            return el.scrollWidth<=el.clientWidth && el.getBoundingClientRect().bottom<=notificationShelf.getBoundingClientRect().bottom
        }""")
        getattr(notice.locator('.notice-link'), hit)()
        assert js('siteIndex===2 && !decisionDesk.open && state.money===1000')
        assert notice.count() == 1 and not page.locator('#win-region').count()
        getattr(notice.locator('..').locator('.clear-notice'), hit)()
        assert not notice.count()
        assert 'Letzter Boykottmonat' in plant.inner_text() and not plant.locator('[data-action="aid:pay"]').count()
        page.wait_for_function("""()=>{
            const [u,v]=iso(...plantPoint(2)),map=world.getBoundingClientRect()
            return document.elementFromPoint(map.left+camera.x+u*camera.scale,map.top+camera.y+v*camera.scale)===world
        }""")

    # A payment made from a paused dialog clears the demand once and preserves the original game speed.
    js("""()=>{
        state=startShift(state.identity)
        state.month=state.network.lastMonth=24
        state.time=state.month*MONTH
        state.money=1000
        finishTalks(state,{from:2,to:6,kind:'alliance'})
        updateUI(true)
    }""")
    prompt.locator('[data-action="aid:pay"]').tap()
    assert js('!decisionDesk.open && !state.network.boycott && speed===0 && state.money===960')
    assert not notice.count()

    # Filing a complaint shows the charge, date and current supply risk before committing.
    page.set_viewport_size({'width': 320, 'height': 640})
    js("""()=>{
        panels.replaceChildren()
        state=startShift(state.identity)
        state.month=state.network.lastMonth=24
        state.time=state.month*MONTH
        state.money=4.99
        state.available[0]=59
        finishTalks(state,{from:2,to:6,kind:'alliance'})
        updateUI(true)
    }""")
    report = prompt.locator('[data-action="requestAudit:2"]')
    assert report.is_disabled() and 'Zu wenig Geld' in report.inner_text()
    assert '4,99' in prompt.inner_text()
    js("state.money=5; updateUI(true)")
    for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{languageChoice=code;updateLanguage();updateUI(true)}', lang)
        for text in js("[tr('Stadtprüfung'),tr('Weißblech'),tr(dateAt(25)),'14','59','5 M']"):
            assert text in report.inner_text(), (lang, text, report.inner_text())
        assert report.is_enabled() and report.get_attribute('data-intent') == 'accept'
        assert prompt.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth'), lang
        assert prompt.locator('[data-action="aid:decline"]').evaluate("""el=>
            el.getBoundingClientRect().bottom<=el.closest('.content').getBoundingClientRect().bottom"""), lang
    report.tap()
    assert js('!decisionDesk.open && !speed && !state.money && state.available[0]===14')
    page.reload()
    page.wait_for_function('hasControl && state.month===24')
    assert js('!decisionDesk.open && !state.money && state.available[0]===14')
    notice.locator('.notice-link').tap()
    assert 'Lieferboykott bis zur Prüfung' in plant.inner_text()
    assert not plant.locator('[data-action^="aid:"]').count()

    # A pending takeover bid leaves town hall accessible. Reporting the partner has the same price and risk.
    js("""()=>{
        panels.replaceChildren()
        state=startShift(state.identity)
        state.month=state.network.lastMonth=24
        state.time=state.month*MONTH
        state.money=1000
        state.available[0]=59
        finishTalks(state,{from:2,to:6,kind:'alliance'})
        if(!bidForPlant(state,2,1)) throw Error('bid')
        openPanel('mayor')
        updateUI(true)
    }""")
    mayor = page.locator('#win-mayor')
    for rival in (2, 6):
        request = mayor.locator(f'[data-action="requestAudit:{rival}"]')
        assert 'einmalig 5 M' in request.inner_text()
        assert 'Weißblech · 14 statt 59 Stück' in request.inner_text()
    mayor.locator('[data-action="requestAudit:6"]').tap()
    assert js('state.money===995 && state.available[0]===14 && plantAt(state,6).rival.audit.due===25')
    assert mayor.is_visible() and not mayor.locator('[data-action^="requestAudit:"]').count()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1330, 'height': 820}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri())
        page.set_default_timeout(5000)
        found_company(page)
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator(f'[data-action="{action}"]:visible').first.click()

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-rivals-{name}.png')

        def meet_hand(site, slot):
            point = js("""([site, slot])=>{
                panels.replaceChildren()
                showSite(site)
                render(state)
                const h=hits.find(item=>item.id==='insider:'+site+':'+slot)
                const b=world.getBoundingClientRect()
                return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h-47)*camera.scale]
            }""", [site, slot])
            page.mouse.click(*point)
            assert js('[siteIndex, privateTalk?.slot]') == [site, slot], (point, js('pointer.over?.id'))

        check_rescue(page, False)

        # Both the envelope and the saved warning open the right employee's file.
        point = js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity)
            tick(state)
            state.mood=23
            startApproach(state,plantAt(state,2),state.workers[0],'stop')
            state=deserialize(serialize(state))
            focusMap(...iso(...staffPoint(state,state.workers[0])),1.35)
            render(state)
            updateUI(true)
            const h=hits.find(item=>item.detail==='Fragwürdiges Angebot')
            const b=world.getBoundingClientRect()
            return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        page.mouse.click(*point)
        assert page.locator('#win-workerTalk [data-action="retain:0"]').is_visible(), (point, js('pointer.over?.id'))
        js('panels.replaceChildren()')
        page.locator('#notifications [data-event="approach"] .alarm-action').click()
        assert 'Auftragsbuch' in page.locator('#win-worker').inner_text()
        capture('counterspy')
        click('retain:0')
        assert js('!state.network.approach && state.money===foundingCash-18')
        assert not page.locator('#notifications [data-event="approach"]').count()

        # Ignoring the offer stops the line. The emergency payment is available from the alert itself.
        js("""()=>{
            panels.replaceChildren()
            state=startShift(state.identity)
            state.network.competition={seed:1000}
            state.mood=23
            startApproach(state,plantAt(state,2),state.workers[0],'stop')
            state.month=2
            state.time=2*MONTH
            publish(state)
            approachMonth(state,state.network.plants)
            updateUI(true)
        }""")
        assert js("state.incident.kind==='Sabotage'")
        page.locator('#notifications [data-event="incident"] .alarm-action').click()
        assert js('!state.incident && state.money===foundingCash-48')

        # A paid informant survives a reload. Buying plans leads to the right product, with prerequisites intact.
        js("""setSpeed(0)
            setHints('off')
            state=startShift(state.identity)
            state.network.competition={seed:1000}
            state.money=4000
            updateUI(true)""")
        meet_hand(5, 1)
        assert not page.locator('[data-action="confide:recruit"]').count()
        meet_hand(5, 0)
        capture('hand')
        assert js("!hits.some(h=>h.id?.startsWith('site:5:'))")
        click('confide:tip')
        assert js("!canSeeWorks(state,plantAt(state,5))")
        assert page.locator('[data-action^="insideBid:"]').count()
        click('confide:recruit')
        js('state=deserialize(serialize(state)); visitSite(5); updateUI(true); render(state)')
        assert js("hits.some(h=>h.id==='site:5:0')")
        click('meetHand:0')
        capture('paid')
        click('steal:10')
        assert js("()=>{render(state);return !hits.some(h=>h.id?.startsWith('site:5:'))}")
        assert js('state.network.dossiers.includes(10) && !state.skills.includes(10)')
        click('catalog:10')
        page.locator('#win-catalog [data-fold=catalog-study] > summary').click()
        assert page.locator('#win-catalog [data-action="research:20"]').is_disabled()
        assert 'Fremde Pläne' in page.locator('#win-catalog').inner_text()

        # The group of machine and workplace targets must not cover the supplier's operator.
        meet_hand(1, 0)
        js('state.network.competition={seed:1000}')
        click('confide:recruit')
        click('confide:stop')
        assert js("!plantAt(state,1).open && plantAt(state,1).rival.incident.kind==='sabotage'")
        capture('sabotage')

        # Render the whole journey, including bends, from the same world pose used for collision checks.
        js("""setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity,9)
            state.month=state.network.lastMonth=24
            state.time=state.month*MONTH
            state.money=100000
            publish(state)
            companyTrip(state,plantAt(state,2),plantAt(state,6),'alliance')
            updateUI(true)""")
        for zoom in [.74, 1.65]:
            for back, leg, offset in [(False, 0, .6), (False, 1, 6), (False, 2, 1),
                                      (True, 0, .4), (True, 1, .3), (True, 1, 6), (True, 1, 16.8), (True, 2, 1)]:
                assert js("""([back,leg,offset,zoom])=>{
                    const t=state.network.meeting
                    Object.assign(t,{returning:back,leg,offset,wait:0,queued:false})
                    const {x,y}=tripPose(t)
                    focusMap(...iso(x,y),zoom,false)
                    render(state)
                    return hits.some(h=>h.id==='site:2'&&h.detail==='Geschäftsbesuch')
                }""", [back, leg, offset, zoom])
                if zoom > 1 and leg == 1 and offset == 6:
                    capture('return' if back else 'visit')

        js("""finishTalks(state,state.network.meeting)
            delete state.network.meeting
            state=deserialize(serialize(state))
            showSite(2)
            visitSite(2)
            updateUI(true)""")
        assert 'Lieferboykott' in page.locator('#decisionDesk').inner_text()
        capture('demand')
        page.locator('#decisionDesk [data-action="requestAudit:2"]').click()
        assert js('!decisionDesk.open && state.money===99995 && plantAt(state,2).rival.audit.tip')
        pending = page.locator('#notifications .notice:has([data-panel=plant])')
        assert 'Prüfung' in pending.inner_text()
        js('visitSite(1)')
        pending.locator('.notice-link').click()
        assert js('siteIndex===2') and not page.locator('#win-region').count()
        assert 'Lieferboykott' in page.locator('#win-plant').inner_text()
        click('diplomacy')
        capture('deal')
        js("""state.month++
            state.time=state.month*MONTH
            publish(state)
            inspectRival(state,plantAt(state,2))
            panels.replaceChildren()
            openPanel('paper')
            updateUI(true)""")
        click('today')
        assert 'Prüfer finden' in page.locator('#win-paper').inner_text()
        click('visit:2')
        assert not js('plantAt(state,2).rival.deal')
        js('panels.replaceChildren();showSite(4);visitSite(4);updateUI(true)')
        click('diplomacy')
        click('gesture:gift')
        click('accord:ring')
        assert 'Duopol' in page.locator('#win-plant').inner_text()
        capture('ring')

        # Jump forward to a new district, with a large licensed workshop and a real chain of inputs.
        js("""panels.replaceChildren()
            state=startShift(state.identity)
            state.money=100000
            state.month=state.network.lastMonth=900
            state.time=state.month*MONTH+1
            openIndustries(state)
            publish(state)
            state.network.land={106:{price:150,owner:7,plan:{founder:7,product:53,opening:900}}}
            openBranches(state)
            advanceNetwork(state,1)
            state=deserialize(serialize(state))
            showSite(106)
            visitSite(106)
            render(state)
            updateUI(true)""")
        assert js("!hits.some(h=>h.id?.startsWith('site:106:'))")
        assert js("hits.some(h=>h.id==='site:106' && h.nameplate && h.detail===products[53].name+' · Reich & Weite E-Mobile · Modell Watt')")
        assert not page.locator('[data-action^="worksFocus:"]').count()

        # The parent can give a tour of one remote branch without opening the whole group.
        js('changeTrust(plantAt(state,7),4)')
        click('visit:7')
        click('appointment:boss:7')
        js('state.visit.elapsed=state.visit.trip.total;advanceVisits(state,.1);updateUI(true)')
        click('appointment:tour:106')
        assert js("()=>{render(state);return !following && !decisionDesk.open && siteIndex===106 && !canSeeWorks(state,plantAt(state,7))}")
        assert js("hits.filter(h=>h.id?.startsWith('site:106:')).length===worksRecipes[53].stages.length")
        capture('works')
        click('worksFocus:3')
        click('shares:51')
        click('worksPause:3')
        assert js('plantAt(deserialize(serialize(state)),106).shop.tools[3].paused')

        js("""panels.replaceChildren()
            const otherPlant=plantAt(state,2)
            rivalAccount(otherPlant).cash=-10
            rescueCall(state,otherPlant)
            showSite(2)
            visitSite(2)
            updateUI(true)""")
        click('aid:haggle')
        click('aid:control')
        assert js('holding(plantAt(state,2))===51')
        for kind in ['fire', 'accident', 'water']:
            js("""kind=>{
                panels.replaceChildren()
                const p=plantAt(state,1)
                delete rivalAccount(p).incident
                p.open=true
                rivalIncident(state,p,kind)
                showSite(1)
                render(state)
            }""", kind)
            capture(kind)
        # Touch emulation changes pointer handling, so exercise the decision in a separate context.
        touch_page = browser.new_page(locale='de-DE', has_touch=True)
        touch_page.on('pageerror', lambda error: errors.append(str(error)))
        touch_page.goto(page.url)
        touch_page.set_default_timeout(5000)
        found_company(touch_page)
        check_rescue(touch_page, True)
        check_boycott(touch_page)
        assert not errors, errors[:2]
        print(engine.name, 'rival diplomacy, takeovers and director visits OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
