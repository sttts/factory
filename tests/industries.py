"""Play all founding contracts through the browser, including an in-flight save and reload."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
url = (root / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')).as_uri()
shops = {
    0: ('Blechdosen', 'Weißblech', 120, 'Bodenpresse', 'Deckelpresse'),
    1: ('Werkzeugkästen', 'Stahlblech', 84, 'Abkantbank', 'Nietbank'),
    9: ('Schnittholz', 'Rundholz', 72, 'Besäumsäge', 'Bündelstation'),
    16: ('Stoffballen', 'Baumwolle', 60, 'Stoffschau', 'Wickelmaschine'),
}


def order_inputs(page, product, workshop=0):
    """Buy the actual shortfall for the signed spot order through the supplier menu."""
    js = page.evaluate
    js('panels.replaceChildren();updateUI(true)')
    assert js('!state.autoBuy && !state.purchase && state.job.qty===24')

    # A click in the middle of a multi-material tile can open a component instead of the raw stock.
    tile = page.locator('[data-deal=purchase]')
    raw = tile.locator(f'[data-material="{product}"]') if tile.locator('.material-strip').count() else tile
    raw.click()
    assert js('supplierMenu.product') == product
    lot = page.locator('#purchaseLots button.primary-action')
    assert lot.is_visible(), js('[state.product, state.money, supplyAdvice(state,state.product).plan]')
    lot.click()
    assert js('id=>shopDemand(state).get(id)?.stockProduction||0', product) == workshop
    assert js('[state.purchase.product,state.purchase.qty]') == [product, 24 + workshop]
    page.keyboard.press('Escape')


def resume_sawmill(page, errors):
    """Regression fixture for an existing mill that has already learned how to make wardrobes."""
    js = page.evaluate

    def capture(stage):
        if '--capture' in sys.argv:
            js("updateUI(true);render(state)")
            page.screenshot(path=Path(gettempdir()) / f'factory-sawmill-{stage}.png')

    def stocktake():
        return js("""()=>{
            const drawings=[],old=industryStation
            industryStation=function(o,...args) {
                if(['saw','trim','bundle'].includes(o.type)) drawings.push(o.type)
                return old(o,...args)
            }
            try {render(state)} finally {industryStation=old}
            const equipment=[...state.presses,...state.objects.filter(o=>o.type==='saw')]
            return [equipment.map(p=>[p.assetId,p.name||p.type,p.operation,p.x,p.y,p.health,p.age]),drawings.sort()]
        }""")

    def resume():
        assert js("saveLocal('resume')")
        page.reload(timeout=30000)
        page.wait_for_function("hasControl && !speed && !games.open && !registry.open")
        js("updateUI(true);render(state)")
        assert not errors, errors[:2]

    def offer(product):
        js("id=>{panels.replaceChildren();showOffer(id);updateUI(true)}", product)
        return page.locator('#win-product')

    def sell(product):
        offer(product).locator(f'[data-action="spot:{product}"]').click()
        assert js('state.job?.product') == product
        js('panels.replaceChildren();updateUI(true)')

    def deliver(product):
        result = js("""()=>{
            const s=state,sales=s.totalSales
            for(let i=0;i<60*10*MONTH*secondsPerDay&&s.job&&!s.lost;i++) tick(s,step/secondsPerDay)
            render(s)
            return [s.lastBill.product,s.totalSales-sales,s.lastBill.qty,s.lost,s.job?.product,
                activeStations(s).map(p=>p.state),s.money]
        }""")
        assert result[:5] == [product, 24, 24, False, None], result

    # Only knowledge is staged here. Money, machines and stock come from the working founding shop.
    js("grantTechnology(state,productTech(24));updateUI(true)")
    original = stocktake()
    assert [p[1] for p in original[0]] == ['Besäumsäge', 'Bündelstation', 'saw']
    assert original[1] == ['bundle', 'saw', 'trim']
    assert len({p[0] for p in original[0]}) == 3
    resume()
    assert stocktake() == original
    capture('before')
    sell(24)
    assert stocktake() == original
    resume()
    assert stocktake() == original

    # The gang saw cuts stock for the furniture bench and idle workers can clean it.
    def check_mill():
        machines, drawings = stocktake()
        assert drawings == original[1]
        assert machines[:2] == original[0][:2], machines
        old, saw = original[0][2], machines[2]
        assert saw[:5] == old[:5] and saw[6] == old[6] and abs(saw[5] - old[5]) < 10, (old, saw)

    # An order cannot secretly buy a bench, or start working the veneer with the old saws.
    before = js('[state.money,state.assetValue,state.objects.length]')
    js('for(let i=0;i<240;i++)tick(state,step/secondsPerDay);updateUI(true)')
    assert js('activeStations(state).every(p=>!p.made) && !installedFinish(state,24)')
    check_mill()
    baseline = js('[state.money,state.assetValue,state.objects.length]')
    assert before[1:] == baseline[1:]
    offer(24).locator('[data-action="finishPlan:24"]').first.click()
    assert js("floorPlan.result.added.some(o=>o.type==='finish-furniture') && !floorPlan.result.issue")
    assert js('[state.money,state.assetValue,state.objects.length]') == baseline
    capture('plan')
    price = js('floorPlan.result.cost')
    page.locator('#planner [data-edit=order]').click()
    assert js('state.money') == round(baseline[0] - price, 2), (baseline, price, js('[state.money,state.ledger[0],!!floorPlan]'), errors)
    assert js("installedFinish(state,24).buildUntil>state.time")
    capture('building')
    mid = stocktake()
    resume()
    assert stocktake() == mid
    check_mill()
    order_inputs(page, 24)

    # Observe the actual furniture bench before letting the rest of the shipment through.
    js('for(let i=0;i<60*4*MONTH*secondsPerDay&&state.job&&activeStations(state)[1].made<3;i++) tick(state,step/secondsPerDay)')
    assert js("state.job?.product===24 && activeStations(state)[1].made===3")
    capture('in-use')
    deliver(24)
    capture('shipped')
    assert js("installedFinish(state,24).health<100")
    check_mill()
    sell(9)
    resume()
    order_inputs(page, 9, workshop=4)
    deliver(9)
    capture('timber')
    final = stocktake()
    assert final[1] == original[1]
    for old, new in zip(original[0], final[0], strict=True):
        assert old[:5] == new[:5] and old[6] == new[6] and old[5] != new[5], (old, new)
    assert not errors, errors[:2]
    print('Sawmill resumed, wardrobe bench built and used, same saws back at work', flush=True)


def play(browser, branch, layout, wardrobes=False):
    product, material, quantity, first, second = shops[branch]
    page = browser.new_page(locale='de-DE', viewport={'width': 1280, 'height': 800})
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    js = page.evaluate
    page.goto(url, timeout=30000)
    page.locator('#newCompany').click()
    assert page.locator('#hallLayouts canvas').count() == 3, errors[:2]
    page.locator(f'#hallLayouts input[value="{layout}"]').check()
    page.locator(f'#industries input[value="{branch}"]').check()
    assert page.locator('#hallLayouts input:checked').input_value() == str(layout)
    if '--capture' in sys.argv and branch == 9:
        page.screenshot(path=Path(gettempdir()) / f'factory-plans-{layout}.png')
    preview = page.locator('#firstOrder').inner_text()
    assert product in preview and material in preview, preview
    if branch:
        assert first in preview and second in preview and 'Pressen' not in preview, preview
    # Pause on submission so slower browsers start the walkthrough on the very same simulation tick.
    js("registryForm.addEventListener('submit',()=>setSpeed(0),{once:true})")
    found_company(page, company=product + ' & Co.')
    js("setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true)")
    assert js('[state.product, state.job.qty, state.purchase.product]') == [branch, quantity, branch]
    assert js('state.presses.map(p=>p.name)') == [first, second]
    assert js('deliveryPoint(state)') == [[7, 6], [7, 7], [7, 6]][layout]
    assert not errors, errors[:2]

    # Follow the delivery first. The same window offers the door once the first load is on the cart.
    page.locator('#guide').click()
    guide = page.locator('#win-guide')
    assert guide.locator('.guide-head b').inner_text() == 'Ersten Auftrag verfolgen'
    assert not guide.locator('[data-action=compareDoor]').count()
    assert js('!!state.eastGate') == (layout == 1)
    assert js('state.money===foundingCash')
    js("for(let i=0;i<60*60&&!state.cart.load;i++) tick(state,step/secondsPerDay);updateUI(true)")
    assert js('state.cart.load && foundingPassage(state) && state.doors.size===1')
    cash = js('state.money')
    assert guide.locator('.guide-head b').inner_text() == 'Durchgang verbessern'
    guide.locator('[data-action=compareDoor]').first.click()
    assert js('!state.doors.has(6) && floorPlan.draft.doors.has(6)') and js('state.money') == cash
    page.locator('#planner [data-edit=order]').click()
    assert js('state.doors.has(6) && !floorPlan && !!state.remodel')
    assert js('state.money') == round(cash - 25, 2)
    js("openPanel('product');updateUI(true)")
    assert js('!state.autoOrder && !state.autoBuy && state.presses.every(p=>!p.auto)')
    page.locator('#win-product [data-action=autoOrder]').click()
    assert js('state.autoOrder && !state.autoBuy')
    page.locator('#win-product [data-action="manual:sales"]').click()
    assert not js('state.autoOrder')

    # Use the normal fixed timestep. Pause with a real intermediate lot on the factory floor.
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state
        for(let i=0;i<60*MONTH*secondsPerDay&&!(s.presses[0].buffer&&s.presses[1].buffer);i++)
            tick(s,step/secondsPerDay)
        const [a,b]=s.presses
        focusMap(...iso((a.x+b.x)/2+1,(a.y+b.y)/2+1,.83),1.85,false)
        updateUI(true)
        render(s)
    }""")
    snapshot = '[state.time,state.stock[state.product],state.presses.map(p=>[p.name,p.made,p.buffer,p.x,p.y]),state.fittings]'
    before = js(snapshot)
    assert all(p[2] > 0 for p in before[2]), before
    if '--capture' in sys.argv:
        page.mouse.move(2, 2)
        page.screenshot(path=Path(gettempdir()) / f'factory-start-{branch}-{layout}.png')
    assert js("saveLocal('resume')")
    page.reload(timeout=30000)
    assert js(snapshot) == before
    for index, name in enumerate((first, second)):
        js(f"panels.replaceChildren();openPanel('press{index}');updateUI(true);render(state)")
        panel = page.locator(f'#win-press{index}')
        assert name in panel.locator('.title').inner_text(), panel.inner_text()
        assert 'Wartung' in panel.inner_text(), panel.inner_text()
        if branch:
            assert 'Bodenpresse' not in panel.inner_text() and 'Deckelpresse' not in panel.inner_text()
    assert not errors, errors[:2]

    # Wait for the payment, not just for loading the truck. No stock, labour or cash is injected.
    result = js("""()=>{
        panels.replaceChildren()
        const s=state
        for(let i=0;i<60*2*MONTH*secondsPerDay&&!s.lost&&s.network.holiday==='offen';i++)
            tick(s,step/secondsPerDay)
        const bonus=s.ledger.some(a=>a.amount===32&&a.reason.includes(s.job.name))
        for(let i=0;i<60*8*MONTH*secondsPerDay&&!s.lost&&(!s.deliveries||s.accounts.length);i++)
            tick(s,step/secondsPerDay)
        updateUI(true)
        render(s)
        return [s.lost,s.totalSales,s.network.holiday,s.accounts.length,s.lastBill?.product,s.lastBill?.income,
                bonus,s.presses.map(p=>p.buffer)]
    }""")
    income = js(f'Math.round(products[{branch}].price * {quantity})')
    assert result == [False, quantity, 'geliefert', 0, branch, income, True, [0, 0]], result
    if wardrobes:
        resume_sawmill(page, errors)
        page.close()
        return
    tech = js('guideResearch(state)')
    js('readTechnology(guideResearch(state));updateUI(true)')
    assert tech == js(f'productTech(startingIndustries[{branch}].next)')
    page.locator(f'.window [data-action="research:{tech}"]:visible').first.click()
    assert js('state.research?.id') == tech
    assert not errors, errors[:2]
    # Let the lab finish and sell one full lot of the newly unlocked product on the open market.
    next_product = js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state
        for(let i=0;i<60*6*MONTH*secondsPerDay&&s.research&&!s.lost;i++) tick(s,step/secondsPerDay)
        updateUI(true)
        const id=startingIndustries[s.foundingProduct].next
        if(!s.skills.includes(id)) throw Error('Research incomplete')
        return id
    }""")
    if branch == 1:
        # The steel mill needs working capital for steel and prefabricated sections until pickup.
        js("openPanel('bank');updateUI(true)")
        page.locator('#win-bank [data-action="fixed:100"]').click()
        assert js('state.debt===100')
    js("id=>{panels.replaceChildren();showOffer(id);updateUI(true)}", next_product)
    if js('id=>finishInvestment(state,id)>0', next_product):
        page.locator(f'#win-product [data-action="finishPlan:{next_product}"]').first.click()
        assert js("!floorPlan.result.issue"), js('floorPlan.result.issue')
        page.locator('#planner [data-edit=order]').click()
        js("id=>{panels.replaceChildren();showOffer(id);updateUI(true)}", next_product)
    page.locator(f'#win-product [data-action="spot:{next_product}"]').click()
    assert js('state.job.product') == next_product
    order_inputs(page, next_product)
    sale = js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        const s=state
        for(let i=0;i<60*6*MONTH*secondsPerDay&&s.job&&!s.lost;i++) tick(s,step/secondsPerDay)
        updateUI(true)
        render(s)
        return [s.lost,s.totalSales,s.lastBill.product,s.lastBill.qty,s.money,s.presses.map(p=>p.state)]
    }""")
    assert sale[:4] == [False, quantity+24, next_product, 24] and sale[4] > 0, sale
    assert not errors, errors[:2]
    follow_up = js('products[state.product].name')
    print(f'{layout} {product}: {quantity} sold, {income} M paid, bonus confirmed, 24 × {follow_up} sold', flush=True)
    page.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        play(browser, 9, 0, wardrobes=True)
        for layout in range(3):
            for branch in shops:
                play(browser, branch, layout)
