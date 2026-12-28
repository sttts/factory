"""Buy a majority, reload the session and visit a prosperous and a struggling plant."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import acknowledge_party, found_company, select_language


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1500, 'height': 914}, locale='de-DE')
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        found_company(page)
        ready = 'typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)'
        page.wait_for_function(ready)
        js = page.evaluate
        plant = page.locator('#win-plant')
        certificate = plant.locator('.share-sheet')

        def buy(points):
            certificate.locator(f'[data-action="shares:{points}"]').click()

        # Below 51 percent the investor can sell but cannot schedule deliveries.
        js('setSpeed(0);state=startShift(state.identity);state.money=30000;showSite(1);visitSite(1);render(state);updateUI(true)')
        buy(25)
        buy(25)
        assert certificate.locator('.share-head strong').inner_text() == '50 %'
        assert certificate.locator('[data-action="shares:-50"]').is_enabled()
        assert not plant.locator('[data-action="shipFrom:1"]').count()
        js('for(let i=0;i<1802;i++)tick(state);render(state);updateUI(true)')
        assert js('plantAt(state,1).dividend>0 && saveLocal("resume")!==false')
        page.reload(timeout=30000)
        page.wait_for_function(ready)
        assert js('holding(plantAt(state,1))===50 && plantAt(state,1).dividend>0')
        js('panels.replaceChildren();visitSite(1)')
        buy(1)
        assert certificate.locator('.share-head strong').inner_text() == '51 %'
        plant.locator('[data-action="shipFrom:1"]').click()
        page.locator('#win-routeEdit [data-action="routeField:interval"]').click()
        page.locator('#win-routeEdit [data-action="interval:0"]').click()
        page.locator('#win-routeEdit [data-action=drive]').click()
        assert js('state.network.trips[0].from===1')

        # Use the market and real settlement logic for 24 months around 2010.
        js("""panels.replaceChildren()
              state=startShift(state.identity)
              state.money=30000
              for(let i=0;i<600;i++)tick(state)
              for(let i=697;i<=720;i++){
                state.time=(state.month=i)*MONTH+5
                refreshMarket(state)
                openIndustries(state)
                if(i===720)tradeShares(state,plantAt(state,11),25)
                advanceNetwork(state,1/60)
              }
              render(state)
              updateUI(true)""")
        acknowledge_party(page)

        # Click the visible vehicle or statue. Several sites can have an identical model.
        for site, name, fence in [(11, 'Goldstatue', 'Goldzaun'), (1, 'Dienstwagen', 'Bretterzaun')]:
            point = js("""([id,name])=>{
                panels.replaceChildren()
                showSite(id)
                render(state)
                const h=hits.find(item=>item.id==='site:'+id&&item.summary.startsWith(name))
                const b=world.getBoundingClientRect()
                return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
            }""", [site, name])
            page.mouse.click(*point)
            assert fence in certificate.locator('.insignia').inner_text()
            assert js('siteIndex') == site
            if site == 11:
                assert 'Dividende' in certificate.inner_text()
                assert certificate.locator('.share-head strong').inner_text() == '25 %'
            else:
                assert js("""()=>{
                    const box=document.querySelector('#win-plant').getBoundingClientRect()
                    const [u,v]=iso(...plantPoint(11))
                    const receipt=paymentPositions([{u,v,cents:100}],camera)[0]
                    const band=document.querySelector('main #notice:not([hidden]),#alarmBand')
                    return box.left<innerWidth/2 && receipt.x-90>box.right && receipt.x+90<=camera.width &&
                      (!band || receipt.y+world.getBoundingClientRect().top-105>band.getBoundingClientRect().bottom)
                }""")
            if '--capture' in sys.argv and engine.name == 'chromium':
                if site == 1:
                    page.wait_for_function('paymentCanvas.hidden')
                page.mouse.move(900, 88)
                filename = 'beteiligung.png' if site == 11 else 'walzwerk.png'
                page.screenshot(path=root / 'art/03-spiel' / filename)
        js('showSite(11);visitSite(11);updateUI(true)')
        assert 'Goldzaun' in certificate.inner_text()
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh'):
            select_language(page, code)
            assert 'Beteiligung' not in certificate.inner_text()
            assert 'Branchenindex' not in certificate.inner_text()
            assert 'Goldzaun' not in certificate.inner_text()
            assert certificate.evaluate('el=>el.scrollWidth<=el.clientWidth')
        # A construction site leads to the future product, then becomes a trading partner.
        select_language(page, 'de')
        js("""()=>{
            replaceGame(startShift(state.identity),null,0)
            state.month=(1980-1950)*12-10-9
            state.time=state.month*MONTH+7
            openPanel('region')
            updateUI(true)
        }""")
        page.locator('#win-region [data-action="locate:10"]').click()
        page.wait_for_function("hits.some(h=>h.id==='construction:10')")
        assert 'Jan 1980' in page.locator('#win-region').inner_text()
        assert not page.locator('[data-action="visit:10"]').count()
        if '--site' in sys.argv and engine.name == 'chromium':
            page.mouse.move(900, 88)
            page.screenshot(path=root / 'art/03-spiel/baustelle.png')
        point = js("""()=>{
            const h=hits.find(item=>item.id==='construction:10')
            const b=world.getBoundingClientRect()
            return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
        }""")
        page.mouse.click(*point)
        assert js('catalogId===40')
        js('state.month+=9;openIndustries(state);updateUI(true)')
        page.wait_for_function("hits.some(h=>h.id==='site:10')")
        assert page.locator('#win-region [data-action="visit:10"]').count() == 1
        assert not errors, errors[:2]
        print(engine.name, 'holdings OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
