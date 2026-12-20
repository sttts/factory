"""Run the founding decisions in the packed game at 1×. Pass --matrix for the full 15-minute comparison."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company


# Only the district seed is fixed. Each company still gets its own fresh game ID and tab token.
seed = """{
    const draw=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=bytes=>{
        draw(bytes)
        if(bytes instanceof Uint8Array&&bytes.length===12) bytes.set([0,0,0,1])
        return bytes
    }
}"""

# Run the real 60 Hz clock, including briefingBusy. Repaint the HUD at 10 Hz of virtual reading time.
# Between batches Playwright uses the normal visible buttons, with the simulation paused for that instant.
setup = """()=>{
    const s=state
    let frames=0,christmas,lastCard
    const origin=performance.now()
    performance.now=()=>origin+frames*step*1000
    const calls=[]
    window.playUntil=(seconds,engage)=>{
        const target=Math.round(seconds/step)
        setSpeed(1)
        while(frames<target && !s.lost && !pendingDecision(s) && clockRunning()){
            advanceClock(step)
            frames++
            if(frames%6 && !pendingDecision(s)) continue
            updateUI(true)

            // Count every packed unit once, whether it is on a pallet, the lift or the lorry.
            if(frames===121*60){
                const packed=s.packed+s.lift.load+s.delivered
                christmas={made:activeStations(s).map(p=>p.made),atBench:s.waiting+packed,packed,
                    loaded:s.delivered,cash:s.money,mood:s.mood,doors:[...s.doors],
                    premium:s.achievements.premium?.amount||0}
            }

            if(panels.childElementCount) break
            if(!officeCard.hidden && officeCard.token!==lastCard){
                lastCard=officeCard.token
                calls.push([Math.round(frames*step*10)/10,officeCard.dataset.subject,lastCard.key])
                if(officeCard.dataset.subject==='first'||engage&&/^(chat|shortcut)-/.test(lastCard.key)) break
            }
        }
        setSpeed(0)
        return {calls,christmas,seconds:frames*step,sold:s.totalSales,lost:s.lost,balance:s.money,
            windows:[...document.querySelectorAll('.window')].map(w=>w.id)}
    }
}"""


def company(browser, game, product, layout, hints):
    page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820})
    page.set_default_timeout(6000)
    page.add_init_script(seed)
    page.goto(game.as_uri(), timeout=30000)
    page.locator('#newCompany').click()
    page.locator(f'#hallLayouts input[value="{layout}"]').check()
    page.locator(f'#industries input[value="{product}"]').check()
    page.evaluate("registryForm.addEventListener('submit',()=>setSpeed(0),{once:true})")
    found_company(page)
    assert page.evaluate('state.time===0 && state.money===foundingCash && state.network.district.seed===1')
    if not hints:
        page.locator('footer [data-panel=help]').click()
        page.locator('#win-help [data-action="hints:off"]').click()
        page.locator('#win-help [data-action=close]').first.click()
        assert page.evaluate('hintBook.off && guidanceLevel(state,hintBook.off)===2')
    page.evaluate(setup)
    return page


def remedy(page, action):
    page.locator('#officeCall [data-call=listen]').click()
    visit = page.locator('#win-briefing')
    before = page.evaluate('state.money')
    if action == 'door':
        visit.locator('[data-action="briefing:door"]').click()
        assert page.evaluate('floorPlan.result.cost===DOOR_COST && floorPlan.draft.doors.size===2')
        assert page.evaluate('state.money') == before
        page.locator('#planner [data-edit=order]').click()
        assert page.evaluate('state.money+DOOR_COST') == before
        assert page.evaluate('state.doorWork.length===1')
    else:
        visit.locator('[data-action^="remedy:apply:stagger:"]').click()
        assert page.evaluate('state.money') == before and not page.evaluate('state.talks')
    visit.locator('[data-action="briefing:thanks"]').click()
    assert not page.evaluate('pendingDecision(state)')


def play(browser, game, product, layout, action, seconds, hints=True, delay=0):
    page = company(browser, game, product, layout, hints)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    js = page.evaluate
    actions = []

    # An owner exploring the guide can act on the real jam without waiting for a visit.
    result = js('end=>playUntil(end,false)', 22 + delay)
    assert not result['calls'] and not result['windows'] and js('partyCard.hidden && !decisionDesk.open'), result
    if action != 'ignore':
        page.locator('#guide').click()
        if action == 'stagger':
            page.locator('#win-guide [data-action="panel:shift"]').first.click()
            page.locator('#win-shift [data-action=talks]').click()
            page.locator('#win-shift .title [data-action=close]').click()
        else:
            page.locator('#win-guide [data-action=compareDoor]').first.click()
            assert js("!floorPlan.compare && floorPlan.draft.doors.has(6)")
            page.locator('#planner [data-edit=order]').click()
        page.locator('#win-guide [data-action=close]').first.click()
        actions.append(action)

    # Use the normal buttons even when an interruption is unrelated to the first order.
    for _ in range(60):
        page.mouse.move(1, 1)
        result = js('([end,engage])=>playUntil(end,engage)', [seconds, action != 'ignore'])
        assert not errors, errors[:2]
        if result['lost'] or result['seconds'] >= seconds:
            break
        if js('decisionDesk.open'):
            if js('pendingInspection(state)!=null'):
                page.locator('#decisionDesk [data-action="inspection:accept"]').click()
                actions.append('audit')
            else:
                key = js('state.briefings.current.key')
                page.locator('#decisionDesk [data-action="briefing:admit"]').click()
                if key.startswith('patent-'):
                    page.locator('#decisionDesk [data-action="briefing:advice"]').click()
                    page.locator('#decisionDesk [data-action="briefing:thanks"]').click()
                else:
                    assert key.startswith('raise-'), key
                    page.locator('#decisionDesk [data-action="briefing:decline"]').click()
                actions.append(key)
        elif result['windows']:
            assert result['windows'][-1] in ('win-paper', 'win-winter'), result
            page.locator('#windows .window:last-child [data-action=close]').first.click()
            actions.append(result['windows'][-1])
        elif js("!officeCard.hidden && !callPause.hidden"):
            page.locator('#officeCall [data-call=read]').click()
            actions.append('acknowledge')
        elif page.locator('#officeCall[data-subject=first]').is_visible():
            page.locator('#officeCall [data-call=do-order]').click()
            page.locator('#win-order [data-action=close]').first.click()
            page.locator('#officeCall [data-call=read]').click()
            actions.append('order')
        else:
            if delay:
                js('end=>playUntil(end,false)', result['seconds'] + delay)
                assert page.locator('#officeCall[data-subject=floor]').is_visible(), (delay, result)
                assert js('officeCard.token.key') == result['calls'][-1][2]

            # A shortcut visit refers to one particular door, unlike a queue at the shared entrance.
            choice = 'door' if result['calls'][-1][2].startswith('shortcut-') else action
            remedy(page, choice)
            actions.append(choice)
    else:
        raise AssertionError(result)
    page.close()
    assert result['seconds'] == seconds and not result['lost'], result
    if action != 'ignore':
        assert actions.count(action) == 1 and (6 in result['christmas']['doors']) == (action == 'door'), result
        if layout == 2:
            assert result['christmas']['premium'] == 32, result
    assert sum(topic == 'first' for _, topic, _ in result['calls']) == int(hints), result
    result.update(product=product, layout=layout, response=action, hints=hints, actions=actions, delay=delay)
    print(json.dumps(result), flush=True)
    return result


def compare(browser, game, delay):
    # At the same intervention time, door construction trades cash for morale.
    for hints in (True, False):
        reports = [play(browser, game, 0, 0, choice, 121, hints, delay) for choice in ('ignore', 'door', 'stagger')]
        for report in reports:
            assert all(t>=90 and not key.startswith('chat-') for t, _, key in report['calls']), report
        wait, door, stagger = [r['christmas'] for r in reports]
        assert wait['loaded'] < 24 and not wait['premium']
        for route in (door, stagger):
            assert route['atBench'] >= route['packed'] >= route['loaded'] >= 24 and route['premium'] == 32
        assert len(door['doors']) == 2 and len(stagger['doors']) == len(wait['doors']) == 1
        assert door['cash'] < stagger['cash'] and door['mood'] > stagger['mood']

    # Leaving the welcome unanswered must not stack a queued newspaper or celebration on top.
    page = company(browser, game, 0, 0, True)
    debut = page.evaluate('playUntil(121,false)')
    assert debut['windows'] == ['win-paper'] and not debut['calls'] and debut['seconds'] < 90, debut
    page.locator('#win-paper .title [data-action=close]').first.click()
    greeting = page.evaluate('playUntil(121,false)')
    due = max(90, debut['seconds'] + 60)
    assert due <= greeting['seconds'] < due + 3 and greeting['calls'][0][1] == 'first', greeting
    result = page.evaluate('playUntil(121,false)')
    assert page.evaluate('partyCard.hidden && !officeCard.hidden && !panels.childElementCount')
    page.close()
    assert result['seconds'] == 121 and result['calls'] == greeting['calls'], result
    print(json.dumps(dict(result, response='reading')), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game', type=Path, default=Path(__file__).resolve().parents[1] / 'dist/Factory.html')
    parser.add_argument('--matrix', action='store_true')
    parser.add_argument('--delay', type=float, default=0, help='Extra reading time before acting on the blockage')
    args = parser.parse_args()
    game = args.game.resolve()
    with sync_playwright() as pw, pw.chromium.launch() as browser:
        compare(browser, game, args.delay)
        if args.matrix:
            for product in (0, 1, 9, 16):
                for layout in range(3):
                    for action in ('ignore', 'door', 'stagger'):
                        play(browser, game, product, layout, action, 900, action != 'stagger')


if __name__ == '__main__':
    main()
