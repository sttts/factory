"""Read the installed part on the floor, then buy, resume and compare a single machine."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, prepare_shared_lines, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'
stages = {
    'de': 'Stufe III von VI', 'en': 'Stage III of VI', 'fr': 'Niveau III sur VI',
    'it': 'Livello III di VI', 'es': 'Nivel III de VI', 'ja': '段階 III／VI', 'zh': '第 III 级，共 VI 级',
}


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-retrofit-{name}.png')

        def point(machine='press1', badge=False):
            return js("""([id,badge])=>{
                const r=world.getBoundingClientRect()
                const h=hits.find(item=>item.id===id&&(badge?item.retrofit:!item.marker&&!item.flow))
                const scale=Math.max(.85,Math.min(1.25,camera.scale))
                const x=r.left+camera.x+(h.u+h.w/2)*camera.scale+(badge&&id.startsWith('press')?45*scale:0)
                const y=r.top+camera.y+(h.v+h.h/2)*camera.scale
                if(document.elementFromPoint(x,y)!==world) throw Error('Machine obstructed '+id)
                return [x,y]
            }""", [machine, badge])

        def close():
            page.keyboard.press('Escape')
            page.wait_for_function('!flowFrame&&!sceneDirty')

        def hover(machine='press1', badge=False):
            page.mouse.move(10, 10)
            page.wait_for_function('!sceneDirty')
            page.mouse.move(*point(machine, badge))
            page.wait_for_function("id=>pointer.over?.id===id&&!$('#tip').hidden", arg=machine)
            return page.locator('#tip').text_content()

        def reset(product=0):
            page.mouse.move(10, 10)
            js("""product=>{
                setSpeed(0)
                panels.replaceChildren()
                setHints('off')
                state=startShift(state.identity,product,22)
                Object.assign(camera,{u:-125,v:132,zoom:1})
                render(state)
                updateUI(true)
            }""", product)

        offer = page.locator('#win-press1 .retrofit-offer')
        head = page.locator('#win-press1 .machine-head strong')
        buy = offer.locator('button[data-action^="orderRetrofit:"]')

        # Compare compact and expanded markers with the window before and after moving a rack.
        reset()
        stock = js("""()=>{
            const s=state,p=s.presses[0]
            const canvas=document.createElement('canvas')
            const c=canvas.getContext('2d',{willReadFrequently:true})
            canvas.width=480
            canvas.height=160
            c.translate(240,130)
            c.scale(2,2)
            const paint=()=>{
                render(s)
                const marker=shopMarkers.find(m=>m.hit?.id==='press0')
                const prior=ctx
                setup(c)
                try { marker.paint(1) } finally { setup(prior) }
                return marker.hit.retrofit?-16:0
            }
            const sample=()=>{
                paint()
                const rgb=(x,y)=>[...c.getImageData(240+2*x,130+2*y,1,1).data].slice(0,3)
                const compact=[rgb(-24,-4),rgb(24,-4),rgb(24,5)]
                const {over,x}=pointer
                let offset
                Object.assign(pointer,{over:{id:'press0'},x:0})
                try { offset=paint() } finally { Object.assign(pointer,{over,x}) }
                const expanded=[rgb(offset-88,-43),rgb(offset+88,-43),rgb(offset+88,-5)]
                if(String(compact)!==String(expanded)) throw Error('Hover buffers: '+expanded+' vs '+compact)
                const view=document.createElement('section')
                view.innerHTML=machineWindow(s,p)
                const levels=[...view.querySelectorAll('.gauge-buffer')].map(el=>parseFloat(el.style.getPropertyValue('--fill')))
                const {bins}=floorReadings(s,p)
                if(levels.length!==2||levels.some((v,i)=>v!==bins[i].ratio*100)) throw Error('Window buffers: '+levels)
                return compact
            }
            p.made=p.buffer=6
            p.state='Ausgabe voll'
            s.feeder.qty=20
            const full=sample()
            p.service=1
            const service=sample()
            p.service=0
            addBuilding(s,footprint('buffer',3,2,0))
            const rack=s.objects.find(o=>o.type==='buffer')
            const feed=sample()
            assignRack(s,rack,'cart')
            const exit=sample()
            p.state='Wartet auf Lager'
            s.feeder.qty=0
            return {full,service,feed,exit,empty:sample()}
        }""")
        teal, track, red = [83, 228, 205], [82, 99, 109], [255, 102, 83]
        assert stock['full'] == [teal, red, red], stock
        assert stock['service'] == [teal, teal, teal], stock
        assert stock['feed'] == [track, red, red], stock
        assert stock['exit'] == [teal, track, teal], stock
        assert stock['empty'] == [[72, 56, 41], track, teal], stock

        # Locked technology opens a route and preserves the machine and account on return.
        reset()
        original = js('serialize(state)')
        assert not js('hits.some(h=>h.retrofit)')
        tip = hover()
        assert tip.startswith('Deckelpresse · Stufe I von VI · Mechanische Presse\n')
        assert 'Forschung fehlt · Biegen und Fügen' in tip
        page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='research')")
        capture('research')
        page.mouse.click(*point())
        assert not offer.count() and page.locator('#win-press1 .station-flow').is_visible()
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        offer.locator('[data-action="upgradePath:1"]').click()
        assert 'Biegen und Fügen' in page.locator('#win-lab .upgrade-route').inner_text()
        page.keyboard.press('Escape')
        assert head.is_visible() and js('serialize(state)') == original
        close()

        # Unlock both machines and drag the first marker without opening a window.
        js('grantTechnology(state,1);render(state);updateUI(true)')
        assert js("hits.filter(h=>h.retrofit==='ready').length===2")
        pos = point(badge=True)
        page.mouse.move(*pos)
        page.mouse.down()
        page.mouse.move(pos[0] + 52, pos[1] + 14)
        page.mouse.up()
        assert js('!panels.childElementCount&&state.money===foundingCash')
        page.mouse.move(10, 10)
        page.wait_for_function('!sceneDirty')
        capture('ready')
        assert '24 M' in hover(badge=True)
        hint = page.locator('#tip .floor-hint')
        # A district upgrade card must not squeeze the hover text into a narrow column.
        assert hint.evaluate("""hint=>{
            const icon=hint.querySelector('.floor-symbol')
            const text=hint.querySelector('div')
            return icon.offsetWidth===24&&text.offsetWidth>icon.offsetWidth&&hint.offsetHeight<100
        }""")
        capture('hover')
        page.mouse.click(*point())
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        assert buy.count() == 1 and buy.inner_text() == 'Upgrade · 24 M'
        assert buy.get_attribute('data-intent') == 'accept' and buy.evaluate("b=>b.matches('.primary-action')")
        assert js('state.money===foundingCash&&!state.fittingKeys')

        # A stale offer cannot debit a later balance. The calendar leaves this exact window on the stack.
        js("""()=>{
            const win=$('#win-press1'),button=win.querySelector('.retrofit-offer button')
            state.money=17
            button.click()
        }""")
        assert 'Es fehlen 7,00' in offer.inner_text() and offer.locator('[role=alert]').is_visible()
        assert js('state.money===17&&!state.fittingKeys')
        offer.locator('[data-action="panel:cash"]').click()
        assert page.locator('#win-cash').is_visible()
        page.keyboard.press('Escape')
        assert head.is_visible()
        js('state.money=200;updateUI(true)')
        capture('quote')

        # A paused quote can still be refunded. After the mechanic starts it is binding.
        buy.click()
        cancel = offer.locator('button[data-action^="cancelRetrofit:"]')
        assert cancel.is_visible() and cancel.get_attribute('data-intent') == 'decline'
        assert '24 M' in cancel.inner_text()
        cancel.click()
        assert buy.is_visible() and js('state.money===200&&!state.fittingKeys')

        # One press pays for one part. The old name survives a save in the middle of the work.
        buy.click()
        assert js('state.money===176&&state.fittingKeys.length===1')
        assert 'Stufe I von VI' in head.inner_text() and 'noch 6 s' in offer.inner_text()
        assert not buy.count()
        js('advanceRetrofits(state,2);updateUI(true)')
        assert not cancel.count()
        capture('working')
        close()
        js('state=deserialize(serialize(state));render(state);updateUI(true)')
        tip = hover()
        assert 'Stufe I von VI' in tip.splitlines()[0] and 'noch 4 s' in tip
        js('advanceRetrofits(state,4);render(state);updateUI(true)')
        assert 'Stufe II von VI · Verbesserter Antrieb' in hover()
        assert 'Stufe I von VI' in hover('press0')
        assert js('state.money===176&&!state.fittingKeys')
        js('grantTechnology(state,9);render(state);updateUI(true)')
        page.mouse.click(*point(badge=True))
        assert '55 M' in buy.inner_text()
        buy.focus()
        page.keyboard.press('Enter')
        js('advanceRetrofits(state,9);render(state);updateUI(true)')
        assert js('state.money===121')
        close()

        # Tab into the canvas, then cycle to the lid press without triggering a purchase.
        page.mouse.move(10, 10)
        page.locator('#account').focus()
        page.keyboard.press('Tab')
        assert js('document.activeElement===world'), js('document.activeElement.outerHTML.slice(0,200)')
        page.wait_for_function('!!keyboardStation')
        for _ in range(4):
            if js("keyboardStation==='press1'"):
                break
            page.keyboard.press('ArrowRight')
        page.wait_for_function("$('#tip').textContent.startsWith('Deckelpresse · Stufe III von VI')")
        assert js("world.getAttribute('aria-description')===stationKeysHelp && !$('#tip').textContent.includes(tr(stationKeysHelp))")
        page.keyboard.press('Enter')
        assert 'Automatische Zuführung' in head.inner_text()
        assert js('state.money===121')
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        assert page.locator('#win-press1 .retrofit-stage').count() == 6
        assert 'III · Automatische Zuführung' in page.locator('.retrofit-stage.installed').inner_text()
        capture('path')
        close()

        # A narrow inspection uses the same stage and full part name as the map.
        for n, (language, text) in enumerate(stages.items()):
            page.set_viewport_size({'width': 390, 'height': 844} if n % 2 == 0 else {'width': 568, 'height': 320})
            select_language(page, language)
            js("""()=>{
                const [u,v]=iso(2,7,1)
                Object.assign(camera,{u,v,zoom:1.55})
                render(state)
                updateUI(true)
            }""")
            save = js('serialize(state)')
            tip = hover()
            assert text in tip.splitlines()[0], (language, tip)
            assert js("""()=>{
                const r=$('#tip').getBoundingClientRect()
                return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
            }""")
            if language != 'de':
                assert 'Automatische Zuführung' not in tip and 'Forschung fehlt' not in tip, tip
            trade = page.locator('#tip .floor-trade')
            assert trade.is_visible() and js("tr('Fertigung')") in trade.inner_text()
            required = trade.get_attribute('aria-label')
            page.mouse.click(*point())
            assert head.text_content() == tip.splitlines()[0]
            role = page.locator('#win-press1 .station-role').inner_text()
            assert required == role == js("tr('Benötigter Beruf · Fertigung')")
            if language != 'de':
                assert 'Benötigter Beruf' not in role
            assert js("""()=>{
                const c=$('#win-press1 .content')
                return c.scrollWidth<=c.clientWidth+1&&[...c.querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), language
            assert js('serialize(state)') == save
            if language in ('de', 'fr'):
                capture('phone-' + language)
            close()

        # Fit through the final public project, then inspect an unrelated four-stage family.
        page.set_viewport_size({'width': 1366, 'height': 850})
        select_language(page, 'de')
        js("""()=>{
            const s=state,o=s.presses[1]
            s.month=releaseMonth(2040)
            s.time=s.month*MONTH
            s.money=5000
            adoptStandards(s)
            for(let i=3;i<6;i++) {
                const q=retrofitQuote(s,o,true)
                if(!orderRetrofit(s,q.token)) throw Error(q.status)
                advanceRetrofits(s,q.seconds)
            }
            render(s)
            updateUI(true)
        }""")
        assert not js("hits.some(h=>h.id==='press1'&&h.retrofit)")
        tip = hover()
        assert 'Stufe VI von VI' in tip.splitlines()[0] and 'Voll ausgebaut' in tip
        page.mouse.click(*point())
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        assert not buy.count() and 'Voll ausgebaut' in offer.inner_text()
        close()
        reset(9)
        assert 'Besäumsäge · Stufe I von IV' in hover('press0')
        table = hover('table0')
        trade = page.locator('#tip .floor-trade')
        assert 'Stufe I von IV' in table and 'Verpackung' in trade.inner_text()
        assert trade.get_attribute('aria-label') == 'Benötigter Beruf · Verpackung'
        js('state.posts[3]=null;render(state);updateUI(true)')
        assert 'Steht · Packkraft fehlt' in hover('table0') and 'Verpackung' in trade.inner_text()
        assert trade.get_attribute('aria-label') == 'Benötigter Beruf · Verpackung · ⚠ Unbesetzt'
        page.mouse.click(*point('table0'))
        assert 'Verpackung · ⚠ Unbesetzt' in page.locator('#win-table0 .station-role.vacant').inner_text()
        assert page.locator('#win-table0 .station-summary').inner_text().count('Unbesetzt') == 1
        assert page.locator('#win-table0 .station-state button').first.is_visible()
        close()
        js('assignPosts(state)')

        # Automatic public releases use the very same indicators. Restoring a save never replays their glint.
        for reduced in (False, True):
            page.emulate_media(reduced_motion='reduce' if reduced else 'no-preference')
            page.wait_for_function('reduced => reducedPayments.matches === reduced', arg=reduced)
            reset()
            assert js("""reduced=>{
                const s=state
                s.month=releaseMonth(standardYear(1))
                s.time=s.month*MONTH
                s.money=12
                adoptStandards(s)
                render(s)
                const lamps=()=>hits.filter(h=>h.retrofit==='ready')
                const until=retrofitLights.get(s.presses[0]).until
                if(reduced!==(until===0)||lamps().length!==2) return false
                s.money=100
                render(s)
                if(retrofitLights.get(s.presses[0]).until!==until||lamps().length!==2) return false
                overlay='Verkehr'
                render(s)
                if(lamps().length) return false
                overlay='Keine'
                const old=camera.zoom
                camera.zoom=.4
                render(s)
                if(lamps().length) return false
                camera.zoom=old
                render(s)
                if(retrofitLights.get(s.presses[0]).until!==until) return false
                state=deserialize(serialize(s))
                render(state)
                return retrofitLights.get(state.presses[0]).until===0
            }""", reduced)

        # A blocked machine is still staffed. Only the bench has a vacancy, and a delayed cart is a different cause.
        reset()
        prepare_shared_lines(page)
        machine, bench = js("""()=>{
            const s=state,l=s.lines[0]
            const press=lineMachine(s,l.id),table=lineBench(s,l.id)
            for(const w of s.workers) if(department(w)==='Verpackung') assignScope(s,w,{lines:[0]})
            roster(s,mapOf(s))
            l.parts=l.packed=6
            l.state='Personal fehlt'
            Object.assign(s.applicants[0],{job:'Verpackung',name:'Lotte Binder'})
            const [u,v]=iso(...equipmentPoint(table))
            Object.assign(camera,{u,v:v-80,zoom:1.75})
            render(s)
            updateUI(true)
            return [press,table].map(o=>'obj:'+s.objects.indexOf(o))
        }""")
        assert js("""ids=>ids.every((id,i)=>{
            const h=hits.find(item=>item.id===id&&item.marker)
            return h?.vacant===!!i&&machineReadings(floorMachine(state,h),0,0).length===4-i
        })""", [machine, bench])
        blocked = hover(machine)
        assert 'Wartet auf Abtransport' in blocked and 'Am Packtisch fehlt eine Kraft' in blocked
        assert '6 / 6' in blocked and 'Erna Kroll' in blocked and 'Nächste Stufe' not in blocked
        vacant = hover(bench)
        assert 'Steht · Packkraft fehlt' in vacant and 'Bewerbung von Lotte Binder' in vacant and 'Eingang 6 / 8' in vacant
        js("""()=>{
            const s=state
            assignScope(s,s.workers[3],null)
            roster(s,mapOf(s))
            s.lines[0].state='Ausgabe voll'
            render(s)
            updateUI(true)
        }""")
        delayed = hover(machine)
        assert 'Wartet auf Abtransport' in delayed and 'fehlt eine Kraft' not in delayed
        assert js('id=>hits.some(h=>h.marker&&h.id===id&&h.vacant===false)', bench)
        bins = page.locator('#tip .floor-bin')
        assert bins.count() == 2 and bins.locator('img[alt]').count() == 2
        assert bins.nth(1).get_attribute('data-blocker') == 'out'

        # A buffer at its limit is only a warning when it stops this particular machine.
        for status, warning in [('Material fehlt', 'in'), ('Läuft', None)]:
            js("""status=>{
                const s=state,l=s.lines[0]
                l.parts=2
                l.state=status
                s.partLoads=s.partLoads?.filter(b=>b.to!==l.id)
                render(s)
                updateUI(true)
            }""", status)
            hover(machine)
            assert '0 / 16' in bins.first.inner_text()
            assert bins.first.get_attribute('data-blocker') == warning
            assert bins.nth(1).get_attribute('data-blocker') is None

        # The part already on its way still holds up the next stroke, even with raw material ready.
        part = js("""()=>{
            const s=state,l=s.lines[0],machine=lineMachine(s,l.id)
            const type=partLists[l.product].find(type=>!substitutesRaw(l.product,type))
            s.partLoads=[{to:l.id,type:'blank',product:l.product,qty:6},{to:l.id,type,qty:6,carrying:6}]
            s.network.parts[type]=6
            const operator=stationData(s,machine).crew.worker
            const [x,y]=l.points[0]
            Object.assign(operator.agent,{activity:'work',x,y,targetX:x,targetY:y,dx:0,dy:0})
            l.parts=l.transit=l.packed=0
            l.formed=false
            l.state=sideProductionIssue(s,l,machine,operator)
            render(s)
            updateUI(true)
            return recipeInputName(l.product,type)
        }""")
        assert 'Teile unterwegs' in hover(machine)
        assert bins.first.locator('img').get_attribute('alt') == part
        assert '0 / 16' in bins.first.inner_text()
        assert bins.first.get_attribute('data-blocker') == 'in'

        # A phone may have no free side beside the marker. Never cover its readings with the cream card.
        page.mouse.move(10, 10)
        js("""()=>{
            assignScope(state,state.workers[3],{lines:[0]})
            roster(state,mapOf(state))
            state.lines[0].state='Personal fehlt'
            state.lines[0].parts=6
            world.focus()
        }""")
        for width in (320, 360):
            page.set_viewport_size({'width': width, 'height': 820})
            page.wait_for_function('camera.width<=innerWidth')
            for station in (machine, bench):
                assert js("""id=>{
                    const [u,v]=iso(...equipmentPoint(floorMachine(state,{id})))
                    Object.assign(camera,{u,v:v-80,zoom:1.55})
                    keyboardStation=id
                    render(state)
                    updateUI(true)
                    render(state)
                    updateUI(true)
                    const h=hits.findLast(h=>h.marker&&h.id===id)
                    const canvas=world.getBoundingClientRect(),tip=$('#tip'),r=tip.getBoundingClientRect()
                    const left=canvas.left+camera.x+h.u*camera.scale,top=canvas.top+camera.y+h.v*camera.scale
                    return !tip.hidden&&tip.querySelector('.floor-person')&&!tip.textContent.includes(tr(stationKeysHelp))&&
                      r.top>=0&&r.left>=0&&r.bottom<=innerHeight&&
                      r.right<=innerWidth&&r.width>0&&r.height>0&&tip.scrollWidth<=tip.clientWidth+1&&
                      (r.bottom+4<=top||r.top>=top+h.h*camera.scale+4||r.right+4<=left||r.left>=left+h.w*camera.scale+4)
                }""", station), (width, station)
            capture(f'bench-clear-{width}')

        # A staffed bench can be stopped by full output even when the shipping post is vacant.
        packing = js("""()=>{
            const s=startShift(),table=mainTables(s)[0]
            const packer=stationData(s,table).crew.worker
            const [x,y]=stationPoints(s)[3]
            Object.assign(packer.agent??={},{activity:'pack',x,y,targetX:x,targetY:y,dx:0,dy:0})
            s.posts[7]=null
            s.packed=18
            s.atLift=s.toLift=0
            return [5,0].map(waiting=>{
                s.waiting=waiting
                const card=document.createElement('div')
                card.innerHTML=stationHover(s,table,retrofitQuote(s,table,true),false)
                return card.querySelector('[data-blocker]')?.dataset.blocker
            })
        }""")
        assert packing == ['out', 'in'], packing

        # Transferred timber still counts against the shared output limit until the next station uses it.
        shelf = js("""()=>{
            const s=startShift(undefined,9,112350)
            arrangeWorkshop(s,0)
            s.talks=s.network.buyParts=s.autoOrder=false
            s.smoking='Verbot';s.purchase=null;s.lastReceipt=0;s.stock[9]=s.job.qty-6;s.feeder.qty=24
            const saw=s.objects[0],limit=partsTarget(s,'saw')
            saw.output=s.network.parts.saw=limit
            for(const p of s.presses) p.made=6
            s.cart.load=6
            for(let i=0;i<1800&&s.presses[0].made===6;i++) {
                tick(s,step/secondsPerDay,true)
                const load=inputLoad(s,0,'saw')
                if(!readyQty(load)||saw.status!=='Fach voll') continue
                const card=document.createElement('div')
                card.innerHTML=stationHover(s,saw,retrofitQuote(s,saw,true),false)
                const exit=card.querySelectorAll('.floor-bin')[1]
                return {limit,level:s.network.parts.saw,free:freeParts(s,'saw'),label:exit.querySelector('b').textContent,
                        warning:exit.dataset.blocker??null}
            }
        }""")
        assert shelf and shelf['free'] < shelf['level'] == shelf['limit'], shelf
        assert shelf['label'] == f"{shelf['limit']} / {shelf['limit']}" and shelf['warning'] == 'out', shelf

        # Firefox touch emulation disables mouse pointer events. Exercise both real input modes separately.
        page.close()
        page = browser.new_page(viewport={'width': 390, 'height': 844}, locale='de-DE', has_touch=True)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        reset()
        js("""()=>{
            const [u,v]=iso(2,7,1)
            Object.assign(camera,{u,v,zoom:1.55})
            overlay='Wartung'
            render(state)
            updateUI(true)
        }""")
        page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='research')")
        capture('touch-research')
        if engine.name == 'chromium':
            touch = page.context.new_cdp_session(page)
            x, y = point()
            # The map always owns a pan, even when the finger rests on a machine first.
            camera = js('[camera.u,camera.v]')
            touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            page.wait_for_timeout(600)
            assert page.locator('#tip').is_hidden()
            touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            assert not page.locator('#win-press1').count()

            # Starting on a regular key lets us inspect the same machine without moving the map.
            key = page.locator('header [data-panel=bank]').bounding_box()
            start = {'x': key['x'] + key['width']/2, 'y': key['y'] + key['height']/2}
            touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [start]})
            touch.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
            page.locator('#tip .floor-bin').first.wait_for()
            assert page.locator('#tip .floor-bin').count() == 2
            assert page.locator('#tip .floor-card').is_visible()
            touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            assert page.locator('#tip').is_hidden() and js('[camera.u,camera.v]') == camera
            assert not page.locator('#win-press1').count()
            touch.detach()
            page.touchscreen.tap(x, y)
            assert page.locator('#win-press1').is_visible()
            assert page.locator('#tip').is_hidden()
            page.locator('#win-press1 [data-action="close"]').tap()
            js("""()=>{
                const [u,v]=iso(2,7,1)
                Object.assign(camera,{u,v,zoom:1.55})
                render(state)
                updateUI(true)
            }""")
            page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='research')")
        page.touchscreen.tap(*point(badge=True))
        assert 'Forschung fehlt' in page.locator('#win-press1 .retrofit-offer').inner_text()
        page.locator('#win-press1 [data-action="close"]').tap()
        page.wait_for_function('!flowFrame')

        # Render the same control with 12 M and 200 M. Neither a colour change nor another bounce is due.
        js("overlay='Keine';state.money=12;grantTechnology(state,1);render(state);updateUI(true)")
        page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='ready')&&!sceneDirty")
        capture('touch-short')
        assert js("""()=>{
            const badge=()=>layers.get('retrofit-badge:ready').toDataURL()
            const short=badge()
            const light=retrofitLights.get(state.presses[1]).until
            state.money=200
            layers.delete('retrofit-badge:ready')
            render(state)
            updateUI(true)
            return short===badge() && light===retrofitLights.get(state.presses[1]).until
        }""")
        capture('touch')
        page.touchscreen.tap(*point(badge=True))
        assert js('state.money===200&&!state.fittingKeys')
        page.locator('#win-press1 .retrofit-offer button').tap()
        assert js("state.money===176&&state.fittingKeys.length===1")
        page.locator('#win-press1 [data-action^="cancelRetrofit:"]').tap()
        assert js("state.money===200&&!state.fittingKeys")
        page.locator('#win-press1 [data-action^="orderRetrofit:"]').tap()
        js("""()=>{
            advanceRetrofits(state,6)
            grantTechnology(state,9)
            updateUI(true)
        }""")
        page.locator('#win-press1 .retrofit-offer button').tap()
        js("advanceRetrofits(state,9);updateUI(true)")
        page.locator('#win-press1 [data-action="close"]').tap()
        for language, text in stages.items():
            select_language(page, language)
            page.wait_for_function('!flowFrame&&!sceneDirty')
            page.touchscreen.tap(*point())
            assert text in page.locator('#win-press1 .machine-head strong').text_content()
            assert js("state.money===121&&!state.fittingKeys")
            page.locator('#win-press1 [data-action="close"]').tap()
        assert not errors, errors[:3]
        print(engine.name, 'retrofit controls and seven-language inspection OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
