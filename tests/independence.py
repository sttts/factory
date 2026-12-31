"""Run the six independence lessons through their usual windows in the offline game."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


def play(browser, width, out):
    touch = width < 600
    page = browser.new_page(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(10000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=50000)
    found_company(page, company='Kleineisen & Co.')
    guide = page.locator('#win-guide')
    primary = guide.locator('.primary-action').first
    titles = {}

    def press(control):
        control.tap() if touch else control.click()
        assert not errors, errors

    def snapshot(key, label=None):
        assert not errors, errors
        assert guide.locator('.independence').get_attribute('data-step') == key, guide.inner_text()
        assert guide.locator('[data-goal]').first.get_attribute('data-goal') == key
        if width == 360 and not label:
            for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
                select_language(page, lang)
                title = guide.locator('.guide-head b').inner_text()
                assert title and title not in titles.setdefault(lang, set()), (key, lang, title)
                titles[lang].add(title)
                assert title == page.locator('#guide span').inner_text(), (key, lang)
                assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (key, lang)
                if key in ['cover', 'doubleOutput'] and lang != 'de':
                    body = guide.inner_text()
                    assert not any(term in body for term in ('Keine passende Bewerbung', 'Fertigungskraft',
                                   'In den letzten', 'Bewerbungen öffnen', 'Den Teiletransport', 'Prüfe die Bewerbung',
                                   'Rücklage gedeckt')), body
        if out:
            page.mouse.move(2, 2)
            guide.screenshot(path=out / f'chapter2-{label or key}-{width}.png')

    def visit(name):
        before = js('serialize(state)')

        # A slow first frame must not use up the ripple before the machine is clickable.
        if width == 360 and name == 'press1':
            js("""()=>{
                const style=document.createElement('style')
                style.textContent='canvas {pointer-events:none !important}'
                document.addEventListener('click',()=>{
                    document.head.append(style)
                    setTimeout(()=>style.remove(),700)
                },{once:true,capture:true})
            }""")

        # Observe the first visible frame even if the browser reports the tap after the animation.
        js("""()=>{
            window.routeHit=null
            function watch() {
                const el=document.querySelector('.goal-route.visible')
                if(!el) return requestAnimationFrame(watch)
                const {left,top,width,height}=el.getBoundingClientRect()
                const hit=document.elementFromPoint(left,top)
                window.routeHit=width>0 && height>0 && getComputedStyle(el).visibility==='visible' &&
                    (hit===world||!!hit?.closest('button'))
            }
            document.addEventListener('click',()=>requestAnimationFrame(watch),{once:true,capture:true})
        }""")
        press(primary)
        window = page.locator('#win-' + name)
        assert window.is_visible(), js('panels.lastElementChild.id')
        page.wait_for_function('window.routeHit!==null')
        assert js('window.routeHit'), name

        # A covered centre must leave a clickable point on the very same machine.
        if width == 390 and name == 'press0':
            assert js("""()=>{
                const machine=state.presses[0], hit=hits.find(h=>floorMachine(state,h)===machine)
                const rect=world.getBoundingClientRect()
                const x=rect.left+camera.x+(hit.u+hit.w/2)*camera.scale
                const cover=document.createElement('div')
                cover.style.cssText='position:fixed;inset:0 auto 0 '+(x-3)+'px;width:6px;z-index:999'
                document.body.append(cover)
                try {
                    const [px,py]=goalMachinePoint(machine)
                    return document.elementFromPoint(px,py)===world &&
                        floorMachine(state,mapHit(...screenToMap(px-rect.left,py-rect.top)))===machine
                } finally {
                    cover.remove()
                }
            }""")
        assert js('serialize(state)') == before, name
        return window

    def close(window):
        press(window.locator('.title [data-action=close]').first)
        assert guide.is_visible()

    def advance(condition, limit=2300):
        js("""([limit,until])=>{
            const s=state
            for(let i=0;i<limit;i++) {
                if(until==='research'&&!s.research||
                    until==='output'&&careerDone(s,'modernize')||s.time>=until) break
                tick(s,.1,false)
            }
            updateUI(true)
        }""", [limit, condition])
        assert not errors, errors

    # Start right after the first chapter. Only the player can authorize the three routines.
    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        const s=state=startShift(state.identity,1,112350)

        // Keep the original chapter's four-set transfers through the staffing intervention.
        delete s.collection
        arrangeWorkshop(s,0)
        s.money=780
        careerFirst(s,'chapter1')
        chooseAmbition(s,'auto')
        updateUI(true)
        openPanel('guide')
    }""")
    snapshot('routines')
    for count, name, command in [(0, 'market', 'autoBuy'), (1, 'product', 'autoOrder'),
                                 (2, 'press0', 'care'), (2, 'press1', 'care')]:
        assert js('routineStatus(state).count') == count
        target = visit(name)
        press(target.locator('[data-action=' + command + ']').first)
        close(target)
    # The workshop also uses component machines. Follow each remaining action at its real station.
    uncovered = js("""()=>{
        const s=state
        const {tools}=routineStatus(s)
        return tools.filter(drive=>!careEnabled(s,drive)).map(drive=>machineKey(serviceMachine(s,drive)))
    }""")
    assert uncovered, 'toolboxes must include their active component workshop'
    for key in uncovered:
        assert js('routineStatus(state).count') == 2
        target = visit('object')
        assert js('machineKey($("#win-object").objectTarget)') == key
        press(target.locator('[data-action=care]').first)
        close(target)
    assert js("careerDone(state,'routines')&&!careerDone(state,'reserve')")
    advance(66)
    snapshot('reserve')
    calendar = visit('cash')
    assert calendar.locator('[data-fold=operating-reserve]').evaluate('el=>el.open')
    close(calendar)
    js('state=deserialize(serialize(state));updateUI(true)')
    advance(89)
    assert js("!careerDone(state,'reserve') && reserveStatus(state).days>=89")
    advance(91)
    assert js("careerDone(state,'reserve') && state.guideTarget.tech===productTech(15)")
    before_study = js('serialize(state)')
    proof = js("certificateDetail(state,state.achievements.reserve)")
    assert 'Eigene Kasse' in proof and 'NaN' not in proof and 'undefined' not in proof

    # Preview the two later lessons from the compact chapter list without changing the pin.
    press(guide.locator('[data-action="panel:career"]'))
    career = page.locator('#win-career')
    assert not career.locator('.independence').count()
    for key in ['cover', 'doubleOutput']:
        press(career.locator(f'.chapter-checks [data-action="goalPreview:{key}"]'))
        candidate = page.locator('#win-goalPreview')
        assert candidate.locator(f'.independence[data-step="{key}"]').is_visible()
        assert not candidate.locator('[data-action^="hire:"],[data-action=newAdvert],[data-action^="advertiseJob:"]').count()
        press(candidate.locator('[data-action=goalBack]'))
        assert career.is_visible() and js('serialize(state)') == before_study
    close(career)

    # Show the same project's funding gap and full price without posting a lab bill on navigation.
    js("state.money=428;updateUI(true)")
    assert js("nextGuideGoal(state).need==='cash' && nextGuideGoal(state).funding.required===474")
    snapshot('invention')
    preview = visit('lab')
    assert '46' in preview.locator('.lab-cost .retrofit-issue').inner_text()
    assert preview.locator('[data-action^="research:"]').first.is_enabled()
    close(preview)
    js("state.money=780;updateUI(true)")
    lab = visit('lab')
    press(lab.locator('button[data-action^="research:"]').first)
    close(lab)
    assert js('state.money===630 && nextGuideGoal(state).project.cost===24')
    advance(126)
    snapshot('invention', 'running')
    advance('research')
    if page.locator('#win-patents').is_visible():
        close(page.locator('#win-patents'))
    snapshot('modernize')
    key = js('state.guideTarget.machine')
    assert key == 'a1'
    before = js('state.money')
    machine = visit('press0')

    # Wider fallback fonts can move the cart label onto the selected press on a narrow phone.
    if width == 360:
        assert js("""()=>{
            const measure=ctx.measureText, press=state.presses[0]
            try {
                for(const ratio of [1,1.14,1.25,1.5]) {
                    ctx.measureText=function(t){return {width:measure.call(this,t).width*ratio}}
                    render(state)
                    if(!goalMachinePoint(press)) return false
                }
                return true
            } finally {
                ctx.measureText=measure
                render(state)
            }
        }""")
    press(machine.locator('.retrofit-offer button[data-action^="orderRetrofit:"]').first)
    close(machine)
    assert js('bankAmount(state.money+24)') == before
    snapshot('modernize', 'building')

    # Separate the handover from a production stroke that may occur on the very same tick.
    js("advanceRetrofits(state,nextGuideGoal(state).project.quote.remaining);updateUI(true)")
    assert js("state.firstRetrofit && !careerDone(state,'modernize') && !careerDone(state,'chapter2')")
    snapshot('modernize', 'trial')
    advance('output')
    assert js("!careerDone(state,'chapter2') && state.achievements.modernize.machine") == key

    # A transport applicant cannot fill in at a machine. Opening the inbox does not post an advert.
    js("""()=>{
        const s=state
        s.money=650
        s.applicants=[{...candidate(s),job:'Transport'}]
        updateUI(true)
    }""")
    snapshot('cover')
    assert 'Keine passende Bewerbung' in guide.inner_text(), guide.inner_text()
    assert '≈' in guide.locator('.hire-rate').inner_text()
    inbox = visit('hire')
    assert 'Bewerbungen' in inbox.locator('.title').inner_text()
    assert not inbox.locator('.job-popup').count()
    press(inbox.locator('[data-action=newAdvert]'))
    press(inbox.locator('[data-action=jobMenu]'))
    press(inbox.locator('[data-action="jobChoice:Fertigung"]'))
    press(inbox.locator('[data-action="advertiseJob:Fertigung"]'))
    close(inbox)
    assert 'Ausschreibung' in guide.inner_text() and js("state.jobAds.includes('Fertigung')")

    # An unsolicited production applicant belongs in the normal mailbox. Check the wage before hiring.
    js("""()=>{
        const s=state
        withdrawAdvert(s,'Fertigung')
        s.applicants.push({...candidate(s),job:'Fertigung',name:'Greta Dorn'})
        s.money=220
        updateUI(true)
    }""")
    assert 'fehlen der Rücklage' in guide.inner_text() and not guide.locator('.hire-budget').count()
    close(visit('cash'))
    js('state.money=650; updateUI(true)')
    assert 'Initiativbewerbungen' in guide.inner_text()
    snapshot('cover','application')
    assert 'Rücklage gedeckt' in guide.inner_text() and '≈' not in guide.locator('.hire-rate').inner_text()
    inbox = visit('hire')
    assert inbox.locator('[data-fold=spontaneous]').evaluate('el=>el.open')
    press(inbox.locator('[data-action="hire:1"]'))
    close(inbox)
    advance(js('state.time+5'))
    assert js("careerDone(state,'cover')&&!careerDone(state,'chapter2')")

    # Observe a cart constraint in this product's time series, then open the real transport letter.
    js("""()=>{
        const s=state
        s.workshopPacks=Array.from({length:68},(_,i)=>s.time-68+i)
        const now=problemSecond(s.time)
        const key=meterLine(s.job)+'cart:'
        // Production and packing waited together with a complete load available.
        for(const row of s.lineMeters.days.filter(r=>r.day<=now).slice(-70)) {
            Object.assign(row.values,{[key+'pickup']:1,[key+'both']:1})
        }
        updateUI(true)
    }""")
    # No primary action is prescribed. Each idea explains a trade-off before navigation.
    original_primary = primary
    primary = guide.locator('.output-voice button').first

    def idea(key):
        pick = guide.locator(f'[data-action="outputIdea:{key}"]')
        press(pick)
        assert pick.get_attribute('aria-pressed') == 'true'
        assert not guide.locator('.output-links .primary-action').count()

    assert guide.locator('[data-fold=output-ideas]').evaluate('el=>el.open')
    assert guide.locator('.output-ideas button').count() == 8
    assert not guide.locator('.output-ideas [aria-pressed=true]').count()
    idea('staff')
    snapshot('doubleOutput')
    assert '68 / ' in guide.inner_text() and 'Transport' in guide.inner_text(), guide.inner_text()

    # Keep the whole driver in the portrait when the cart reverses.
    portraits = js("""()=>{
        const s=state, bounds=[]
        for(const away of [false,true]) for(const heading of [-1,1]) {
            const scene={...s,cart:{...s.cart,heading,away,next:null,handoff:0,load:0,stopped:false}}
            const canvas=document.createElement('canvas')
            stationPortrait(canvas,scene,scene.cart)

            // Read each frame once, including the driver and both margins.
            const {width,height}=canvas
            const data=canvas.getContext('2d').getImageData(0,0,width,height).data
            const pixels=new Uint32Array(data.buffer)
            const top=Math.floor(pixels.findIndex(Boolean)/width)
            const bottom=Math.floor(pixels.findLastIndex(Boolean)/width)
            bounds.push({away,heading,top,bottom,height})
        }
        return bounds
    }""")
    for frame in portraits:
        # The cap sits lower in the return view. A trolley alone must fail in either direction.
        assert 4 <= frame['top'] <= (55 if frame['away'] else 25), portraits
        assert 125 <= frame['bottom'] < frame['height'] - 4, portraits

    if width == 360:
        page.set_viewport_size({'width': 320, 'height': 655})
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        page.set_viewport_size({'width': width, 'height': 820})
    inbox = visit('hire')
    assert inbox.locator('[data-fold=spontaneous]').evaluate('el=>el.open')
    close(inbox)
    js("""()=>{
        const s=state
        s.applicants=[]
        updateUI(true)
    }""")
    assert 'Keine passende Bewerbung' in guide.inner_text() and 'Transport' in guide.inner_text()
    close(visit('hire'))

    # A busy cart does not justify another wage when last month's packing rate is already sufficient.
    js("state.workshopPacks=Array.from({length:34},(_,i)=>state.time-29+i*.8);updateUI(true)")
    assert guide.locator('[data-action="outputVisit:production"]').is_visible() and 'Tempo' in guide.inner_text()
    assert not guide.locator('[data-action^="followGoal:recruit"]').count()
    js("""()=>{
        const s=state
        const n=workshopTarget
        s.workshopPacks=Array.from({length:n-1},(_,i)=>s.time-80+i*80/n)
        careerPack(s,dispatchLot(s),employee(s,3))
        checkChapters(s)
        updateUI(true)
    }""")
    assert js("careerDone(deserialize(serialize(state)),'chapter2') && activeChapter(state)===2")

    # When a second cart relieves transport, both views point to the slower press and the ordinary quote.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.money=1000
        s.time=40
        s.month=1
        s.stock[0]=120
        s.purchase=null
        grantTechnology(s,1)
        grantTechnology(s,9)
        Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:startingWage(2),trait:0})
        if(!hire(s,0)) throw Error('recruitment')
        roster(s,mapOf(s))
        careerFirst(s,'chapter1')
        chooseAmbition(s,'doubleOutput')
        updateUI(true)
        openPanel('guide')
    }""")
    key = js('machineKey(state.presses[1])')
    action = f'inspectRetrofit:{key}'
    idea('upgrade')
    assert primary.get_attribute('data-action') == action, guide.inner_text()
    if width == 360:
        page.set_viewport_size({'width': 320, 'height': 655})
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            body = guide.inner_text()
            assert '{0}' not in body and ('Schätzung für die Linie' in body) == (lang == 'de'), body
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), body
        page.set_viewport_size({'width': width, 'height': 820})
    estimate = js('outputEstimate(throughputUpgrade(state).q)')
    assert estimate in guide.inner_text() and '2,7' in estimate and '24 M' in guide.inner_text(), guide.inner_text()
    snapshot('doubleOutput', 'capacity')
    js("state.workshopPacks=Array.from({length:34},(_,i)=>state.time-29+i*.8);updateUI(true)")
    assert guide.locator('[data-action="outputVisit:production"]').is_visible()
    assert not guide.locator('[data-action^="inspectRetrofit:"]').count()
    js("delete state.workshopPacks;updateUI(true)")
    station = visit('press1')
    assert station.locator('.retrofit-offer').is_visible()
    close(station)
    before = js('serialize(state)')
    press(guide.locator('[data-action="outputVisit:analysis"]'))
    issues = page.locator('#win-constraints')
    assert issues.evaluate('w=>w.scope===0 && w.days===90')
    assert issues.locator('.meter-map').is_visible()
    press(issues.locator('[data-action="floorPeriod:live"]'))
    press(issues.locator('.meter-remedy > summary'))
    assert estimate in issues.inner_text(), issues.inner_text()
    recommendation = issues.locator('.fix-option.best button')
    assert recommendation.get_attribute('data-action') == action
    if out:
        issues.screenshot(path=out / f'chapter2-constraint-{width}.png')
    press(issues.locator('[data-action="floorPeriod:month"]'))
    assert issues.locator('.meter-map').is_visible() and not recommendation.count()
    press(issues.locator('[data-action="floorPeriod:live"]'))
    press(issues.locator('.meter-remedy > summary'))
    assert estimate in issues.inner_text() and recommendation.get_attribute('data-action') == action
    press(recommendation)
    assert station.locator('.retrofit-offer').is_visible()
    assert js('serialize(state)') == before

    # A missing profitable design opens the ordinary lab. The price includes no automatic purchase.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.money=1000
        s.stock[0]=120
        s.purchase=null
        Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:startingWage(2),trait:0})
        if(!hire(s,0)) throw Error('recruitment')
        roster(s,mapOf(s))
        careerFirst(s,'chapter1')
        chooseAmbition(s,'doubleOutput')
        updateUI(true)
        openPanel('guide')
    }""")

    def check_investment(label, text):
        snapshot('doubleOutput', label)
        if width != 360:
            return
        page.set_viewport_size({'width': 320, 'height': 655})
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            body = guide.inner_text()
            assert '{0}' not in body and (text in body) == (lang == 'de'), body
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), body
        page.set_viewport_size({'width': width, 'height': 820})

    idea('upgrade')
    assert primary.get_attribute('data-action') == 'readTech:1/a2', guide.inner_text()
    check_investment('output-study', 'Erst forschen')
    lab = visit('lab')
    assert lab.locator('[data-action="research:1"]').is_visible()
    flow = lab.locator('.lab-flow[data-key="a2"]')
    assert '33,9 → 36,6' in flow.locator('.lab-flow-shipping').inner_text()
    before = js('serialize(state)')
    press(flow.locator('[data-action="inspectRetrofit:a2"]'))
    assert station.locator('.retrofit-offer').is_visible() and js('serialize(state)') == before
    press(station.locator('.title [data-action=close]').first)
    assert lab.is_visible() and flow.is_visible()
    close(lab)

    # Pay for real parts, restore the partly modernised line, then discard a connected conveyor proposal.
    js("""()=>{
        const s=state
        s.job=signedOrder(s,s.job)
        grantTechnology(s,1)
        grantTechnology(s,9)
        for(const machine of [...s.presses,...mainTables(s).slice(0,1),...s.presses]) {
            const q=retrofitQuote(s,machine)
            if(!orderRetrofit(s,q.token)) throw Error(q.status)
            advanceRetrofits(s,q.seconds)
        }
        recordWorkshopOutput(s,0)
        state=deserialize(serialize(s))
        updateUI(true)
    }""")
    idea('belt')
    assert primary.get_attribute('data-action') == 'followGoal:packingBelt', guide.inner_text()
    assert '107 M' in guide.inner_text() and '75 M' in guide.inner_text()
    check_investment('output-belt', 'Stimme Zuführung')
    before = js('serialize(state)')
    if touch:
        press(primary)
    else:
        primary.press('Enter')
    planner = page.locator('#planner')
    assert planner.is_visible() and js('floorPlan.result.cost===75 && servesProcess(floorPlan.draft,floorPlan.result.added[0])')
    assert js('serialize(state)') == before
    press(planner.locator('[data-edit=undo]'))
    press(planner.locator('[data-edit=discard]'))
    assert guide.is_visible() and js('serialize(state)') == before

    # With two handlers the unloading time still limits this order. A third application is never the shortcut.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,1,112350)
        arrangeWorkshop(s,0)
        s.money=1000
        s.stock[1]=120
        s.purchase=null
        Object.assign(s.applicants[0],{job:'Transport',ability:2,wage:3,trait:0})
        if(!hire(s,0)) throw Error('recruitment')
        roster(s,mapOf(s))
        grantTechnology(s,9)
        grantTechnology(s,productTech(startingIndustries[1].next))
        s.job=signedOrder(s,s.job)
        for(const m of [...s.presses,...s.presses]){
            const q=retrofitQuote(s,m)
            if(!orderRetrofit(s,q.token)) throw Error(q.status)
            advanceRetrofits(s,q.seconds)
        }
        s.time=12
        s.travel=.7
        const tick=problemSecond(s.time)
        s.problemHistory={tick,rows:[],scenes:[{start:tick-16,end:tick,id:'cart',product:1,cause:'busy',places:[]}]}
        careerFirst(s,'chapter1')
        chooseAmbition(s,'doubleOutput')
        updateUI(true)
        openPanel('guide')
    }""")
    idea('belt')
    assert primary.get_attribute('data-action') == 'followGoal:packingBelt', guide.inner_text()
    assert '75 M' in guide.inner_text() and 'bis zu 3 Stück' in guide.inner_text()
    check_investment('unloading', 'Das Förderband beschleunigt')
    js("state.workers.at(-1).sick=5;updateUI(true)")
    idea('staff')
    assert primary.get_attribute('data-action') == 'staffFor:Transport', guide.inner_text()
    assert not guide.locator('[data-action^="showApplicant:"],[data-action^="followGoal:recruit"]').count()
    close(visit('staffing'))
    js("delete state.workers.at(-1).sick;updateUI(true)")
    idea('belt')
    before = js('serialize(state)')
    press(primary)
    assert planner.is_visible() and js('floorPlan.result.cost===75 && serialize(state)') == before
    cash = js('state.money')
    press(planner.locator('[data-edit=order]'))
    assert guide.is_visible() and js('bankAmount(state.money+75)') == cash
    advance(js('state.time+20'))
    assert js('conveyorRate(deserialize(serialize(state)))===conveyorBoost')
    assert not guide.locator('[data-action="followGoal:packingBelt"]').count()

    # A real cart backlog opens an editable draft. A path sale must be visible before committing.
    for product in js('Object.keys(startingIndustries).map(Number)'):
        js("""([paved,product])=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,product,112350)
            arrangeWorkshop(s,1)
            s.money=1000
            careerFirst(s,'chapter1')
            chooseAmbition(s,'doubleOutput')
            sharedBreaks(s,false)
            buildDoor(s,6)
            if(paved) addBuilding(s,footprint('path',6,5,0))
            for(let i=0;i<workshopDays*secondsPerDay/step;i++){
                tick(s,step/secondsPerDay)
                if(i%60===0&&workshopRoutePlan(s)) break
            }
            updateUI(true)
            openPanel('guide')
        }""", [touch, product])
        idea('plan')
        shortcut = guide.locator('[data-action="followGoal:shorterRoute"]')
        assert shortcut.is_visible() and '4 → 2' in guide.inner_text(), guide.inner_text()
        assert ('Ein Wegstück wird verkauft.' in guide.inner_text()) == touch, guide.inner_text()
        snapshot('doubleOutput', f'shorter-route-{product}')
        assert not guide.locator('[data-action^="showApplicant:"],[data-action^="followGoal:recruit"]').count()
        pickups = js('cartStops(state).length')
        if width == 360:
            page.set_viewport_size({'width': 320, 'height': 655})
            for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
                select_language(page, lang)
                text = guide.inner_text()
                assert '4 → 2' in text and '{0}' not in text and '{1}' not in text, text
                assert ('Umbau ansehen' in text) == (lang == 'de'), text
                assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        before = js('serialize(state)')
        price = 11 if touch else 13
        planner = page.locator('#planner')
        press(shortcut)
        assert planner.is_visible() and js('floorPlan.result.moves.length===2')
        assert js('floorPlan.result.cost') == price and js('serialize(state)') == before
        if out:
            page.screenshot(path=out / f'chapter2-route-plan-{product}-{width}.png')
        press(planner.locator('[data-edit=undo]'))
        assert js('floorPlan.result.moves.length===1')
        press(planner.locator('[data-edit=discard]'))
        assert shortcut.is_visible() and js('serialize(state)') == before
        cash = js('state.money')
        press(shortcut)
        press(planner.locator('[data-edit=order]'))
        assert guide.is_visible() and not shortcut.count() and js('bankAmount(state.money)') == round(cash - price, 2)
        route = js('workshopWays(deserialize(serialize(state)))')
        assert (route['out'], route['back'], route['between']) == ((2, 4, 2) if pickups == 2 else (2, 2, 0))

    # A running order changes the instruments, never the product that earns the award.
    page.set_viewport_size({'width': width, 'height': 820})
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,1,112350)
        arrangeWorkshop(s,0)
        careerFirst(s,'chapter1')
        s.time=390
        s.month=13
        s.foundingProduct=0
        s.workshopPacks=Array.from({length:76},(_,i)=>s.time-80+i)
        chooseAmbition(s,'doubleOutput')
        updateUI(true)
        openPanel('guide')
    }""")
    selector = guide.locator('.desk-lines')
    assert not selector.count() and 'Werkzeugkästen' in guide.locator('.output-scope').inner_text()
    assert 'Zählt nicht zum Ziel' in guide.inner_text() and 'Zieltempo' not in guide.inner_text()
    assert '76 / 100' in guide.inner_text() and 'Blechdosen' in guide.inner_text()
    assert 'Hauptlinie' in js('goalHelp()')

    # The second line offers its own ordinary controls. No idea changes a policy on entry.
    js("""()=>{
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        careerFirst(s,'chapter1')
        s.time=390
        s.month=13
        s.skills=[0,1]
        s.workshopPacks=Array.from({length:76},(_,i)=>s.time-80+i)
        const machine=installBuilding(s,footprint('finish-metal',8,8,0))
        const table=installBuilding(s,footprint('bench',9,5,0))
        if(!commission(s,machine,table,1)) throw Error('missing line')
        startSideOrder(s,s.lines[0],{...s.contracts[1],product:1,qty:48,due:16})
        chooseAmbition(s,'doubleOutput')
        updateUI(true)
    }""")
    assert 'Zieltempo 34' in guide.inner_text()
    selector.select_option('1')
    assert 'Zählt nicht zum Ziel' in guide.inner_text() and '76 / 100' in guide.inner_text()
    before = js('serialize(state)')
    for key, tab in [('loads', 'loads'), ('buffer', 'release')]:
        if not touch and key == 'loads':
            pick = guide.locator('[data-action="outputIdea:loads"]')
            pick.hover()
            pick.focus()
            assert not primary.count()
            pick.press('Enter')
        else:
            idea(key)
        press(primary)
        board = page.locator('#win-production')
        assert board.evaluate('w=>[w.scope,w.controlTab,!!w.controlPopup]') == [1, tab, False]
        close(board)
        assert before == js('serialize(state)')

    idea('plan')
    primary.scroll_into_view_if_needed()
    content = guide.locator('.content')
    top = content.evaluate('e=>e.scrollTop')
    press(primary)
    press(page.locator('#planToggle'))
    assert selector.input_value() == '1' and guide.evaluate('w=>w.outputIdea') == 'plan'
    assert abs(content.evaluate('e=>e.scrollTop') - top) <= 1

    # Reopening an unfinished draft must not discard the proposed setting or apply it.
    selector.select_option('0')
    idea('loads')
    press(primary)
    press(board.locator('.meter-station').filter(has_text='Teilewagen').last)
    press(board.locator('[data-action="lineControl:local"]'))
    press(board.locator('[data-action="lineControl:override/half"]'))
    press(guide.locator('.title > span').first)
    press(guide.locator('[data-action="outputVisit:production"]'))
    assert board.evaluate('w=>[w.controlTab,w.controlPopup?.rule]') == ['loads', 'half']
    assert before == js('serialize(state)')
    close(board)

    # Maintenance selects a machine in the existing analysis. Normal analysis retains its history.
    for care in [True, False]:
        if care:
            idea('care')
            press(primary)
        else:
            press(guide.locator('[data-action="outputVisit:analysis"]'))
        desk = page.locator('#win-constraints')
        if care:
            desk.locator('.desk-lines').select_option('1')
            for interval in ['year', 'live', 'month']:
                press(desk.locator(f'[data-action="floorPeriod:{interval}"]'))
        assert desk.evaluate('w=>[w.scope,w.days,w.forService]') == [1, 30 if care else 90, care]
        assert not page.locator('#win-object').count()
        press(desk.locator('.meter-station[data-action^="deskMachine:"]').first)
        asset = page.locator('#win-object')
        if care:
            assert asset.locator('[data-action=lineMaintain],[data-action=machineCare],[data-action=service]').count()
        else:
            assert asset.evaluate('w=>w.review?.days') == 90
        close(asset)
        close(desk)
        selector.select_option('1')

    primary = original_primary

    # Reload an old lab goal after the final public release. The other lessons keep their own evidence.
    if width == 360:
        page.set_viewport_size({'width': width, 'height': 820})
        js("""data=>{
            panels.replaceChildren()
            const s=deserialize(data)
            chooseAmbition(s,'invention')
            s.month=releaseMonth(lastStandardYear)
            s.time=s.month*MONTH
            state=deserialize(serialize(s))
            updateUI(true)
            openPanel('career')
        }""", before_study)
        assert js("state.guideTarget.key==='modernize' && !careerDone(state,'invention')")
        career = page.locator('#win-career')
        assert career.locator('#chapter-1[aria-selected=true]').is_visible()
        assert career.locator('.goal-card[aria-current]').get_attribute('data-goal') == 'modernize'
        assert not career.locator('.goal-card[data-goal=invention]').count()
        checks = career.locator('.chapter-checks')
        assert checks.locator('i.passed').count() == 2, checks.inner_text()
        labels = set()
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, lang)
            labels.add(checks.locator('i.waived ~ b').inner_text())
            assert checks.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert 'Entfällt · Allgemeinwissen' in labels and len(labels) == 7, labels

        # A waived research lesson can still open the public catalogue without awarding a discovery.
        before = js('serialize(state)')
        press(checks.locator('[data-action="panel:lab"]'))
        lab = page.locator('#win-lab')
        assert lab.is_visible()
        press(lab.locator('.title [data-action=close]'))
        assert career.is_visible() and js('serialize(state)') == before
        assert js("orderRetrofit(state,nextGuideGoal(state).project.quote.token)")
        js("careerFirst(state,'cover',{name:'Erna',qty:3});careerFirst(state,'doubleOutput',{qty:workshopTarget,since:0})")
        advance('output')
        assert js("careerDone(state,'chapter2') && !careerDone(state,'invention')")
        assert 'Entfällt · Allgemeinwissen' in js('certificateDetail(state,state.achievements.chapter2)')

    # A second driver can move the bottleneck off the pinned table without changing the goal.
    if width == 360:
        page.set_viewport_size({'width': 320, 'height': 820})
    js("""()=>{
        panels.replaceChildren()
        setLanguage('de')
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.month=17
        s.time=s.month*MONTH
        s.nextIncident+=17
        s.money=850
        s.stock[0]=200
        s.purchase=null
        s.feeder.qty=15
        s.job.due=26
        grantTechnology(s,9)
        careerFirst(s,'chapter1')
        chooseAmbition(s,'modernize')
        openPanel('guide')
        updateUI(true)
    }""")
    options = guide.locator('.upgrade-options')
    links = guide.locator('.upgrade-links button')
    assert links.count() == 1 and '25,4' in options.inner_text() and '+1,3 pro Monat' in options.inner_text()
    assert primary.get_attribute('data-action') == 'inspectRetrofit:f1'
    if width == 360:
        for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            select_language(page, lang)
            label = js("tr('{0} öffnen').replace('{0}',tr('Packtisch 1'))")
            assert primary.inner_text() == label and label in js('goalHelp()'), lang
    table = visit('table0')
    assert '24,1 → 25,4' in table.locator('.retrofit-offer').inner_text()
    close(table)

    js("""()=>{
        Object.assign(state.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
        if(!hire(state,0)) throw Error('Second driver')
        updateUI(true)
    }""")
    assert links.count() == 2 and 'Forschung · 90 M' in options.inner_text() and 'Einbau · 24 M' in options.inner_text()
    assert primary.get_attribute('data-action') == 'inspectRetrofit:a2'
    station = visit('press1')
    press(station.locator('[data-action="upgradePath:1"]').first)
    assert js("panels.lastElementChild.id==='win-lab' && panels.lastElementChild.labSource==='a2'")
    press(page.locator('#win-lab .title [data-action=close]'))
    assert station.is_visible() and js('!state.research && !state.fittingKeys')

    # The full project counts against the reserve. Only the calendar is highlighted while funds are short.
    close(station)
    js("state.money=320;updateUI(true)")
    assert '94 M' in guide.locator('.goal-voice').inner_text()
    js("grantTechnology(state,1);updateUI(true)")
    assert links.count() == 3 and ' 4 M.' in guide.locator('.goal-voice').inner_text()
    assert primary.get_attribute('data-action') == 'panel:cash'
    calendar = visit('cash')
    assert calendar.locator('[data-fold=operating-reserve]').evaluate('el=>el.open')
    close(calendar)
    js("state.money=324;updateUI(true)")
    assert primary.get_attribute('data-action') == 'inspectRetrofit:a2' and links.count() == 2
    assert 'kein Zuwachs' in options.inner_text() and '+2,7 pro Monat' in options.inner_text()
    if width == 360:
        for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
            assert primary.inner_text() in js('goalHelp()'), lang
    station = visit('press1')
    assert '33,9 → 36,6' in station.locator('.retrofit-offer').inner_text()
    close(station)
    assert js("state.guideTarget.machine==='f1' && state.money===324")
    assert not errors, errors
    print(browser.browser_type.name, width, 'routines, reserve, research, upgrade, cover, packed output and route plan passed')
    page.close()


parser = ArgumentParser()
parser.add_argument('--out', type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    for engine, width in [(pw.chromium, 1366), (pw.chromium, 390), (pw.webkit, 360)]:
        with engine.launch() as browser:
            play(browser, width, args.out)
