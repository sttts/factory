"""Reach the five illustrated destinations and all seven groups in the packed game."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_workshop, select_language


root = Path(__file__).resolve().parents[1]
tools = ['plan', 'constraints', 'overlays', 'fleet', 'region']
groups = ['machines', 'cargo', 'hall', 'ways', 'safe', 'utilities', 'yard']
sizes = [(1366, 820), (834, 1024), (390, 844), (844, 390), (568, 320)]


def verify(browser):
    page = browser.new_page(viewport={'width': 1366, 'height': 820}, locale='de-DE', has_touch=True)
    page.set_default_timeout(9000)
    errors = []
    page.on('pageerror', lambda e: errors.append(e.stack))
    page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
    found_workshop(page)
    js = page.evaluate
    js("setHints('off');updateUI(true)")
    titles = page.locator('#tools [data-tool]')
    assert titles.evaluate_all("bb=>bb.map(b=>b.dataset.tool)") == tools
    assert titles.all_text_contents() == ['Bauen', 'Engpässe', 'Ansichten', 'Transport', 'Umgebung']

    def capture(name):
        if '--capture' in sys.argv:
            page.screenshot(path=Path(gettempdir()) / f'factory-bar-{name}.png')

    def visible_controls():
        return page.locator('#tools button:visible').evaluate_all("""buttons => buttons.map(b=>{
            const {left,top,width,height}=b.getBoundingClientRect()
            const hit=document.elementFromPoint(left+width/2,top+height/2)
            return b.contains(hit) && width>=38 && height>=38 && b.querySelector('svg') &&
                !!b.getAttribute('aria-label') && !!buttonHelp(b) && b.scrollWidth<=b.clientWidth+1
        })""")

    # Test the original founding hall. Cropping a small synthetic shop can conceal overlaps.
    for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
        select_language(page, lang)
        for width, height in sizes:
            page.set_viewport_size(dict(width=width, height=height))
            page.wait_for_function('!sceneDirty')
            seen = visible_controls()
            assert seen == [True]*5, (lang, width, seen)
            if lang == 'de' and width in [568, 1366]:
                capture(f'{width}-idle')
        page.locator('#planToggle').tap()
        categories = page.locator('#catalogue [data-category]')
        assert categories.evaluate_all('bb=>bb.map(b=>b.dataset.category)') == groups
        assert categories.evaluate_all("""bb=>bb.every(b=>b.getAttribute('aria-label')&&buttonHelp(b)&&
            b.querySelector('svg')&&b.getBoundingClientRect().height>=36)"""), lang
        page.locator('#planToggle').tap()
        assert js("!floorPlan && !speed")
        assert not errors, errors[:2]

    # A wider system fallback must still leave all five labels readable without side scrolling.
    page.set_viewport_size(dict(width=1366, height=820))
    wide = page.add_style_tag(content='#tools button { font-family: Verdana, "DejaVu Sans", sans-serif !important }')
    for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
        select_language(page, lang)
        assert visible_controls() == [True]*5, lang
    wide.evaluate("el=>el.remove()")

    select_language(page, 'de')
    for width, height in sizes:
        page.set_viewport_size(dict(width=width, height=height))
        touch = width != 1366

        def activate(selector):
            button = page.locator(selector).first
            if touch:
                button.tap()
            else:
                button.focus()
                page.keyboard.press('Enter')
            assert not errors, errors[:2]

        for key in tools:
            selector = f'#tools [data-tool={key}]'
            activate(selector)
            assert page.locator(selector).get_attribute('aria-expanded') == 'true', (width, key)
            if key == 'plan':
                for group in groups:
                    target = f'#catalogue [data-category={group}]'
                    activate(target)
                    assert js("floorPlan.category") == group
                    assert page.locator('#catalogue [data-plan]').count()
                    if group == 'machines' and width in [1366, 390, 568]:
                        capture(f'{width}-machines')
                activate('#catalogue [data-edit=matrix]')
                assert js("floorPlan.category==='all'")
                activate(selector)
            elif key == 'overlays':
                activate('#layerMenu [data-layer=machines]')
                assert js("overlay==='Wartung' && !speed")
                activate('#layerMenu [data-layer=machines]')
                assert js("overlay==='Keine'")
                activate('#layerMenu [data-layer-close]')
            else:
                activate(f'#win-{key} .title [data-action=close]')
            assert js("!floorPlan && !toolView && layerMenu.hidden && !speed && state.money===foundingCash"), (width, key)

    # A bid must move the zoom keys out of the way in the same layout pass.
    page.set_viewport_size(dict(width=390, height=580))
    page.wait_for_function("camera.width===390 && !sceneDirty")
    assert js("""()=>{
        const zoom=$('.zoom'),tools=$('#tools')
        if(zoom.offsetHeight<=zoom.offsetWidth) return false
        state.money=3000
        bidForLand(state,100)
        updateUI(true)
        return zoom.offsetHeight<zoom.offsetWidth && tools.getBoundingClientRect().bottom<=zoom.getBoundingClientRect().top
    }""")

    # Both the bid shortcut and the map button remain reachable after rotation.
    for width, height in sizes:
        page.set_viewport_size(dict(width=width, height=height))
        page.wait_for_function('!sceneDirty')
        assert js("""['#auctionShortcut','[data-tool=region]'].every(sel=>{
            const b=$(sel),r=b.getBoundingClientRect()
            return r.width>=28&&r.height>=28&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
        })"""), width
    page.locator('#auctionShortcut').tap()
    assert js("selectedLot===100 && toolView.key==='land'")
    assert not errors, errors[:2]
    print('Five tools and seven groups in seven languages, keyboard, touch and live auction OK')


with sync_playwright() as pw, pw.chromium.launch() as browser:
    verify(browser)
