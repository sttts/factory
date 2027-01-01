"""Exercise the same signed lots in the strip, forecast, book and route preview."""
from functools import partial
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import found_company, prepare_shared_lines, press as activate, select_language


dist = Path(__file__).resolve().parents[1] / 'dist'


def prepare(page, april=False):
    # Signed quantities and production samples drive the normal scheduler. No forecast or price is stubbed.
    side = 1 if april else 2
    prepare_shared_lines(page, side=side)
    page.evaluate("""([side,april])=>{
        const s=state
        const a=s.job,l=s.lines[0],q=s.orderQueue[0]
        s.month=48
        s.time=s.month*MONTH
        s.network.holiday='verpasst'
        s.purchase=null
        s.stock[0]=56
        s.delivered=72
        s.talks=false
        s.atLift=s.lift.load=0
        s.packed=4
        s.cart.stopped=false
        s.liftSpeed=1
        for(const p of s.presses) Object.assign(p,{health:95,made:76,service:0})
        Object.assign(a,{qty:120,name:'Kaufhaus Soll & Haben',price:3.36,due:48,started:s.time-19,accepted:s.time-19,hauled:48,since:s.time-19})
        Object.assign(l,{estimate:{income:345,cost:248},qty:60,remaining:36,rate:5.75,customer:'Pralinen Prunk',due:48,spot:false,state:'Läuft',done:24,started:s.time-7,since:s.time-14})
        Object.assign(q,{qty:24,name:'Handel Klein & Menge',price:3.65,due:48,spot:false,routeLine:0,since:s.time})
        s.rates={0:[100]}
        s.floorLog={count:13,at:problemSecond(s.time),rates:{},staff:{},machines:{},buffers:{}}
        s.floorLog.rates[1]={product:side,total:24,points:Array(12).fill(2)}
        delete l.setup
        s.network.parts.coat=36
        s.materials[0]=1.45
        a.charges.materials=181
        a.actual=costTotal(a.charges)
        if(april) {
            s.orderQueue=[]
            s.month=41
            s.time=s.month*MONTH+19
            s.delivered=12
            s.packed=0
            s.stock[0]=80
            for(const p of s.presses) p.made=12
            s.rates={0:[27.8]}
            Object.assign(a,{qty:60,due:44,started:s.time-12,accepted:s.time-12,since:s.time-12,hauled:0})
            Object.assign(l,{qty:48,remaining:28,done:20,due:42,since:s.time-9,state:'Ausgabe voll'})
            delete s.floorLog
            a.charges.materials=36
            a.actual=costTotal(a.charges)
            l.estimate={income:276,cost:199}
        }
        panels.replaceChildren()
        state=deserialize(serialize(s))
        updateUI(true)
    }""", [side, april])


def steps(track, complete, remaining):
    assert track.get_attribute('data-complete') == str(complete)
    assert track.get_attribute('data-steps') == str(complete + remaining)
    assert track.locator('.race-complete > i').count() == complete
    assert track.locator('.race-work > i').count() == remaining
    assert f'{complete} / {complete+remaining}' in track.get_attribute('aria-label')
    if not complete or not remaining:
        return

    # Inspect rendered widths. A partial pallet is proportional to the number of pieces on its side of today.
    result = track.evaluate("""el=>{
        const done=el.querySelector('.race-complete'),work=el.querySelector('.race-work')
        const sizes=[...done.children,...work.children].map(i=>i.getBoundingClientRect().width/+i.style.flexGrow)
        const marker=el.querySelector('.race-today').getBoundingClientRect()
        const x=marker.x+marker.width/2
        const above=marker.bottom<=el.getBoundingClientRect().top+el.offsetHeight/2
        const green=getComputedStyle(done).backgroundImage.match(/rgb\\((\\d+), (\\d+), (\\d+)\\)/)
        return [Math.min(...sizes),Math.max(...sizes),Math.abs(done.getBoundingClientRect().right-x),
            Math.abs(work.getBoundingClientRect().left-x),green&&+green[2]>+green[1]&&+green[2]>+green[3],above]
    }""")
    smallest, largest, left, right, green, above = result
    assert 0 < smallest and largest - smallest < 0.05 and max(left, right) < 0.1 and green and above, result


def financial_terms(cards, expected):
    assert cards.count() == len(expected)
    for i, (gross, margin) in enumerate(expected):
        terms = cards.nth(i).locator('.order-terms small').last.inner_text().replace('\xa0', ' ')
        assert terms == f'Umsatz {gross} M · Marge {margin} %', terms


def calendar_marks(container):
    # Read the rendered forecast pins and deadline poles against the same day scale in every row.
    markers = container.locator('.race-track').evaluate_all("""tracks=>tracks.map(track=>{
        const pin=track.querySelector('.race-load')?.getBoundingClientRect()
        const work=track.querySelector('.race-work')?.getBoundingClientRect()
        const flag=track.querySelector('.race-flag').getBoundingClientRect()
        const today=track.querySelector('.race-today').getBoundingClientRect()
        return {today:today.x+today.width/2,deadline:flag.x+flag.width/12,forecast:pin?pin.x+pin.width/2:null,
            background:getComputedStyle(track).backgroundColor,
            end:work?.right,visible:flag.height>0&&(!work||pin?.width>0)}
    })""")
    for row in markers:
        assert row['visible'], row
        # The entire calendar stays visible beyond an early shipment and its deadline.
        assert row['background'] == 'rgb(233, 220, 191)', row
        assert abs(row['today'] - markers[0]['today']) < 0.1, markers
        if row['forecast'] is not None:
            assert abs(row['forecast'] - row['end']) < 0.1, row
    return markers


def check_november(container, days):
    # Equal dates align across the main line, the faster side line and an optional reservation.
    markers = calendar_marks(container)
    start = markers[0]['today']
    deadline = markers[0]['deadline']
    scale = (deadline - start) / 29
    assert scale > 0, markers
    for row, day in zip(markers, days, strict=True):
        assert abs(row['deadline'] - deadline) < 0.1, markers
        assert abs(row['forecast'] - start - scale * day) < 0.3, markers


def check_illustration(page):
    # The artwork's Nov 25 date is illustrative. Exercise its labels in isolation, never the dispatch model.
    reservation = page.evaluate("""()=>{
        const item=orderSummary(state,orderEntries(state))
        const queued=item.lots.find(l=>l.entry.stage==='queued')
        const plan={...queued.plan,track:1,start:1440+10,load:1440+24}
        Object.assign(queued,{plan,track:1},orderClock(state,queued.entry,plan))
        const preview=document.createElement('div')
        preview.innerHTML=orderDiagram(state,item)
        const row=preview.querySelectorAll('.lot-group')[1].querySelector('[data-stage=queued]')
        return [row.querySelector('small').textContent,row.querySelector('.lot-header div:last-child strong').textContent,
            row.querySelector('.race-margin').textContent,row.querySelectorAll('.race-work > i').length]
    }""")
    assert reservation == ['Vorgemerkt · ab 11. Nov. · 0 / 4 Ladungen', '≈ 25. Nov.', '5 Tage Puffer', 4], reservation

    # Two missed deadlines must not collapse onto today's marker.
    assert page.evaluate("""()=>{
        const item=orderSummary(state,orderEntries(state))
        const [main,side]=item.lots
        main.race.due=main.race.now-1
        side.race.due=side.race.now-31
        const axis=loadingAxis(item.lots)
        const flag=lot=>{
            const el=document.createElement('div')
            el.innerHTML=orderTrack(state,lot,axis)
            return parseFloat(el.querySelector('.race-flag').style.left)
        }
        return flag(side)<flag(main)&&flag(main)<axis.today
    }""")


def prepare_overlap(page, product, qty, *, packing=False):
    # Sign the successor while the founding machines still have blanks left to process.
    page.evaluate("""([product,qty,packing])=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(undefined,0,112350)
        arrangeWorkshop(s,0)
        s.skills.push(2)
        s.money=8000
        s.stock[2]=100
        s.talks=false
        s.autoBuy=true
        s.autoOrder=false
        s.network.holiday='verpasst'
        sharedBreaks(s,false)
        buildDoor(s,6)
        selectOrder(s,{name:'Erika',product,qty,price:3,due:10})
        // A six-piece pickup can leave one more piece to wrap after the next job starts.
        for(let i=0;i<3500;i++) {
            if(s.runout&&(packing||s.presses.every(p=>p.made)&&packedOnLine(s,s.runout)===s.runout.qty)) break
            tick(s,.1,false)
        }
        state=deserialize(serialize(s))
        updateUI(true)
    }""", [product, qty, packing])


def check_compact_strip(page):
    # A two-digit queue must fit beside either a signed deadline or a spot estimate.
    prepare(page)
    page.evaluate("""()=>{
        for(let i=0;i<10;i++) selectOrder(state,{...marketLot(state,0),routeLine:0})
        updateUI(true)
    }""")
    tile = page.locator('#counter')
    # A two-digit count and the date need separate space even at the narrowest cell size.
    fits = """e=>{
        const date=e.querySelector('time').getBoundingClientRect()
        return e.scrollWidth<=e.clientWidth+1&&date.right+1<=e.querySelector('sub').getBoundingClientRect().left&&
            date.left>=e.querySelector('img').getBoundingClientRect().right
    }"""
    for spot in [False, True]:
        page.evaluate("spot=>{state.job.spot=spot;updateUI(true)}", spot)
        cell = tile.locator('[data-track="0"]')
        assert cell.locator('time').inner_text() == ('≈18.11.' if spot else '30.11.')
        assert cell.locator('sub').inner_text() == '+11'
        assert cell.evaluate(fits), cell.inner_text()

    # A narrow desktop column must also fit the pickup estimate and the reservation count.
    size = page.viewport_size
    for width in (860, 1024):
        page.set_viewport_size(dict(width=width, height=size['height']))
        page.wait_for_function("!$('#deals').icons")
        assert cell.evaluate(fits), (width, cell.inner_text())
    page.set_viewport_size(size)
    page.wait_for_function("$('#deals').icons")

    # An overdue alert must leave the overflow hint visible when a third active lot is on the ramp.
    prepare(page)
    page.evaluate("""()=>{
        state.freight=[{...state.orderQueue[0],line:4,product:0,qty:57,hauled:3,elapsed:0,lotId:99}]
        state.job.due=47
        updateUI(true)
    }""")
    assert tile.get_attribute('data-overdue') is not None
    assert tile.locator('[data-track]:visible').count() == 2
    assert tile.locator(':scope > b:visible').all_inner_texts() == ['…']

    # A pending order can already be overdue before any line has started work.
    page.evaluate("""()=>{
        state.freight=[]
        state.job=null
        state.lines=[]
        state.orderQueue[0].due=47
        updateUI(true)
    }""")
    assert tile.locator('[data-track]').count() == 0
    assert tile.locator(':scope > b:visible').all_inner_texts() == ['0 aktiv · 1 vorgemerkt']


def check_availability(page, press, photo):
    # The window can fit while a date inside its calendar is clipped by the end of the rail.
    for qty in (24, 36, 48):
        prepare_overlap(page, 2, qty)
        press(page.locator('#counter'))
        for lang in ('es', 'de'):
            select_language(page, lang, touch=True)
            caption = page.locator('#win-order .plan-free span')
            assert caption.evaluate("""el=>{
                const lane=el.closest('article')
                const box=el.parentElement.getBoundingClientRect()
                const flag=lane.querySelector('.race-flag').getBoundingClientRect()
                const range=document.createRange()
                range.selectNodeContents(el)
                const lines=[...range.getClientRects()]
                return lines.length&&el.textContent.startsWith(tr('Fertigung'))&&lines.every(r=>
                    r.left>=box.left-1&&r.right<=box.right+1&&r.bottom<=box.bottom+1&&r.top>flag.bottom)
            }"""), (qty, lang, caption.inner_text())
            photo(f'available-{qty}-{lang}')


def check_overlap(page, press, photo, product):
    js = page.evaluate
    tile = page.locator('#counter')

    # The outgoing lot still needs packing just after the successor takes over the machines.
    if not product:
        prepare_overlap(page, product, 24, packing=True)
        assert js('state.runout && state.job && packedOnLine(state,state.runout)<state.runout.qty')
        assert 'Verpackung' in tile.get_attribute('aria-description')
        press(tile)
        assert 'Verpackung' in page.locator('#win-order #orderRows article').first.inner_text()

    prepare_overlap(page, product, 24)
    assert js('[state.runout.product,state.job.product,state.runout.delivered,state.delivered]') == [0, product, 114, 0]
    assert js('packedOnLine(state,state.runout)===state.runout.qty')
    assert tile.locator('[data-track="0"]:visible').count() == 2
    assert js("""()=>{
        const [a,b]=$('#counter').deal.lots
        return a.entry.order===state.runout&&b.entry.order===state.job&&a.race.load<b.race.load
    }""")
    phase = 'Versand'
    assert phase in tile.get_attribute('aria-description')
    press(tile)
    book = page.locator('#win-order')
    cards = book.locator('#orderRows article')
    assert cards.locator('.lane-tag').all_inner_texts() == ['H', 'H']
    assert phase in cards.first.inner_text() and 'In Produktion' in cards.last.inner_text()
    assert '114 / 120 verladen' in cards.first.inner_text() and '0 / 24 verladen' in cards.last.inner_text()
    assert book.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    outgoing = cards.first.locator('.race-track')
    steps(outgoing, 19, 1)
    early, later = calendar_marks(cards)
    assert early['forecast'] < later['forecast'] < early['deadline'] < later['deadline']
    today = int(js('state.time'))
    scale = (later['deadline'] - early['today']) / (329 - today)
    assert abs(early['deadline'] - early['today'] - scale * (269 - today)) < 0.2
    assert not book.locator('.order-plan,.order-slip > i').count()
    assert not cards.first.locator('.plan-free').count()
    assert cards.last.locator('.plan-free').is_visible()
    photo('overlap')

    # Both cards keep the same scale while their single account opens and closes.
    for index in (0, 1):
        card = cards.nth(index)
        toggle = card.locator('.order-disclosure')
        press(toggle)
        assert card.locator('.order-detail').is_visible()
        assert card.locator('.order-slip').get_attribute('aria-expanded') == 'true'
        assert cards.locator('.order-detail:visible').count() == 1
        assert calendar_marks(cards) == [early, later]
        first = js('Math.min(...activeStations(state).map(p=>p.made))')
        counts = cards.nth(index).locator('.order-steps b').all_inner_texts()
        assert counts == ([str(first), '0', '0'] if index else ['120', str(js('packedOnLine(state,state.runout)')), '114'])
        assert cards.nth(index).locator('[data-action="find"]').count() == 1-index
    assert not cards.locator('[data-action="prepare:lot"]').count()
    press(cards.first.locator('.order-slip'))
    photo('outgoing')

    # A click from an old slip cannot extend a different customer's order.
    terms = js('[state.job.due,state.job.price]')
    press(cards.first.locator('[data-action="extend:1"]'))
    assert js('state.runout.extended && state.runout.due===11')
    assert js('[state.job.due,state.job.price]') == terms

    # The book retains both progress bars while the line has a single set of controls.
    press(cards.first.locator('[data-action="panel:production"]'))
    desk = page.locator('#win-production')
    assert not desk.locator('[data-fold=line-orders]').count()
    assert js('[state.runout.delivered,state.delivered]') == [114, 0]
    assert desk.locator('.control-card .meter-map').count() == 1
    assert desk.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    photo('production')
    press(desk.locator('.title [data-action=close]'))
    assert book.is_visible()
    assert '114 / 120 verladen' in cards.first.inner_text() and '0 / 24 verladen' in cards.last.inner_text()
    js("""()=>{
        for(let i=0;i<500&&state.runout;i++) tick(state,.1,false)
        updateUI(true)
        act($('#win-order'),'extend:1')
    }""")
    assert js('[state.job.due,state.job.price]') == terms
    assert cards.count() == 1 and 'Erika' in cards.first.inner_text()


def check_automatic_sales(page, press):
    # Open the normal sales desk after commissioning. The initial can order must remain on the main line.
    js = page.evaluate
    for due, price, empty, profit, accepted in (
        (0, 3.10, False, -38.31, 0), (9, .50, False, -157.31, 0), (9, 3.10, False, -1.31, 0),
        (9, 4.54, True, 84.69, 0), (9, 4.54, False, 84.69, 60),
    ):
        preview = js("""([due,price,empty])=>{
            setSpeed(0)
            panels.replaceChildren()
            const s=state=startShift(undefined,0,112350)
            arrangeWorkshop(s,0)
            s.skills.push(1)
            s.money=8000
            for(const job of lineJobs) {
                Object.assign(s.applicants[0],{job,trait:0})
                if(!hire(s,0)) throw Error(job)
            }
            s.stock[1]=100
            s.autoBuy=true
            Object.assign(s.contracts[1],{qty:60,price,due,name:'Probe'})
            const before=serialize(s),q=parallelBudget(s,1)
            if(before!==serialize(s)||!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('build')
            for(let i=0;i<220&&s.remodel;i++) tick(s,.1,false)
            for(let i=0;i<80;i++) tick(s,.1,false)
            if(empty) s.money=s.stock[1]=0
            state=deserialize(serialize(s))
            updateUI(true)
            openPanel('product')
            return [q.profit,q.plan.penalty,q.plan.days]
        }""", [due, price, empty])
        assert preview == [profit, 37 if due == 0 else 0, 100], preview
        press(page.locator('#win-product [data-action=autoOrder]'))
        assert js('state.autoOrder')
        js('tick(state,.1,false);updateUI(true)')
        assert js('[state.job.product,state.lines[0].remaining,state.orderQueue.length]') == [0, accepted, 0]
        press(page.locator('#win-product .title [data-action=close]'))
        press(page.locator('#counter'))
        assert page.locator('#win-order #orderRows article').count() == (2 if accepted else 1)


def tile_calendar(tile):
    return tile.locator('.lot-bar').evaluate_all("""bars=>bars.map(bar=>{
        const at=name=>parseFloat(bar.style.getPropertyValue('--'+name))
        const box=bar.getBoundingClientRect(),pin=bar.querySelector('.lot-pin')?.getBoundingClientRect()
        const cap=getComputedStyle(bar,'::before'),paint=getComputedStyle(bar)
        const row=bar.closest('em')
        return {forecast:at('target'),done:at('filled'),due:at('deadline'),paint:paint.backgroundImage,
            cap:cap.content!=='none',tail:paint.getPropertyValue('--load-spare').trim(),hasPin:!!pin,
            pin:pin?.width>0&&Math.abs(pin.x+pin.width/2-box.x-box.width*at('target')/100)<.1,
            width:box.width,date:row?.querySelector('time').getBoundingClientRect().right-box.right}
    })""")


def check_tile_calendar(page, tile, photo):
    js = page.evaluate
    original = js('serialize(state)')

    # Both active lots start filling at the left edge, independent of start date and time remaining.
    main, side = tile_calendar(tile)
    assert abs(main['done'] / main['forecast'] - .6) < .001
    assert abs(side['done'] / side['forecast'] - .4) < .001
    assert abs(main['date'] - side['date']) < .1 and abs(main['width'] - side['width']) < .1, (main, side)
    assert main['forecast'] == 75 and main['due'] == side['forecast'] == 100
    assert abs(side['due'] - 100 * 36 / 70) < .01
    for done in (0, 24, 72, 120):
        js('done=>{state.delivered=done;updateUI(true)}', done)
        bar = tile_calendar(tile)[0]
        assert abs(bar['done'] - bar['forecast'] * done / 120) < .01, bar
    js('saved=>{state=deserialize(saved);updateUI(true)}', original)

    # Most of this short side lot is already on the lorry, so both forecasts start inside the deadline.
    js('Object.assign(state.lines[0],{qty:30,remaining:6,truckReady:24});updateUI(true)')
    main, side = tile_calendar(tile)
    assert 0 < side['forecast'] < main['forecast'] < main['due'], (main, side)
    assert side['due'] == main['due'] == 100
    for bar, days, term, share in [(main, 36, 48, .6), (side, 21, 36, .8)]:
        assert bar['cap'] and bar['pin'] and abs(bar['forecast'] - 100 * days / term) < .01, bar
        assert abs(bar['done'] - bar['forecast'] * share) < .01
        assert 'rgb(7, 100, 72)' in bar['paint'] and 'rgb(178, 220, 239)' in bar['paint']
        assert bar['tail'] == ('#b6a98d' if page.viewport_size['width'] < 500 else '#77746b')
    photo('tile-buffer')

    # A six-day overrun moves only the main deadline. Other lots still use their full width.
    saved = js('serialize(state)')
    js('state.rates[0]=[42];updateUI(true)')
    late, steady = tile_calendar(tile)
    assert late['pin'] and late['forecast'] == 100 and steady == side, (late, steady)
    assert abs(late['due'] - 100 * 48 / 54) < .01
    assert 'rgb(255, 162, 142)' in late['paint'] and 'rgb(255, 162, 142)' not in steady['paint']
    photo('tile-late')

    # Even long delays show the entire interval without moving the other line.
    previous = late['due']
    for rate in (20, 10):
        js('rate=>{state.rates[0]=[rate];updateUI(true)}', rate)
        beyond, steady = tile_calendar(tile)
        days = js("$('#counter').deal.running[0].race.load") - 1421
        assert beyond['pin'] and beyond['forecast'] == 100 and beyond['due'] < previous, beyond
        assert abs(beyond['due'] - 100 * 48 / days) < .01 and steady == side
        previous = beyond['due']
    photo('tile-beyond')

    # On a pickup at market price, only the forecast is marked.
    js('state.lines[0].spot=true;updateUI(true)')
    spot = tile_calendar(tile)[1]
    assert not spot['cap'] and spot['pin'] and spot['forecast'] == spot['due'] == 100
    assert abs(spot['done'] - 80) < .01 and abs(spot['width'] - main['width']) < .1
    assert tile.locator('[data-track="1"] time').inner_text() == '≈15.11.'
    photo('tile-spot')

    # A missed deadline cuts through completed work. Past and forecast overruns use different reds.
    js('saved=>{state=deserialize(saved);state.job.due=47;state.time+=8;updateUI(true)}', saved)
    missed = tile_calendar(tile)[0]
    assert missed['due'] < missed['done'] < missed['forecast'] and missed['pin'], missed
    assert 'rgb(229, 89, 67)' in missed['paint'] and 'rgb(255, 162, 142)' in missed['paint']
    photo('tile-missed')

    js('saved=>{state=deserialize(saved);updateUI(true)}', saved)
    assert tile_calendar(tile) == [main, side]
    js('saved=>{state=deserialize(saved);updateUI(true)}', original)


def check(browser, width):
    touch = width < 500
    press = partial(activate, touch=touch)
    errors = []
    with browser.new_context(viewport={'width': width, 'height': 850 if touch else 995}, has_touch=touch, locale='de-DE') as context:
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(8000)
        page.goto((dist / 'Factory.html').as_uri(), timeout=30000)
        found_company(page, touch=touch)
        js = page.evaluate
        js("setHints('off')")
        if width in (1366, 360):
            check_automatic_sales(page, press)
        prepare(page)
        tile = page.locator('#counter')
        book = page.locator('#win-order')
        cards = book.locator('#orderRows article')
        preview = page.locator('#win-lineOrder')

        def photo(name):
            if '--pictures' in sys.argv:
                page.screenshot(path=dist / f'parallel-{width}-{name}.png')

        def hover(groups, name):
            bubble = page.locator('#buttonHelp .lot-outlook')
            tile.hover()
            bubble.locator('.race-track').first.wait_for()
            lots = bubble.locator('.lot-group').evaluate_all("""rows=>rows.map(r=>
              [...r.querySelectorAll('[data-lot]')].map(e=>Number(e.dataset.lot)))""")
            assert lots == groups, lots
            assert bubble.locator('.race-track').evaluate_all("""tracks=>{
                const at=selector=>tracks.map(t=>t.querySelector(selector).getBoundingClientRect().x)
                return ['.race-flag','.race-today'].every(k=>Math.max(...at(k))-Math.min(...at(k))<1)
            }""")
            if name == 'before':
                # All flags show November 30. The side lot clears the shared loading bay in January.
                check_november(bubble, [17, 27, 63])
            else:
                calendar_marks(bubble)
            for lot, count in [(1, (12, 8)), (2, (4, 6)), (3, (0, 4))]:
                steps(bubble.locator(f'[data-lot="{lot}"] .race-track'), *count)
            if name != 'after':
                assert bubble.locator('.race-wait').count() == 1
                assert '12 × Weißblech' in bubble.inner_text()
                assert ('2 Tage Puffer' if name == 'before' else '77 Tage zu spät') in bubble.inner_text()
            photo(name)
            page.mouse.move(8, 8)

        # Both signed prices and the earlier partial shipment belong to the same order after reload.
        before = js('serialize(state)')
        assert tile.locator('[data-track] u:visible').count() == 2
        assert tile.locator('time:visible').count() == 2
        assert tile.locator('[data-track] time').all_inner_texts() == ['30.11.', '30.11.']
        assert tile.locator('[data-track="0"] sub').all_inner_texts() == ['+1']
        assert not tile.locator('[data-track="1"] sub').count()
        if not touch:
            # Close the previous hover before cycling through the spot and delay fixtures.
            page.mouse.move(8, 8)
            page.locator('#buttonHelp').wait_for(state='hidden')
        check_tile_calendar(page, tile, photo)
        assert js("$('#counter').deal.lots.map(l=>[l.track,l.race.start,l.race.load,l.race.gap])") == [
            [0, 1440, 1457, 12], [1, 1440, 1503, -34], [0, 1453, 1467, 2]]
        if not touch:
            hover([[1, 3], [2]], 'before')
            check_illustration(page)

            # A larger follow-up lot still crosses the deadline and ends five days late.
            js('state.orderQueue[0].qty=48;updateUI(true)')
            tile.hover()
            bubble = page.locator('#buttonHelp .lot-outlook')
            late = bubble.locator('[data-lot="3"].late')
            assert '5 Tage zu spät' in late.inner_text() and '5. Dez.' in late.inner_text()
            assert calendar_marks(bubble)[1]['forecast'] > calendar_marks(bubble)[1]['deadline']
            page.mouse.move(8, 8)
            js('state.orderQueue[0].qty=24;updateUI(true)')
        press(tile)
        cards.first.locator('.race-track').wait_for()
        assert not book.locator('.order-plan').count()
        assert not cards.locator('.plan-advice').count(), 'slower changeover recommended'
        assert cards.locator('.lot-stock.short').count() == 1
        reservation = book.locator('article[data-stage=queued]')
        assert cards.locator('.lane-tag').all_inner_texts() == ['H', 'H', '1']
        assert cards.last.evaluate("el=>el.classList.contains('lane-break')")
        assert 'Versand ≈' in cards.first.inner_text()
        assert 'Nachbestellen · 12 × Weißblech' in reservation.locator('.lot-stock.short').inner_text()
        assert reservation.locator('.plan-free').is_visible()
        assert not cards.first.locator('.plan-free').count()
        financial_terms(cards, [('403,20', 33), ('87,60', 51), ('345,00', 28)])
        toggles = cards.locator('.order-disclosure')
        assert toggles.evaluate_all('buttons=>buttons.map(b=>b.ariaExpanded)') == ['false'] * 3
        assert not cards.locator('.order-slip > i').count()
        assert cards.locator('.race-track:visible').count() == 3
        steps(cards.first.locator('.race-track'), 12, 8)
        steps(cards.last.locator('.race-track'), 4, 6)
        check_november(cards, [17, 27, 63])
        assert cards.first.locator('.race-caption strong').all_inner_texts() == ['18. Nov 1954', '30. Nov 1954']
        assert cards.first.locator('.race-flag').evaluate("""flag=>
            flag.getBoundingClientRect().top>=flag.closest('.load-race').querySelector('.race-count').getBoundingClientRect().bottom""")
        photo('book')
        if '--pictures' in sys.argv:
            cards.first.evaluate("e=>e.scrollIntoView({block:'start'})")
            photo('aligned')
        press(toggles.first)
        js('updateUI(true)')
        assert cards.first.locator('.order-detail').is_visible()
        assert cards.locator('.race-track:visible').count() == 3
        steps(cards.last.locator('.race-track'), 4, 6)
        press(toggles.nth(1))
        assert not cards.first.locator('.order-detail').is_visible()
        assert cards.nth(1).locator('.order-detail').is_visible()
        assert 'rechtzeitiger Nachbestellung von 12 × Weißblech' in reservation.locator('.lot-stock.short').inner_text()
        assert toggles.nth(1).get_attribute('aria-expanded') == 'true'
        press(cards.nth(1).locator('.order-slip'))
        assert not cards.locator('.order-detail:visible').count()
        check_november(cards, [17, 27, 63])
        steps(reservation.locator('.race-track'), 0, 4)
        assert '14. Nov 1954' in reservation.inner_text() and '28. Nov 1954' in reservation.inner_text()
        assert js('serialize(state)') == before

        # Filtering hides the predecessor without advancing the scheduled start.
        press(book.locator('[data-queue=queued]'))
        assert cards.count() == 1 and cards.locator('.race-wait').is_visible()
        assert '14. Nov 1954' in cards.inner_text()
        press(book.locator('[data-queue=all]'))
        assert js('serialize(state)') == before

        # With both lines already making tins, the slower main line can improve its forecast by switching the reservation.
        js("""()=>{
            const s=state,l=s.lines[0]
            s.stock[0]=92
            l.product=s.floorLog.rates[1].product=0
            lineMachine(s,1).tooling=0
            s.rates[0]=[20]
            updateUI(true)
        }""")
        before = js('serialize(state)')

        # Compare the same two active tin orders before and after the reservation moves.
        if not touch:
            press(book.locator('.title [data-action=close]'))
            hover([[1, 3], [2]], 'pinned')
            press(tile)
            assert js('serialize(state)') == before
        plan = reservation.locator('.plan-advice')
        suggestion = plan.locator('[data-action^="chooseLane:"]')
        assert '4. Jan.' in plan.inner_text(), plan.inner_text()
        press(suggestion)
        assert 'Beginn 10. Nov. → 4. Jan.' in preview.inner_text() and '43 Tage früher' in preview.inner_text(), preview.inner_text()
        assert js('serialize(state)') == before
        photo('trial')
        press(preview.locator('[data-action=cancelStaff]'))
        assert js('serialize(state)') == before and book.is_visible()
        if touch:
            press(suggestion)
        else:
            suggestion.press('Enter')
        press(preview.locator('[data-action=reserveLane]'))
        assert js('state.orderQueue[0].routeLine===1')
        assert js("$('#counter').deal.lots.map(l=>[l.track,l.entry.done,Math.floor(l.plan.start),l.race.load])") == [
            [0, 72, 1440, 1510], [1, 24, 1440, 1503], [1, 0, 1449, 1503]]
        assert cards.locator('.lane-tag').all_inner_texts() == ['H', '1', '1']
        assert not plan.count() and cards.last.locator('.race-wait').is_visible()
        photo('moved')
        press(book.locator('.title [data-action=close]'))
        js('state=deserialize(serialize(state));updateUI(true)')
        if not touch:
            hover([[1], [2, 3]], 'after')
        assert js("$('#counter').deal.lots.at(-1).race.gap===-34 && state.orderQueue[0].routeLine===1")

        # The second reservation on H appears above the first on line 1 in the grouped view.
        js("selectOrder(state,{...marketLot(state,0),routeLine:0});updateUI(true)")
        assert js("state.orderQueue.map(o=>o.routeLine)") == [1, 0]
        press(tile)
        lanes = reservation.locator('.lane-tag')
        grips = reservation.locator('[data-queue=move]:visible')
        assert lanes.all_inner_texts() == ['H', '1']
        assert grips.count() == 0
        press(reservation.first.locator('.order-disclosure'))
        assert reservation.first.locator('[data-queue=up]').is_hidden()
        assert reservation.first.locator('.order-effect').is_hidden()
        press(book.locator('[data-queue=queued]'))
        assert lanes.all_inner_texts() == ['1', 'H'] and grips.count() == 2
        assert reservation.last.locator('.order-detail').is_visible()
        press(reservation.last.locator('[data-queue=up]'))
        assert js("state.orderQueue.map(o=>o.routeLine)") == [0, 1]
        assert lanes.all_inner_texts() == ['H', '1']
        press(book.locator('[data-queue=all]'))
        assert grips.count() == 0 and reservation.first.locator('.order-detail').is_visible()
        press(book.locator('.title [data-action=close]'))

        # A blocked side line has a deadline and real packed stock but no estimated day.
        prepare(page, april=True)
        assert js("$('#counter').deal.lots.map(l=>[l.track,l.entry.done,l.race.load,l.race.gap,l.race.due])") == [
            [0, 12, 1305, 44, 1349], [1, 20, None, None, 1289]]
        main_bar, blocked_bar = tile_calendar(tile)
        assert 0 < main_bar['forecast'] < main_bar['due'] == blocked_bar['due'] == 100
        assert blocked_bar['cap'] and not blocked_bar['hasPin'] and abs(blocked_bar['done'] - 100 * 20 / 48) < .01
        assert 'rgb(233, 220, 191)' in blocked_bar['paint'] and 'rgb(178, 220, 239)' not in blocked_bar['paint']
        if not touch:
            tile.hover()
            bubble = page.locator('#buttonHelp .lot-outlook')
            bubble.locator('.race-track').first.wait_for()
            main, blocked = calendar_marks(bubble)
            assert blocked['deadline'] < main['forecast'] < main['deadline'], (main, blocked)
            assert blocked['forecast'] is None
            page.mouse.move(8, 8)
        press(tile)
        assert '44 Tage Puffer' in cards.first.inner_text()
        assert 'Ausgabe voll' in book.inner_text() and '16. Jun 1954' in cards.first.inner_text()
        financial_terms(cards, [('201,60', 33), ('276,00', 28)])
        main, blocked = calendar_marks(cards)
        assert blocked['deadline'] < main['forecast'] < main['deadline'] and blocked['forecast'] is None
        photo('blocked')
        assert cards.last.inner_text().count('Ausgabe voll') == 1, cards.last.inner_text()
        crew = cards.last.locator('.order-routing')
        assert 'Wartet auf ' in crew.inner_text()
        crew.scroll_into_view_if_needed()
        photo('waiting')
        press(cards.last.locator('.order-disclosure'))
        assert cards.last.inner_text().count('Ausgabe voll') == 1 and 'Wartet auf ' in crew.inner_text()
        check_overlap(page, press, photo, 2 if width in (320, 1366) else 0)
        if width == 320:
            check_availability(page, press, photo)
            check_compact_strip(page)
        assert not errors, errors[:2]
        print(browser.browser_type.name, width, 'parallel book, handling steps, route and blocked output OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
            with engine.launch() as browser:
                for width in (1366, 320, 360, 390):
                    check(browser, width)
