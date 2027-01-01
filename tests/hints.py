"""First-use speech bubbles follow the active company, window and device."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import department, found_company, found_workshop, playback, press, select_language


game = Path(__file__).resolve().parents[1] / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check_gantry(page, touch):
    page.evaluate("""()=>{
        let s=state=startShift(state.identity,0,112350)
        s.money=10000
        s.network.upgrades.push(10)
        Object.assign(s.applicants[0],{job:"Versand",trait:0,ability:2})
        hire(s,0)
        sharedBreaks(s,false)
        updateUI(true)
    }""")
    cash = page.evaluate('state.money')
    press(page.locator('#planToggle'), touch=touch)
    if not page.evaluate('floorPlan.catalogue'):
        press(page.locator('#catalogue [data-edit=palette]'), touch=touch)
    press(page.locator('#catalogue [data-category=cargo]'), touch=touch)
    press(page.locator('#catalogue [data-plan=crane]'), touch=touch)

    # A click in the driveway must fail. The centre of the last roller takes the whole beam.
    for row, cost in [(10.5, 0), (9.5, 450)]:
        x, y = page.evaluate("""row=>{
            const [u,v]=iso(10.5,row),r=world.getBoundingClientRect()
            return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
        }""", row)
        (page.touchscreen.tap if touch else page.mouse.click)(x, y)
        assert page.evaluate('floorPlan.result.cost') == cost
    press(page.locator('#planner [data-edit=order]'), touch=touch)
    assert page.evaluate('!floorPlan && state.money') == cash - 450

    # Resume in each phase and check the actual truck handoff with the forklift at rest.
    result = page.evaluate("""()=>{
        let s=state,start
        const seen=new Set(),positions=new Set()
        for(let i=0;i<10000;i++){
            tick(s,step/secondsPerDay,false)
            if(s.lift.progress) positions.add(liftPosition(s).x)
            const phase=s.lift.rolling?'roll':onHook(s)?'hook':s.lift.hoist
            if(phase&&!seen.has(phase)){
                if(phase==='direct') start=i
                state=s=deserialize(serialize(s))
                seen.add(phase)
                render(s)
            }
            if(s.delivered) return [s.delivered,[...seen],positions.size,(i-start+1)*step]
        }
    }""")
    assert result == [6, ['roll', 'direct', 'hook'], 1, 1.8], result


def check_build_help(browser, touch):
    page = browser.new_page(viewport={'width': 390 if touch else 1100, 'height': 750}, locale='de-DE', has_touch=touch)
    page.goto(game.as_uri(), timeout=30000)
    found_workshop(page)
    page.evaluate("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        state.money=10000
        state.network.upgrades.push(9,10,11)
        updateUI(true)
    }""")
    if touch:
        # Wider font metrics must not push the illustrated note over the tile it explains.
        page.add_style_tag(content='#buttonHelp:has(> figure[data-part=buffer]) { letter-spacing:1.5px }')
    key = page.locator('#planner [data-hint=recall]').first
    artwork = 'el=>[getComputedStyle(el).backgroundImage,el.innerText,el.style.cssText]'

    def preview_part(kind):
        tile = page.locator(f'#catalogue [data-plan={kind}]')
        previous = page.evaluate('building')
        if touch:
            tile.evaluate("b=>b.scrollIntoView({block:'center'})")
            tile.tap(trial=True)
            box = tile.bounding_box()
            point = dict(pointerType='touch', clientX=box['x']+box['width']/2, clientY=box['y']+box['height']/2)
            # A short screen scrolls the catalogue. Start on the header and slide in to inspect.
            origin = page.locator('#gameMenu') if page.viewport_size['height'] <= 640 else tile
            start = origin.bounding_box()
            origin.dispatch_event('pointerdown', dict(pointerType='touch', isPrimary=True,
                                                     clientX=start['x']+start['width']/2, clientY=start['y']+start['height']/2))
            if origin is not tile:
                origin.dispatch_event('pointermove', point)
        else:
            tile.hover()
        preview = page.locator(f'#buttonHelp figure[data-part={kind}]')
        preview.wait_for()
        assert page.evaluate('building') == previous and page.locator('#coach').is_hidden()
        assert preview.evaluate("""el=>{
            const r=el.parentElement.getBoundingClientRect()
            const photo=el.getBoundingClientRect(),caption=el.firstElementChild.getBoundingClientRect()
            const tile=hint.button.getBoundingClientRect()
            return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
              (r.right<=tile.left || r.left>=tile.right || r.bottom<=tile.top || r.top>=tile.bottom) &&
              caption.top>=photo.top+el.clientTop && caption.bottom<=photo.bottom-el.clientTop
        }"""), (kind, page.viewport_size)
        if kind == 'dock':
            note = page.locator('#buttonHelp').inner_text()
            assert '3,5' in note and '60 M' in note and '5 M' in note, note
        if kind == 'crane':
            note = page.locator('#buttonHelp').inner_text()
            assert '3 × 1' in note and 'letzte Rolle' in note and 'ohne Stapler' in note, note
        shown = preview.evaluate(artwork)
        if touch:
            origin.dispatch_event('pointerup', point)
            assert preview.is_hidden()
        return tile, preview, shown

    press(page.locator('#planToggle'), touch=touch)
    for kind in ['crane', 'dock', 'buffer', 'path', 'conveyor', 'store', 'spares']:
        # Inspect the tile before selecting it. The preview must not switch tools or start a build.
        if not page.evaluate('floorPlan.catalogue'):
            press(page.locator('#catalogue [data-edit=palette]'), touch=touch)
        group = 'ways' if kind == 'path' else 'cargo'
        press(page.locator(f'#catalogue [data-category={group}]'), touch=touch)
        tile, preview, shown = preview_part(kind)
        press(tile, touch=touch)
        preview.wait_for(state='detached')
        if kind == 'buffer':
            menu = page.locator('#rackPortMenu')
            assert menu.locator('button').all_inner_texts() == ['Eingang', 'Ausgang']
            press(menu.locator('[data-port=in]'), touch=touch)
        image = page.locator(f'#coach figure[data-part={kind}]')
        if not touch and kind == 'crane':
            key.hover()
            image.wait_for()
            page.mouse.move(10, 160)
            image.wait_for(state='hidden')
        (key.tap if touch else key.click)()
        image.wait_for()
        assert image.evaluate(artwork) == shown, kind
        assert image.evaluate("""async el=>{
            const image=new Image()
            image.src=getComputedStyle(el).backgroundImage.slice(5,-2)
            await image.decode()
            return image.naturalWidth===580 && image.naturalHeight===300 && !!el.innerText
        }"""), kind
        close = page.locator('#coach .dismiss')
        (close.tap if touch else close.click)()
        assert page.evaluate("type=>building===type&&!floorPlan.history.length&&state.money===10000", kind)

    # Rotate a short phone with a locked part. Keep the Italian caption inside its screenshot.
    if touch:
        page.evaluate("""()=>{
            closePlanner(false)
            state.month=180
            state.time=state.month*MONTH+1
            state.network.upgrades=state.network.upgrades.filter(t=>t!==buildTech('spares'))
            setLanguage('it')
        }""")
        page.locator('#planToggle').tap()
        page.locator('#catalogue [data-category=cargo]').tap()
        for width, height, kind in [(390, 640, 'buffer'), (480, 320, 'spares')]:
            page.set_viewport_size(dict(width=width, height=height))
            page.wait_for_function('camera.width===innerWidth && camera.height===world.getBoundingClientRect().height')
            tile, _, caption = preview_part(kind)
        assert caption[1] == 'Manutenzione' and tile.get_attribute('data-prerequisite') == 'lab'
        tile.tap()
        page.locator('#win-lab [data-action=close]').tap()
        assert page.evaluate('floorPlan.result.empty && !building && state.money===10000')
        page.set_viewport_size(dict(width=390, height=750))
    page.evaluate("()=>{closePlanner(false);setLanguage('de')}")
    check_gantry(page, touch)
    page.close()


def check_priorities(browser):
    """Use touch on the same live desk before and after rotating the phone."""
    page = browser.new_page(viewport={'width': 568, 'height': 320}, locale='de-DE', has_touch=True)
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto(game.as_uri(), timeout=30000)
    js = page.evaluate
    found_workshop(page)
    star = page.locator('#guide')
    guide = page.locator('#win-guide')
    primary = guide.locator('.primary-action')
    hints = page.locator('#coach')
    shelf = page.locator('#notifications')
    patent = page.locator('#win-patents')
    later = patent.locator('.invention [data-action=close]')

    def visible_action(target):
        # Playwright's tap scrolls first. Test the actual hit target before moving anything.
        return target.evaluate("""b=>{
            const c=b.closest('.content'),box=c.getBoundingClientRect(),r=b.getBoundingClientRect()
            return !b.disabled && c.scrollWidth<=c.clientWidth+1 && r.top>=box.top && r.bottom<=box.bottom &&
              b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
        }""")

    # A player can inspect the press or follow the lorry without dismissing the introduction.
    page.locator('#coach[data-topic="tour:0"]').wait_for()
    press = js("""()=>{
        const h=hits.find(item=>item.id==='press0'),r=world.getBoundingClientRect()
        return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
    }""")
    assert js('([x,y])=>document.elementFromPoint(x,y)===world', press)
    page.touchscreen.tap(*press)
    page.locator('#win-press0 .title [data-action=close]').tap()
    star.tap()
    assert visible_action(primary) and primary.get_attribute('data-action') == 'followGoal:order-1'
    location = guide.locator('[data-action="followGoal:truck"]').first
    assert visible_action(location)
    assert not guide.locator('[data-action=compareDoor]').count()
    location.tap()
    js('for(let i=0;i<60*7;i++) tick(state,step/secondsPerDay);updateUI(true)')
    assert visible_action(primary) and primary.get_attribute('data-action') == 'followGoal:order-1'
    location = guide.locator('[data-action="followGoal:machine"]').first
    assert visible_action(location)
    assert not guide.locator('[data-action=compareDoor]').count()
    location.tap()
    js('for(let i=0;i<60*15;i++) tick(state,step/secondsPerDay);updateUI(true)')
    assert js('state.cart.load>0 && state.cart.stopped && !speed && state.money===foundingCash')

    # Both decisions and the cart shortcut must fit after the camera focuses on the press.
    languages = ('en', 'fr', 'es', 'it', 'ja', 'zh', 'de')
    breaks = guide.locator('.group [data-action="panel:shift"]').first
    cart = guide.locator('.group [data-action="followGoal:cart"]').first
    for code in languages:
        js('code=>{languageChoice=code;updateLanguage()}', code)
        assert primary.get_attribute('data-action') == 'compareDoor' and visible_action(primary), code
        assert visible_action(breaks), code
        assert visible_action(cart), code

    # A patent, a ready-to-build model and an arrival share the same update. Only the file asks for action.
    js("""()=>{
        const s=state=startShift(state.identity)
        s.deliveries=1
        s.time=30
        s.network.holiday='geliefert'
        s.research={id:1,remaining:1,months:2}
        monthEnd(s)
        announce(s,'48 Einheiten Weißblech angekommen.','info','market','receipt:0')
        window.priorGuide=$('#win-guide')
        updateUI(true)
    }""")
    before = js('serialize(state)')
    for code in languages:
        js('code=>{languageChoice=code;updateLanguage()}', code)
        assert visible_action(later), code
    page.set_viewport_size({'width': 390, 'height': 844})
    assert visible_action(later) and shelf.is_hidden() and page.locator('#nextNotice').is_hidden()
    assert star.is_visible() and star.locator('span').is_hidden()
    assert hints.is_hidden() and js("!hintBook.seen.includes('panel:patents')")
    patent.locator('[data-hint=recall]').tap()
    assert hints.is_visible() and js("coach.tip.key==='panel:patents'")
    hints.locator('.dismiss').tap()
    later.tap()
    assert js("panels.lastElementChild===priorGuide && patentState(state,state.patents.cases.p1)==='idea'")
    assert js('serialize(state)') == before and star.locator('span').is_visible()
    assert shelf.locator('[data-action="prepare:1"]').is_visible() and js("inbox(state).notes.has('receipt:0')")
    guide.locator('.title [data-action=close]').tap()

    # Even a scrolled audit must leave the star clickable and be available in Help before first use.
    js("""()=>{
        audit(state,'Gewerbeaufsicht')
        for(let i=0;i<9;i++) announce(state,i+' Einheiten Weißblech angekommen.','info','market','test:'+i)
        updateUI(true)
    }""")
    page.locator('#decisionDesk [data-action="inspection:accept"]').tap()
    js('notificationShelf.scrollTop=notificationShelf.scrollHeight;placeHint()')
    assert js("notificationShelf.scrollTop>0 && coach.hidden && !hintBook.seen.includes('event:audit')")
    star.tap(timeout=2000)
    guide.locator('.title [data-action=close]').tap()
    page.locator('footer [data-panel=help]').tap()
    page.locator('#win-help [data-action^="recall:"]').filter(has_text='Gewerbeaufsicht').tap()
    assert hints.is_visible() and js("coach.tip.key==='event:audit' && coach.tip.host===$('#win-help')")
    star.tap(timeout=2000)
    assert guide.is_visible() and hints.is_hidden() and js('state.checks.length===1')
    assert not errors, errors[:2]
    page.close()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
        page.set_default_timeout(5500)
        errors = []
        page.on('pageerror', lambda error: errors.append(error.stack))
        page.goto(game.as_uri(), timeout=30000)
        js = page.evaluate
        bubble = page.locator('#coach')
        recall = '[data-hint=recall]'

        def topic(key):
            page.locator(f'#coach[data-topic="{key}"]:visible').wait_for()
            assert js("""()=>{
                const r=coach.getBoundingClientRect()
                return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1 &&
                  coach.querySelector('p').textContent && getComputedStyle(coach,'::before').clipPath!=='none' &&
                  [...coach.querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), key

        def help_action(action):
            page.locator('footer [data-panel=help]').click()
            page.locator(f'#win-help [data-action="hints:{action}"]').click()

        def close_panel(panel):
            page.locator(f'#win-{panel} [data-action=close]').first.click()

        def beside_dialog():
            page.wait_for_function("""()=>{
                const host=coach.tip.host.getBoundingClientRect()
                const r=coach.getBoundingClientRect()
                const clear=el=>{
                    const b=el.getBoundingClientRect()
                    return !b.width||b.left>=r.right||b.right<=r.left||b.top>=r.bottom||b.bottom<=r.top
                }
                return (r.left>=host.right||r.right<=host.left)&&
                  [...document.querySelectorAll('.window:not(.stowed),#notifications,#buttonHelp')].every(clear)&&
                  coach.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
            }""")

        found_company(page)
        js('setSpeed(0);updateUI(true)')
        topic('tour:0')
        assert bubble.locator('small').inner_text() == 'Bedienhilfe'
        assert 'Stern' in bubble.inner_text()
        assert all(text in bubble.inner_text() for text in js("""[state.job.name,products[state.product].name,
            modelCards.get(state.job.modelKey).model,products[state.product].material,state.presses[0].name,'24','32 M']"""))
        assert js("coach.anchor===$('#guide') && !coach.innerText.includes(' / 7')")

        # The introductory bubble leaves both rows of controls usable on a phone.
        size = page.viewport_size
        for w, h in [(390, 844), (520, 320), (320, 480)]:
            page.set_viewport_size({'width': w, 'height': h})
            page.wait_for_function("""()=>{
                const r=coach.getBoundingClientRect()
                const point=parseFloat(getComputedStyle(coach,'::before').height)
                return r.top-point+2>=$('header').getBoundingClientRect().bottom &&
                    r.left>=$('#tools').getBoundingClientRect().right && r.bottom<=$('.zoom').getBoundingClientRect().top
            }""")

        # A long translation or a wide system font may need more room than the map provides.
        large = page.add_style_tag(content='#coach p { font-size: 22px !important }')
        page.wait_for_function("""()=>{
            const info=coach.querySelector('.advice')
            const r=coach.getBoundingClientRect()
            return info.scrollHeight>info.clientHeight && getComputedStyle(info).overflowY==='auto' &&
                r.top>=document.querySelector('header').getBoundingClientRect().bottom+15 &&
                r.bottom<=document.querySelector('.zoom').getBoundingClientRect().top &&
                [...coach.querySelectorAll('.hint-actions button')].every(b=>b.getBoundingClientRect().bottom<=r.bottom)
        }""")
        large.evaluate("el=>el.remove()")
        page.set_viewport_size(size)

        # A player following the map can tap an off-site building without losing the introduction.
        js('window.homeView=cameraPosition();focusMap(...iso(...shelterDoor),3,false);updateUI(true)')
        assert bubble.is_hidden() and js('hintBook.step===0')
        js('Object.assign(camera,homeView);projectCamera();updateUI(true)')
        topic('tour:0')
        first = js('gameId')
        snapshot = js('snapshot()')

        # Opening a menu is independent of the welcome. Dismissal leaves the floor clear, even after reload.
        page.locator('#counter').click()
        topic('panel:order')
        beside_dialog()
        page.keyboard.press('Escape')
        topic('tour:0')
        page.locator('#coach [data-hint=next]').click()
        assert bubble.is_hidden() and js('hintBook.step===1')
        assert js("snapshot()") == snapshot
        js("saveLocal('resume')")
        page.reload(timeout=30000)
        page.wait_for_function('hasControl')
        assert js("hintBook.step===1 && coach.hidden")
        js('setSpeed(1)')
        playback(page, 0)
        topic('controls')
        assert '▶' in bubble.inner_text() and 'wieder' in bubble.inner_text()
        page.locator('#coach .dismiss').click()
        assert bubble.is_hidden()

        # Each panel has its own recall button. Muting tips never disables deliberate help.
        lab = page.locator('#business [data-deal=lab]')
        lab.click()
        topic('panel:lab')
        beside_dialog()
        for selector in ('#win-lab button.tech', 'header [data-panel=bank]'):
            page.locator(selector).first.hover()
            page.locator(selector+'[aria-describedby=buttonHelp]').wait_for()
            beside_dialog()
            assert js("""()=>{
                const r=helpBubble.getBoundingClientRect(),lab=$('#win-lab').getBoundingClientRect()
                return r.left>=lab.right||r.right<=lab.left
            }""")
        close_panel('lab')
        lab.click()
        assert bubble.is_hidden()
        page.locator('#win-lab '+recall).click()
        topic('panel:lab')
        page.locator('#coach .dismiss').click()
        assert bubble.is_hidden() and page.locator('#win-lab').is_visible()
        page.keyboard.press('?')
        topic('panel:lab')
        close_panel('lab')

        # Older steps of a stack must not force a tip back into the active window.
        department(page, 'bank')
        department(page, 'crew')
        topic('panel:crew')
        beside_dialog()
        close_panel('crew')
        close_panel('bank')
        help_action('off')
        page.locator('#account').click()
        assert bubble.is_hidden() and js('hintBook.off')
        page.locator('#win-account '+recall).click()
        topic('panel:account')
        beside_dialog()
        title = page.locator('#win-account .title span').bounding_box()
        page.mouse.move(title['x'] + 10, title['y'] + 10)
        page.mouse.down()
        page.mouse.move(580, 150, steps=5)
        page.mouse.up()
        beside_dialog()
        close_panel('account')
        help_action('on')
        assert not js('hintBook.off')
        assert page.locator('#win-help [data-action="hints:off"]').is_visible()
        close_panel('help')

        # First events point to the real action without placing orders or accepting terms.
        js('state.time=10;state.lastReceipt=10;state.purchase=null;state.reorderProduct=0;updateUI(true)')
        assert bubble.is_hidden()
        js('state.deliveries=1;state.network.holiday="geliefert";updateUI(true)')
        topic('event:receipt')
        assert js("coach.anchor.dataset.deal==='purchase' && state.money===foundingCash")
        page.locator('#coach [data-hint=next]').click()
        js("state.time+=5;updateUI(true)")
        assert js("coach.dataset.topic!=='event:receipt' && !state.purchase")
        js("state.cart.stopped=true;updateUI(true)")
        topic('event:jam')
        assert js("coach.anchor===toolButton('constraints')")
        assert 'Markierung' in bubble.inner_text() and 'Pausen' not in bubble.inner_text()
        page.locator('#coach .dismiss').click()
        page.locator('footer [data-panel=help]').click()
        jam = page.locator('#win-help [data-action^="recall:"]').filter(has_text="Durchgang blockiert")
        jam.click()
        topic('event:jam')
        assert jam.is_visible()
        js("state.cart.stopped=false;state.time+=5;updateUI(true)")
        page.locator('footer [data-panel=help]').click()
        assert jam.count() == 0
        close_panel('help')
        js("state.completedResearch=1;state.skills.push(1);updateUI(true)")
        topic('event:invention')
        assert js("coach.anchor.dataset.deal==='lab'")
        js('delete state.completedResearch;updateUI(true)')

        # Recalling the placement tip must not drop the preview or purchase a machine.
        page.locator('#planToggle').click()
        page.locator('[data-category=machines]').click()
        page.locator('#catalogue [data-plan=bench]').click()
        topic('build:bench')
        page.locator('#coach .dismiss').click()
        page.locator('#project [data-hint=recall]').click()
        topic('build:bench')
        assert js("building==='bench' && state.money===foundingCash")
        page.locator('#planToggle').click()

        # Check the explanation catalogue in every language and replay the current goal on a narrow phone.
        page.set_viewport_size({'width': 320, 'height': 480})
        help_action('reset')
        topic('tour:0')
        assert js("coach.querySelector('strong').innerText===tr(guideGoal(state))")
        page.locator('#coach [data-hint=next]').click()
        assert bubble.is_hidden()
        lab.click()
        topic('panel:lab')
        assert js("""coach.classList.contains('inline')&&
          coach.getBoundingClientRect().bottom<=$('#win-lab .content').getBoundingClientRect().top""")
        for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            select_language(page, language)
            assert js("""Object.keys(titles).every(k=>panelAdvice(k,state)) &&
              Object.keys(toolGroups).every(k=>actionHelp('tool',k)) &&
              Object.keys(buildables).every(constructionHelp) &&
              coach.querySelector('p').textContent===panelAdvice('lab',state)"""), language

        # Starting research changes the advice, even in the same window and language.
        before = bubble.locator('p').inner_text()
        js("learn(state,19);updateUI(true)")
        assert js("state.research?.id===19 && coach.querySelector('p').textContent===panelAdvice('lab',state)")
        assert bubble.locator('p').inner_text() != before
        close_panel('lab')
        help_action('tour')
        topic('tour:0')
        assert js("hintBook.seen.includes('panel:lab')")
        page.locator('#coach [data-hint=off]').click()
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        found_company(page, 'Ida Kurz', 'Idas Fabrik')
        assert js('speed===1 && coach.hidden')
        help_action('tour')
        topic('tour:0')
        assert js("!hintBook.off && !hintBook.seen.includes('panel:lab')")
        js("id=>selectGame(id)", first)
        page.wait_for_function('hasControl && hintBook.off')
        assert bubble.is_hidden() and js("hintBook.seen.includes('panel:lab')")
        assert not errors, errors[:2]
        page.close()
        check_priorities(browser)
        check_build_help(browser, False)
        check_build_help(browser, True)
        print(engine.name, 'first-use hints and mobile priorities OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
