"""Exercise the department menus over the live game, including a partly edited window."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import department, department_menu, found_workshop, prepare_shared_lines, select_language


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()
destinations = {
    'crew': ['crew', 'hire', 'shift', 'pay', 'safety', 'canteen', 'management'],
    'market': ['market', 'order', 'product', 'clients', 'tender', 'buying', 'storage', 'catalog', 'volumes'],
    'production': ['constraints', 'flowTime', 'cartReport', 'production', 'parts', 'garage', 'fleet', 'lab', 'labTree'],
    'bank': ['bank', 'account', 'cash', 'exchange', 'tax', 'stats'],
    'paper': ['paper', 'archive', 'kiosk'],
    'guide': ['guide', 'career']
}


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, has_touch=True, locale='de-DE')
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.goto(game, timeout=30000)
        found_workshop(page)
        js = page.evaluate
        js("setHints('off');updateUI(true)")
        menu = page.locator('#deskMenu')
        crew = page.locator('#desk-crew')
        press = page.keyboard.press

        # No incidental hover opens a menu. Switch only while browsing.
        crew.hover()
        assert menu.is_hidden()
        crew.click()
        assert menu.is_visible()
        assert not menu.locator('[data-destination=staffing]').count()
        assert menu.locator('[data-destination=hire] small').inner_text() == str(js('state.applicants.length'))
        page.locator('#desk-production').hover()
        assert menu.locator('[data-destination=staffing]').is_hidden()
        page.locator('#desk-market').hover()
        assert page.locator('#desk-market').get_attribute('aria-expanded') == 'true'
        press('Escape')
        assert menu.is_hidden() and js("document.activeElement.id==='desk-market'")

        # Each main face opens its own window. The adjacent arrow owns the menu and Escape returns there.
        for key in ('paper', 'guide'):
            main = page.locator(f'header [data-panel={key}]')
            arrow = page.locator('#desk-' + key)
            win = page.locator('#win-' + key)
            main.hover()
            assert menu.is_hidden()
            for activate in (main.click, main.tap, lambda: main.press('Space'), lambda: main.press('Enter')):
                activate()
                assert win.is_visible() and menu.is_hidden(), (key, errors)
                press('Escape')
                assert win.is_hidden()
            arrow.press('ArrowDown')
            assert js("document.activeElement.dataset.destination") == key
            assert arrow.get_attribute('aria-expanded') == 'true' and win.is_hidden()
            press('Escape')
            assert arrow.evaluate("arrow=>arrow===document.activeElement") and menu.is_hidden()

        # Crate, text and keyboard all open the same book, including a second tap.
        counter = page.locator('#counter')
        book = page.locator('#win-order')
        assert counter.evaluate("e=>e.offsetWidth>=40&&e.offsetHeight>=40&&!e.hasAttribute('aria-keyshortcuts')")
        counter.press('ArrowUp')
        assert menu.is_hidden()
        for activate in (lambda: counter.click(position={'x': 15, 'y': 20}), counter.click,
                         counter.tap, lambda: counter.press('Enter'), lambda: counter.press('Space')):
            activate()
            assert book.is_visible() and menu.is_hidden()
            counter.tap()
            assert book.is_visible() and menu.is_hidden()
            press('Escape')
            assert book.is_hidden() and js("document.activeElement.id==='counter'")
        crew.focus()
        press('ArrowDown')
        assert js("document.activeElement.dataset.destination==='crew'")
        press('ArrowRight')
        assert js("document.activeElement.dataset.destination==='market'")
        press('ArrowLeft')
        press('End')
        press('ArrowUp')
        press('Enter')
        assert page.locator('#win-canteen').is_visible() and menu.is_hidden()
        crew.click()
        page.locator('#calendar').click()
        assert menu.is_hidden() and page.locator('#win-canteen').is_visible()
        press('Escape')

        # Reach every destination without buying, closing the source or resetting its filter.
        balance = js('state.money')
        for category, items in destinations.items():
            for item in items:
                department(page, category, item)
                win = page.locator('#win-' + ('market' if item == 'buying' else item))
                assert win.is_visible() and menu.is_hidden(), (item, errors)
                if item in ('buying', 'market'):
                    assert ('overview' in win.get_attribute('class')) == (item == 'market')
                assert js('state.money') == balance
                press('Escape')
                assert win.is_hidden(), item
        department(page, 'market')
        search = page.locator('#win-market input[type=search]')
        search.fill('Blech')
        department(page, 'crew', 'shift', touch=True)
        assert search.input_value() == 'Blech'
        crew.tap()
        page.locator('#desk-market').tap()
        assert menu.is_visible() and menu.get_attribute('aria-labelledby') == 'desk-market'
        press('Escape')
        assert page.locator('#win-shift').is_visible() and menu.is_hidden()
        page.locator('#win-shift [data-action=talks]').tap()
        assert js('!state.talks') and search.input_value() == 'Blech'
        press('Escape')
        assert search.is_visible() and search.input_value() == 'Blech'
        press('Escape')
        assert not errors, errors[:2]

        # A hold previews a split key. The arrow still opens the menu and the face opens the window.
        if engine.name == 'chromium':
            page.set_viewport_size({'width': 390, 'height': 844})
            session = page.context.new_cdp_session(page)
            for key, item in [('paper', 'archive'), ('guide', 'career')]:
                main = page.locator(f'header [data-panel={key}]')
                main.tap(trial=True)
                pos = main.bounding_box()
                point = {'x': pos['x'] + pos['width']/2, 'y': pos['y'] + pos['height']/2}
                # Drift six pixels across the split before the hold timer fires.
                arrow = page.locator(f'header [data-department={key}]')
                if key == 'paper':
                    point['x'] = pos['x'] + pos['width'] - 3
                session.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [point]})
                if key == 'paper':
                    point['x'] += 6
                    session.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [point]})
                page.locator('#buttonHelp').wait_for()
                assert (arrow if key == 'paper' else main).get_attribute('aria-describedby') == 'buttonHelp'
                assert menu.is_hidden()
                session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                page.wait_for_timeout(350)
                assert menu.is_hidden() and page.locator('#buttonHelp').is_hidden()
                arrow.tap()
                assert menu.is_visible() and menu.get_attribute('aria-labelledby') == 'desk-' + key
                assert page.locator('#win-' + key).is_hidden() and page.locator('#buttonHelp').is_hidden()
                menu.locator(f'[data-destination={item}]').tap()
                assert page.locator('#win-' + item).is_visible() and menu.is_hidden()
                press('Escape')
                main.tap()
                assert page.locator('#win-' + key).is_visible() and menu.is_hidden()
                press('Escape')

        # Labels, the help text and all tap targets survive narrow, short and long-language layouts.
        for width, height in [(320, 480), (390, 844), (568, 320), (834, 1112)]:
            page.set_viewport_size({'width': width, 'height': height})
            for lang in ['de', 'fr', 'it', 'es', 'ja', 'zh', 'en']:
                select_language(page, lang)
                assert js("""()=> {
                    const h=$('header'),b=$('#desk-production'),r=b.getBoundingClientRect()
                    return h.scrollWidth<=h.clientWidth+1&&r.width>=30&&r.height>=40&&
                        b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                }"""), (engine.name, width, lang)
                assert js("""()=>[...document.querySelectorAll('.desk-split')].every(pair=>{
                    const [main,arrow]=pair.children
                    const a=main.getBoundingClientRect(),b=arrow.getBoundingClientRect()
                    return a.width>=30&&b.width>=30&&a.height===b.height&&Math.abs(a.right-b.left)<1&&
                      Math.round(b.right)<=innerWidth&&!main.hasAttribute('aria-haspopup')&&arrow.getAttribute('aria-haspopup')==='menu'&&
                      arrow.getAttribute('aria-label')===tr(main.id==='guide'?'Zielmenü':'Zeitungsmenü')&&buttonHelp(arrow)
                })"""), (engine.name, width, lang)
                # Both strip entries open windows directly and have no disclosure arrow.
                assert js("""()=>['order','purchase'].every(key=>{
                    const tile=document.querySelector('[data-deal="'+key+'"]')
                    return tile.offsetWidth>=40 && buttonHelp(tile) && getComputedStyle(tile.querySelector('strong'),'::after').content==='none'
                })"""), (engine.name, width, lang)
                counter.tap()
                assert book.is_visible() and menu.is_hidden()
                assert book.locator('.order-new button').inner_text().strip()
                book.locator('[data-fold=order-history] > summary').tap()
                for target in ('clients', 'tender', 'estimate'):
                    link = book.locator(f'.order-history [data-action="panel:{target}"]')
                    assert link.is_visible() and link.inner_text().strip() and link.evaluate('b=>buttonHelp(b)')
                book.locator('[data-action=close]').tap()
                for key, items in destinations.items():
                    department_menu(page, key, touch=True)
                    assert menu.evaluate("""m=>{
                        const r=m.getBoundingClientRect()
                        return r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
                            m.scrollWidth<=m.clientWidth+1 && [...m.querySelectorAll('button:not([hidden])')].every(b=>
                            b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+1 && b.innerText.trim() &&
                            b.querySelector('svg,canvas') && buttonHelp(b))
                    }"""), (key, lang, width)
                    assert menu.locator('button:visible').evaluate_all("bs=>bs.map(b=>b.dataset.destination)") == items
                    if key == 'crew' and lang == 'de' and '--capture' in sys.argv:
                        page.screenshot(path=Path(gettempdir()) / f'factory-departments-{width}.png')
                    department_menu(page, key, touch=True)
                    assert menu.is_hidden()
            department(page, 'crew', 'canteen', touch=True)
            page.locator('#win-canteen .menu-dish button').first.wait_for()
            page.locator('#win-canteen [data-action=close]').tap()

        # A second line adds a direct entry in the department menu, while the roster stays in its own window.
        prepare_shared_lines(page)
        department(page, 'crew', 'crew', touch=True)
        assert not page.locator('#win-crew [data-action="panel:staffing"]').count()
        page.locator('#win-crew [data-action=close]').tap()
        before = js('serialize(state)')
        department_menu(page, 'production', touch=True)
        assert menu.locator('button:visible').evaluate_all("bs=>bs.map(b=>b.dataset.destination).slice(0,5)") == [
            'constraints', 'flowTime', 'cartReport', 'production', 'staffing']
        menu.locator('[data-destination=staffing]').tap()
        assert page.locator('#win-staffing').is_visible() and menu.is_hidden()
        assert page.locator('#win-staffing [data-action="staffTrade:2"]').is_visible()
        assert js('serialize(state)') == before
        page.locator('#win-staffing [data-action=close]').tap()

        # The extra menu cannot push a short goal title into clipped or mid-word fragments.
        select_language(page, 'de')
        for width, height in [(320, 480), (390, 844), (691, 390)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.wait_for_function('width=>innerWidth===width', arg=width)
            caption = page.locator('#guide span')
            caption.wait_for()
            assert caption.inner_text() == 'Durchgang verbessern'
            words = caption.evaluate("""caption=>{
                const text=caption.firstChild,box=caption.getBoundingClientRect()
                let start=0
                return text.data.split(' ').map(word=>{
                    const range=document.createRange()
                    range.setStart(text,start)
                    range.setEnd(text,start+word.length)
                    start+=word.length+1
                    const rects=range.getClientRects()
                    return [word,rects.length,[...rects].every(r=>r.right<=box.right+1 && r.bottom<=box.bottom+2)]
                })
            }""")
            assert words == [['Durchgang', 1, True], ['verbessern', 1, True]], (engine.name, width, words)
        assert not errors, errors[:2]
        print(engine.name, 'department menus, live shortcuts and saved input OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium)
        if '--all' in sys.argv:
            check(pw.webkit)
            check(pw.firefox)
