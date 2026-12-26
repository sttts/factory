"""Inspect a director's wish list and return to the same map in the packaged game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import acknowledge_party, found_workshop


def check(browser, width, height):
    touch = width < 1000
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(6500)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    game = 'index.html' if '--source' in sys.argv else 'dist/Factory.html'
    page.goto((Path(__file__).resolve().parents[1] / game).as_uri())
    found_workshop(page)
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
    js = page.evaluate
    js("setHints('off');panels.replaceChildren();checkLandmarks(state);openPanel('office');updateUI(true)")
    win = page.locator('#win-office')
    target = win.locator('.wealth-target')

    def action(command, keyboard=False):
        btn = win.locator(f'[data-action="{command}"]')
        assert btn.evaluate('b=>!!buttonHelp(b)'), command
        if touch:
            btn.tap()
        elif keyboard:
            btn.focus()
            page.keyboard.press('Enter')
        else:
            btn.click()
        assert not errors, errors[:2]

    def aim(tab, goal):
        action('wealthPick:book')
        action('wealthPick:'+tab, True)
        action('wealthPick:'+goal, True)
        assert js('wealthGoal(state).id') == goal
        assert target.evaluate('e=>e.getBoundingClientRect().top>=e.closest(".content").getBoundingClientRect().top-2')

    def snapshot(key):
        page.mouse.move(7, 7)
        page.wait_for_function('!sceneDirty')
        page.screenshot(path=Path(gettempdir()) / f'wealth-{key}-{width}.png')

    def fund(total):
        js("""amount=>{
            state.money+=amount-wealth(state)
            checkLandmarks(state)
            render(state)
            updateUI(true)
        }""", total)

    def visit(goal, coordinates):
        before = js('cameraPosition()')
        money = js('state.money')
        js("window.sameOffice=document.querySelector('#win-office')")
        action('wealthShow:'+goal, goal == 'office3')
        page.wait_for_function('!sceneDirty')
        assert js("""pos=>{
            const [u,v]=iso(...pos),box=world.getBoundingClientRect()
            const x=box.left+camera.x+u*camera.scale,y=box.top+camera.y+v*camera.scale
            return sameOffice===document.querySelector('#win-office')&&document.elementFromPoint(x,y)===world
        }""", coordinates), (goal, width)
        assert js("document.activeElement.dataset.action==='wealthReturn'"), (goal, width)
        snapshot(goal)
        action('wealthReturn', True)
        assert js('cameraPosition()') == before, (goal, width)
        assert win.is_visible() and js('!speed && state.money') == money

    # Early progress reflects the single company balance. The brochure sits on the actual desk.
    assert 'Gummibaum' in target.inner_text()
    assert js("wealthCard(state)?.id==='office3'")
    snapshot('start')
    aim('car', 'car1')
    fund(1850)
    assert '71 %' in target.inner_text() and '750 M' in target.inner_text()
    fund(2300)

    # The opening balance already earned the office brochure. Hilde waits two months between proofs.
    for _ in range(2):
        assert js('!wealthCard(state)')
        js("state.time=++state.month*MONTH;checkLandmarks(state);render(state);updateUI(true)")
    assert js("wealthCard(state)?.id==='car1'")
    action('focusBoss')
    win.locator('.content').evaluate('e=>e.scrollTop=0')
    snapshot('brochure')

    # The catalogue itself opens the office. Its hit area must not steal Hilde's or the stairs.
    action('close')
    acknowledge_party(page, touch=touch)
    position = js('''()=>{
        focusMap(...iso(...officeDesk(state)),2.3,false)
        render(state)
        const card=hits.find(item=>item.summary==='Wunschzettel')
        const b=world.getBoundingClientRect()
        return [b.x+camera.x+(card.u+card.w/2)*camera.scale,b.y+camera.y+(card.v+card.h/2)*camera.scale]
    }''')
    (page.touchscreen.tap if touch else page.mouse.click)(*position)
    win.wait_for()
    assert win.locator('[data-action="wealthPick:book"]').get_attribute('aria-pressed') == 'false'
    assert 'Käfer de Luxe' in target.inner_text()
    fund(2600)
    visit('car1', [14, 5, .45])

    # The name on the map and in the office stays stable around the threshold, including reload.
    def shown_car(name):
        label = 'Dienstwagen · ' + name
        assigned = win.locator('.speech b').text_content()
        assert assigned == label, (assigned, label)
        assert js("label=>hits.some(hit=>hit.id==='office'&&hit.summary===label)", label)

    for capital in (2599.99, 2600.01, 2080):
        fund(capital)
        shown_car('Käfer de Luxe')
    js("state=deserialize(serialize(state));render(state);updateUI(true)")
    shown_car('Käfer de Luxe')
    if not touch:
        action('focusCar')
        page.wait_for_function('!sceneDirty')
        x, y = js("""()=>{
            const [u,v]=iso(14,5,.5),b=world.getBoundingClientRect()
            return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
        }""")
        page.mouse.move(x, y)
        tip = page.locator('#tip')
        tip.wait_for()
        assert 'Dienstwagen · Käfer de Luxe' in tip.inner_text()
        shown_car('Käfer de Luxe')
    fund(2079.99)
    shown_car('Alter VW Käfer')
    fund(2599.99)
    shown_car('Alter VW Käfer')

    # The original date stays while a downturn removes the current badge and its visit.
    fund(1850)
    assert not win.locator('[data-action^="wealthShow:"]').count()
    assert 'Jan 1951' in win.locator('.wealth-date').inner_text()
    js("state=deserialize(serialize(state));updateUI(true)")
    assert js("wealthGoal(state).id==='car1' && !wealthCard(state)")
    aim('office', 'office3')
    visit('office3', js('officeDesk(state)'))
    aim('gift', 'gift1')
    fund(12000)
    js("state.mood=59;updateUI(true)")
    assert '59 (≥ 60)' in win.locator('.wealth-support').inner_text()
    assert not win.locator('[data-action^="wealthShow:"]').count()

    # Each category, its hover hints and the account reconciliation fit in every locale.
    action('wealthPick:book')
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js("code=>{languageChoice=code;updateLanguage()}", code)
        if code != 'de':
            assert 'Nächste Sammlung' not in win.inner_text() and 'Nettovermögen' not in win.inner_text()
        assert js("""()=>{
            const root=document.querySelector('#win-office .content')
            for(const tab in wealthPages) {
                sameOffice.wealthPage=tab
                refreshPanel(sameOffice)
                if(root.scrollWidth>root.clientWidth+1) throw Error(language+' '+tab+' overflow')
                for(const b of root.querySelectorAll('.wealth button')) {
                    if(!buttonHelp(b)||b.offsetHeight<36) throw Error(b.outerHTML)
                }
            }
            return true
        }""")
    action('wealthPick:book')
    js("""()=>{
        state.mood=75
        for(let i=0;i<3;i++) {
            state.money+=1000000-wealth(state)
            state.time=++state.month*MONTH
            publish(state)
            checkLandmarks(state)
        }
        state.time+=20
        render(state)
        updateUI(true)
    }""")
    for tab, goal, spot in [('gift', 'gift3', [.5, 12.5, 1.35]), ('fence', 'fence3', [9.4, 14.4, .62]),
                            ('house', 'house5', [-9.75, -4, 1.3]), ('suit', 'office12', js('officeDesk(state)'))]:
        aim(tab, goal)
        visit(goal, spot)

    # A downgrade during a visit updates the assignment, including after reload.
    fund(95000)
    assert js("beginVisit(state,1,'sell')")
    fund(1000)
    js("""()=>{
        state=deserialize(serialize(state))
        panels.replaceChildren()
        focusMap(...iso(14,5),2.3,false)
        openPanel('office')
        render(state)
        updateUI(true)
    }""")
    assert js("companyCar(state)===directorCars[0]&&state.visit?.car===4")
    shown_car('Alter VW Käfer')
    assert 'Käfer de Luxe' in win.locator('[data-fold="possessions"]').text_content()
    assert js("hits.some(hit=>hit.id==='visit'&&hit.detail==='Dienstwagen · Rolls-Royce')")
    assert not errors, errors[:2]
    page.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    for size in [(1366, 850), (390, 844), (820, 1024)]:
        check(browser, *size)
    print('Wealth previews, seven languages and voluntary map visits OK')
