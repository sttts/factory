"""Compare staffing workload over a full operating month in the offline game."""
from pathlib import Path

from playwright.sync_api import sync_playwright
from founding import department_menu, found_workshop


# Reuse the short order and worn press from routines.test.cjs. Leave one permanent warehouse vacancy.
setup = """([count,group,automatic])=>{
    panels.replaceChildren()
    const s=state=startShift(state.identity)
    arrangeWorkshop(s,0)
    s.money=10000
    s.purchase=null
    s.job.qty=6
    s.job.due=1

    // Match the explicit production authority in the monthly routines comparison.
    s.drum='cart'
    s.authority={release:true}

    // Include the worn press in the technical mandate. Both founding presses start under manual care.
    s.presses[0].health=18
    s.presses[0].auto=true
    buildDoor(s,6)
    if(count>s.workers.length) {
        for(let i=0;i<plots.length&&staffLimit(s)<count;i++) buyPlot(s,i)
        if(staffLimit(s)<count) throw Error('Not enough staff capacity')
        while(s.workers.length<count) {
            const w=candidate(s)
            if(w.job!=='Lager') s.workers.push(w)
        }
    }
    s.workers.splice(5,1)
    if(group) {
        const p=plantAt(s,7)
        tradeShares(s,p,51)
        p.stock.fill(0)
        if(automatic) setPlantDirector(s,p,true)
    }
    for(const id of group?[0,7]:[0]) {
        for(const role of Object.keys(mandates)) {
            appointExecutive(s,id,role,2)
            setMandate(s,id,role,automatic?2:1)
        }
    }
    setMandate(s,0,'staff',automatic?2:1)
    managementUnit(s,0).policy={wage:3,budget:1000}
    remaining=0
    staffPage=0
    deskRole='buying'
    deskUnit=0
    showSite(0)
    updateUI(true)
    return executiveProposal(s,0,'staff')
}"""


# Count warnings only when they appear. The clock includes visitors, payroll and the daily management pass.
month = """()=>{
    const s=state
    let visible=new Set(),repeated=0,approvals=0
    const alerts=new Set(),days=new Set()
    setSpeed(1)
    for(let i=0;i<8*MONTH+1&&!s.month;i++) {
        const day=Math.floor(s.time)
        if(s.lost) throw Error('Insolvent on day '+day)
        if(pendingDecision(s)) break
        advanceClock(.25)
        updateNotices(s,readPressure(s))
        const next=new Set()
        for(const card of notificationShelf.children) {
            const level=card.dataset.level||card.firstElementChild.dataset.level
            if(!['warning','critical'].includes(level)) continue
            const key=card.key+' '+(card.querySelector('strong')?.textContent||'')
            if(!visible.has(key)&&alerts.has(key)) repeated++
            next.add(key)
            alerts.add(key)
        }
        visible=next
        if(day===Math.floor(s.time)||s.month) continue

        // Sign the same executable recommendations once per day in advisory mode.
        for(const [id,unit] of Object.entries(s.management.units)) {
            for(const role of Object.keys(unit.modes)) {
                if(unit.modes[role]!==1) continue
                const q=executiveProposal(s,+id,role)
                if(!q||q.advice) continue
                if(q.issue||!executeProposal(s,q,true)) throw Error('Blocked '+role)
                days.add(day)
                approvals++
            }
        }
    }
    setSpeed(0)
    updateUI(true)
    const bill=s.ledger.find(entry=>entry.reason==='Löhne')
    return {days:days.size,approvals,alerts:[...alerts],repeated,forced:Number(!!pendingDecision(s)),count:s.workers.length,
        month:s.month,wages:bill&&-bill.amount,packed:s.packed,delivered:s.delivered,sold:plantAt(s,7).sold,onDuty:s.shiftSize}
}"""


def crew_reads(page):
    # Intercept indexed reads only in menu updates. The simulation also needs the same workers for production.
    return page.evaluate("""()=>{
        let reads=0
        const workers=new Proxy(state.workers,{get(list,key) {
            if(typeof key==='string'&&/^\\d+$/.test(key)) reads++
            return list[key]
        }})
        const s={...state,workers}
        for(let i=0;i<120;i++) {
            s.time=Math.floor(state.time)+i/120
            updateDeskMenu(s)
        }
        const sameDay=reads
        s.time=Math.floor(state.time)+1
        updateDeskMenu(s)
        return [sameDay,reads-sameDay]
    }""")


def check(browser):
    page = browser.new_page(viewport={'width': 1366, 'height': 820}, locale='de-DE', has_touch=True)
    js = page.evaluate
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
    found_workshop(page)
    js("setHints('off');document.addEventListener('click',()=>window.clicks++,true)")
    menu = page.locator('#deskMenu')

    def activate(selector):
        target = page.locator(selector).first
        (target.tap if automatic else target.click)()

    def action(panel, key):
        activate(f'#win-{panel} [data-action="{key}"]')

    for count, group, routine in [(9, False, 5), (500, False, 4), (500, True, 10)]:
        for automatic in [False, True]:
            q = js(setup, [count, group, automatic])
            assert q['issue'] == 'Lohn je Neubesetzung' and q['cost'] == 3.5, q

            # A one-time authorisation must not silently increase the limit.
            js('window.clicks=0')
            department_menu(page, 'crew', touch=automatic)
            assert menu.locator('[data-destination=crew] small').inner_text() == str(count-1)
            assert menu.locator('[data-destination=management] small').inner_text() == ('◆ 1' if automatic else '')
            assert page.locator('#notifications [data-event=management]').count() == int(automatic)
            activate('#deskMenu [data-destination=management]')
            if not automatic:
                action('management', 'manageTab:staff')
            activate('#win-management [data-action^="authorize:staff-0-"]')
            clicks = js('window.clicks')
            assert clicks == (3 if automatic else 4)
            assert js("!openTrade(state)&&managementPolicy(state,0).wage===3&&!executiveExceptions(state).length")
            assert not page.locator('#notifications [data-event=management]').count()
            action('management', 'close')

            report = js(month)
            print(count, group, automatic, clicks, report, flush=True)
            assert not report['forced'] and not report['repeated'], report
            assert report['count'] == count and report['month'] == 1 and report['wages'] > 0
            assert report['approvals'] == (0 if automatic else routine), report
            assert js("state.presses[0].serviceCount===1 && state.ledger.filter(e=>e.reason==='Wartung').length===1")
            result = [report[k] for k in ('wages', 'delivered', 'packed', 'sold')]
            if automatic:
                assert result == manual
            else:
                manual = result
            assert not any('management' in key for key in report['alerts'])
            assert js("state.management.reports.filter(r=>r.action==='recruit').length===1")

            # Visit the acquisition and use the group report to return to the original workshop.
            if group:
                assert report['sold'] > 0
                home = js('cameraPosition()')
                activate('[data-tool=region]')
                action('region', 'visit:7')
                assert js('cameraPosition()') != home
                action('plant', 'panel:groupDesk')
                action('groupDesk', 'locate:0')
                assert js('cameraPosition()') == home
                action('groupDesk', 'close')
                action('plant', 'close')

                # Closing a visit returns to its atlas. Leaving the atlas restores the main desk and camera.
                assert page.locator('#win-region').is_visible()
                action('region', 'close')
                assert js("!toolView && !document.querySelector('header').inert")
                assert js('cameraPosition()') == home

            # Reach the newly hired worker on page 50. Only this person's next payslip changes.
            if count == 500:
                js('window.clicks=0')
                department_menu(page, 'crew', touch=automatic)
                assert menu.locator('[data-destination=crew] small').inner_text() == '500'
                reads = crew_reads(page)
                print('reads', reads, flush=True)
                assert reads[0] == 0 and reads[1] <= count
                activate('#deskMenu [data-destination=crew]')
                action('crew', 'lastStaff')
                action('crew', 'worker:499')
                assert js('personSerial') == q['at']
                total, cash = js('[payroll(state),state.money]')
                action('worker', 'offerRaise:raise')
                action('worker', 'grantRaise')
                assert js('[payroll(state),state.money,window.clicks]') == [total + .5, cash, 6]
                assert js('state.workers.filter(w=>w.lastRaise?.voluntary).map(w=>w.serial)') == [q['at']]
                action('worker', 'close')
                assert page.locator('#win-crew [data-action="worker:499"]').is_visible()
                action('crew', 'close')
            assert not errors, errors[:2]


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        check(browser)
