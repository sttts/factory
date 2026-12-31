"""Exercise the same can works through the line analysis, construction, staffing and a handover."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, found_workshop


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()
tool = '#tools [data-tool=constraints]'
desk = '#win-constraints'


def capture(page, name):
    if '--capture' in sys.argv:
        page.wait_for_function('!sceneDirty')
        page.screenshot(path=Path(gettempdir()) / f'factory-problem-{name}.png')


def prepare(page, start):
    page.evaluate('leaveTool()')
    found_workshop(page, {'bench': 'Tisch & Co.', 'staff': 'Blech & Co.', 'delivery': 'Blechpost'}[start])

    # Use the same full trolley and eight unwrapped cans. Only the staffing changes.
    page.evaluate("""scenario => {
        setHints('off')
        panels.replaceChildren()
        const s=state
        if(scenario==='delivery') {
            s.purchase.arrives=4
            for(const press of s.presses) press.state='Material fehlt'
        } else {
            // Reproduce the four-set pickup rhythm of this saved staffing exercise.
            delete s.collection
            if(scenario==='staff') s.workers[4].job='Forschung'
            else {
                s.workers.push({...candidate(s),job:'Verpackung',trait:1})
                s.workers[4].breakEnd=60
            }
            assignPosts(s)
            s.purchase=null
            s.stock[0]=97
            s.lastReceipt=0
            s.waiting=bufferLimit(s,'pack')
            s.cart.load=3
            s.boxes=36
            s.talks=false
            for(const p of s.presses) Object.assign(p,{state:'Ausgabe voll',made:14,buffer:3})
            tick(s,step/secondsPerDay)
        }
        render(s)
        updateUI(true)
    }""", start)


def run_for(page, seconds):
    # Run every physical step, without waiting on the wall clock or simulating tab visibility.
    page.evaluate("""seconds=>{
        for(let n=0;n<seconds/step;n++) tick(state,step/secondsPerDay)
        updateUI(true)
        render(state)
    }""", seconds)


def bench(page):
    prepare(page, 'bench')
    js = page.evaluate
    before = js('state.money')
    before_ledger = js('state.ledger.length')
    page.locator(tool).click()
    assert js("!speed && !toolView && panels.lastElementChild.id==='win-constraints'")
    page.locator('[data-action="floorPeriod:live"]').click()
    page.locator('[data-action="meterPick:cause"]').press('Enter')
    assert js("document.activeElement.classList.contains('line-pace') && problemSelection(state)==='pack'")
    assert page.locator('#win-constraints .bottleneck').count() == 1
    page.locator('.meter-remedy > summary').click()
    assert 'Mehr Pressen' in page.locator('.pressure-stages').inner_text()
    page.locator('.pressure-stages summary').click()
    assert page.locator('.pressure-row').count() == 4
    controls = page.locator('.fix-options').inner_text()
    for label in ('Personal versetzen', 'Planen · Packtisch', 'Rollenbahnen', 'Engpasstakt', 'Monatlich'):
        assert label in controls, controls

    # Preview twice. Cancelling leaves the selected problem and the ledger intact.
    plan = page.locator('[data-action^="remedy:plan:bench:"]')
    plan.click()
    cost = js('floorPlan.result.cost')
    assert cost > 0 and js('!floorPlan.result.issue && floorPlan.result.added.some(reliefTable)')
    assert js('state.money') == before
    capture(page, 'preview')
    page.locator('#planner [data-edit=discard]').click()
    assert js("!floorPlan && problemSelection(state)==='pack' && !state.problemFollowup")
    assert js('[state.money,state.ledger.length]') == [before, before_ledger]

    # A real order must have exactly one payment and a separate, staffed construction period.
    plan.click()
    page.locator('#planner [data-edit=order]').click()
    assert js('[state.money,state.ledger[0].amount,state.ledger.length]') == [before-cost, -cost, before_ledger+1]
    assert js("state.problemFollowup.action==='bench' && state.problemFollowup.pending")
    assert 'Umbau läuft' in page.locator('.intervention').inner_text()
    duration = js('Math.ceil(motionSeconds(state.problemFollowup.until-state.time))')
    assert duration > 1
    run_for(page, duration-1)
    assert js('state.problemFollowup.pending && !state.problemFollowup.elapsed')
    run_for(page, 5)
    assert js("!state.problemFollowup.pending && state.problemFollowup.elapsed>0")
    assert js("state.objects.some(o=>reliefTable(o)&&!!reliefOperator(state,o))")
    run_for(page, 23)
    assert js("state.waiting<8 && !problemById(state,'pack') && state.problemFollowup.result")
    print(f'Bench ordered once for {cost} M, staffed after {duration} s, backlog below eight')


def staffing(page):
    prepare(page, 'staff')
    js = page.evaluate
    run_for(page, 24)
    page.locator(tool).click()
    page.locator('[data-action="floorPeriod:live"]').click()
    page.locator('[data-action="meterPick:cause"]').click()
    page.locator('.meter-remedy > summary').click()
    assert 'Lohnliste' in page.locator('.intervention-advice').inner_text()
    capture(page, 'pack')
    initial = js('[state.money,state.ledger.length,state.waiting]')
    page.locator('[data-action^="remedy:apply:assign:"]').click()
    assert js('[state.money,state.ledger.length]') == initial[:2]
    assert js("state.posts[4]===4 && state.problemFollowup.action==='assign'")
    run_for(page, 4)
    assert js("state.problemFollowup.elapsed===4 && saveLocal('resume')")
    return initial[2]


def reload_and_switch(page):
    js = page.evaluate
    slot = js('gameId')
    history = js('[state.problemHistory,state.problemFollowup]')
    page.reload()
    page.wait_for_function('hasControl')
    assert js('[state.problemHistory,state.problemFollowup]') == history

    # Found another firm, return via the register, then hand the measurement to a second tab.
    page.locator('#gameMenu').click()
    page.locator('#newCompany').click()
    found_company(page, 'Franz Klein', 'Kleinserie')
    assert js('gameId') != slot and js('!state.problemFollowup && state.time<1')
    assert js('state.problemHistory') != history[0]
    page.locator('#gameMenu').click()
    page.locator(f'#gameList [data-game="{slot}"]').click()
    page.wait_for_function('hasControl && !games.open')
    assert js('[state.problemHistory,state.problemFollowup]') == history
    run_for(page, 2)
    other = page.context.new_page()
    other.goto(url)
    other.locator(f'#gameList [data-game="{slot}"]').click()
    other.wait_for_function('hasControl && !games.open')
    assert not js('hasControl')
    assert other.evaluate('state.problemFollowup.elapsed===6 && !speed')
    return other


def recovery(page, queued):
    js = page.evaluate
    page.locator(tool).click()
    run_for(page, 21)
    f = js("state.problemFollowup")
    assert f['result'] == 'gain' and f['after'] > f['before'], f
    assert js("state.waiting") < queued
    assert js("!problemById(state,'pack') && !!problemById(state,'cart')")
    outcome = page.locator('.intervention').inner_text()
    assert 'Mehr verpackt' in outcome and 'Nächster Engpass' in outcome, outcome
    capture(page, 'after')
    print(f"Staffing across reload and handover, {f['before']} → {f['after']} cans in {f['span']} s, trolley next")


def delivery(page):
    prepare(page, 'delivery')
    page.locator(tool).click()
    page.locator('[data-action="floorPeriod:live"]').click()
    assert page.locator('#win-constraints .bottleneck').count() == 1
    page.locator('[data-action="meterPick:cause"]').click()
    page.locator('.meter-remedy > summary').click()
    assert '0:08' in page.locator('.pressure-stages').inner_text()
    notes = page.locator('.fix-options').inner_text()
    assert 'Kein zweiter Einkauf' in ' '.join(notes.split()), notes
    assert not page.locator('[data-action^="remedy:apply:buy"]').count()
    before = page.evaluate('state.money')
    page.locator('[data-action^="remedy:view:watch"]').click()
    run_for(page, 23)
    assert page.evaluate("!problemById(state,'stock:0')?.incoming && state.stock[0]>0")
    assert page.evaluate('state.money') == before
    print('Late truck, one cause, no second purchase')


with sync_playwright() as pw, pw.chromium.launch() as browser:
    context = browser.new_context(locale='de-DE', viewport={'width': 1366, 'height': 820})
    context.set_default_timeout(12000)
    errors = []
    context.on('page', lambda p: p.on('pageerror', lambda error: errors.append(str(error))))
    first = context.new_page()
    first.goto(url)
    legacy = (root / 'tests/fixtures/factory-1.json').read_text()
    first.evaluate("old=>localStorage.setItem('factory-autosave',old)", legacy)
    first.reload()
    first.locator('#gameList [data-game="main"]').click()
    first.wait_for_function('hasControl')
    assert first.evaluate("!state.problemHistory && !state.problemFollowup && state.debt===100")
    found_company(first)
    bench(first)
    waiting = staffing(first)
    second = reload_and_switch(first)
    recovery(second, waiting)
    delivery(second)
    assert not errors, errors[:4]
