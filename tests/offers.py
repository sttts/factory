"""Compare quotes and follow a production prerequisite without spending money."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, prepare_shared_lines, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check_deals(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("""panels.replaceChildren();setSpeed(0);state=startShift(state.identity);updateUI(true)""")
    assert not page.locator('footer #notice,footer #alarmBand').count()
    assert page.locator('#counter b').inner_text() == '9:00'
    assert js("Array.from(document.querySelectorAll('#business [data-deal]')).every(btn=>buttonHelp(btn))")
    assert js("[...$('#deals').children].map(b=>b.dataset.deal)") == [
        'order', 'purchase', 'production', 'holiday', 'offers', 'tender'
    ]
    lab = page.locator('[data-deal=lab]')
    assert not page.locator('header [data-panel=lab]').count()
    assert lab.count() == 1 and js("""()=>{
        const lab=$('[data-deal=lab]').getBoundingClientRect()
        return lab.left>=$('#deals').getBoundingClientRect().right && lab.right<=$('footer [data-panel=help]').getBoundingClientRect().left
    }""")

    # Speed affects the countdown, never the portion of the contract already used.
    assert js("""()=>{
        const order=$('#counter'),samples=[]
        state.time=15
        for(const rate of [1,4,0]) {
            setSpeed(rate);updateUI(true)
            samples.push([order.querySelector('b').textContent,order.style.getPropertyValue('--left'),
                order.querySelector('.lot-bar').style.getPropertyValue('--filled')])
        }
        return samples
    }""") == [['8:30', '94.5%', '0%'], ['2:08', '94.5%', '0%'], ['8:30', '94.5%', '0%']]
    page.locator('[data-deal="offers"]').click()
    assert page.locator('#win-product').is_visible()
    assert js('state.job.qty===120 && !state.orderQueue.length')
    assert 'Kundenanfragen' in page.locator('[data-deal="offers"]').inner_text()
    book = page.locator('#win-product')
    preview = book.locator('.sales-preview')
    assert 'Wähle den nächsten Auftrag selbst.' in preview.inner_text()
    book.locator('[data-action=autoOrder]').click()
    assert js('state.autoOrder && !state.autoBuy && !state.orderQueue.length')
    assert 'bevor das Material ausgeht' in preview.inner_text() and 'Automatik wartet' not in preview.inner_text()
    book.locator('[data-fold="offer-0"] > summary').click()
    book.locator('[data-fold="terms-0"] > summary').click()
    assert 'Gründerpreis' in book.inner_text()
    assert 'Als nächsten Auftrag annehmen' in book.inner_text()

    # A calculation must not sign anything. Only a deliberate acceptance overrides a warning.
    js("""state.job=state.purchase=null;state.deliveries=2;state.lastShipment=13;state.autoBuy=true
          Object.assign(state.contracts[0],{price:9,due:10,qty:36});updateUI(true)""")
    assert 'Automatisch vorgesehen' in preview.inner_text() and '36 × Blechdosen' in preview.inner_text()
    assert js('state.contracts[0].name') in preview.inner_text()
    assert js('flowAmount(automaticFollowUp(state).estimate.net,true)') in preview.inner_text()

    # The shortfall is net cash. A sale may also trigger a tax bill before collection.
    js("state.money=25;Object.assign(state.contracts[0],{price:8,qty:48});updateUI(true)")
    for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, lang)
        expected = js('[103.3,121.3].map(n=>tr(unitMark(n)))')
        assert preview.locator('.row b').all_text_contents()[:2] == expected, (lang, preview.inner_text(), expected)
        assert ('Nötiger Umsatz vor Abzügen' in preview.inner_text()) == (lang == 'de')
    js("state.money=foundingCash;Object.assign(state.contracts[0],{price:.1,qty:36});updateUI(true)")
    assert 'Voraussichtlich unrentabel' in preview.inner_text()
    assert 'Empfohlen' not in book.inner_text() and js('!state.job && !state.orderQueue.length')
    book.locator('[data-action="accept:0"]').click()
    assert js('state.job.price===.1 && state.autoOrder && !state.orderQueue.length')

    # On a phone a new auction comes into view. The bid button returns to the actual plot.
    page.set_viewport_size({'width': 320, 'height': 480})
    page.wait_for_function("$('#deals').lastElementChild.dataset.deal==='lab'")
    js("""panels.replaceChildren();state=startShift(state.identity);state.money=1000
          bidForLand(state,100);state.time=3;advanceAuction(state);state.time=19;updateUI(true)""")
    auction = page.locator('[data-deal="auction"]')
    in_view = """key=>{
        const box=$('#deals').getBoundingClientRect()
        const rect=document.querySelector('[data-deal="'+key+'"]').getBoundingClientRect()
        return rect.left>=box.left-1 && rect.right<=box.right+1
    }"""
    page.wait_for_function(in_view, arg='auction')
    assert auction.get_attribute('data-tone') == 'soon'
    assert 'Überboten' in auction.inner_text() and auction.locator('b').inner_text() == '0:08'
    auction.click()
    assert js("selectedLot===100 && $('#win-land').innerText.includes('Lindenau')")
    page.locator('#win-land [data-action="raiseLot:100"]').click()
    assert 'Führend' in auction.inner_text() and auction.locator('b').inner_text() == '0:40'
    assert js('state.money===1000 && state.network.auction.price===280')

    # The land tool owns the map until the player returns to the business strip.
    assert js("$('footer').inert")
    page.locator('#win-land [data-action=close]').click()
    assert not js("$('footer').inert")

    # On a phone the lab shares the row. A late delivery outside the viewport turns the back arrow red.
    previous = page.locator('#earlierDeals')
    following = page.locator('#laterDeals')
    assert js("$('#deals').lastElementChild.dataset.deal==='lab' && $('footer').offsetHeight<=48")
    assert js("""()=>[...$('#deals').children].every(b=>
        b.offsetWidth>=40&&b.offsetHeight>=44&&b.querySelector('b').offsetWidth<=1&&
        (b.dataset.lots ? b.querySelector('.lot-pin').getBoundingClientRect().width===1.5 :
          getComputedStyle(b.querySelector('i svg')).display==='none'&&
          (!b.hasAttribute('data-point')||getComputedStyle(b.querySelector('i'),'::after').width===
            (b.hasAttribute('data-material-rail')?'8px':'3px'))))""")
    if not js(in_view, 'order'):
        previous.click()
        page.wait_for_function(in_view, arg='order')

    # The first icon can be visible just before Firefox finishes snapping the strip back to the start.
    page.wait_for_function("$('#deals').scrollLeft===0 && $('#earlierDeals').disabled")
    for key in ['order', 'purchase', 'production', 'auction']:
        assert js(in_view, key), (key, js("[$('#deals').scrollLeft,$('#deals').clientWidth]"))
    assert not js(in_view, 'lab')
    following.click()
    page.wait_for_function(in_view, arg='lab')
    page.wait_for_function("$('#earlierDeals').hasAttribute('data-alert')")
    assert previous.evaluate("b=>b.alertCard.dataset.deal==='purchase' && b.getAttribute('aria-description').includes('⚠')")
    assert lab.bounding_box()['width'] >= 40
    previous.click()
    page.wait_for_function(in_view, arg='purchase')
    page.wait_for_function("!$('#earlierDeals').hasAttribute('data-alert') && $('#deals').scrollLeft===0")
    following.click()
    page.wait_for_function(in_view, arg='lab')
    lab.click()
    assert page.locator('#win-lab').is_visible()
    page.keyboard.press('Escape')
    previous.click()
    page.wait_for_function(in_view, arg='auction')
    page.wait_for_function("$('#deals').scrollLeft===0")
    js("state.time=39;advanceAuction(state);updateUI(true)")
    assert not auction.count() and js('state.money===720')

    # An expired quote on the far side lights the other arrow without opening the sales desk.
    page.wait_for_function("$('#laterDeals').hasAttribute('data-alert')")
    following.click()
    page.wait_for_function(in_view, arg='offers')
    page.wait_for_function("!$('#laterDeals').hasAttribute('data-alert')")
    assert not page.locator('#win-product').is_visible()

    # A wider window restores the original labelled cards and paging in both directions.
    page.set_viewport_size({'width': 600, 'height': 655})
    page.wait_for_function("$('#laterDeals').offsetWidth && $('#counter').offsetWidth===$('#deals').clientWidth")
    assert js("$('[data-deal=lab]').parentElement.id==='business'")
    page.locator('#counter').scroll_into_view_if_needed()
    page.wait_for_function(in_view, arg='order')
    assert page.locator('#counter strong').bounding_box()['width'] > 40
    pinned = lab.bounding_box()
    for key in ['purchase', 'production']:
        page.locator('#laterDeals').click()
        page.wait_for_function(in_view, arg=key)
        assert lab.bounding_box() == pinned
    for key in ['purchase', 'order']:
        page.locator('#earlierDeals').click()
        page.wait_for_function(in_view, arg=key)
        assert lab.bounding_box() == pinned


def check_order_menu(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("""panels.replaceChildren();setSpeed(0);state=startShift(state.identity)
        state.autoBuy=true;state.skills.push(1);showOffer(1);updateUI(true)""")
    book = page.locator('#win-product')
    assert not page.locator('header [data-panel=order],#orderMenu').count()
    menu = page.locator('#win-order')
    counter = page.locator('#counter')
    queued = menu.locator('[data-stage=queued]')
    book.locator('[data-action="accept:1"]').click()
    book.locator('[data-fold="offer-0"] > summary').click()
    book.locator('[data-fold="terms-0"] > summary').click()
    book.locator('[data-action="spot:0"]').click()
    book.locator('[data-action="spot:0"]').click()
    js('submitTender(state,10);updateUI(true)')
    assert js('state.job.product===0 && state.orderQueue.length===4')
    assert '1 aktiv · 4 vorgemerkt' in counter.get_attribute('aria-description')
    assert counter.locator('[data-track="0"] sub').all_inner_texts() == ['+4']
    assert counter.locator('[data-track]').count() == 1
    assert not page.locator('#deals [data-deal="next"],#deals [data-deal^="line:"]').count()

    # Keep the active marker on the tile, even when the most urgent deadline is queued.
    counter.click()
    assert counter.get_attribute('aria-expanded') == 'true' and queued.count() == 4
    assert js("dealClock($('#counter').deal.left)") == queued.first.locator('.order-money b').inner_text()
    assert counter.evaluate("""b=>{const current=b.deal.lots[0]
        const bar=b.querySelector('.lot-bar'),{load,due}=current.race
        return current.entry.order===state.job && b.deal.entry.stage==='queued' &&
          Math.abs(parseFloat(bar.style.getPropertyValue('--target'))-100*load/Math.max(load,due))<.01&&
          Math.abs(parseFloat(b.style.getPropertyValue('--point'))-100*current.work/current.duration)<.01
    }""")
    assert 'Vorgemerkt' in queued.first.inner_text() and 'Verbindlich' in queued.last.inner_text()
    assert not queued.last.locator('[data-queue=remove]').count()
    assert menu.evaluate('m=>[...m.querySelectorAll("button")].every(b=>buttonHelp(b))')
    assert menu.locator('.order-detail:visible').count() == 0
    assert 'Marge' in queued.first.locator('.order-slip').inner_text()
    assert not queued.first.locator('[data-queue=remove]').is_visible()
    search = menu.locator('input')
    search.fill('Werkzeug')
    assert queued.count() == 1 and 'Werkzeugkästen' in queued.first.inner_text()
    search.fill(js('state.job.name'))
    assert menu.locator('[data-stage=active]').count() == 1
    search.fill('')
    menu.locator('[data-queue=active]').click()
    assert not queued.count() and menu.locator('[data-stage=active]').count() == 1
    menu.locator('[data-queue=queued]').click()
    assert not menu.locator('[data-stage=active]').count()
    queued.first.locator('.order-slip').click()
    detail = queued.first.locator('.order-detail')
    assert 'Lieferfrist' in queued.first.locator('.queue-warning').inner_text()
    assert 'Zahlungseingang' in detail.inner_text()
    detail.locator('[data-action="catalog:1"]').click()
    page.locator('#win-catalog [data-action=returnProduct]').click()
    assert detail.is_visible() and not menu.locator('[data-stage=active]').count()
    queued.first.locator('[data-queue=down]').click()
    assert js('state.orderQueue[0].spot && state.orderQueue[1].product===1')
    assert queued.nth(1).locator('.order-detail').is_visible()
    queued.nth(1).locator('.order-slip').click()
    # Bring adjacent grips into the scrollable area above the sticky footer before pressing.
    queued.nth(2).evaluate("row=>row.scrollIntoView({block:'start'})")
    queued.last.locator('[data-queue=move]').drag_to(queued.nth(2).locator('[data-queue=move]'))
    assert js('state.orderQueue[2].tender')
    assert not menu.locator('.order-detail:visible').count()
    queued.first.locator('.order-slip').click()
    queued.first.locator('[data-queue=remove]').click()
    assert js('state.orderQueue[0].product===1 && state.orderQueue[1].tender && state.orderQueue[2].spot')
    assert '1 aktiv · 3 vorgemerkt' in counter.get_attribute('aria-description')
    assert counter.locator('[data-track="0"] sub').all_inner_texts() == ['+3']
    assert counter.locator('[data-track]').count() == 1
    assert menu.locator('.order-tools').is_hidden() and menu.locator('[data-stage=active]').is_visible()
    page.keyboard.press('Escape')
    assert menu.is_hidden() and book.is_visible() and counter.evaluate('b=>document.activeElement===b')
    book.locator('[data-action=orderList]').click()
    assert menu.is_visible() and queued.count() == 3

    # Finishing a shipment cannot lose a contract, change the next price or close the list.
    counter.click()
    js('state.delivered=state.job.qty;dispatch(state);updateUI(true)')
    assert '0 aktiv · 3 vorgemerkt' in counter.inner_text()
    js('state.time+=6;handleMarket(state);updateUI(true)')
    assert queued.count() == 2 and 'Werkzeugkästen' in menu.locator('[data-stage=active]').inner_text()
    assert js("state.job.product===1 && state.orderQueue[0].tender")
    slip = menu.locator('[data-stage=active] .order-slip')
    assert slip.get_attribute('aria-expanded') == 'false'
    slip.click()
    assert menu.locator('.order-steps').is_visible() and 'Werkzeugkästen' in menu.inner_text()
    slip.click()
    assert menu.is_visible() and menu.locator('.order-steps').is_hidden()

    # Everything remains reachable on a small phone, including two identical lots in a long list.
    js("""panels.replaceChildren();for(let i=0;i<9;i++)selectOrder(state,marketLot(state,0));updateUI(true)""")
    page.set_viewport_size({'width': 320, 'height': 480})
    page.wait_for_function("$('#counter').offsetWidth===80 && $('#counter b').offsetWidth<=1")
    counter.click()
    assert counter.locator('[data-track] sub').all_inner_texts() == ['+11']
    assert counter.locator('[data-track]').evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert queued.count() == 11
    spot = queued.last.locator('.order-slip')
    assert 'Marktpreis' in spot.inner_text() and 'Zahlung bei Abholung.' in spot.inner_text()
    assert not spot.locator('.order-money b').inner_text()
    assert menu.evaluate("""m=>{
        const r=m.getBoundingClientRect(),list=m.querySelector('.content')
        return r.top>=0 && r.bottom<=$('#business').getBoundingClientRect().top &&
               r.left>=0 && r.right<=innerWidth && list.clientWidth>=list.scrollWidth && list.scrollHeight>list.clientHeight
    }""")
    queued.last.locator('.order-slip').click()
    queued.last.locator('[data-queue=remove]').click()
    assert queued.count() == 10
    queued.last.locator('.order-slip').click()
    assert js("$('#win-order').expandedOrder===state.orderQueue.at(-1)")
    queued.last.locator('[data-queue=move]').press('ArrowUp')
    assert js("$('#win-order').expandedOrder===state.orderQueue.at(-2)")
    menu.locator('[data-action="panel:product"]').click()
    assert book.is_visible()
    book.locator('[data-action=returnProduct]').click()
    assert menu.is_visible() and queued.nth(8).locator('.order-detail').is_visible()


def check_suppliers(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("""panels.replaceChildren();setSpeed(0);state=startShift(state.identity)
          state.time=1;state.autoBuy=false;state.embargo=1;updateUI(true)""")
    supply = page.locator('[data-deal=purchase]')
    menu = page.locator('#supplierMenu')
    vendors = menu.locator('[data-supply=vendor]')
    assert supply.locator('b').inner_text() == '0:02'
    assert supply.evaluate("b=>b.style.getPropertyValue('--left')") == '50%'

    # A machine with extra controls and both business menus share the compact title bar.
    def title_size(host):
        return page.locator(host + ' .title').evaluate("""bar=>{
            const size=b=>[b.offsetWidth,b.offsetHeight]
            return [bar.offsetHeight,getComputedStyle(bar).fontSize,size(bar.querySelector('[data-hint=recall]')),
                    size(bar.querySelector('[data-action=close],[data-queue=close]'))]
        }""")

    js("openPanel('press1')")
    compact = title_size('#win-press1')
    assert compact == [36, '17px', [26, 26], [26, 26]]
    js("openPanel('career')")
    assert title_size('#win-career') == compact
    page.locator('#win-career [data-action=close]').click()
    page.locator('#counter').click()
    assert title_size('#win-order') == compact
    supply.click()
    assert page.locator('#win-order').is_visible() and menu.is_visible()
    assert title_size('#supplierMenu') == compact
    assert 'Lieferant für alle Produkte' in menu.locator('#supplyScope').inner_text()
    assert vendors.count() == 3 and vendors.nth(1).is_disabled()
    assert vendors.locator('b').all_inner_texts() == ['0:18', '—', '0:06']
    vendors.last.click()
    assert js("state.vendor===2 && state.purchase.vendor===0 && state.money===foundingCash")
    assert 'Meyer & Söhne' in menu.locator('#inbound').inner_text()
    assert js("Array.from($('#supplierMenu').querySelectorAll('button')).every(b=>buttonHelp(b))")
    page.keyboard.press('Escape')
    assert menu.is_hidden() and supply.evaluate('b=>document.activeElement===b')
    page.locator('#win-order [data-action=close]').click()
    page.locator('#win-press1 [data-action=close]').click()

    # Receive the first lorry and book another material in the narrow layout.
    page.set_viewport_size({'width': 320, 'height': 480})
    js("""state.skills.push(1)
          for(let i=0;i<1500&&state.purchase;i++) tick(state,step/secondsPerDay)
          updateUI(true)""")
    assert supply.get_attribute('data-tone') == 'ready'
    supply.click()
    assert title_size('#supplierMenu') == [44, '17px', [38, 38], [38, 38]]
    assert menu.evaluate("""m=>{
        const r=m.getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<$('#business').getBoundingClientRect().top
    }""")
    assert js('state.reorderProduct==null')
    menu.locator('#supplyProduct').click()
    menu.locator('#supplyChoices [value="1"]').click()
    cost = js('blankCost(state,1,12)')
    menu.locator('[data-supply=buy]').first.click()
    assert js('(()=>{const p=nextSupplierTruck(state);return [p.product,p.vendor,p.qty,state.money]})()') == [1, 2, 12, js('foundingCash') - cost]
    assert supply.locator('b').inner_text() == '0:06'
    assert menu.locator('#purchaseLots').is_visible()
    menu.locator('[data-supply=market]').click()
    assert menu.is_hidden() and js("marketIndex===1 && !!$('#win-market')")


def check_supply_clocks(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("""panels.replaceChildren();setSpeed(0);state=startShift(state.identity);updateUI(true)""")
    supply = page.locator('[data-deal=purchase]')
    assert supply.get_attribute('data-supply-tone') == 'transit'
    assert '0 auf Lager' in supply.inner_text() and supply.locator('b').inner_text() == '0:04'

    # Stock excludes the lorry. The gap and marker use machine readiness at every speed.
    js("""state.lastReceipt=0;state.purchase={qty:24,product:0,vendor:0,arrives:9}
          state.stock[0]=6;updateUI(true)""")
    assert supply.get_attribute('data-supply-tone') == 'late'
    assert 'Lieferlücke 0:17' in supply.get_attribute('aria-description')
    assert supply.evaluate("b=>buttonHelp(b).includes('Lieferlücke')")
    assert supply.evaluate("""b=>{
        const late=b.querySelector('.supply-band.late'),gap=b.querySelector('.supply-band.gap')
        return late?.querySelector('.supply-travel')&&gap&&
          parseFloat(b.style.getPropertyValue('--stock'))<parseFloat(late.style.left)
    }""")
    assert js("""()=>{
        const samples=[],b=document.querySelector('[data-deal=purchase]')
        for(const rate of [1,4,0]) {
            setSpeed(rate);updateUI(true)
            const description=b.getAttribute('aria-description')
            samples.push([b.querySelector('b').textContent,b.querySelector('em').textContent,
                ...description.match(/[0-9]+:[0-9]+/g)])
        }
        return samples
    }""") == [['−0:17', '6 auf Lager', '0:10', '0:18', '0:27', '0:17'],
              ['−0:04', '6 auf Lager', '0:03', '0:05', '0:07', '0:04'],
              ['−0:17', '6 auf Lager', '0:10', '0:18', '0:27', '0:17']]
    js("state.stock[0]=11;updateUI(true)")
    assert supply.get_attribute('data-supply-tone') == 'late'
    assert 'Lieferlücke 0:08' in supply.get_attribute('aria-description')
    js("state.stock[0]=17;updateUI(true)")
    assert supply.get_attribute('data-supply-tone') == 'soon'
    js("state.stock[0]=18;updateUI(true)")
    assert supply.get_attribute('data-supply-tone') == 'safe'
    assert 'Zeitpuffer 0:03' in supply.get_attribute('aria-description')
    js("state.time=9;updateUI(true)")
    assert supply.get_attribute('data-supply-tone') == 'blocked'
    assert 'Anlieferung prüfen' in supply.inner_text() and supply.locator('b').inner_text() == '!'

    # After receipt the stock level continues to fall even with the supplier menu closed.
    js("""state=startShift(state.identity)
        state.job.qty=120
        state.purchase.qty=24
        for(let i=0;i<1200&&(state.purchase||state.receipt);i++) tick(state,step/secondsPerDay)
        updateUI(true)""")
    before = js('state.stock[0]')
    fill = supply.evaluate("b=>parseFloat(b.style.getPropertyValue('--stock'))")
    js("for(let i=0;i<600;i++) tick(state,step/secondsPerDay);updateUI(true)")
    assert 0 < js('state.stock[0]') < before
    assert supply.locator('em').inner_text() == str(js('state.stock[0]'))+' Weißblech'
    assert 0 < supply.evaluate("b=>parseFloat(b.style.getPropertyValue('--stock'))") < fill < 100


def check_delivery_alarms(page):
    js = page.evaluate
    page.emulate_media(reduced_motion='no-preference')
    page.set_viewport_size({'width': 1366, 'height': 768})

    # Missing a deadline is less urgent than running out of work. Only the latter should ring.
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(undefined,0,112350)
        s.autoOrder=false
        s.job.due=0
        s.time=MONTH-.01
        s.purchase=null
        s.lastReceipt=1
        s.stock[0]=s.job.qty
        updateUI(true)
    }""")
    order = page.locator('#counter')
    before = order.bounding_box()
    assert order.get_attribute('data-sign') == 'alert' and 'Überfällig' not in order.inner_text()
    assert js("""()=>{
        const b=$('#counter')
        window.stamps=0
        window.originalStamp=stampSound
        stampSound=()=>{stamps++;originalStamp()}
        state.time=MONTH
        state.month=1
        updateUI(true)
        return !b.hop&&!stamps&&b.dataset.sign==='watch'&&b.hasAttribute('data-overdue')
    }""")
    assert 'Auftrag überfällig' in order.inner_text() and order.bounding_box() == before
    assert js("""()=>{
        const btn=$('#counter')
        for(const p of state.presses) p.made=state.job.qty-6
        updateUI(true)
        const light=btn.getAnimations()[0],hop=btn.hop
        for(let i=0;i<5;i++) updateUI(true)
        return stamps===1 && light.animationName==='tile-light' && light.effect.getTiming().iterations===3 &&
            light===btn.getAnimations()[0] && hop===btn.hop && hop.querySelector('img').src===btn.querySelector('img').src &&
            getComputedStyle(hop.firstChild,'::after').content==='none' &&
            getComputedStyle(hop).pointerEvents==='none' && hop.getAttribute('aria-hidden')==='true'
    }""")
    assert 'Folgeauftrag fehlt' in order.inner_text() and order.bounding_box() == before
    page.wait_for_function("!$('.deal-hop')&&!$('#counter').hasAttribute('data-pulse')")
    assert order.get_attribute('data-alarm') == ''
    js('state=deserialize(serialize(state));updateUI(true)')
    assert order.get_attribute('data-alarm') == '' and not page.locator('.deal-hop').count()

    # While the original alarm remains red, a different line deserves its own product image.
    prepare_shared_lines(page)
    assert js("""()=>{
        const s=state,btn=$('#counter'),side=s.lines[0]
        s.autoOrder=false
        s.orderQueue=[]
        updateUI(true)
        for(const p of s.presses) p.made=s.job.qty-5
        updateUI(true)
        const first=btn.hop
        Object.assign(side,{remaining:5,done:side.qty-5})
        updateUI(true)
        return !!first && first!==btn.hop && !first.isConnected &&
            btn.hop.querySelector('img').src===btn.querySelector('[data-track="1"] img').src
    }""")

    # Leaving a works cancels a jump. A remote follow-up appears on Home but never plays twice.
    assert js("""()=>{
        const s=state
        s.money=100000
        s.purchase=null
        s.stock[0]=200
        s.lastReceipt=1
        for(const p of s.presses) p.made=0
        tradeShares(s,plantAt(s,4),51)
        updateUI(true)
        chooseWorks(4)
        updateUI(true)
        if($('#counter')||$('.deal-hop')) return false
        for(const p of s.presses) p.made=s.job.qty-5
        updateUI(true)
        const hop=$('.works-hop')
        if(!hop||hop.dataset.remote!=='0'||hop.querySelector('img')?.outerHTML!==sampleImage(0,false)||
           !hop.innerText.includes('Folgeauftrag fehlt')) return false
        const before=stamps
        chooseWorks(0)
        updateUI(true)
        return $('#counter[data-alarm]')&&!$('.deal-hop,.works-hop')&&!$('#counter').hasAttribute('data-pulse')&&stamps===before
    }""")

    # Ordinary receipt is silent. Real shortages show the material even on a narrow phone.
    page.set_viewport_size({'width': 320, 'height': 740})
    js("""()=>{
        const s=state=startShift(undefined,0,112350)
        updateUI(true)
        s.time=s.purchase.arrives
        updateUI(true)
    }""")
    supply = page.locator('[data-deal=purchase]')
    assert supply.get_attribute('data-pulse') is None and not page.locator('.deal-hop').count()
    assert js("""()=>{
        const s=state,b=$('[data-deal=purchase]')
        s.lastReceipt=0
        s.stock[0]=6
        s.purchase.arrives=s.time+9
        updateUI(true)
        return b.dataset.pulse==='delivery' && b.hop.querySelector('img').outerHTML===sampleImage(0,true)
    }""")
    js("state.stock[0]=40;updateUI(true)")
    assert supply.get_attribute('data-alarm') is None and not page.locator('.deal-hop').count()
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("reducedDeals.matches")
    js("disaster(state,'Lieferantenpleite');updateUI(true)")
    assert supply.get_attribute('data-alarm') == '' and supply.get_attribute('data-sign') == 'alert'
    assert not page.locator('.deal-hop,[data-pulse=delivery]').count()
    page.emulate_media(reduced_motion='no-preference')
    page.wait_for_function("!reducedDeals.matches")

    # Two lines need new work. Simultaneous raw-material interruptions get their own group.
    prepare_shared_lines(page)
    js("""()=>{
        const s=state
        s.lastReceipt=1
        s.autoOrder=false
        s.purchase=null
        s.orderQueue=[]
        s.stock[0]=200
        for(const lot of [s.job,s.lines[0],...s.orderQueue]) Object.assign(lot,{spot:false,due:0})
        updateUI(true)
    }""")
    page.wait_for_function("$('#counter[data-parallel]')&&$('#deals').icons")
    assert js("""()=>{
        const s=state,b=$('#counter'),p=$('[data-deal=purchase]'),strip=$('#deals')

        // A resize can leave the strip snapped to another tile. Start with both alerts in view.
        strip.scrollLeft=0
        const pictures=(btn,ids,stock=false)=>{
            const images=[...btn.hop.querySelectorAll('img')].map(img=>img.outerHTML)
            return images.length===ids.length&&ids.every(id=>images.includes(sampleImage(id,stock)))
        }
        for(const q of s.presses) q.made=s.job.qty-5
        Object.assign(s.lines[0],{remaining:5,done:s.lines[0].qty-5})
        s.stock[0]=s.stock[1]=s.feeder.qty=0
        updateUI(true)
        const duplicate=deliveryAlarmImages([...b.alarms.values(),...b.alarms.values()])
        if(b.alarms.size!==2||!pictures(b,[0,1])||!pictures(p,[0,1],true)||duplicate!==b.hop.firstChild.innerHTML) return false
        const jumps=[b.hop,p.hop]
        for(const hop of jumps) {
            const a=hop.firstChild.getAnimations()[0]
            a.pause()
            a.currentTime=370
        }
        const [left,right]=jumps.map(h=>h.firstChild.getBoundingClientRect())
        if(left.left<0||left.right>=right.left||right.right>innerWidth) return false

        // When the tiles scroll off the left edge, the same alerts must stack without touching.
        strip.scrollLeft=strip.scrollWidth
        dealArrows()
        const [lower,upper]=jumps.map(h=>h.firstChild.getBoundingClientRect())
        if(!strip.scrollLeft||lower.left<0||upper.left<0||upper.bottom>=lower.top) return false
        strip.scrollLeft=0
        dealArrows()
        s.stock[1]=100
        updateUI(true)
        s.stock[1]=0
        updateUI(true)
        return b.hop===jumps[0]&&p.hop!==jumps[1]&&pictures(p,[1],true)
    }""")

    # A failed vendor needs a replacement even if all orders are already covered.
    assert js("""()=>{
        const s=state,b=$('[data-deal=purchase]')
        s.stock[0]=200
        s.stock[1]=100
        updateUI(true)
        disaster(s,'Lieferantenpleite')
        updateUI(true)
        if(!b.hop.querySelector('svg')||b.hop.querySelector('img')) return false
        s.stock[1]=0
        updateUI(true)
        return b.hop.firstChild.childElementCount===1&&b.hop.querySelector('img').outerHTML===sampleImage(1,true)
    }""")
    js("stampSound=window.originalStamp;delete window.originalStamp;delete window.stamps")


def check_deal_diagrams(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("panels.replaceChildren();setSpeed(0);state=startShift(state.identity);updateUI(true)")
    bubble = page.locator('#buttonHelp')
    page.locator('#counter').hover()
    bubble.locator('.load-race.early').wait_for()
    assert bubble.locator('.task-mode').inner_text() == 'Folgeaufträge · Automatik aus'
    js("state.autoOrder=true;updateUI(true)")
    bubble.get_by_text('Folgeaufträge · Automatik an').wait_for()
    assert bubble.locator('.task-mode').inner_text() == 'Folgeaufträge · Automatik an'
    assert js("raceOutcome($('#counter').deal.lots[0].race.gap)") in bubble.inner_text() and '9:00' not in bubble.inner_text()

    # A single active lot uses the same quantity scale as the multi-line strip.
    bar = page.locator('#counter .lot-bar')
    for done in (0, 24, 72, 120):
        js("done=>{state.delivered=done;updateUI(true)}", done)
        assert bar.evaluate("""(el,done)=>{
            const at=name=>parseFloat(el.style.getPropertyValue('--'+name))
            return at('target')>0&&Math.abs(at('filled')/at('target')-done/120)<.001
        }""", done), done
    js("state.delivered=0;updateUI(true)")

    # Changing the live forecast while the pointer stays put must move the shipment past the flag.
    js("state.job.due=0;updateUI(true)")
    bubble.locator('.load-race.late').wait_for()
    assert js("parseFloat($('.race-load').style.left)>parseFloat($('.race-flag').style.left)")
    js("state.strike=1;updateUI(true)")
    bubble.get_by_text('Streik').wait_for()
    # A stoppage keeps the real progress and deadline, with no projected loading or made-up future work.
    stopped = bubble.locator('.race-track')
    percent = "e=>parseFloat(e.style.getPropertyValue('--done'))"
    assert stopped.locator('.race-flag').is_visible() and stopped.evaluate(percent) == 0
    assert not stopped.locator('.race-work,.race-load').count()
    assert not bar.locator('.lot-pin').count() and bar.get_attribute('data-deadline') is not None
    assert 'rgb(178, 220, 239)' not in bar.evaluate("el=>getComputedStyle(el).backgroundImage")

    # A plant-wide stoppage is not a slow station. The live bars explain potential monthly capacity.
    page.locator('[data-deal=production]').hover()
    bubble.get_by_text('Möglicher Durchsatz pro Monat').wait_for()
    assert 'Flaschenhals' not in bubble.inner_text()
    assert bubble.locator('.task-flow i i').evaluate_all("bars=>bars.length===4&&bars.every(b=>b.style.width==='0%')")
    js("state.strike=0;updateUI(true)")
    bubble.get_by_text('Flaschenhals Teilewagen', exact=False).wait_for()

    # The second machine, not its healthy twin, is responsible for a service warning.
    js("state.presses[1].health=6;updateUI(true)")
    bubble.locator('.task-flow .soon [data-stop="press:1"]').wait_for()
    assert 'Wartung nötig' not in bubble.inner_text()
    assert bubble.locator('.task-flow canvas').evaluate_all("""nodes=>nodes.length===4&&nodes.every(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(Boolean))""")

    # A running machine can show wear before the next automatic service, without calling for action.
    tile = page.locator('[data-deal=production]')
    assert 'Wartung nötig' in tile.inner_text()
    js("Object.assign(state.presses[1],{health:22,auto:true});updateUI(true)")
    assert 'Wartung < 20 %' in tile.inner_text() and tile.get_attribute('data-sign') == 'gear'
    assert tile.locator('small').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    bubble.get_by_text('Wartung · Automatik an').wait_for()
    assert bubble.locator('.task-mode').inner_text() == 'Wartung · Automatik an'
    js("state.money=11;updateUI(true)")
    assert 'Wartung nötig' in tile.inner_text()
    page.mouse.move(5, 5)

    # The same twelve shipped cans count towards two different targets and deadlines.
    js("state=startShift(state.identity);state.delivered=12;updateUI(true)")
    holiday = page.locator('[data-deal="holiday"]')
    holiday.hover()
    bubble.locator('.race-count').wait_for()
    assert bubble.locator('.race-track').evaluate(percent) == 50
    assert bubble.locator('.task-mode').inner_text() == 'Läuft automatisch'
    holiday.click()
    page.mouse.move(5, 5)
    forecast = page.locator('#win-order .order-forecast')
    assert forecast.locator('.race-track').evaluate(percent) == 50
    assert 'Weihnachts-Eilauftrag' in forecast.inner_text()
    assert '12 / 24 verladen' in forecast.inner_text() and '30. Dez 1950' in forecast.inner_text()
    assert page.locator('#win-order .order-money b').inner_text() == holiday.locator('b').inner_text()
    before = js('serialize(state)')
    forecast.locator('[data-queue=contract]').click()
    assert forecast.locator('.race-track').evaluate(percent) == 10
    assert '12 / 120 verladen' in forecast.inner_text() and '30. Jul 1951' in forecast.inner_text()
    assert js('serialize(state)') == before
    forecast.locator('[data-queue=holiday]').click()
    js("state.time=2*MONTH;state.month=2;holidayDelivery(state);updateUI(true)")
    assert forecast.locator('.lot-choice').is_hidden()
    assert forecast.locator('.race-track').evaluate(percent) == 10
    assert js("state.job.qty===120 && state.network.holiday==='verpasst'")


def check_order_stock(page):
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state=startShift(state.identity)
        s.purchase=null
        s.stock[0]=114
        s.feeder.qty=15
        s.delivered=72
        s.presses[0].made=75
        s.presses[1].made=78
        selectOrder(s,{name:'Erika',product:0,qty:84,price:3,due:5})
        updateUI(true)
    }""")
    counter = page.locator('#counter')
    counter.hover()
    bubble = page.locator('#buttonHelp')
    rows = bubble.locator('.lot-outlook .load-race')
    rows.last.wait_for()
    assert rows.count() == 2 and 'Material fehlt' not in bubble.inner_text()
    assert '72 / 120 verladen' in rows.first.inner_text() and '84 × Blechdosen' in rows.last.inner_text()
    assert 'Vorgemerkt · ab ' + js("lotDate($('#counter').deal.lots[1].race.start)") in rows.last.inner_text()
    assert counter.locator('small time:visible').count() == 1
    assert counter.locator('small sub').all_inner_texts() == ['+1']
    assert '12 × Weißblech' in bubble.locator('.lot-stock.short').inner_text()
    assert 'Aktiver Auftrag' in counter.get_attribute('aria-description') and 'Folgeauftrag' in counter.get_attribute('aria-description')
    assert 'Nachbestellen · 12 × Weißblech' in counter.get_attribute('aria-description')
    assert rows.locator('.race-track').count() == 2 and rows.last.locator('.race-wait').is_visible()
    assert js("""()=>{
        const [a,b]=$('#counter').deal.lots
        const marks=[...document.querySelectorAll('#buttonHelp .race-load')].map(e=>parseFloat(e.style.left))
        return a.buy===0&&b.buy===12&&b.plan.start===a.plan.finish&&b.race.start<a.race.load&&a.race.load<b.race.load&&
          [...document.querySelectorAll('#buttonHelp .race-track')].every(e=>e.style.getPropertyValue('--today')==='30%')&&
          Math.abs((marks[0]-30)/(marks[1]-30)-a.race.load/b.race.load)<.001
    }""")

    # Changing a deadline rescales both tracks without moving the active bar. A paid lorry clears the shortage.
    marker = counter.locator(".lot-bar").evaluate("b=>b.style.getPropertyValue('--target')")
    js('state.orderQueue[0].due=14;updateUI(true)')
    rows.last.get_by_text('Frist 30. Jan.', exact=False).wait_for()
    assert counter.locator(".lot-bar").evaluate("b=>b.style.getPropertyValue('--target')") == marker
    assert bubble.locator('.lot-stock.short').is_visible()
    js('orderMaterials(state,12);updateUI(true)')
    bubble.locator('.lot-stock.inbound').wait_for()
    assert 'Unterwegs · 12 × Weißblech' in counter.get_attribute('aria-description')
    assert '12 × Weißblech' in bubble.locator('.lot-stock.inbound').inner_text()
    assert 'Nachbestellen' not in counter.get_attribute('aria-description')
    page.mouse.move(5, 5)


def check_parallel_strip(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 850})
    prepare_shared_lines(page, side=2)
    js("""() => {
        panels.replaceChildren()
        state.delivered=12
        const l=state.lines[0]
        Object.assign(l,{spot:false,due:3,remaining:12})
        logFloorWork(state,0)
        state.floorLog.rates[l.id].points=Array.from({length:12},(_,i)=>i%2)
        const q=state.orderQueue[0]
        Object.assign(q,{spot:false,due:state.job.due,routeLine:0})
        updateUI(true)
    }""")
    before = js('serialize(state)')
    tile = page.locator('#counter')
    assert '2 aktiv · 1 vorgemerkt' in tile.get_attribute('aria-description')
    assert tile.locator('[data-track="0"] sub').all_inner_texts() == ['+1']
    assert tile.locator('[data-track]').count() == 2
    assert tile.locator('[data-track] u:visible').count() == 2 and tile.locator(':scope > i').is_hidden()
    assert tile.evaluate("""b=>{
        const cells=[...b.querySelectorAll('[data-track]')]
        const [main,side]=b.deal.running
        return main.race.load!=null&&side.race.load!=null&&main.race.load!==side.race.load&&
            [main,side].every((lot,i)=>{
                const cell=cells[i]
                const {due,load}=lot.race
                const first=Math.floor(lot.entry.order.started??orderSince(lot.entry.order))
                const at=day=>100*(day-first)/(Math.max(due,load)-first)
                const bar=cell.querySelector('.lot-bar')
                const position=key=>parseFloat(bar.style.getPropertyValue('--'+key))
                return +cell.dataset.track===lot.track&&+cell.dataset.lot===lot.entry.order.lotId&&
                    cell.querySelector('time').innerText===lotDate(due,true)&&bar.hasAttribute('data-deadline')&&
                    Math.abs(position('deadline')-at(due))<.01&&Math.abs(position('target')-at(load))<.01&&
                    Math.abs(position('filled')-at(load)*lot.entry.done/lot.entry.order.qty)<.01
            })
    }""")
    tile.hover()
    groups = page.locator('#buttonHelp .lot-group')
    groups.last.wait_for()
    assert groups.count() == 2
    assert groups.locator('.lane-tag').all_inner_texts() == ['H', '1']
    assert groups.first.locator('.lot-lane .lot-due').count() == 1
    assert groups.first.locator('.load-race .lot-due').count() == 0
    assert '12 / 120 verladen' in groups.first.inner_text() and '6 / 18 verpackt' in groups.last.inner_text()
    assert '2 / 20 Ladungen' in groups.first.inner_text() and '1 / 3 Ladungen' in groups.last.inner_text()
    assert groups.first.locator('.race-complete > i').count() == 2
    assert groups.last.locator('.race-complete > i').count() == 1
    assert groups.first.locator('[data-stage=queued] .race-work > i:not(.race-late-work)').count() == 6
    assert js('serialize(state)') == before

    # Changing the fixed line while the pointer stays put preserves both active estimates.
    dates = tile.locator('time:visible').all_inner_texts()
    assert js("() => {const ok=assignOrderLine(state,state.orderQueue[0],1);updateUI(true);return ok}")
    groups.last.locator('[data-stage=queued]').wait_for()
    assert not groups.first.locator('[data-stage=queued]').count()
    assert groups.last.locator('.lot-lane .lot-due').count() == 0
    assert groups.last.locator('.load-race .lot-due').count() == 2
    assert tile.locator('time:visible').all_inner_texts() == dates
    assert tile.locator('[data-track="1"] sub').all_inner_texts() == ['+1']
    assert not tile.locator('[data-track="0"] sub').count()

    # Keyboard focus opens the same forecast. The entire tile routes to the ordinary book.
    page.mouse.move(4, 5)
    page.locator('[data-deal=purchase]').focus()
    page.keyboard.press('Shift+Tab')
    groups.last.locator('[data-stage=queued]').wait_for()
    assert js("document.activeElement===$('#counter')&&hint.mode==='focus'")
    page.keyboard.press('Enter')
    assert page.locator('#win-order').is_visible()
    assert js("""()=>{
        const el=document.activeElement,ring=getComputedStyle(el)
        return el.matches('#orderRows .order-slip:focus-visible')&&parseFloat(ring.outlineWidth)>0&&
            parseFloat(ring.outlineOffset)+parseFloat(ring.outlineWidth)<=0
    }""")
    page.keyboard.press('Escape')

    # A distant overflow lot cannot shrink the visible time scale or push a delayed reservation off the phone.
    page.set_viewport_size({'width': 320, 'height': 480})
    js("""state.orderQueue[0].due=0
        for(let i=0;i<17;i++) selectOrder(state,marketLot(state,0))
        updateUI(true)""")

    # A wider system font may wrap a delivery date onto a second line.
    for spacing in (0, 1):
        style = page.add_style_tag(content=f'.lot-header {{ letter-spacing:{spacing}px }}')
        tile.hover()
        page.locator('#buttonHelp .lot-more:not(:empty)').wait_for()
        assert js("""()=>{
            const late=helpBubble.querySelector('[data-stage=queued].late')
            const shown=helpBubble.querySelectorAll('.load-race').length
            const omitted=$('#counter').deal.lots.length-shown
            return +late?.dataset.lot===state.orderQueue[0].lotId&&
                late.parentElement.querySelector('.lane-tag').dataset.lane==='1'&&
                helpBubble.querySelector('.lot-more').textContent==='+'+omitted+' im Auftragsbuch'&&
                [...helpBubble.querySelectorAll('.race-load,.race-flag')].some(mark=>mark.style.left==='100%')
        }""")
        bottom, top = js("[helpBubble.getBoundingClientRect().bottom,$('#dealPreview').getBoundingClientRect().top]")
        assert bottom < top, (spacing, bottom, top)
        page.mouse.move(4, 5)
        style.evaluate('s=>s.remove()')


def check_queue_forecast(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 850})
    js("""panels.replaceChildren();setSpeed(0);state=startShift(state.identity)
        state.autoBuy=true;state.delivered=24;state.job.qty=124;state.network.holiday='geliefert'
        for(const p of state.presses) p.auto=true
        selectOrder(state,{...state.contracts[0],name:'Konserven Müller',qty:48,due:11,tender:true})
        selectOrder(state,{...state.contracts[0],name:'Kaufhaus Soll & Haben',qty:96,due:8,tender:true})
        updateUI(true)""")
    before = js('serialize(state)')
    page.locator('#counter').click()
    menu = page.locator('#win-order')
    queued = menu.locator('[data-stage=queued]')
    assert queued.count() == 2 and menu.locator('.load-race:visible').count() == 3
    assert not menu.locator('.order-slip > i, [data-queue=forecast]').count()

    # Title and labelled disclosure share one account. Neither can hide a timeline.
    toggles = menu.locator('article .order-disclosure')
    assert toggles.evaluate_all("""buttons=>buttons.length===3&&buttons.every(b=>buttonHelp(b)&&
        document.getElementById(b.getAttribute('aria-controls'))===b.closest('article').querySelector('.order-detail'))""")
    toggles.nth(1).click()
    assert queued.first.locator('.order-detail').is_visible()
    queued.first.locator('.order-slip').click()
    assert not menu.locator('.order-detail:visible').count()
    toggles.first.click()
    toggles.last.press('Space')
    js('updateUI(true)')
    assert toggles.first.get_attribute('aria-expanded') == 'false' and toggles.last.get_attribute('aria-expanded') == 'true'
    assert queued.first.locator('.race-wait').is_visible() and menu.locator('.load-race:visible').count() == 3
    toggles.last.press('Enter')
    assert not menu.locator('.order-detail:visible').count()
    assert menu.locator('.load-race:visible').count() == 3
    warning = queued.last.locator('.queue-warning')
    promote = warning.locator('[data-queue=promote]')
    assert promote.is_visible() and promote.evaluate('b=>!!buttonHelp(b)')
    assert 'Müller · Bleibt pünktlich' in warning.inner_text()
    assert js("""()=>{
        const [first,second]=state.orderQueue
        const plan=scheduleOrders(state)
        const start=Math.floor(plan.get(second).start),load=Math.floor(plan.get(second).load)
        const [active,,queued]=document.querySelectorAll('#orderRows .race-track')
        const wait=queued.querySelector('.race-wait'),work=wait.nextElementSibling
        const today=el=>parseFloat(el.style.getPropertyValue('--today'))
        const at=el=>parseFloat(el.querySelector('.race-load').style.left)
        const scale=(at(active)-today(active))/Math.floor(plan.get(state.job).load)
        return plan.get(second).start===plan.get(first).finish&&plan.get(second).start<plan.get(first).load&&start>0&&
          today(active)===today(queued)&&Math.abs(at(queued)-today(queued)-scale*load)<.001&&
          Math.abs(parseFloat(wait.style.width)-scale*start)<.001&&
          Math.abs(parseFloat(work.style.left)-today(queued)-scale*start)<.001&&getComputedStyle(work,'::after').animationName==='none'
    }""")
    queued.last.locator('.order-slip').click()
    assert queued.last.locator('.load-race:visible').count() == 1
    assert queued.last.locator('[data-queue=up]').is_hidden()
    queued.last.locator('.order-slip').click()
    assert js('serialize(state)') == before

    # Show the other customer's missed deadline before committing the change.
    js("state.orderQueue[0].due=8;updateUI(true)")
    assert warning.locator('.conflict').is_visible() and '⚠ Konserven Müller' in warning.inner_text()
    assert '−' in warning.locator('.conflict').inner_text() and 'primary-action' not in promote.get_attribute('class')
    assert warning.inner_text().count('46 Tage zu spät') == 1 and 'Danach 13 Tage Puffer' in warning.inner_text()
    assert 'Müller dann zu spät' in warning.inner_text()
    queued.last.locator('.order-slip').click()
    assert '46 Tage zu spät' in queued.last.locator('.order-effect').inner_text()
    queued.last.locator('.order-slip').click()
    js("state.orderQueue[0].due=11;updateUI(true)")
    assert 'primary-action' in promote.get_attribute('class')
    page.set_viewport_size({'width': 360, 'height': 740})
    assert menu.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    promote.click()
    assert js("state.delivered===24 && state.job.qty===124 && state.orderQueue[0].qty===96 && state.orderQueue[1].qty===48")
    assert js("[...scheduleOrders(state).values()].every(plan=>!plan.late)")
    assert menu.is_visible() and queued.count() == 2 and queued.locator('.queue-rescue:visible').count() == 0 and queued.locator('.race-track:visible').count() == 2
    queued.first.locator('.order-slip').click()
    assert queued.first.locator('.race-wait').is_visible()
    queued.first.locator('.order-slip').click()

    # Even an expired deadline cannot move the first queued lot ahead of work in progress.
    js("state.orderQueue[0].due=0;updateUI(true)")
    assert queued.first.locator('.queue-warning').is_visible()
    assert queued.first.locator('[data-queue=promote]').is_hidden()
    assert queued.first.locator('.race-wait').is_visible()
    js("state.strike=1;updateUI(true)")
    assert queued.locator('.queue-rescue:visible').count() == 0 and queued.locator('.race-track:visible').count() == 2

    # A spot lot can be inspected without manufacturing a customer deadline.
    js("state.strike=0;selectOrder(state,marketLot(state,0));updateUI(true)")
    assert queued.last.locator('.race-wait').is_visible() and not queued.last.locator('.race-flag').count()
    description = queued.last.locator('.load-race').inner_text()
    assert 'Marktpreis' in description and 'Zahlung bei Abholung.' in description
    assert 'Offen' not in description and 'Lieferfrist' not in description


def check_tender_card(page):
    # The product shares a letter with the bid. Only staff portraits get a tilted photo frame.
    page.evaluate("panels.replaceChildren();setSpeed(0);state=startShift(state.identity);updateUI(true)")
    tender = page.locator('[data-deal="tender"]')
    tender.hover()
    page.locator('#buttonHelp .task-mode').filter(has_text='Chefsache').wait_for()
    tender.click()
    card = page.locator('#win-tender .letter .business-card')
    for width, height in [(1366, 768), (360, 740), (320, 480)]:
        page.set_viewport_size({'width': width, 'height': height})
        assert card.evaluate("""card=>{
            const icon=card.querySelector('.business-art img')
            const picture=icon.getBoundingClientRect(),label=card.querySelector('b').getBoundingClientRect()
            return picture.width>0 && picture.right+4<=label.left && getComputedStyle(icon).boxShadow==='none'
        }"""), width

    # Keep the offer on screen after a binding choice, then take the player to that exact lot.
    page.set_viewport_size({'width': 1366, 'height': 768})
    js = page.evaluate
    win = page.locator('#win-tender')
    js("""state.network.clients[tenderFor(state).name]={orders:2,late:0}
          state.network.clients[customers[2]]={orders:3,late:2};updateUI(true)""")
    assert win.locator('[data-action^="tenderBid:"][data-intent=accept]').count() == 3
    assert '2 von 2 pünktlich' in win.inner_text() and js('customers[2]') not in win.inner_text()
    win.locator('[data-action="tenderBid:5"]').click()
    assert win.locator('.won .bid-stamp').inner_text() == 'ZUSCHLAG'
    assert not win.locator('[data-action^="tenderBid:"]').count()
    win.locator('.bid-score summary').click()
    assert '59 Punkte' in win.inner_text() and '52 Punkte' in win.inner_text()
    win.locator('.tender-next .primary-action').click()
    assert js("document.querySelector('#win-order').expandedOrder===state.orderQueue[0]")
    page.locator('#win-order .title [data-action=close]').click()
    assert win.locator('.bid-score[open]').is_visible()

    # The issuer's record belongs to the player. Losing adds no order and the full list lives in the file.
    js("""panels.replaceChildren();state=startShift(state.identity)
          state.network.clients[tenderFor(state).name]={orders:2,late:1}
          state.network.clients[customers[2]]={orders:3,late:2};openPanel('tender')""")
    page.set_viewport_size({'width': 360, 'height': 740})
    win.locator('[data-action="tenderBid:0"]').click()
    assert win.locator('.lost .bid-stamp').inner_text() == 'ABSAGE' and js('!state.orderQueue.length')
    assert '5 % Nachlass' in win.inner_text()
    win.locator('.bid-standing summary').click()
    assert 'Feuerwehrspende' in win.inner_text()
    win.locator('.bid-standing button').click()
    records = page.locator('#win-clients .client-track')
    assert [text.strip() for text in records.all_inner_texts()] == ['1 von 2 pünktlich', '1 von 3 pünktlich']
    page.locator('#win-clients .title [data-action=close]').click()
    assert win.locator('.bid-rules').is_visible()


def check_research(page):
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("""panels.replaceChildren();state=startShift(state.identity);updateUI(true)""")
    lab = page.locator('[data-deal=lab]')
    lab.hover()
    bubble = page.locator('#buttonHelp')
    bubble.get_by_text('Jetzt möglich').wait_for()
    assert bubble.locator('.task-mode').inner_text() == 'Chefsache'
    assert bubble.locator('.task-figure').count() == 3
    assert 'Projekt wählen' not in bubble.inner_text()
    js("state.money=0;updateUI(true)")
    bubble.get_by_text('Es fehlen', exact=False).wait_for()
    assert 'Jetzt möglich' not in bubble.inner_text()
    js("state.money=foundingCash;updateUI(true)")
    lab.click()
    assert lab.locator('canvas').evaluate("""icon=>{
        const art=icon.toDataURL()
        return icon.getContext('2d').getImageData(0,0,icon.width,icon.height).data.some(value=>value) &&
          $('#win-lab .title canvas').toDataURL()===art && panelIcon('patents').toDataURL()===art
    }""")
    page.locator('#win-lab [data-action="research:1"]').click()
    js("panels.replaceChildren();state.time=15;updateUI(true)")
    assert lab.locator('b').inner_text() == '25 %'
    assert lab.evaluate("b=>b.style.getPropertyValue('--left')") == '25%'
    lab.hover()
    bubble.get_by_text('Stahlblech').wait_for()
    assert bubble.locator('.task-mode').inner_text() == 'Läuft automatisch'
    assert 'Werkzeugkästen' in bubble.inner_text() and 'Jan 1951' in bubble.inner_text()
    assert '25 %' not in bubble.inner_text()
    lab.click()
    assert page.locator('#win-lab [data-action="research:1"].press-pick').is_visible()

    assert page.locator('#win-lab .treeIntro .meter i').evaluate('bar=>bar.style.width') == '25%'

    # A running project and its product reuse the same button but have different destinations.
    js("panels.replaceChildren();state.time=MONTH;monthEnd(state);updateUI(true)")
    lab.hover()
    page.mouse.down()
    js("state.time=2*MONTH;monthEnd(state);updateUI(true)")
    page.mouse.up()
    assert js("state.completedResearch===1 && !$('#win-product,#win-lab')")

    # Finishing a project gives a direct link after reloading. It never signs the contract.
    js("state=deserialize(serialize(state));updateUI(true)")
    assert lab.get_attribute('data-tone') == 'ready' and 'Werkzeugkästen' in lab.inner_text()
    page.mouse.move(5, 5)
    lab.hover()
    bubble.locator('[data-plan="finish-metal"] canvas').wait_for()
    assert js("helpBubble.innerText.includes(mark(finishBudget(state,1)))")
    before = js('state.money')
    lab.click()
    assert page.locator('#win-product [data-offer]').first.get_attribute('data-offer') == '1'
    assert js('[state.money,state.orderQueue.length]') == [before, 0]
    assert 'Projekt wählen' in lab.inner_text()

    # Equipment goes straight to the placement preview without buying it.
    js("""panels.replaceChildren();state.network.upgrades.push(9);state.completedResearch=9;updateUI(true)""")
    lab.click()
    assert js('[building,state.money]') == ['conveyor', before]

    # Escape cancels the ghost first. Leave the empty plan before using the business strip.
    page.keyboard.press('Escape')
    assert js("!!floorPlan && !building && floorPlan.result.empty && !floorPlan.history.length")
    page.keyboard.press('Escape')
    assert js("!floorPlan && !state.remodel && !document.querySelector('footer').inert")
    assert js("state.money") == before
    js("state.delivered=state.job.qty;dispatch(state);updateUI(true)")
    page.locator('#counter').click()
    assert page.locator('#win-order .order-empty').is_visible()
    page.locator('#win-order .primary-action[data-action="panel:product"]').click()
    assert page.locator('#win-product').is_visible() and js('!state.job && !state.orderQueue.length')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1360, 'height': 850}, locale='de-DE')
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        book = page.locator('#win-product')

        def click(action):
            book.locator(f'[data-action="{action}"]').first.click()

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(3, 5)
                book.screenshot(path=Path(gettempdir()) / f'factory-offers-{name}.png')

        # Navigate from an unavailable machine to its exact prerequisite, never purchasing research.
        js("""setSpeed(0);panels.replaceChildren();state=startShift(state.identity);
            selectedPart='join';openPanel('component')""")
        page.locator('#win-component [data-action="readTech:1"]').click()
        assert page.locator('#win-lab .press-pick[data-action="research:1"]').count() == 1
        assert js('!state.research && state.money===foundingCash')

        # A future product points to the research tree even when its raw materials are missing.
        js('showCatalog(12)')
        assert page.locator('#win-catalog .primary-action').get_attribute('data-action').startswith('upgradePath:')

        # Opening a featured offer and browsing the other contracts does not change the order book.
        js("panels.replaceChildren();state.skills.push(1);showOffer(1)")
        assert book.locator('.offer-slip').first.get_attribute('data-offer') == '1'
        assert 'Geschätzter Gewinn' in book.inner_text()
        assert book.locator('.primary-action').get_attribute('data-action') == 'prepare:1'
        assert 'Ausbau prüfen' in book.locator('.primary-action').inner_text()

        # Reserve deliberately even when the highlighted preparation still requires a new machine.
        assert book.locator('.picked [data-action="accept:1"][data-intent=accept]').is_enabled()
        assert book.locator('.picked [data-action="spot:1"][data-intent=accept]:not(.primary-action)').is_enabled()
        capture('first')
        click('accept:1')
        assert js('state.orderQueue[0].product===1 && state.job.product===0')
        assert book.locator('[data-action="accept:1"]').is_disabled()
        assert not book.locator('.primary-action:disabled').count()
        assert book.locator('[data-action="spot:0"]').is_hidden()
        book.locator('[data-fold="offer-0"] > summary').click()
        book.locator('[data-fold="terms-0"] > summary').click()
        click('spot:0')
        assert js('state.orderQueue[0].product===1 && state.orderQueue[1].spot && state.orderQueue[1].qty===24 && state.job.qty===120')

        # Each equipment group has its own six-card page and a stable ordering.
        js("""state.skills=products.map((p,i)=>i);state.orderQueue=[];showOffer()""")
        cards = book.locator('.offer-slip')
        ids = "()=>[...document.querySelectorAll('#win-product [data-offer]')].map(e=>+e.dataset.offer)"
        assert js(ids) == js("""()=>{const sorted=state.contracts.map((o,id)=>{
            const {months,net}=orderCost(state,o)
            return {id,rate:net/months}
        }).sort((a,b)=>b.rate-a.rate).map(row=>row.id)
        return [false,true].flatMap(b=>sorted.filter(id=>!!finishBudget(state,id)===b).slice(0,6))}""")
        assert not book.locator('.primary-action').count()
        capture('profit')
        before = js(ids)
        rates = book.locator('.offer-rate b')
        old_rates = rates.all_text_contents()
        js('state.wage=160;updateUI(true)')
        assert js(ids) == before and rates.all_text_contents() != old_rates
        first = book.locator('.offer-slip').first
        first.locator('.bid-head').click()
        first.locator('[data-fold^="terms-"] > summary').click()
        expected_rate = js("""() => {
            const id=+document.querySelector('#win-product [data-offer]').dataset.offer
            const {net,months}=orderCost(state,state.contracts[id])
            return flowAmount(net/months,true)
        }""")
        assert rates.first.inner_text() == expected_rate, (rates.first.inner_text(), expected_rate)
        click('offerSort:quick')
        durations = js("("+ids+")().map(i=>[!!finishBudget(state,i),orderCost(state,state.contracts[i]).months])")
        assert durations == sorted(durations)
        click('offerSort:all')
        book.locator('[data-fold=plant-offers] > summary').click()
        click('offerPage:2')
        assert js(ids) == js("""()=>[...state.skills.filter(i=>!finishBudget(state,i)).slice(0,6),
                                ...state.skills.filter(i=>finishBudget(state,i)).slice(6,12)]""")

        # Filter the entire circular, not just page two. A price update must not interrupt typing.
        field = book.get_by_role('searchbox', name='Filtern')
        assert field.get_attribute('placeholder') == 'Kunde, Produkt oder Modell …'
        field.press_sequentially('werkzeug')
        js('state.contracts[1].price++;updateUI(true)')
        assert field.evaluate('e=>document.activeElement===e && e.selectionStart===8')
        page.keyboard.type('kasten')
        field.press('Enter')
        assert js(ids) == [1] and js('!state.orderQueue.length && state.job.product===0')
        js('state.contracts[1].price--;updateUI(true)')
        click('offerSort:profit')
        book.locator('[data-fold="offer-1"] > summary').click()
        book.locator('[data-fold="terms-1"] > summary').click()
        click('catalog:1')
        page.locator('#win-catalog [data-action=returnProduct]').click()
        assert field.input_value() == 'werkzeugkasten' and js(ids) == [1]

        # A buyer or model on the displayed quote also matches, including accents and spaces.
        car = js('state.contracts[12]')
        js("state.contracts[12]={...state.contracts[12],name:'Kästner & Sohn',modelKey:'wolf1'};updateUI(true)")
        field.fill('kastner & sohn')
        assert js(ids) == [12]
        field.fill(js("modelLabel('wolf1')"))
        assert js(ids) == [12]
        js('car=>{state.contracts[12]=car;updateUI(true)}', car)
        field.fill('werkzeugkasten')
        click('offerSort:all')
        click('offerFilter')
        click('offerSector:sea')
        assert not js(ids) and 'Keine Treffer' in book.inner_text()
        field.clear()
        assert js(ids) == js("state.skills.filter(id=>products[id].sector==='sea').slice(0,6)")
        field.fill('werkzeugkasten')

        # A ship may be queued. With no dock and an idle line the panel points at the harbour.
        js('showCatalog(14)')
        page.locator('#win-catalog [data-action="reviewOffer:14"]').click()
        assert js(ids)[0] == 14 and field.input_value() == ''
        click('accept:14')
        assert js('state.orderQueue[0].product===14 && state.job.product===0')
        js('state.job=null;state.orderQueue=[];updateUI(true)')
        assert not book.locator('[data-action="accept:14"],[data-action="spot:14"]').count()
        assert 'Baudock fehlt' in cards.first.inner_text()
        for width, height in [(360, 740), (320, 480)]:
            page.set_viewport_size({'width': width, 'height': height})
            for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
                select_language(page, lang)
                assert book.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (lang, width)
                assert book.evaluate("e=>[...e.querySelectorAll('button')].every(b=>buttonHelp(b))")
                assert ('Geschätzter Gewinn' in book.inner_text()) == (lang == 'de')
                assert ('Alle Branchen' in book.inner_text()) == (lang == 'de')
            capture(width)
        cards.first.locator('[data-action="panel:water"]').click()
        assert page.locator('#win-water').is_visible() and js('!state.job && state.money===foundingCash')
        js('panels.replaceChildren();showCatalog(14)')
        assert not page.locator('#win-catalog [data-action="accept:14"]').count()
        js('state.money=dockCost;buildDock(state);updateUI(true)')
        page.locator('#win-catalog [data-action="reviewOffer:14"]').click()
        page.locator('#win-product [data-action="accept:14"]').click()
        assert js('state.job.product===14 && state.money===0')
        check_deals(page)
        check_order_menu(page)
        check_suppliers(page)
        check_supply_clocks(page)
        check_delivery_alarms(page)
        check_deal_diagrams(page)
        check_order_stock(page)
        check_parallel_strip(page)
        check_queue_forecast(page)
        check_tender_card(page)
        check_research(page)
        assert not errors, errors[:2]
        print(engine.name, 'offers OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium)
        if '--all' in sys.argv:
            check(pw.webkit)
            check(pw.firefox)
