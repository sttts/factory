"""Exercise career choices, a takeover, a director's first decision and the original workshop."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(engine, width, height):
    with engine.launch() as browser:
        mobile = width < 800
        page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def open_item(selector):
            control = page.locator(selector).first
            if mobile:
                control.tap()
            else:
                control.click()
            assert not errors, errors[:2]

        def capture(tag, scope='body'):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(7, 7)
                page.locator(scope).screenshot(path=Path(gettempdir()) / f'factory-rise-{width}-{tag}.png')

        def act(panel, action):
            selector = f'#win-{panel} [data-action="{action}"]:visible'
            assert page.locator(selector).first.evaluate('b=>!!buttonHelp(b)'), action
            open_item(selector)

        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity)
            updateUI(true)
        }""")
        open_item('#guide')
        open_item('#deskMenu [data-destination=guide]')
        act('guide', 'panel:career')
        assert not page.locator('#win-career [data-fold=all-goals], #win-career [data-goal=brand]').count()
        assert page.locator('#win-career .goal-card[aria-current]').get_attribute('data-goal') == 'layout'
        open_item('header [data-panel=market]')
        open_item('#deskMenu [data-destination=catalog]')
        assert not js('!!state.houseMark')
        act('catalog', 'imprint:0')
        assert js("state.houseMark.product===0 && state.money===foundingCash && !state.achievements?.brand")
        js("""()=>{
            const s=state
            panels.replaceChildren()
            s.money=100000
            grantTechnology(s,9)
            buildDoor(s,6)
            if(!addBuilding(s,remedySite(s,'conveyor','pack',[9,7]).cells[0])) throw Error('conveyor')
            for(let i=0;i<60*360&&!s.deliveries;i++) tick(s)
            if(!s.achievements?.automatic||!s.achievements.brand) throw Error('incomplete shipment')
            showSite(1)
            visitSite(1)
            updateUI(true)
        }""")
        act('plant', 'shares:25')
        assert js("state.achievements.stake.shares===25 && !plantAt(state,1).owned")
        act('plant', 'shares:26')
        assert js("state.achievements.control.shares===51 && !plantAt(state,1).director")
        act('plant', 'managePlant:on')
        js("""()=>{
            const s=state
            s.month++
            s.time=s.month*MONTH
            refreshMarket(s)
            publish(s)
            advanceNetwork(s,step)
            updateUI(true)
        }""")
        assert js("plantAt(state,1).firstDecision.qty>0")
        assert page.locator('.first-decision').count() == 1
        capture('plant', '#win-plant')
        act('plant', 'managePlant:off')
        assert js("!plantAt(state,1).director && !!state.achievements.director")
        js("""()=>{
            const s=state
            panels.replaceChildren()
            for(let i=2;i<=magnateGoal;i++) tradeShares(s,plantAt(s,i),51)
            recordSales(s,0,5000)
            state=deserialize(serialize(s))
            updateUI(true)
            render(state)
        }""")
        open_item('#guide')
        open_item('#deskMenu [data-destination=guide]')
        assert js("state.guideTarget.key==='record' && !state.ambition && careerDone(state,'chapter5')")
        assert page.locator('#win-guide .guide-head').get_attribute('data-score') == '7 / 7'
        capture('guide', '#win-guide')
        open_item('#win-guide [data-fold=guide-stages] > summary')
        pinned = js('JSON.stringify(state.guideTarget)')
        act('guide', 'guideStep:4')
        assert js('JSON.stringify(state.guideTarget)') == pinned
        act('guide', 'volumes:0')
        assert 'Vorsprung' in page.locator('#win-volumes').inner_text()
        capture('volumes', '#win-volumes')
        js("panels.replaceChildren();openPanel('office');updateUI(true)")
        capture('office', '#win-office')
        act('office', 'panel:career')
        career = page.locator('#win-career')
        assert not career.locator('.goal-list').count()
        assert career.locator('[aria-selected=true]').get_attribute('id') == 'chapter-4'
        open_item('#win-career [data-fold=career-more] > summary')
        assert '7 / 7' in career.inner_text()
        open_item('#win-career [data-fold=memories] > summary')
        assert career.locator('.keepsakes details').count() >= 9
        for key in ('brand', 'automatic', 'stake', 'control', 'director', 'magnate', 'chapter5'):
            assert career.locator(f'[data-fold="keepsake-{key}"]').count() == 1, key
        open_item('#win-career [data-fold="keepsake-brand"] summary')
        assert 'Tomatissimo 50' in career.inner_text()
        career.locator('[data-fold="keepsake-brand"]').evaluate("e=>e.scrollIntoView({block:'center'})")
        capture('certificate', '#win-career')
        for lang in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, lang)
            assert js("""()=>{
                const e=$('#win-career .content'),title=$('#win-career .title')
                return title.scrollWidth<=title.clientWidth+1&&title.offsetHeight===(innerWidth<800?44:36)
                    &&e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('button')].every(b=>buttonHelp(b))
                    &&e.querySelector('[data-fold="keepsake-brand"]').open
            }"""), (width, lang)
        act('career', 'locate:0')
        assert career.is_visible() and js("!!$('#win-career [data-fold=keepsake-brand]').open")
        act('career', 'panel:table0')
        assert page.locator('#win-table0 [data-action=relocate]').is_enabled()
        js("""()=>{
            panels.replaceChildren()
            const o=state.fittings[0]
            focusMap(...iso(o.x+2,o.y+2,officePlan.level),2.55,false)
            updateUI(true)
            render(state)
        }""")
        page.wait_for_function('paymentCanvas.hidden')
        capture('wall')
        point = js("""()=>{
            const h=hits.find(x=>x.id==='career')
            const u=h.u+h.w/2,v=h.v+h.h/2
            if(mapHit(u,v)?.id!=='career') throw Error('Blocked frame '+mapHit(u,v)?.id)
            const b=world.getBoundingClientRect()
            return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
        }""")
        if mobile:
            page.touchscreen.tap(*point)
        else:
            page.mouse.click(*point)
        career.wait_for()
        assert not errors, errors[:2]
        print(engine.name, width, 'career, director, lead, seven languages, workshop and keepsakes OK')


with sync_playwright() as pw:
    play(pw.chromium, 1366, 800)
    play(pw.chromium, 390, 844)
    if '--all' in sys.argv:
        play(pw.webkit, 390, 844)
        play(pw.firefox, 1366, 800)
