"""Find, research, prepare and sell decorated tins using the same offline desktop as a new player."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
url = (root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')).as_uri()


def check_navigation(page, click):
    js = page.evaluate
    page.set_viewport_size({'width': 744, 'height': 800})
    js("""panels.replaceChildren();state=startShift(state.identity);state.skills=products.map((p,id)=>id)
          state.stock[2]=6;openPanel('storage');updateUI(true)""")
    before = js('serialize(state)')
    click('storage', 'catalog:2')
    catalog = page.locator('#win-catalog')
    assert 'Lackblech' in catalog.inner_text()
    click('catalog', 'returnProduct')
    assert page.locator('#win-storage').is_visible()

    # Enter the same catalogue twice from a local query and restore its previous selection and query.
    click('storage', 'catalog:2')
    search = catalog.locator('input')
    search.fill('Blechdosen')
    search.press('Enter')
    assert js('catalogId===0') and 'Weißblech' in catalog.inner_text()
    click('catalog', 'returnProduct')
    assert js('catalogId===2') and search.input_value() == 'Blechdosen'
    search.fill('')
    catalog.locator('[data-fold=catalog-tools] > summary').click()
    click('catalog', 'component:coat')
    assert 'Lackhülsen' in page.locator('#win-component').inner_text()
    click('component', 'returnProduct')
    click('catalog', 'panel:press0')
    page.wait_for_function('!!flowFrame')
    click('press0', 'catalog:0')
    assert js('catalogId===0')
    click('catalog', 'returnProduct')
    assert page.locator('#win-press0 .machine-head').is_visible()
    click('press0', 'returnProduct')
    assert js('catalogId===2')
    assert before == js('serialize(state)')

    # A nested product lookup may replace the whole circular. Keep the original ranking and page.
    js("panels.replaceChildren();openPanel('order');updateUI(true)")
    click('order', 'panel:product')
    click('product', 'offerFilter')
    click('product', 'offerSector:road')
    click('product', 'offerSort:quick')
    click('product', 'offerPage:1')
    book = page.locator('#win-product')
    row = book.locator('article[data-offer]').last
    row.locator('.bid-head').click()
    row.locator('[data-fold^="terms-"] > summary').click()
    row.locator('[data-action^="catalog:"]').scroll_into_view_if_needed()
    inspect = """()=>{
      const {list,page,mode,filter}=offerBook(state)
      return [list,page,mode,filter,$('#win-product .content').scrollTop,cameraPosition()]
    }"""
    snapshot = js(inspect)
    assert snapshot[1:4] == [1, 'quick', 'road'] and snapshot[4] > 100
    chosen = row.get_attribute('data-offer')
    click('product', 'catalog:'+chosen)
    assert js('catalogId') == int(chosen)
    click('catalog', 'reviewOffer:'+chosen)
    assert js('offerBook(state).pick') == int(chosen)
    click('product', 'returnProduct')
    js("camera.u+=80;camera.v+=50")
    click('catalog', 'returnProduct')
    restored = js(inspect)
    assert restored == snapshot, (restored, snapshot)
    assert before == js('serialize(state)')

    # The next month can change all terms, but cannot reorder the displayed page.
    previous = row.inner_text()
    js("state.month++;state.time+=MONTH;refreshMarket(state);updateUI(true)")
    assert row.get_attribute('data-offer') == chosen and row.inner_text() != previous
    assert 'Konditionen geändert' in row.inner_text() and js(inspect)[:4] == snapshot[:4]
    assert js("Array.from(document.querySelectorAll('#win-product [data-offer]')).every(el=>el.innerText.includes(state.contracts[+el.dataset.offer].name))")


def check_order_filter(page):
    # A busy order book combines the queue switch with a local filter, including a customer's model.
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.orderQueue=[1,2,9,20].map(i=>({...s.contracts[i]}))
        Object.assign(s.orderQueue[3],{name:'Müller & Sohn',requestKey:'wolfMirror'})
        openPanel('order')
        updateUI(true)
    }""")
    before = js('serialize(state)')
    window = page.locator('#win-order')
    field = window.locator('.order-search input')
    rows = window.locator('#orderRows article')
    assert rows.count() == 5
    hints = set()
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        hint = field.get_attribute('placeholder')
        assert hint and hint == field.get_attribute('aria-description')
        hints.add(hint)
        assert window.locator('.order-search span').inner_text() == js("tr('Filtern')")
        assert window.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), code
    assert len(hints) == 7 and 'Kunde, Produkt oder Modell …' in hints
    for term in ('muller', js("modelLabel('wolf1')"), js('products[20].name')):
        field.fill(term)
        assert rows.count() == 1 and 'Müller & Sohn' in rows.inner_text(), term
    window.locator('[data-queue=active]').tap()
    assert not rows.count() and window.locator('.order-empty').inner_text() == 'Keine Treffer'
    field.clear()
    assert rows.count() == 1 and rows.get_attribute('data-stage') == 'active'
    window.locator('[data-queue=all]').tap()
    assert rows.count() == 5 and js('serialize(state)') == before


def check_rush(page, click):
    js = page.evaluate
    js("""panels.replaceChildren();state=startShift(state.identity);state.skills.push(1,2);state.money=900
          state.autoBuy=true
          selectOrder(state,{...state.contracts[1],due:9,tender:true})
          Object.assign(state.contracts[2],{qty:100,price:6,due:3})
          showOffer(2);updateUI(true)""")
    offer = page.locator('#win-product [data-offer="2"]')
    assert 'Verzugsabzug' in offer.inner_text() and '−120 M' in offer.inner_text()
    assert js('orderCost(state,state.contracts[2]).income===480 && state.orderQueue.length===1')
    expected = js('flowAmount(orderCost(state,state.contracts[2]).net,true)')
    assert expected in offer.inner_text()
    offer.locator('[data-fold=dates-2] > summary').click()
    assert 'Wartezeit' in offer.inner_text() and 'Produktionszeit' in offer.inner_text()
    assert '−120 M' in offer.locator('[data-fold=dates-2]').inner_text()
    click('product', 'accept:2')
    click('product', 'orderList:all')
    todo = page.locator('#orderRows article[data-stage=queued]')
    assert todo.count() == 2
    todo.last.locator('.order-slip').click()
    preview = todo.last.locator('.order-effect').inner_text()
    assert '↑' in preview and js('state.orderQueue[0].name') in preview and 'Verbindlich' in preview
    assert not todo.first.locator('[data-queue=remove]').count()
    # A threatened lot exposes the same move directly beside the consequences for the other customer.
    assert todo.last.locator('[data-queue=up]').is_hidden()
    todo.last.locator('[data-queue=promote]').click()
    assert js('state.orderQueue[0].product===2 && state.orderQueue[1].tender')
    page.keyboard.press('Escape')


def check_contract(page, click):
    js = page.evaluate
    js("""panels.replaceChildren();state=startShift(state.identity);state.autoBuy=true;state.money=8000
          state.delivered=state.job.qty;dispatch(state);openPanel('order');updateUI(true)""")
    page.locator('#win-order [data-fold=order-history] > summary').click()
    click('order', 'panel:clients')
    card = page.locator('#win-clients .client-card').first
    card.locator('summary').click()
    assert 'zweiten Lieferung' in card.inner_text() and not card.locator('.agreement').count()
    js("""selectOrder(state,{...state.contracts[0],name:customers[0]})
          state.delivered=state.job.qty;dispatch(state);updateUI(true)""")
    before = js('serialize(state)')
    for label in ('Zuverlässigkeit', 'Reklamationen', 'Laufzeit', 'Lieferrhythmus', 'Zahlungsziel', 'Verzugsabzug'):
        assert label in card.inner_text(), label
    assert not js('state.job') and js('serialize(state)') == before
    card.locator('[data-action^="standing:0-sign-"]').click()
    assert js('state.job.standing && standingJobs(state).length===3')
    assert not card.locator('[data-action^="standing:"]').count()

    # With early production the original 84 tins fit. A larger order still jeopardises the next standing delivery.
    assert js('state.contracts[0].qty===84 && !orderPlan(state,state.contracts[0]).risk')
    js('Object.assign(state.contracts[0],{qty:96,due:contractMonths(96,0)})')
    assert js('orderPlan(state,state.contracts[0]).risk.name===customers[0]')
    click('clients', 'returnProduct')
    click('order', 'panel:product')
    bid = page.locator('#win-product [data-offer="0"] .bid-head')
    assert 'Stammkunde gefährdet' in bid.inner_text(), bid.inner_text()
    bid.click()
    risk = page.locator('#win-product .standing-impact')
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        warning = risk.inner_text()
        assert js("tr('Stammkunde gefährdet')") in warning and js('tr(customers[0])') in warning, (code, warning)
        assert js("tr('Lieferverträge gesichert')") in warning, (code, warning)
    click('product', 'panel:clients')
    js("""state=deserialize(serialize(state));state.posts[7]=null;updateUI(true)""")
    if not card.evaluate('e=>e.open'):
        card.locator('summary').click()
    assert 'Versand unbesetzt' in card.inner_text()
    assert card.locator('.agreement-risk [data-action="prepare:0"]').count()
    js("""state.posts[7]=7;for(let i=0;i<9;i++){state.time=(state.month+1)*MONTH;monthEnd(state)}
          updateUI(true)""")
    assert js('state.network.clients[customers[0]].contract.next===12')
    assert 'Vertrag verlängern' in card.inner_text() and 'Neu verhandeln' in card.inner_text()
    card.locator('[data-action^="standing:0-negotiate-"]').click()
    assert js('state.network.clients[customers[0]].contract.renewal.start===12')
    assert 'Vertrag unterzeichnet' in card.inner_text()
    page.set_viewport_size({'width': 360, 'height': 780})
    before = js('serialize(state)')
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        if not card.evaluate('e=>e.open'):
            card.locator('summary').click()
        text = card.inner_text()
        assert ('Zuverlässigkeit' in text) == (code == 'de') and js('tr(customers[0])') in text, code
        assert page.locator('#win-clients .content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), code
        missing = card.evaluate('e=>[...e.querySelectorAll("button")].filter(b=>!buttonHelp(b)).map(b=>b.dataset.action)')
        assert not missing, missing
    assert before == js('serialize(state)')


def check_commissioning(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1200, 'height': 850})
    js("""panels.replaceChildren();state=startShift(state.identity,9);state.skills.push(24,13)
          state.autoBuy=true;state.money=6000;showOffer(24);updateUI(true)""")
    window = page.locator('#win-product')
    slip = window.locator('[data-offer="24"] .finish-plan')
    assert js("finishBudget(state,24)>0 && !finishPlan(state,24).issue")
    assert js('mark(finishBudget(state,24))') in slip.inner_text()
    assert slip.locator('canvas').evaluate('e=>e.width===160 && e.height===128')
    slip.locator('summary').click()
    for label in ('Materialkosten', 'Fracht und Wartung', 'Lieferweg', 'Energieanteil', 'Engpass', 'Bauzeit'):
        assert label in slip.inner_text(), label

    # A rejected quote stays editable. Leaving it restores the exact offer and the player's fold.
    button = slip.locator('[data-action="finishPlan:24"]')
    button.scroll_into_view_if_needed()
    before = js("serialize(state)")
    js("window.offerSource=$('#win-product')")
    button.click()
    assert js('floorPlan.forProduct===24 && floorPlan.selection.type===finishType(24)')
    confirm = page.locator('#planner [data-edit=order]')
    assert confirm.is_enabled() and js('serialize(state)') == before
    js('state.money=0')
    confirm.click()
    page.wait_for_function("floorPlan?.result.issue==='Zu wenig Geld' && !installedFinish(state,24)")
    js('state.money=6000;state.skills=state.skills.filter(id=>id!==24);reviewPlan()')
    assert confirm.is_disabled() and js("floorPlan.result.issue==='Forschung fehlt'")
    js('state.skills.splice(-1,0,24)')
    page.locator('#planner [data-edit=discard]').click()
    assert js("offerSource===$('#win-product') && !floorPlan && serialize(state)") == before
    assert slip.locator('details[open]').count() == 1

    # Commissioning is not an implicit acceptance, even on touch screens.
    page.set_viewport_size({'width': 360, 'height': 780})
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        assert js("tr('Anlauf und Kosten')") in slip.inner_text(), code
        assert window.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), code
    assert js('serialize(state)') == before
    button.tap()
    payment = js("floorPlan.result.cost")
    confirm.tap()
    assert js("!floorPlan && !!installedFinish(state,24) && state.job.product===9 && !state.orderQueue.length")
    assert js('state.money') == 6000 - payment
    assert js("offerSource===$('#win-product')")
    js("showOffer(13);updateUI(true)")
    aircraft = window.locator('[data-offer="13"] .finish-plan')
    assert 'Flugfeld' in aircraft.inner_text() and js('sizeLabel(finishType(13))') in aircraft.inner_text()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1440, 'height': 904}, locale='de-DE', has_touch=True)
        page.set_default_timeout(5500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto(url, timeout=30000)
        found_company(page)
        js = page.evaluate

        def click(kind, action):
            page.locator(f'#win-{kind} [data-action="{action}"]').first.click()

        def run_until(condition, days):
            js(f"""()=>{{
                for(let i=0;i<{days}*60&&!({condition})&&!state.lost;i++) tick(state)
                if(!({condition})) throw Error([state.month,state.money,state.job?.product,state.delivered,state.presses[0].state].join(','))
                updateUI(true)
            }}""")

        js("""setSpeed(0);setHints('off');state=startShift(state.identity);state.autoBuy=state.autoOrder=true
              for(const p of state.presses) p.auto=true
              panels.replaceChildren();updateUI(true)""")
        page.locator('#counter').tap()
        assert page.locator('#win-order .order-tools').is_hidden()
        page.locator('#win-order [data-action="panel:product"]').tap()
        before = js('serialize(state)')

        # This list contains customer enquiries only. Enter must never accept an offer.
        offers = page.locator('#win-product')
        offers.locator('[data-fold=offer-filters] > summary').tap()
        field = offers.get_by_role('searchbox', name='Filtern')
        assert field.get_attribute('placeholder') == 'Kunde, Produkt oder Modell …'
        field.fill('Lack')
        field.press('Enter')
        assert 'Keine Treffer' in offers.inner_text() and not offers.locator('[data-offer],.catalog-results').count()
        assert before == js('serialize(state)')
        field.fill('')
        assert offers.locator('[data-offer="0"]').is_visible()

        # The catalog search spans materials, products, machines and research.
        click('product', 'panel:catalog')
        catalog = page.locator('#win-catalog')
        search = catalog.get_by_role('searchbox', name='Suche')
        assert search.get_attribute('placeholder') == 'Produkt, Rohstoff, Maschine'
        search.fill('Lack')
        results = catalog.locator('.catalog-results')
        assert results.locator('strong').all_text_contents() == ['Rohstoff', 'Vorprodukte', 'Maschinen', 'Forschung']
        for term in ('Lackblech', 'Lackhülsen', 'Lackiererei', 'Mehrfarblack'):
            assert term in results.inner_text()
        search.fill('Schmuck')
        search.press('Enter')
        assert js('catalogId===2')
        catalog.locator('[data-fold=catalog-study] > summary').click()
        catalog.locator('[data-fold=catalog-ready] > summary').click()
        assert 'Mehrfarblack' in catalog.inner_text() and '1951' in catalog.inner_text()
        assert '230 M' in catalog.inner_text() and '4 Mon.' in catalog.inner_text()
        assert 'Stanzerei → Gehäuse → Lackiererei → Lackhülsen' in catalog.inner_text()
        catalog.locator('.margin').click()
        assert catalog.locator('details[open] [class=row]').first.is_visible()
        click('catalog', 'upgradePath:2')
        assert 'Mehrfarblack' in page.locator('#win-lab .upgrade-route').inner_text()
        click('lab', 'returnProduct')
        assert catalog.locator('details[data-fold=margin]').evaluate('e=>e.open')
        assert before == js('serialize(state)')

        # Use the first customer's receipts and a fixed-rate loan to cover the next production run.
        js('buildDoor(state,6)')
        run_until('state.month===7', 212)
        assert js('state.deliveries===1 && state.money>230')
        click('catalog', 'research:2')
        assert js('state.research?.id===2 && state.research.months===4')
        js('state=deserialize(serialize(state));panels.replaceChildren();updateUI(true)')
        run_until('state.skills.includes(2)', 121)
        memo = page.locator('#notifications .notice:has([data-action="prepare:2"])')
        assert memo.count() == 1 and 'Schmuckdosen' in memo.inner_text() and memo.locator('img').count() == 1
        if page.locator('#win-patents').count():
            click('patents', 'close')
        before = js('serialize(state)')
        memo.locator('.notice-link').click()
        assert memo.count() and before == js('serialize(state)')
        page.locator('#notifications .memo:has([data-action="prepare:2"]) .clear-notice').click()
        assert not memo.count()
        before = js('serialize(state)')
        prep = page.locator('#win-prepare')
        assert 'Lackblech' in prep.inner_text() and 'Lackhülsen' in prep.inner_text()
        assert 'Absaugung fehlt' in prep.inner_text() and 'Hausbank' in prep.inner_text()
        click('prepare', 'planAir')
        assert js("$('#win-exhaust').exhaustSource===state.presses[0] && traceExhaust(state,state.presses[0]).cost>0")
        assert page.locator('#win-exhaust [data-action=ductQuote]').count()
        click('exhaust','stationBack')
        assert before == js('serialize(state)')
        click('prepare', 'panel:bank')
        click('bank', 'fixed:300')
        assert js('state.debt===300')
        click('bank', 'returnProduct')
        # Wait for the next serial order to reach its real reservation point.
        run_until('state.orderQueue.some(o=>o.product===0)', 150)
        click('prepare', 'reviewOffer:2')
        offer = page.locator('#win-product [data-offer="2"]')
        refreshed = offer.locator('[data-action="reviewTerms:2"]:visible').first
        if refreshed.count():
            refreshed.click()
        # An automatic reservation already occupies the next slot. The manual lot must follow it.
        assert js("state.orderQueue.length===1 && state.orderQueue[0].product===0")
        details = offer.inner_text()
        assert 'Zahlungseingang' in details and 'In Warteliste aufnehmen' in details, details
        click('product', 'accept:2')
        assert js('state.orderQueue.length===2 && state.orderQueue[0].product===0 && state.orderQueue[1].product===2')
        click('product', 'autoOrder')
        # Give the launch priority over the automatic reserve before the original delivery deadline.
        js("editOrder(state,state.orderQueue[1],'up')")
        js('state=deserialize(serialize(state));panels.replaceChildren();updateUI(true)')
        assert js('state.orderQueue.length===2 && state.orderQueue[0].product===2 && state.autoOrder')
        run_until('state.firstDecorated', 300)

        # A rival can issue an ultimatum before the first decorated tins ship. Answer it before opening the book.
        if js('!!pendingBoycott(state)'):
            rival = js('pendingBoycott(state).id')
            receipt = js('state.firstDecorated')
            page.locator('#decisionDesk [data-action="aid:decline"]').click()
            assert js('!decisionDesk.open && state.network.boycott.id') == rival
            assert js('state.firstDecorated') == receipt

        page.locator('#counter').click()
        page.locator('#win-order [data-fold=order-history] > summary').click()
        bill = page.locator('#win-order .launch-bill')
        assert 'Vorkalkulation' in bill.inner_text() and 'Ausstehend' in bill.inner_text()
        assert js('state.firstDecorated.actual>0 && state.firstDecorated.estimate.cost>0')
        bill.locator('summary').click()
        assert 'Lohnanteil' in bill.inner_text() and 'Energieanteil' in bill.inner_text()
        assert js('''()=>{
            const b=deserialize(serialize(state)).firstDecorated
            return b.charges.labour>0&&b.charges.energy>0&&Math.abs(costTotal(b.charges)-b.actual)<.01
        }''')
        run_until('state.month===state.firstDecorated.due', 64)
        assert 'Zahlungseingang' in bill.inner_text() and js('!state.accounts.length')

        # The research result remains accessible from both the lab and the newspaper.
        js("panels.replaceChildren();openPanel('lab');updateUI(true)")
        page.locator('#win-lab .launch-card [data-action="catalog:2"]').click()
        assert js('catalogId===2')
        click('catalog', 'returnProduct')
        assert page.locator('#win-lab .launch-card').is_visible()
        js("panels.replaceChildren();openPanel('paper');readPaper(state.news.find(n=>n.completed===2).month);updateUI(true)")
        edition = js('issue')
        page.locator('#win-paper .launch-card [data-action="catalog:2"]').click()
        assert js('catalogId===2')
        click('catalog', 'returnProduct')
        assert js('issue') == edition and page.locator('#win-paper .launch-card').is_visible()

        # Locked recipes, an occupied lab and no funds each leave an actionable explanation.
        js("""panels.replaceChildren();state=startShift(state.identity);state.month=2;state.time=60
              learn(state,1);showCatalog(2);updateUI(true)""")
        catalog.locator('[data-fold=catalog-study] > summary').click()
        assert 'Labor belegt' in catalog.inner_text()
        js('state.research=null;state.money=0;updateUI(true)')
        assert 'Es fehlen 230 M' in catalog.inner_text() and 'Hausbank' in catalog.inner_text()
        js('state.skills.push(2);state.network.buyParts=false;updateUI(true)')
        catalog.locator('[data-fold=catalog-ready] > summary').click()
        assert 'Teilezukauf aus' in catalog.inner_text()
        catalog.locator('.preparation [data-action="buyParts:1"]').click()
        assert js('state.network.buyParts && !state.orderQueue.length')
        click('catalog', 'supplyFor:2')
        assert js('marketIndex===2')
        click('market', 'reviewOffer:2')
        assert js("$('#win-product [data-offer]').dataset.offer==='2'")

        # Keep a highlighted card fixed and never commit the terms beneath a held gesture.
        js("state.money=900;updateUI(true)")
        btn = offer.locator('[data-action="accept:2"]')
        btn.hover()
        page.mouse.down()
        js("state.month++;state.time+=MONTH;refreshMarket(state);updateUI(true)")
        page.mouse.up()
        assert js('!state.orderQueue.length')
        assert 'Konditionen geändert' in offer.inner_text()
        click('product', 'reviewTerms:2')
        click('product', 'accept:2')
        assert js('state.orderQueue.length===1 && state.orderQueue[0].price===state.contracts[2].price')

        # A signed order opens the full book, including lots that started immediately on another line.
        click('product', 'orderList:all')
        queued = page.locator('#orderRows article[data-stage=queued]')
        assert queued.count() == 1 and queued.evaluate('row => row.entry.order === state.orderQueue[0]')
        assert page.locator('#win-order .order-tools').is_hidden()
        assert page.locator('#orderRows article').count() == js('orderEntries(state).length')
        page.keyboard.press('Escape')

        check_order_filter(page)
        check_rush(page, click)
        check_contract(page, click)
        check_navigation(page, click)

        # Local text fragments work on a small touch screen. Switching languages keeps state unchanged.
        js('panels.replaceChildren();showCatalog(2);updateUI(true)')
        page.set_viewport_size({'width': 360, 'height': 780})
        before = js('serialize(state)')
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            query = js("tr(products[2].name).slice(0,4)")
            assert catalog.locator('input').get_attribute('placeholder') == js("tr('Produkt, Rohstoff, Maschine')"), code
            catalog.locator('input').fill(query)
            assert catalog.locator('.catalog-results [data-action="catalog:2"]').count()
            catalog.locator('input').fill('')
            assert catalog.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), code
            missing = catalog.evaluate('e=>[...e.querySelectorAll("button")].filter(b=>!buttonHelp(b)).map(b=>b.dataset.action)')
            assert not missing, missing
        assert js('serialize(state)') == before
        # A chair needs one set from any source. A wardrobe also needs veneer and hardware.
        js('''()=>{
            const s=state=startShift(state.identity)
            s.components={9:8}
            s.stock[10]=4
            s.network.parts.plane=3
            panels.replaceChildren()
            showCatalog(10)
            updateUI(true)
        }''')
        chain = catalog.locator('.chain')
        catalog.locator('[data-fold=catalog-ready] > summary').tap()
        assert '15 /' in catalog.locator('.preparation').inner_text()
        assert 'Ein Satz je Stück' in catalog.locator('.preparation').inner_text()
        assert 'Eigenbedarf' in chain.inner_text() and 'Oder selbst herstellen' in chain.inner_text()
        assert not catalog.locator('.preparation [data-action^="buyParts:"]').count()
        catalog.locator('.preparation [data-action="component:plane"]').first.tap()
        click('component', 'returnProduct')
        assert js('catalogId===10')
        chain.locator('[data-action="catalog:9"]').tap()
        assert js('catalogId===9')
        click('catalog', 'returnProduct')
        assert js('catalogId===10')
        js('showCatalog(24);updateUI(true)')
        assert 'Furnierholz' in catalog.locator('.catalog-sheet').first.inner_text()
        assert 'Möbelzuschnitte' in chain.inner_text()
        chain.locator('[data-command=catalogPart]').select_option('stamp')
        assert 'Scharniere und Griffe' in chain.inner_text()
        assert chain.locator('[data-plan=stamp]').is_visible()
        check_commissioning(page)

        # Scheduled workshop output only counts as ready once the parts have been produced.
        js("""()=>{
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            s.purchase=null
            s.autoBuy=s.autoOrder=false
            s.stock[1]=100
            s.job.qty=12
            tick(s,step/secondsPerDay,false)
            const stamp=s.objects.find(o=>o.type==='stamp'),join=s.objects.find(o=>o.type==='join')
            stamp.stopped=true
            s.network.parts.stamp=12
            s.partLoads=[{to:-cell(join.x,join.y),type:'stamp',qty:12}]
            panels.replaceChildren()
            prepareId=1
            openPanel('prepare',s.job)
            updateUI(true)
        }""")
        frames=page.locator('#win-prepare .proposal-step').filter(has_text='Schweißrahmen')
        assert '0 / 12' in frames.inner_text() and '12 Eigenfertigung' in frames.inner_text()
        assert 'done' not in (frames.get_attribute('class') or '').split()
        js("""state.partLoads=[];state.network.parts.stamp=0;state.network.parts.join=12;updateUI(true)""")
        assert '12 / 12' in frames.inner_text() and 'Eigenfertigung' not in frames.inner_text()
        assert 'done' in (frames.get_attribute('class') or '').split()
        js("""state.presses.forEach(p=>p.made=5);state.network.parts.join=7;
              state.partLoads=[{to:0,type:'join',qty:7}];updateUI(true)""")
        assert '7 / 7' in frames.inner_text()
        assert 'done' in (frames.get_attribute('class') or '').split()

        assert not errors, errors[:2]
        print(engine.name, 'decorated tin workflow OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
