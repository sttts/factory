"""Inspect a live stock ledger, lead-time markers and touch purchasing in the portable game."""
from pathlib import Path
import re
import sys

from playwright.sync_api import sync_playwright
from founding import found_company, press


dist = Path(__file__).resolve().parents[1] / 'dist'


def check(engine):
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': 1420, 'height': 820}, locale='de-DE')
        page.on('pageerror', lambda e: errors.append(str(e.stack)))
        page.set_default_timeout(5000)
        page.goto((dist / 'Factory.html').as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name, clip=None):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=dist / (name + '.png'), clip=clip)

        # Only a new registration starts manual. The opening delivery has already been paid for.
        assert js("!state.autoBuy")
        js("""()=>{
            setSpeed(0)
            panels.replaceChildren()
            const s=state=startShift(state.identity,1)
            arrangeWorkshop(s,0)
            s.autoOrder=true
            s.guidance={...newGuidance(),level:3}
            for(let i=0;i<20000&&s.stock[1]!==18;i++) tick(s,step/secondsPerDay)

            // Let the warehouse finish its last delivery during a real maintenance stop.
            service(s,s.presses[0])
            for(let i=0;i<1000&&s.presses[0].service;i++) tick(s,step/secondsPerDay)
            if(s.presses[0].service||s.feeder.qty!==18||s.stock[1]!==18) throw Error('Expected 18 sheets at the press')

            // Start the warning comparison with enough stock for the whole route to the press.
            s.stock[1]=s.feeder.qty=24
            s.job.qty+=6

            // Reopen the running company, as the player would after a break.
            state=deserialize(serialize(s))
            hintBook.off=true
            hideHint()
            focusMap(-212,181,1.48/baseScale(),false)
            updateUI(true)
            render(state)
        }""")
        supply = page.locator('[data-deal=purchase]')
        tip = page.locator('#buttonHelp')
        supply.hover()
        tip.wait_for()
        counts = tip.locator('.stock-stop b')
        assert counts.all_inner_texts() == ['0', '0', '24']
        assert tip.locator('.stock-stop canvas').count() == 3
        assert tip.locator('.supply-hover-detail > div strong').inner_text() == 'Stahlblech'
        assert tip.locator('.supply-hover-loads').is_hidden()
        assert not re.search(r'\d+:\d+|Lieferanten vergleichen', tip.inner_text())
        assert not tip.locator('button, a, .stock-ledger').count()
        assert js("hits.some(h=>h.summary==='An den Maschinen'&&h.detail.includes('24 × Stahlblech'))")
        assert supply.get_attribute('data-supply-tone') == 'safe'
        assert 'Automatik' not in tip.inner_text()
        assert tip.locator('.stock-mode span').inner_text() == 'Du bestellst selbst'
        assert supply.get_attribute('data-responsibility') == 'owner'
        assert js("""[...document.querySelectorAll('#business [data-deal]')].every(b=>
          b.dataset.responsibility&&b.getAttribute('aria-description')&&
          (b.dataset.lots ? b.querySelector('.lot-pin').getBoundingClientRect().width===2 :
            !b.hasAttribute('data-point')||(b.hasAttribute('data-material-rail')?
              getComputedStyle(b.querySelector('i'),'::after').width==='13px':b.querySelector('i svg').clientWidth===15)))""")
        assert page.locator('#counter').get_attribute('data-responsibility') == 'auto'
        assert page.locator('[data-deal=lab]').get_attribute('data-responsibility') == 'owner'
        js('state.autoOrder=false;updateUI(true)')
        assert page.locator('#counter').get_attribute('data-responsibility') == 'owner'
        js('state.autoOrder=true;updateUI(true)')
        assert supply.get_attribute('data-sign') == 'manual'
        def refill_clock():
            return js("""() => {
                const s=state, plan=purchaseWindow(s,stockForecast(s,1))
                const duration=dealClock(plan.cover), delivery=dealClock(plan.lead)
                const remaining=supplyDifference(plan.cover,plan.lead)
                return [duration,delivery,remaining]
            }""")

        safe_clock = refill_clock()
        assert re.findall(r'−?\d+:\d+', supply.inner_text()) == [safe_clock[2]]
        assert 'Für den Folgeauftrag' not in tip.inner_text()
        assert all(t in supply.get_attribute('aria-description') for t in safe_clock)
        capture('stock')
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.locator('#business').screenshot(path=dist / 'strip.png')
        capture('stock-detail', {'x': 113, 'y': 222, 'width': 958, 'height': 598})
        capture('stock-hint', {'x': 150, 'y': 585, 'width': 545, 'height': 235})

        # Split the existing stock. The loaded truck has not added anything yet.
        js("state.feeder.qty=6;state.purchase={product:1,qty:24,vendor:1,arrives:state.time+6};updateUI(true)")
        page.wait_for_function("document.querySelector('#buttonHelp .stock-stop:first-child b')?.textContent==='24'")
        assert counts.all_inner_texts() == ['24', '18', '6']
        assert tip.locator('.stock-mode strong').inner_text() == '✓ Pünktlich · Fa. Mittelmaß'
        assert tip.locator('.supply-hover-loads li span').inner_text() == 'Fa. Mittelmaß · 24'
        assert tip.locator('.supply-hover-loads li strong').inner_text() == 'Ankunft in ' + js(
            'dealClock(motionSeconds(6)-receivingDockPause)')
        assert 'Meyer' not in tip.inner_text() and js('state.vendor===0')
        capture('split-hint', {'x': 150, 'y': 585, 'width': 545, 'height': 235})
        js("state.feeder.qty=24;state.purchase=null;updateUI(true)")
        page.wait_for_function("document.querySelector('#buttonHelp .stock-stop:last-child b')?.textContent==='24'")

        # The supplier dialog opens on the same three stops and keeps the detailed totals accessible.
        supply.click()
        route = page.locator('#supplyLocations .stock-route')
        route.wait_for()
        assert route.locator('canvas').count() == 3
        assert route.locator('b').all_inner_texts() == ['0', '0', '24']
        ledger = route.get_attribute('aria-label')
        assert all(t in ledger for t in ['Verfügbar 24', 'Anlieferungslager 0', 'An den Maschinen 24', 'Unterwegs 0'])
        timing = page.locator('#supplyTiming').inner_text()
        assert 'An den Maschinen' in timing and all(t in timing for t in safe_clock), timing
        page.mouse.move(40, 100)
        assert page.locator('#supplySettings').is_hidden()
        assert 'Automatik' not in page.locator('#supplierMenu').inner_text()
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.locator('#supplierMenu').screenshot(path=dist / 'early-settings.png')

        # The deep control is available even before Hilde introduces the direct route.
        page.locator('#supplierMenu [data-supply=market]').click()
        market = page.locator('#win-market')
        market.locator('[data-fold=reorder] summary').click()
        assert market.locator('[data-action=autoBuy]').is_visible()
        assert 'Dreimal selbst eingekauft' not in market.inner_text()
        market.locator('.title [data-action=close]').click()

        # Resume the same distribution after Hilde has introduced purchasing.
        js("state.guidance.buyingIntroduced=true;state=deserialize(serialize(state));updateUI(true)")
        supply.click()
        page.mouse.move(40, 100)
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.locator('#supplierMenu').screenshot(path=dist / 'settings.png')

        # Another selected product must not inherit the truck or stock of the active line.
        skills = js('state.skills')
        js("""state.skills=[...new Set([...state.skills,0])];state.feeder.qty=6;
              state.purchase={product:1,qty:24,vendor:1,arrives:state.time+6};updateUI(true)""")
        stops = route.locator('.stock-stop b')
        assert stops.all_inner_texts() == ['24', '18', '6']
        assert page.locator('#inbound summary span b').inner_text() == 'Fa. Mittelmaß'
        page.locator('#inbound summary').click()
        assert '✓ Pünktlich' in page.locator('#inbound details[open]').inner_text()
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.locator('#supplierMenu').screenshot(path=dist / 'dialog-stacks.png')
        page.locator('#supplyProduct').click()
        page.locator('#supplyChoices [value="0"]').click()
        assert stops.all_inner_texts()[0] == '0'
        assert 'Mittelmaß' not in page.locator('#supplyLocations').inner_text()
        assert page.locator('#supplyLoads').is_hidden()
        assert page.locator('#purchaseLots button').first.is_enabled()
        assert js('state.purchase.product===1 && state.purchase.vendor===1')
        page.locator('#supplyProduct').click()
        page.locator('#supplyChoices [value="1"]').click()
        assert stops.all_inner_texts() == ['24', '18', '6']
        js("skills=>{state.skills=skills;state.feeder.qty=24;state.purchase=null;updateUI(true)}", skills)
        page.locator('#supplySettings').click()
        toggle = page.locator('#win-market [data-fold=reorder][open] [data-action=autoBuy]')
        toggle.wait_for()
        assert js('marketIndex===1 && !state.autoBuy && !state.purchase')
        assert toggle.evaluate('b=>b.getBoundingClientRect().bottom<=innerHeight')
        toggle.click()
        assert js('state.autoBuy')
        page.locator('#win-market [data-action="manual:buying"]').click()
        assert not js('state.autoBuy')
        page.locator('#win-market .title [data-action=close]').click()
        page.mouse.move(40, 100)
        supply.hover()
        tip.wait_for()

        assert 'Automatik aus' in tip.inner_text()
        js("state.feeder.qty=6;state.purchase={product:1,qty:24,vendor:1,arrives:state.time+6};updateUI(true)")
        page.wait_for_function("document.querySelector('#buttonHelp .stock-stop:first-child b')?.textContent==='24'")
        assert tip.evaluate("t=>t.querySelector('.stock-mode strong').offsetLeft<t.querySelector('.stock-mode span').offsetLeft")
        capture('split-automatic', {'x': 150, 'y': 585, 'width': 545, 'height': 235})
        js("state.feeder.qty=24;state.purchase=null;updateUI(true)")

        page.wait_for_function("document.querySelector('#buttonHelp .stock-stop:first-child b')?.textContent==='0'")

        # A live hover must change at both boundaries without leaving the button.
        for qty, tone in [(22, 'low'), (18, 'late')]:
            js(f'''for(let i=0;i<6000&&state.stock[1]>{qty};i++) tick(state,step/secondsPerDay)
                   updateUI(true);render(state)''')
            assert supply.get_attribute('data-supply-tone') == tone
            assert supply.get_attribute('data-sign') == ('watch' if tone == 'low' else 'alert')
            assert re.findall(r'−?\d+:\d+', supply.inner_text()) == [('−' if tone == 'late' else '') + refill_clock()[2]]
            page.wait_for_function(f"document.querySelector('#buttonHelp .stock-stop:last-child b')?.textContent==='{qty}'")
            assert counts.all_inner_texts() == ['0', '0', str(qty)]
            assert not re.search(r'\d+:\d+', tip.inner_text())
            capture(tone, {'x': 115, 'y': 374, 'width': 600, 'height': 446})
        assert tip.locator('.stock-mode .loss').inner_text() == '! Meyer & Söhne'
        assert 'Fa. Mittelmaß' not in tip.inner_text()
        assert 'Lieferlücke ' + refill_clock()[2] in supply.get_attribute('aria-description')
        assert js("businessAdvice(state).some(a=>a.topic==='supply'&&a.faster!=null)")
        page.mouse.move(40, 100)
        page.keyboard.press('Tab')
        supply.focus()
        tip.wait_for()
        assert 'Meyer & Söhne' in tip.inner_text()

        saved = js("serialize(state)")

        # Changing the next supplier never relabels a truck already on its way.
        js("chooseVendor(state,1);state.stock[1]=state.feeder.qty=5;updateUI(true)")
        page.wait_for_function("document.querySelector('#buttonHelp .stock-mode .loss')?.textContent.includes('Mittelmaß')")
        assert tip.locator('.stock-mode .loss').evaluate("e=>getComputedStyle(e).color") == 'rgb(163, 41, 22)'
        assert 'Eil & Teuer' not in tip.inner_text()
        capture('late-middle', {'x': 150, 'y': 585, 'width': 545, 'height': 235})
        js("state.purchase={product:1,qty:24,vendor:1,arrives:state.time+6};chooseVendor(state,2);updateUI(true)")
        page.wait_for_function("document.querySelector('#buttonHelp .stock-stop:first-child b')?.textContent==='24'")
        assert 'Fa. Mittelmaß' in tip.inner_text() and 'Eil & Teuer' not in tip.inner_text()
        js("save=>{state=deserialize(save);updateUI(true)}", saved)

        # A vendor failure cannot cancel or cross out another carrier's paid lorry.
        js("state.purchase={product:1,qty:24,vendor:1,arrives:state.time+6};disaster(state,'Lieferantenpleite');updateUI(true)")
        tip.locator('.stock-mode s').wait_for()
        assert tip.locator('.stock-mode s').inner_text() == 'Meyer & Söhne'
        assert 'Fa. Mittelmaß' in tip.inner_text() and js('state.purchase.vendor===1')
        js("chooseVendor(state,1);disaster(state,'Lieferantenpleite');state=deserialize(serialize(state));updateUI(true)")
        page.wait_for_function("document.querySelector('#buttonHelp .stock-mode s')?.textContent==='Fa. Mittelmaß'")
        assert not js("state.purchase") and 'pleite' in tip.inner_text()
        assert 'Lieferant wechseln' in supply.inner_text()
        assert supply.evaluate("b=>b.hasAttribute('data-supplier-failed')&&!b.hasAttribute('data-quiet')")
        assert tip.locator('.stock-mode s').evaluate("e=>getComputedStyle(e).textDecorationLine==='line-through'")
        assert not js("businessAdvice(state).some(a=>a.topic==='supply'&&a.vendor===state.embargo)")
        capture('failed-vendor', {'x': 150, 'y': 585, 'width': 545, 'height': 235})
        supply.click()
        menu = page.locator('#supplierMenu')
        assert 'Wechsle zu einem anderen Lieferanten.' in menu.inner_text()
        assert menu.locator('.stock-mode s').inner_text() == 'Fa. Mittelmaß'
        assert menu.locator('#purchaseLots').is_hidden()
        assert menu.locator('#suppliers button').nth(1).is_disabled()
        if '--capture' in sys.argv and engine.name == 'chromium':
            menu.screenshot(path=dist / 'failed-menu.png')
        cash = js('state.money')
        menu.locator('#suppliers button').last.click()
        assert js('state.vendor===2&&!state.purchase&&state.money') == cash
        assert menu.locator('#purchaseLots').is_visible()
        assert not supply.evaluate("b=>b.hasAttribute('data-supplier-failed')")
        page.keyboard.press('Escape')
        js("save=>{state=deserialize(save);updateUI(true)}", saved)

        # The stock should follow the relocated input machine even when the stand used to disappear.
        js("""()=>{
            const s=state
            Object.assign(s.presses[0],{x:2,y:1,rot:1,access:[4,1]})
            render(s)
        }""")
        assert js("""()=>{
            const h=hits.find(h=>h.summary==='An den Maschinen')
            return h&&h.detail.includes('18 × Stahlblech')&&Math.abs(h.u+h.w/2-iso(2.5,2.89)[0])<1
        }""")
        capture('moved')

        # Hilde must take the player to the supplier comparison without signing or spending money.
        page.mouse.move(110, 110)
        js("""()=>{
            document.activeElement.blur()
            hideHint()
            state.guidance=newGuidance()
            setSpeed(1)
            updateUI(true)
            setSpeed(0)
        }""")
        call = page.locator('#officeCall')
        call.wait_for()
        assert 'Lieferlücke' in call.inner_text() and 'Fa. Mittelmaß' in call.inner_text(), call.inner_text()
        if '--capture' in sys.argv and engine.name == 'chromium':
            call.screenshot(path=dist / 'hilde.png')
        money = js('state.money')
        call.locator('[data-call=do-suppliers]').click()
        assert page.locator('#win-market').is_visible() and js('!state.purchase&&state.money') == money
        assert not errors, errors[:2]

        # Escalate immediately, even when the previous pulse has not finished. Reloading is silent.
        for reduced in (False, True):
            page.emulate_media(reduced_motion='reduce' if reduced else 'no-preference')
            pulses = js("""()=>{
                const tile=document.querySelector('[data-deal=purchase]')
                const flashes=()=>tile.getAnimations().filter(a=>a.animationName==='tile-light')
                const inspect=()=>{
                    updateDeals(state)
                    const before=flashes()
                    for(let i=0;i<5;i++) updateDeals(state)
                    if(flashes().some(a=>!before.includes(a))) throw Error('Countdown repeated the warning')
                    return [tile.dataset.sign,before.length]
                }
                const s=state=startShift(state.identity)
                s.autoBuy=false
                s.lastReceipt=0
                s.purchase=null
                const samples=[]
                for(const n of [24,18,13]) {
                    s.stock[0]=n
                    samples.push(inspect())
                }
                state=deserialize(serialize(s))
                samples.push(inspect())
                state.autoBuy=true
                for(const n of [24,17]) {
                    state.stock[0]=n
                    samples.push(inspect())
                }
                checkSupplies(state)
                if(!state.purchase) throw Error('Expected the automatic refill')
                samples.push(inspect())
                state.purchase.arrives+=6
                samples.push(inspect())
                return samples
            }""")
            count = 0 if reduced else 1
            assert pulses == [['manual', 0], ['watch', count], ['alert', count], ['alert', 0],
                              ['gear', 0], ['gear', 0], ['gear', 0], ['alert', count]], pulses
            assert supply.locator('b').inner_text().startswith('−')

        # A buyer without permission to spend needs attention even before the deadline.
        js('state.purchase=null;state.available[0]=100;state.money=0;updateUI(true)')
        assert supply.get_attribute('data-supply-tone') == 'blocked'
        assert 'Zu wenig Geld' in supply.inner_text()
        assert 'Automatik an' in supply.get_attribute('aria-description')

        check_receipts(page, False)
        check_parallel_supply_markers(page, False)
        check_crowded_supply_hover(page, False)
        check_receiving_rail(page, False)
        check_paid_supply_gap(page, False)
        check_follow_up(page, False)
        check_materials(page, False)
        check_reserve(page, False)
        assert not errors, errors[:2]

        # Mouse and touch need separate browser contexts in Firefox.
        page.close()
        page = browser.new_page(viewport={'width': 390, 'height': 780}, locale='de-DE', has_touch=True)
        page.on('pageerror', lambda e: errors.append(str(e.stack)))
        page.set_default_timeout(5000)
        page.goto((dist / 'Factory.html').as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        js("save=>{setSpeed(0);state=deserialize(save);updateUI(true);render(state)}", saved)
        supply = page.locator('[data-deal=purchase]')
        supply.tap()
        menu = page.locator('#supplierMenu')
        menu.wait_for()
        assert menu.locator('.stock-stop b').all_inner_texts() == ['0', '0', '18']
        assert menu.locator('.stock-mode .loss').inner_text() == '! Meyer & Söhne'
        assert 'Automatik aus' in menu.inner_text()
        assert menu.locator('#suppliers [data-late] strong').all_inner_texts() == ['Meyer & Söhne']
        assert menu.locator('#suppliers [aria-pressed=true]').get_attribute('data-late') is not None
        capture('touch')
        js('state.autoBuy=true;updateUI(true)')
        assert 'Automatik an' in menu.inner_text()
        js("appointExecutive(state,0,'buying',1);updateUI(true)")
        assert 'Rosa Vorrat' in menu.inner_text() and 'Nur Vorschläge' in menu.inner_text()
        assert supply.get_attribute('data-responsibility') == 'owner'
        js("setMandate(state,0,'buying',2);updateUI(true)")
        assert 'Delegiert' in menu.inner_text() and 'Rosa Vorrat' in menu.inner_text()
        assert supply.get_attribute('data-responsibility') == 'auto'
        capture('buyer')
        js("appointExecutive(state,0,'buying',0);state.autoBuy=false;updateUI(true)")
        for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
            js(f"setLanguage('{lang}');updateUI(true)")
            assert menu.evaluate('m=>m.scrollWidth<=m.clientWidth+1&&m.querySelector(".deal-rows").scrollWidth<=m.clientWidth+1')
            assert ('An den Maschinen' in menu.locator('.stock-route').get_attribute('aria-label')) == (lang == 'de')
            assert (menu.locator('.stock-stop').last.inner_text().endswith('Maschinen')) == (lang == 'de')
        menu.locator('#suppliers button').last.tap()
        assert js('state.vendor===2&&!state.purchase')
        assert menu.locator('#suppliers [aria-pressed=true]').get_attribute('data-late') is None
        assert supply.get_attribute('data-supply-tone') in ['low', 'safe']
        menu.locator('#purchaseLots button').first.tap()
        assert js('state.purchase.vendor===2&&state.stock[1]===18')
        assert int(menu.locator('.stock-stop b').first.inner_text()) == js('state.purchase.qty') > 0
        assert menu.locator('.stock-stop b').last.inner_text() == '18'
        assert menu.is_visible()
        js("appointExecutive(state,0,'buying',1);updateUI(true)")

        # Follow the supplier shortcut through free purchasing settings to the buyer's desk.
        menu.locator('#supplySettings').tap()
        market = page.locator('#win-market')
        assert market.locator('[data-action=autoBuy]').is_visible()
        assert js("marketIndex===1 && state.purchase.vendor===2 && !state.autoBuy")
        market.locator('[data-action="delegate:buying"]').tap()
        assert js("panels.lastElementChild.id==='win-management' && deskRole==='buying' && deskUnit===0")
        assert js("state.purchase.vendor===2 && !state.autoBuy")
        check_receipts(page, True)
        check_parallel_supply_markers(page, True)
        check_crowded_supply_hover(page, True)
        check_receiving_rail(page, True)
        check_paid_supply_gap(page, True)
        check_follow_up(page, True)
        check_buyer_call(page)
        check_materials(page, True)
        page.set_viewport_size({'width': 320, 'height': 650})
        check_reserve(page, True)
        assert not errors, errors[:2]
        print(engine.name, 'stock ledger OK')


def check_receipts(page, touch):
    # A transfer covers part of the order. The player buys the balance from the market.
    js = page.evaluate
    assert js("""()=>{
        setSpeed(0)
        closeDealMenu()
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        Object.assign(s,{money:2000,purchase:null,vendor:0,lastReceipt:0,autoBuy:false,autoOrder:false})
        s.job.qty=72
        s.stock[0]=24
        s.materials[0]=2
        s.available[0]=120
        const mill=plantAt(s,1)
        mill.owned=true
        mill.stock[0]=12
        const sent=dispatchTrip(s,1,0,0,1,12)
        updateUI(true)
        return sent
    }""")
    menu = page.locator('#supplierMenu')
    tile = page.locator('[data-deal=purchase]')
    freight = tile.locator('.supply-travel')
    assert freight.count() == 1 and tile.get_attribute('data-order-by') is not None
    press(tile, touch=touch)
    assert menu.locator('#supplyBalance strong').inner_text() == 'Es fehlen 36'
    assert menu.locator('#purchaseLots button').evaluate_all('bs=>bs.map(b=>+b.value)') == [12, 36, 72]
    press(menu.locator('#purchaseLots .primary-action'), touch=touch)
    assert js('state.purchase.qty===36 && state.purchase.cost===72')
    assert menu.locator('#purchaseLots').is_visible()
    assert 'Bedarf gedeckt' in menu.locator('#supplyBalance').inner_text()
    assert menu.locator('.stock-stop b').first.inner_text() == '48'
    assert menu.locator('#inbound summary>b').all_inner_texts() == ['12', '36']
    assert freight.count() == 2 and tile.get_attribute('data-order-by') is None
    departure = freight.last.evaluate('el=>parseFloat(el.style.left)')

    # Follow the original receipt through a vendor change and the earlier truck's arrival.
    own = menu.locator('#inbound details.own')
    market = menu.locator('#inbound details:not(.own)')
    press(own.locator('summary'), touch=touch)
    assert 'Walzwerk Glatt' in own.inner_text() and 'Fracht 3 M' in own.inner_text()
    press(market.locator('summary'), touch=touch)
    press(menu.locator('#suppliers button').nth(1), touch=touch)
    assert js('state.vendor===1 && state.purchase.vendor===0')
    assert 'Meyer & Söhne' in market.inner_text() and 'Bezahlt 72 M' in market.inner_text()
    assert 'Ø 2,00' in market.inner_text()
    js("""()=>{
        for(let i=0;i<1200&&!state.network.trips[0].returning;i++) tick(state)
        updateUI(true)
    }""")
    assert not own.count() and market.locator('div').is_visible()
    assert menu.locator('.stock-stop b').first.inner_text() == '36'
    assert freight.count() == 1 and freight.evaluate('el=>parseFloat(el.style.left)') > departure

    def receive_truck():
        js("""()=>{
            for(let i=0;i<1200&&supplierPurchases(state).length;i++) tick(state)
            updateUI(true)
        }""")
        assert menu.locator('#supplyLoads').is_hidden() and menu.locator('#purchaseLots').is_visible()

    receive_truck()
    assert js('state.receipt.qty===36')
    assert freight.evaluate('el=>el.style.left') == '100%'
    assert js("""()=>{
      for(let i=0;i<1200&&state.receipt;i++) tick(state)
      updateUI(true)
      return !state.receipt
    }""")
    assert not freight.count()
    js('for(let i=0;i<330;i++) tick(state);updateUI(true)')
    assert not freight.count()

    # A two-wagon train keeps one receipt. Its remaining cargo includes a paused unload.
    assert js("""()=>{
        const s=state
        s.network.upgrades.push(railTech)
        const sent=buildRail(s)&&orderRail(s)
        updateUI(true)
        return sent
    }""")
    assert market.locator('summary>b').inner_text() == '48'
    press(market.locator('summary'), touch=touch)
    assert 'Nächster Waggon' in market.inner_text()
    js('advanceRail(state,19);state.strike=1;updateUI(true)')
    assert market.locator('summary>b').inner_text() == '24'
    assert 'Entladung unterbrochen' in market.inner_text() and '48 × Weißblech' in market.inner_text()

    # Resuming the train moves its receipt ahead of a newly ordered truck without stealing focus.
    assert js('()=>{const sent=orderMaterials(state,12,0);updateUI(true);return sent}')
    assert menu.locator('#inbound summary>b').all_inner_texts() == ['12', '24']
    train = menu.locator('#inbound details[open] summary')
    train.focus()
    assert train.evaluate('el=>document.activeElement===el')
    js('state.strike=0;updateUI(true)')
    assert menu.locator('#inbound summary>b').all_inner_texts() == ['24', '12']
    assert train.evaluate('el=>document.activeElement===el')
    js('advanceRail(state,6);updateUI(true)')
    assert menu.locator('#inbound summary>b').all_inner_texts() == ['12']
    assert not train.count()
    assert market.locator('summary').evaluate('el=>document.activeElement===el')

    # After the final arrival, keep keyboard navigation on this same material.
    receive_truck()
    assert menu.locator('#supplyChoices [aria-selected=true]').evaluate('el=>document.activeElement===el')


def check_parallel_supply_markers(page, touch):
    js = page.evaluate
    js("""()=>{
      setSpeed(0);closeDealMenu();panels.replaceChildren()
      const s=state=startShift(undefined,0,112350)
      arrangeWorkshop(s,0)
      Object.assign(s,{money:2000,purchase:null,vendor:0,lastReceipt:0,autoBuy:false,autoOrder:false,talks:false})
      s.job.qty=72
      s.stock[0]=s.feeder.qty=15
      s.available[0]=120
      if(!orderMaterials(s,12,0)) throw Error('Could not book the first supplier truck')
      s.time=4
      if(!orderMaterials(s,18,0)) throw Error('Could not book the second supplier truck')
      s.time=s.purchase.arrives-.25
      updateUI(true)
    }""")
    tile = page.locator('#deals [data-deal=purchase]')
    markers = tile.locator('.supply-band .supply-travel')
    assert markers.count() == 2
    js('state.time=state.purchase.arrives;employee(state,8).sick=state.time+5;updateUI(true)')
    assert tile.evaluate('b=>b.deal.waiting&&b.deal.loads[1].left===8')
    assert markers.count() == 2
    assert sorted(markers.evaluate_all("ms=>ms.map(m=>parseFloat(m.style.left))")) == [61, 100]

    # The single-material hover has exactly the same brackets, marker positions and separate receipts.
    if touch:
        bounds = tile.bounding_box()
        point = dict(pointerType='touch', clientX=bounds['x']+8, clientY=bounds['y']+12)
        tile.dispatch_event('pointerdown', point)
    else:
        tile.hover()
    hover = page.locator('#buttonHelp .supply-hover-detail')
    hover.wait_for()
    assert 'An der Rampe' in hover.locator('.supply-hover-loads').inner_text()
    assert sorted(hover.locator('li span').all_inner_texts()) == ['Meyer & Söhne · 12', 'Meyer & Söhne · 18']
    assert hover.locator('.supply-travel').evaluate_all('ms=>ms.map(m=>m.style.left)') == markers.evaluate_all(
        'ms=>ms.map(m=>m.style.left)')
    assert hover.locator('[data-at-end]').evaluate("""el=>{
      const band=el.parentElement, bracket=getComputedStyle(band,'::after')
      return Math.abs(el.getBoundingClientRect().right-band.getBoundingClientRect().right)<1&&
        bracket.borderLeftWidth==='0px'&&bracket.borderRightWidth==='1px'
    }""")
    if touch:
        tile.dispatch_event('pointerup', point)
    js("""()=>{
      state.posts[8]=null
      state.workers=state.workers.filter(w=>w.serial!==8)
      for(let i=0;i<100;i++) tick(state,.1,false)
      updateUI(true)
    }""")
    if touch:
        bounds = tile.bounding_box()
        point = dict(pointerType='touch', clientX=bounds['x']+8, clientY=bounds['y']+12)
        tile.dispatch_event('pointerdown', point)
    later = hover.locator('.supply-hover-loads li').filter(has_text='Meyer & Söhne · 18')
    later.get_by_text('Wartet auf Wareneingang').wait_for()
    assert tile.locator('[data-at-end]').count() == 1
    if touch:
        tile.dispatch_event('pointerup', point)
    else:
        page.mouse.move(10, 10)


def check_crowded_supply_hover(page, touch):
    viewport = page.viewport_size
    page.set_viewport_size({'width': 568, 'height': 320})
    page.evaluate("""()=>{
      setSpeed(0);closeDealMenu();panels.replaceChildren()
      const s=state=startShift(undefined,0,112350)
      arrangeWorkshop(s,0)
      Object.assign(s,{money:2000,purchase:null,vendor:0,lastReceipt:0,autoBuy:false,autoOrder:false,talks:false})
      s.job.qty=160;s.stock[0]=s.feeder.qty=15;s.available[0]=160
      for(let i=0;i<12;i++) if(!orderMaterials(s,12,0)) throw Error('Could not book #'+(i+1))
      s.time+=3
      updateUI(true);render(s)
    }""")
    tile = page.locator('#deals [data-deal=purchase]')
    if touch:
        bounds = tile.bounding_box()
        point = dict(pointerType='touch', clientX=bounds['x']+8, clientY=bounds['y']+12)
        tile.dispatch_event('pointerdown', point)
    else:
        tile.hover()
    tip = page.locator('#buttonHelp:has(.supply-hover-detail)')
    tip.wait_for()
    assert tip.evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight')
    assert tip.locator('[data-shipment-end]').count() == 12
    visible = tip.locator('.supply-hover-loads li:visible').count()
    assert 0 < visible < 12
    assert tip.locator('.supply-hover-overflow').inner_text() == f'Weitere Lieferungen · {12-visible}'
    if touch:
        tile.dispatch_event('pointerup', point)
    press(tile, touch=touch)
    menu = page.locator('#supplierMenu')
    assert menu.locator('#inbound details').count() == 12
    page.evaluate('closeDealMenu()')
    page.set_viewport_size(viewport)


def check_receiving_rail(page, touch):
    # A paid load remains visible past the demand for the current order.
    js = page.evaluate
    js("""()=>{
      setSpeed(0);closeDealMenu();panels.replaceChildren()
      const s=state=startShift(undefined,0,112350)
      arrangeWorkshop(s,0)
      Object.assign(s,{money:2000,purchase:null,vendor:0,lastReceipt:0,autoBuy:false,autoOrder:false,talks:false})
      s.job.qty=24
      s.stock[0]=s.feeder.qty=30
      if(!orderMaterials(s,12,0)) throw Error('Could not book the paid surplus')
      updateUI(true)
    }""")
    tile = page.locator('#deals [data-deal=purchase]')
    assert not tile.get_attribute('data-order-by')
    assert tile.locator('.supply-band.inbound .supply-travel').count() == 1
    assert tile.evaluate("b=>parseFloat(b.style.getPropertyValue('--stock'))<100")

    # The receipt is owned by the company but cannot supply a press through a blocked warehouse.
    js("""()=>{
      const s=state
      s.purchase=null
      s.job.qty=72
      s.stock[0]=s.feeder.qty=15
      if(!orderMaterials(s,57,0)) throw Error('Could not book the restock')
      for(let i=0;i<2000&&s.purchase;i++) tick(s)
      if(s.receipt?.qty!==57) throw Error('Truck has not reached receiving')
      startAssembly(s,stockArea(s),30)
      for(let i=0;i<2000&&s.feeder.qty;i++) tick(s)
      if(s.receipt?.qty!==57||s.feeder.qty) throw Error('Receipt is not held with an empty feeder')
      updateUI(true)
    }""")
    assert 'Lieferlücke' in tile.get_attribute('aria-description')
    assert tile.evaluate("b=>b.deal.available===0 && b.deal.stock.cover===0")
    assert tile.locator('.supply-band.late .supply-travel').count() == 1
    press(tile, touch=touch)
    assert 'Lieferlücke' in page.locator('#supplyTiming').inner_text()
    js('closeDealMenu()')

    # A queued steel order must not change the tinplate warning while both deliveries are pending.
    js("""()=>{
      const s=state,mill=plantAt(s,1)
      mill.owned=true
      mill.stock[0]=12
      if(!dispatchTrip(s,1,0,0,1,12)) throw Error('Could not send the works vehicle')
      updateUI(true)
    }""")
    gaps = tile.locator('.supply-band.gap').count()
    assert gaps > 0
    js("""()=>{
      state.skills.push(1)
      state.stock[1]=30
      state.orderQueue=[{name:'Lilo',qty:30,price:8,due:4,product:1}]
      updateUI(true)
    }""")
    assert tile.locator('[data-material="1"]').count() == 1
    tinplate = tile.locator('[data-material="0"]')
    assert tinplate.get_attribute('data-supply-tone') == 'late'
    assert tinplate.locator('.supply-band.gap').count() == gaps


def check_paid_supply_gap(page, touch):
    # Compare a late trip to the press with a founding pallet that covers all remaining work.
    js = page.evaluate
    for starter in (False, True):
        times = js("""starter => {
            setSpeed(0)
            closeDealMenu()
            panels.replaceChildren()
            const s=state=startShift(state.identity,0,112350)
            arrangeWorkshop(s,1)
            sharedBreaks(s,false)
            s.smoking='Verbot'
            s.autoBuy=s.autoOrder=s.talks=false
            s.lastReceipt=starter?-1:0
            s.purchase=null
            s.stock[0]=s.feeder.qty=12
            s.job.qty=starter?34:84
            s.money=1000
            if(!orderMaterials(s,starter?32:72,0)) throw Error('Could not book the paid delivery')
            const stock=stockForecast(s,0),load=incomingSupplies(s,0)[0]
            if(!(load.left<stock.cover&&stock.cover<load.readyIn)) throw Error('Expected the gap after the gate')
            updateUI(true)
            render(s)
            return [dealClock(load.left),dealClock(load.readyIn)]
        }""", starter)
        tile = page.locator('[data-deal=purchase]')
        assert (tile.get_attribute('data-supply-tone') == 'late') == (not starter)
        press(tile, touch=touch)
        timing = page.locator('#supplierMenu #supplyTiming')
        timing.wait_for()
        text = timing.inner_text()
        assert 'Unterwegs ' + times[0] in text
        assert ('Lieferlücke' in text) == (not starter)
        assert js("productionDiagnosis(state).ranked.some(r=>r.id==='stock:0')") == (not starter)
        if starter:
            assert 'Zeitpuffer' in text
            assert js("""() => {
                const s=state
                for(let i=0;i<3000;i++) {
                    tick(s)
                    if(s.presses[0].made>=34) return true
                    if(['Wartet auf Lager','Wartet auf Lieferung','Material fehlt'].includes(s.presses[0].state))
                        return false
                }
                return false
            }""")
        else:
            assert 'An den Maschinen ' + times[1] in text
            assert js("""() => {
                const s=state
                let arrival,empty
                for(let i=0;i<1900;i++) {
                    tick(s)
                    if(!arrival&&s.receipt?.product===0) arrival=s.time
                    if(!empty&&s.presses[0].made>0&&!s.feeder.qty) empty=s.time
                    if(empty&&s.feeder.qty>0) return arrival<empty&&empty<s.time
                }
                return false
            }""")
        js('closeDealMenu()')


def check_materials(page, touch):
    # A paid load, two signed lots sharing wood and a stocked fourth material coexist.
    js = page.evaluate
    js("""()=>{
        closeDealMenu()
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity,1,112350)
        arrangeWorkshop(s,0)
        s.purchase={qty:24,product:1,vendor:1,arrives:6}
        s.stock[1]=18
        s.feeder.qty=6
        s.skills=[0,1,2,3,9]
        s.orderQueue=[9,2,0,9].map((product,i)=>({name:'Lilo',qty:36,price:6,due:3+i,product}))
        s.stock[9]=12
        s.stock[0]=42
        updateUI(true)
    }""")
    tile = page.locator('[data-deal=purchase]')
    menu = page.locator('#supplierMenu')
    picker = menu.locator('#supplyProduct')
    choices = menu.locator('#supplyChoices')
    balance = js('state.money')
    assert tile.locator('[data-material]:visible data').all_inner_texts() == (['18', '12'] if touch else ['18', '12', '0'])
    assert tile.locator('.material-more').inner_text() == ('+2' if touch else '+1')
    overview = page.locator('#buttonHelp .material-table')

    # The overflow count opens the normal picker already expanded, without buying anything.
    more = tile.locator('.material-more')
    more.tap() if touch else more.click()
    assert picker.get_attribute('aria-expanded') == 'true' and choices.get_attribute('aria-orientation') == 'vertical'
    assert js('state.money') == balance
    tile.tap() if touch else tile.locator('strong').click()
    assert menu.is_hidden()
    if touch:
        tile.tap(trial=True)
        pos = tile.bounding_box()
        point = {'pointerType': 'touch', 'clientX': pos['x'] + pos['width']/2, 'clientY': pos['y'] + pos['height']/2}
        tile.dispatch_event('pointerdown', point)
        overview.wait_for()
        assert overview.locator('img').count() == 4 and 'Ankunft' in overview.inner_text()
        assert overview.evaluate("el=>el.getBoundingClientRect().bottom<$('#dealPreview').getBoundingClientRect().top")
        tile.dispatch_event('pointerup', point)
        assert menu.is_hidden()
        tile.tap()
        assert js('supplierMenu.product===1')
    else:
        page.locator('#counter').focus()
        page.keyboard.press('Tab')
        overview.wait_for()
        assert tile.evaluate("b=>b===document.activeElement")
        keyboard = overview.inner_text()
        page.keyboard.press('Tab')
        tile.locator('strong').hover()
        overview.wait_for()
        assert overview.inner_text() == keyboard
        assert overview.locator('canvas').count() == 3 and overview.locator('img').count() == 4
        assert overview.locator('.material-row').nth(1).locator('b').all_inner_texts() == ['24', '12', '6']
        tile.locator('[data-material="1"]').hover()
        detail = overview.locator('[data-pointed]')
        detail.wait_for()
        assert 'Stahlblech' in detail.inner_text() and '18 verfügbar' not in detail.inner_text()
        assert overview.locator('[data-material] u:visible').count() == 4
        assert detail.locator('u').evaluate("""el=>{
            const band=el.querySelector('.supply-band.inbound,.supply-band.late')
            const marker=band?.querySelector('.supply-travel')
            return marker&&band.getBoundingClientRect().width>0&&marker.getBoundingClientRect().height>0&&
                getComputedStyle(band,'::after').borderRightWidth==='1px'&&
                el.getBoundingClientRect().bottom<=el.nextElementSibling.getBoundingClientRect().top
        }""")
        assert 'Ankunft' in detail.inner_text() and 'Vorrat bis' in detail.inner_text()
        assert overview.inner_text() == keyboard
        bounds = overview.bounding_box()

        # A release across columns must not open the default material on the shared button.
        wood = tile.locator('[data-material="9"]')
        wood.hover()
        page.mouse.down()
        tile.locator('[data-material="2"]').hover()
        page.mouse.up()
        assert menu.is_hidden()

        # A change in urgency cannot move the material between pointing and clicking.
        wood.hover()
        page.wait_for_function("document.querySelector('#buttonHelp [data-pointed]')?.textContent.includes('Rundholz')")
        assert overview.inner_text() == keyboard and overview.bounding_box() == bounds
        js('state.stock[9]=80;updateUI(true)')
        page.wait_for_function("document.querySelector('#buttonHelp [data-pointed] b:nth-of-type(2)')?.textContent==='80'")
        assert overview.locator('[data-material]').nth(1).get_attribute('data-material') == '9'
        assert tile.locator('[data-material]').nth(1).get_attribute('data-material') == '9'
        wood.click()
        assert js('supplierMenu.product===9')
        js('state.stock[9]=12;updateUI(true)')
        assert '60 × Rundholz für 2 Aufträge' in menu.locator('#supplyTiming').inner_text()
        tile.locator('[data-material="2"]').click()
        assert js('supplierMenu.product===2')
        picker.focus()
        page.keyboard.press('ArrowDown')
        page.keyboard.press('End')
        page.keyboard.press('Enter')
        assert js('supplierMenu.product===3')
        picker.click()
        page.keyboard.press('Escape')
        assert menu.is_visible() and picker.evaluate('p=>document.activeElement===p && p.ariaExpanded==="false"')
        assert choices.get_attribute('aria-orientation') == 'horizontal' and choices.locator('small').first.is_hidden()

    # Both views expose the same stock. Only the open rows include every material's status.
    for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
        js(f"languageChoice='{lang}';updateLanguage()")
        assert menu.locator('[data-material-page]:visible').count() == 0
        assert menu.locator('[data-material-page="1"]').get_attribute('aria-label') == js("tr('Weitere Materialien')")
        assert choices.locator('data:visible').all_inner_texts() == ['18', '12', '0', '42', '0']
        press(picker, touch=touch)
        assert choices.get_attribute('aria-orientation') == 'vertical'
        assert choices.locator('[role=option] img').count() == 5
        assert choices.evaluate('l=>l.scrollWidth<=l.clientWidth+1')
        assert choices.locator('button').evaluate_all("bs=>bs.map(b=>+b.value)") == [1, 9, 2, 0, 3]
        assert choices.locator('[aria-selected=true]').count() == 1
        if lang == 'de':
            assert 'Blechdosen' not in choices.inner_text() and 'Weißblech' in choices.inner_text()
        press(choices.locator('[value="0"]'), touch=touch)
        assert picker.get_attribute('aria-expanded') == 'false' and js('supplierMenu.product===0')
        assert choices.get_attribute('aria-orientation') == 'horizontal'
        assert choices.locator('[aria-selected=true] img').is_visible() and choices.locator('small').first.is_hidden()
        assert menu.locator('.stock-stop b').all_inner_texts() == ['0', '42', '0']

    # Paging must not select or order anything, even when the supply priority changes mid-scroll.
    js('state.skills.push(10,16,19);updateUI(true)')
    back = menu.locator('[data-material-page="-1"]')
    forward = menu.locator('[data-material-page="1"]')
    assert back.is_disabled() and picker.locator('span').inner_text() == '1–5 / 8'
    press(forward, touch=touch)
    page.wait_for_function("""()=>{
        const list=$('#supplyChoices')
        return list.scrollLeft+list.clientWidth>=list.scrollWidth-1 && list.nextElementSibling.disabled
    }""")
    js('state.stock[9]=80;updateUI(true)')
    assert forward.is_disabled() and picker.locator('span').inner_text() == '4–8 / 8'
    assert js('supplierMenu.product===0') and choices.locator('[value="9"] data').inner_text() == '80'
    press(choices.locator('button').last, touch=touch)
    assert js('supplierMenu.product===19')
    press(picker, touch=touch)
    assert back.is_hidden() and forward.is_hidden() and choices.locator('[value="1"] small').is_visible()
    assert choices.locator('[value="19"][aria-selected=true]').is_visible()
    press(choices.locator('button').first, touch=touch)
    assert js('supplierMenu.product===1') and back.is_disabled()
    assert choices.evaluate('l=>Math.abs(l.scrollLeft)<1')
    js('state.stock[9]=12;state.skills=[0,1,2,3,9];updateUI(true)')
    assert js('[state.money,state.purchase.product,state.purchase.qty,state.product]') == [balance, 1, 24, 1]

    # Only the normal confirmation buys the selected raw material, never the active product by accident.
    js('state.purchase=null;updateUI(true)')
    picker.tap() if touch else picker.click()
    wood = choices.locator('[value="9"]')
    wood.tap() if touch else wood.click()
    assert js('state.purchase===null && supplierMenu.product===9')
    buy = menu.locator('#purchaseLots .primary-action')
    assert buy.evaluate('b=>+b.value') == 60
    buy.tap() if touch else buy.click()
    assert js('state.money') < balance and js('state.purchase.product===9&&state.purchase.qty===60')
    assert menu.is_visible()


def check_reserve(page, touch):
    # The next invoice protects wages, power and one repair. A manual order may still spend the cash.
    js = page.evaluate
    js("""()=>{
        closeDealMenu()
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        Object.assign(s,{money:31,purchase:null,autoBuy:true,autoOrder:false})
        s.guidance={...newGuidance(),level:3}
        s.accounts=[{month:1,name:'Kaufhaus Soll & Haben',amount:185,product:0}]
        s.materials[0]=1.32
        checkSupplies(s)
        updateUI(true)
    }""")
    menu = page.locator('#supplierMenu')
    market = page.locator('#win-market')
    cash = page.locator('#win-cash')

    def click(target):
        press(target, touch=touch)

    click(page.locator('[data-deal=purchase]'))
    note = menu.locator('.supply-hold')
    before = note.inner_text()
    assert 'Automatik an' in menu.inner_text() and 'manuell bestellen' in menu.inner_text()
    assert all(t in before.replace('\u00a0', ' ') for t in ('Kasse 31 M', '1 Blech 2 M', '185 M', 'Rücklage 33 M'))
    assert note.locator('b').inner_text() == '4\u00a0M'
    assert menu.locator('#supplyProduct').is_hidden() and menu.locator('#supplyChoices strong').inner_text() == 'Weißblech'
    js('state.skills.push(1);updateUI(true)')
    assert menu.locator('#supplyChoices strong:visible').all_inner_texts() == ['Weißblech', 'Stahlblech']
    assert menu.locator('#supplyChoices span:visible').count() == 2
    click(menu.locator('#supplyChoices [value="1"]'))
    assert note.count() == 0
    click(menu.locator('#supplyProduct'))
    click(menu.locator('#supplyChoices [value="0"]'))
    click(note.locator('button'))
    assert menu.is_hidden() and cash.is_visible()
    click(cash.locator('[data-action=close]'))
    assert note.is_visible() and note.inner_text() == before and js('supplierMenu.product===0')

    # Open the same explanation in Purchasing and return with the comparison still expanded.
    click(menu.locator('[data-supply=market]'))
    note = market.locator('.supply-hold')
    assert note.inner_text() == before and 'Manuell bestellen' in market.inner_text()
    assert market.locator('.supply-trail').inner_text() == 'Unterwegs 0 ➜ Lager 0 ➜ Maschinen 0'
    click(market.locator('[data-fold=vendors] summary'))
    click(note.locator('button'))
    click(cash.locator('[data-action=close]'))
    assert market.locator('[data-fold=vendors][open]').is_visible()
    for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
        js("code=>{setLanguage(code);updateUI(true)}", lang)
        assert ('Mit Rücklage' in note.inner_text()) == (lang == 'de')
        assert market.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
    assert js('state.money===31&&!state.purchase&&state.autoBuy')
    click(market.locator('.supply-action [data-action="buy:23"]'))
    assert js('state.money===0&&state.purchase.qty===23&&!state.purchase.automatic&&state.autoBuy')
    assert 'Kasse 0 M' in note.inner_text().replace('\u00a0', ' ')
    assert note.locator('b').inner_text() == '35\u00a0M'


def check_follow_up(page, touch):
    # Recreate the eight remaining blanks. A losing quote cannot authorize a refill.
    js = page.evaluate
    js("""()=>{
        setSpeed(0)
        panels.replaceChildren()
        closeDealMenu()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        Object.assign(s,{autoBuy:true,autoOrder:true,purchase:null,lastReceipt:1,delivered:36,money:257.26})
        s.job.qty=72
        s.stock[0]=s.feeder.qty=8
        for(const p of s.presses) p.made=64
        Object.assign(s.contracts[0],{qty:60,price:.1,due:12})
        s.available[0]=120
        handleMarket(s)
        updateUI(true)
    }""")
    warning = page.locator('#notifications [data-event="follow-up"]')
    warning.wait_for()
    assert 'Folgeauftrag offen' in warning.inner_text()
    action = warning.locator('button').first
    action.tap() if touch else action.click()
    assert 'Voraussichtlich unrentabel' in page.locator('#win-product .sales-preview').inner_text()
    assert js('!state.orderQueue.length&&!state.purchase&&state.money===257.26')
    close = page.locator('#win-product .title [data-action=close]')
    close.tap() if touch else close.click()
    supply = page.locator('[data-deal=purchase]')
    if not touch:
        supply.hover()
        page.locator('#buttonHelp').wait_for()
        assert 'Folgeauftrag noch offen' in page.locator('#buttonHelp').inner_text()
    supply.tap() if touch else supply.click()
    assert 'Folgeauftrag noch offen' in page.locator('#supplyTiming').inner_text()

    # With a viable contract the same open menu should show the incoming truck.
    js('state.contracts[0].price=6;handleMarket(state);updateUI(true)')
    assert js('state.orderQueue.length===1&&state.purchase?.qty===60')
    assert not warning.count()
    assert page.locator('#supplierMenu .stock-stop b').first.inner_text() == '60'
    js('closeDealMenu()')


def check_buyer_call(page):
    # The third delivery teaches automation even with a research goal and no spare payroll.
    js = page.evaluate
    cash = js("""()=>{
        setSpeed(0)
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.autoBuy=false
        s.time=5
        s.guidance={...newGuidance(),level:0}
        s.liabilities=300-reserveStatus(s).bills
        s.money=operatingReserve(s)
        careerFirst(s,'chapter1')
        const project=careerOptions(s).get('invention')
        if(project?.tech==null) throw Error('Missing chapter two research project')
        chooseAmbition(s,'invention',s.product,project)
        for(let i=0;i<3;i++) {
            manualRoutine(s,'buying')
            receivePractice(s,{product:0,practice:true})
        }
        setSpeed(1);updateUI(true);setSpeed(0)
        return s.money
    }""")
    call = page.locator('#officeCall')
    assert js('state.guidance.call?.key===purchasingCall && state.guidance.buyingIntroduced')
    assert 'Gehaltsforderung' in call.inner_text() and 'Fehlbetrag' not in call.inner_text() and not call.locator('[data-call=do-manage]').count()
    for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('lang=>{setLanguage(lang);updateUI(true)}', lang)
        assert ('Gehaltsforderung' in call.inner_text()) == (lang == 'de'), lang
        assert call.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    automation = call.locator('[data-call=do-automation]')
    assert automation.evaluate('b=>!!buttonHelp(b)')
    automation.tap()
    assert page.locator('#win-market [data-action=autoBuy]').is_visible()
    assert js('[state.money,state.autoBuy,state.ambition]') == [cash, False, 'invention']

    # A little more cash must not turn a lesson on the free switch into a recommendation to hire.
    js('state.money+=9;updateUI(true)')
    page.locator('#win-market .title [data-action=close]').tap()
    assert 'Gehaltsforderung' in call.inner_text() and not call.locator('[data-call=do-manage]').count()
    automation.tap()
    page.locator('#win-market [data-action="delegate:buying"]').tap()
    assert page.locator('#win-management [data-action="officer:buying-2"]').is_visible()
    assert js('[state.money,state.autoBuy,state.ambition,!!executive(state,"buying")]') == [cash+9, False, 'invention', False]


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in (pw.chromium, pw.webkit, pw.firefox):
            if '--all' in sys.argv or engine.name == (sys.argv[1] if len(sys.argv)>1 and not sys.argv[1].startswith('--') else 'chromium'):
                check(engine)
