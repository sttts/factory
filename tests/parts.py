"""Follow employee advice to a priced production route, a real machine and a reversible plan."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_workshop


def check(browser, width, height, touch):
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=60000)
    found_workshop(page)
    js = page.evaluate

    def choose(target):
        target.tap() if touch else target.click()

    def action(win, key):
        choose(win.locator(f'[data-action="{key}"]:visible'))

    # The supplier selected for the next order is not the supplier of the arriving truck.
    js("""()=> {
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.vendor=2
        s.presses.forEach(p=>p.state='Material fehlt')
        s.stock[0]=0
        s.feeder.qty=0
        const issue=briefingTopics(s).find(t=>t.kind==='delivery')
        s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:issue.key,phase:'talk',start:s.time,serial:3}}
        updateUI(true)
    }""")
    office = page.locator('#win-briefing')
    assert 'Meyer & Söhne' in office.inner_text() and 'Eil & Teuer' not in office.inner_text()
    action(office, 'briefing:advice')
    assert 'Weißblech' in office.inner_text() and 'Meyer & Söhne' in office.inner_text()
    action(office, 'briefing:open')
    assert page.locator('#win-market').is_visible()
    assert 'Meyer & Söhne' in office.inner_text()
    action(office, 'briefing:thanks')

    # A former metal shop owns a press and a welder. Only the press supplies fittings for this recipe.
    assert js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        const s=state=startShift(state.identity,1)
        const id=products.findIndex(p=>p.name==='Kleiderschränke')
        s.skills.push(9,10,23,id)
        s.money=650
        s.purchase=null
        s.materials[9]=1.44
        s.product=s.job.product=id
        s.job.qty=80
        const asset=footprint(finishType(id),1,8,0)
        s.objects.push(commissionAsset(s,{...asset,age:0,health:100}))
        startStations(s,true)
        s.network.buyParts=true
        s.network.parts.stamp=35
        s.network.parts.join=6
        s.partLoads=[]
        const issue=briefingTopics(s).find(t=>t.kind==='make')
        if(!issue) throw Error('Missing proposal')
        s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:issue.key,phase:'talk',start:s.time,serial:3}}
        updateUI(true)
        return [id,issue.key,partsCost(s,id,0),s.objects.map(o=>o.type)]
    }""") == [24, 'make-plane', 2.1, ['stamp', 'join', 'finish-furniture']]
    assert all(word in office.inner_text() for word in ('Großhandel', 'Möbelzuschnitte', 'Kleiderschränke', '2,10'))
    action(office, 'briefing:advice')
    quote = office.locator('.make-quote')
    assert all(word in quote.inner_text() for word in ('Gattersäge', 'Hobelmaschine', '240 M', 'Rentabel ab'))
    choose(quote.locator('summary'))
    assert 'Löhne' in quote.inner_text() and '80 Stück' in quote.inner_text()
    action(office, 'briefing:open')
    win = page.locator('#win-parts')
    content = win.locator('.content')
    assert win.locator('.part-focus').get_attribute('data-output') == 'plane'
    assert 'Greta Berg' in win.locator('.part-note').inner_text()
    assert '★' not in content.inner_text() and 'Scharniere und Griffe' in content.inner_text()
    assert content.locator('[data-stage-part]').evaluate_all('els=>els.map(e=>e.dataset.stagePart)') == ['saw', 'plane', 'stamp']
    assert content.locator('canvas').evaluate_all("""els=>els.length===3&&els.every(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(n=>n))""")
    assert content.evaluate("""el=>el.querySelector('.part-next button').getBoundingClientRect().bottom
        <=el.getBoundingClientRect().bottom""")
    assert not win.locator('[data-action="construct:stamp"]').is_visible()
    machine = win.locator('[data-stage-part=stamp]')
    assert all(word in machine.inner_text() for word in ('Vorhanden', '35', 'Auslastung', 'Zustand'))

    # Looking at a machine must preserve the open comparison and leave the machine visible.
    choose(machine.locator('summary'))
    assert machine.locator('[data-action="construct:stamp"]').is_visible()
    spot = machine.locator('[data-action^="partSpot:"]')
    spot.scroll_into_view_if_needed()
    top = content.evaluate('el=>el.scrollTop')
    choose(spot)

    # Map focus changes the centre immediately. The next frame projects it to screen coordinates.
    page.wait_for_function('!sceneDirty')
    assert abs(content.evaluate('el=>el.scrollTop') - top) < 2
    assert machine.locator('details').evaluate('el=>el.open')
    assert js("""()=>{
        const [u,v]=iso(...equipmentPoint(state.objects[0]))
        const r=world.getBoundingClientRect()
        return document.elementFromPoint(r.left+camera.x+u*camera.scale,r.top+camera.y+v*camera.scale)===world
    }""")
    choose(machine.locator('[data-action^="locateTool:stamp-"]'))
    assert js("selected.type==='stamp'")
    action(page.locator('#win-object'), 'returnProduct')
    assert machine.locator('details').evaluate('el=>el.open')
    action(win, 'component:plane')
    action(page.locator('#win-component'), 'returnProduct')
    assert win.locator('.part-focus').get_attribute('data-output') == 'plane'

    # Language changes retain the selected product and fit a narrow desktop or touch window.
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{languageChoice=code;updateLanguage();updateUI(true)}', code)
        assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
        if code == 'en':
            assert 'Furniture blanks' in win.locator('.part-note').inner_text()
            assert 'Installed' in machine.inner_text()

    action(win, 'construct:saw')
    assert js("!!floorPlan && building==='saw' && !count(state,'saw') && state.money===650")
    if touch:
        choose(page.locator('#cancelBuild'))
    if js('floorPlan.folded'):
        choose(page.locator('#planner [data-edit=fold]'))
    choose(page.locator('#planner [data-edit=discard]'))
    assert win.locator('.part-focus').is_visible()
    action(office, 'briefing:thanks')
    assert js("state.briefings.current.phase==='return' && !count(state,'saw') && state.money===650")
    assert not errors, errors
    page.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, 1366, 810, False)
    check(browser, 375, 667, True)
