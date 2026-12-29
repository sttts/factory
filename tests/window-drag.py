"""Move map tools, construction and reports by their titles in the packed game."""
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import acknowledge_party, found_workshop


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(browser, touch):
    page = browser.new_page(viewport={'width': 390, 'height': 844} if touch else {'width': 1366, 'height': 820},
                            locale='de-DE', has_touch=touch, is_mobile=touch)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(game.as_uri(), timeout=30000)
    found_workshop(page)
    js = page.evaluate
    js("setHints('off');updateUI(true);render(state)")
    if touch:
        cdp = page.context.new_cdp_session(page)

    def click(selector):
        item = page.locator(selector).first
        (item.tap if touch else item.click)()

    def move(selector, dx, dy, handle='.title'):
        # A quiet map can still precede the tap's click. Wait for the handle, then for the camera.
        win = page.locator(selector)
        title = win.locator(handle).first
        title.wait_for(state='visible')
        page.wait_for_function('!sceneDirty')
        box, head = win.bounding_box(), title.bounding_box()
        assert box and head, (selector, box, head, errors)
        x, y = head['x'] + 50, head['y'] + head['height'] / 2
        camera = js('cameraPosition()')
        assert title.evaluate('(el,p)=>el.contains(document.elementFromPoint(...p))', [x, y]), selector
        if touch:
            for event, fraction in [('touchStart', 0), ('touchMove', .5), ('touchMove', 1), ('touchEnd', None)]:
                points = [] if fraction is None else [{'x': x + fraction * dx, 'y': y + fraction * dy}]
                cdp.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': points})
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x + dx, y + dy, steps=3)
            page.mouse.up()

        # Let both the live update and the resize observer run before checking the final location.
        js('updateUI(true);new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
        after = win.bounding_box()
        assert after and abs(after['x'] - box['x'] - dx) <= 1, (selector, box, after)
        assert abs(after['y'] - box['y'] - dy) <= 1 and after['width'] == box['width'], (selector, box, after)
        assert camera == js('cameraPosition()'), (selector, camera, js('cameraPosition()'))
        assert js('!drag && !pinch && !fingers.size'), selector
        assert title.evaluate('(el,p)=>el.contains(document.elementFromPoint(...p))', [x + dx, y + dy]), selector

    # A title drag must never collapse the catalogue, choose a tile or confirm a purchase.
    cash = js('state.money')
    click('#planToggle')
    move('#catalogue', -25, 30, '[data-edit=palette]')
    assert js('floorPlan.catalogue && !building')
    click('[data-edit=palette]')
    assert js('!floorPlan.catalogue')
    move('#planner', -25, -75 if touch else 65, '.plan-head')
    click('#planner [data-edit=fold]')
    assert js('floorPlan.folded') != touch
    click('[data-edit=palette]')
    click('[data-category=utilities]')
    assert js("$('#catalogue').classList.contains('raised') && !$('#planner').classList.contains('raised')")
    click('[data-plan=fan]')
    move('#project', -24, -45, 'b')
    assert js('!project.positions.length && !state.remodel && floorPlan.result.empty && state.money') == cash
    page.keyboard.press('Escape')
    page.keyboard.press('Escape')
    assert js('!floorPlan')

    # Even on the shortest landscape phone the title must stay below the toolbar.
    for width, height in ([(667, 375), (568, 320)] if touch else [(1366, 820)]):
        page.set_viewport_size({'width': width, 'height': height})
        page.wait_for_function('w=>camera.width===w', arg=width)
        for tool in ['region', 'fleet', 'constraints']:
            if tool == 'fleet':
                click('#desk-production')
                click('[data-destination=fleet]')
            else:
                click(f'[data-tool={tool}]')
            win = '#win-' + tool
            box = page.locator(win).bounding_box()
            assert box['y'] >= page.locator('main').bounding_box()['y'], (width, tool)

            # A wide analysis can start less than 90 px from the left edge.
            if box['x'] < 90:
                move(win, 90 - box['x'], 0)
            move(win, -90, 0)
            click(win + ' .title [data-action=close]')
            assert js('!toolView')
    if touch:
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_function('camera.width===390')
    click('[data-tool=region]')
    move('#win-region', -20, -90 if touch else 40)
    atlas = page.locator('#win-region .title').bounding_box()
    click('[data-action="atlasTab:land"]')
    click('[data-action="panel:district"]')
    if touch:
        # Chromium can target Back even though the finger lands just beyond its right edge.
        js("window.addEventListener('touchstart',e=>window.titleDrag=e.defaultPrevented,{once:true})")
    move('#win-district', -20, -90 if touch else 40)
    if touch:
        assert js('window.titleDrag'), 'A native fling can swallow the following Back tap'
    click('#win-district .return-atlas')
    assert page.locator('#win-region .title').bounding_box() == atlas
    click('#win-region .title [data-action=close]')
    click('[data-tool=overlays]')
    move('#layerMenu', -24, 54)
    click('[data-layer-close]')
    click('[data-deal=purchase]')
    move('#supplierMenu', 0, -72)
    if touch:
        page.set_viewport_size({'width': 667, 'height': 375})
        page.wait_for_function('camera.width===667 && supplierMenu.offsetTop+supplierMenu.offsetHeight<=innerHeight')
        click('#supplierMenu [data-action=readingSize]')
        click('#supplierMenu [data-action=readingSize]')
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_function('camera.width===390')
    click('#supplierMenu [data-queue=close]')

    # Tall reports can slide down to uncover the map and return without losing the reading position.
    js("openPanel('bank');updateUI(true)")
    body = page.locator('#win-bank .content')
    scroll = body.evaluate('el=>{el.scrollTop=20;return el.scrollTop}')
    assert scroll > 0
    move('#win-bank', 0, 98 if touch else 40)
    move('#win-bank', 0, -98 if touch else -40)
    assert body.evaluate('el=>el.scrollTop') == scroll
    click('#win-bank .title [data-action=close]')
    assert js('!panels.childElementCount && !activeMenu && layerMenu.hidden')

    # Moving the works list detaches it. A later Home tap raises it without moving it.
    assert js("""()=>{
        // The founding district randomises the business and the price of this majority.
        const plant=plantAt(state,4)
        state.money=bankAmount(state.money+stakeValue(plant,51))
        const bought=tradeShares(state,plant,51)
        updateUI(true)
        return bought
    }""")
    acknowledge_party(page, touch=touch)
    assert js("plantAt(state,4).owned && worksHome.hasAttribute('aria-haspopup')")
    click('#center')
    move('#worksMenu', 0 if touch else 245, -115)
    assert js("worksMenu.classList.contains('floating') && getComputedStyle(worksMenu,'::after').content==='none'")
    monitor = page.locator('#worksMenu').bounding_box()
    click('[data-works="4"]')
    page.wait_for_function('!worksPan')
    assert js('worksId===4 && !worksMenu.hidden')
    click('#plus')
    assert js("!worksMenu.hidden && worksMenu.classList.contains('idle')")
    click('#center')
    assert js("!worksMenu.hidden && !worksMenu.classList.contains('idle')")
    assert page.locator('#worksMenu').bounding_box() == monitor
    click('#worksMenu .title button')
    click('#center')
    assert js("!worksMenu.classList.contains('floating')")
    click('#minus')
    assert js('worksMenu.hidden')
    assert not errors, errors[:2]
    page.close()
    print('Window dragging and subsequent actions OK', 'touch' if touch else 'mouse')


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, True)
    check(browser, False)
