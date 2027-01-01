"""Exercise the construction menu and placement on the actual isometric map."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1320, 'height': 820}, locale='de-DE')
        page.set_default_timeout(6500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto((root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')).as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def point(x, y, z=0):
            return page.evaluate("""([x,y,z])=>{
                const [u,v]=iso(x+.5,y+.5,z),r=world.getBoundingClientRect()
                return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
            }""", [x, y, z])

        def category(key):
            if not js("floorPlan!==null"):
                page.locator('#planToggle').click()
            if js("!floorPlan.catalogue"):
                page.locator('[data-edit=palette]').click()
            page.locator(f'[data-category={key}]').click()

        def order():
            assert not errors, errors[:2]
            assert js("!floorPlan.result.issue"), js("floorPlan.result.issue")
            before, cost = js("[state.money,floorPlan.result.cost]")
            page.locator('[data-edit=order]').click()
            assert js('!floorPlan') and js('state.money') == before - cost

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-build-{name}.png')

        def click(action):
            page.locator(f'[data-action="{action}"]:visible').first.click()

        js('setSpeed(0);state=startShift(state.identity);panels.replaceChildren();updateUI(true)')

        # Pallets change the far side of the lift. The cab and near mast stay in front at every height.
        assert js("""()=>{
            const canvas=document.createElement('canvas'),s=startShift()
            canvas.width=200
            canvas.height=192
            const paint=canvas.getContext('2d',{willReadFrequently:true})
            function pixels(load) {
                s.lift.load=load
                paint.resetTransform()
                paint.clearRect(0,0,200,192)
                const {x,y}=liftPosition(s),[u,v]=iso(x,y)
                paint.translate(122-u,142-v)
                forklift(s)
                return paint.getImageData(0,0,200,192).data
            }
            const previous=ctx
            setup(paint)
            try {
                for(const progress of [.5,.75,.98]) {
                    s.lift.progress=progress
                    const empty=pixels(0),full=pixels(12)
                    let changes=0
                    for(let i=0;i<empty.length;i++) if(empty[i]!==full[i]) {
                        const x=Math.floor(i/4)%200-122,y=Math.floor(i/800)-142
                        if(x>=-25||x>=-53&&x<=-50&&y>=-99&&y<=-25) return false
                        changes++
                    }
                    if(!changes) return false
                }
                return true
            } finally {setup(previous)}
        }""")

        # Project the real carton while the forks enter from either side. Its centre
        # must stay over the stop through pickup and follow the tines in reverse.
        assert js("""()=>{
            const previous=ctx,print=printedCarton
            const paint=document.createElement('canvas').getContext('2d')
            setup(paint)
            try {
                for(const rear of [false,true]) {
                    const s=startShift()
                    if(rear) {
                        const plan=newRemodel(s)
                        s.money=10000
                        editRemodel(plan,{kind:'add',cells:[footprint('dock',6,10,0)]})
                        applyRemodel(s,plan.draft,reviewRemodel(plan),false)
                        Object.assign(s.lift,{rear:true,targetDock:6})
                    }
                    for(const progress of [.488,.5,.518,.536]) {
                        const loaded=progress>=.5
                        Object.assign(s.lift,{progress,handling:true,load:loaded?6:0})
                        s.atLift=loaded?0:6
                        const pose=liftPosition(s)
                        let origin
                        printedCarton=()=>{origin=paint.getTransform()}
                        forklift(s,pose)
                        const [u,v]=loaded?iso(pose.x-1.37*Math.cos(pose.angle),pose.y-1.37*Math.sin(pose.angle),pose.reach+.157):
                            iso(palletStand.x,palletStand.y,.427)
                        if(!origin||Math.hypot(origin.e-u,origin.f-v)>.01) throw Error('Carton off forks '+[rear,progress])
                    }
                }
                return true
            } finally {printedCarton=print;setup(previous)}
        }""")

        # Drive through two real turns with the posts and pallet visible at both zoom levels.
        assert js("""()=>{
            const s=startShift(),old={...camera}
            if(!addBuilding(s,footprint('extinguisher',7,10,0))) return false
            s.atLift=s.packed=12
            const views=new Set()
            try {
                for(let i=0;i<1000&&!s.delivered;i++) {
                    tick(s,step/secondsPerDay)
                    const p=liftPosition(s)
                    if(Math.abs(p.angle)<.35||Math.abs(p.steer)<.3) continue
                    for(const zoom of [.8,2]) {
                        const key=[p.loaded,Math.sign(p.steer),zoom].join('/')
                        if(views.has(key)) continue
                        const [u,v]=iso(p.x,p.y,1)
                        Object.assign(camera,{u,v,zoom})
                        projectCamera()
                        render(s)
                        const h=hits.find(item=>item.summary?.endsWith('· Stapler'))
                        if(!h||u<h.u||u>h.u+h.w||v<h.v||v>h.v+h.h) return false
                        views.add(key)
                    }
                }
                return views.size===8&&s.delivered===12
            } finally {Object.assign(camera,old)}
        }""")

        # Open the machine on the map. Inspecting its prerequisites must never place a paid order.
        # A long introduction must leave the first press clickable even with larger browser fonts.
        large = page.add_style_tag(content='#coach p { font-size: 22px !important }')
        page.locator('footer [data-panel=help]').click()
        page.locator('#win-help [data-action="hints:tour"]').click()
        page.locator('#coach[data-topic="tour:0"]').wait_for()
        js('render(state);placeHint()')
        center = js("""()=>{
            const h=hits.find(item=>item.id==='press0'),r=world.getBoundingClientRect()
            return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        assert js('([x,y])=>!coach.hidden && document.elementFromPoint(x,y)===world', center)
        page.mouse.click(*center)
        large.evaluate("el=>el.remove()")
        upgrades = page.locator('#win-press0 [data-action="stationTab:improve"]')
        upgrades.click()
        press = page.locator('#win-press0 .upgrades')
        assert '7 statt 12 Sekunden' in press.inner_text()
        assert js("motionSeconds(serviceDuration(true))===7 && motionSeconds(serviceDuration(false))===12")
        press.locator('[data-action="upgradePath:11"]').click()
        route = page.locator('#win-lab .upgrade-route')
        assert route.locator('.upgrade-steps button').count() == 4
        assert 'Biegen und Fügen' in route.locator('.next').inner_text()
        assert js('state.money===foundingCash && !state.research')
        research = page.locator('#win-lab [data-action^="research:"]')
        assert research.count() == 1 and 'Biegen und Fügen' in research.inner_text()
        assert research.get_attribute('data-action') == 'research:1'
        research.click()
        assert js('state.money===foundingCash-90 && state.research.id===1')
        assert 'Noch 2 Mon.' in route.inner_text()

        # With the technology ready, place the upgrade and see when the service bonus starts.
        js("""panels.replaceChildren();state=startShift(state.identity);state.money=800;
              state.network.upgrades.push(11);openPanel('press0');render(state);updateUI(true)""")
        upgrades.click()
        press.locator('[data-action="construct:spares"]').click()
        assert js("building==='spares' && state.money===800")

        # The first construction frame restores the camera from the press inspection.
        page.wait_for_function("!flowFrame")
        page.mouse.click(*point(8, 8))
        assert js("!building && state.money===800 && !state.objects.length && floorPlan.result.added[0].type==='spares'")
        order()
        assert js("state.money===620 && state.objects[0].type==='spares'")
        assert 'Im Bau' in press.inner_text()
        js("state.time=state.objects[0].buildUntil;updateUI(true)")
        assert '✓ Aktiv' in press.inner_text()
        assert js("Object.keys(departments).every(type=>machineUpgrades(state,{type}).includes('Feinmechanik'))")
        assert 'Robotik' in js("machineUpgrades(state,state.fittings[1])")
        assert 'Robotik' not in js("machineUpgrades(state,{type:'bench'})")
        js("panels.replaceChildren();state=startShift(state.identity);render(state);updateUI(true)")

        # Outside construction the space bar still pauses and resumes the simulation.
        page.keyboard.press('Space')
        assert js("speed===1")
        page.keyboard.press('Space')
        assert js("speed===0")

        # A pointer near the edge must never move a paused factory.
        origin = js('[camera.u,camera.v]')
        page.mouse.move(1319, 400)
        js('scrollMap(.25)')
        assert js('[camera.u,camera.v]') == origin
        category('machines')
        stamp = page.locator('[data-plan=stamp]')
        assert '2 × 1' in stamp.inner_text() and '95 M' in stamp.inner_text()
        assert not page.locator('[data-plan=coat],[data-plan=sensor]').count()
        assert page.locator('[data-plan=join]').count() == 1
        assert stamp.locator('canvas').evaluate("""c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)""")
        stamp.hover()
        page.get_by_role('tooltip').wait_for()
        assert '2 × 1' in page.get_by_role('tooltip').inner_text()
        capture('menu')
        stamp.click()
        assert js("building==='stamp' && state.money===foundingCash")
        page.mouse.click(*point(1, 3))
        assert js("state.money===foundingCash && !state.objects.length && floorPlan.result.issue")
        assert page.locator('[data-edit=order]').is_disabled()
        page.locator('[data-edit=undo]').click()
        category('machines')
        stamp.click()

        # Rotate only the draft. A click chooses a site and a separate confirmation orders it.
        page.mouse.click(*point(8, 8), button='right')
        assert js("building==='stamp' && worksite().rot===1 && state.rot===0 && state.money===foundingCash && !state.objects.length")
        assert '1 × 2' in page.locator('#buildInstructions').inner_text()
        assert 'Rechtsklick' in page.locator('#buildInstructions').inner_text()
        page.keyboard.press('r')
        assert js("worksite().rot===0 && proposal().cells[0].w===2")
        page.wait_for_function('!sceneDirty')
        capture('plan')
        page.keyboard.down('Space')
        page.keyboard.down('Space')
        page.keyboard.up('Space')
        assert js("worksite().rot===1 && speed===0 && state.money===foundingCash")
        page.mouse.click(*point(8, 8))
        assert js("""!building && floorPlan.catalogue && floorPlan.category==='machines' &&
            state.money===foundingCash && !state.objects.length && worksite().objects[0].x===8""")
        assert js("worksite().objects[0].rot===1 && worksite().objects[0].d===2")
        draft = js("floorPlan.result.cost")
        capture('quote')

        # Browsing the machine's prerequisites keeps a paid proposal editable and checks funds anew.
        category('machines')
        page.locator('[data-plan=join]').click()
        assert page.locator('#win-lab .press-pick').is_visible()
        page.locator('#win-lab [data-action=close]').click()
        assert js('floorPlan.result.cost') == draft
        assert js('floorPlan.history.length===1 && state.money===foundingCash')
        js('state.money=5')
        page.locator('[data-edit=order]').click()
        assert js("floorPlan.result.issue==='Zu wenig Geld' && state.money===5 && !state.objects.length")
        assert page.locator('[data-edit=order]').is_disabled()
        js('state.money=200;reviewPlan()')
        order()
        assert js("state.money===105 && state.objects[0].type==='stamp' && state.objects[0].x===8")
        assert js("state.objects[0].rot===1 && state.objects[0].w===1 && state.objects[0].d===2")

        # A draft can be corrected or abandoned without buying a single component.
        js("state=startShift(state.identity);state.money=800;updateUI(true)")
        category('utilities')
        page.locator('[data-plan=fan]').click()
        page.mouse.click(*point(-1, 2))
        assert js("!project.positions.length && !state.objects.length && placementError")
        page.mouse.click(*point(1, 2))
        assert js("building==='stack' && project.positions.length===1 && state.money===800")
        page.mouse.click(*point(-1, 2))
        page.mouse.click(*point(-1, 2), button='right')
        assert js("project.positions.length===2 && !state.objects.length && state.rot===0")
        assert 'Wanddurchführung' in page.locator('#project').inner_text()
        assert '136 M' in page.locator('#project').inner_text()
        page.locator('#revisePlan').click()
        assert page.locator('#orderPlan').is_disabled()
        page.mouse.click(*point(-1, 2))
        page.mouse.move(840, 130)
        page.wait_for_function('!sceneDirty')
        capture('ventilation')
        assert js("state.money===800 && !state.objects.length")
        page.locator('#orderPlan').click()
        assert js("state.money===800 && !state.objects.length && worksite().objects.length===3 && ventilation(worksite())===1")
        category('machines')
        page.locator('[data-plan=press]').click()
        page.mouse.click(*point(8, 8))
        page.mouse.click(*point(9, 7))
        assert js("state.money===800 && !state.lines.length && project.positions.length===2"), js('[camera,project.positions,placementError]')
        page.locator('#cancelBuild').click()
        assert js("state.money===800 && worksite().objects.length===3 && !state.objects.length")
        category('machines')
        page.locator('[data-plan=bench]').click()
        page.mouse.click(*point(9, 7))
        page.mouse.click(*point(7, 7))
        page.locator('#orderPlan').click()
        assert js("worksite().lines.length===1 && state.money===800 && floorPlan.history.length===2")
        order()
        assert js("state.money===434 && state.lines.length===1")
        js("selected=state.objects.find(o=>o.type==='press');openPanel('object')")
        assert 'Im Bau' in page.locator('#win-object').inner_text()
        assert js("state.time===0 && state.lines[0].buildUntil>0 && !connectedFans(state,true).length")
        page.locator('#win-object [data-action=close]').click()

        # Inspect the painted press while it is half assembled, then check the handover after a reload.
        js("for(let i=0;i<300;i++)tick(state);render(state)")
        assert js("""()=>{
            const i=state.objects.findIndex(o=>o.type==='press')
            const hit=hits.find(h=>h.id==='obj:'+i)
            return hit?.detail.includes('Im Bau')&&hit.detail.includes('45 %')&&state.lines[0].state==='Umbau'
        }""")
        capture('assembly')
        js("state=deserialize(serialize(state));for(let i=0;i<400;i++)tick(state);render(state)")
        assert js("!state.nextWork && !state.lines[0].buildUntil && connectedFans(state,true).length===1")
        assert js("!hits.some(h=>h.id.startsWith('obj:')&&h.detail?.includes('Im Bau'))")

        # The hammer opens the full catalogue. Each draft reflects the current year and research.
        js("state=startShift(state.identity);updateUI(true)")
        assert not page.locator('header [data-panel=build]').count()
        hammer = page.locator('#tools > button:first-child')
        assert hammer.get_attribute('aria-label') == 'Bauen'
        hammer.click()
        assert page.locator('#planner .plan-head').inner_text().startswith('Bauen')
        join = page.locator('.matrix [data-plan=join]')
        coat = page.locator('.matrix [data-plan=coat]')
        assert join.get_attribute('data-prerequisite') == 'lab' and 'Biegen und Fügen' in join.inner_text()
        assert not coat.count()
        page.keyboard.press('Escape')
        js('state.month=2;state.skills.push(1);updateUI(true)')
        hammer.click()
        assert not join.get_attribute('data-prerequisite') and coat.get_attribute('data-prerequisite') == 'lab'
        page.keyboard.press('Escape')
        js('state.month=0;state.skills.push(2);updateUI(true)')
        hammer.click()
        assert coat.is_enabled() and not coat.get_attribute('data-prerequisite')
        page.keyboard.press('Escape')
        js('state.month=900;adoptStandards(state);updateUI(true)')
        hammer.click()
        assert js("document.querySelectorAll('.matrix [data-plan]').length===Object.keys(buildables).length")
        assert page.locator('#catalogue [data-category] svg').count() == 7
        assert js("Object.values(toolGroups).flat().sort().join()===Object.keys(buildables).sort().join()")
        for key in js('Object.keys(toolGroups)'):
            category(key)
            assert js("k=>document.querySelectorAll('.matrix [data-plan]').length===toolGroups[k].length", key)
        page.keyboard.press('Escape')
        assert not js('floorPlan')

        # Every bay, including the ones behind the cutaway wall, selects the same movable area.
        origin = js('[camera.u,camera.v,camera.zoom]')
        js('''()=>{
            state=startShift(state.identity)
            focusMap(...iso(-1,8.5,.4),1.65,false)
            updateUI(true)
        }''')
        page.locator('#planToggle').click()
        page.wait_for_function('floorPlan?.parts?.length && !sceneDirty')
        for x in (-2, -1):
            for y in (7, 8, 9):
                page.mouse.click(*point(x, y))
                assert js('floorPlan.selection===stockArea(worksite())'), (x, y)
        assert 'Materialanlieferung' in page.locator('#planner').inner_text()
        capture('receiving')
        page.locator('#moveHandle').click()
        page.keyboard.press('Space')
        page.mouse.click(*point(-2, 10))
        assert js('stockArea(worksite()).w===3 && stockArea(state).y===7 && !floorPlan.result.issue')
        page.locator('[data-edit=order]').click()
        assert js('state.remodel && stockArea(state).y===10 && !floorPlan')
        js('''()=>{for(let i=0;i<60*15;i++)tick(state);updateUI(true);render(state)}''')
        assert js('!state.remodel && !state.receipt && state.stock[0]>0 && stockDrop(state)[1]===9')
        assert not errors, errors[:2]
        js('([u,v,zoom])=>focusMap(u,v,zoom,false)', origin)

        # The original tables are real, selectable fixtures, even before buying another line.
        js("state=startShift(state.identity);setSpeed(1);updateUI(true)")
        page.locator('#planToggle').click()
        frozen = js("state.time")
        page.wait_for_function('floorPlan?.parts?.length && !sceneDirty')
        assert page.locator('.matrix [data-plan=tree]').count() == 1
        assert not page.locator('.matrix [data-plan=sensor]').count()
        assert not page.locator('#planner [data-edit=move], [data-edit=select]').count()
        grip = page.locator('#moveHandle')

        # A press's wireframe covers the tile behind it, but only the foundation selects the press.
        page.mouse.click(*point(1, 2))
        assert js("!floorPlan.selection")
        page.mouse.click(*point(1, 3))
        assert js("floorPlan.selection===worksite().presses[0]")
        assert 'Bodenpresse' in grip.get_attribute('aria-label')

        # A click through the upper face still picks the floor, but dragging it moves the selected press.
        page.mouse.click(*point(1, 2))
        assert js("!floorPlan.selection && !building")
        page.mouse.click(*point(1, 3))
        camera_before_drag = js('[camera.u,camera.v]')
        page.mouse.move(*point(1, 2))
        page.mouse.down()
        page.mouse.move(*point(1, 3))
        assert js("handlePreview()?.cells[0].y===4 && !floorPlan.history.length")
        page.mouse.up()
        assert js("worksite().presses[0].y===4 && state.presses[0].y===3 && floorPlan.history.length===1")
        assert js('[camera.u,camera.v]') == camera_before_drag
        page.keyboard.press('Control+z')
        page.mouse.click(*point(1, 3))

        # Turning in place keeps the grip and only changes the draft, even for a square press.
        grip.click(button='right')
        assert js("floorPlan.selection===worksite().presses[0] && floorPlan.selection.rot===1 && !state.presses[0].rot")
        assert js('floorPlan.result.moves.length===1 && floorPlan.history.length===1 && !building')
        page.keyboard.press('Space')
        assert js("!floorPlan.selection.rot && floorPlan.result.empty") and js('state.time') == frozen
        page.keyboard.press('Control+z')
        page.keyboard.press('Control+z')
        page.mouse.click(*point(1, 3))

        # Dragging the map over a bench and back keeps the original selection.
        x, y = point(7, 5)
        origin = js('[camera.u,camera.v]')
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+50, y+20)
        assert js('camera.u') < origin[0]
        page.mouse.move(x, y)
        page.mouse.up()
        assert js("floorPlan.selection===worksite().presses[0] && !floorPlan.history.length")
        page.mouse.click(*point(6, 9))
        assert grip.is_hidden() and js("!floorPlan.selection && !building")

        # The grip moves the draft by a grid delta without panning, purchasing or changing the live factory.
        page.mouse.click(*point(7, 5))
        grip.hover()
        page.locator('#buttonHelp').wait_for()
        assert 'Pfeilkreuz' in page.locator('#buttonHelp').inner_text()
        page.mouse.down()
        page.mouse.move(*point(7.5, 7, .52), steps=5)
        assert js("handlePreview().cells[0].y===7 && !floorPlan.history.length")
        page.keyboard.press('Space')
        assert js('handlePreview().cells[0].w===1 && handlePreview().cells[0].d===2 && !floorPlan.history.length')
        page.mouse.down(button='right')
        page.mouse.up(button='right')
        assert js('handlePreview().cells[0].w===2 && handlePreview().cells[0].d===1 && !floorPlan.history.length')
        page.keyboard.press('Space')
        capture('grip')
        page.mouse.up()
        assert js('''worksite().fittings[1].y===7 && state.fittings[1].y===5 && floorPlan.history.length===1 &&
                     worksite().fittings[1].rot===1 && !state.fittings[1].rot && !floorPlan.selection && !building && state.money===foundingCash''')
        assert js('[camera.u,camera.v]') == origin
        page.keyboard.press('Control+z')
        assert js("worksite().fittings[1].y===5 && !worksite().fittings[1].rot && !floorPlan.history.length")

        # The same grip accepts a tap followed by a destination, including rotation.
        page.mouse.click(*point(7, 5))
        page.wait_for_function('!sceneDirty')
        capture('blueprint')
        for network in ('power', 'water', 'drain', 'flow'):
            page.locator(f'[data-edit="{network}"]').click()
            page.wait_for_function('!sceneDirty')
            assert js("floorPlan.layer") == network
            if network == 'drain':
                capture('drain')
        page.locator('[data-edit=flow]').click()
        assert not errors, errors[:2]
        assert js("floorPlan.selection?.fixture===1"), js("floorPlan.selection")
        page.locator('[data-edit=move]').click()
        page.mouse.click(*point(7, 7), button='right')
        assert js("building==='relocate' && worksite().rot===1 && state.rot===0 && !floorPlan.history.length")
        page.keyboard.press('Space')
        assert js("worksite().rot===0 && speed===1")
        page.keyboard.press('Space')
        page.mouse.click(*point(7, 7))
        assert js("worksite().fittings[1].y===7 && state.fittings[1].y===5 && worksite().fittings[1].rot===1")
        page.locator('[data-edit=undo]').click()
        assert js("worksite().fittings[1].y===5 && !floorPlan.history.length")
        assert not errors, errors[:2]
        page.mouse.click(*point(7, 5))
        page.locator('[data-edit=move]').click()
        page.mouse.click(*point(7, 7))
        assert js("state.time") == frozen

        # The parts tab must not cover the quote. The order stays reachable without scrolling.
        page.locator('[data-edit=palette]').click()
        for width, height in [(320, 480), (568, 320), (390, 844)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.wait_for_function('w=>camera.width===w && camera.height===world.getBoundingClientRect().height && !sceneDirty', arg=width)
            assert js("""() => {
                const tab=$('#catalogue').getBoundingClientRect(), quote=$('#planner').getBoundingClientRect()
                return (tab.right<=quote.left||tab.bottom<=quote.top) && ['compare','discard','order'].every(k=>{
                    const btn=$('[data-edit='+k+']'),r=btn.getBoundingClientRect()
                    return btn.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
                })
            }"""), (width, height)
        page.set_viewport_size({'width': 1320, 'height': 820})
        page.locator('[data-edit=palette]').click()

        # Undo a connector pin before touching previous edits. Escape protects the unfinished refit.
        page.locator('.matrix [data-plan=fan]').click()
        page.mouse.click(*point(1, 2))
        assert js("project.positions.length===1")

        # A category switch, prerequisite and request to leave must all preserve the unfinished pin.
        category('machines')
        assert js("project.positions.length===1 && floorPlan.history.length===1")
        page.locator('[data-prerequisite=catalog]').click()
        page.locator('#win-catalog [data-action=close]').click()
        assert js("project.positions.length===1 && floorPlan.history.length===1")
        page.locator('[data-tool=region]').click()
        page.locator('[data-edit=resume]').click()
        assert js("project.positions.length===1 && floorPlan.history.length===1")
        assert page.locator('#tools button.active').get_attribute('id') == 'planToggle'
        page.keyboard.press('Control+z')
        assert js("!project.positions.length && worksite().fittings[1].y===7")
        page.keyboard.press('Escape')
        assert js("!building && floorPlan.history.length===1")
        page.locator('[data-edit=remove]').click()
        page.keyboard.press('Escape')
        assert js("floorPlan.mode==='select' && !floorPlan.confirmExit")
        page.keyboard.press('Escape')
        page.locator('[data-edit=resume]').click()
        assert js("worksite().fittings[1].y===7 && state.fittings[1].y===5")
        page.locator('[data-edit=compare]').click()
        page.locator('.projection').wait_for(timeout=15000)
        capture('comparison')
        assert js("state.money===foundingCash")
        page.locator('[data-edit=order]').click()
        assert js("state.fittings[1].y===7 && state.money===foundingCash-7 && state.remodel && !floorPlan")
        page.wait_for_function('state.time>state.remodel.start+.3')
        capture('works')
        js('setSpeed(4)')
        page.wait_for_function('!state.remodel', timeout=15000)
        js('setSpeed(0)')
        page.locator('#planToggle').click()
        page.locator('.matrix [data-plan=tree]').click()
        page.mouse.click(*point(2, 1))
        assert js('floorPlan.result.issue && state.money===foundingCash-7')

        # Locate a conflict after panning away. Both the affected tile and the order remain unchanged.
        js("camera.u=1400;camera.v=700;render(state)")
        page.locator('[data-edit=problem]').click()
        page.wait_for_function('!sceneDirty')
        assert js("floorPlan.result.problem.x===2 && floorPlan.result.problem.y===1")
        assert js("([x,y])=>document.elementFromPoint(x,y)===world", point(2, 1))
        assert page.locator('[data-edit=order]').is_disabled()
        page.keyboard.press('Escape')
        assert page.locator('[data-edit=resume]').is_visible()
        page.locator('[data-edit=resume]').click()
        page.locator('[data-tool=region]').click()
        page.locator('[data-edit=discard]').click()
        assert js("!floorPlan && !state.objects.length")
        assert page.locator('#tools button.active').get_attribute('data-tool') == 'region'
        page.keyboard.press('Escape')

        # A first-hand observation should lead to the relevant machine or the plan.
        js("setSpeed(0);state=startShift(state.identity);panels.replaceChildren();personIndex=0;openPanel('worker')")
        feedback = page.locator('#win-worker .feedback')
        assert feedback.locator('[data-action^="interview:"]').count() == 3
        assert not feedback.locator('[data-action="interview:idea"]').count()
        click('interview:work')
        problem = feedback.locator('blockquote').inner_text()
        assert 'Bodenpresse' in problem and 'warten' not in problem
        capture('feedback')
        click('interview:idea')
        assert feedback.locator('blockquote').first.inner_text() == problem
        assert 'Bodenpresse' in feedback.locator('blockquote').last.inner_text()
        assert not feedback.locator('[data-action="interview:idea"]').count()
        feedback.locator('[data-action="panel:press0"]').click()
        assert page.locator('#win-press0').is_visible()

        # A real obstruction opens the existing diagnosis and leaves the conversation available.
        js("roster(state,mapOf(state));state.cart.stopped=true;personIndex=2;openPanel('worker')")
        click('interview:work')
        assert 'Teilewagen' in feedback.locator('.worker-answer blockquote').inner_text()
        money = js('state.money')
        feedback.locator('[data-action="problem:cart"]').click()
        assert page.locator('#win-constraints .meter-station.watched').inner_text().startswith('Teilewagen')
        assert page.locator('#win-constraints .meter-note').is_visible()
        page.locator('#win-constraints [data-action=close]').click()
        assert not js('floorPlan') and js('state.money') == money and feedback.is_visible()

        # Replacement on an existing foundation must be editable, cancellable and billed only once.
        js("panels.replaceChildren();state=startShift(state.identity);tradePress(state,state.presses[0]);openPanel('press0');updateUI(true)")
        money = js('state.money')
        click('tradePress')
        assert js("floorPlan.selection===worksite().presses[0] && !floorPlan.selection.removed && state.presses[0].removed")
        assert js('state.money') == money
        page.locator('[data-edit=discard]').click()
        assert js('state.money') == money and page.locator('#win-press0').is_visible()
        click('tradePress')
        order()
        assert js("!state.presses[0].removed && state.presses[0].buildUntil>state.time")
        assert js('state.money') == money - 160

        # A queued toolbox contract can use the installed cell after a single bench placement.
        js("""()=>{
            const s=state=startShift(state.identity,0,112350)
            arrangeWorkshop(s,0)
            s.money=445.75
            s.skills.push(1)
            if(!orderRemodel(s,finishPlan(s,1).plan)) throw Error('install metal cell')
            for(let i=0;i<5000&&s.remodel;i++) tick(s)
            selectOrder(s,{...s.contracts[1],qty:48})
            for(const w of s.workers) if(department(w)==='Verpackung') assignScope(s,w,{lines:[0]})
            for(const w of s.applicants) w.job='Lager'
            roster(s,mapOf(s))
            state=deserialize(serialize(s))
            updateUI(true)
        }""")
        panel = page.locator('#project')

        def open_bench_plan():
            category('machines')
            page.locator('#catalogue [data-plan=bench]').click()

            # The paused map needs a new frame to project the test camera before we read the tile coordinates.
            js('focusPlan([2.5,-2.5,0],1.45);sceneDirty=true')
            page.wait_for_function('!sceneDirty')
            assert '1/2' in panel.inner_text() and panel.locator('[data-sample=finish-metal]').is_visible()

        def place_bench():
            page.mouse.click(*point(2, -3))
            assert js('project.positions.map(p=>p.slice(0,2))') == [[2, -3]]

        open_bench_plan()
        place_bench()
        assert '2/2' in panel.inner_text() and 'Presse platzieren' not in panel.inner_text()
        assert '70 M' in panel.inner_text() and 'Werkzeugkästen' in panel.inner_text()
        assert '48 × Werkzeugkästen' in panel.inner_text()
        assert panel.locator('.plan-tools figcaption').all_text_contents() == ['Form- und Schneidlinie', 'Teilewagen', 'Packtisch']
        assert panel.locator('.plan-tools figure').nth(1).locator('strong').inner_text() == 'Pro Transportkraft inklusive'
        assert panel.locator('.plan-team figcaption').all_text_contents() == ['Fertigung', 'Transport', 'Verpackung']
        assert 'Karl · geteilt' in panel.locator('.plan-person').nth(1).inner_text()
        assert 'Kraft fehlt' in panel.locator('.plan-person').last.inner_text()

        # A vacancy icon and a wrapped machine name must not shift the other columns.
        for row in ('.plan-tools', '.plan-team'):
            for item in (':first-child', 'figcaption', 'strong'):
                tops = panel.locator(f'{row} figure > {item}').evaluate_all('els=>els.map(e=>e.getBoundingClientRect().top)')
                assert len(tops) == 3 and max(tops) - min(tops) < 1, (row, item, tops)
        assert 'Bei Baubeginn' in panel.inner_text() and 'Lohn bei Einstellung' in panel.inner_text()
        assert panel.locator('#orderPlan').text_content() == 'In Bauplan übernehmen'
        assert js("building==='bench' && !canRotate() && state.money===350.75 && !state.lines.length")
        capture('linked-bench')
        page.locator('#revisePlan').click()
        assert page.locator('#orderPlan').is_disabled() and js('canRotate()')
        assert not panel.locator('.plan-team').count() and not js('state.jobAds?.length')
        place_bench()
        page.locator('#orderPlan').click()
        assert js('floorPlan.result.cost===70 && worksite().lines[0].product===1 && !state.lines.length')
        assert not js('state.jobAds?.length')
        page.locator('[data-edit=discard]').click()
        assert js('!floorPlan&&!state.lines.length&&!state.jobAds?.length&&state.money===350.75')
        open_bench_plan()
        place_bench()
        page.locator('#orderPlan').click()
        order()
        assert js("state.money===280.75 && state.objects.length===2 && state.lines[0].product===1")
        assert js("state.jobAds") == ['Verpackung']
        assert js("state=deserialize(serialize(state));state.workers.length===9&&state.lines.length===1")
        assert js("state.jobAds") == ['Verpackung']

        # A new road tile needs one click, with the same tool ready for the next field.
        js("setSpeed(0);setHints('off');state=startShift(state.identity);state.money=800;panels.replaceChildren();updateUI(true)")
        category('ways')
        page.locator('#catalogue [data-plan=road]').click()
        for n, x in enumerate((8, 9), start=1):
            js("x=>{focusMap(...iso(x+.5,13.5,.4),1.2,false);projectCamera();render(state)}", x)
            if n==1:
                # A tiny movement across a cell edge still places only the tile at release.
                a, b = js("""x=>{
                    const margin=1.65/(Math.hypot(dx,dy)*camera.scale)
                    return [x-margin,x+margin].map(x=>{
                        const [u,v]=iso(x,13.5),r=world.getBoundingClientRect()
                        return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
                    })
                }""", x)
                page.mouse.move(*a)
                assert js('tileUnderPointer()') == [x-1, 13], js('tileUnderPointer()')
                page.mouse.down()
                page.mouse.move(*b)
                assert js('!drag.moved && tileUnderPointer()[0]===8'), js('[drag.moved,tileUnderPointer()]')
                page.mouse.up()
            else:
                page.mouse.click(*point(x, 13))
            assert js("""n=>building==='road'&&floorPlan.history.length===n&&count(worksite(),'road')===n&&
                !count(state,'road')&&state.money===800&&!floorPlan.catalogue""", n)
            assert js("x=>worksite().objects.some(o=>o.type==='road'&&o.x===x&&o.y===13)", x)
        page.mouse.click(*point(9, 13))
        assert js("building==='road'&&floorPlan.history.length===2&&placementError==='Schon gebaut'"), js('[building,placementError,tileUnderPointer()]')
        order()
        assert js("count(state,'road')===2&&state.money===790")
        assert not errors, errors[:2]
        print(engine.name, 'construction OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
