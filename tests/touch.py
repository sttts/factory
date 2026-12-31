"""Exercise map zoom on desktop and touch controls on phones and tablets in the packed game."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import acknowledge_party, department, found_company, playback, prepare_shared_lines, select_language


root = Path(__file__).resolve().parents[1]


def check_tile_anchor(page, key, *, compact):
    tile = page.locator(f'#business [data-deal="{key}"][aria-describedby="buttonHelp"]')
    tile.wait_for()
    # Read the live tile and its rebuilt preview in the same frame.
    box, preview, help_box = tile.evaluate('''button=>[button,document.querySelector('#dealPreview'),
        document.querySelector('#buttonHelp')].map(el=>el?.getBoundingClientRect().toJSON())''')
    center = box['x'] + box['width'] / 2
    bottom = box['y']
    assert bool(preview) == compact
    assert page.locator('#dealPreview').count() == int(compact)
    for selector, rect in ([('#dealPreview', preview)] if compact else []) + [('#buttonHelp', help_box)]:
        assert rect and rect['width'] > 0 and rect['height'] > 0, (key, selector, rect)
        left = min(max(5, center - rect['width'] / 2), page.viewport_size['width'] - rect['width'] - 5)
        assert abs(rect['x'] - left) <= 1, (key, selector, box, rect)
        assert 0 < bottom - rect['y'] - rect['height'] <= 9, (key, selector, rect)
        bottom = rect['y']


def check_moving_deals(page, *, touch):
    js = page.evaluate
    page.set_viewport_size({'width': 390 if touch else 1366, 'height': 768})
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(null,0,112350)
        s.network.holiday='verpasst'
        s.purchase=null
        for(const p of s.presses) p.made=s.job.qty
        s.job.hauled=96
        s.delivered=114
        Object.assign(s.lift,{load:6,progress:.999})
        updateUI(true)
        $('#deals').scrollLeft=0
    }""")
    suppliers = page.locator('#business [data-deal=purchase]')
    menu = page.locator('#supplierMenu')
    press = page.touchscreen.tap if touch else page.mouse.click
    tile = suppliers.bounding_box()
    x, y = round(tile['x'] + tile['width'] * .83), round(tile['y'] + tile['height'] / 2)
    hit = "([x,y])=>document.elementFromPoint(x,y).closest('[data-deal]')?.dataset.deal"
    assert js(hit, [x, y]) == 'purchase' and js('!state.accounts.length')

    # The last pallet creates an invoice tile during the press. Production now sits under the finger.
    suppliers.evaluate("""b=>b.addEventListener('pointerdown',()=>{
        tick(state,step/secondsPerDay)
        updateUI(true)
    },{once:true})""")
    press(x, y)
    assert js('state.delivered===120 && state.accounts.length===1')
    assert js(hit, [x, y]) == 'production'
    assert menu.is_hidden() and js('!panels.childElementCount')

    # A fresh press at the same spot belongs to production. Refreshing a stable tile still opens it.
    press(x, y)
    assert page.locator('#win-production').is_visible()
    suppliers.evaluate("b=>b.addEventListener('pointerdown',()=>updateUI(true),{once:true})")
    (suppliers.tap if touch else suppliers.click)()
    assert menu.is_visible()


def check_zoom(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 800}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri())
        found_company(page)
        js = page.evaluate
        js("setHints('off');setSpeed(0);panels.replaceChildren()")
        page.wait_for_function('!sceneDirty')
        page.mouse.move(440, 318)

        # A wheel event has no pointer ID. Keep the off-centre factory point under the cursor.
        anchor = js("screenToMap(440,318-world.getBoundingClientRect().top)")

        def check_anchor():
            assert js("""([u,v])=>Math.hypot(camera.x+u*camera.scale-440,
                      camera.y+v*camera.scale+world.getBoundingClientRect().top-318)<1.5""", anchor)
            assert js("!drag && !pinch && !fingers.size && visualViewport.scale===1")
            assert not errors, errors[:2]

        page.mouse.wheel(0, -100)
        page.wait_for_function('camera.zoom>1.1 && !sceneDirty', timeout=5000)
        check_anchor()
        page.mouse.wheel(0, 100)
        page.wait_for_function('Math.abs(camera.zoom-1)<.01 && !sceneDirty', timeout=5000)
        check_anchor()

        # A mouse reporting lines must also produce a visible change, and reverse it.
        assert js("""()=>{
            const wheel=deltaY=>world.dispatchEvent(new WheelEvent('wheel',
                {clientX:440,clientY:318,deltaMode:1,deltaY,cancelable:true}))
            const old=camera.zoom
            return !wheel(-3)&&camera.zoom>old*1.05&&!wheel(3)&&Math.abs(camera.zoom-old)<.001
        }""")
        check_anchor()

        # Chromium translates trackpad pinch into many small Ctrl-wheel events.
        if engine.name == 'chromium':
            page.context.new_cdp_session(page).send('Input.synthesizePinchGesture', {
                'x': 440, 'y': 318, 'scaleFactor': 1.5, 'gestureSourceType': 'mouse'
            })
            page.wait_for_function('Math.abs(camera.zoom-1.5)<.05 && !sceneDirty', timeout=5000)
            check_anchor()

        # Safari reports cumulative scale, so two updates must not multiply together.
        before = js('camera.zoom')
        handled = js("""()=>{
            const send=(type,scale)=>!world.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),
                {scale,clientX:440,clientY:318}))
            return send('gesturestart',1)&&send('gesturechange',1.2)&&send('gesturechange',1.4)&&send('gestureend',1.4)
        }""")
        assert handled and abs(js('camera.zoom') - before * 1.4) < .001
        check_anchor()

        # A window directly above the business strip must not push the hover to its far side.
        js("""openPanel('order');updateUI(true)
              Object.assign($('#win-order').style,{left:'12px',top:'220px'})""")
        for key in ['order', 'purchase']:
            page.locator(f'#business [data-deal="{key}"]').hover()
            check_tile_anchor(page, key, compact=False)
        assert page.locator('#win-order').is_visible() and not errors, errors
        check_moving_deals(page, touch=False)
        assert not errors, errors
        print(engine.name, 'map zoom OK')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                                device_scale_factor=3, locale='de-DE')
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def tap(selector):
            page.locator(selector).tap()

        playback(page, 0, touch=True)
        js('state=startShift();for(let i=0;i<600;i++)tick(state);render(state);updateUI(true)')
        page.wait_for_function('!sceneDirty')
        assert js('speed===0 && camera.scale>.46 && world.width*world.height<=1650000')
        assert js('layers.pixels<=layers.limit && layers.limit===12*1024*1024')
        assert js("Object.values(assets).reduce((n,a)=>n+a.naturalWidth*a.naturalHeight,0)<7000000")

        def resize(w, h):
            page.set_viewport_size({'width': w, 'height': h})
            page.wait_for_function('camera.width===innerWidth && camera.height===world.getBoundingClientRect().height && !sceneDirty')

        # Count actual world draws, independently of the animation loop and coin canvas.
        js("""window.paints=0
              const originalPaint=drawFactory
              drawFactory=s=>{paints++;originalPaint(s)};void 0""")
        page.wait_for_timeout(300)
        assert js('paints===0'), js('paints')
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.screenshot(path=root / 'art/03-spiel/telefon.png', scale='css')
            resize(1024, 768)
            page.screenshot(path=root / 'art/03-spiel/tablet.png', scale='css')
            resize(390, 844)

        # Use browser touch dispatch so real capture, cancellation and synthetic mouse events run.
        if engine.name == 'chromium':
            cdp = page.context.new_cdp_session(page)

            def touch(event, points):
                cdp.send('Input.dispatchTouchEvent', {
                    'type': event, 'touchPoints': [dict(x=x, y=y, id=i+1) for i, (x, y) in enumerate(points)]
                })

            def center(selector):
                box = page.locator(selector).bounding_box()
                return [(box['x'] + box['width']/2, box['y'] + box['height']/2)]

            # A preview can cross a real volume drag target and return without changing either setting.
            touch('touchStart', center('#playButton'))
            page.locator('#playButton[aria-describedby=buttonHelp]').wait_for()
            touch('touchMove', center('#soundButton'))
            page.locator('#soundButton[aria-describedby=buttonHelp]').wait_for()
            touch('touchMove', center('#playButton'))
            page.locator('#playButton[aria-describedby=buttonHelp]').wait_for()
            touch('touchEnd', [])
            assert js("volumeMenu.hidden && playMenu.hidden && !helpBubble.isConnected && !speed")
            tap('#playMenuButton')
            assert js("!playMenu.hidden && !helpBubble.isConnected && !speed")
            page.locator('#playModeSelect').select_option('visible')
            assert js("playMenu.hidden && playMode==='visible' && !speed")
            tap('#playButton')
            assert js("speed===1 && playMenu.hidden")

            # Drag straight off the sound key, then continue on the revealed slider without lifting.
            sound = page.locator('#soundButton').bounding_box()
            x, y = sound['x'] + sound['width']/2, sound['y'] + sound['height']/2
            touch('touchStart', [(x, y)])
            touch('touchMove', [(x, y + 9)])
            page.locator('#volumeMenu').wait_for()
            track = page.locator('#soundVolume').bounding_box()
            touch('touchMove', [(track['x'] + track['width']/2, round(track['y'] + track['height']*.52))])
            touch('touchEnd', [])
            assert js("!volumeMenu.hidden && audible && soundVolume===48 && speed===1")
            tap('#volumeButton')
            assert js("volumeMenu.hidden && soundVolume===48")
            tap('#soundButton')
            assert js("!audible && soundVolume===48")

            # Park a real call behind the planner even on fast browsers. Rotation help must still appear.
            page.wait_for_function("state.guidance?.call && !officeCard.hidden")
            playback(page, 0, touch=True)
            page.wait_for_function('!sceneDirty')

            # A finger can move the menu to the bottom edge without panning the map.
            tap('#gameMenu')
            before = js('[camera.u,camera.v,camera.zoom]')
            js("""window.menuTouches=[]
                  games.addEventListener('touchstart',e=>menuTouches.push(e.defaultPrevented),{passive:true})
                  window.menuClicks=0
                  document.querySelector('#leaveGames').addEventListener('click',()=>menuClicks++)""")
            title = page.locator('#menuTitle').bounding_box()
            touch('touchStart', [(title['x'] + 30, title['y'] + 10)])
            touch('touchMove', [(title['x'] + 30, 815)])
            page.wait_for_function('Math.abs(games.getBoundingClientRect().bottom-innerHeight)<1')
            touch('touchEnd', [])

            # Only the drag belongs to the title. The very next tap must produce exactly one close.
            tap('#leaveGames')
            observed = js('[games.open,menuClicks,menuTouches]')
            assert observed == [False, 1, [True, False]], observed
            assert js('[camera.u,camera.v,camera.zoom]') == before

            # Holding the same control explains it without activating it on release.
            tap('#gameMenu')
            close = page.locator('#leaveGames').bounding_box()
            touch('touchStart', [(close['x'] + close['width']/2, close['y'] + close['height']/2)])
            page.wait_for_function("document.querySelector('#leaveGames[aria-describedby=buttonHelp]')")
            touch('touchEnd', [])
            assert js('[games.open,menuClicks]') == [True, 1]
            tap('#leaveGames')
            assert js('[games.open,menuClicks]') == [False, 2]
            assert js('[camera.u,camera.v,camera.zoom]') == before

        # Wait for the quote to fold and hit-test against the current canvas layout.
        def part_position(x, y, z):
            page.wait_for_function('!sceneDirty')
            pos = js("""([x,y,z])=>{
                const [u,v]=iso(x,y,z)
                return {x:camera.x+u*camera.scale,y:camera.y+v*camera.scale}
            }""", [x, y, z])
            assert js("({x,y})=>document.elementFromPoint(x,y+world.getBoundingClientRect().top)===world", pos)
            return pos

        def tap_bench():
            pos = part_position(8, 5.5, 0)
            assert js("!building && !drag && !pinch && !fingers.size && floorPlan.mode==='select'")
            page.locator('#world').tap(position=pos)
            assert not errors, errors[:2]
            assert js('floorPlan.selection?.fixture===1'), js("""[floorPlan.selection,camera,pointer,drag,pinch,
                fingers.size,worksite().fittings[1],building,floorPlan.mode,document.activeElement.id]""")

        # Both views must be usable without mouse hover, even on a narrow phone.
        tap('#planToggle')
        if engine.name == 'chromium':
            tap_bench()
            grip = page.locator('#moveHandle').bounding_box()
            start = [(grip['x'] + grip['width']/2, grip['y'] + grip['height']/2)]
            dx, dy = js('iso(0,2).map(d=>d*camera.scale)')
            end = [(start[0][0]+dx, start[0][1]+dy)]
            before = js('[state.money,camera.u,camera.v]')
            assert js("!coach.hidden && coach.tip?.key==='plan:rotate'")
            assert all(key in page.locator('#coach p').inner_text() for key in ('Rechtsklick','Leertaste','↻'))
            face = part_position(8.72, 5.23, .9)
            world_top = page.locator('#world').bounding_box()['y']
            face_start = [(face['x'], face['y']+world_top)]
            face_end = [(face_start[0][0]+dx, face_start[0][1]+dy)]
            touch('touchStart', start)
            touch('touchMove', end)
            page.wait_for_function('handlePreview()?.cells[0].y===7')
            assert js("([x,y])=>coach.hidden && document.elementFromPoint(x,y)===world", end[0])
            touch('touchCancel', [])
            page.wait_for_function('!drag && !sceneDirty')
            assert js("floorPlan.selection?.fixture===1 && !floorPlan.history.length && !moveHandle.hidden")

            # Even a recalled tip above the folded quote must leave the drop target clear.
            tap('#planner [data-hint=recall]')
            assert js("!coach.hidden && coach.tip?.key==='plan:rotate'")
            touch('touchStart', face_start)
            touch('touchMove', [(face_start[0][0]+dx/2, face_start[0][1]+dy/2)])
            page.wait_for_function('!sceneDirty && handlePreview()?.cells[0].y===6')
            touch('touchMove', face_end)
            page.wait_for_function('!sceneDirty && handlePreview()?.cells[0].y===7')
            assert js("([x,y])=>coach.hidden && document.elementFromPoint(x,y)===world", face_end[0])
            touch('touchEnd', [])
            page.wait_for_function('!drag && !sceneDirty')
            assert js("worksite().fittings[1].y===7 && floorPlan.history.length===1 && state.fittings[1].y===5")
            assert js('[state.money,camera.u,camera.v]') == before

            # The first tap on Undo after the drag must reach the button and restore the old location.
            assert js("""()=>{
                const undo=$('[data-edit=undo]'),r=undo.getBoundingClientRect()
                return document.elementFromPoint(r.x+r.width/2,r.bottom-4)===undo
            }""")
            js("""window.undoEvents=[]
                  for(const type of ['pointerdown','pointerup','click'])
                      document.addEventListener(type,e=>undoEvents.push([type,e.target.dataset.edit,e.target.id]),
                          {capture:true,once:true})""")
            tap('[data-edit=undo]')
            assert js('!floorPlan.history.length && worksite().fittings[1].y===5'), js('[undoEvents,held,floorPlan.history.length]')

        if js("!floorPlan.catalogue"):
            tap('[data-edit=palette]')
        tap('[data-edit=matrix]')
        tap('.matrix [data-plan=tree]')
        assert js("building==='tree' && !floorPlan.catalogue")
        tap('#cancelBuild')
        assert js('!building')
        tap('[data-edit=fold]')
        assert js("floorPlan.folded")
        tap_bench()
        tap('[data-edit=move]')
        assert js("building==='relocate'")
        tap('#turnPiece')
        assert js("worksite().rot===1 && !state.fittings[1].rot && !floorPlan.history.length")
        tap('#cancelBuild')
        tap('[data-edit=discard]')
        assert js('!floorPlan && !state.remodel')

        # The estimate must leave the receiving handle reachable until a destination is chosen.
        origin = js('[camera.u,camera.v,camera.zoom]')
        js('focusMap(...iso(-1,8.5,.4),1.65,false)')
        tap('#planToggle')

        page.locator('#world').tap(position=part_position(-.5, 8.5, 0))
        assert js('floorPlan.folded && floorPlan.selection===stockArea(worksite())')
        tap('#moveHandle')
        page.locator('#world').tap(position=part_position(-1.5, 10.5, 0))
        assert js('!floorPlan.folded && stockArea(worksite()).y===10 && !floorPlan.result.issue')
        tap('[data-edit=discard]')
        assert js('stockArea(state).y===7 && !floorPlan')
        js('([u,v,zoom])=>focusMap(u,v,zoom,false)', origin)

        tap('#business [data-deal=lab]')
        assert js("""()=>{
            const tree=document.querySelector('.tree').getBoundingClientRect()
            return tree.left>=0 && tree.right<=innerWidth
        }""")
        tap('#win-lab [data-action=close]')
        tap('#planToggle')
        tap('[data-category=machines]')
        tap('[data-plan=bench]')
        tap('#turnPiece')
        assert js("building==='bench' && worksite().rot===1 && state.rot===0")
        tap('#cancelBuild')
        assert js('!building && !state.objects.length')
        tap('[data-edit=palette]')
        tap('[data-category=safe]')
        tap('[data-plan=fence]')

        if engine.name == 'chromium':
            assert js("!coach.hidden && coach.tip?.key==='plan:fence'")
            touch('touchStart', [(130, 430)])
            touch('touchStart', [(130, 430), (250, 430)])
            touch('touchMove', [(88, 440), (328, 440)])
            touch('touchEnd', [])
            page.wait_for_function('fingers.size===0 && !sceneDirty')
            assert js("Math.abs(camera.zoom-2)<.05 && !state.objects.length && !drag && !pinch")
            assert js("Math.abs(screenToMap(208,440-world.getBoundingClientRect().top)[0]+5/baseScale())<2")
            tap('#center')
            page.wait_for_function('camera.zoom===1 && !sceneDirty')

            # Both ends of the fence must be on the map after the pinch, even with a wrapped tip.
            positions = js("""()=>[[5.5,9.5],[7.5,9.5]].map(([x,y])=>{
                const [u,v]=iso(x,y),r=world.getBoundingClientRect()
                return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
            })""")
            assert js("points=>coach.hidden && points.every(([x,y])=>document.elementFromPoint(x,y)===world)", positions)
            js("world.addEventListener('touchstart',e=>window.fenceStroke=e.defaultPrevented,{once:true})")
            touch('touchStart', positions[:1])
            touch('touchMove', positions[1:])
            touch('touchEnd', [])
            page.wait_for_function('!drag && !fingers.size && !sceneDirty')
            assert js("window.fenceStroke")
            assert js("building==='fence' && count(worksite(),'fence')===3 && !count(state,'fence') && state.money===foundingCash")

            # Tap the visible sticky button without scrolling the quote between the stroke and the tap.
            point = page.locator('#planner [data-edit=order]').evaluate("""button=>{
                const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
                if(button.disabled||document.elementFromPoint(x,y)!==button) return null
                window.orderClicks=0
                button.addEventListener('click',e=>{if(e.isTrusted) orderClicks++})
                return [x,y]
            }""")
            assert point
            before = js('paints')
            page.touchscreen.tap(*point)
            page.wait_for_function('n=>orderClicks===1 && !floorPlan && paints>n && !sceneDirty', arg=before)
            assert js("count(state,'fence')===3 && state.money===foundingCash-9"), js('[state.money,state.objects]')
            page.wait_for_function("document.querySelector('#flowAmount').textContent==='−9 M'")
            assert js("$('#cashflow').dataset.sign==='minus' && $('#flowTrend').textContent==='↘'")
        else:
            tap('#cancelBuild')
            tap('[data-edit=discard]')

        # A shrinking deficit is still red. A shrinking surplus is still green.
        js("""state=startShift()
              book(state,-90,'Reparatur')
              state.time=MONTH
              book(state,-12.25,'Wartung')
              updateUI(true)""")
        assert js("$('#cashflow').dataset.sign==='minus' && $('#flowTrend').textContent==='↗'")
        tap('#account')
        assert '−12,25' in page.locator('#win-account .flow-report').text_content()
        tap('#win-account [data-action=close]')
        js("""book(state,110,'Rechnung','sale')
              state.time+=MONTH
              book(state,51,'Versand','sale')
              updateUI(true)""")
        assert js("$('#cashflow').dataset.sign==='plus' && $('#flowTrend').textContent==='↘'")
        assert js("$('#flowAmount').textContent==='+51 M' && $('#flowLine').getAttribute('d').includes('L')")

        # Two years of daily readings share one time scale, even on a narrow phone.
        js("""state=startShift()
              for(let i=0;i<24;i++) {
                  book(state,i%2?25:-12,'Zahlung')
                  state.time+=MONTH
                  state.month++
                  closePlantMonth(state)
              }
              borrow(state,100,true)
              book(state,-15,'Kauf')
              updateUI(true)""")
        assert js("$('#flowAmount').textContent==='−15 M' && $('#flowLine').getAttribute('d').split('L').length===49")
        tap('#account')
        chart = page.locator('.flow-report .flow-chart')
        chart.tap(position={'x': 7, 'y': 25})
        assert 'Nov 1950' in page.locator('.flow-period b').inner_text()
        assert 'Tag 2' in page.locator('.flow-period b').inner_text()
        assert '−12,00' in page.locator('.flow-period b').inner_text()
        chart.tap(position={'x': chart.bounding_box()['width'] * .08, 'y': 25})
        assert 'Dez 1950' in page.locator('.flow-period b').inner_text()
        assert '+25,00' in page.locator('.flow-period b').inner_text()
        assert '+85,00' in page.locator('.flow-report').inner_text()
        tap('#win-account [data-action=close]')
        acknowledge_party(page, touch=True)

        # All camera keys and the favourite must fit between the tools and the business strip.
        for w, h, column in [(360, 740, True), (844, 390, False), (320, 520, False), (320, 568, True), (390, 844, True)]:
            resize(w, h)
            assert js("""vertical=>{
                const tools=$('#tools').getBoundingClientRect(),dock=$('.zoom').getBoundingClientRect()
                const keys=[...document.querySelectorAll('.zoom button')]
                return (dock.height>dock.width)===vertical && (tools.bottom<=dock.top||tools.right<=dock.left) &&
                    dock.bottom<=$('footer').getBoundingClientRect().top && keys.length===4 && keys.every(k=>{
                      const r=k.getBoundingClientRect()
                      return r.width>=44&&r.height>=44&&k.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                    })
            }""", column), (engine.name, w, h)
        tap('#center')
        tap('#plus')
        assert js('camera.zoom===1.25')
        tap('#minus')
        assert js('camera.zoom===1')

        # Check both orientations, including the smallest phone, with every translation.
        js("book(state,-2500000,'Werk','capital');updateUI(true)")
        for w, h in [(320, 480), (320, 568), (568, 320), (844, 390), (768, 1024), (1024, 768), (390, 844)]:
            resize(w, h)
            for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
                select_language(page, code)

                # If the row overflows, research is the final swipe target before the fixed help button.
                if w < 600:
                    page.locator('#deals [data-deal=lab]').scroll_into_view_if_needed()
                assert js("""()=>{
                    const bar=document.querySelector('header')
                    const footer=document.querySelector('footer')
                    const menu=$('#gameMenu'),help=footer.querySelector('[data-panel=help]')
                    const logo=menu.querySelector('img'),size=menu.offsetHeight
                    const keys=[...bar.querySelectorAll('button'),$('#business [data-deal=lab]'),help]
                    const fits=el=>el.scrollWidth<=el.clientWidth+1
                    return menu===bar.firstElementChild&&!menu.textContent.trim()&&!menu.querySelector('svg')&&
                      logo.naturalWidth===192&&menu.offsetWidth===size&&logo.offsetWidth===size&&logo.offsetHeight===size&&
                      menu.nextElementSibling.offsetLeft===size+3&&
                      !footer.querySelector('#audio,#language')&&help.getBoundingClientRect().right>=innerWidth-6&&
                      [$('#date'),$('#money'),$('#cashflow'),$('#account')].every(fits)&&bar.scrollWidth<=innerWidth+1&&footer.scrollWidth<=innerWidth+1&&
                      keys.every(k=>{
                        const r=k.getBoundingClientRect()
                        return r.left>=-1&&r.right<=innerWidth+1&&r.height>=32&&r.width>=30&&
                          document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('button')===k
                      })
                }"""), (engine.name, w, code, js("""()=>[...document.querySelectorAll(
                    'header,footer,#date,#money,#cashflow,#account,header button,[data-deal=lab],footer [data-panel=help]'
                )].map(e=>[e.id||e.dataset.panel,e.clientWidth,e.scrollWidth,e.clientHeight])"""))

                # A wider fallback face must fit even when the device lacks the preferred font.
                if code in ('ja', 'zh') and w in (320, 568, 844):
                    assert js("""()=>{
                        const date=$('#date')
                        date.style.fontFamily='monospace'
                        try { return date.scrollWidth<=date.clientWidth+1 }
                        finally { date.style.removeProperty('font-family') }
                    }"""), (engine.name, w, code, 'wide date')
            department(page, 'crew', touch=True)
            tap('#win-crew [data-action=close]')
            playback(page, 2, touch=True)
            assert js('speed===2')
            playback(page, 0, touch=True)
        # A cancelled drag cannot move a lot or open a ticket. Test with identical spot orders.
        if engine.name == 'chromium':
            resize(390, 844)
            js("""panels.replaceChildren();state=startShift(state.identity);setHints('off')
                for(let i=0;i<4;i++) selectOrder(state,marketLot(state,0))
                window.originalQueue=state.orderQueue.slice();updateUI(true)""")
            tap('#counter')
            grips = page.locator('#orderRows [data-queue=move]')

            # A tap on Details opens exactly one account. All four timelines remain visible.
            times = page.locator('#orderRows [data-stage=queued] .order-disclosure')
            times.first.tap()
            assert times.first.evaluate('el=>el.closest("button").ariaExpanded') == 'true'
            assert page.locator('#orderRows .queue-warning:visible').count() == 4
            assert page.locator('#orderRows .order-detail:visible').count() == 1
            times.first.tap()
            assert times.first.evaluate('el=>el.closest("button").ariaExpanded') == 'false'
            assert not page.locator('#orderRows .order-detail:visible').count()
            assert grips.first.evaluate("""b=>{
                const hit=b.getBoundingClientRect(),handle=b.firstElementChild.getBoundingClientRect()
                return hit.width>handle.width && hit.height>handle.height && hit.height>=44
            }""")
            js("""window.ticketClicks=0;window.orderDrags=[]
                  $('#orderRows').addEventListener('click',e=>{
                    if(e.isTrusted&&e.target.closest('.order-slip')) ticketClicks++
                  })""")
            # The active schedule can fill the phone. Bring all three grips above the fixed footer.
            grips.first.evaluate("g=>g.closest('article').scrollIntoView({block:'start'})")
            a, b = [grips.nth(i).bounding_box() for i in (0, 2)]
            assert a['y'] >= page.locator('#win-order .content').bounding_box()['y']
            assert b['y'] + 30 < page.locator('#win-order .order-new').bounding_box()['y']
            for end, index in [('touchCancel', 0), ('touchEnd', 2)]:
                grips.first.evaluate("""grip=>grip.addEventListener('touchmove',
                    e=>orderDrags.push(e.defaultPrevented),{once:true,passive:true})""")
                touch('touchStart', [(a['x'] + 16, a['y'] + 30)])
                for step in range(1, 6):
                    touch('touchMove', [(a['x'] + 16, a['y'] + 30 + (b['y'] - a['y']) * step / 5)])
                touch(end, [])
                assert js('state.orderQueue.indexOf(window.originalQueue[0])') == index
                assert grips.nth(index).evaluate("g=>g.closest('article').entry.order===originalQueue[0]")
                assert not page.locator('#orderRows .order-detail:visible').count()

            # The first tap must open the moved lot exactly once. A tap on its grip still closes it.
            queued = page.locator('#orderRows [data-stage=queued]').nth(2)
            queued.locator('.order-slip').tap()
            assert queued.locator('.order-detail').is_visible()
            assert js('orderDrags') == [True, True]
            assert js("ticketClicks===1 && $('#win-order').expandedOrder===originalQueue[0]")
            grips.nth(2).tap()
            assert not page.locator('#orderRows .order-detail:visible').count()

            # A single swipe over a fitting strip shows the desktop tile and its separate tooltip.
            resize(360, 790)
            js("panels.replaceChildren();state=startShift(state.identity);updateUI(true)")
            assert js("$('#earlierDeals').hidden && $('#deals').scrollWidth===$('#deals').clientWidth")

            def point(key):
                tile = page.locator(f'#deals [data-deal="{key}"]').bounding_box()
                return [(tile['x'] + tile['width']/2, tile['y'] + tile['height']/2)]

            touch('touchStart', point('order'))
            for key in ['purchase', 'production', 'lab', 'order']:
                touch('touchMove', point(key))
                page.wait_for_function("key=>$('#dealPreview')?.dataset.preview===key", arg=key)
                check_tile_anchor(page, key, compact=True)
                assert js("""()=>{
                    const box=$('#dealPreview'),b=hint.button
                    const tile=box.getBoundingClientRect(),help=helpBubble.getBoundingClientRect()
                    return tile.bottom<b.getBoundingClientRect().top&&help.bottom<tile.top&&help.top>=0&&
                      tile.width>235&&tile.right<=innerWidth&&tile.left>=0&&b.textContent===box.textContent&&
                      (!b.querySelector('b').textContent||box.querySelector('b').offsetWidth>1)&&
                      box.inert&&helpBubble.isConnected&&!panels.childElementCount
                }"""), key
                mode = page.locator('#buttonHelp .stock-mode span, #buttonHelp .task-mode')
                assert mode.is_visible() and mode.inner_text().strip(), key
                if key == 'purchase':
                    assert page.locator('#buttonHelp .stock-stop canvas').count() == 3
                if key == 'production':
                    assert page.locator('#buttonHelp .task-flow canvas').count() == 4
                if key == 'lab':
                    assert page.locator('#buttonHelp .task-samples img').count() == 3
                if key == 'order':
                    assert page.locator('#buttonHelp .race-track').is_visible()
                    assert page.locator('#dealPreview b').inner_text() == '9:00'
                    assert page.locator('#dealPreview .lot-pin').is_visible()
            touch('touchEnd', [])
            assert js("!$('#dealPreview')&&!helpBubble.isConnected&&!panels.childElementCount")

            # On the enlarged order key, count reservations next to the active deadline. The hover keeps all three timelines.
            js("""state.purchase=null;state.stock[0]=1;state.skills.push(1)
                selectOrder(state,{name:'Müller',qty:60,product:1,due:4,price:6})
                selectOrder(state,{name:'Bauer',qty:24,product:0,due:5,price:5})
                updateUI(true)""")
            before = js('serialize(state)')
            touch('touchStart', center('header [data-panel=bank]'))
            touch('touchMove', point('order'))
            page.wait_for_selector('#dealPreview[data-lots="3"]')
            assert page.locator('#buttonHelp .lot-outlook .race-track').count() == 3
            assert page.locator('#buttonHelp .lot-stock.short').is_visible()
            assert page.locator('#dealPreview small time:visible').count() == 1
            assert page.locator('#dealPreview small sub').all_inner_texts() == ['+2']
            assert js("""()=>{
                const b=$('#dealPreview'), dates=b.querySelector('small')
                return dates.scrollWidth<=dates.clientWidth &&
                  b.querySelector('.lot-bar').style.cssText===$('#counter .lot-bar').style.cssText &&
                  b.querySelector('.lot-pin').getBoundingClientRect().width>0 &&
                  helpBubble.getBoundingClientRect().bottom<b.getBoundingClientRect().top
            }""")
            touch('touchEnd', [])
            assert js('serialize(state)') == before
            js("state=startShift(state.identity);updateUI(true)")
            tap('#counter')
            assert page.locator('#win-order').is_visible()

            # An open window must not cover the full tile while the separate tooltip floats above it.
            touch('touchStart', point('order'))
            touch('touchMove', point('lab'))
            page.wait_for_selector('#dealPreview[data-preview=lab]')
            assert js("""()=>{
                const tile=$('#dealPreview')
                const {left,top,width,height}=tile.getBoundingClientRect()
                tile.inert=false
                tile.style.pointerEvents='auto'
                const hit=document.elementFromPoint(left+width/2,top+height/2)
                tile.style.removeProperty('pointer-events')
                tile.inert=true
                return tile.contains(hit)
            }""")
            touch('touchEnd', [])
            assert page.locator('#win-order').is_visible()
            tap('#counter')
            assert page.locator('#deskMenu').is_hidden()
            assert page.locator('#win-order').is_visible() and page.locator('#win-order').count() == 1

            # An overflowing strip owns the drag even after a hold. Slide in from outside to inspect it.
            js("""closeDeskMenu();panels.replaceChildren();state.money=1000;bidForLand(state,100)
                  state.time=3;advanceAuction(state);state.time=19;state.debt=100;updateUI(true)""")
            assert js("!$('#laterDeals').hidden")
            touch('touchStart', center('header [data-panel=bank]'))
            page.locator('#buttonHelp').wait_for()
            touch('touchMove', point('order'))
            page.locator('#dealPreview').wait_for()
            touch('touchMove', point('production'))
            page.wait_for_function("$('#dealPreview')?.dataset.preview==='production'")
            touch('touchEnd', [])
            assert js("$('#deals').scrollLeft===0 && !$('#dealPreview')")
            # Let the native fling snap to a slot before tapping the arrow. A tap during a fling brakes it.
            js("$('#deals').addEventListener('scrollend',()=>window.stripSettled=true,{once:true})")
            touch('touchStart', [(272, 765)])
            page.wait_for_timeout(600)
            assert js("!$('#dealPreview') && !helpBubble.isConnected")
            for x in range(255, 75, -15):
                touch('touchMove', [(x, 765)])
            touch('touchEnd', [])
            page.wait_for_function("window.stripSettled && $('#earlierDeals').hasAttribute('data-alert')")
            assert js("!$('#dealPreview') && !helpBubble.isConnected && !panels.childElementCount")
            tap('#earlierDeals')
            page.wait_for_function("!$('#earlierDeals').hasAttribute('data-alert') && $('#deals').scrollLeft===0")

            # A parallel plant has independent bars, even on the smallest phone. Inspect both in one preview.
            prepare_shared_lines(page)
            js("""panels.replaceChildren();updateUI(true);$('#deals').scrollLeft=0""")
            for width in (320, 360, 390):
                resize(width, 480 if width == 320 else 790)
                tile = page.locator('#counter')
                assert tile.locator('[data-track] u:visible').count() == 2
                assert tile.evaluate("""b=>[...b.querySelectorAll('strong,b,em')].every(e=>e.clientWidth>=e.scrollWidth-1)
                    && b.getBoundingClientRect().right<$('[data-deal=production]').getBoundingClientRect().left"""), width
                before = js('serialize(state)')
                touch('touchStart', center('header [data-panel=bank]'))
                touch('touchMove', point('order'))
                page.wait_for_selector('#dealPreview[data-parallel]')
                assert page.locator('#dealPreview [data-track] u:visible').count() == 2
                assert page.locator('#buttonHelp .lot-group [data-stage=queued]').count() == 1
                assert js("""helpBubble.getBoundingClientRect().bottom<$('#dealPreview').getBoundingClientRect().top
                    &&helpBubble.clientWidth>=helpBubble.scrollWidth"""), width
                touch('touchEnd', [])
                assert js('serialize(state)') == before
            tap('#counter [data-track="1"]')
            assert page.locator('#win-order').is_visible() and not page.locator('#dealPreview').count()

        check_moving_deals(page, touch=True)
        assert not errors, errors[:2]
        print(engine.name, 'touch OK')


with sync_playwright() as pw:
    check_zoom(pw.chromium)
    check(pw.chromium)
    if '--all' in sys.argv:
        check_zoom(pw.webkit)
        check(pw.webkit)
        check_zoom(pw.firefox)
