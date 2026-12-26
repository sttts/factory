"""Click every neighbour's machines, then acquire and stop a real station."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]


def check_parking(page):
    # Follow the full width of the parking space to the road, clear of the fence and the visitor.
    assert page.evaluate("""()=>{
        for(const key of Object.keys(addresses)) {
            const id=Number(key)
            if(!id) continue
            const {a,b,vx,vy,exit,garden:[u,v]}=forecourt(id)
            const distance=(exit-(vx?a:b))*(vx||vy)
            if(distance<2||Math.abs(vx)+Math.abs(vy)!==1) return false
            const [x,y]=worksOrigin(id)
            const [w,d]=id<=3||id===9?[5,3.8]:[10,8]
            const guest=sites[id]?visitGate(id).bay:null
            for(let f=-2;f<=distance;f+=.1) {
                const i=a+vx*f,j=b+vy*f
                if(i>x-Math.abs(vy)&&i<x+w+Math.abs(vy)&&j>y-vx&&j<y+d+vx) return false
                if(Math.abs(i-u)<2&&Math.abs(j-v)<2) return false
                if(guest&&Math.abs(i-guest[0])<2&&Math.abs(j-guest[1])<2) return false
            }
        }
        return true
    }""")

    # The same model must use the same world scale at the home office and every gate.
    assert page.evaluate("""()=>{
        const scales=[],paint=drawDirectorBody
        drawDirectorBody=(...args)=>{
            const {a,b}=ctx.getTransform()
            scales.push(Math.hypot(a,b)/camera.scale)
            paint(...args)
        }
        try {
            for(const z of [.72,1.52]) for(const id of [0,1,3,7,9]) {
                const {a,b}=id?forecourt(id):{a:14,b:5}
                focusMap(...iso(a,b),z,false)
                const n=scales.length
                render(state)
                if(n===scales.length) return false
            }
            return scales.every(k=>Math.abs(k-scales[0])<.001)
        } finally { drawDirectorBody=paint }
    }""")


def check_collection(page):
    # The sports cars are independent of the departing limousine. Each bay opens its own works.
    js = page.evaluate
    original = js("serialize(state)")
    # The market has already opened in 2025. Keep all dated stories in the past.
    assert js("year(state)===2025")
    js("()=>{for(const p of state.network.plants) p.earnings=plantCapital(p)/10}")
    for addr in [0, 3, 7, 9]:
        for index, name in enumerate(['Ferrari 488 GTB', 'Lamborghini Revuelto']):
            point = js("""([id,index])=>{
                panels.replaceChildren()
                const {x,y}=sportsBay(state,id,index)
                focusMap(...iso(x,y,.4),2.1,false)
                render(state)
                const b=world.getBoundingClientRect(),[u,v]=iso(x,y,.4)
                return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
            }""", [addr, index])
            page.mouse.move(*point)
            page.wait_for_function("name=>pointer.over?.summary.endsWith(name)", arg=name)
            page.mouse.click(*point)
            panel = page.locator('#win-plant' if addr else '#win-office')
            panel.wait_for(state='visible')
            if addr:
                assert js('siteIndex') == addr
            else:
                assert panel.locator('[data-fold=possessions]').evaluate('el=>el.open')
                assert name in panel.inner_text()

    assert js("""()=>{
        panels.replaceChildren()
        if(!beginVisit(state,1,'buy')) return false
        const v=state.visit
        v.elapsed=v.trip.toCar+v.trip.road*.44
        state=deserialize(serialize(state))
        focusMap(...iso(14.5,2,.4),1.82,false)
        render(state)
        const cars=hits.filter(h=>h.id==='office'&&h.summary.startsWith('Sportwagen'))
        return visitWhere(state).stage==='road'&&state.visit.car===4&&new Set(cars.map(h=>h.summary)).size===2
    }""")
    js("saved=>{state=deserialize(saved);updateUI(true);render(state)}", original)


def check_offers(page):
    # The supplier sells sheet metal. The automaker sells cars, even with its workshop locked.
    js = page.evaluate
    before = js('serialize(state)')
    page.locator('[data-tool=region]').click()
    region = page.locator('#win-region')
    market = page.locator('#win-market')
    assert region.locator('.site-offer').count() == 12
    assert region.locator('.site-offer').evaluate_all("""buttons=>buttons.every(b=>
        b.querySelector('img').naturalWidth && buttonHelp(b) && b.getAttribute('aria-label')
    )""")
    region.locator('[data-map="1"] .site-offer').click()
    assert 'Weißblech' in market.inner_text() and market.locator('[data-action="vendor:1"]').count()
    market.locator('[data-action=returnProduct]').click()
    region.locator('[data-map="7"] .site-offer').click()
    assert 'Autos' in market.locator('.goods-preview').inner_text()
    market.locator('[data-action=returnProduct]').click()
    assert js('serialize(state)') == before

    # Every nameplate has a matching hit area at overview scale, including the shipyard.
    assert js("""()=>state.network.plants.every(p=>{
        const site=siteFor(p)
        const kind=site.product===undefined?products[site.material].material:products[site.product].name
        const model=modelCards.get(modelFor(state,site.product))
        const output=model?kind+' · '+model.maker+' · '+model.model:kind
        showSite(p.id)
        render(state)
        return hits.some(h=>h.nameplate&&h.id==='site:'+p.id&&h.detail===output)
    })""")
    js('leaveTool()')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1450, 'height': 910}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri())
        page.set_default_timeout(7000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js("""setSpeed(0)
              hintBook.off=true
              hideHint()
              state=startShift(state.identity)
              state.money=300000
              state.month=state.network.lastMonth=releaseMonth(2025)
              state.time=state.month*MONTH+3
              refreshMarket(state)
              openIndustries(state)
              advanceNetwork(state,3)
              updateCompanyCar(state)
              state=deserialize(serialize(state))
              updateUI(true)""")
        check_parking(page)
        check_collection(page)
        check_offers(page)

        # No uninvited inspection via the map, a deep link or an old machine button.
        for site in range(1, 13):
            assert js("""id=>{
                panels.replaceChildren()
                showSite(id)
                visitSite(id,0)
                const paint=worksTool
                let visible=false
                worksTool=(s,p,...args)=>{
                    if(p.id===id) visible=true
                    paint(s,p,...args)
                }
                try { render(state) } finally { worksTool=paint }
                const win=document.querySelector('#win-plant')
                networkAction(state,'worksFocus','0',win)
                return !visible && siteTool===-1 && !win.querySelector('[data-action^="worksFocus:"]') &&
                    !win.innerText.includes('Monatliche Kapazität') && win.innerText.includes('Kein Zutritt') &&
                    !hits.some(h=>h.id?.startsWith('site:'+id+':')) &&
                    visitingHands.filter(h=>h.p.id===id).length===2
            }""", site), site

        # A hall behind another hall must still receive the clicks on its cabinet doors during a tour.
        plant = page.locator('#win-plant')
        for site in [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 7]:
            points = js("""id=>{
                panels.replaceChildren()
                rivalAccount(plantAt(state,id)).tourUntil=state.month+tourMonths
                showSite(id)
                render(state)
                const b=world.getBoundingClientRect()
                return worksPlan(sites[id]).stations.map(({index})=>{
                    const h=hits.find(item=>item.id==='site:'+id+':'+index)
                    return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
                })
            }""", site)
            for index, point in enumerate(points):
                page.mouse.click(*point)
                assert js('[siteIndex,siteTool]') == [site, index], (site, index, point, js('pointer.over?.id'))
                assert not plant.locator('[data-action^="worksPause:"]').count()

        # Switch from inspecting the competitor to controlling the same equipment.
        assert not plant.locator('[data-action^="managePlant:"]').count()
        before = js('JSON.stringify(plantAt(state,7).shop)')
        plant.locator('[data-action="shares:51"]').click()
        assert js('JSON.stringify(plantAt(state,7).shop)') == before
        plant.locator('[data-action="worksFocus:3"]').last.click()
        power = plant.locator('[data-action="worksPause:3"]')
        power.click()
        assert js('plantAt(state,7).shop.tools[3].paused')
        assert power.inner_text() == 'Einschalten'
        power.click()
        assert not js('plantAt(state,7).shop.tools[3].paused')
        # A director only runs this plant, and the position survives a save and reload.
        plant.locator('[data-action="managePlant:on"]').click()
        assert js('plantAt(state,7).director && !plantAt(state,6).director')
        js('state=deserialize(serialize(state)); visitSite(7); updateUI(true)')
        resign = plant.locator('[data-action="managePlant:off"]')
        resign.hover()
        page.get_by_role('tooltip').filter(has_text='Gehalt').wait_for()
        resign.click()
        assert not js('!!plantAt(state,7).director')
        assert not errors, errors[:2]
        print(engine.name, 'neighbouring works OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
