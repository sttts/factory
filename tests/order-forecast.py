"""Show the supplier shortcut only while delivery limits the active lot."""
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company, prepare_shared_lines, press, select_language


game = Path(__file__).resolve().parents[1] / 'dist' / 'Factory.html'


def prepare(page):
    prepare_shared_lines(page)
    page.evaluate("""() => {
        const s=state,line=s.lines[0]
        s.month=55
        s.time=1670
        s.network.holiday='verpasst'
        s.network.supplied={join:24}
        s.autoBuy=s.autoOrder=false
        s.orderQueue=[]
        s.purchase=s.receipt=null
        s.stock[1]=0
        s.partLoads=[]
        Object.assign(line,{remaining:24,qty:36,done:12,parts:0,packed:0,phase:0,spot:false,due:57,state:'Material fehlt'})
        delete line.formed
        s.floorLog={count:60,at:problemSecond(s.time),staff:{},machines:{},buffers:{},rates:{
            1:{product:1,total:12,points:Array.from({length:60},(_,i)=>+(i%6===5))}
        }}
        updateUI(true)
    }""")


def check_waiting_lots(page, book):
    prepare(page)
    page.evaluate("""() => {
        state.stock[0]=160
        for(const [product,routeLine] of [[1,1],[0,0],[1,1]]) {
            selectOrder(state,{...marketLot(state,product),qty:24,routeLine})
        }
        updateUI(true)
    }""")
    book.locator('.order-tools input').fill('')
    forecasts = """() => $('#counter').deal.lots.filter(lot=>lot.entry.stage==='queued')
        .map(lot=>[lot.track,lot.race.start,lot.race.load,lot.issue||null])"""
    lots = page.evaluate(forecasts)
    other = next(row for row in lots if row[0] == 0)
    assert other[1] is not None and other[2] is not None, lots
    assert [row[1:] for row in lots if row[0] == 1] == [
        [None, None, 'Wartet auf den vorherigen Auftrag'],
        [None, None, 'Wartet auf den vorherigen Auftrag'],
    ], lots
    assert book.locator('article[data-stage=queued] .order-routing').filter(
        has_text='Wartet auf den vorherigen Auftrag').count() == 2
    page.evaluate('orderMaterials(state,24,1);updateUI(true)')
    booked = page.evaluate(forecasts)
    assert next(row for row in booked if row[0] == 0) == other
    assert all(row[1] is not None and row[2] is not None for row in booked if row[0] == 1), booked


def check(engine, width, touch):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page, touch=touch)
        prepare(page)
        press(page.locator('#counter'), touch=touch)
        book = page.locator('#win-order')
        search = book.locator('.order-tools input')
        search.fill('Werkzeugkästen')
        chart = book.locator('.load-race')
        supply = chart.locator('.forecast-supply')
        buy = supply.get_by_role('button', name='Lieferanten ↗')
        assert 'Termin offen' in chart.inner_text() and 'zu spät' not in chart.inner_text()
        assert 'Stahlblech fehlt.' in supply.inner_text()
        assert '10 Stück in 30 Tagen' in chart.inner_text()
        assert page.evaluate("""() => {
            const lot=$('#counter').deal.lots.find(l=>l.track===1)
            return lot.race.load===null&&lot.race.due!==null
        }""")
        page.evaluate('state.lines[0].service=30;updateUI(true)')
        assert not supply.count()
        page.evaluate('state.lines[0].service=0;updateUI(true)')
        assert supply.is_visible()

        # A shortcut opens the regular purchase window. Ordering happens at its normal purchase button.
        cash = page.evaluate('state.money')
        press(buy, touch=touch)
        market = page.locator('#win-market')
        quote = market.locator('.supply-action [data-action^="buy:"]')
        assert 'Stahlblech' in quote.inner_text()
        assert page.evaluate('cash=>marketIndex===1&&!state.purchase&&state.money===cash', cash)
        press(market.locator('.title [data-action=close]'), touch=touch)
        assert search.input_value() == 'Werkzeugkästen' and supply.is_visible()
        press(buy, touch=touch)
        press(quote, touch=touch)
        assert page.evaluate('cash=>state.purchase?.product===1&&state.purchase.qty===24&&state.money<cash', cash)
        if market.is_visible():
            press(market.locator('.title [data-action=close]'), touch=touch)
        page.evaluate('state.purchase.arrives=state.time+9;updateUI(true)')
        assert '30. Juni' in supply.inner_text()
        assert '12. Sep 1955' in chart.inner_text()
        assert chart.locator('.race-wait').is_visible()

        # Use the same arriving truck for all cases. Nearby pallets can cover the delivery lead time.
        for stock, staged, service, waits in [(6, 0, 0, False), (6, 6, 0, False), (2, 0, 0, True), (0, 0, 30, False)]:
            page.evaluate("""([stock,staged,service]) => {
                state.stock[1]=stock
                state.partLoads=staged?[{to:1,type:'blank',product:1,qty:staged}]:[]
                state.lines[0].service=service
                updateUI(true)
            }""", [stock, staged, service])
            assert supply.is_visible() == waits, (stock, staged, service, chart.inner_text())
            assert chart.locator('.race-wait').count() == 0

        page.evaluate('state.lines[0].service=0;updateUI(true)')
        for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, lang, touch=touch)
            assert supply.is_visible()
            assert ('Lkw erwartet am' in supply.inner_text()) == (lang == 'de')
            assert supply.evaluate('el=>el.scrollWidth<=el.clientWidth+1')

        # The real receiver accepts and shelves the delivery as the simulation advances.
        assert page.evaluate("""() => {
            for(let i=0;i<400&&(state.purchase||state.receipt);i++) tick(state,.1,false)
            updateUI(true)
            return !state.purchase&&!state.receipt&&state.stock[1]>0
        }""")
        # A modal inspection can defer the book's refresh until the player accepts the deadline.
        inspection = page.locator('#decisionDesk [data-action="inspection:accept"]')
        for _ in range(page.evaluate('state.checks.length')):
            if not inspection.is_visible():
                break
            press(inspection, touch=touch)
        supply.wait_for(state='detached')
        check_waiting_lots(page, book)
        assert not errors, errors[:2]
        print(engine.name, width, 'material delay, standard purchase and arrival OK')


with sync_playwright() as pw:
    check(pw.chromium, 1366, False)
    check(pw.webkit, 360, True)
