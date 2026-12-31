"""Navigate every research dependency and compare the pinned project on mouse, keyboard and touch."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_workshop, press, select_language
from outlook import check_goal


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


def check_tree_pair(page, tree):
    # A floating project can overlap the map even when two cascaded windows would not fit.
    project = page.locator('#win-labSheet')
    toggle = tree.locator('[data-action=readingSize]')
    for width in (820, 1024, 1100, 1366):
        page.set_viewport_size({'width': width, 'height': 850})
        page.wait_for_function('camera.width===innerWidth')
        for large in (False, True):
            if large:
                toggle.click()
            tree.locator('[data-action="labZoom:focus"]').click()
            before = tree.bounding_box()
            tree.locator('[data-action="labView:detach"]').click()
            assert tree.is_visible() and project.is_visible(), (width, large)
            assert tree.bounding_box() == before, (width, large, before, tree.bounding_box())

            # Select a different card at its visible centre, without asking Playwright to scroll.
            point = tree.evaluate("""el=>{
                for(const card of el.querySelectorAll('.lab-viewport .tech:not(.selected)')) {
                    const r=card.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
                    if(card.contains(document.elementFromPoint(x,y))) return [x,y,card.dataset.action.split(':')[1]]
                }
            }""")
            assert point, (width, large)
            x, y, selected = point
            page.mouse.click(x, y)
            assert project.locator(f'[data-action="research:{selected}"]').is_visible()
            project.locator('[data-action=close]').click()
            assert tree.bounding_box() == before
            if large:
                toggle.click()


def check_tree_window(page, tree):
    # Wheel zoom anchors the project under the cursor. The map below must stay put.
    view = tree.locator('.lab-viewport')
    anchor = 'v=>[v.book.scale,(v.scrollLeft+145)/v.book.scale,(v.scrollTop+125)/v.book.scale,camera.zoom]'
    before = view.evaluate(anchor)
    box = view.bounding_box()
    page.mouse.move(box['x'] + 147, box['y'] + 127)
    page.mouse.wheel(0, -160)
    page.wait_for_function("old=>$('#win-labTree').lab.scale>old", arg=before[0])
    after = view.evaluate(anchor)
    assert abs(after[1]-before[1]) < 2 and abs(after[2]-before[2]) < 2 and after[3] == before[3], (before, after)

    # Resize both dimensions, maximise and return to exactly the player's size.
    size = 'w=>[w.offsetWidth,w.offsetHeight]'
    w, h = tree.evaluate(size)
    box = tree.bounding_box()
    x, y = box['x'] + w - 6, box['y'] + h - 6
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x - 130, y - 100, steps=6)
    page.mouse.up()
    saved = tree.evaluate(size)
    assert abs(saved[0]-w+130) <= 1 and abs(saved[1]-h+100) <= 1, (w, h, saved)
    toggle = tree.locator('[data-action=readingSize]')
    toggle.click()
    assert tree.evaluate(size)[0] > w and tree.evaluate(size)[1] > h
    toggle.click()
    assert tree.evaluate(size) == saved

    # Detach the existing project. Another branch updates this same window without buying.
    project = page.locator('#win-labSheet')
    pane = project.locator('.lab-sheet')
    tree.locator('[data-action="labView:detach"]').click()
    assert project.is_visible() and 'Fahrzeugmontage' in pane.inner_text()
    assert not tree.locator('.lab-sheet').is_visible()
    target = pane.locator('[data-action="catalog:12"]').first
    target.evaluate("el=>el.scrollIntoView({block:'center'})")
    offset = pane.evaluate('node=>node.scrollTop')
    target.click()
    assert page.evaluate('catalogId===12')
    page.locator('#win-catalog [data-action=returnProduct]').first.click()
    assert page.evaluate("$('#win-labSheet').lab===$('#win-labTree').lab && $('#win-labTree').lab.id===22")
    restored = pane.evaluate('node=>node.scrollTop')
    assert offset > 0 and abs(restored - offset) <= 1, (offset, restored)
    tree.locator('.lab-viewport [data-action="labPick:1"]').click()
    assert project.count() == 1 and project.locator('[data-action="research:1"]').is_visible()
    assert pane.evaluate('node=>node.scrollTop') == 0
    project.locator('[data-action=close]').click()
    assert tree.locator('.lab-sheet [data-action="research:1"]').is_visible()
    assert tree.evaluate(size) == saved
    return saved


def check_installation_preview(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 850})
    lab = page.locator('#win-lab')
    flow = lab.locator('.lab-flow[data-key=f1][data-project="9"]')
    shipping = flow.locator('.lab-flow-shipping')
    note = flow.locator('.lab-flow-note')
    buy = lab.locator('.lab-cost [data-action="research:9"]')
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.time=17*MONTH
        s.month=17
        s.nextIncident+=s.month
        s.money=850
        s.stock[0]=200
        s.purchase=null
        s.feeder.qty=15
        s.job.due=26
        s.presses.forEach(p=>setDriveSpeed(s,p,.6))
        readTechnology(9)
    }""")

    def check_stations(rate, limit, *, touch):
        assert rate in shipping.inner_text()
        assert limit in note.inner_text() and limit in flow.locator('button.limit').inner_text()
        terms = flow.inner_text()
        assert all(t in terms for t in ('Packtisch 1', '+15 %', '32 M', '6 s')), terms
        price = buy.inner_text()
        assert '125 M' in price and '2 Mon' in price, price
        for stage, name in [('make', 'Fertigung'), ('cart', 'Teilewagen'), ('pack', 'Alle Packtische')]:
            button = flow.locator(f'[data-action="labFlow:{stage}"]')
            press(button, touch=touch)
            assert button.get_attribute('aria-pressed') == 'true'
            assert name in note.inner_text()
        assert '43,2 → 46,4' in note.inner_text()

        # The help bubble explains the controls. Hilde prices the same installation and order.
        before = js('serialize(state)')
        page.keyboard.press('?')
        coach = page.locator('#coach')
        assert 'Zum Ausbau' in coach.inner_text()
        press(coach.locator('[data-hint=ask]'), touch=touch)
        book = page.locator('#win-reception')
        answer = book.locator('.reading').inner_text()
        assert all(t in answer for t in (rate, limit, 'Packtisch 1', '125 M', '32 M', '157 M')), answer
        assert book.locator('.reading .hilde-portrait').bounding_box()['width'] >= 40
        press(book.locator('[data-action="deskBook:closed"]'), touch=touch)
        assert before == js('serialize(state)') and flow.is_visible()

        # Inspect the exact table without paying or losing the selected station on return.
        link = flow.locator('[data-action="inspectRetrofit:f1"]')
        link.evaluate("e=>e.scrollIntoView({block:'center'})")
        body = lab.locator('.content' if touch else '.lab-sheet')
        scroll = body.evaluate("e=>e.scrollTop")
        press(link, touch=touch)
        station = page.locator('#win-table0')
        assert station.locator('.retrofit-offer[data-status=research]').is_visible()
        press(station.locator('[data-action=stationBack]'), touch=touch)
        assert abs(body.evaluate("e=>e.scrollTop") - scroll) <= 1
        selected = flow.locator('[aria-pressed=true]')
        assert selected.get_attribute('data-action') == 'labFlow:pack'
        selected.press('Enter')
        assert not selected.count()
        assert js('state.money===850 && !state.research && !hasTech(state,9)')

    # A faster table cannot make up for missing parts. Faster presses move the constraint to the cart.
    check_stations('20,3 → 20,3', 'Fertigung', touch=False)
    page.set_viewport_size({'width': 320, 'height': 740})
    js("state.presses.forEach(p=>setDriveSpeed(state,p,1));updateUI(true)")
    for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
        select_language(page, lang, touch=True)
        assert flow.evaluate("""el=>[el,el.closest('.lab-sheet'),...el.querySelectorAll('button')].every(
            b=>b.clientWidth>0&&b.scrollWidth<=b.clientWidth+1)"""), lang
        labels = js("['Schaltet frei','Rolleneinzug','Teilewagen','Zum Ausbau'].map(tr)")
        text = flow.inner_text()
        assert all(label in text for label in labels), (lang, text)
        if lang == 'en':
            cart = flow.locator('[data-action="labFlow:cart"]')
            cart.tap()
            assert 'Parts cart' in note.inner_text() and '24.1 → 25.4' in note.inner_text()
            cart.tap()
    check_stations('24,1 → 25,4', 'Teilewagen', touch=True)

    # The conveyor is a second purchase, distinct from the roller on one table.
    outlook = lab.locator('[data-fold="lab-outlook"]')
    toggle = outlook.locator(':scope > summary')
    toggle.tap()
    assert 'Förderband · separate Anschaffung' in outlook.inner_text() and '75 M' in outlook.inner_text()
    toggle.tap()

    # Two months of research release the design. Installation requires a separate order.
    buy.tap()
    assert js('state.money===725 && state.research.id===9 && state.research.remaining===2')
    js("for(let i=0;i<2;i++){state.time+=MONTH;monthEnd(state)}updateUI(true)")
    assert js("""hasTech(state,9) && mainTables(state).every(t=>
        !t.fitting && !t.retrofit && retrofitQuote(state,t).status==='ready')""")
    page.locator('#win-patents .title [data-action=close]').tap()
    cash = js('state.money')
    flow.locator('[data-action="inspectRetrofit:f1"]').tap()
    page.locator('#win-table0 [data-action^="orderRetrofit:"]').tap()
    assert js('state.money') == round(cash - 32, 2)
    assert js('mainTables(state)[0].fitting && !mainTables(state)[1].fitting')


def check_machine_list(page, engine):
    js = page.evaluate
    lab = page.locator('#win-lab')
    sheet = lab.locator('.lab-sheet')
    machines = page.locator('#win-labMachines')
    # Changing the selected project after opening a machine path must retire the old purchase.
    js("panels.replaceChildren();state=startShift(state.identity);openPanel('lab',11)")
    buy = lab.locator('[data-action^="research:"]')
    assert buy.count() == 1 and buy.get_attribute('data-action') == 'research:1'
    sheet.locator('[data-action="labList"]').tap()
    lab.locator('.lab-tools input').fill('Schnittholz')
    lab.locator('.lab-stack [data-action="labPick:19"]').tap()
    assert buy.count() == 1 and buy.get_attribute('data-action') == 'research:19'
    assert 'Schnittholz' in buy.inner_text() and '65 M' in buy.inner_text()
    assert js('unitMark(foundingCash-65)') in sheet.inner_text()
    buy.tap()
    assert js('state.research.id===19 && state.money===foundingCash-65')
    js("""()=>{
        panels.replaceChildren()
        state=startShift(state.identity)
        state.nextIncident=1e6
        readTechnology(hydraulicTech)
    }""")
    use = sheet.locator('[data-fold="lab-retrofits-72"]')
    use.locator('summary').click()
    assert use.locator('.lab-use').count() == 2
    assert all(t in use.inner_text() for t in ('1963', '220 M', '105 M', '12 s', '24 M', '55 M'))
    assert js('state.money===foundingCash&&!state.research&&machineInvitation(state)===""')

    # Paid research brings up the existing patent decision with an optional, non-spending invitation.
    js('readTechnology(1)')
    sheet.locator('[data-action="research:1"]').click()
    js("monthEnd(state);monthEnd(state);updateUI(true)")
    invite = page.locator('#win-patents [data-action="labMachines:p1"]')
    assert '(2)' in invite.inner_text()
    money = js('state.money')
    invite.press('Enter')
    assert machines.locator('.lab-machine').count() == 2
    assert js("!state.presses.some(p=>p.retrofit||p.fitting)&&state.patents.cases.p1.research")
    if '--capture' in sys.argv and engine.name == 'chromium':
        page.screenshot(path=Path(gettempdir()) / 'factory-lab-machines.png')
    machines.locator('[data-action="labMachineFilter:ready"]').click()
    machines.locator('[data-action="labLocate:a2"]').click()
    assert js("""()=>{
        render(state)
        const r=world.getBoundingClientRect(),[u,v]=iso(...equipmentPoint(state.presses[1]))
        const x=r.x+camera.x+u*camera.scale,y=r.y+camera.y+v*camera.scale
        return document.elementFromPoint(x,y)===world
    }""")
    machines.locator('[data-action="inspectRetrofit:a2"]').click()
    assert js('state.money') == money
    press = page.locator('#win-press1')
    press.locator('[data-action^="orderRetrofit:"]').click()
    press.locator('[data-action="stationBack"]').click()
    assert machines.locator('[data-action="labMachineFilter:ready"]').get_attribute('aria-pressed') == 'true'
    assert machines.locator('.lab-machine').count() == 1
    assert js('state.money') == money - 24 and js('state.presses[1].fitting && !state.presses[0].fitting')

    # A company that never funded a project can inspect the same list through the release card.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.nextIncident=1e6
        s.month=releaseMonth(1957)-1
        s.time=s.month*MONTH
        adoptStandards(s)
        if(!orderRetrofit(s,retrofitQuote(s,s.presses[0],true).token)) throw Error('Missing drive')
        advanceRetrofits(s,6)
        monthEnd(s)
        updateUI(true)
    }""")
    page.set_viewport_size({'width': 390, 'height': 844})
    notice = page.locator('#notifications [data-panel=labMachines]')
    assert notice.count() == 1 and '(3)' in notice.get_attribute('data-caption')
    money = js('state.money')
    notice.tap()
    assert machines.locator('.lab-machine').count() == 3
    assert 'Das Wissen ist kostenlos' in machines.inner_text()
    for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
        select_language(page, lang)
        assert machines.evaluate("""el=>{
            const body=el.querySelector('.content')
            return body.scrollWidth<=body.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>buttonHelp(b))&&
              [...el.querySelectorAll('.lab-machine')].every(r=>r.querySelector('bdi').textContent===
                retrofitHeading(retrofitQuote(state,machineByKey(state,r.dataset.key),true)))
        }"""), lang
        assert ('Das Wissen ist kostenlos' in machines.inner_text()) == (lang == 'de')
    if '--capture' in sys.argv and engine.name == 'chromium':
        page.screenshot(path=Path(gettempdir()) / 'factory-lab-standard.png')
    machines.locator('[data-action="labMachineFilter:installed"]').tap()
    machines.locator('[data-action="labLocate:a1"]').tap()
    machines.locator('[data-action="inspectRetrofit:a1"]').tap()
    page.locator('#win-press0 [data-action="stationBack"]').tap()
    assert machines.locator('[data-action="labMachineFilter:installed"]').get_attribute('aria-pressed') == 'true'
    assert js('state.money') == money and js('!state.firstResearch&&!state.presses.some(p=>p.fitting)&&!state.research')


def check_cart_research(page, touch):
    # Buy through the normal catalogue, then follow a loaded automatic cart after a reload.
    page.set_viewport_size({'width': 360 if touch else 1366, 'height': 810})
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.month=77
        s.time=s.month*MONTH
        s.money=9500
        setHints('off')
        updateUI(true)
    }""")
    press(page.locator('#business [data-deal=lab]'), touch=touch)
    lab = page.locator('#win-lab')
    lab.locator('.lab-tools input').fill('Handhubwagen')
    press(lab.locator('.lab-stack [data-action="labPick:73"]'), touch=touch)
    specs = lab.locator('.lab-sheet .lab-project').inner_text()
    assert '14 Material / 7 Paar' in specs and '115 %' in specs, specs
    press(lab.locator('.lab-sheet [data-action="research:73"]'), touch=touch)
    assert js("state.research?.id===73 && state.money===9350")
    assert js("()=>{while(state.research)monthEnd(state);return cartStage(state).units===14}")
    x, y, key = js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.autoOrder=s.talks=false
        s.autoBuy=true
        s.money=9000
        grantTechnology(s,77)
        for(let i=0;i<1800&&!s.cart.transit;i++) tick(s,.1,false)
        state=deserialize(serialize(s))
        tick(state,.01,false)
        const r=state.cart.robots.find(c=>driverLoad(state,c))
        const [x,y]=staffPoint(state,r)
        updateUI(true)
        focusMap(...iso(x,y),2.6,false)
        render(state)
        const hit=hits.find(h=>h.robot===r.serial),box=world.getBoundingClientRect()
        return [box.left+camera.x+(hit.u+hit.w/2)*camera.scale,box.top+camera.y+(hit.v+hit.h/2)*camera.scale,r.serial]
    }""")
    (page.touchscreen.tap if touch else page.mouse.click)(x, y)
    cart = page.locator('#win-cart')
    assert cart.evaluate('w=>w.cartRobot') == key
    assert cart.evaluate('w=>w.cartDriver===state.posts[2] && w.cartPath==="0:output"')
    assert '6 / 6' in cart.locator('.haul-now').inner_text()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 850}, has_touch=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(game, timeout=30000)
        found_workshop(page)
        page.set_default_timeout(6000)
        js = page.evaluate
        js("setHints('off');panels.replaceChildren();updateUI(true)")
        page.locator('#business [data-deal=lab]').click()
        lab = page.locator('#win-lab')
        controls = lab.locator('.lab-tools')
        search = controls.locator('input')
        cards = lab.locator('.lab-stack')
        sheet = lab.locator('.lab-sheet')
        cash = js('state.money')

        def act(root, action):
            return root.locator(f'[data-action="{action}"]')

        def picture(label):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-lab-{label}.png')

        # Both routes share the same dimensions, also when a translation wraps on a phone.
        def check_routes():
            assert lab.locator('.lab-modes button').evaluate_all("""buttons=>{
                const [a,b]=buttons.map(button=>button.getBoundingClientRect())
                return buttons.length===2 && a.width>0 && Math.abs(a.width-b.width)<1 &&
                    Math.abs(a.height-b.height)<1 && (a.right<=b.left || a.bottom<=b.top) &&
                    buttons.every(button=>button.scrollWidth<=button.clientWidth+1)
            }""")

        check_routes()

        # Verify the graphic itself, including every extra parent in a multi-input project.
        assert not lab.locator('.lab-viewport').count()
        tree = page.locator('#win-labTree')
        js("window.savedLab=$('#win-lab');window.savedProject=window.savedLab.lab.id")
        saved_top = cards.evaluate('e=>{e.scrollTop=122;return e.scrollTop}')
        assert saved_top > 0
        act(lab, 'labView:tree').click()
        assert js("""()=>{
            const links=[...document.querySelectorAll('.lab-arrows [data-source]')]
            return document.querySelectorAll('.lab-drawing .tech').length===techniques.length &&
              links.length===techniques.reduce((n,_,id)=>n+requirements(id).length,0) &&
              techniques.every((_,id)=>requirements(id).every(k=>links.some(edge=>
                +edge.dataset.source===k&&+edge.dataset.target===id&&edge.getTotalLength()>0)))
        }""")
        view = tree.locator('.lab-viewport')
        start = js("$('#win-labTree').lab.scale")
        act(tree, 'labZoom:in').click()
        assert js("$('#win-labTree').lab.scale") > start
        act(tree, 'labZoom:out').click()
        box = view.bounding_box()
        left = view.evaluate('v=>v.scrollLeft')
        page.mouse.move(box['x'] + 160, box['y'] + 90)
        page.mouse.down()
        page.mouse.move(box['x'] + 70, box['y'] + 90, steps=6)
        page.mouse.up()
        assert view.evaluate('v=>v.scrollLeft') > left + 60
        check_tree_pair(page, tree)
        act(tree, 'labZoom:focus').click()
        act(tree.locator('.lab-stack'), 'labPick:22').click()
        assert 'Fahrzeugmontage' in tree.locator('.lab-sheet').inner_text()
        assert js('state.money') == cash and js('!state.research')
        picture('tree')
        saved_size = check_tree_window(page, tree)
        assert js('state.money') == cash and js('!state.research')
        act(tree, 'close').click()
        act(lab, 'labView:tree').click()
        assert tree.evaluate('w=>[w.offsetWidth,w.offsetHeight]') == saved_size
        act(tree, 'close').click()
        assert not tree.count() and lab.is_visible()
        assert js("$('#win-lab')===window.savedLab && window.savedLab.lab.id===window.savedProject")
        assert cards.evaluate('e=>e.scrollTop') == saved_top

        # The named return and Escape both close only the tree, including while searching.
        search.fill('Schnittholz')
        for close in ('list', 'escape'):
            act(lab, 'labView:tree').click()
            if close == 'list':
                act(tree, 'labView:list').click()
            else:
                page.keyboard.press('Escape')
            assert not tree.count() and lab.is_visible() and search.input_value() == 'Schnittholz'

        # Back from the tree also dismisses its detached project and reveals the original search.
        page.set_viewport_size({'width': 820, 'height': 850})
        page.wait_for_function('camera.width===innerWidth')
        search.fill('e')
        act(lab, 'labFilter:goods').click()
        offset = cards.evaluate('el=>{el.scrollTop=95;return el.scrollTop}')
        assert offset > 0
        act(lab, 'labView:tree').click()
        act(tree, 'labView:detach').click()
        assert page.locator('#win-labSheet').is_visible()
        act(tree, 'labView:list').click()
        assert lab.is_visible() and js('panels.lastElementChild===window.savedLab')
        assert not tree.count() and not page.locator('#win-labSheet').count()
        assert search.input_value() == 'e' and act(lab, 'labFilter:goods').get_attribute('aria-pressed') == 'true'
        assert cards.evaluate('el=>el.scrollTop') == offset
        page.set_viewport_size({'width': 1366, 'height': 850})
        page.wait_for_function('camera.width===innerWidth')
        search.fill('')
        act(cards, 'labClear').click()
        act(cards, 'labPick:1').click()

        # Use the actual paged register. It must include the process IDs and all later products exactly once.
        ids = []
        while True:
            ids.extend(cards.locator('.tech').evaluate_all("buttons=>buttons.map(b=>+b.dataset.action.split(':')[1])"))
            next_page = act(cards, 'labPage:1')
            if next_page.is_disabled():
                break
            next_page.click()
        assert sorted(ids) == list(range(80)), ids

        # Independently derive both ends of each arrow from the prerequisites the lab enforces.
        assert js("""()=>{
            const root=document.createElement('section')
            const errors=[]
            for(const [id] of techniques.entries()) {
                const expected=techniques.flatMap((_,i)=>requirements(i).includes(id)?[[id,i]]:[])
                expected.unshift(...requirements(id).map(parent=>[parent,id]))
                root.innerHTML=labDetail(state,labBook(id))
                const shown=[...root.querySelectorAll('[data-from][data-to]')].map(e=>[+e.dataset.from,+e.dataset.to])
                if(JSON.stringify(expected)!==JSON.stringify(shown)) errors.push(id)
                const start=root.querySelector('[data-action="research:'+id+'"]')
                if(!start||start.disabled!==!!techIssue(state,id)) errors.push(id)
                const product=techProduct(id)
                if(product!=null&&!root.querySelector('[data-action="catalog:'+product+'"]')) errors.push(id)
            }
            return errors
        }""") == []

        # The public offer links to the lab. Only someone with access can inspect a separate rival project.
        assert js("""()=>{
            const s=structuredClone(state)
            const p=allPlants(s).find(p=>p.open&&!p.owned&&siteFor(p).product!=null)
            const project=siteFor(p).product===61?60:61
            p.rival={...p.rival,study:{product:project,until:7,copied:true}}
            const prior=diplomacyId
            diplomacyId=p.id
            const street=rivalPanel(s,p)
            p.rival.intelUntil=s.month+1
            const inside=rivalPanel(s,p)
            diplomacyId=prior
            return street.includes('readTech:'+productTech(siteFor(p).product)+'"')&&
              !street.includes('Fremde Pläne')&&inside.includes('readTech:'+productTech(project)+'"')
        }""")
        assert js("""finishTypes.every(type=>{
            const text=machineUpgrades(state,{type})
            return text.includes('upgradePath:11')&&finishFamilies[type.slice(7)].products.every(k=>
                text.includes('readTech:'+productTech(k)+'"')||text.includes('catalog:'+k+'"'))
        })""")
        assert js("""[['cart',14],['pack',9],['lift',10]].every(([stage,id])=>
            pressureActions(state,{reason:'',stage}).includes('upgradePath:'+id))""")

        # Hover, keyboard focus and a deliberate pin all show the same project without spending.
        controls.locator('[name=sector]').select_option('road')
        controls.locator('[name=period]').select_option('1950')
        search.fill('Autos')
        car = act(cards, 'labPick:22')
        car.hover()
        assert 'Fahrzeugmontage' in lab.locator('.lab-preview').inner_text()
        page.mouse.move(2, 2)
        car.focus()
        assert 'Fahrzeugmontage' in lab.locator('.lab-preview').inner_text()
        car.press('Enter')
        assert 'Fahrzeugmontage' in sheet.inner_text()
        assert act(sheet, 'research:22').is_disabled()
        assert sheet.locator('.lab-edge.required[data-to]').count() == 2
        assert sheet.locator('.lab-edge.direct').count() >= 1
        assert sheet.locator('.lab-edge.later').count() >= 1
        picture('cars')
        act(sheet, 'labPick:21').click()
        assert 'Motorräder' in sheet.locator('.lab-project').inner_text()
        assert search.input_value() == 'Autos'
        act(sheet, 'labPick:22').click()
        target = act(sheet, 'catalog:12').first
        target.scroll_into_view_if_needed()
        offset = sheet.evaluate("node=>node.scrollTop")
        target.click()
        assert js("catalogId===12")
        act(page.locator('#win-catalog'), 'returnProduct').first.click()
        assert search.input_value() == 'Autos' and controls.locator('[name=sector]').input_value() == 'road'
        assert controls.locator('[name=period]').input_value() == '1950'
        assert js("$('#win-lab').lab.id===22")
        assert abs(sheet.evaluate("node=>node.scrollTop") - offset) <= 1
        act(cards, 'labClear').click()
        for key in ('fits', 'goods', 'eco', 'process', 'goal', 'all', 'now'):
            control = act(lab, 'labFilter:' + key)
            control.click()
            assert control.get_attribute('aria-pressed') == 'true'
        assert js("""[...document.querySelectorAll('#win-lab .tech')].every(b=>
            !techIssue(state,+b.dataset.action.split(':')[1]))""")
        assert js("state.money") == cash and js("!state.research && overlay==='Keine' && !speed")
        assert js("[...document.querySelectorAll('#win-lab button')].every(b=>buttonHelp(b))")

        # A tap selects a project on a small screen, including future projects. Search in each locale.
        page.set_viewport_size({'width': 360, 'height': 740})
        act(cards, 'labClear').tap()
        for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
            select_language(page, lang)
            check_routes()
            search.fill(js('tr(products[10].name)'))
            act(cards, 'labPick:20').tap()
            assert sheet.is_visible() and act(sheet, 'research:20').is_disabled()
            assert js("""['.content','.lab-sheet'].every(sel=>{
                const el=$('#win-lab '+sel)
                return el.scrollWidth<=el.clientWidth+1
            })"""), lang
            if lang == 'ja':
                picture('phone')
            act(sheet, 'labList').tap()
            assert search.input_value() == js('tr(products[10].name)')

        # A tapped branch uses its own detail sheet. Returning keeps the mobile search.
        act(lab, 'labView:tree').tap()
        act(tree, 'labZoom:in').tap()
        branch = act(tree.locator('.lab-drawing'), 'labPick:22')
        branch.scroll_into_view_if_needed()
        position = 'v=>[v.scrollLeft,v.scrollTop,v.book.scale]'
        before = view.evaluate(position)
        branch.tap()
        project = page.locator('#win-labSheet')
        assert project.evaluate('w=>panels.lastElementChild===w') and project.locator('.lab-sheet').is_visible()
        assert 'Fahrzeugmontage' in project.locator('.lab-sheet').inner_text()
        assert js('state.money') == cash and js('!state.research')
        act(project, 'close').tap()
        assert view.is_visible() and view.evaluate(position) == before
        act(tree, 'close').tap()
        assert not tree.count() and lab.is_visible() and search.input_value() == js('tr(products[10].name)')

        # Only the named, priced order starts a project. No click on a requirement may pay for it.
        act(cards, 'labPick:20').tap()
        assert 'Anstelle des Rohstoffs' in sheet.inner_text()
        act(sheet, 'labPick:19').tap()
        assert js('state.money') == cash and js('!state.research')
        act(sheet, 'research:19').tap()
        assert js('state.research.id===19 && state.money===foundingCash-65 && !speed')
        assert act(sheet, 'research:19').is_disabled()
        assert lab.locator('.treeIntro .meter').is_visible()
        check_goal(page)
        check_machine_list(page, engine)
        check_installation_preview(page)
        check_cart_research(page, True)

        # Firefox touch emulation turns mouse presses into click-only events. Use a real mouse context for the canvas.
        desktop = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 810})
        desktop.on('pageerror', lambda e: errors.append(str(e)))
        desktop.goto(game, timeout=30000)
        found_workshop(desktop)
        desktop.set_default_timeout(6000)
        check_cart_research(desktop, False)
        assert not errors, errors[:2]
        print(engine.name, 'all 80 research projects, dependencies, pinning and translated touch navigation OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
