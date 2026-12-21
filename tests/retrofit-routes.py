"""Reproduce the first funded workshop upgrades and compare the next nine months at 1×."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from founding import acknowledge_party


dist = Path(__file__).resolve().parents[1] / 'dist'
proofs = dist / 'retrofit-routes'

# Measure each posting, even when several debits and a receipt land on the same day.
observe = """()=>{
    const books=new Map(),paid=onPayment
    onPayment=(s,amount,reason,point,type)=>{
        const b=books.get(s)
        if(b) {
            b.low=Math.min(b.low,s.money)
            if(type==='sale') b.sales.push([s.month,amount])
        }
        if(s===state) paid(s,amount,reason,point,type)
    }
    const watch=s=>books.set(s,{low:s.money,sales:[],sold:s.totalSales})
    watch(state)

    // The animation clock stays paused between actions. Use the same fixed interval as advanceClock.
    const advance=(s,done,seconds)=>{
        for(let i=0;i<60*seconds&&!done()&&!s.lost;i++) {
            tick(s,step/secondsPerDay)
            if(pendingInspection(s)) acceptInspection(s)
        }
        if(!done()) throw Error('Stopped at '+motionTime(s)+' s, balance '+s.money)
    }
    window.runUntil=(done,seconds)=>{
        advance(state,done,seconds)
        updateUI(true)
        render(state)
    }
    let decision
    window.opening=()=>{
        runUntil(()=>motionTime(state)>=21.999,22)
        const plan=newRemodel(state)
        if(editRemodel(plan,{kind:'door',y:6})||!orderRemodel(state,plan)) throw Error('Door refused')
        runUntil(()=>state.achievements?.receipt,600)
        const receipt=state.achievements.receipt
        const {low,sales}=books.get(state)
        const tech=productTech(startingIndustries[state.foundingProduct].next)
        const {cost,months}=researchQuote(state,tech)
        const value=Math.round(receipt.qty*products[state.product].price)
        if(!state.achievements.premium||receipt.amount!==sales.at(-1)[1]||receipt.amount!==value)
            throw Error('First invoice unpaid')
        decision=serialize(state)
        watch(state)
        return {low,amount:receipt.amount,qty:receipt.qty,month:receipt.month,cash:state.money,tech,cost,months}
    }

    // Replay the other choices from the same receipt. The two line budgets differ only in their reserve.
    function expand(s,choice) {
        const q=parallelPlan(s),wages=estimatedWage(s)*3
        const {firstLot,minimum}=parallelReserve(s,q.cost,wages)
        const available=choice==='save'?minimum:s.money-q.cost-firstLot-forecastCash(s).payments-wages
        if(q.issue||s.applicants.length<3||available<0) return
        if(!s.applicants.some(w=>w.job==='Fertigung'||canAssignJob(w,'Fertigung'))) {
            advertiseJob(s,'Fertigung')
            return
        }
        if(!orderRemodel(s,q.plan)) throw Error('Expansion failed')

        // The second line needs all three trades, even when the first applicants share a profession.
        for(const job of lineJobs) {
            let index=s.applicants.findIndex(w=>department(w)===job)
            if(index<0) index=s.applicants.findIndex(w=>canAssignJob(w,job))
            if(index<0||!hire(s,index)) throw Error('Missing crew')
            const w=s.workers.at(-1)
            if(department(w)!==job&&!assignJob(s,w,job)) throw Error('Missing trade '+job)
        }
        books.get(s).expansion=[s.month,q.cost,minimum]
    }
    window.compare=()=>{
        const result={}
        const {month,product}=state.achievements.receipt
        for(const choice of ['buy','wait','save','rush']) {
            const s=choice==='buy'?state:deserialize(decision)
            if(s!==state) watch(s)
            if(choice==='wait') learn(s,productTech(startingIndustries[product].next))
            const b=books.get(s)
            while(s.month<month+9&&!s.lost) {
                if((choice==='save'||choice==='rush')&&!s.lines.length) expand(s,choice)
                const m=s.month
                advance(s,()=>s.month!==m,61)
            }
            if(choice==='wait'&&(!s.firstResearch||s.firstRetrofit)) throw Error('Waiting changed the hardware')
            const {primary,capacity,steps}=productionDiagnosis(s)
            const limit=steps.reduce((a,k)=>capacity[k]<capacity[a]?k:a)
            const cause=primary?primary.kind+' '+primary.stage:!s.job?'no order':limit
            result[choice]={...b,sold:s.totalSales-b.sold,balance:s.money,packed:s.lines[0]?.done,cause,lost:s.lost}
        }
        return result
    }
}"""


def play(browser, founder, touch):
    width, height = (390, 844) if touch else (1366, 850)
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    js = page.evaluate

    def click(selector):
        button = page.locator(selector).first
        button.tap() if touch else button.click()
        assert not errors, errors[:2]

    def close_windows():
        for _ in range(js('panels.children.length')):
            click('#windows .window:last-child [data-action=close]')
        assert js('!panels.children.length')

        acknowledge_party(page, touch=touch)
        if page.locator('#coach').is_visible():
            click('#coach .dismiss')

    def capture(name):
        if '--capture' in sys.argv:
            page.wait_for_function('paymentCanvas.hidden')
            page.screenshot(path=proofs / f'{founder}-{width}-{name}.png', scale='css')

    # Match the district on both devices, keeping the rest of the save ID and ownership tokens random.
    page.add_init_script("""{
        const draw=crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues=bytes=>{
            draw(bytes)
            if(bytes instanceof Uint8Array&&bytes.length===12) bytes.set([0,0,0,1])
            return bytes
        }
    }""")
    page.goto((dist / 'Factory.html').as_uri(), timeout=60000)
    click('#newCompany')
    click(f'#industries input[value="{founder}"]')
    page.locator('#directorName').fill('Greta Dorn')
    page.locator('#companyName').fill('Greta & Co.')
    js("registryForm.addEventListener('submit',()=>setSpeed(0),{once:true})")
    click('#register')
    page.locator('#registry').wait_for(state='hidden')
    page.locator('#firstDesk[open]').wait_for()
    assert js('state.extendedHall && !state.time && !speed && state.money===foundingCash && !state.autoOrder')
    assert js('state.foundingProduct') == founder

    # Let Hilde enable the ordinary routines before comparing the four investment strategies.
    click('#askHilde')
    assert js('!firstDesk.open && !state.time && !speed && routineStatus(state).count===3')
    js(observe)
    start = js('opening()')
    print(founder, width, start, flush=True)
    close_windows()

    # Start the recommended project in the lab and wait for its normal calendar release.
    tech = start['tech']
    click('#business [data-deal=lab]')
    project = f'#win-lab .lab-sheet [data-action="research:{tech}"]'
    if not page.locator(project).is_visible():
        page.locator('#win-lab .lab-tools input').fill(js(f'techniques[{tech}][0]'))
        click(f'#win-lab [data-action="labPick:{tech}"]')
    uses = f'#win-lab [data-fold="lab-retrofits-{tech}"]'
    click(uses + ' summary')
    count = page.locator(uses + ' .lab-use').count()
    assert count >= 2 and '24 M' in page.locator(uses).inner_text()
    assert js('state.money') == start['cash']
    click(project)
    assert js('state.research.id') == tech and js('state.money') == round(start['cash'] - start['cost'], 2)
    close_windows()
    js('runUntil(()=>!state.research,240)')
    assert js('state.firstResearch') == tech
    assert js('state.month') == start['month'] + start['months']
    cash = js('state.money')
    invite = '#win-patents .machine-invite'
    if not page.locator(invite).is_visible():
        close_windows()
        click('#business [data-deal=lab]')
        # A product release opens its sales enquiry first. The next click returns to the lab.
        if page.locator('#win-product').is_visible():
            close_windows()
            click('#business [data-deal=lab]')
        if page.locator('#win-lab [data-action="labView:list"]').is_visible():
            click('#win-lab [data-action="labView:list"]')
        invite = '#win-lab .machine-invite'
    invitation = page.locator(invite).inner_text()
    assert 'Hilde Band' in invitation and f'({count})' in invitation
    click(invite + ' button')
    machines = '#win-labMachines'
    rows = page.locator(machines + ' .lab-machine')
    keys = rows.evaluate_all("rows=>rows.map(r=>r.dataset.key)")
    assert len(set(keys)) == count == len(keys)
    presses = js('state.presses.map(machineKey)')
    assert set(presses).issubset(keys)
    assert js('state.presses.every(p=>!p.fitting && !p.retrofit)')
    capture('hilde')

    # The map must stay usable beside the list, including on the phone.
    click(f'{machines} [data-action="labLocate:{presses[0]}"]')
    # A marker from before the focus change can still have the same ID until the next paint.
    page.wait_for_function("!sceneDirty && hits.some(h=>h.id==='press0'&&h.retrofit)")
    assert page.locator(machines).is_visible()
    capture('map')
    x, y = js("""()=>{
        const h=hits.find(item=>item.id==='press0'&&item.retrofit)
        const r=world.getBoundingClientRect()
        const x=r.left+camera.x+(h.u+h.w/2)*camera.scale+45*markerScale()
        const y=r.top+camera.y+(h.v+h.h/2)*camera.scale
        if(document.elementFromPoint(x,y)!==world) throw Error('Marker obscured')
        return [x,y]
    }""")
    page.touchscreen.tap(x, y) if touch else page.mouse.click(x, y)
    offer = page.locator('#win-press0 .retrofit-offer')
    offer.wait_for()
    assert js('state.money') == cash and js('!state.fittingKeys')
    if cash < 24:
        assert offer.get_attribute('data-status') == 'funds' and 'Zahlungseingang' in offer.inner_text()
        calendar = '#win-press0 .retrofit-offer [data-action="panel:cash"]'
        page.locator(calendar).scroll_into_view_if_needed()
        capture('shortfall')
        click(calendar)
        assert page.locator('#win-cash').is_visible()
        click('#win-cash [data-action=close]')
        js('runUntil(()=>state.money>=24,120)')
        cash = js('state.money')

    # The quote sells a local improvement. Compare actual shipments separately.
    quote = js('retrofitQuote(state,state.presses[0])')
    assert quote['tech'] == tech and quote['gain'] == 0 and quote['payback'] is None
    assert quote['status'] == 'ready' and quote['price'] == 24 and quote['seconds'] == 6
    buy = '#win-press0 .retrofit-offer .primary-action[data-intent=accept]'
    assert page.locator(buy).inner_text() == 'Upgrade · 24 M'
    terms = offer.inner_text()
    assert all(t in terms for t in (quote['next'], '6 s', '+15 %', 'Versand pro Monat', quote['nextBottleneck']))
    page.locator(buy).scroll_into_view_if_needed()
    capture('quote')
    bought = js('motionTime(state)')
    click(buy)
    assert js('state.money') == round(cash - 24, 2)
    assert js('state.fittingKeys.length===1 && !state.presses.some(p=>p.retrofit)')
    close_windows()

    # Check that the real fitter is drawn in an unobstructed part of the factory at half time.
    js('runUntil(()=>state.presses[0].fitting.remaining<=3,4)')
    assert js("""()=>{
        const draw=craftsperson
        let visible=false
        craftsperson=(...args)=>{
            const [u,v]=iso(args[1],args[2],.8)
            const r=world.getBoundingClientRect()
            const x=r.left+camera.x+u*camera.scale,y=r.top+camera.y+v*camera.scale
            visible||=args[5]&&document.elementFromPoint(x,y)===world
            draw(...args)
        }
        try { render(state) } finally { craftsperson=draw }
        return visible&&shopMarkers.some(m=>m.kind==='fitting')&&!state.presses[0].retrofit
    }""")
    capture('mechanic')
    js('runUntil(()=>!!state.firstRetrofit,4)')
    assert abs(js('motionTime(state)') - bought - quote['seconds']) < .001
    assert js('state.presses[0].retrofit.stage===2 && !state.presses[1].retrofit && !state.fittingKeys')
    assert js('hardwareRate(state,state.presses[0])===1.15 && hardwareRate(state,state.presses[1])===1')
    capture('installed')

    # A new lot may reset the counter while waiting for supplies. Require an actual increase.
    js("""()=>{
        const p=state.presses[0]
        let previous=p.made
        runUntil(()=>{
            if(p.made>previous) return true
            previous=p.made
        },180)
    }""")
    output = round(js('motionTime(state)') - bought, 2)
    print(founder, width, cash, quote['name'], quote['nextBottleneck'], 'first output after', output, 's', flush=True)
    capture('output')
    assert js('part=>state.ledger.filter(b=>b.amount===-24&&b.reason===part).length', quote['next']) == 1
    results = js('compare()')
    print(founder, width, results, flush=True)
    for name in ('buy', 'wait', 'save'):
        assert results[name]['sold'] > 0 and results[name]['sales'] and not results[name]['lost']
    assert results['rush']['expansion'] and results['rush']['packed'] > 0
    assert not errors, errors[:2]
    page.close()
    return start, output, results


with sync_playwright() as pw, pw.chromium.launch() as browser:
    for founder in (0, 1, 9, 16):
        desktop = play(browser, founder, False)
        mobile = play(browser, founder, True)
        assert desktop == mobile, (desktop, mobile)
