"""Visit companies, buy a controlling stake and return to the same map and land register."""
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import acknowledge_party, found_company


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


def check(browser, width, height):
    touch = width < 1000
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(12000)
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
            item.focus()
            page.keyboard.press('Enter')
        assert not errors, errors[:2]

    def click(command, host='region'):
        choose(f'#win-{host} [data-action="{command}"]')

    def check_languages(host):
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            js('code=>{languageChoice=code;updateLanguage();updateUI(true)}', code)
            content = page.locator(f'#win-{host} .content')
            assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (host, width, code)
            missing = content.locator('button').evaluate_all("bs=>bs.filter(b=>!buttonHelp(b)).map(b=>b.outerHTML)")
            assert not missing, missing[:2]
            if code != 'de':
                assert not any(word in content.inner_text() for word in ('Eigene Werke', 'Alle Bauplätze',
                    'Anteile kaufen', 'Führend', 'Höchstgebot', 'Werksleitung einsetzen'))

    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity)
        state.money=100000
        for(const id of [1,4,7]) tradeShares(state,plantAt(state,id),51)
        tradeShares(state,plantAt(state,5),50)
        updateUI(true)
    }""")
    before = js('state.money')
    acknowledge_party(page, touch=touch)
    choose('[data-tool=region]')
    check_languages('region')
    atlas = page.locator('#win-region')
    assert atlas.locator('.atlas-tabs button').count() == 4
    for tab, destination in [('town', 'mayor'), ('routes', 'rail'), ('land', 'district')]:
        click('atlasTab:' + tab)
        assert atlas.locator(f'[data-action="atlasTab:{tab}"]').get_attribute('aria-pressed') == 'true'
        assert atlas.locator(f'[data-action="panel:{destination}"]').is_visible()
        assert js('state.money') == before
        check_languages('region')
    click('atlasTab:works')
    page.screenshot(path=Path(gettempdir()) / f'factory-atlas-{width}.png')
    click('locate:5')
    view = js('cameraPosition()')
    click('stakeAt:5')
    assert not page.locator('#win-plant [data-action^="feedPlant:"]').count()
    assert js('state.money') == before and not js('canSeeWorks(state,plantAt(state,5))')
    click('returnAtlas', 'plant')
    assert js("toolView.chosen===5&&$('#win-region .chosen').dataset.map==='5'")
    assert view == js('cameraPosition()')

    # The last percentage point gives control. It does not silently hire a manager or send a truck.
    click('stakeAt:5')
    cost = js('stakeValue(plantAt(state,5),1)')
    click('shares:1', 'plant')
    assert abs(js('state.money') - (before-cost)) < .01
    assert js('plantAt(state,5).owned&&!plantAt(state,5).director&&!state.network.trips.length')
    sheet = page.locator('#win-plant .acquisition')
    assert sheet.locator('[data-action="manageSite:5"]').count() == 1
    assert sheet.locator('[data-action="supplyRoute:5"]').count() == 1
    check_languages('plant')
    click('supplyRoute:5', 'plant')
    assert js('fromSite===4&&toSite===5&&shippingMaterial===10')
    click('close', 'routeEdit')
    click('returnAtlas', 'plant')
    assert view == js('cameraPosition()')

    # The live auction has a separate shortcut. Its clock and highest bid survive inspection.
    before = js('state.money')
    click('atlasTab:land')
    click('lot:100')
    click('buyLot:100', 'land')
    check_languages('land')
    auction = js('state.network.auction')
    assert auction['id'] == 100 and not auction['leader'] and js('state.money') == before
    click('returnAtlas', 'land')
    assert atlas.locator('[data-action="atlasTab:land"]').get_attribute('aria-pressed') == 'true'
    assert view == js('cameraPosition()') and js('toolView.chosen===100')
    choose('#auctionShortcut')
    assert auction == js('state.network.auction') and js('selectedLot') == 100
    js('state.time+=4;advanceAuction(state);updateUI(true)')
    assert js('state.network.auction.leader>0')
    click('raiseLot:100', 'land')
    price = js('state.network.auction.price')
    assert js('state.money') == before
    js('state.time+=21;advanceAuction(state);updateUI(true)')
    assert js('state.network.land[100].owner===0&&!state.network.auction')
    assert js('state.money') == before - price

    # Return to the exact scroll position and zoom of the active lot list.
    click('lot:0', 'land')
    js("zoom(1.13);$('#win-land .content').scrollTop=45")
    click('lot:105', 'land')
    origin = js('toolView.lots')
    click('lot:0', 'land')
    assert js('cameraPosition()') == origin['position']
    assert js("$('#win-land .content').scrollTop") == origin['top']
    click('close', 'land')
    assert not errors, errors[:3]
    page.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        for dimensions in [(1366, 768), (390, 844), (844, 390)]:
            check(browser, *dimensions)
        print('Company atlas, takeover, auction and map return OK')
