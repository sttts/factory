"""Exercise service decisions and one physical extraction route from all four entry points."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1360, 'height': 850}, locale='de-DE', has_touch=True)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e.stack)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv:
                page.screenshot(path=Path(gettempdir()) / f'factory-utility-{name}.png')

        def reset():
            js("""()=>{
                setSpeed(0)
                setHints('off')
                leaveTool()
                panels.replaceChildren()
                const s=state=startShift(state.identity)
                s.money=1200
                s.skills.push(2)
                s.product=2
                s.job=labelOrder(s,{...s.contracts[2],since:s.time})
                s.purchase=null
                s.stock[2]=120
                s.fumes=95
                s.presses[0].state='Abgase'
                s.presses[0].worked=true
                overlay='Keine'
                updateUI(true)
                render(s)
            }""")

        def act(command, win='#win-exhaust'):
            return page.locator(f'{win} [data-action="{command}"]')

        def edit(command):
            return page.locator(f'#planner [data-edit="{command}"]')

        def draft():
            assert not errors, errors[:2]
            assert js("""!floorPlan.result.issue && !state.objects.length && state.money===1200 &&
                floorPlan.history.length===1 && floorPlan.layer==='exhaust' &&
                draftExhaust(worksite()).serving.get(worksite().objects.find(o=>o.type==='fan'))===worksite().presses[0]""")
            return js("""[floorPlan.result.cost,floorPlan.result.duration,
                floorPlan.result.added.map(o=>[o.type,o.x,o.y])]""")

        # Capacity, measured costs and a next decision stay readable in all seven languages.
        reset()
        js("""()=>{
            const s=state
            s.month=releaseMonth(2000)
            s.time=s.month*MONTH
            s.water.level=10
            for(const [type,x,y] of [['stamp',1,1],['stamp',1,2],['well',-1,1],['treatment',-1,2]]) {
                installBuilding(s,footprint(type,x,y,0),[x,y,1])
            }
            recordWaste(s,14,30)
            openPanel('overlays')
        }""")
        page.set_viewport_size({'width': 380, 'height': 800})
        for language in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, language)
            for mode in ('power', 'water', 'drain', 'exhaust'):
                act('overlay:'+mode, '#win-overlays').tap()
                body = page.locator('#win-overlays .content')
                detail = body.locator(f'[data-fold=supply-{mode}]')
                assert js("tr('Bedarf')") in body.inner_text()
                assert js("tr('Reserve')") in body.inner_text()
                assert js("tr('Messwerte und Gebühren')") in detail.inner_text()
                detail.locator('summary').tap()
                assert detail.evaluate('d=>d.open') and body.evaluate('b=>b.scrollWidth<=b.clientWidth+1')
                if mode == 'water':
                    assert act('wellUse', '#win-overlays').is_visible()
            assert not errors, errors[:2]
        act('overlay:power', '#win-overlays').tap()
        capture('power')
        act('construct:transformer', '#win-overlays').tap()
        assert js("building==='transformer' && !floorPlan.history.length")
        page.locator('#cancelBuild').tap()
        edit('discard').tap()

        # The same proposal is editable from Build. A moved joint reroutes its neighbours.
        page.set_viewport_size({'width': 1360, 'height': 850})
        reset()
        page.locator('#planToggle').click()
        page.locator('[data-category=utilities]').click()
        page.locator('[data-prerequisite=exhaust]').press('Enter')
        act('ductQuote').press('Enter')
        reference = draft()
        assert reference[0] == 136
        page.locator('#moveHandle').press('Enter')
        page.wait_for_function("building==='relocate' && !sceneDirty")
        point = js("""()=>{
            const [u,v]=iso(.5,1.5,0),r=world.getBoundingClientRect()
            return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
        }""")
        page.mouse.click(*point)
        assert js("!floorPlan.result.issue && floorPlan.result.cost===148 && state.money===1200")
        edit('undo').click()
        assert draft() == reference
        js("floorPlan.selection=worksite().objects.find(o=>o.type==='duct');updateUI(true)")
        edit('cut').click()
        assert edit('order').is_disabled() and js("!!floorPlan.result.issue")
        edit('undo').click()
        assert draft() == reference
        edit('undo').click()
        assert js("floorPlan.result.empty && state.money===1200")
        edit('discard').click()

        # The machine retains the route and controls if the original balance is no longer available.
        reset()
        js("openPanel('press0')")
        act('inspection:trace', '#win-press0').tap()
        capture('quote')
        act('ductQuote').tap()
        assert draft() == reference
        js('state.money=1')
        edit('order').tap()
        assert js("floorPlan.result.issue==='Zu wenig Geld' && !state.objects.length && state.money===1")
        edit('discard').tap()
        assert act('ductQuote').is_visible()

        # A citation can be inspected without paying. Cancelling leaves the deadline intact.
        reset()
        js("audit(state,'Umweltamt');updateUI(true)")
        act('inspection:trace', '#decisionDesk').click()
        assert js('!!pendingInspection(state) && decisionDesk.open')
        act('inspection:ductQuote', '#decisionDesk').click()
        assert draft() == reference
        edit('discard').click()
        assert js("state.checks.length===1 && !state.objects.length && state.money===1200")

        # Buy the very same route from the top-level cause. Every part is charged exactly once.
        reset()
        page.locator('[data-tool=constraints]').click()
        cause = js("productionDiagnosis(state).ranked.find(o=>o.reason==='Abgase').id")
        issues = page.locator('#win-constraints')
        issues.locator('[data-action="floorPeriod:live"]').click()
        issues.locator('[data-action="meterPick:cause"]').click()
        assert issues.evaluate('w=>w.leadId') == cause
        issues.locator('.meter-remedy > summary').click()
        page.locator('[data-action^="remedy:view:exhaust:"]').click()
        act('ductQuote').click()
        assert draft() == reference
        capture('draft')
        edit('order').click()
        assert js("""state.problemFollowup?.action==='exhaust' && state.problemFollowup.pending &&
            state.objects.every(o=>state.ledger.filter(r=>r.reason===buildables[o.type][0]&&r.amount===-o.cost).length===1) &&
            state.money===1064 && state.objects.length===3 && state.remodel.until>state.time &&
            !connectedFans(state,true).length && !!problems(state).Umweltamt""")
        js("""()=>{
            while(state.time+step/secondsPerDay<state.remodel.until) tick(state,step/secondsPerDay)
            if(connectedFans(state,true).length) throw Error('premature connection')
            tick(state,step/secondsPerDay)
            updateUI(true)
            render(state)
        }""")
        assert js("!state.remodel && connectedFans(state,true).length===1 && !problems(state).Umweltamt")
        assert js("followupPending(state,state.problemFollowup)==='Abgase im Monatsbericht'")
        assert page.locator('#win-exhaust .intervention').is_visible()
        act('stationBack').click()
        assert page.locator('#win-constraints .intervention').is_visible()
        assert not page.locator('[data-action^="remedy:view:exhaust:"]').count()
        capture('connected')

        # One missing section is a four-click repair from Views, without visiting the full report.
        js("""()=>{
            leaveTool()
            panels.replaceChildren()
            releaseBuilding(state,state.objects.find(o=>o.type==='duct'))
            overlay='exhaust'
            updateUI(true)
        }""")
        balance = js('state.money')
        page.locator('[data-tool=overlays]').tap()
        page.locator('[data-layer-trace]').tap()
        act('ductQuote').tap()
        assert js("floorPlan.result.cost===6 && floorPlan.result.added.length===1")
        edit('order').tap()
        assert js('state.money') == balance - 6
        assert 'Im Bau' in page.locator('#win-exhaust').inner_text()

        # A real filter is optional and appears only if emissions justify additional capacity.
        reset()
        js("""state.month=releaseMonth(2000);state.time=state.month*MONTH
            recordWaste(state,2,20);inspectExhaust(state,state.presses[0])""")
        act('ductQuote:filter').click()
        assert js("floorPlan.result.cost===331 && count(worksite(),'filter')===1 && !count(state,'filter')")
        edit('order').click()
        assert js("state.money===869 && count(state,'filter')===1 && !waterReserve(state,'filter')")
        assert not errors, errors[:2]
        print(engine.name, 'four matching routes, four-click repair, optional filter and seven locales', reference)


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium)
