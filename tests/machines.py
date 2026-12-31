"""Follow the first blocked delivery, compare refits and keep watches attached to the right machine."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, prepare_shared_lines, press, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check_staff_tracking(browser):
    for width in (1366, 390):
        touch = width < 500
        page = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=touch, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), wait_until='domcontentloaded', timeout=30000)
        found_company(page, touch=touch)
        page.set_default_timeout(10000)
        js = page.evaluate
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            const s=state=startShift(state.identity,0,112350)
            arrangeWorkshop(s,0)
            s.autoBuy=s.autoOrder=s.talks=false
            for(const name of ['Rita Brandt','Max Schuster']) {
                Object.assign(s.applicants[0],{job:'Transport',name,trait:0})
                if(!hire(s,0)) throw Error('missing driver')
            }
            for(let i=0;i<115;i++) tick(s,.1,false)
            openStation(s,mainTables(s)[1])
            updateUI(true)
        }""")
        window = page.locator('#win-table1')
        press(window.locator('[data-action="stationTab:staff"]'), touch=touch)
        js("window.focusSource=document.querySelector('#win-table1')")
        press(window.locator('[data-action="stationCrew:Transport"]'), touch=touch)
        assert window.locator('.driver-rows button').count() == 3
        assert js('following===null')
        press(window.locator('[data-action="stationCrew:Verpackung"]'), touch=touch)
        assert js("""(()=>{
            const win=document.querySelector('#win-table1')
            const serial=state.workers.find(w=>w.name==='Lotte Kurz').serial
            return following?.win===win&&following.workerSerial===serial&&win===focusSource&&!speed
        })()""")
        page.wait_for_function("""()=>{
            const index=state.workers.findIndex(w=>w.serial===following?.workerSerial)
            const hit=hits.find(h=>h.id==='worker:'+index&&h.flow)
            if(!hit||!flowShade) return false
            const [u,v]=iso(...staffPoint(state,state.workers[index]))
            const box=world.getBoundingClientRect()
            const x=camera.x+u*camera.scale,y=camera.y+v*camera.scale
            const mask=flowShade.getContext('2d')
            const alpha=mask.getImageData(x*flowShade.width/camera.width,y*flowShade.height/camera.height,1,1).data[3]
            return document.elementFromPoint(box.x+x,box.y+y)===world&&alpha<30&&mask.getImageData(3,3,1,1).data[3]>130
        }""")
        assert js("""()=>{
            const index=state.workers.findIndex(w=>w.serial===following.workerSerial)
            const agent=state.workers[index].agent
            const original={...agent}
            Object.assign(agent,{x:4,y:3,dx:1,dy:0,frac:.35})
            render(state)
            const hit=hits.find(h=>h.id==='worker:'+index&&!h.flow)
            const cutaway=hit&&focusPoints.some(p=>p.u===hit.u+hit.w/2&&p.hidden)
            Object.assign(agent,original)
            render(state)
            return cutaway
        }""")

        # Both map tools must suspend the current watch and return to the same worker.
        if not touch:
            serial = js('following.workerSerial')
            for key in ('region', 'plan'):
                page.locator(f'#tools [data-tool={key}]').click()
                page.wait_for_function('!sceneDirty')
                assert js('!following && toolView.tracking?.workerSerial') == serial
                page.keyboard.press('Escape')
                window.wait_for()
                page.wait_for_function('!sceneDirty')
                assert js('following?.win===focusSource && following.workerSerial') == serial

        # A click on a specific transport row follows that employee through actual work.
        press(window.locator('[data-action="stationCrew:Transport"]'), touch=touch)
        press(window.locator('.driver-rows button').filter(has_text='Rita Brandt'), touch=touch)
        assert js("state.workers.find(w=>w.serial===following?.workerSerial)?.name==='Rita Brandt'")
        assert js("""()=>{
            const s=state,w=s.workers.find(w=>w.serial===following.workerSerial)
            const [x,y]=staffPoint(s,w),before=cameraPosition()
            for(let i=0;i<5500;i++) {
                tick(s,step/secondsPerDay,false)
                const [u,v]=staffPoint(s,w)
                if(Math.hypot(u-x,v-y)>.3) break
            }
            render(s)
            return following?.workerSerial===w.serial&&Math.hypot(camera.u-before.u,camera.v-before.v)>10
        }""")
        if touch:
            page.locator('#plus').tap()
        else:
            point = js("""()=>{
                const room=locationRoom(following.win)
                const box=world.getBoundingClientRect()
                return [box.x+(room.left+room.right)/2,box.y+(room.top+room.bottom)/2]
            }""")
            page.mouse.move(*point)
            page.mouse.down()
            page.mouse.move(point[0]+22,point[1],steps=4)
            page.mouse.up()
        assert js('following===null && panels.lastElementChild===focusSource')
        assert not errors, errors[:2]
        print(f'{browser.browser_type.name} {width} staff selection, lighting, tracking and manual camera OK')
        page.close()


def check_relief(page):
    # The paused view after a real smoke break must agree across both hovers and the two personnel files.
    page.set_viewport_size({'width': 360, 'height': 800})
    page.evaluate("""()=>{
        setSpeed(0)
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        arrangeWorkshop(s,0)
        s.talks=false
        Object.assign(s.applicants[0],{job:'Fertigung',name:'Helga Dorn',ability:2,trait:3})
        hire(s,0)
        for(let i=0;i<44*secondsPerDay/step;i++) tick(s,step/secondsPerDay,true)
        state=deserialize(serialize(s))
        openPanel('press0')
        updateUI(true)
    }""")
    window = page.locator('#win-press0')
    window.locator('[data-action="stationTab:staff"]').tap()
    for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
        page.evaluate("""code=>{
            setLanguage(code)
            updateUI(true)
            const s=state,p=s.presses[0],w=s.workers.at(-1),owner=s.workers[0]
            const hover=stationHover(s,p,retrofitQuote(s,p,true),false)
            const note=dutyNote(s,w,'tip')
            if(!hover.includes(note)||!note.includes(owner.name)||!note.includes(tr('Raucherpause'))||
                !staffDossier(s,owner).includes(w.name)||!staffDossier(s,w).includes(owner.name)||
                !staffTask(s,w).includes(tr('Bodenpresse'))) throw Error('relief '+code)
        }""", lang)
        assert window.locator('.station-person').inner_text().startswith('Helga Dorn')
        note = window.locator('.crew-place + .relief-note')
        assert 'Erna Kroll' in note.inner_text()
        assert ('Raucherpause' in note.inner_text()) == (lang == 'de')
        assert window.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')

    # A worker returning from the yard takes over the same station without reopening the inspector.
    page.evaluate("""()=>{
        setLanguage('de')
        for(let i=0;i<14*secondsPerDay/step;i++) tick(state,step/secondsPerDay,true)
        updateUI(true)
    }""")
    assert window.locator('.station-person').inner_text().startswith('Erna Kroll')
    assert not window.locator('.relief-note').count()
    window.locator('[data-action=close]').tap()
    page.set_viewport_size({'width': 1440, 'height': 850})


def check_gauges(page):
    # The window must match the painted readings, including thresholds and fractional wear.
    page.evaluate("""()=>{
        setSpeed(0)
        panels.replaceChildren()
        const s=state=startShift(state.identity,1),p=s.presses[0]
        const [x,y]=equipmentPoint(p)
        s.job=null
        p.usage=.14
        openPanel('press0')
        for(const [health,smog,heat] of [[92,0,0],[44.9,179,319],[19.9,180,320]]) {
            p.health=health
            s.air={[cell(x,y)]:[smog,heat]}
            updateUI(true)
            const labels=[],bars=[],text=ctx.fillText,bar=machineBar
            ctx.save()
            try {
                ctx.fillText=value=>labels.push(value)
                machineBar=(x,y,w,ratio,color)=>bars.push([ratio,color])
                detailedGauges(p,smog,heat)
            } finally {
                ctx.fillText=text
                machineBar=bar
                ctx.restore()
            }
            const gauges=$('#win-press0 .machine-gauges')
            const rows=gauges.querySelectorAll('div')
            if(rows.length!==4||gauges.querySelectorAll('i').length!==2) throw Error('Missing readings')
            rows.forEach((row,i)=>{
                const [label,track,value]=row.children
                if(label.textContent!==labels[i*2]||value.textContent!==labels[i*2+1]||
                   row.style.getPropertyValue('--reading')!==bars[i][1]||
                   Math.abs(parseFloat(track.style.getPropertyValue('--fill'))-bars[i][0]*100)>.001)
                    throw Error('Gauge mismatch: '+row.textContent)
            })
        }
    }""")
    page.locator('#win-press0 .title [data-action=close]').click()


def check_time_legend(page):
    js = page.evaluate
    js("""setSpeed(0);panels.replaceChildren();state=startShift(state.identity);logFloorWork(state,0)
          state.floorLog.machines[shiftKey(state,state.presses[0])]='w'.repeat(28)+'s'.repeat(18)+'i'.repeat(14)
          state.floorLog.staff[employee(state,0).serial]='wwwwttpp'
          openPanel('press0');updateUI(true)""")
    panel = page.locator('#win-press0')
    bar = panel.locator('.time-bar')
    preview = page.locator('#buttonHelp .time-legend')
    pinned = panel.locator('.time-legend')

    # Keyboard users may dismiss just the preview, or pin the same keys with Space.
    panel.locator('[data-action="stationTab:staff"]').focus()
    for stop in panel.locator('.station-flow button,.station-history button').all():
        page.keyboard.press('Tab')
        assert stop.evaluate('b=>document.activeElement===b && !!buttonHelp(b)')
    page.keyboard.press('Tab')
    assert panel.locator('.stock-track').evaluate('el=>document.activeElement===el')
    page.keyboard.press('Tab')
    # Focus can scroll the summary into view before the keyboard preview opens.
    bar.evaluate("el=>el.scrollIntoView({block:'center'})")
    preview.wait_for()
    assert preview.locator('b').all_inner_texts() == ['47 %', '30 %', '23 %']
    page.keyboard.press('Escape')
    assert preview.is_hidden() and panel.is_visible()
    page.keyboard.press('Space')
    assert pinned.is_visible() and preview.is_hidden() and js('!speed')

    # Staff have their own legend. A short tap pins it through a production update.
    panel.locator('[data-action="stationTab:staff"]').tap()
    assert pinned.is_hidden()
    bar.tap()
    js("state.floorLog.staff[employee(state,0).serial]='wwwp';updateUI(true)")
    assert pinned.is_visible() and 'Pause' in pinned.inner_text() and '75 %' in pinned.inner_text()
    bar.tap()
    assert pinned.is_hidden() and preview.is_hidden()
    panel.locator('.title [data-action=close]').click()


def check_station_flow(page, capture):
    js = page.evaluate
    for width, height in ((1440, 850), (360, 800)):
        page.set_viewport_size({'width': width, 'height': height})
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,22)
            s.productionMode='rope'
            s.paceStation='cart'
            s.reserveSize='small'
            for(const [i,n] of [0,1,3].entries()) {
                s.presses[0].buffer=n
                s.presses[1].buffer=4-n
                logFloorWork(s,i)
            }
            s.presses[0].buffer=5
            s.presses[1].buffer=1
            openPanel('press1')
            render(s)
            updateUI(true)
        }""")
        window = page.locator('#windows > :last-child')
        diagram = window.locator('.station-flow')

        def go(selector):
            control = window.locator(selector)
            (control.tap if width == 360 else control.click)()

        def fully_visible(item):
            return item.evaluate('d=>d.getBoundingClientRect().bottom<=d.closest(".content").getBoundingClientRect().bottom')

        # Serial stages lead to the cart. A single cart forks to the two distinct packing tables.
        role = window.locator('.station-role')
        assert role.inner_text() == 'Benötigter Beruf · Fertigung'
        assert 'Kastenschalen' in diagram.locator('.in').inner_text()
        assert '5 / 6' in diagram.locator('.in').inner_text() and '1 / 6' in diagram.locator('.out').inner_text()
        assert 'Teilewagen' in diagram.locator('.out').inner_text()
        assert not window.locator('.retrofit-offer').count()
        assert fully_visible(diagram)
        history = window.locator('.station-history')
        track = history.locator('.stock-track')
        assert fully_visible(track)
        if width == 360:
            # Wider fallback fonts wrap the product name below the driver on Linux.
            wide = page.add_style_tag(content='#win-press1 * {letter-spacing:1px !important}')
            assert fully_visible(track)
            wide.evaluate('style=>style.remove()')
        assert 'Kastenschalen' in track.get_attribute('aria-label')
        assert history.locator('.stock-head strong').inner_text() == 'Jetzt 5 / 6'
        assert not history.locator('.stock-target').count()
        assert history.locator('.stock-bars .empty').count() == 1
        assert history.locator('.stock-bars .low').count() == 1
        go('.stock-track')
        assert 'Durchschnitt 1,3' in history.locator('output').inner_text()
        if width == 1440:
            track.focus()
            page.keyboard.press('Home')
            assert track.get_attribute('aria-valuenow') == '0'
            page.keyboard.press('ArrowRight')
            js('state.presses[0].health--;updateUI(true)')
            assert track.evaluate('t=>document.activeElement===t && t.getAttribute("aria-valuenow")==="1"')
            page.keyboard.press('End')
            assert '5 Stück' in history.locator('output b').inner_text()
        before = js('serialize(state)')
        go('[data-action="stationBuffer:out"]')
        assert 'Werkzeugkästen' in track.get_attribute('aria-label')
        assert history.locator('.stock-head strong').inner_text() == 'Jetzt 1 / 6'
        assert history.locator('.stock-target').is_visible()
        assert history.locator('.stock-key').inner_text() == 'Pufferziel 4'
        assert history.locator('.stock-bars i.low:last-child').get_attribute('data-qty') == '1'
        # The forklift driver also has Transport as a trade, even before the first tick.
        assert diagram.locator('.out button').get_attribute('data-action') == 'inspectCart:2:0:output'
        capture(f'flow-{width}')
        go('.station-flow .out button')
        assert window.get_attribute('id') == 'win-cart'
        assert window.locator('.haul-person').is_visible()

        # The cart has a third stock column for its own load between pickup and delivery.
        assert diagram.locator('.station-stock').evaluate_all('''stocks=>{
            const [a,b,c]=stocks.map(s=>s.getBoundingClientRect())
            return stocks.length===3 && a.right+4<=b.left && b.right+4<=c.left
        }''')
        assert diagram.locator('.out button').count() == 2
        go('.station-flow .out button:last-of-type')
        assert window.get_attribute('id') == 'win-table1'
        assert role.inner_text() == 'Benötigter Beruf · Verpackung'
        go('.title [data-action=close]')
        assert window.get_attribute('id') == 'win-cart'
        go('.title [data-action=close]')
        assert window.get_attribute('id') == 'win-press1'
        assert history.locator('[data-action="stationBuffer:out"]').get_attribute('aria-pressed') == 'true'
        go('[data-action="stationBuffer:in"]')
        assert history.locator('.stock-head strong').inner_text() == 'Jetzt 5 / 6'
        assert js('serialize(state)') == before

        # A missing operator remains visible even if there is no order and the station tab changes.
        js('state.job=null;state.posts[1]=null;updateUI(true)')
        assert role.inner_text() == 'Benötigter Beruf · Fertigung · ⚠ Unbesetzt'
        go('[data-action="stationTab:staff"]')
        assert role.is_visible() and window.locator('.station-role.vacant').count() == 1
        js('assignPosts(state);updateUI(true)')
        assert role.inner_text() == 'Benötigter Beruf · Fertigung'

        # The shop draws steel from the warehouse and pays only for processing at each stroke.
        js("""()=>{
            panels.replaceChildren()
            const s=state
            s.money=0
            const stamp=s.objects.find(o=>o.type==='stamp')
            for(let i=0;i<1200&&stationData(s,stamp).cause!=='money';i++) tick(s)
            openStation(s,stamp)
            render(s)
            updateUI(true)
        }""")
        assert 'Geld für Verarbeitung fehlt' in window.locator('.station-state').inner_text()
        assert 'Stahlblech' in diagram.locator('.in').inner_text() and 'Gehäuse' in diagram.locator('.out').inner_text()
        assert '0,04' in diagram.locator('.here').inner_text()
        assert fully_visible(diagram)
        assert 'Stahlblech' in track.get_attribute('aria-label')
        go('[data-action="stationBuffer:out"]')
        assert 'Gehäuse' in track.get_attribute('aria-label')
        capture(f'stamp-{width}')
        go('.station-flow .out button')
        assert 'Schweißerei' in diagram.locator('.here').inner_text()
        go('[data-action=stationBack]')
        assert 'Stanzerei' in diagram.locator('.here').inner_text()

        # Only the current lot goes to the side gate. Its packed count excludes all previous sales.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            const a=commissionAsset(s,{...footprint('press',1,1,0),health:100})
            const b=commissionAsset(s,footprint('bench',8,8,0))
            s.objects.push(a,b)
            if(!commission(s,a,b)) throw Error('Missing line')
            Object.assign(s.lines[0],{done:57,qty:12,remaining:9,packed:2})
            openStation(s,b)
            render(s)
            updateUI(true)
        }""")
        assert 'Abholung' in diagram.locator('.out').inner_text()
        assert '3 / 12' in diagram.locator('.out').inner_text()
        go('[data-action="stationBuffer:out"]')
        assert history.locator('.stock-head strong').inner_text() == 'Jetzt 3 / 12'
        go('.station-flow .in button')
        assert js("inspectedMachine(state,panels.lastElementChild)===lineMachine(state,state.lines[0].id)")

        # A shared welder must follow its toolbox order, including a missing intermediate input.
        prepare_shared_lines(page)
        js("""()=>{
            panels.replaceChildren()
            const s=state
            s.network.buyParts=false
            const welder={...footprint('join',2,3,0),health:100,status:'Fehlt · Gehäuse'}
            s.objects.push(welder)
            openStation(s,welder)
            render(s)
            updateUI(true)
        }""")
        before = js('serialize(state)')
        assert js('state.job.product===0 && state.lines[0].product===1 && state.lines[0].remaining>0')
        assert 'Gehäuse' in diagram.locator('.in').inner_text()
        go('.station-flow .in button')
        parts = page.locator('#win-parts')
        assert js("""(()=>{
            const a=$('#win-parts').partAdvice
            return a?.proposal===1 && a.line===1 && a.part==='join'
        })()""")
        chain = parts.locator('[data-output=join]')
        assert 'Werkzeugkästen' in chain.inner_text() and 'Stanzerei' in chain.inner_text()
        go('.title [data-action=close]')
        assert 'Schweißerei' in diagram.locator('.here').inner_text()
        assert js('serialize(state)') == before

        # With no compatible order, the same control opens the actual part's standard page.
        js('state.lines[0].remaining=0;state.orderQueue=[];updateUI(true)')
        go('.station-flow .in button')
        assert page.locator('#win-component').is_visible() and js("selectedPart==='stamp'")
    page.set_viewport_size({'width': 1440, 'height': 850})


def check_component_crew(page):
    js = page.evaluate
    panel = page.locator('#win-object')
    teams = panel.locator('.station-team button')

    # A component shop and its consumer have the same trade but different operators.
    for width in (1366, 320):
        page.set_viewport_size({'width': width, 'height': 850})
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            sharedBreaks(s,false)
            s.autoBuy=s.autoOrder=s.talks=s.network.buyParts=false
            for(let i=0;i<1200;i++)tick(s,step/secondsPerDay,true)
            openStation(s,s.objects.find(o=>o.type==='stamp'))
            render(s)
            updateUI(true)
        }""")
        press(panel.locator('[data-action="stationTab:staff"]'), touch=width == 320)
        assert teams.locator('strong').all_text_contents() == ['Stanzerei', 'Transport', 'Schweißerei']
        assert js("[...document.querySelectorAll('.station-team button')].every(b=>buttonHelp(b)&&b.scrollWidth<=b.clientWidth+1)")
        people = js("""()=>{
            const s=state,at=type=>operatorSlot(s,s.objects.find(o=>o.type===type)).worker
            return [at('stamp'),employee(s,2),at('join')].map(w=>[w.serial,w.name])
        }""")
        for i in [1, 2, 0]:
            press(teams.nth(i), touch=width == 320)
            assert teams.nth(i).get_attribute('aria-pressed') == 'true'
            assert people[i][1] in panel.locator('.station-person').inner_text()
            assert js("following?.workerSerial") == people[i][0]
            assert js("inspectedMachine(state,panels.lastElementChild).type==='stamp'")

    # Every component type gets the same team strip, even without an operator or a local consumer.
    assert js("""()=>{
        for(const type of Object.keys(departments)){
            const s=startShift(state.identity,0,112350)
            const o=installBuilding(s,footprint(type,8,8,0))
            const d=stationData(s,o)
            const team=stationTeam(s,d,{})
            if(!team.tiles.includes('stationCrew:Transport')||!team.tiles.includes('Unbesetzt')) throw Error(type)
            o.operator=s.posts[0]
            if(stationTeam(s,stationData(s,o),{}).current.worker!==employee(s,0)) throw Error(type)
        }
        return true
    }""")

    # A single shared shelf can serve multiple departments. Follow a real load through a save.
    assert js("""()=>{
        let s=startShift(state.identity,1,112350)
        s.network.buyParts=false
        const team=()=>stationTeam(s,stationData(s,s.objects.find(o=>o.type==='stamp')),{crewTrade:'Transport'})
        const first=employee(s,2)
        for(let i=0;i<6000&&!partTrip(s,first);i++)tick(s,step/secondsPerDay,true)
        if(!partTrip(s,first)||team().current.worker!==first) throw Error('missing component trip')
        s=deserialize(serialize(s))
        const carrier=team().current.worker
        if(carrier?.serial!==first.serial||!partTrip(s,carrier)) throw Error('lost trip')
        const second=installBuilding(s,footprint('join',8,8,0))
        const stamp=s.objects.find(o=>o.type==='stamp')
        const other=stationTeam(s,stationData(s,stamp),{crewTrade:machineKey(second)})
        if(other.station!==second) throw Error('second consumer')
        s.applicants[0].job='Transport'
        if(!hire(s,0)) throw Error('missing second driver')
        roster(s,mapOf(s))
        const extra=s.workers.at(-1)
        if(team().drivers.length!==2) throw Error('drivers')
        const selected=stationTeam(s,stationData(s,stamp),{crewTrade:'Transport',crewDriver:extra.serial})
        if(selected.current.worker!==extra) throw Error('wrong driver')
        for(const scope of [{lines:[1]},{product:0}]) {
            extra.assignment=scope
            if(team().drivers.includes(extra)) throw Error('scope')
        }
        delete extra.assignment
        extra.plantId=1
        if(team().drivers.includes(extra)) throw Error('other works')
        return true
    }""")
    # A cart assigned to the line intake may collect its frames from the welder, not supply
    # the punch upstream of that welder. Neither shop owns a cart assigned only to final pickup.
    assert js("""()=>{
        let s=startShift(state.identity,1,112350)
        const serial=s.posts[2]
        const assigned=(type)=>stationTeam(s,stationData(s,s.objects.find(o=>o.type===type)),
          {crewTrade:'Transport'}).drivers.some(w=>w.serial===serial)
        const driver=workerBySerial(s,serial)
        const scope={lines:[0],routes:{0:{machine:1,direction:'before'}}}
        if(!assignScope(s,driver,scope)||assigned('stamp')||!assigned('join')) return false
        s=deserialize(serialize(s))
        if(assigned('stamp')||!assigned('join')) return false
        return assignScope(s,workerBySerial(s,serial),{lines:[0],routes:{0:{machine:2,direction:'after'}}})&&
          !assigned('stamp')&&!assigned('join')
    }""")
    # During sickness the receiver may collect the batch. The actual trip takes precedence.
    assert js("""()=>{
        const s=startShift(state.identity,1,112350)
        s.workers[2].sick=6
        s.revision++
        s.talks=s.network.buyParts=s.autoOrder=false
        const stamp=s.objects.find(o=>o.type==='stamp'),join=s.objects.find(o=>o.type==='join')
        const crew=()=>stationTeam(s,stationData(s,stamp),{crewTrade:'Transport'}).current
        if(crew().status!=='Krankgeschrieben') throw Error('missing absence')
        for(let i=0;i<5000;i++){
            tick(s)
            const load=s.partLoads.find(b=>b.type==='stamp'&&b.carrying)
            if(load) return crew().worker?.serial===load.worker&&load.worker===join.operator&&crew().job==='Fertigung'
        }
        return false
    }""")

    # Two presses can make the same housing. Only the machine that supplied the load owns the trip.
    assert js("""()=>{
        for(const absent of [true,false]){
            let s=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            if(absent)s.workers[2].sick=6
            s.autoOrder=s.talks=s.network.buyParts=false
            const old=s.objects.find(o=>o.type==='stamp')
            old.stopped=true
            const second=installBuilding(s,footprint('stamp',8,8,0))
            second.output=s.network.parts.stamp=12
            s.revision++
            const carries=(id,serial)=>{
                const o=s.objects.find(o=>o.assetId===id)
                return stationTeam(s,stationData(s,o),{crewTrade:'Transport'}).drivers.some(w=>w.serial===serial)
            }
            let seen=false
            for(let i=0;i<5000;i++){
                tick(s)
                const b=s.partLoads.find(b=>b.type==='stamp'&&b.carrying)
                if(!b)continue
                for(let j=0;j<2;j++){
                    if(carries(old.assetId,b.worker)||!carries(second.assetId,b.worker)) throw Error('wrong pickup')
                    s=deserialize(serialize(s))
                }
                seen=true
                break
            }
            if(!seen)throw Error('missing pickup')
        }
        return true
    }""")

    # A blocked run belongs to the right shelf even if the shop itself is stopped.
    assert js("""()=>{
        const s=startShift(state.identity,1,112350)
        s.talks=false
        const join=s.objects.find(o=>o.type==='join')
        join.stopped=true
        join.output=s.network.parts.join=12
        s.objects.push(...[[3,2],[4,2],[2,1]].map(([x,y])=>footprint('wall',x,y,0)))
        s.revision++
        for(let i=0;i<1800;i++)tick(s)
        const team=stationTeam(s,stationData(s,join),{crewTrade:'Transport'})
        const driver=team.current.worker
        return driver===employee(s,2)&&driver.agent?.activity==='blockedParts'&&driverTask(s,driver).includes('Wartet')
    }""")

    # The welder serves line 1. Its team must not borrow a driver restricted to the can presses.
    js("panels.replaceChildren()")
    prepare_shared_lines(page)
    assert js("""()=>{
        const s=state,l=s.lines[0]
        const welder=installBuilding(s,footprint('join',2,3,0))
        const press=lineMachine(s,l.id)
        const driver=employee(s,2)
        const team=key=>stationTeam(s,stationData(s,welder),{crewTrade:key})
        driver.assignment={lines:[0]}
        if(team('Transport').drivers.includes(driver)) throw Error('borrowed handler')
        driver.assignment={lines:[l.id]}
        const post=team(machineKey(press))
        return team('Transport').drivers.includes(driver)&&post.station===press&&post.line===l
    }""")
    page.set_viewport_size({'width': 1440, 'height': 850})



def check_station_crew(page, capture):
    js = page.evaluate
    panel = page.locator('#win-object')
    selected = panel.locator('.station-team [aria-pressed=true]')

    def tap(action):
        panel.locator(f'[data-action="{action}"]').tap()

    for width in (1366, 320, 360):
        page.set_viewport_size({'width': width, 'height': 850})
        js("panels.replaceChildren();setHints('off')")
        prepare_shared_lines(page)
        js("""()=>{
            const s=state,l=s.lines[0]
            for(const w of s.workers) if(department(w)==='Verpackung') assignScope(s,w,{lines:[0]})
            roster(s,mapOf(s))
            for(const w of s.applicants) w.job='Lager'
            l.parts=l.packed=6
            l.state='Personal fehlt'
            openStation(s,lineMachine(s,1))
            updateUI(true)
        }""")
        tap('stationTab:staff')
        assert 'Fertigung' in selected.inner_text()
        assert panel.locator('.station-team strong').all_text_contents() == ['Fertigung', 'Transport', 'Verpackung']
        assert js("[...document.querySelectorAll('.station-team button')].every(b=>buttonHelp(b)&&b.scrollWidth<=b.clientWidth+1)")
        tap('stationCrew:Transport')
        assert 'geteilt' in selected.inner_text() and 'Karl Müller' in panel.locator('.station-person').inner_text()
        assert 'Hauptlinie, Linie 1' in panel.locator('.crew-place').inner_text()
        assert panel.locator('[data-action="stationTrain:2"]').is_visible()
        tap('stationSpot')
        assert 'Transport' in selected.inner_text()
        tap('stationCrew:Verpackung')
        assert 'Unbesetzt' in selected.inner_text()
        tap('advertiseJob:Verpackung')
        assert js('state.jobAds') == ['Verpackung'] and 'Stelle ausgeschrieben' in panel.inner_text()

        # Keep the existing assignment editor and let a shared worker take over immediately.
        if width == 360:
            tap('staffFor:Verpackung')
            page.locator('#win-staffing [data-action="staffScope:3"]').tap()
            page.locator('#win-staffScope [data-action="staffMode:all"]').tap()
            page.locator('#win-staffScope [data-action=applyStaff]').tap()
            page.locator('#win-staffing [data-action=close]').tap()
            assert js('state.lines[0].crew[1]===3') and 'geteilt' in selected.inner_text()
            continue

        # A reply and a second matching letter must each appear once. Keep the requested worker in focus.
        js("""()=>{
            const s=state
            labourMonth(s)
            s.applicants.unshift({...candidate(s),job:'Verpackung',name:'Lotte Binder'})
            panels.replaceChildren()
            openStation(s,lineBench(s,1))
            updateUI(true)
        }""")
        tap('stationTab:staff')
        assert 'Verpackung' in selected.inner_text()
        assert '6 × Werkzeugkästen' in panel.inner_text() and 'Lotte Binder' in panel.locator('.crew-letter').inner_text()
        assert panel.locator('.machine-gauges b').count() == 3
        assert 'Zustand' not in panel.locator('.machine-gauges').inner_text()
        capture(f'bench-vacancy-{width}')

        # The background window can temporarily lose its last row and clamp its scroll position.
        application = panel.locator('[data-action^="showApplicant:"]')
        application.evaluate("b=>b.scrollIntoView({block:'center'})")
        offset = panel.locator('.content').evaluate('el=>el.scrollTop')
        application.tap()
        page.locator('#win-hire [data-action=close]').tap()
        assert 'Verpackung' in selected.inner_text()
        assert panel.locator('.content').evaluate('el=>el.scrollTop') == offset
        application.tap()
        letter = page.locator('#win-hire .letter:focus')
        assert 'Lotte Binder' in letter.inner_text()
        assert letter.locator('.crew-place').inner_text() == 'Verpackung · Linie 1 · Packtisch'
        assert page.locator('#win-hire .hire-inbox').first.locator('.letter').count() == 2
        letter.locator('[data-action^="hire:"]').tap()
        page.locator('#win-hire [data-action=close]').tap()
        assert 'Lotte' in selected.inner_text() and not panel.locator('.crew-letter').count()
        assert 'Packkraft unterwegs' in panel.locator('.station-state').inner_text()
        assert 'Noch keine Messung' in panel.inner_text()
        assert js("""()=>{
            const s=state,l=s.lines[0],o=lineBench(s,1)
            if(stationRole(s,o).vacant||l.packed!==6||l.done) return false
            let working=false
            for(let i=0;i<1200;i++) {
                tick(s,.1,false)
                if(l.packed&&stationData(s,o).status==='Läuft') working=true
                if(l.parts<6&&l.done>0) return working
            }
            return false
        }""")
    js('panels.replaceChildren()')
    page.set_viewport_size({'width': 1440, 'height': 850})


def check_production_card(page):
    js = page.evaluate
    js('setSpeed(0);panels.replaceChildren();state=startShift(state.identity);updateUI(true)')
    card = page.locator('[data-deal="production"]')
    badge = card.locator('.production-warning')
    assert 'Läuft' in card.inner_text() and badge.is_hidden()
    overview = card.evaluate('b=>buttonHelp(b)')
    card.tap()
    assert js("panels.lastElementChild.id==='win-production'")

    # The permanent switch and Hilde's preview must use the same name as the temporary recommendation.
    desk = page.locator('#win-production')
    assert not desk.locator('.desk-tabs').count()
    pace = desk.locator('.control-page [data-action="lineControl:choose/rope"]')
    assert pace.inner_text() == js('tr(remedyLabels.rope)') == 'Engpasstakt'
    desk.locator('[data-action="drumLesson:start"]').tap()
    for _ in range(2):
        desk.locator('[data-action="drumLesson:next"]').tap()
    assert 'Vorschau · Engpasstakt' in desk.locator('.lesson.step-3').inner_text()
    desk.locator('[data-action="drumLesson:done"]').tap()
    assert pace.get_attribute('aria-pressed') == 'false'
    pace.tap()
    assert pace.inner_text() == '✓ Engpasstakt' and js("state.productionMode==='rope'")
    desk.locator('.control-page [data-action="lineControl:choose/push"]').tap()
    page.locator('#win-production .title [data-action=close]').click()

    # Keep one button and one press while a warning becomes a stoppage and clears.
    card.focus()
    press = card.locator('svg:has(.production-warning)').element_handle()
    for health, tone in [(18, 'soon'), (0, 'late'), (98, 'normal')]:
        js('h=>{state.presses[0].health=h;updateUI(true)}', health)
        assert card.get_attribute('data-tone') == tone
        assert card.evaluate('(b,icon)=>document.activeElement===b && b.contains(icon)', press)
        assert badge.is_visible() == (tone != 'normal')
        assert (card.evaluate('b=>buttonHelp(b)') == overview) == (tone == 'normal')

    # One packer at a full table still works, even when both presses are backing up.
    js("""state.posts[4]=null;state.waiting=bufferLimit(state,'pack');state.packSpeed=.4;state.cart.load=3
          for(const p of state.presses) p.state='Ausgabe voll'
          updateUI(true)""")
    assert 'Personal am Limit' in card.inner_text() and card.get_attribute('data-tone') == 'soon'
    js('state.job=null;updateUI(true)')
    assert 'Kein Auftrag' in card.inner_text() and badge.is_hidden()


def play(engine):
    with engine.launch() as browser:
        check_staff_tracking(browser)
        page = browser.new_page(viewport={'width': 1440, 'height': 850}, locale='de-DE', has_touch=True)
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-machines-{name}.png')

        def act(action, window='#windows > :last-child'):
            return page.locator(window + ' [data-action="' + action + '"]')

        check_relief(page)
        check_gauges(page)
        check_time_legend(page)
        check_station_flow(page, capture)
        check_production_card(page)
        check_station_crew(page, capture)
        check_component_crew(page)

        # Use the real opening order and an actual coffee break, with no manufactured shortage.
        js("""()=>{
            setSpeed(0)
            panels.replaceChildren()
            state=startShift(state.identity)
            // A full pickup can empty the press on the tick that reported a full output.
            for(let i=0;i<5000&&!(state.cart.stopped&&state.presses[0].state==='Ausgabe voll'&&state.presses[0].buffer===6);i++)
                tick(state,step/secondsPerDay)
            openPanel('press0')
            render(state)
            updateUI(true)
        }""")
        before = js('serialize(state)')
        assert js('state.cart.stopped && state.chatting && state.presses[0].buffer===6')
        # Both entry points show the same root cause, with blocked presses and starving benches.
        page.locator('#tools [data-tool=constraints]').click()
        pressure = page.locator('#win-constraints')
        page.wait_for_function('flowFrame?.overview && flowFrame.data.nodes.some(n=>n.role)')
        assert 'Durchgang blockiert' in pressure.inner_text()
        pressure.locator('.meter-remedy > summary').click()
        assert 'Entgangene Stückzahl' in pressure.inner_text()
        roles = js('flowFrame.data.nodes.map(n=>n.role)')
        assert {'back', 'waiting', 'limit'}.issubset(roles), roles
        capture('constraints')
        page.keyboard.press('Escape')
        page.locator('[data-deal="production"]').click()
        assert 'Durchgang blockiert' in pressure.inner_text()
        act('close', '#win-constraints').click()
        assert js('serialize(state)') == before
        assert page.locator('#win-press0').is_visible()

        # The proposed door is a trial. Only an explicit order may change cash or the layout.
        page.locator('#tools [data-tool=constraints]').click()
        pressure.locator('.meter-remedy > summary').click()
        pressure.locator('[data-action^="remedy:plan:door:"]').click()
        assert js("!floorPlan.compare")
        page.locator('#planner [data-edit=compare]').click()
        page.locator('.trial-details summary').click(timeout=20000)
        page.locator('.projection.routes').wait_for(timeout=20000)
        assert js('serialize(state)') == before
        js("closePlanner(false);openPanel('press0');updateUI(true)")
        head = page.locator('#win-press0 .station-summary')
        assert 'Durchgang blockiert' in head.inner_text()
        capture('jam')
        # Show a cart without losing the maintenance row. A separate detail trip restores even a nested inspector.
        for width, height in ((1440, 850), (390, 844)):
            touch = width == 390
            page.set_viewport_size({'width': width, 'height': height})
            if touch:
                js("openPanel('order');openPanel('press0');render(state);updateUI(true)")
            page.wait_for_function('camera.width===innerWidth && !sceneDirty')
            js("""()=>{
                window.sourcePress=$('#win-press0')
                sourcePress.querySelector('[data-action=find]').scrollIntoView({block:'center'})
            }""")
            position = """()=>{
                const care=sourcePress.querySelector('[data-action=care]')
                return [sourcePress===panels.lastElementChild,sourcePress.querySelector('.content').scrollTop,
                        care.getBoundingClientRect().top,sourcePress.querySelector('.station-tabs [aria-pressed=true]').dataset.action]
            }"""
            origin = js(position)
            assert origin[0] and origin[1] > 0 and origin[3] == 'stationTab:run'
            for command in ('find', 'panel:cart', 'close'):
                control = act(command)
                (control.tap if touch else control.click)()
                page.wait_for_function('!sceneDirty')
                if command == 'panel:cart':
                    assert page.locator('#win-cart').is_visible()
                    continue
                assert js(position) == origin, (width, command, origin, js(position))
                if command == 'find':
                    assert js("""()=>{
                        const [u,v]=iso(state.cart.x+.5,state.cart.y+.5,.8)
                        const x=camera.x+u*camera.scale,y=camera.y+v*camera.scale+world.getBoundingClientRect().top
                        return !$('#win-cart') && focusIDs.has('cart') && document.elementFromPoint(x,y)===world
                    }""")
                    capture(f'cart-focus-{width}')
            assert js("serialize(state)") == before
        page.set_viewport_size({'width': 1440, 'height': 850})
        js("panels.replaceChildren();openPanel('press0');updateUI(true)")

        act('stationTab:improve').click()
        assert 'Werkzeugbau' in page.locator('#win-press0 .upgrades').inner_text()
        assert 'Durchgang blockiert' in head.inner_text()
        act('stationTab:staff').focus()
        page.keyboard.press('Enter')
        assert 'Stimmung' in page.locator('#win-press0').inner_text()
        act('stationCause').click()
        assert page.locator('#win-cart').is_visible()
        act('close').click()
        assert page.locator('#win-press0 .station-person').is_visible()
        act('stationCause').click()
        act('compareDoor').click()
        assert js("!floorPlan.compare")
        page.locator('#planner [data-edit=compare]').click()
        page.locator('.trial-details summary').click(timeout=20000)
        page.locator('.projection.routes').wait_for(timeout=20000)
        capture('trial')
        assert js('serialize(state)') == before
        expected = js("""()=>{
            const rows=document.querySelectorAll('.projection span')
            return [rows[1],rows[3]].map(row=>parseInt(row.nextElementSibling.nextElementSibling.textContent))
        }""")
        page.locator('[data-edit=order]').click()
        assert js('state.money===foundingCash-25 && state.doors.has(6) && !!state.remodel')
        js("""()=>{
            state=deserialize(serialize(state))
            for(let i=0;i<MONTH*secondsPerDay/step;i++) tick(state,step/secondsPerDay)
            openPanel('production')
            render(state)
            updateUI(true)
        }""")
        actual = js('[refitResult(state).loaded,Math.round(refitResult(state).waits)]')
        assert actual == expected and actual[0] > 0 and actual[1] == 0, (actual, expected)
        assert page.locator('#win-production .control-card').is_visible()
        assert not page.locator('#win-production .refit-result').count()
        js("openPanel('cart')")
        assert 'Seit dem Umbau' in page.locator('#win-cart .refit-result').inner_text()

        # Desktop comparison, compact tab bar and keyboard/touch controls in every language.
        js("panels.replaceChildren();openPanel('press0')")
        act('stationPin').click()
        act('panelStar').click()
        js("openPanel('press1');render(state);updateUI(true)")
        assert js("""()=>{
            const a=$('#win-press0'),b=$('#win-press1')
            return !a.classList.contains('stowed')&&a.offsetLeft>=b.offsetLeft+b.offsetWidth
        }""")
        capture('pinned')
        page.set_viewport_size({'width': 390, 'height': 844})
        act('switchWindow:win-press0').tap()
        assert js("panels.lastElementChild.id==='win-press0'")
        for language in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, language)
            act('stationTab:staff').tap()
            act('stationTab:improve').tap()
            act('stationTab:run').tap()
            assert js("""()=>{
                const c=$('#win-press0 .content')
                const tracks=[...c.querySelectorAll('.gauge-track')].map(t=>t.getBoundingClientRect())
                if(tracks.length!==4||tracks.some(t=>t.x!==tracks[0].x||t.width!==tracks[0].width||t.width<48)) return false
                return c.scrollWidth<=c.clientWidth+1&&[...$('#win-press0').querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), language
            if language == 'fr':
                capture('phone')
        act('stationTab:staff').tap()
        act('stationTrain:0').tap()
        assert 'Im Lehrgang' in head.inner_text() and js('state.workers[0].training===1')
        page.set_viewport_size({'width': 1440, 'height': 850})

        # Two identical movable machines must never share actions, stars or pinned windows.
        js("""()=>{
            panels.replaceChildren()
            state=startShift(state.identity)
            state.money=2200
            for(const [x,y] of [[1,1],[8,8]]) addBuilding(state,footprint('stamp',x,y,0))
            for(let i=0;i<900;i++) tick(state)
            openStation(state,state.objects[0])
            render(state)
            updateUI(true)
        }""")
        act('stationPin').click()
        act('panelStar').click()
        js('openStation(state,state.objects[1]);updateUI(true)')
        act('machinePower', '.window[id^=held-object]').click()
        assert js('state.objects[0].stopped && !state.objects[1].stopped')
        js("""()=>{
            const draft=newRemodel(state)
            editRemodel(draft,{kind:'move',target:draft.draft.objects[0],x:1,y:2,rot:0})
            if(!orderRemodel(state,draft)) throw Error(reviewRemodel(draft).issue)
            const saved=deserialize(serialize(state))
            enterGame(saved,null,0)
            updateUI(true)
        }""")
        page.locator('[data-panel="shortcuts"]').click()
        assert '2 / 3' in page.locator('#win-shortcuts').inner_text()

        # A relocated machine keeps its painted portrait and the icon opens the correct instance.
        favorite = act('jumpFavorite:0')
        assert favorite.locator('canvas').evaluate("""c=>
            c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(value=>value>0)""")
        favorite.click(position={'x': 24, 'y': 22})
        assert js('selected===state.objects[0]')
        act('reviewSale').click()
        act('sell').click()
        assert js('state.objects.length===1 && shortcutList(state).length===0')

        # A saved works shortcut must open that same site, even after visiting a neighbour.
        js("panels.replaceChildren();openPanel('production')")
        act('panelStar').click()
        js("visitSite(1)")
        act('panelStar').click()
        js("visitSite(2);enterGame(deserialize(serialize(state)),null,0)")
        page.locator('[data-panel="shortcuts"]').click()
        assert act('jumpFavorite:0').locator('svg').is_visible()
        assert act('jumpFavorite:1').locator('img').is_visible()
        assert page.locator('#win-shortcuts .group button > :is(canvas,svg)').count() == 3
        remove = act('unstar:1')
        assert remove.get_attribute('data-intent') == 'danger'
        assert remove.evaluate("""b=>{
            const r=b.getBoundingClientRect()
            return r.width<=24 && r.height<=24 && document.elementFromPoint(r.left-5,r.top+r.height/2)===b
        }""")
        act('jumpFavorite:1').click()
        assert js("siteIndex===1&&panels.lastElementChild.id==='win-plant'")
        page.locator('[data-panel="shortcuts"]').click()
        act('jumpFavorite:0').click()
        assert js("panels.lastElementChild.id==='win-production'")
        # Remove one elevated section. A paid repair must clear the finding at handover, before next month.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.money=1200
            s.skills.push(2)
            s.product=2
            s.job=labelOrder(s,{...s.contracts[2],since:s.time})
            s.stock[2]=120
            s.purchase=null
            s.talks=false
            s.network.buyParts=true
            placeOrder(s,'fan',[[1,2,0],[1,-1,0]])
            releaseBuilding(s,s.objects.find(o=>o.type==='duct'&&o.y===1))
            for(let i=0;i<31*secondsPerDay/step;i++) tick(s,step/secondsPerDay)
            selected=s.objects.find(o=>o.type==='fan')
            openPanel('object')
            render(s)
            updateUI(true)
        }""")
        peak = js('airPeak(state,0).peak')
        balance = js('state.money')
        assert peak > 0 and js("!!problems(state).Umweltamt")
        act('traceAir').click()
        duct = page.locator('#win-exhaust')
        assert 'Anschluss fehlt' in duct.inner_text() and '2 / 2' in duct.inner_text()
        assert js("flowFrame.data.nodes.some(n=>n.breakAt&&n.pose.x===1&&n.pose.y===1)")
        assert js("flowFrame.data.range.length>40 && flowFrame.data.nodes.some(n=>n.pose.type==='stack')")
        capture('duct')
        act('stationBack').click()
        assert js("panels.lastElementChild.id==='win-object'")
        js("openPanel('press0')")
        act('traceAir').click()
        act('ductQuote').click()
        assert js('state.money') == balance
        assert js("floorPlan.result.cost===6 && !floorPlan.result.issue && floorPlan.result.added.length===1")
        assert js("floorPlan.selection.type==='duct' && Math.abs(camera.u-joint(floorPlan.selection)[0])<1")
        capture('duct-draft')
        page.locator('[data-edit=order]').click()
        assert js('[state.money,state.ledger[0].amount]') == [round(balance - 6, 2), -6]
        assert 'Im Bau' in duct.inner_text()
        assert js("!!problems(state).Umweltamt")
        js("""()=>{
            enterGame(deserialize(serialize(state)),null,0)
            openPanel('overlays')
            updateUI(true)
        }""")
        act('overlay:Abluft').click()
        act('inspection:trace').click()
        assert 'Im Bau' in duct.inner_text()
        js("""()=>{
            while(state.remodel) tick(state,step/secondsPerDay)
            render(state)
            updateUI(true)
        }""")
        assert 'Angeschlossen' in duct.inner_text() and 'Fehlt' not in duct.inner_text()
        assert js("!problems(state).Umweltamt && state.fumes>15")
        assert act('ductQuote').count() == 0
        js("""()=>{
            for(let i=0;i<6*secondsPerDay/step;i++) tick(state,step/secondsPerDay)
            render(state)
            updateUI(true)
        }""")
        low = js('airPeak(state,0).peak')
        assert low < peak / 2, (peak, low)
        capture('duct-repaired')
        print(engine.name, 'exhaust repair OK', peak, low)

        # A fast, clean machine produces heat, even when another line emits the fumes.
        js("""()=>{
            state.presses[1].speed=1.6
            state.presses[1].worked=true
            openPanel('overlays')
        }""")
        act('overlay:Hitze').click()
        act('inspection:heat').click()
        assert js("flowFrame.target===state.presses[1]")
        act('inspection:slow').click()
        assert js("state.presses.every(p=>p.speed===1)")
        # Inspect the purchased cell using the heatmap link. Neither a tap nor a repair may touch an idle saw.
        js("""()=>{
            panels.replaceChildren()
            state=startShift(state.identity,9)
            const s=state
            s.job=null
            s.skills.push(24)
            s.money=10000
            s.network.buyParts=true
            selectOrder(s,marketLot(s,24))
            const quote=finishPlan(s,24)
            if(!orderRemodel(s,quote.plan)) throw Error(quote.issue)
            tick(s)
            s.time=s.remodel.until
            finishWork(s)
            s.presses[0].health=0
            activeFinisher(s).health=0
            runMainLine(s,.2)
            render(s)
            showProblem('asset:'+activeFinisher(s).assetId)
        }""")
        assert js("flowFrame.data.nodes.every(n=>!state.presses.includes(n.machine))")
        page.locator('#win-constraints .meter-remedy > summary').tap()
        page.locator('#win-constraints [data-action^="locateTool:finish-"]').tap()
        assert js("panels.lastElementChild.objectTarget===activeFinisher(state)")
        page.wait_for_function("flowFrame?.target===activeFinisher(state)")
        assert 'Defekt' in page.locator('#win-object .station-summary').inner_text()
        js('state.rates={9:[13],24:[8]}')
        act('boost').click()
        assert js("activeFinisher(state).speed===1.6&&state.presses.every(p=>p.speed===1)")
        assert js("!productionPace(state,24).measured && productionPace(state,9).rate===13")
        act('service').tap()
        assert js("activeFinisher(state).service>0&&!state.presses[0].service")
        assert 'Wartung läuft' in page.locator('#win-object .station-summary').inner_text()
        assert not errors, errors[:3]
        print(engine.name, 'machine windows and test run OK', actual)


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
