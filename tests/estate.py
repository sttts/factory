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

    # Compare every opaque part of the cabin with and without the stack beside it.
    js("""()=>{
        const original=ctx,wood=estateWoodpile,plan=estatePlan(0)
        const canvas=document.createElement('canvas')
        canvas.width=400
        canvas.height=350
        setup(canvas.getContext('2d',{willReadFrequently:true}))
        const paint=draw=>{
            ctx.setTransform(1,0,0,1,0,0)
            ctx.clearRect(0,0,400,350)
            ctx.setTransform(2,0,0,2,290,60)
            draw()
            return ctx.getImageData(0,0,400,350).data
        }
        try {
            const house=paint(()=>estateBuilding(0,plan))
            for(const winter of [false,true]) {
                estateWoodpile=wood
                const stacked=paint(()=>estateGarden(0,plan,winter))
                estateWoodpile=()=>{}
                const bare=paint(()=>estateGarden(0,plan,winter))
                let visible=0,covered=0
                for(let i=0;i<house.length;i+=4) {
                    if(stacked[i]===bare[i]&&stacked[i+1]===bare[i+1]&&stacked[i+2]===bare[i+2]) continue
                    if(house[i+3]===255) covered++
                    else visible++
                }
                if(visible<1000||covered) throw Error('Woodpile pixels outside / over cabin: '+[visible,covered])
            }
        } finally {
            estateWoodpile=wood
            setup(original)
        }
    }""")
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
