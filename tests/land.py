"""Bid against neighbours, found a new plant and reach its loading dock after a reload."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def check_tools(page):
    js = page.evaluate
    view = '[camera.u,camera.v,camera.zoom,overlay]'
    js("Object.assign(camera,{u:130,v:110,zoom:1.28});overlay='Abluft';openPanel('bank');render(state)")
    saved = '() => {const {u,v,zoom,overlay}=JSON.parse(snapshot()).session;return [u,v,zoom,overlay]}'
    original = js(view)

    # Each temporary view returns the camera, zoom, selected layer and the same bank window.
    blue = None
    tools = ['plan', 'constraints', 'overlays', 'region']
    assert js('toolList.map(t=>t[0])') == tools
    for i, key in enumerate(tools):
        page.locator(f'[data-tool="{key}"]').click()
        page.wait_for_function('!sceneDirty')
        active = page.locator('#tools [data-tool].active')
        assert active.count() == 1 and active.get_attribute('data-tool') == key
        paint = active.evaluate('b=>getComputedStyle(b).backgroundImage')
        blue = blue or paint
        assert paint == blue
        inactive = page.locator('#tools [data-tool]:not(.active)').evaluate_all('buttons=>buttons.map(b=>getComputedStyle(b).backgroundImage)')
        assert len(set(inactive)) == 1 and blue not in inactive

        # A specialist layer lives on the ordinary interactive factory, even with other windows open.
        if key == 'overlays':
            assert js(view) == original and page.locator('#win-bank').is_visible()
            assert js("!document.querySelector('header').inert")
            page.locator('#layerMenu [data-layer=machines]').hover()
            page.wait_for_function("!sceneDirty && visibleLayer()==='Wartung'")
            assert js("overlay==='Abluft'")
            page.mouse.move(5, 5)
            page.wait_for_function("!sceneDirty && visibleLayer()==='Abluft'")
            page.locator('[data-layer=machines]').click()
            assert js("overlay==='Wartung'")
            page.locator('[data-layer=conditions]').click()
            assert js("layerEnabled('Hitze')")
            page.locator('[data-filter=Hitze]').click()
            assert js("!layerEnabled('Hitze') && layerEnabled('Abluft')")
            page.locator('[data-filter=Gefahren]').click()
            page.keyboard.press('Escape')
            assert page.locator('#layerMenu').is_hidden() and js(view) == original
            continue

        # Bottleneck analysis is a regular window. Menus and playback remain available.
        live = key == 'constraints'
        assert js("document.querySelector('header').inert") == (not live)
        assert js("document.querySelector('main').getAttribute('aria-modal')") == (None if live else 'true')
        assert js("!!$('#desk-crew').closest('[inert]')") == (not live)
        assert js("$('footer').inert") == (not live)
        assert js("!!$('.speeds').closest('[inert]')") == (not live)
        assert not page.locator('#win-bank').is_visible()
        assert js(view) != original
        if key == 'plan':
            assert js("floorPlan && document.querySelector('#tools #planToggle.active svg')!==null")
            assert page.locator('#planner').is_visible()

            # Hover must link existing objects and valid sites in both directions without ordering.
            previews = dict(hall='door', machines='press', ways='path', cargo='buffer', safe='fence',
                            utilities='fan', yard='tree')
            for category, part in previews.items():
                before = js('[state.money,state.revision,state.objects.length]')
                page.locator(f'#catalogue [data-category="{category}"]').click()
                page.locator(f'#catalogue [data-plan="{part}"]').hover()
                if category in ['hall', 'machines']:
                    page.wait_for_function('!sceneDirty && toolView.marks?.length>0')
                assert js('toolView.hover') == part
                if category == 'machines':
                    assert js('toolView.marks.length===2')
                    point = js("""() => {
                        const [u,v]=iso(8,5.5),b=world.getBoundingClientRect()
                        return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
                    }""")
                    page.mouse.move(*point)
                    page.wait_for_function("!sceneDirty && toolView.item===worksite().fittings[1]")
                    assert page.locator('#catalogue .lit').get_attribute('data-plan') == 'bench'
                    assert js('toolView.marks.length===1')
                if category == 'cargo':
                    page.locator('#catalogue [data-plan=dock]').hover()
                    page.wait_for_function('!sceneDirty && toolView.sites?.length>0')
                    assert js("toolView.sites.every(([x,y])=>!buildingIssue(worksite(),footprint('dock',x,y,state.rot)))")
                assert not js('building')
                assert js('[state.money,state.revision,state.objects.length]') == before

        # A temporary atlas must frame its own map and keep the original camera in saves.
        if live:
            js('zoom(1.2,410,220)')
            page.locator('[data-tool=region]').click()
            page.wait_for_function('!sceneDirty')
            assert js('cameraPosition()') == js('toolView.framed')
            assert js(saved) == original
            page.locator('#win-region .title [data-action=close]').click()
            page.wait_for_function("!sceneDirty && flowFrame?.analysis")
            assert page.locator('#win-constraints').is_visible()

        js('zoom(1.2,410,220)')
        assert js(saved) == original
        if i % 2:
            page.locator('#windows [data-action=close]:visible').first.click()
        else:
            page.keyboard.press('Escape')
        page.wait_for_function('!sceneDirty')
        assert js(view) == original, key
        assert js("!toolView && !floorPlan && layerMenu.hidden")
        assert page.locator('#tools button.active').evaluate_all('bb=>bb.map(b=>b.dataset.tool)') == ['overlays']
        assert page.locator('#win-bank').is_visible()
        assert js("!document.querySelector('header').inert && !document.querySelector('main').hasAttribute('aria-modal')")

    # The transport map is reached through the plant routes window.
    page.locator('#desk-production').click()
    page.locator('[data-destination=fleet]').click()
    page.locator('[data-action=freightMap]').click()
    page.locator('#win-fleet [data-action="visit:1"]').hover()
    page.wait_for_function('!sceneDirty && toolView.hover===1')
    assert js('state.network.trips.length===0')
    page.keyboard.press('Escape')
    page.locator('#win-fleet [data-action=close]').click()
    assert js(view) == original and page.locator('#win-bank').is_visible()

    # The catalogue is a separate window. Closing returns to the same draft, then the original bank.
    bank = page.locator('#win-bank').element_handle()
    page.locator('#planToggle').click()
    page.locator('[data-category=machines]').click()
    page.locator('[data-prerequisite=catalog]').click()
    page.locator('#win-catalog [data-action=close]').click()
    assert js("floorPlan.category==='machines'")
    page.keyboard.press('Escape')
    assert bank.is_visible() and js('!toolView')

    # The grass is inert until the player explicitly opens the plot register.
    page.locator('#win-bank [data-action=close]').click()
    js("overlay='Keine';focusMap(0,0,1,false);render(state)")
    original = js(view)
    plot_point = """i => {
        const [u,v]=iso(...plotCenter(i)),b=world.getBoundingClientRect()
        return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
    }"""
    page.mouse.click(*js(plot_point, 2))
    assert js("!toolView && !building && !document.querySelector('#win-district')")
    assert js(view) == original

    # In the land view a click selects a parcel and keeps its label tied to the register.
    page.locator('[data-tool=region]').click()
    page.locator('#win-region [data-action="atlasTab:land"]').click()
    page.locator('#win-region [data-action="panel:district"]').click()
    page.wait_for_function("!sceneDirty && toolView?.key==='district'")
    page.mouse.click(*js(plot_point, 2))
    page.locator('#win-district .lot.chosen').wait_for()
    assert page.locator('.lot.chosen b').inner_text() == 'B 3'
    page.wait_for_function('!sceneDirty')
    assert js("""() => {
        const [u,v]=iso(...plotCenter(2))
        const x=(camera.x+u*camera.scale)*flowShade.width/camera.width
        const y=(camera.y+v*camera.scale)*flowShade.height/camera.height
        const alpha=(a,b)=>flowShade.getContext('2d').getImageData(a,b,1,1).data[3]
        return alpha(x,y)===0 && alpha(0,0)>100
    }""")

    # While paused, hover works both ways without selecting or buying a different parcel.
    glow = """i => {
        const [x,y,w]=plots[i],[u,v]=iso(x+w/2,y),r=world.width/camera.width
        const a=(camera.x+u*camera.scale)*r,b=(camera.y+v*camera.scale)*r
        const data=world.getContext('2d').getImageData(a-7,b-7,15,15).data
        let cyan=0
        for(let k=0;k<data.length;k+=4) if(data[k]<110&&data[k+1]>195&&data[k+2]>170) cyan++
        return cyan>8
    }"""
    page.locator('#win-district .lot').nth(6).hover()
    page.wait_for_function('!sceneDirty && toolView.hover===6')
    assert js(glow, 6)
    page.mouse.move(*js(plot_point, 0))
    page.wait_for_function('!sceneDirty && toolView.hover===0')
    assert page.locator('.lot.lit b').inner_text() == 'B 1'
    assert js(glow, 0) and not js(glow, 6)
    page.mouse.move(5, 5)
    page.wait_for_function('!sceneDirty && toolView.hover===null')
    assert not page.locator('.lot.lit').count() and not js(glow, 0)
    assert page.locator('.lot.chosen b').inner_text() == 'B 3'
    js('zoom(1.8);render(state)')
    assert js("hits.filter(h=>h.id.startsWith('parcel:')).length===plots.length")
    page.keyboard.press('Escape')
    page.wait_for_function('!sceneDirty')
    assert js(view) == original
    assert js("!hits.some(h=>h.id.startsWith('parcel:')) && !state.parcels.length")


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1500, 'height': 914}, locale='de-DE')
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        found_company(page)
        ready = 'typeof speed !== "undefined" && hasControl && Object.values(assets).every(a=>a.naturalWidth)'
        page.wait_for_function(ready, timeout=30000)
        js = page.evaluate

        def advance(seconds):
            js('n=>{for(let i=0;i<60*n;i++) tick(state);render(state);updateUI(true)}', seconds)

        def click(action):
            page.locator(f'[data-action="{action}"]:visible').first.click()

        def sign_point(lot):
            return js("""id=>{
                showSite(id)
                render(state)
                const [x,y]=worksOrigin(id),[u,v]=iso(x+5,y+5.9,1.5)
                const b=world.getBoundingClientRect()
                return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
            }""", lot)

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(900, 85)
                page.screenshot(path=root / f'art/03-spiel/{name}.png')

        def reload():
            assert js('saveLocal("resume")!==false')
            page.reload(timeout=30000)
            page.wait_for_function(ready, timeout=30000)
            js('panels.replaceChildren();setSpeed(0);render(state);updateUI(true)')

        # Dismiss the introductory tour before testing the sidebar across reloads.
        js("setHints('off');setSpeed(0);state=startShift(state.identity);state.money=3000;updateUI(true)")
        check_tools(page)
        page.locator('[data-tool=region]').click()
        click('atlasTab:land')
        click('panel:land')
        assert page.locator('#win-land').inner_text().count('Direktkauf') == 2
        page.locator('[data-action="lot:103"]').hover()
        page.wait_for_function('!sceneDirty && toolView.hover===103')
        click('lot:100')
        click('buyLot:100')
        advance(4)
        assert js('state.network.auction.leader===2')
        capture('bieterrennen')
        reload()
        page.locator('#auctionShortcut').click()
        assert js("selectedLot===100 && toolView.key==='land'")
        click('passLot')
        assert js('state.network.land[100].owner>0 && !state.network.auction')
        assert not page.locator('[data-action^="buildBranch"]').count()

        # A fixed-price meadow is selectable in the industrial register only.
        click('lot:0')
        click('lot:105')
        page.wait_for_function("!sceneDirty && hits.some(h=>h.id==='lot:105')")
        click('close')
        point = sign_point(105)
        assert js("!hits.some(h=>h.id==='lot:105')")
        page.mouse.click(*point)
        assert js("!toolView && !document.querySelector('#win-land')")

        # Auction signs still provide direct access from the ordinary map.
        page.locator('[data-tool=region]').click()
        click('atlasTab:land')
        click('panel:land')
        click('lot:103')
        origin = js('toolView.before')
        click('close')
        assert js('cameraPosition()') == origin
        point = sign_point(103)
        assert js("hits.some(h=>h.id==='lot:103')")
        page.mouse.click(*point)
        click('buyLot:103')
        advance(4)

        # Closing and reopening a live auction must still lead to this exact bid.
        click('close')
        page.wait_for_function("!sceneDirty && hits.some(h=>h.id==='lot:103')")
        page.mouse.click(*point)
        assert js("selectedLot===103 && state.network.auction.id===103")
        click('raiseLot:100')
        advance(21)
        assert js('state.network.land[103].owner===0')
        lot = page.locator('[data-deal="lot:103"]')
        assert lot.get_attribute('data-tone') == 'ready'
        page.locator('#win-land [data-action=close]').click()
        lot.click()
        assert js("selectedLot===103 && !state.network.land[103].showResult")
        click('buildBranch:0')
        advance(12)
        reload()
        assert js('state.network.land[103].plan.product===0')
        assert lot.get_attribute('data-tone') == 'passive' and lot.get_attribute('data-point') is not None
        assert lot.evaluate("b=>b.deal.filling && b.deal.duration>b.deal.left && b.deal.left>0")
        advance(80)
        assert js('plantAt(state,103).sold>0')
        branch = page.locator('[data-deal="plant:103"]')
        assert not lot.count() and branch.get_attribute('data-tone') == 'ready'
        branch.click()
        assert js('siteIndex===103 && !plantAt(state,103).handover')
        page.locator('#win-plant [data-action=close]').click()
        page.locator('[data-tool=region]').click()
        click('visit:103')
        js('render(state)')
        assert 'Blechdosen' in page.locator('#win-plant').inner_text()
        capture('zweigwerk')
        click('feedPlant:0')
        assert js('toSite===103 && fromSite===0')
        page.locator('#win-routeEdit [data-action=close]').click()
        assert page.locator('#win-plant').is_visible()

        # Use the compact layout to compare products and start a different second branch.
        page.set_viewport_size({'width': 390, 'height': 844})
        js('state.skills.push(9);updateUI(true)')
        page.locator('[data-tool=region]').click()
        click('atlasTab:land')
        click('panel:land')
        click('lot:105')
        click('buyLot:105')
        click('lotProduct:9')
        click('buildBranch:9')
        assert js('state.network.land[105].plan.product===9 && !state.network.auction')
        advance(64)
        page.locator('#win-land [data-action=close]').click()
        assert page.locator('#win-plant').is_visible()
        page.locator('#desk-production').click()
        page.locator('[data-destination=fleet]').click()
        click('freightMap')
        click('newRoute')
        click('routeField:from')
        click('from:105')
        assert js('shippingMaterial===10 && freeStock(state,105,10)>0')
        route = js('[fromSite,toSite,state.money,state.network.trips.length]')
        click('routeField:to')
        page.locator('[data-action="to:105"]').hover()
        page.wait_for_function('!sceneDirty && toolView.hover===105')
        assert js('[fromSite,toSite,state.money,state.network.trips.length]') == route
        click('routeField:interval')
        click('interval:0')
        click('drive')
        assert js('state.network.trips[0].from===105 && state.network.trips[0].material===10')
        assert not errors, errors[:2]
        print(engine.name, 'land OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
