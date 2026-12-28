"""Reach each registered Factory window from the packed game's controls or an actual event."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import found_workshop, prepare_shared_lines

root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def workshop(browser, touch=False):
    page = browser.new_page(viewport={'width': 1440, 'height': 920}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, timeout=30000)
    js = page.evaluate
    found_workshop(page)
    js("setHints('off');updateUI(true);render(state)")
    return page, errors


def check_links(engine):
    """Prepare source windows directly and exercise every enabled panel link in a founding workshop."""
    with engine.launch() as browser:
        page, errors = workshop(browser)
        js = page.evaluate

        # Give conditional links a real target. The regular route test covers the event-only windows.
        js("""()=>{
            state.union=true
            if(!addBuilding(state,footprint('bench',9,7,0))) throw Error('Missing fixture')
            const resident=hits.find(h=>h.citizen)?.citizen
            window.linkSource=source=>{
                if(toolView)leaveTool()
                panels.replaceChildren()
                if(source==='plant')visitSite(1)
                else if(source==='marketOverview')openPanel('market','overview')
                else if(source==='street')openPanel('street',resident)
                else if(source==='object'){selected=state.objects[0];openPanel('object')}
                else if(source==='exhaust')inspectExhaust(state,state.presses[0])
                else if(source.startsWith('region:')){
                    openTool('region')
                    panels.lastElementChild.querySelector('[data-action="atlasTab:'+source.split(':')[1]+'"]').click()
                }
                else if(source==='region')openTool(source)
                else if(source==='vehicle')openPanel('vehicle','lift')
                else openPanel(source)
                return [...panels.lastElementChild.querySelectorAll('button:enabled[data-action^="panel:"]')]
            }
        }""")
        sources = js("[...Object.keys(titles),'marketOverview',...Object.keys(atlasTabs).filter(k=>k!=='works').map(k=>'region:'+k)]")
        event_only = {'briefing', 'boycott', 'lost', 'visit', 'welcome', 'winter'}
        count = 0
        for source in sorted(set(sources) - event_only):
            targets = js("s=>linkSource(s).map(b=>b.dataset.action.slice(6))", source)
            for target in sorted(set(targets)):
                # Rebuild the parent after each click, then expose any disclosure hiding the button.
                actual = js("""([source,target])=>{
                    const button=linkSource(source).find(b=>b.dataset.action==='panel:'+target)
                    for(let el=button.parentNode;el!==panels;el=el.parentNode)if(el.tagName==='DETAILS')el.open=true
                    if(!button.offsetWidth||!button.offsetHeight)return 'hidden'
                    button.click()
                    return games.open?'clock':panels.lastElementChild?.dataset.kind
                }""", [source, target])
                assert not errors, (source, target, errors[:2])
                assert actual == target, (source, target, actual)
                count += 1
        print(engine.name, count, 'direct panel links followed from prepared parent windows')


def check(engine, touch=False):
    with engine.launch() as browser:
        page, errors = workshop(browser, touch)
        js = page.evaluate
        assert set(js("[...document.querySelectorAll('dialog')].map(d=>d.id)")) == {
            'games', 'about', 'posterView', 'imprint', 'registry', 'firstDesk', 'decisionDesk', 'releaseNotes', 'saveDialog'
        }
        names = set(js("Object.keys(titles)"))
        menus = js("deskMenus")
        routes = set()
        events = set()
        links = set()

        def click(selector):
            button = page.locator(selector + ':visible').first
            (button.tap if touch else button.click)()

        def expect(name, event=False):
            assert not errors, (name, errors[:2])
            win = page.locator(f'.window[data-kind="{name}"]:visible').last
            win.wait_for()
            assert win.locator('.content').inner_text().strip(), name

            # Back arrows, help, bookmarks and close controls share one square size.
            buttons = win.locator('.title button:visible')
            sizes = buttons.evaluate_all("bs=>bs.map(b=>[b.offsetWidth,b.offsetHeight])")
            side = 38 if touch else 26
            assert sizes and all(size == [side, side] for size in sizes), (name, sizes)

            # Measure the actual gap to the nearest key, regardless of help, pin or favourite.
            if len(sizes) > 1:
                gap = buttons.evaluate_all("""keys=>{
                    const close=keys.find(b=>b.dataset.action==='close')
                    if(!close) return null
                    const others=keys.filter(b=>b!==close)
                    return close.getBoundingClientRect().left-Math.max(...others.map(b=>b.getBoundingClientRect().right))
                }""")
                assert gap is None or abs(gap - side / 2) < .5, (name, gap)

            assert js("""()=>{const win=decisionDesk.querySelector('.window')||panels.lastElementChild
                return win?.dataset.kind}""") == name, name
            for target in win.locator('[data-action^="panel:"]').evaluate_all("bs=>bs.map(b=>b.dataset.action.slice(6))"):
                assert target in names or target == 'clock', (name, target)
                links.add((name, target))
            (events if event else routes).add(name)

        def action(command, target):
            click(f'#windows > .window:last-child [data-action="{command}"]')
            expect(target)

        def clear():
            js("if(toolView)leaveTool();panels.replaceChildren();updateUI(true)")

        def menu(desk, dest):
            click(f'#desk-{desk}')
            click(f'#deskMenu [data-destination="{dest}"]')
            expect({'buying': 'market', 'staffLetter': 'paper'}.get(dest, dest))

        # Both routes to the cover must return to the dialog that opened it.
        def view_poster(opener, parent):
            click(opener)
            assert page.locator('#posterView[open]').is_visible()
            click('#closePoster')
            assert not page.locator('#posterView').is_visible()
            assert page.locator(parent + '[open]').is_visible()

        # Verify the native dialogs, including both ways out of the system menu.
        click('#gameMenu')
        view_poster('#menuPoster', '#games')
        click('#showAbout')

        # The downloadable game has no update feed. tests/releases.py exercises the hosted route.
        assert page.locator('#showReleases').is_hidden()
        view_poster('#aboutPoster', '#about')
        click('#closeAbout')
        click('#showImprint')
        assert page.locator('#imprint').is_visible()
        click('#closeImprint')
        click('#newCompany')
        assert page.locator('#registry').is_visible()
        click('#registrySecondary')
        if page.locator('#games').is_visible():
            click('#leaveGames')
        assert js("!document.querySelector('dialog[open]')")

        # Check both popovers that share the edges of the screen with the main menus.
        click('#playMenuButton')
        assert page.locator('#playMenu').is_visible()
        page.locator('#playModeSelect').select_option('visible')
        assert page.locator('#playMenu').is_hidden() and js("!speed && playMode==='visible'")
        click('[data-deal=purchase]')
        assert page.locator('#supplierMenu').is_visible()
        click('#supplierMenu [data-queue=close]')

        # The entire tile opens the order book. Its regular links work on mouse and touch.
        click('#counter')
        expect('order')
        action('panel:product', 'product')
        clear()
        for target in ('clients', 'tender', 'estimate'):
            click('#counter')
            click('#win-order [data-fold=order-history] > summary')
            click(f'#win-order .order-history [data-action="panel:{target}"]')
            expect(target)
            clear()
        click('[data-deal=production]')
        expect('production')
        clear()

        # Include the two contextual shortcuts that are normally hidden in November 1950.
        js("state.union=true;state.news[0].postcard=staffLetters[0];updateUI(true)")
        for desk, destinations in menus.items():
            for dest in destinations:
                if dest == 'staffing':
                    assert desk == 'production'
                    click(f'#desk-{desk}')
                    entry = page.locator('#deskMenu [data-destination=staffing]')
                    assert entry.count() == 1 and entry.evaluate('el=>el.hidden')
                    page.keyboard.press('Escape')
                    continue
                menu(desk, dest)
                if dest == 'crew':
                    action('worker:0', 'worker')
                elif dest == 'market':
                    action('prepare:0', 'prepare')
                elif dest == 'catalog':
                    # Search results must enter a draft without paying or losing the original query.
                    query = page.locator('#win-catalog .catalog-search input')
                    query.fill('Pausenbank')
                    balance = js('state.money')
                    click('#win-catalog .catalog-results [data-action="construct:seat"]')
                    assert js("!!floorPlan && building==='seat' && !state.remodel")
                    assert js('state.money') == balance
                    page.keyboard.press('Escape')
                    page.keyboard.press('Escape')
                    expect('catalog')
                    assert query.input_value() == 'Pausenbank'
                    assert js("!floorPlan && !state.remodel") and js("state.money") == balance
                elif dest == 'account':
                    action('panel:audit', 'audit')
                clear()
        js("state.union=false;delete state.news[0].postcard;updateUI(true)")

        # Open the map tools and the permanent controls outside the department menus.
        click('[data-tool=plan]')
        assert page.locator('#planner').is_visible()
        page.keyboard.press('Escape')
        assert js('!floorPlan')
        for selector, name in [
            ('#guide', 'guide'), ('[data-panel=help]', 'help'), ('[data-panel=shortcuts]', 'shortcuts'),
            ('[data-deal=lab]', 'lab'), ('[data-tool=constraints]', 'constraints')
        ]:
            click(selector)
            expect(name)
            if name == 'help':
                action('panel:parts', 'parts')
                click('#win-parts [data-fold=other-parts] > summary')
                action('component:stamp', 'component')
            elif name == 'guide':
                action('panel:career', 'career')
            elif name == 'lab':
                action('labView:tree', 'labTree')
                assert page.locator('#win-lab').count() == 1
                action('labView:detach', 'labSheet')
                click('#win-labSheet [data-action=close]')
                expect('labTree')
                click('#win-labTree [data-action=close]')
                expect('lab')
                action('panel:labMachines', 'labMachines')
                click('#win-labMachines [data-action=close]')
                action('patentOffice', 'patents')
            clear()
        click('[data-tool=overlays]')
        click('[data-layer-details]')
        expect('overlays')
        clear()

        # Every branch starts in the real atlas so a broken parent would fail the entire route.
        for target in ['district', 'land', 'groupDesk', 'mayor', 'rail', 'water', 'plant']:
            click('[data-tool=region]')
            expect('region')
            section = {'district': 'land', 'land': 'land', 'mayor': 'town', 'rail': 'routes', 'water': 'routes'}.get(target)
            if section:
                action('atlasTab:' + section, 'region')
            action('visit:1' if target == 'plant' else 'panel:' + target, target)
            if target == 'groupDesk':
                action('invest:list', 'invest')
            clear()

        # Use the projected hotspot, never an injected click handler or an assumed screen position.
        def map_click(item, target):
            point = js("""id=>{
                render(state)
                const r=world.getBoundingClientRect()
                for(const h of hits.filter(h=>h.id===id)){
                    for(const dy of [.5,.3,.7])for(const dx of [.5,.3,.7]){
                        const u=h.u+h.w*dx, v=h.v+h.h*dy
                        const x=r.x+camera.x+u*camera.scale, y=r.y+camera.y+v*camera.scale
                        if(document.elementFromPoint(x,y)===world&&mapHit(u,v)?.id===id) return [x,y]
                    }
                }
            }""", item)
            assert point, item
            (page.touchscreen.tap if touch else page.mouse.click)(*point)
            expect(target)

        click('#center')
        assert js("addBuilding(state,footprint('bench',9,7,0))")
        for item in ['press0', 'press1', 'table0', 'table1', 'cart', 'office', 'reception', 'estate', 'obj:0', 'street']:
            map_click(item, 'object' if item == 'obj:0' else item)
            if item.startswith('press'):
                action('panel:trade' + item[-1], 'trade' + item[-1])
            clear()
        map_click('press0', 'press0')
        action('traceAir', 'exhaust')
        clear()

        # Request an appointment through a neighbouring works, including the actual departure.
        click('[data-tool=region]')
        action('visit:1', 'plant')
        action('appointment:boss:1', 'visit')
        assert js("state.visit?.stage==='out'")
        clear()

        # A compatible second line unlocks routing and the roster and a second plant enables transfers.
        prepare_shared_lines(page, side=2)
        js('plantAt(state,1).owned=true;updateUI(true)')
        click('#counter')
        expect('order')
        action('chooseLane:' + str(js('state.orderQueue[0].lotId')), 'lineOrder')
        action('cancelStaff', 'order')
        clear()
        menu('production', 'garage')
        action('panel:vehicleShop', 'vehicleShop')
        click('#win-vehicleShop [data-action=close]')
        action('inspectMotor:lift', 'vehicle')
        clear()
        menu('production', 'fleet')
        action('newRoute', 'routeEdit')
        click('#win-routeEdit [data-action=close]')
        action('panel:shipping', 'shipping')
        clear()
        menu('production', 'staffing')
        action('staffScope:2', 'staffScope')
        action('cancelStaff', 'staffing')
        clear()
        menu('crew', 'crew')
        action('worker:2', 'worker')
        action('staffTransfer:2', 'staffTransfer')
        action('cancelStaff', 'worker')
        clear()

        # Trigger isolated scenarios through the same event dispatcher as a normal shift.
        def event(name, setup):
            js("""()=>{
                setSpeed(0)
                state=startShift(state.identity)
                """ + setup + """
                updateUI(true)
                setSpeed(0)
            }""")
            expect(name, event=True)
            if name in ['boycott', 'briefing', 'audit']:
                assert page.locator('#decisionDesk').is_visible()

            # A quick pull can bring the portrait under the original pointer before mouseup.
            if name == 'briefing':
                title = page.locator('#decisionDesk .title')
                start = title.bounding_box()
                x, y = start['x'] + 18, start['y'] + start['height'] / 2
                page.mouse.move(x, y)
                page.mouse.down()
                page.mouse.move(x - 70, y - 70, steps=2)
                page.mouse.up()
                end = title.bounding_box()
                assert all(abs(start[k] - end[k] - 70) <= 1 for k in ('x', 'y')), (start, end)
            js("closeDecision();panels.replaceChildren()")

        event('winter', 'state.month=11;state.time=11*MONTH;setSpeed(1)')
        event('audit', "audit(state,'Gewerbeaufsicht')")
        event('boycott', """state.month=state.network.lastMonth=24;state.time=24*MONTH
            finishTalks(state,{from:2,to:6,kind:'alliance'})""")
        event('briefing', """state.briefings={count:0,bonuses:0,heard:[],next:0,
            current:{key:'shift-',phase:'advice',start:state.time,serial:3}}""")
        event('lost', 'state.lost=true')

        # A future-format resume must open recovery while retaining the last supported checkpoint.
        js("""()=>{
            state=startShift(state.identity)
            if(!saveLocal('autosave')) throw Error('No recovery checkpoint')
            localStorage.setItem(slotKey('resume'),'{"format":"factory","version":999,"state":{}}')
        }""")
        page.reload(timeout=30000)
        expect('welcome', event=True)
        assert js("protectedSlot==='resume'")
        assert not errors, errors[:2]
        assert routes | events == names, (names - routes - events, (routes | events) - names)
        print(engine.name, len(routes), 'interactive windows,', len(events), 'event variants,',
              len(names), 'distinct destinations and', len(links), 'verified panel references')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit, touch=True)
        check(pw.firefox)
    if '--links' in sys.argv:
        check_links(pw.chromium)
