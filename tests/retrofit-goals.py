"""Pin a local upgrade, interrupt it and preview a shared device without paying."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_workshop


def exercise(browser, mobile):
    width, height = (390, 844) if mobile else (1366, 850)
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
    page.set_default_timeout(6500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
    found_workshop(page)
    js = page.evaluate

    def choose(selector):
        item = page.locator(selector).first
        if mobile:
            item.tap()
        else:
            item.click()
        assert not errors, errors[:2]

    def capture(name):
        if '--capture' in sys.argv and browser.browser_type.name == 'chromium':
            page.screenshot(path=Path(gettempdir()) / f'factory-upgrade-{width}-{name}.png')

    # A power cut has its own action. The star keeps pointing at the selected machine.
    js("""()=>{
        setHints('off')
        panels.replaceChildren()
        noteAchievement(state,'chapter1')
        chooseAmbition(state,'auto')
        grantTechnology(state,1)
        updateUI(true)
    }""")
    choose('#guide')
    choose('#win-guide [data-action="panel:career"]')
    assert page.locator('#win-career [aria-selected=true]').get_attribute('id') == 'chapter-1'
    choose('#win-career .chapter-checks [data-action="goalPreview:modernize"]')
    assert not page.locator('#win-goalPreview [data-action^="orderRetrofit:"]').count()
    assert js("!state.ambition && state.money===foundingCash")
    choose('#win-goalPreview [data-action="ambition:modernize"]')
    assert page.locator('#win-career .goal-card[aria-current]').get_attribute('data-goal') == 'modernize'
    assert js("state.ambition==='modernize' && nextGuideGoal(state).key==='modernize'")
    machine = js('state.guideTarget.machine')
    js("state.incident={kind:'Stromausfall',cost:22,until:10};updateUI(true)")
    assert js("nextGuideGoal(state).key==='modernize' && state.ambition==='modernize'")
    assert js('nextGuideGoal(state).project.quote.key') == machine
    assert page.locator('#notifications [data-event=incident] .alarm-action').is_enabled()
    js("delete state.incident;updateUI(true)")
    assert 'Maschine modernisieren' in page.locator('#guide').inner_text()
    capture('goal')
    choose('#win-career .goal-card[aria-current] button:last-child')
    choose('#win-guide [data-action^="inspectRetrofit:"]')
    choose('.retrofit-offer [data-action^="orderRetrofit:"]')
    assert js("state.ambition==='modernize' && state.money===foundingCash-24 && !state.firstRetrofit")
    js('advanceRetrofits(state,6);updateUI(true)')
    assert js("""state.ambition==='modernize' && state.firstRetrofit.part==='drive' && !careerDone(state,'modernize') &&
        state.firstResearch==null && !productiveLines(state) && state.money===foundingCash-24""")
    js("""for(let i=0;i<500&&!careerDone(state,'modernize');i++) tick(state,.1,false)
        updateUI(true)""")
    assert js("!state.ambition && !careerOptions(state).has('modernize') && state.achievements.modernize.machine") == machine
    assert not page.locator('#windows > :last-child [data-action=stationBack]').count()
    choose('#windows > :last-child .title [data-action=close]')
    assert page.locator('#win-guide').is_visible()
    choose('#win-guide [data-action=close]')
    assert page.locator('#win-career').is_visible()

    # A shared conveyor has its own footprint, price, crew and editable site.
    js("""()=>{
        panels.replaceChildren()
        grantTechnology(state,9)
        openPanel('table0')
        updateUI(true)
    }""")
    choose('#win-table0 [data-action="stationTab:improve"]')
    company = js('serialize(state)')
    choose('#win-table0 [data-action="construct:conveyor"]')
    assert js("building==='conveyor' && floorPlan.result.empty && !!floorPlan.deviceSite")
    assert page.locator('#planner [data-edit=proposed]').evaluate("b=>!!buttonHelp(b)")
    choose('#planner [data-edit=proposed]')
    assert js("""!building && floorPlan.selection===floorPlan.result.added[0] &&
        floorPlan.selection.type==='conveyor' && servesProcess(worksite(),floorPlan.selection) &&
        floorPlan.result.cost===75 && floorPlan.result.duration>0 && !floorPlan.result.issue""")
    assert js('serialize(state)') == company
    capture('plan')
    choose('#planner [data-edit=undo]')
    assert js('floorPlan.result.empty && !floorPlan.selection')
    choose('#planner [data-edit=discard]')
    assert js('!floorPlan && serialize(state)') == company
    assert page.locator('#win-table0 [data-action="construct:conveyor"]').is_visible()

    # A brief slowdown at a table does not justify a purchase, even with money to spare.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        grantTechnology(s,9)
        s.money=1000
        s.stock[0]=114
        s.waiting=bufferLimit(s,'pack')
        s.packSpeed=.22
        showProblem('pack')
    }""")
    fix = '#win-constraints .fix-option [data-action^="inspectRetrofit:"]'
    assert js("""mainCapacity(state).pack<mainCapacity(state).cart &&
        stageCapacity(state,0).cart<stageCapacity(state,0).pack""")
    assert not page.locator(fix).count()

    # Two drivers, a belt, faster presses and faster loading make packing the sustained bottleneck.
    js("""()=>{
        const s=state
        delete s.packSpeed
        Object.assign(s.applicants[0],{job:'Transport',ability:2})
        if(!hire(s,0)) throw Error('Second driver')
        installBuilding(s,remedySite(s,'conveyor','pack',[9,7]).cells[0])
        roster(s,mapOf(s))
        for(const p of s.presses) setDriveSpeed(s,p,1.6)
        s.output=1.25
        s.travel=s.liftSpeed=1.5
        s.money=investmentReserve(s)+retrofitQuote(s,mainTables(s)[0]).price-.01
        showProblem('pack')
    }""")
    assert js("""()=>{
        const {feed,cart,pack,lift}=stageCapacity(state,0)
        return pack<Math.min(feed,cart,lift) && retrofitQuote(state,mainTables(state)[0]).gain>0
    }""")
    assert not page.locator(fix).count()
    js("state.money=investmentReserve(state)+retrofitQuote(state,mainTables(state)[0]).price;updateUI(true)")
    assert page.locator(fix).count() == 1
    choose('#win-constraints .meter-remedy > summary')
    capture('constraint')
    choose(fix)
    assert 'Rolleneinzug' in page.locator('.retrofit-offer').first.inner_text()
    assert js('state.money===investmentReserve(state)+retrofitQuote(state,mainTables(state)[0]).price && !state.fittingKeys')
    choose('[data-action=stationBack]')
    assert page.locator('#win-constraints').is_visible()
    js("state.lift.blocked=true;updateUI(true)")
    assert not page.locator(fix).count()
    print(browser.browser_type.name, width, 'goal, interruption, installation, reversible site and remedy OK')
    page.close()


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for mobile in (False, True):
                exercise(browser, mobile)
