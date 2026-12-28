"""Exercise browser storage at the same URL across releases, reloads and competing tabs."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company, playback, toggle_audio
from packed_site import packed_site


root = Path(__file__).resolve().parents[1]
legacy = (root / 'tests/fixtures/factory-1.json').read_text()


def choose(page, slot):
    page.locator(f'#gameList [data-game="{slot}"]').click()
    page.wait_for_function('hasControl && !games.open')


def focus(page):
    # Headless browsers report all pages as focused. Exercise the browser focus event explicitly.
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    page.wait_for_function('hasControl')


def delay_handover(owner, delay_ms=150):
    # WebKit can grant the lock before the new owner sees the last save and its receipt.
    owner.evaluate("""delay=>{
        const {getItem:read,setItem:write}=Storage.prototype
        const resume=slotKey('resume'),receipt=slotKey('handover')
        const batch=new Map()

        // The writer always sees its own latest save, even when an autosave precedes release.
        Storage.prototype.getItem=function(key) {
            return this===localStorage&&batch.has(key)?batch.get(key):read.call(this,key)
        }
        Storage.prototype.setItem=function(key,value) {
            if(this!==localStorage||key!==resume&&key!==receipt) return write.call(this,key,value)
            batch.set(key,String(value))
            if(key===receipt) setTimeout(()=>{
                for(const entry of batch) write.call(localStorage,...entry)
                Storage.prototype.getItem=read
                Storage.prototype.setItem=write
            },delay)
        }
    }""", delay_ms)


def check_switch_errors(page, other):
    js = page.evaluate
    active = js('gameId')
    js("state.money=411;saveLocal('resume')")
    menu = page.locator('header [data-panel=clock]')
    warning = page.locator('#gameList [role=alert]')

    # A broken slot without backups must never display the previous company as its own.
    for data, error in [('{truncated', 'unreadable'), ('{"format":"factory","version":999,"state":{}}', 'newerFormat')]:
        js("data=>localStorage.setItem(slotKey('resume','bad'),data)", data)
        menu.click()
        page.locator('#gameList [data-game=bad]').click()
        assert warning.inner_text() == js(error)
        assert js('games.open && gameId===history.state.factory && gameId') == active
        assert js("readSlot('resume','bad')") == data
        page.locator('#leaveGames').click()

    # Simulate quota failures for individual writes without consuming real storage.
    js("""window.store=Storage.prototype.setItem
          Storage.prototype.setItem=function(key,value){
            if(key.endsWith(window.blocked)) throw new DOMException('Full','QuotaExceededError')
            store.call(this,key,value)
          }
          window.blocked='-resume';state.money=700""")
    menu.click()
    page.locator(f'#gameList [data-game="{other}"]').click()
    page.locator('#newCompany').click()
    assert warning.inner_text() == js('noStorage')
    assert js('games.open && !registry.open && state.money===700 && gameId') == active

    # If only the new slot fails, keep the form open and the old slot untouched.
    js("window.blocked=null")
    page.locator('#newCompany').click()
    js("window.blocked='-resume'")
    page.locator('#directorName').fill('Karl')
    page.locator('#companyName').fill('Dritte Firma')
    page.locator('#register').click()
    assert page.locator('#registryError').inner_text() == js('noStorage')
    assert js("JSON.parse(readSlot('resume')).state.money===700 && gameId") == active
    page.locator('#registrySecondary').click()

    # Even a readable but stale control ticket cannot prevent a real focus handover.
    js("window.blocked='-control'")
    sibling = page.context.new_page()
    sibling.goto(page.url)
    choose(sibling, active)
    previous_receipt = js("readSlot('handover')")

    # Keep the save in flight past the fallback for older versions that cannot announce a receipt.
    delay_handover(sibling, delay_ms=1250)

    # A periodic snapshot must not make the writer mistake its own delayed save for a conflicting edit.
    assert sibling.evaluate("state.money=750;saveLocal('resume') && readSlot('resume')===lastResume")
    assert js("JSON.parse(readSlot('resume')).state.money===700")
    sibling.evaluate('state.money=777')
    focus(page)
    assert js('state.money===777') and not sibling.evaluate('hasControl'), (
        js("[state.money,hasControl,JSON.parse(readSlot('resume')).state.money]"),
        sibling.evaluate("[state.money,hasControl,readSlot('resume')===lastResume]"))
    assert js("readSlot('resume')===lastResume && readSlot('control')!==readSlot('handover')")
    assert js("readSlot('handover')") != previous_receipt

    # A full store may accept the save but reject the receipt. No announced write can arrive in that case.
    receipt = js("window.blocked='-handover';state.money=778;readSlot('handover')")
    focus(sibling)
    assert sibling.evaluate('state.money===778') and not js('hasControl')
    assert sibling.evaluate("readSlot('handover')") == receipt
    sibling.evaluate('state.money=777')
    focus(page)
    assert js('state.money===777') and not sibling.evaluate('hasControl')
    sibling.close()
    js("window.dispatchEvent(new Event('blur'))")
    focus(page)
    menu.click()
    page.locator('#newCompany').click()
    found_company(page, 'Karl', 'Dritte Firma')
    assert js("gameId") != active and js("state.identity.companyName==='Dritte Firma'")
    js("Storage.prototype.setItem=window.store;localStorage.removeItem(slotKey('resume','bad'))")
    menu.click()
    choose(page, active)
    assert js("state.money===777 && !saveWarning")


def check_restart(page):
    js = page.evaluate

    def restart():
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        page.locator('#directorName').fill('Stefan')
        page.locator('#companyName').fill('Dosen und mehr')

    # Cancelling either way must preserve the whole old factory, including the viewport.
    js("""addBuilding(state,footprint('bench',8,8,0));state.money=140
          Object.assign(camera,{u:120,v:175,zoom:1.6});overlay='Wartung';saveLocal('manual')""")
    old = js('snapshot()')
    manual = js('readSlot("manual")')
    for escape in (False, True):
        restart()
        assert page.locator('#registry').is_visible()
        if escape:
            page.keyboard.press('Escape')
        else:
            page.locator('#registrySecondary').click()

        # Native Escape cancellation can reach the dialog after the key event returns.
        page.locator('#registry').wait_for(state='hidden', timeout=2000)
        assert not page.locator('#registry[open],#games[open]').count()
        assert js('snapshot()') == old == js('readSlot("resume")')

    # Blur freezes a visible browser too. Returning must not run the missed time, or unpause manually.
    js("setSpeed(2);window.dispatchEvent(new Event('blur'))")
    stopped = js("state.time")
    page.wait_for_timeout(450)
    assert js("!hasControl && speed===2 && state.time") == stopped
    focus(page)
    page.wait_for_function('t=>state.time>t', arg=stopped)
    assert js("state.time") - stopped < .5
    js("setSpeed(0);window.dispatchEvent(new Event('blur'))")
    focus(page)
    assert js('speed===0')

    # A second page can adopt this firm while the first page still has an unfinished form.
    restart()
    slot = js('gameId')
    sibling = page.context.new_page()
    sibling.goto(page.url)
    choose(sibling, slot)
    assert sibling.evaluate('state.money===140 && state.objects[0].type==="bench"')
    sibling.evaluate('state.money=171;saveLocal("resume")')
    page.wait_for_function('!hasControl && state.money===171')
    assert page.locator('#companyName').input_value() == 'Dosen und mehr'
    assert js('!saveLocal("resume") && !saveWarning')
    focus(page)
    page.locator('#registrySecondary').click()
    assert js('state.money===171 && state.objects[0].type==="bench" && !speed && !saveWarning')

    # The outgoing leader hands over even changes since its last autosave.
    js("state.money=188")
    focus(sibling)
    assert sibling.evaluate('state.money===188')
    assert js('!hasControl && !saveLocal("manual")')
    focus(page)
    restart()
    page.locator('#register').click()
    page.wait_for_function('hasControl && !registry.open')

    # Another tab may answer the same pending greeting. The first tab must not ask a second time.
    page.locator('#firstDesk[open]').wait_for()
    peer = page.context.new_page()
    peer.goto(page.url)
    choose(peer, js('gameId'))
    greeting = '[firstDesk.open,state.time,state.firstDesk,...Array.from(firstDesk.querySelectorAll("q"),q=>q.textContent)]'
    both = [js(greeting), peer.evaluate(greeting)]
    assert both[0][:2] == [True, 0] and both[0] == both[1], both
    peer.locator('#runMyself').click()
    page.wait_for_function('!firstDesk.open && !("firstDesk" in state)')
    focus(page)
    peer.close()
    assert js('!firstDesk.open && !routineStatus(state).count')
    assert js('state.identity.companyName==="Dosen und mehr" && state.money===foundingCash && state.month===0')
    assert js('!state.objects.length && !state.remodel && speed===1 && overlay==="Keine" && camera.zoom===1')
    assert js('!readSlot("manual") && !readSlot("autosave")')
    fresh = js('gameId')
    assert fresh != slot
    js("setSpeed(0);saveLocal('resume')")
    page.reload()
    page.wait_for_function('hasControl')
    assert js('state.identity.directorName==="Stefan" && !state.objects.length && state.money===foundingCash')

    # Different games have independent save files and control locks, even in one profile.
    focus(sibling)
    assert sibling.evaluate('gameId') == slot
    assert sibling.evaluate('state.money===188 && hasControl')
    assert js('state.money===foundingCash && hasControl')

    # Sound follows the browser across companies and tabs, even before the next autosave.
    toggle_audio(sibling)
    page.wait_for_function("audible && document.querySelector('#audio').getAttribute('aria-pressed')==='true'")
    toggle_audio(page)
    sibling.wait_for_function("!audible && !soundScene && !effects.size")
    sibling.close()
    js("id=>localStorage.setItem(slotKey('saved',id),Date.now()-3*60000)", slot)
    page.locator('header [data-panel=clock]').click()
    assert page.locator('#gameList button').first.get_attribute('data-game') == fresh
    assert page.locator('#gameList time').first.inner_text() == 'Gerade eben'
    assert page.locator(f'#gameList [data-game="{slot}"] time').inner_text() == 'vor 3 Minuten'
    assert not page.locator('[data-action=import],[data-action=export]').count()
    choose(page, slot)
    assert js('readSlot("manual")') == manual
    assert js('!speed && state.money===188 && state.objects[0].type==="bench" && camera.zoom===1.6')
    check_switch_errors(page, fresh)


def check_playback(browser, origin, errors):
    url = origin + '/factory/'

    # Headless browsers keep every tab visible. Exercise the real visibility handler with both states.
    with browser.new_context(locale='de-DE', viewport={'width': 820, 'height': 650}) as context:
        context.set_default_timeout(12000)
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        page = context.new_page()
        page.goto(url)
        found_company(page)
        js = page.evaluate

        def set_hidden(hidden):
            js("""value=>{
                Object.defineProperty(document,'hidden',{configurable:true,value})
                document.dispatchEvent(new Event('visibilitychange'))
            }""", hidden)

        slot = js("setHints('off');setSpeed(2);gameId")
        assert js("playMode==='focus'")

        # A long press must preserve fast forward, while the corner and keyboard offer the same choices.
        page.locator('#playButton').click(delay=650)
        assert js("!playMenu.hidden && speed===2")
        page.locator('#playModeSelect').select_option('visible')
        assert js("playMenu.hidden && speed===2 && playButton.dataset.mode==='visible'")
        before = js("window.dispatchEvent(new Event('blur'));state.time")
        page.wait_for_function('t=>!focused && hasControl && state.time>t', arg=before)

        # The visible-only setting stops in a hidden tab and honours a manual pause on return.
        set_hidden(True)
        stopped = js("state.time")
        page.wait_for_timeout(300)
        assert js("!hasControl && !backgroundTimer && state.time") == stopped
        set_hidden(False)
        focus(page)
        playback(page, 0)
        page.locator('#playMenuButton').click()
        assert js('!playMenu.hidden')
        page.keyboard.press('Escape')
        page.keyboard.press('ArrowDown')
        assert js("document.activeElement.dataset.speed==='2'")
        page.keyboard.press('Tab')
        page.keyboard.press('Tab')
        assert js("document.activeElement===playModeSelect")
        page.locator('#playModeSelect').select_option('always')
        assert js("playMode==='always' && playMenu.hidden && speed===0")
        page.reload()
        page.wait_for_function("hasControl && playMode==='always'")
        assert js("!speed && playRate===2 && playButton.dataset.mode==='always'")
        page.locator('#playButton').click()
        assert js("speed===2 && playButton.getAttribute('aria-pressed')==='true'")
        playback(page, 0)

        # A child tab can copy session storage and then sever its link to the opener.
        with context.expect_page() as opened:
            js("""()=>{
                const child=window.open('about:blank')
                child.opener=null
                child.location.href=location.href
            }""")
        child = opened.value
        child.locator('#games.splash[open] #boxArt').wait_for()
        assert child.locator(f'#gameList [data-game="{slot}"]').is_visible()
        assert child.evaluate('!gameId && !hasControl')
        child.reload()
        assert child.locator(f'#games[open] [data-game="{slot}"]').is_visible()
        assert child.evaluate('!gameId && !hasControl')
        child.close()
        focus(page)

        # A hidden owner advances without painting. A focused sibling takes over even before autosave.
        set_hidden(True)
        before = js("state.time")
        page.wait_for_timeout(1100)
        assert js("hasControl && !!backgroundTimer && state.time") == before
        js("setSpeed(1);state.money=4321")
        page.wait_for_function('t=>state.time>t', arg=before, polling=100)
        sibling = context.new_page()
        sibling.goto(url)
        choose(sibling, slot)
        assert sibling.evaluate("playMode==='always' && state.money>4200 && state.time>0")
        assert js("!hasControl && !backgroundTimer && !saveLocal('manual')")
        old_time = js("state.time")
        sibling.wait_for_function('t=>state.time>t', arg=old_time)
        page.wait_for_timeout(1150)
        assert js('!hasControl && state.time') == old_time

        # A visible but unfocused follower cannot displace the foreground owner.
        js("Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false})")
        set_hidden(False)
        page.wait_for_function('pendingControl===null')
        assert not js('hasControl') and sibling.evaluate('hasControl')
        sibling.evaluate("setSpeed(0);state.money=8021")
        js("delete document.hasFocus")
        focus(page)
        assert not sibling.evaluate('hasControl')
        assert js("!speed && state.money===8021 && playMode==='always'")

        # A contested lock can arrive before the previous owner's storage batch. Block input until it lands.
        focus(sibling)
        delay_handover(sibling)
        sibling.evaluate('state.money=8022')
        focus(page)
        assert js("!speed && state.money===8022 && playMode==='always'")
        assert js("readSlot('resume')===lastResume && readSlot('control')===readSlot('handover')")

        # If the foreground owner navigates away, the remaining hidden copy can inherit the vacant lock.
        set_hidden(True)
        focus(sibling)
        sibling.evaluate("state.money=9345")
        sibling.goto(origin + '/previous')
        page.wait_for_function('hasControl && !!backgroundTimer && state.money===9345', polling=100)
        assert not js('speed')

        # Force the last write to arrive after the vacancy notification and acquisition of the lock.
        sibling.evaluate("""key=>{
            const saved=JSON.parse(localStorage.getItem(key))
            saved.state.money=9346
            localStorage.setItem(key,JSON.stringify(saved))
        }""", js("slotKey('resume')"))
        page.wait_for_function('hasControl && state.money===9346', polling=100)

        # A forced close can destroy the document without pagehide. Recover the last committed checkpoint.
        sibling.go_back()
        focus(sibling)
        assert sibling.evaluate("state.money=9631;saveLocal('resume')")
        sibling.close()
        page.wait_for_function('hasControl && !!backgroundTimer && state.money===9631', polling=100)
        assert not js('speed')

        # A page stored in the back-forward cache cannot elect itself again until restored.
        js("window.dispatchEvent(new Event('pagehide'))")
        set_hidden(True)
        assert js('!hasControl && !pendingControl && !backgroundTimer')
        js("window.dispatchEvent(new Event('pageshow'))")
        page.wait_for_function('hasControl && !!backgroundTimer', polling=100)

        # An inspection requires an answer even if there is no animation frame to open its window.
        js("setSpeed(1);audit(state,'Gewerbeaufsicht')")
        assert js('!!pendingInspection(state)')
        before = js('state.time')
        page.wait_for_timeout(1150)
        assert js('state.time') == before
        set_hidden(False)
        page.wait_for_function('decisionDesk.open')
        assert js('state.time') == before


def check_old_mill(browser, origin, errors):
    # The original save already calls both stations presses. Preserve it as an untouched recovery point.
    old = json.loads((root / 'tests/fixtures/factory-4.json').read_text())['sawmill']
    mill = old['state']
    assert [p['name'] for p in mill['presses']] == ['Bodenpresse', 'Deckelpresse']
    mill['identity'] = {'companyName': 'Hobel & Söhne', 'directorName': 'Elsa'}
    checkpoint = json.dumps(old)
    with browser.new_context(locale='de-DE', viewport={'width': 1280, 'height': 800}) as context:
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        js = page.evaluate
        page.goto(origin + '/previous')
        js("data=>localStorage.setItem('factory-autosave',data)", checkpoint)
        page.goto(origin + '/factory/')
        choose(page, 'main')
        assert js('gameId==="main" && !speed')
        assert js('JSON.parse(readSlot("resume")).version') == 8
        assert js('readSlot("autosave")') == checkpoint
        assert js('[state.money,state.assetValue,state.stock[24]]') == [mill['money'], mill['assetValue'], 10]
        assert js('activeStations(state).map(p=>[p.made,p.buffer])') == [[2, 1], [1, 1]]
        assert js('state.presses.map(p=>[p.x,p.y,p.health])') == [[p[k] for k in ('x', 'y', 'health')] for p in mill['presses']]

        # Verify the sprites on the actual canvas as well as the asset register on both sides of reload.
        def stocktake():
            assert js("state.presses.map(p=>p.name)") == ['Besäumsäge', 'Bündelstation']
            assert js("""()=>{
                const draw=industryStation,seen=new Set()
                industryStation=function(o,...args){seen.add(o.type);return draw(o,...args)}
                try{render(state)}finally{industryStation=draw}
                return ['saw','trim','bundle'].every(t=>seen.has(t))
            }""")
            return js('[...state.presses,...state.objects].map(o=>[o.assetId,o.kind||o.type,o.x,o.y])')

        original = stocktake()
        page.reload()
        page.wait_for_function('hasControl && !speed')
        assert stocktake() == original
        assert js('state.job.legacyFinish && !installedFinish(state,24)')
        for product in (24, 9):
            result = js("""()=>{
                const n=state.deliveries
                for(let i=0;i<60*6*MONTH&&state.deliveries===n;i++) tick(state)
                const bill=state.lastBill
                updateUI(true)
                return [bill.product,bill.qty,state.deliveries-n,saveLocal('resume')]
            }""")
            assert result == [product, 12, 1, True], result
            page.reload()
            page.wait_for_function('hasControl && !speed')
            assert stocktake() == original
        assert js('state.totalSales===96 && !state.finishRun && equipmentRequired(state,24)')
        assert js('readSlot("autosave")') == checkpoint

        # A true month boundary must write a new checkpoint even when the map has no frame to paint.
        assert js("""()=>{
            const month=state.month
            setSpeed(1)
            for(let i=0;i<250&&state.month===month;i++) advanceClock(.25)
            setSpeed(0)
            return state.month===month+1&&JSON.parse(readSlot('autosave')).state.month===state.month
        }""")


def check(engine, origin):
    errors = []
    with engine.launch() as browser:
        context = browser.new_context(locale='de-DE')
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        context.set_default_timeout(12000)
        page = context.new_page()
        js = page.evaluate

        # A first-edition checkpoint must not bypass the title screen or block a new founding.
        page.goto(origin + '/previous')
        js("text=>localStorage.setItem('factory-autosave',text)", legacy)
        page.goto(origin + '/factory/')
        assert page.locator('#games.splash[open] #boxArt').is_visible()
        assert page.locator('#gameList [data-game="main"] time').inner_text() == 'Älterer Spielstand'
        page.locator('#newCompany').click()
        assert page.locator('#industries').is_visible() and page.locator('#foundingAdvice').is_visible()
        page.locator('#registrySecondary').click()
        assert page.locator('#games.splash[open]').is_visible()
        assert js('!gameId && !hasControl && readSlot("resume","main")===null && readSlot("saved","main")===null')
        assert js('readSlot("autosave","main")') == legacy

        # Only choosing the old company migrates it and asks for its missing names.
        choose(page, 'main')
        assert js('registry.open && registry.mode==="legacy"')
        assert js('speed===0 && state.debt===100 && state.doors.has(6)')
        assert js('JSON.parse(readSlot("resume")).version') == 8
        assert js('readSlot("autosave")') == legacy
        old = json.loads(legacy)['state']
        for i, press in enumerate(old['presses']):
            press.update(assetId=i+1, kind='dieLid' if i else 'dieBase', age=0, w=2, d=2, cost=160)
        old['assetSerial'] = 2
        old['network']['fleet'] = dict(serial=2, cars=[dict(id=t+1, type=t, model=dict(year=1950, size=0)) for t in (0, 1)], pending=[])

        # The old job keeps its terms. Missing costs and an incomplete month prove no profit.
        old['job'].update(lotId=1, source='legacy', incompleteCost=True)
        old['runningMonth']['incomplete'] = True
        old['settlements'] = dict(company='main', since=old['time'], serial=1, open={'1': True}, sequence=0,
                                  operating=0, siteIncome=0, rows=[], links=[], current=[])
        old['finance'] = dict(surplus=0, equity=0, clearMonths=0, observed=1)

        # A legacy contract has no recorded decision. Keep delegation and start with no proven follow-ups.
        old['guideTarget'] = dict(key='paidStreak', unit='orders', condition='paidStreak', chosen=old['time'])
        assert js("""!firstDesk.open && state.autoOrder && currentGoalKey(state)==='paidStreak' &&
            !personalWindow(state).length && !workshopPayments(state).length""")
        loan = {**old.pop('credit'), 'id': 1, 'balance': old['debt']}
        assert js('JSON.parse(serialize(state)).state') == {
            **old, 'orderQueue': [], 'loans': [loan], 'lastLoan': 1, 'overdraft': {'limit': 0, 'used': 0},
            'directorCarLevel': 0
        }

        page.locator('#registrySecondary').click()

        # Unload between periodic writes. The next page should also restore the paused viewport.
        now = js("""()=>{
            for(let i=0;i<101;i++)tick(state)
            state.money=431
            Object.assign(camera,{u:-340,v:138,zoom:1.75})
            overlay='Verkehr'
            return snapshot()
        }""")
        page.goto(origin + '/previous')
        assert js('localStorage.getItem("factory-resume")') == now
        page.close()
        page = context.new_page()
        js = page.evaluate
        page.goto(origin + '/factory/')
        choose(page, 'main')
        page.locator('#registrySecondary').click()
        assert js('snapshot()') == now
        assert js('!document.querySelector("#win-welcome")')

        # Time can also run. Offline time must not be added to the first animation frame.
        js('setSpeed(2)')
        page.reload()
        page.locator('#registrySecondary').click()
        assert js('speed===2 && state.time>=16 && state.time<22')
        js('setSpeed(0);state.money=902')
        page.wait_for_function('JSON.parse(readSlot("resume")).state.money===902')

        # A stale tab closing last must not rewind the newer save.
        sibling = context.new_page()
        sibling.goto(origin + '/factory/')
        choose(sibling, 'main')
        sibling.locator('#registrySecondary').click()
        assert sibling.evaluate('state.money===902')
        sibling.evaluate('state.money=915;saveLocal("resume")')
        page.wait_for_function('!hasControl && state.money===915 && !saveWarning')
        assert js('!saveLocal("resume")')
        page.goto(origin + '/previous')
        assert sibling.evaluate('JSON.parse(readSlot("resume")).state.money===915')
        sibling.close()

        # Typing the address again in this tab resumes the last selection, just like a reload.
        page.goto(origin + '/factory/')
        page.wait_for_function('hasControl && gameId==="main"')
        assert js('!games.open && state.money===915')
        page.goto(origin + '/previous')

        # Keep a future version or broken file intact even if this build is opened and closed again.
        for broken in ['{"format":"factory","version":999,"state":{}}', '{truncated']:
            js("text=>localStorage.setItem('factory-resume',text)", broken)
            page.goto(origin + '/factory/')
            page.wait_for_function('hasControl && gameId==="main"')
            assert js('speed===0 && state.money===275 && protectedSlot==="resume"')
            assert page.locator('#win-welcome').is_visible()
            assert js('!saveLocal("resume") && !saveLocal("autosave")')
            page.reload()
            assert js('readSlot("resume")') == broken
            page.locator('#win-welcome [data-action=autosave]').click()
            assert js('readSlot("recovery")') == broken
            assert js('JSON.parse(readSlot("resume")).version===8')
            page.goto(origin + '/previous')

        # A freshly started firm replaces the session, while the named monthly slot survives.
        page.goto(origin + '/factory/')
        page.wait_for_function('hasControl && gameId==="main"')
        page.locator('#registrySecondary').click()
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        found_company(page)
        js('setSpeed(0)')
        page.reload()
        assert js('state.debt===0 && !state.doors.has(6) && speed===0')
        assert js('readSlot("autosave","main")') == legacy
        page.wait_for_function('hasControl')
        check_restart(page)
        check_playback(browser, origin, errors)
        check_old_mill(browser, origin, errors)
        assert not errors, errors[:3]
        print(engine.name, 'persistence OK')


with packed_site() as origin, sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        check(engine, origin)
