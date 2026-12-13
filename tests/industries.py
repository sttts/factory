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


def play(browser, branch, layout):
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
    assert js('deliveryPoint(state)') == [[7, 6], [9, 3], [6, 6]][layout]
    assert not errors, errors[:2]

    # Take the guide's extra door, then stop automatic repeat orders so we can inspect the first invoice.
    page.locator('#guide').click()
    page.locator('#win-guide [data-action=compareDoor]').first.click()
    assert js('!state.doors.has(6) && floorPlan.draft.doors.has(6) && state.money===200')
    page.locator('#planner [data-edit=order]').click()
    assert js('state.doors.has(6) && state.money===175 && !floorPlan && state.remodel')
    js("openPanel('product');updateUI(true)")
    page.locator('#win-product [data-action=autoOrder]').click()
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
    income = js(f'products[{branch}].price') * quantity
    assert result == [False, quantity, 'geliefert', 0, branch, income, True, [0, 0]], result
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
    page.locator(f'#win-product [data-action="spot:{next_product}"]').click()
    assert js('state.job.product') == next_product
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
        for layout in range(3):
            for branch in shops:
                play(browser, branch, layout)
