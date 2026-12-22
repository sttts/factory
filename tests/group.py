"""Visit an acquisition target, handle a local spending exception and return to the same bid."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
from founding import acknowledge_party, department, found_company, found_workshop


def check(browser, width, height):
    mobile = width < 800
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
    found_company(page)
    js = page.evaluate

    def choose(panel, command):
        target = page.locator(f'#win-{panel} [data-action="{command}"]').first
        if mobile:
            target.tap()
        else:
            target.focus()
            page.keyboard.press('Enter')
        assert not errors, errors[:2]

    js("""()=>{
        setSpeed(0)
        hintBook.off=true
        hideHint()
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.money=100000
        for(const id of [1,4,5,7]) tradeShares(s,plantAt(s,id),51)
        const p=plantAt(s,7)
        p.stock.fill(0)
        appointExecutive(s,7,'buying',1)
        const unit=managementUnit(s,7)
        unit.modes.buying=2
        unit.policy.price=20
        showSite(0)
        camera.u+=40
        updateUI(true)
    }""")
    before = js('serialize(state)')
    home = js('cameraPosition()')
    acknowledge_party(page, touch=mobile)
    page.locator('[data-tool=region]').click()
    choose('region', 'panel:groupDesk')
    board = page.locator('#win-groupDesk')
    assert board.locator('.work-totals').count() == 5
    assert board.locator('[data-action="supplyRoute:4"]').count() == 1
    assert board.locator('[data-action="panel:order"]').count() == 1
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{setLanguage(code);updateUI(true)}', code)
        for tab in ('bids','strategy','sites'):
            choose('groupDesk', 'groupView:'+tab)
            assert board.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (code, tab)
            missing = board.locator('button').evaluate_all("bs=>bs.filter(b=>!buttonHelp(b)).map(b=>b.outerHTML)")
            assert not missing, missing[:2]
    board.screenshot(path=Path(gettempdir()) / f'group-{width}.png')
    assert js('serialize(state)') == before

    # Keep the same report and scroll position while locating and managing an acquired plant.
    show = board.locator('[data-action="locate:7"]')
    show.scroll_into_view_if_needed()
    content = board.locator('.content')
    top = content.evaluate('el=>el.scrollTop')
    report = board.element_handle()
    (show.tap if mobile else show.click)()
    page.wait_for_function('!sceneDirty')
    assert report.evaluate('el=>el===panels.lastElementChild') and not page.locator('#win-plant').count()
    assert content.evaluate('el=>el.scrollTop') == top
    assert js("""()=>{
        const [x,y]=worksOrigin(7),[u,v]=iso(x+5,y+6)
        const box=world.getBoundingClientRect()
        return document.elementFromPoint(box.left+camera.x+u*camera.scale,box.top+camera.y+v*camera.scale)===world
    }""")
    board.locator('[data-action="manageSite:7"]').scroll_into_view_if_needed()
    top = content.evaluate('el=>el.scrollTop')
    choose('groupDesk', 'manageSite:7')
    assert js('deskUnit===7')
    choose('management', 'resumeDesk')
    assert report.evaluate('el=>el===panels.lastElementChild')
    assert content.evaluate('el=>el.scrollTop') == top

    choose('groupDesk','supplyRoute:4')
    assert js('fromSite===4 && toSite===5 && shippingMaterial===10 && !state.network.trips.length')
    choose('fleet','close')
    choose('groupDesk','groupView:bids')
    assert 'Rest bei 51 %' in board.inner_text()
    choose('groupDesk','visit:2')
    choose('plant','adjust:10')
    bid = js('offerValue')
    js('camera.u+=46;camera.v-=14;updateUI(true)')
    away = js('cameraPosition()')
    page.locator('#notifications [data-panel=management]').first.click()
    choose('management','authorize:'+js("decisionKey(executiveProposal(state,7,'buying'))"))
    choose('management','resumeDesk')
    assert js("offerValue") == bid and js("panels.lastElementChild.id==='win-plant'")
    assert away == js('cameraPosition()')
    assert js("plantAt(state,7).stock[12]===5 && !executiveExceptions(state).length")
    js("openPanel('groupDesk')")
    choose('groupDesk','locate:0')
    assert home == js('cameraPosition()'), (home, js('cameraPosition()'))
    js("openPanel('groupDesk','bids')")
    choose('groupDesk','visit:2')
    assert away == js('cameraPosition()')
    assert not errors, errors[:3]
    page.close()


def check_atlas(browser, width, height):
    mobile = width < 800
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
    page.set_default_timeout(10000)
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
    found_workshop(page)
    js = page.evaluate
    js("setHints('off');updateUI(true)")

    def activate(target):
        (target.tap if mobile else target.click)()

    def command(panel, action):
        return page.locator(f'#win-{panel} [data-action="{action}"]').first

    # On a short landscape screen the market fills the entire play area.
    if height > 500:
        department(page, 'market', touch=mobile)
        search = page.locator('#win-market input[type=search]')
        search.fill('Blech')
        if mobile:
            # Pull the wider report below the tools without closing the filtered market.
            market = page.locator('#win-market')
            title = market.locator('.title > span')
            title.drag_to(market, target_position={'x': 100, 'y': page.locator('#tools').bounding_box()['height'] + 45})
            assert market.bounding_box()['y'] > page.locator('[data-tool=region]').bounding_box()['y']
    activate(page.locator('[data-tool=region]'))
    atlas = page.locator('#win-region').element_handle()
    activate(command('region', 'panel:groupDesk'))
    atlas_top = atlas.evaluate("el=>el.querySelector('.content').scrollTop")
    activate(command('groupDesk', 'groupView:bids'))
    report = page.locator('#win-groupDesk').element_handle()
    negotiate = command('groupDesk', 'visit:7')
    negotiate.scroll_into_view_if_needed()
    top = report.evaluate("el=>el.querySelector('.content').scrollTop")
    position = js("cameraPosition()")
    activate(negotiate)
    assert not page.locator('#win-plant .desk-nav').count()
    offer = command('plant', 'adjust:10')
    assert offer.evaluate("""el=>{
        const r=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    }""")
    activate(offer)
    activate(command('plant', 'returnAtlas'))
    assert report.evaluate("el=>el===panels.lastElementChild && el.groupPage==='bids'")
    assert top == report.evaluate("el=>el.querySelector('.content').scrollTop")
    assert js("cameraPosition()") == position
    assert not command('groupDesk', 'back').count()
    activate(command('groupDesk', 'close'))
    assert atlas.evaluate("el=>el===panels.lastElementChild")
    assert atlas_top == atlas.evaluate("el=>el.querySelector('.content').scrollTop")

    # Closing a stake preview returns to the same part of the list and keeps other open windows.
    shares = command('region', 'stakeAt:7')
    shares.scroll_into_view_if_needed()
    top = atlas.evaluate("el=>el.querySelector('.content').scrollTop")
    activate(shares)
    activate(command('plant', 'close'))
    assert atlas.evaluate("el=>el===panels.lastElementChild")
    assert top == atlas.evaluate("el=>el.querySelector('.content').scrollTop")
    assert js("cameraPosition()") == position
    activate(command('region', 'close'))
    if height > 500:
        assert search.is_visible() and search.input_value() == 'Blech'
    assert js("state.money===foundingCash&&!speed&&!toolView")
    page.close()


def check_works(browser, mobile):
    size = {'width': 360, 'height': 780} if mobile else {'width': 1366, 'height': 768}
    page = browser.new_page(viewport=size, locale='de-DE', has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
    found_company(page, touch=mobile)
    js = page.evaluate

    def click(selector):
        target = page.locator(selector)
        (target.tap if mobile else target.click)()

    # A plot, a building site or a minority stake must not replace the ordinary Home button.
    js("""()=>{
        setSpeed(0)
        hideHint()
        hintBook=newHints(1)
        state=startShift(state.identity,0,112350)
        state.money=100000
        window.originalLab=$('[data-deal=lab]')
        camera.u+=40
        updateUI(true)
    }""")
    click('#center')
    assert js('camera.u===0 && worksMenu.hidden')
    assert js("""['#minus','.zoom [data-panel=shortcuts]'].every(selector=>
        getComputedStyle($(selector)).background===getComputedStyle($('#plus')).background)""")
    if mobile:
        assert js('bidForLand(state,105) && buildBranch(state,105,0)')
    else:
        js('tradeShares(state,plantAt(state,4),50)')
        assert js('holding(plantAt(state,4))===50')
    js('updateUI(true)')
    assert js("!worksHome.hasAttribute('aria-haspopup') && !hintBook.seen.includes('event:works')")
    if mobile:
        js('state.month=state.network.land[105].plan.opening;state.time=state.month*MONTH;holidayDelivery(state);openBranches(state)')
    else:
        js('tradeShares(state,plantAt(state,4),1)')
    js('updateUI(true)')
    acknowledge_party(page, touch=mobile)
    page.locator('#coach[data-topic="event:works"]').wait_for()
    assert js("coach.anchor===worksHome && coach.getBoundingClientRect().right<=innerWidth")
    click('#coach [data-hint=next]')

    # A stopped plant outranks a low stock warning. An active site never reports itself on Home.
    js("""()=>{
        const s=state
        for(const id of [4,5]) {
            const p=plantAt(s,id)
            if(!p.owned) tradeShares(s,p,51)
            p.sourceLocal=false
            p.stock[siteFor(p).material]=5-id
        }
        updateUI(true)
    }""")
    acknowledge_party(page, touch=mobile)
    assert js("coach.tip?.key!=='event:works' && worksHome.dataset.danger==='alert'")
    assert js("reducedDeals.matches || worksHome.classList.contains('works-flash')")
    assert js("""()=>{
        const hop=$('.works-hop'),home=worksHome.getBoundingClientRect()
        if(reducedDeals.matches) return !hop
        if(!hop || hop.dataset.remote!=='5' || getComputedStyle(hop).pointerEvents!=='none') return false
        if(getComputedStyle(hop.querySelector('.bang')).display!=='none'||
           getComputedStyle(worksHome.querySelector('.bang')).display==='none') return false
        const plant=plantAt(state,5),site=siteFor(plant)
        const lens=hop.getAnimations()[0]
        lens.pause()
        lens.currentTime=900
        const box=hop.getBoundingClientRect()
        if(box.left<0||box.right>innerWidth||box.top<0||box.bottom>=home.top) return false
        if(!hop.textContent.includes(tr(site.name))||!hop.textContent.includes('Material fehlt')||
            hop.querySelector('img')?.outerHTML!==sampleImage(site.material,true)) return false

        // The image in the lens moves. The actual house must stay at the centre throughout all three flashes.
        const flashes=worksHome.getAnimations({subtree:true})
        const alarm=flashes.find(a=>a.animationName==='works-alarm')
        if(!alarm || alarm.effect.getTiming().iterations!==3) return false
        for(const ms of [0,190,420,810,1560,2000]) {
            for(const a of flashes){a.pause();a.currentTime=ms}
            const icon=worksHome.querySelector('svg').getBoundingClientRect()
            if(Math.abs(icon.left+icon.right-home.left-home.right)>1||
               Math.abs(icon.top+icon.bottom-home.top-home.bottom)>1) return false
        }
        for(const a of flashes) a.play()
        updateUI(true)
        return hop===$('.works-hop') && worksMenu.target===5
    }""")
    click('#center')
    assert not page.locator('.works-hop').count()
    assert js("""(()=>{
        const rect=worksMenu.getBoundingClientRect(),home=worksHome.getBoundingClientRect()
        return rect.right<=innerWidth && rect.top>=0 && rect.bottom<innerHeight &&
            (innerWidth<760?rect.left>home.right:rect.bottom<home.top)
    })()""")
    assert js("""$('[data-works="5"]').dataset.danger==='alert' && $('[data-works="4"]').dataset.danger==='watch'""")
    before = js('serialize(state)')
    click('[data-works="5"]')
    page.wait_for_function('!worksPan')
    assert js('serialize(state)') == before
    if mobile:
        # The building clock crossed the original supply deadline. Filling the home store clears that warning.
        assert js("worksHome.dataset.danger==='alert' && worksMenu.warnings.get(0).text==='Lieferlücke'")
        js('state.stock[0]=120;state.purchase=null;updateUI(true)')
    assert js("worksMenu.hidden && worksId===5 && worksHome.dataset.danger==='watch'")
    assert js("originalLab===$('[data-deal=lab]') && $('[data-deal=worksRun]').danger==='alert' && !$('#counter')")
    assert js("Math.abs(worksBounds(5,siteFor(plantAt(state,5))).u-camera.u)*camera.scale<camera.width/4")
    click('[data-deal=worksRun]')
    assert js("siteIndex===5 && !!$('#win-plant')")
    click('#win-plant .title [data-action=close]')
    assert js("decodeSave(snapshot()).session.worksId===5 && saveLocal('resume')")
    page.reload(timeout=30000)
    page.wait_for_function('hasControl && worksId===5')
    assert js("!worksHome.classList.contains('works-flash')&&!$('.works-hop')")
    assert js("hintBook.seen.includes('event:works') && coach.tip?.key!=='event:works'")
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function('reducedDeals.matches')
    if mobile:
        click('#center')
        click('[data-works="0"]')
    else:
        page.locator('#center').focus()
        page.keyboard.press('ArrowUp')
        assert js("document.activeElement.dataset.works==='5'")
        page.keyboard.press('ArrowDown')
        page.keyboard.press('Enter')
    assert js("!worksId && !worksPan && worksMenu.hidden && $('#counter') && supplierMenu.trigger.isConnected")
    assert js("!worksArrival.hidden && worksArrival.innerText==='Stammwerk'")
    assert not errors, errors[:2]
    page.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        check(browser, 1366, 768)
        check(browser, 390, 844)
        for width, height in ((1366, 820), (390, 844), (568, 320)):
            check_atlas(browser, width, height)
        check_works(browser, False)
        check_works(browser, True)
        print('Group desk, management interruptions and map views OK')
