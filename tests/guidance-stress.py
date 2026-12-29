"""Mouse and touch reading time, simultaneous workshop problems and the action behind each call."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_workshop, press


def prepare(page):
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
    found_workshop(page)
    js = page.evaluate

    # Staff the workshop before closing the stairs. Advance observation time independently
    # so a fault cannot repair itself while we measure who reports it.
    js("""()=>{
        setSpeed(0)
        setHints('off')
        window.resetCase=(level=3)=>{
            closeDecision()
            panels.replaceChildren()
            const s=state=startShift(state.identity,0,22)
            arrangeWorkshop(s,0)
            s.guidance=newGuidance()
            s.guidance.level=level
            s.talks=false
            for(let i=0;i<180;i++) tick(s,step/secondsPerDay)
            s.fittings[0].buildUntil=70
            s.stock[0]=100
            s.feeder.qty=10
            return s
        }
        window.wornDrive=(level=3)=>{
            const s=resetCase(level)
            s.purchase=null
            Object.assign(s.presses[0],{state:'Läuft',speed:.5})
            return s
        }
        window.report=()=>{
            const s=state
            for(let i=0;i<16&&!s.briefings?.current;i++){
                s.time++
                advanceFloorVisits(s)
            }
            updateUI(true)
            return s.briefings.current
        }
    }""")


def check_reading_time(page, touch):
    js = page.evaluate
    assert js("matchMedia('(pointer: coarse)').matches") == touch

    # The 22-second scale follows running time. Hover, keyboard focus and the orange clock stop it.
    js("Object.assign(wornDrive(0).presses[0],{health:18,auto:false})")
    assert js("report().key==='wear-0' && !callTimer.hidden")
    if not touch:
        page.mouse.move(1, 1)
    js("""()=>{
        let now=performance.now()
        performance.now=()=>now
        window.readFor=(speed,seconds)=>{
            setSpeed(speed)
            for(let i=0;i<seconds*2;i++) {
                now+=500
                updateGuidance(state)
            }
            setSpeed(0)
            return Number(callTimer.getAttribute('aria-valuenow'))
        }
        updateGuidance(state)
    }""")
    assert js('[readFor(1,5),readFor(4,6),readFor(0,30)]') == [78, 50, 50]

    # Only the mouse context has a persistent pointer. Isolate hover from keyboard focus.
    if not touch:
        page.locator('#officeCall .call-heading').hover()
        page.wait_for_function("officeCard.matches(':hover')")
        assert js("callOptions.hidden && !officeCard.matches(':focus-within')")
        assert js('readFor(4,30)') == 50
        page.mouse.move(1, 1)
        page.wait_for_function("!officeCard.matches(':hover')")

    clock = page.locator('#callClock')
    clock.focus()
    assert js("callOptions.hidden && officeCard.matches(':focus-within') && !officeCard.matches(':hover')")
    assert js('readFor(2,30)') == 50

    # Leave only the open picker holding the clock, then dismiss it with an outside click or tap.
    press(clock, touch=touch)
    if not touch:
        page.mouse.move(1, 1)
        js("document.activeElement.blur()")
        page.wait_for_function("!officeCard.matches(':hover,:focus-within')")
    assert js('!callOptions.hidden')
    assert js('readFor(1,30)') == 50
    tempo = page.locator('#playMenuButton')
    press(tempo, touch=touch)
    press(tempo, touch=touch)
    page.wait_for_function("callOptions.hidden && !officeCard.matches(':hover,:focus-within')")
    assert js('readFor(4,11)===0 && officeCard.hidden && state.briefings.current.phase==="return"')
    js("delete performance.now")


def check_touch(page):
    js = page.evaluate

    def tap(selector):
        page.locator(selector).first.tap()

    def listen(key, urgent=True):
        visit = js('report()')
        assert visit and visit['key'] == key and visit['remote'] and visit.get('urgent', False) == urgent, visit
        assert js('!officeCard.hidden && state.fittings[0].buildUntil>state.time')
        assert js('[!callPause.hidden, !callTimer.hidden]') == [urgent, not urgent]
        assert '2, 5 oder 10 Minuten' in js("buttonHelp(officeCard.querySelector('[data-call=later]'))")
        tap('[data-call=listen]')
        assert js('decisionDesk.open && waitingFor===state.briefings.current')
        return visit['serial']

    def thanks():
        assert js("decisionDesk.open && waitingFor.ordered && decisionDesk.innerText.includes('Beauftragt')")
        tap('[data-action="briefing:thanks"]')
        assert js('!decisionDesk.open')

    # The orange clock defers only this worker's report, even after the ordinary rest period.
    js("Object.assign(wornDrive().presses[0],{health:6,auto:false})")
    assert js("report().key==='wear-0'")
    tap('#callClock')
    tap('[data-call=remind-5]')
    assert js("state.briefings.reminders['wear-0']===300 && officeCard.hidden")
    js("advanceFloorVisits(state);state.time+=16;advanceReminders(state,299);advanceFloorVisits(state)")
    assert js("!state.briefings.current")
    js("advanceReminders(state,1)")
    assert js("report().key==='wear-0' && !document.querySelector('#callClock')")
    tap('[data-call=read]')

    # Reading an order neither summons a worker away from the floor nor keeps one waiting after a fix.
    assert js("""()=>{
        const s=wornDrive()
        Object.assign(s.presses[0],{health:6,auto:false})
        openPanel('order','all')
        return !report() && s.briefings.evidence['wear-0']!==undefined
    }""")
    tap('#win-order [data-action=close]')
    assert js("report().key==='wear-0' && !officeCard.hidden")
    assert js("""()=>{
        const s=state
        openPanel('order','all')
        service(s,s.presses[0])
        s.time+=2
        advanceFloorVisits(s)
        return officeCard.hidden && s.briefings.current.phase==='return' && s.money===foundingCash-12
    }""")
    tap('#win-order [data-action=close]')

    # An urgent near miss interrupts a routine walk even though the stairs are now closed.
    js("""()=>{
        const s=wornDrive(0)
        s.fittings[0].buildUntil=0
        Object.assign(s.presses[0],{health:18,auto:false})
    }""")
    assert js("report().phase==='walk' && state.briefings.current.key==='wear-0'")
    js("""()=>{
        const s=state
        const w=employee(s,3)
        for(const y of [10,4,10]) {
            Object.assign(w.agent,{x:5,y,dx:0,dy:0,frac:0})
            crossing(s)
        }
        s.time+=2
        advanceFloorVisits(s)
        s.fittings[0].buildUntil=70
    }""")
    page.set_viewport_size({'width': 360, 'height': 780})
    assert listen('crossing-') == 3
    previous_goal = js('state.guideTarget')
    tap('[data-action="briefing:open"]')
    page.wait_for_function("""()=>{
        const box=world.getBoundingClientRect()
        return floorPlan.result.added.every(({x,y})=>{
            const [u,v]=iso(x+.5,y+.5,.4)
            const a=box.left+camera.x+u*camera.scale,b=box.top+camera.y+v*camera.scale
            return document.elementFromPoint(a,b)===world
        })
    }""")
    assert js('floorPlan.result.cost===9 && protection(state)===0 && state.money===foundingCash')
    tap('#planner [data-edit=order]')
    thanks()
    assert js('protection(state)===3 && state.money===foundingCash-9 && !briefingTopics(state).some(t=>t.kind==="crossing")')
    assert js('state.guideTarget') == previous_goal
    page.set_viewport_size({'width': 390, 'height': 844})

    # Notice invalidates the current speaker. An urgent fault still gets a second witness at low trust.
    js("""()=>{
        const s=wornDrive()
        Object.assign(s.presses[0],{health:6,auto:false})
        for(const w of s.workers) w.goodwill=-28
    }""")
    previous = listen('wear-0')
    assert js('rapport(state,briefingWorker(state,waitingFor)).trust<40')
    assert js("""()=>{
        if(!giveNotice(state,waitingFor.serial)) return false
        advanceFloorVisits(state)
        updateUI(true)
        return !decisionDesk.open && !waitingFor && state.money===foundingCash
    }""")
    assert listen('wear-0') != previous
    tap('[data-action="briefing:service"]')
    thanks()
    assert js('state.presses[0].service>0 && state.money===foundingCash-12')

    # Keep one worker through the intermediate quote, free discard, approval and physical handover.
    js("""()=>{
        const s=resetCase()

        // Isolate the same heat exposure over the original four-set collection cycle.
        delete s.collection
        s.presses[1].speed=1.6
        tick(s)
        for(let i=0;i<24;i++) advanceClimate(s)
    }""")
    operator = listen('heat-')
    hot = js('degrees(airPeak(state,1).peak)')
    for action in ['discard', 'order']:
        tap('[data-action="briefing:open"]')
        assert js("document.getElementById('win-exhaust').exhaustSource===state.presses[1]")
        tap('[data-action=ductQuote]')
        assert js('floorPlan.result.cost===136 && floorPlan.visitor===waitingFor && state.money===foundingCash')
        tap(f'#planner [data-edit={action}]')
        assert js('decisionDesk.open && !floorPlan') and js('waitingFor.serial') == operator
        if action == 'discard':
            assert js('!waitingFor.ordered && !state.remodel && state.money===foundingCash')
    thanks()
    assert js('state.money===foundingCash-136 && !!state.remodel')
    js('()=>{for(let i=0;i<900;i++) tick(state)}')
    assert js("!state.remodel && ['fan','duct','stack'].every(kind=>state.objects.some(o=>o.type===kind))")
    assert js('state.presses[1].speed===1.6 && !briefingTopics(state).some(t=>t.kind==="heat")')
    cool = js('degrees(airPeak(state,1).peak)')
    assert cool < hot

    # Advertising fills the vacancy pipeline, without hiring or charging anyone immediately.
    js("""()=>{
        const s=resetCase(0)
        s.posts[4]=null
        s.waiting=bufferLimit(s,'pack')
        s.packSpeed=.4
        s.cart.load=3
        for(const p of s.presses) p.state='Ausgabe voll'
    }""")
    listen('busy-0-pack', False)
    tap('[data-action^="remedy:apply:advert:"]')
    thanks()
    assert js('state.jobAds.includes("Verpackung") && state.posts[4]===null && state.money===foundingCash')

    # The same late truck affects three lines. One supplier shortcut must leave its booking alone.
    impact = js("""()=>{
        const s=resetCase(0)
        s.purchase={qty:120,dock:7,arrives:45,product:0,vendor:0}
        s.receipt=null
        s.stock[0]=s.feeder.qty=0
        for(const p of s.presses) p.state='Material fehlt'
        for(let i=0;i<2;i++){
            const p=footprint('press',i*2,1,0),b=footprint('bench',i*2,8,0)
            s.objects.push(p,b)
            commission(s,p,b)
            const staff=Array.from({length:3},()=>candidate(s))
            s.workers.push(...staff)
            Object.assign(s.lines.at(-1),{remaining:20,qty:20,due:3,estimate:{income:60,cost:20},
                crew:staff.map(w=>w.serial),state:'Material fehlt',packed:i?0:2})
        }
        const [r]=productionDiagnosis(s).ranked
        return [r.id,r.stations.size,r.workers.size,r.lines.size,briefingTopics(s).map(t=>t.key)]
    }""")
    assert impact == ['stock:0', 7, 12, 3, ['delivery-0-feed-0']], impact
    booking = js('state.purchase')
    listen('delivery-0-feed-0', False)
    tap('[data-action="briefing:open"]')
    assert js("panels.lastElementChild.id==='win-market' && !waitingFor.ordered")
    tap('[data-action="briefing:thanks"]')
    assert js('state.purchase') == booking and js('state.money===foundingCash')

    # Let the real dispatcher staff the extra line. A repair must not touch the main press.
    budget = js("""()=>{
        const s=resetCase()
        s.money=1000000
        for(let i=0;i<plots.length;i++) buyPlot(s,i)
        while(s.workers.length<500) s.workers.push(candidate(s))
        const press=installBuilding(s,footprint('press',1,-4,0))
        const bench=installBuilding(s,footprint('bench',1,-1,0))
        if(!commission(s,press,bench)) throw Error('missing line')
        for(let i=0;i<600;i++) tick(s)
        Object.assign(s.lines[0],{remaining:30,qty:30,due:3,estimate:{income:60,cost:20},auto:false,state:'Defekt'})
        press.health=0
        return s.money
    }""")
    witness = listen('repair-0-feed-0-l1')
    assert js('state.workers.length===500 && state.lines[0].crew.includes(waitingFor.serial)')
    tap('[data-action^="remedy:apply:service:"]')
    assert js('state.lines[0].service>0 && !state.presses[0].service')
    thanks()
    js('()=>{for(let i=0;i<460;i++) tick(state)}')
    assert js('!state.lines[0].service && lineMachine(state,1).health===100')
    assert js('state.money') == budget - 12
    assert js('state.problemFollowup.witness') == witness
    print(f'Workshop calls OK, exhaust cooled {hot} → {cool} °C, 500-person crew, witness {witness}')


with sync_playwright() as pw, pw.chromium.launch() as browser:
    for touch in (False, True):
        with browser.new_context(locale='de-DE', viewport={'width': 390, 'height': 844}, has_touch=touch) as context:
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(error.stack))
            prepare(page)
            check_reading_time(page, touch)
            print('Touch' if touch else 'Mouse', 'call timer OK')
            if touch:
                check_touch(page)
            assert not errors, errors[:2]
