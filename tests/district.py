"""A second shift, covering the interactive district, freight, land and technology."""
from pathlib import Path
from math import ceil
from tempfile import gettempdir
import sys
from playwright.sync_api import sync_playwright

from founding import department, found_company


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768})
        page.set_default_timeout(4000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=15000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator('[data-action="'+action+'"]').last.click()

        def tool(key):
            page.locator('[data-tool="'+key+'"]').click()

        def category(key):
            if not js("!!floorPlan"):
                tool('plan')
            page.locator(f'[data-category={key}]').click()

        def order():
            page.locator('#planner [data-edit=order]').click()
            assert js("!floorPlan")
            js("while(state.remodel)tick(state);render(state);updateUI(true)")

        def shot(name):
            assert not errors, errors[:2]
            page.screenshot(path=Path(gettempdir()) / f'factory-district-{engine.name}-{name}.png')

        def run(*, days=0, seconds=0):
            js("""([days,seconds])=>{
                const total=motionSeconds(days)+seconds
                for(let i=0;i<60*total;i++) tick(state,step/secondsPerDay)
                render(state)
                updateUI(true)
            }""", [days, seconds])

        def at(x,y):
            pos = js('''([x,y])=>{
              render(state)
              const [u,v]=iso(x,y),b=world.getBoundingClientRect()
              return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
            }''',[x,y])
            page.mouse.click(*pos)

        # The price, counterbid, ownership and cash must all agree. Time advances in fixed steps.
        page.keyboard.press('Space')
        assert js('speed===0')
        department(page, 'bank')
        click('fixed:300')
        page.keyboard.press('Escape')
        tool('region')
        shot('region')
        click('visit:1')
        # Every district keeps the mill within reach of the first loan. Check its actual director's premium.
        ask, style, reputation = js("""()=>{
            const p=state.network.plants[0]
            return [p.ask,p.charter.style,state.network.reputation]
        }""")
        premium = [.024, -.021, -.014, .012][style]
        counter = ceil(ask * (.978 + premium - reputation / 1000))
        assert ask - 50 < counter <= 500
        click('adjust:-50')
        click('bid')
        run(days=5)
        assert js('!state.network.plants[0].owned && state.network.plants[0].counter') == counter

        # One confirmation follows the edited amount, even when the reply arrived in this window.
        confirm = page.locator('#win-plant .bid :is([data-action=counterBid],[data-action=bid])')
        assert confirm.count() == 1 and confirm.get_attribute('data-action') == 'counterBid'
        assert js("tr('Gegenangebot annehmen')") in confirm.inner_text()
        assert page.locator('#win-plant .bid [data-action="adjust:10"]').is_disabled()
        money = js('state.money')
        click('adjust:-10')
        js('updateUI(true)')
        assert js("tr('Verbindlich bieten')") in confirm.inner_text()
        assert confirm.count() == 1 and confirm.get_attribute('data-action') == 'bid'
        assert str(counter-10) in confirm.inner_text() and js('state.money') == money
        assert js("document.querySelector('#win-plant').innerText.includes(bankMark(state.money-offerValue))")
        click('adjust:10')
        assert confirm.get_attribute('data-action') == 'counterBid'
        click('adjust:-50')
        click('restoreBid')
        assert confirm.get_attribute('data-action') == 'counterBid' and js('offerValue') == counter
        shot('offer')
        click('counterBid')
        run(days=5)
        assert js('state.network.plants[0].owned && state.money') == js('foundingCash') + 300 - counter
        click('shipFrom:1')
        click('routeField:interval')
        click('interval:0')
        page.locator('#win-routeEdit [data-fold=service] summary').click()
        click('loadLimit:6')
        click('drive')
        assert js('state.network.trips[0].type===0 && state.network.trips[0].qty===6')
        run(seconds=3)
        assert js('state.network.trips.length===1 && state.network.plants[0].stock[0]===18')
        shot('drive')

        # Watch the handover itself. Signals and traffic change the arrival time.
        for _ in range(30):
            if js('state.network.mileage'):
                break
            run(seconds=1)
        assert js('state.network.mileage===1&&state.network.trips[0].returning')
        click('shipFrom:1')
        click('shuttle')
        assert js('state.network.routes.length===1')
        click('shipFrom:1')
        click('endRoute:1-0')
        assert js('state.network.routes.length===0')
        assert page.locator('#win-plant').is_visible()
        assert not page.locator('#win-routeEdit').count()

        # Use the map itself for a land purchase followed by a hall tile and machinery.
        js('state=startShift();state.money=3000;layers.clear();updateUI(true)')
        tool('region')
        click('atlasTab:land')
        click('panel:district')
        shot('land')
        click('mapLots')
        at(2.5,-3.5)
        assert js('worksite().parcels.includes(0)&&state.money===3000')
        order()
        assert js('state.parcels.includes(0)&&state.money===2860')
        category('hall')
        page.locator('#catalogue [data-plan=hall]').click()
        at(2.5,-3.5)
        order()
        assert js('state.objects[0].type==="hall"')
        page.keyboard.press('Escape')
        page.locator('#center').click()
        category('machines')
        shot('tools')
        page.locator('#catalogue [data-plan=stamp]').click()
        at(8.5,8.5)
        order()
        assert js('count(state,"stamp")===1')
        page.keyboard.press('Escape')

        # Leaving the planner restores its atlas. Exit it to use the main business strip again.
        assert js("toolView?.key==='region' && document.querySelector('footer').inert")
        page.keyboard.press('Escape')
        assert js("!toolView && !document.querySelector('footer').inert")
        page.locator('#business [data-deal=lab]').click()
        # The lab shows a branch at a time. Every edge leads to the same project in either direction.
        assert js("""labIndex.length===80 && labIndex[79].name==='Schwarmsteuerung' && labIndex[72].name==='Hydraulik' &&
            labIndex.every(t=>requirements(t.id).every(k=>labIndex[k].next.includes(t.id)))""")
        assert js('labIndex.slice(0,18).reduce((sum,t)=>sum+requirements(t.id).length,0)===20')
        page.locator('.lab-tools input').fill('Just-in-Time')
        click('labPick:17')
        assert page.locator('[data-action="research:17"]').is_disabled()
        assert page.locator('[data-from="14"][data-to="17"]').is_visible()
        click('labClear')
        page.locator('.lab-stack [data-action="labPick:1"]').click()
        shot('tree')
        click('research:1')
        assert js('state.research.id===1')
        page.keyboard.press('Escape')
        run(days=61)
        assert js('state.skills.includes(1)')
        page.locator('#counter').click()
        page.locator('#win-order [data-fold=order-history] > summary').click()
        click('panel:parts')
        parts = page.locator('#win-parts')
        assert js("tr('Keine Vorprodukte nötig')") in parts.inner_text()
        assert not parts.locator('[data-action^="buyParts:"]').count()
        shot('parts')

        # The researched toolbox needs parts and offers the shared purchasing setting.
        parts.locator('[data-action="catalog:0"]').click()
        catalog = page.locator('#win-catalog')
        catalog.locator('[data-action="catalog:1"]:visible').first.click()
        tools = catalog.locator('[data-fold=catalog-tools]')
        if not tools.evaluate('el=>el.open'):
            tools.locator('summary').click()
        tools.locator('[data-action="proposalParts:1"]').click()
        parts.locator('[data-action="buyParts:0"]').click()
        assert js('state.network.buyParts===false')

        # Inspect the bottleneck, switch to a paced release and reassign a real rack on the factory floor.
        js('panels.replaceChildren();state=startShift();layers.clear();updateUI(true)')
        page.locator('#center').click()
        category('cargo')
        page.locator('[data-prerequisite=production]').click()
        drum = page.locator('#win-production [data-field=drum]')
        assert drum.count() == 0
        assert not page.locator('[data-action="lineControl:jit"]').count() and not js('useJit(state)')
        assert page.locator('#win-production [data-action="panel:lab"]').filter(has_text=js("tr('Just-in-Time · Labor ab 1990')")).is_visible()
        click('lineControl:choose/rope')
        drum.select_option('pack')
        assert js("state.paceStation==='pack'&&state.productionMode==='rope'")
        click('construct:buffer')
        # This plot is nearer to the forklift, but also within reach of the selected packing table.
        at(9.5,7.5)
        order()
        assert js("state.money===foundingCash-45&&state.objects[0].station==='pack'&&bufferLimit(state,'pack')===20")
        page.keyboard.press('Escape')
        at(9.5,7.5)
        choice = page.locator('#win-object [data-action="rackPick:pack"]')
        assert choice.get_attribute('aria-checked') == 'true'
        assert choice.evaluate("el=>getComputedStyle(el).boxShadow==='none' && el.querySelectorAll('small').length===1")
        click('rackPick:pack')
        click('rackPick:lift')
        assert js("bufferLimit(state,'pack')===8&&bufferLimit(state,'lift')===36")
        shot('rack')
        click('panel:production')
        assert drum.is_visible() and drum.input_value() == 'pack'
        js('state.network.upgrades.push(14,17);updateUI(true)')
        click('lineControl:jit')
        assert js("useJit(state)&&state.drum==='pack'")
        assert drum.input_value() == 'pack' and js("state.productionMode==='rope'")
        run(days=15)
        shot('jit')

        # A stopped line can release its input stock without spending or duplicating a sheet.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(null,0,112350)
            s.stock[0]=100
            s.purchase=s.job=null
            selected=installBuilding(s,{...footprint('buffer',3,2,0),connections:[],port:'in'})
            changeRack(s,selected,'in','feed')
            s.feeder.qty=34
            render(s);openPanel('object');updateUI(true)
        }""")
        money = js('state.money')
        click('rackPort:out')
        assert js("selected.drain.target==='out'&&selected.port==='in'&&bufferLimit(state,'feed')===24")
        click('cancelDrain')
        assert js("!selected.drain&&bufferLimit(state,'feed')===36")
        click('reviewSale')
        click('sell')
        assert js("selected.drain.target==='sell'&&state.money") == money
        price = js('valueOf(state,selected)')
        js("()=>{for(let i=0;i<600;i++)tick(state);updateUI(true)}")
        assert js("!state.objects.includes(selected)&&state.stock[0]===100&&state.feeder.qty===24")
        assert js('state.money') == money + price

        # A filled side-line input retains its stock and map marker after reload.
        assert js("""(()=>{
            const s=startShift(null,0,112350)
            s.money=5000; s.stock[0]=100
            buildDoor(s,6)
            const press=installBuilding(s,footprint('press',8,8,0))
            const bench=installBuilding(s,footprint('bench',9,5,0))
            if(!commission(s,press,bench,0)) return false
            assignLines(s,mapOf(s))
            const rack=installBuilding(s,{...footprint('buffer',10,7,0),connections:[],port:'in'})
            changeRack(s,rack,'in','slot-1-blank')
            s.partLoads=[{to:1,type:'blank',product:0,qty:28}]
            return [s,deserialize(serialize(s))].every(state=>{
                const index=state.objects.length-1,shelf=state.objects[index]
                const markers=shopMarkers.length,targets=hits.length
                try {
                    equipment(state,index,shelf)
                    return rackLoad(state,shelf)===12&&shelf.good==='raw-0'&&
                        shopMarkers.slice(markers).some(marker=>marker.kind==='rack:obj:'+index)
                } finally {
                    shopMarkers.length=markers
                    hits.length=targets
                }
            })
        })()""")
        # A proposed rack shows routes to both side lines before any connection is assigned.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(null,0,112350)
            arrangeWorkshop(s,1)
            s.money=5000
            for(let i=0;i<2;i++) {
                if(!orderRemodel(s,parallelPlan(s).plan)) throw Error('side line')
                while(s.remodel) tick(s,.2,false)
            }
            updateUI(true)
        }""")
        tool('plan')
        for port, ends in [('in', [[8, -5], [10, -5], [8, -2]]), ('out', [[8, -2]])]:
            if not js('floorPlan.catalogue'):
                page.locator('#catalogue [data-edit=palette]').click()
            category('cargo')
            page.locator('#catalogue [data-plan=buffer]').click()
            page.locator('#rackPortMenu [data-port='+port+']').click()
            point = js("""()=>{
                focusPlan([7.5,-4.5,.25],1.45);projectCamera();render(state)
                const [u,v]=iso(7.5,-4.5),b=world.getBoundingClientRect()
                return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
            }""")
            page.mouse.move(*point)
            assert js("""(ends)=>{
                const original=line,visible=new Set()
                const expected=ends.map(([x,y])=>String(iso(x+.5,y+.5,.35)))
                line=(points,color,...args)=>{
                    if(color==='#ffde5c') visible.add(String(points.slice(-2)))
                    return original(points,color,...args)
                }
                try { render(state) } finally { line=original }
                return visible.size===expected.length&&expected.every(end=>visible.has(end))&&
                    !proposal().cells[0].connections.length&&!floorPlan.history.length
            }""", ends)
            page.keyboard.press('Escape')
        assert not errors, errors[:2]
        print(engine.name, 'district OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
