"""Visit every stage of the director's residence and take control of seven neighbours."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820})
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root / 'dist/Factory.html').as_uri())
    found_company(page)
    page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
    js = page.evaluate
    js("setSpeed(0);state=startShift();openPanel('office');updateUI(true)")
    page.locator('#win-office [data-action=focusEstate]').click()
    assert page.locator('#win-office').is_visible()
    for stage, balance in enumerate((200, 2000, 6200, 19000, 64000, 280000)):
        assert js("""money=>{
            state.money=money
            render(state)
            updateUI(true)
            if(!hits.some(h=>h.id==='estate')) throw Error('missing house')
            return estateStage(state)
        }""", balance) == stage
        assert str(stage+1)+' / 6' in page.locator('#win-estate').inner_text()
        if '--capture' in sys.argv and stage in (0, 5):
            page.screenshot(path=root / ('art/03-spiel/anwesen-'+str(stage)+'.png'))
    assert js("""()=>{
        for(let i=1;i<=7;i++)tradeShares(state,plantAt(state,i),51)
        monthEnd(state)
        updateUI(true)
        return state.milestones.includes('Magnat')&&!state.lost&&controlledPlants(state)===7
    }""")
    assert '7 / 7' in page.locator('#win-estate').inner_text()
    assert not errors, errors[:2]
    print('estate and title OK')
