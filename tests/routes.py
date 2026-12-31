"""Exercise dispatch, market and bottleneck links and a real second-tab handover."""
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import acknowledge_party, found_company


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()
locales = ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de')


def check(browser, width, height):
    touch = width < 1000
    context = browser.new_context(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(game, timeout=30000)
    found_company(page)
    js = page.evaluate

    def choose(selector):
        item = page.locator(selector).last
        if touch:
            item.tap()
        else:
            item.click()
        assert not errors, errors[:2]

    def click(command, host='fleet'):
        choose(f'#win-{host} [data-action="{command}"]')

    def routes():
        return sorted(page.locator('[data-deal^="trip:"]').evaluate_all('cards=>cards.map(b=>b.dataset.deal)'))

    def check_languages(host):
        for code in locales:
            js('code=>{languageChoice=code;updateLanguage();updateUI(true)}', code)
            content = page.locator(f'#win-{host} .content')
            assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (host, width, code)
            missing = content.locator('button').evaluate_all("bs=>bs.filter(b=>!buttonHelp(b)).map(b=>b.outerHTML)")
            assert not missing, missing[:2]
            if code != 'de':
                assert not any(word in content.inner_text() for word in ('Fahrplan', 'Ladegrenze', 'Liefermöglichkeiten',
                    'Anschluss verpasst', 'Werk nicht erreichbar', 'Automatische Wahl', 'Lieferlücke', 'Bauplätze'))

    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity)
        state.money=100000
        for(const id of [1,4,5,7]) tradeShares(state,plantAt(state,id),51)
        plantAt(state,4).finished=16
        updateUI(true)
    }""")
    before = js('state.money')
    acknowledge_party(page, touch=touch)
    choose('[data-deal=purchase]')
    choose('#inbound summary')
    assert 'Meyer & Söhne' in page.locator('#inbound details[open]').inner_text()
    assert 'Lieferschein' in page.locator('#inbound details[open]').inner_text()
    assert page.locator('#supplierMenu').is_visible() and not page.locator('#win-fleet').count()
    choose('#supplierMenu [data-supply=fleet]')
    assert js("$('#win-fleet .picked').dataset.shipment==='purchase'")
    click('cargoSpot:purchase')
    assert js("$('#win-fleet .picked').textContent.includes('Meyer & Söhne')")
    click('close')

    # Click through an actual supply diagnosis and keep its place when viewing a shipment.
    js("state.presses.forEach(p=>p.state='Material fehlt');updateUI(true)")
    choose('[data-tool=constraints]')
    choose('#win-constraints [data-action="floorPeriod:live"]')
    choose('#win-constraints [data-action="meterPick:cause"]')
    choose('#win-constraints .meter-remedy > summary')
    click('supplyTrip:0', 'constraints')
    assert js("$('#win-fleet .picked').dataset.shipment==='purchase'")
    click('close')
    assert js("problemSelection(state)==='stock:0'")
    click('close','constraints')

    # A proposal only fills the form. The price and settings have to agree with the first real load.
    choose('#desk-production')
    choose('[data-destination=fleet]')
    def check_title():
        assert page.locator('#win-fleet .title > span').evaluate("""s=>{
            const range=document.createRange()
            range.selectNodeContents(s)
            return range.getClientRects().length===1
        }""")

    check_title()
    click('supplyRoute:4')
    check_title()
    assert js('fromSite===4&&toSite===5&&shippingMaterial===10&&vehicleIndex===1')
    assert js("$('#win-routeEdit').schedule.auto && $('#win-routeEdit').schedule.interval===1")
    click('close','routeEdit')
    click('supplyRoute:4')
    assert js("$('#win-routeEdit .content').scrollTop===0")
    edit = lambda command: click(command, 'routeEdit')
    edit('routeField:interval')
    edit('interval:2')
    choose('#win-routeEdit [data-fold=service] summary')
    edit('keepStock:12')
    edit('loadLimit:6')
    edit('freightPriority:1')

    # A separate inspection must preserve the open route editor and the source on the desk.
    view = js("cameraPosition()")
    draft = js("$('#win-routeEdit').schedule")
    scroll = js("$('#win-routeEdit .content').scrollTop")
    js("openPanel('rail')")
    click('railFocus', 'rail')
    assert view != js("cameraPosition()")
    page.wait_for_function("""()=>{
        const [u,v]=iso(2,railY,1),box=world.getBoundingClientRect()
        return document.elementFromPoint(box.x+camera.x+u*camera.scale,box.y+camera.y+v*camera.scale)===world
    }""")
    choose('#win-rail .title [data-action="close"]')
    assert js("!$('#win-rail') && panels.lastElementChild===$('#win-routeEdit')")
    assert js("$('#win-routeEdit').schedule") == draft
    assert js("fromSite===4&&toSite===5&&shippingMaterial===10")
    assert js("$('#win-routeEdit [data-fold=service]').open")
    assert js("$('#win-routeEdit .content').scrollTop") == scroll
    check_languages('routeEdit')
    assert js('state.money') == before and not js('state.network.trips.length')
    edit('shuttle')
    assert js('state.money') == before - 1
    assert js("""()=>{
        const {trips:[t],routes:[r]}=state.network
        return t.type===0&&t.qty===4&&r.auto&&r.priority&&r.next===2&&r.limit===6&&r.reserve===12
    }""")
    check_languages('fleet')
    click('editRoute:4-5')
    edit('routeField:interval')
    edit('interval:3')
    edit('saveRoute')
    assert js('state.network.routes[0].next===3 && state.network.trips.length===1 && plantAt(state,4).finished===12')
    page.screenshot(path=Path(gettempdir()) / f'factory-transport-{width}.png')
    click('close')

    # Each works lists only its own trips. Both views have multiple loads to choose from.
    js("""()=>{
        tradeVehicle(state,fleetOffer(state,0,0,0).token)
        if(!dispatchTrip(state,1,0,0,1)||!dispatchTrip(state,4,0,10,0,2)) throw Error('Missing comparison trip')
        updateUI(true)
    }""")
    assert routes() == ['trip:1:0', 'trip:4:0']
    choose('#center')
    choose('[data-works="4"]')
    page.wait_for_function('worksId===4&&!worksPan')
    assert routes() == ['trip:4:0', 'trip:4:5']
    choose('[data-deal="trip:4:5"]')
    assert js("fromSite===4&&toSite===5&&$('#win-fleet .picked').dataset.shipment==='4-5'")
    click('track:4-5')
    assert js("following===state.network.trips[0]&&$('#win-fleet')")
    click('track:4-5')
    click('close')

    # Handover in flight must not reload the same boards or charge a second fare.
    assert js("saveLocal('resume')")
    ledger = js('[state.money,state.network.trips.length,plantAt(state,4).finished]')
    second = page.context.new_page()
    second.goto(page.url, timeout=30000)
    if second.locator('#games[open]').is_visible():
        second.locator('[data-game="'+js('gameId')+'"]').click()
    second.wait_for_function('hasControl')
    page.wait_for_function('!hasControl')
    assert second.evaluate('[state.money,state.network.trips.length,plantAt(state,4).finished]') == ledger
    second.evaluate("""()=>{
        for(let i=0;i<200;i++) advanceRoads(state,1/60)
        saveLocal('resume')
    }""")
    js("window.dispatchEvent(new Event('focus'))")
    page.wait_for_function('hasControl')
    second.close()
    assert js('[state.money,state.network.trips.length,plantAt(state,4).finished]') == ledger
    assert js('state.network.routes[0].interval===3&&state.network.routes[0].next===3')
    assert not errors, errors[:3]
    context.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        for dimensions in [(1366, 768), (390, 844), (320, 820), (844, 390)]:
            check(browser, *dimensions)
        print('Dispatch rules, shipment links and paid loads across tabs OK')
