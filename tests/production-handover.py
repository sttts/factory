"""Hand a live production run back and forth without losing equipment, cargo or payments."""
import json
import sys

from playwright.sync_api import sync_playwright

from founding import found_workshop
from packed_site import packed_site

# Start with the necessary skills and cash. Pay for the real bench, two works, stock and research.
setup = """()=>{
    const s=state=startShift(state.identity,9)
    s.settlements.company=gameId
    arrangeWorkshop(s,0)

    // Both customer orders are personal. Let purchasing replenish their inputs during unattended ticks.
    s.autoOrder=false
    s.autoBuy=true
    s.money=10000
    cancelLot(s,s.job)
    s.job=s.purchase=null
    s.skills.push(24,23)
    setResearchGoal(s,productTech(12))
    learn(s,1)
    if(!orderRemodel(s,finishPlan(s,24).plan)) throw Error('missing bench')
    for(const id of [1,3]) if(!bidForPlant(s,id,plantBidLimit(s,plantAt(s,id)))) throw Error('missing works')
    for(const id of [24,23]) selectOrder(s,s.contracts[id])
    return [s.job.qty+s.orderQueue[0].qty,installedFinish(s,24).assetId,s.researchGoal]
}"""

# Run the normal simulation up to the next handover point, independent of the order events occur in.
advance = """seen=>{
    const s=state
    if(!hasControl||speed) throw Error('expected a paused owner')
    const postings=[]
    for(let i=0;i<6000;i++){
        const head=s.ledger[0]
        tick(s,.1,false)
        if(!s.network.trips.length&&!s.network.mileage&&plantAt(s,3).owned){
            if(!dispatchTrip(s,1,3,0,1)) throw Error('missing transfer')
        }

        // The journal rolls over after 120 entries. Keep every posting, including simultaneous ones.
        if(s.ledger[0]!==head) {
            const count=head?s.ledger.indexOf(head):s.ledger.length
            if(count<1) throw Error('journal discontinuity')
            postings.unshift(...s.ledger.slice(0,count))
        }
        const t=s.network.trips[0]
        const events={
            building:s.remodel&&s.time>1,
            receiving:s.receipt,
            transit:t&&!t.returning&&t.offset>0,
            unloaded:t?.returning,
            machining:activeStations(s).some(p=>p.buffer),
            cart:s.cart.load,
            packing:s.packing>0&&s.waiting,
            loading:s.lift.load,
            partial:dispatchLot(s)?.product===24&&dispatchLot(s).hauled===truckCapacity,
            lab:s.research&&s.research.remaining<=1&&s.time%MONTH>MONTH-.25,
            research:s.completedResearch===1,
            setup:s.setup&&s.setup.remaining<s.setup.duration,
            dispatch:s.lastBill?.product===24,
            invoice:s.accounts.some(a=>a.product===24&&s.time>a.month*MONTH-.25),
            paid:s.lastBill?.product===23&&s.accounts.length===0
        }
        for(const [name,ready] of Object.entries(events)) {
            if(!ready||seen.includes(name)) continue

            // Show the completion prompt on the owning page before releasing its lock.
            if(name==='research') {
                panels.replaceChildren()
                updateUI(true)
            }
            return [name,serialize(s),postings]
        }
    }
    throw Error(JSON.stringify({seen,time:s.time,order:s.job?.product,delivered:s.delivered}))
}"""


def check(engine, url):
    errors = []
    with engine.launch() as browser, browser.new_context(locale='de-DE') as context:
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        context.set_default_timeout(12000)
        idle = context.new_page()
        idle.goto(url)
        found_workshop(idle)
        slot = idle.evaluate("setHints('off');gameId")
        owner = context.new_page()
        owner.goto(url)
        owner.locator(f'#gameList [data-game="{slot}"]').click()
        owner.wait_for_function('hasControl && !games.open')
        qty, bench, goal = owner.evaluate(setup)
        seen = []
        bills = []
        ledger = owner.evaluate('state.ledger')
        forecast = """()=>{
            const lots=orderSummary(state,orderEntries(state)).lots||[]
            return lots.map(({entry,track,race,issue,buy,incoming})=>
                [entry.order.lotId,entry.stage,entry.done,track,race,issue,buy,incoming])
        }"""

        # Let the outgoing page's own lock handler flush unsaved work. Never copy a state into the other tab.
        while 'paid' not in seen:
            event, snapshot, postings = owner.evaluate(advance, seen)
            ledger = postings + ledger
            before = json.loads(snapshot)['state']
            seen.append(event)
            if event == 'building':
                # Exercise a paused redraw between the snapshot and the outgoing lock release.
                owner.evaluate('render(state);updateUI(true)')
                assert owner.locator('#party').is_hidden()
            if event == 'research':
                assert owner.locator('#win-patents').count(), owner.evaluate('[decisionDesk.open,state.patents.popup]')
                assert owner.evaluate("state.messages.filter(m=>m.text===techniques[1][0]+' ist serienreif.').length===1")

            schedule = owner.evaluate(forecast)
            idle.bring_to_front()
            idle.evaluate("window.dispatchEvent(new Event('focus'))")
            idle.wait_for_function('hasControl')
            assert owner.evaluate("!hasControl && !saveLocal('manual')"), event
            published = json.loads(owner.evaluate("readSlot('resume')"))['state']
            assert published == before, (event, 'outgoing save', published['time'], before['time'])

            # WebKit can grant the lock before delivering the outgoing page's last storage event.
            idle.wait_for_function('at=>hasControl && lastResume && JSON.parse(lastResume).state.time===at',
                                   arg=published['time'])
            owner, idle = idle, owner
            after = json.loads(owner.evaluate('serialize(state)'))['state']
            assert after == before, (event, 'incoming state', [k for k in before if before[k] != after.get(k)])
            assert owner.evaluate(forecast) == schedule, (event, 'forecast changed on handover')
            assert after['ledger'] == ledger[:120], (event, 'journal after handover')
            assert after['autoBuy'] and not after['autoOrder']
            assert after['researchGoal'] == goal
            if event == 'research':
                assert not owner.locator('#win-patents').count()
            if event == 'unloaded':
                assert owner.evaluate('plantAt(state,3).stock[0]===state.network.trips[0].qty')
            if event == 'partial':
                load = after['shipment']['items']
                lot = after.get('runout', after['job'])
                assert lot['product'] == 24 and len(load) == 1 and load[0]['lotId'] == lot['lotId']
                assert load[0]['now'] == load[0]['done'] == 48 < load[0]['qty']
                assert not after['accounts'] and not after['deliveries'] and not after['settlements']['rows']
            if event == 'setup':
                # The successor already owns the machine while the first customer still owns the pallets.
                assert after['job']['product'] == 23 and after['runout']['product'] == 24
                assert not after['deliveries'] and not after['accounts'] and not after['settlements']['rows']
            if event in ('dispatch', 'paid'):
                bills.append(after['lastBill'])

        # Both signed contracts must settle once, on their respective due dates.
        assert len(seen) == 15, seen
        assert [bill['product'] for bill in bills] == [24, 23], bills
        assert after['totalSales'] == qty and after['deliveries'] == 2 and not after['accounts']
        assert after['network']['mileage'] == 1 and not after['network']['trips']
        assert after['skills'].count(1) == 1 and after['completedResearch'] == 1
        assert owner.evaluate("installedFinish(state,23).assetId") == bench
        assert owner.evaluate("installedFinish(state,23).tooling===23 && !state.setup")

        # The newest posting comes first. Check each payment against the preceding cash balance.
        days = owner.evaluate('MONTH')
        receipts = after['settlements']['rows']
        assert len(receipts) == len(bills) and not after['settlements']['open']
        assert receipts[0]['sequence'] > receipts[1]['sequence']
        for bill, receipt in zip(bills, reversed(receipts), strict=True):
            assert receipt['company'] == slot and receipt['source'] == 'manual'
            assert receipt['lotId'] == bill['lotId'] and receipt['product'] == bill['product']
            assert receipt['proceeds'] == round(bill['income'] * 100)
            assert receipt['margin'] == receipt['proceeds'] - receipt['cost']
            matches = [i for i, row in enumerate(ledger) if row['reason'] == bill['name']]
            assert len(matches) == 1, (bill, matches)
            index = matches[0]
            row = ledger[index]
            assert row['amount'] == bill['income'] and row['month'] == bill['due'], row
            assert row['time'] == receipt['paid'] >= receipt['shipped']
            assert int((row['time'] + 1e-7) / days) == bill['due'], row
            assert row['balance'] == round(ledger[index + 1]['balance'] + bill['income'], 2), row
        assert not errors, errors[:2]
        print(engine.name, len(seen), 'handovers, 1 transfer, 1 research result and 2 paid orders OK', flush=True)


with packed_site() as origin, sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        check(engine, origin + '/factory/')
