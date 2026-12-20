"""Use the four live map views during a shift, diagnosis, draft, reload and tab handover."""
from pathlib import Path
import sys
from tempfile import gettempdir
from time import perf_counter

from playwright.sync_api import sync_playwright

from founding import found_workshop, select_language


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()
views = '#tools [data-tool=overlays]'
diagnosis = '#tools [data-tool=constraints]'


def capture(page, name):
    if '--capture' in sys.argv:
        page.screenshot(path=Path(gettempdir()) / f'factory-views-{name}.png')


def site(page):
    js = page.evaluate
    js("""()=>{
        setHints('off')
        panels.replaceChildren()
        for(let i=0;i<2000&&!state.cart.stopped;i++) tick(state,step/secondsPerDay)
        if(!state.cart.stopped) throw Error('Missing trolley jam')
        focusMap(130,110,1.08,false)
        render(state)
        updateUI(true)
    }""")
    original = js("[cameraPosition(),state.money,state.time,state.revision]")
    capture(page, 'normal')
    start = perf_counter()
    page.locator(views).click()
    page.locator('[data-layer=machines]').hover()
    page.wait_for_function("!sceneDirty && visibleLayer()==='Wartung'")
    assert js("overlay==='Keine' && JSON.parse(snapshot()).session.overlay==='Keine'")
    page.locator('[data-layer=machines]').click()
    page.wait_for_function("overlay==='Wartung' && !sceneDirty && shopMarkers.some(m=>m.kind==='station:press0')")

    # Maintenance adds the live status to the same gauge that is already visible in the ordinary view.
    assert js("""()=>{
        const marker=shopMarkers.find(m=>m.kind==='station:press0')
        const labels=[],text=ctx.fillText
        ctx.save()
        try {
            ctx.fillText=value=>labels.push(value)
            marker.paint()
        } finally {
            ctx.fillText=text
            ctx.restore()
        }
        return hits.some(h=>h.marker&&h.id==='press0') && labels.includes(tr(stationData(state,state.presses[0]).status))
    }""")
    print(f'Wear in two clicks, {perf_counter()-start:.2f} s including hover preview')
    assert js("!document.querySelector('header').inert && !toolView && !speed && !panels.childElementCount")
    capture(page, 'machines')
    page.locator('[data-layer=machines]').click()
    assert js("visibleLayer()==='Keine'")
    page.locator('[data-layer=traffic]').click()
    page.wait_for_function("shopMarkers.some(m=>m.kind==='passage')")
    assert js("[cameraPosition(),state.money,state.time,state.revision]") == original
    capture(page, 'traffic')

    # Keep an actual unsubmitted search in the same window and recover a manual camera position.
    js("openPanel('market','overview');updateUI(true)")
    search = page.locator('.market-tools input')
    search.fill('Blech')
    node = search.element_handle()
    page.locator(diagnosis).click()
    page.wait_for_function('flowFrame?.overview && !sceneDirty')
    assert js("!speed && layerMenu.hidden && JSON.parse(snapshot()).session.overlay==='Verkehr'")
    assert not search.is_visible()
    page.locator(diagnosis).click()
    page.wait_for_function("!flowFrame && !layerMenu.hidden")
    assert node.is_visible() and node.input_value() == 'Blech'
    assert js("[cameraPosition(),state.money,state.time,state.revision]") == original
    assert js("visibleLayer()==='Verkehr'")
    page.locator('#win-market [data-action=close]').click()

    # Toggle independent exposure channels without confusing the actual chimney run with the plume.
    page.locator('[data-layer=conditions]').press('Enter')
    assert js("airFilters.every(id=>layerEnabled(id))")
    page.locator('[data-filter=Hitze]').press('Space')
    assert js("!layerEnabled('Hitze') && layerEnabled('Abluft') && layerEnabled('Gefahren') && !speed")
    page.locator('[data-filter=Gefahren]').click()
    assert js("overlay==='Abluft'")
    page.locator('[data-filter=Hitze]').click()
    page.wait_for_function("shopMarkers.some(m=>m.kind==='heat') && !shopMarkers.some(m=>m.kind==='hazard')")
    page.keyboard.press('Escape')
    assert js("layerMenu.hidden && document.activeElement===toolButton('overlays') && !speed")
    page.keyboard.press('Enter')
    page.locator('[data-layer=conditions]').click()
    assert js("visibleLayer()==='Keine'")
    start = perf_counter()
    page.locator('[data-layer=utilities]').click()
    assert '60 / 100 kW' in page.locator('.layer-legend').inner_text()
    for mode in ('water', 'drain', 'exhaust'):
        page.locator(f'[data-filter={mode}]').click()
        assert js('mode=>visibleLayer()===mode', mode)
    print(f'All four utility networks in four clicks, {perf_counter()-start:.2f} s')
    page.locator('[data-layer-details]').click()
    assert page.locator('#win-overlays [data-action="inspection:trace"]').is_visible()
    page.locator('#win-overlays [data-action=close]').click()
    assert js("[cameraPosition(),state.money,state.time,state.revision]") == original

    # Pausing and resuming remains available without closing the chooser.
    page.locator(views).click()
    page.locator('[data-speed="1"]').click()
    page.wait_for_function('value=>state.time>value', arg=original[2])
    page.locator('[data-speed="0"]').click()
    assert js("!speed && !layerMenu.hidden && overlay==='exhaust'")
    page.locator('[data-layer-close]').click()

    # An unconfirmed door, its price and the planner pause survive a switch and an Escape.
    js("proposeWork({kind:'door',y:6},[5.5,6.5,.4]);window.currentQuote=floorPlan.result")
    page.locator(views).click()
    page.locator('[data-layer=traffic]').click()
    page.keyboard.press('Escape')
    assert js("""floorPlan.result===currentQuote && worksite().doors.has(6) && !state.doors.has(6) &&
        visibleLayer()==='Verkehr' && !floorPlan.confirmExit && JSON.parse(snapshot()).session.overlay==='exhaust'""")
    page.locator('[data-edit=discard]').click()
    assert js("!floorPlan && visibleLayer()==='exhaust' && !speed")
    assert js("state.money") == original[1]


def phone(page):
    js = page.evaluate
    page.set_viewport_size(dict(width=360, height=740))
    for language in ('en', 'fr', 'es', 'it', 'ja', 'zh', 'de'):
        select_language(page, language)
        page.locator(views).tap()
        assert js("""[...layerMenu.querySelectorAll('button')].every(b=>buttonHelp(b)) &&
            layerMenu.scrollWidth<=layerMenu.clientWidth && layerMenu.querySelectorAll('[data-layer]').length===4"""), language
        page.locator('[data-layer=conditions]').tap()
        page.wait_for_function("airFilters.every(key=>layerEnabled(key))")
        assert js("!speed")
        page.locator('[data-filter=Abluft]').tap()
        assert js("overlay==='Hitze+Gefahren'")
        if language == 'de':
            capture(page, 'phone')
        page.locator('[data-layer=utilities]').tap()
        assert js("layerMenu.scrollWidth<=layerMenu.clientWidth")
        page.locator('[data-filter=exhaust]').tap()
        page.locator('[data-layer-close]').tap()
        assert js("layerMenu.hidden && overlay==='exhaust'")
    page.set_viewport_size(dict(width=740, height=360))
    page.locator(views).tap()
    page.locator('[data-layer=traffic]').tap()
    page.locator('[data-filter=Keine]').tap()
    assert js("overlay==='Keine'")
    page.locator('[data-layer=conditions]').tap()
    page.locator('[data-filter=Hitze]').tap()
    page.locator('[data-layer-close]').tap()
    assert js("overlay==='Abluft+Gefahren' && !speed && saveLocal('resume')")


def handover(page):
    slot = page.evaluate('gameId')
    page.reload()
    page.wait_for_function('hasControl')
    assert page.evaluate("overlay==='Abluft+Gefahren' && !speed")
    other = page.context.new_page()
    other.goto(game)

    # In headless WebKit both pages report focus, even when the player switches tabs.
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    other.evaluate("window.dispatchEvent(new Event('focus'))")
    other.locator(f'#gameList [data-game="{slot}"]').click()
    other.wait_for_function('hasControl && !games.open')
    page.wait_for_function('!hasControl')
    assert other.evaluate("overlay==='Abluft+Gefahren' && !speed")

    # The saved filter remains visible after a tab handover. Reset it without closing another window.
    marker = other.locator('#clearLayer')

    # WebKit can grant the lock before the first frame restores the filter controls.
    marker.wait_for(state='visible', timeout=4000)
    assert other.evaluate("!!buttonHelp(clearLayer)")
    assert other.evaluate("clearLayer.getBoundingClientRect().left > $('#tools').getBoundingClientRect().right")
    other.evaluate("panels.replaceChildren();openPanel('lab');updateUI(true)")
    assert other.evaluate("!flowFrame && visibleLayer()==='Abluft+Gefahren'")
    other.locator('#win-lab [data-action=close]').tap()
    marker.tap()
    marker.wait_for(state='hidden', timeout=4000)
    assert other.evaluate("visibleLayer()==='Keine' && !speed")


def check(engine):
    with engine.launch() as browser:
        context = browser.new_context(viewport=dict(width=1366, height=850), has_touch=True, locale='de-DE')
        errors = []
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        context.set_default_timeout(45000)
        page = context.new_page()
        page.goto(game, timeout=30000)
        found_workshop(page)
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        site(page)
        phone(page)
        handover(page)
        assert not errors, errors[:2]
        print(engine.name, 'live map views, seven languages and handover OK')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        check(playwright.chromium)
        if '--all' in sys.argv:
            check(playwright.firefox)
            check(playwright.webkit)
