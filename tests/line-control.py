"""Production control in the portable game, including a real partial shipment and reload."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_company


def check(engine, width):
    touch = width < 500
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': width, 'height': 780}, locale='de-DE', has_touch=touch)
        page.on('pageerror', lambda e: errors.append(e.stack))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
        found_company(page)
        page.set_default_timeout(6500)
        js = page.evaluate
        js("""()=>{
            setHints('off')
            setSpeed(0)
            panels.replaceChildren()
            const s=state=startShift(null,0,112350)
            s.money=5000
            s.autoBuy=true
            s.job.qty=47
            for(const p of serviceDrives(s)) p.auto=true
            buildDoor(s,6)
            updateUI(true)
        }""")
        desk = page.locator('#win-production')

        def press(node):
            (node.tap if touch else node.click)()

        def action(key):
            press(desk.locator(f'[data-action="lineControl:{key}"]'))

        press(page.locator('#desk-production'))
        press(page.locator('[data-destination=production]'))
        portrait = desk.locator('.title > [data-action="meterPick:toggle"]')
        note = desk.locator('.meter-note')
        assert note.is_visible() and portrait.is_visible()
        assert portrait.get_attribute('aria-expanded') == 'true'
        assert not desk.locator('[data-hint=recall]').count()
        js('updateHints(state,true)')
        assert page.locator('#coach').is_hidden()
        press(portrait)
        assert not note.is_visible() and portrait.get_attribute('aria-expanded') == 'false'
        press(portrait)
        assert note.is_visible() and portrait.get_attribute('aria-expanded') == 'true'
        page.wait_for_function("""()=>{
            const win=document.querySelector('#win-production')
            const edges=win.meterGraph.nodes.flatMap(n=>n.from)
            return edges.length>0&&win.querySelectorAll('.meter-map g path+path').length===edges.length
        }""")
        press(note.locator('[data-action="meterPick:hide"]'))
        assert portrait.is_visible() and note.is_hidden()
        assert portrait.evaluate("""b=>{
            const r=b.firstElementChild.getBoundingClientRect(),box=b.getBoundingClientRect()
            return r.width>=b.clientWidth&&r.height>=b.clientHeight&&box.left>0&&box.right<=innerWidth
        }""")
        if not touch:
            desk.locator('[data-lesson="release/half"]').hover()
        action('tab/loads')
        assert note.is_hidden() and js("state.collection==='full'&&!state.productionMode")
        press(portrait)
        assert note.is_visible() and portrait.get_attribute('aria-expanded') == 'true'
        top = desk.locator('.content').evaluate("c=>{c.scrollTop=94;return c.scrollTop}")
        assert top > 0
        before = js('serialize(state)')
        press(note.locator('[data-action="drumLesson:start"]'))
        assert desk.locator('.lesson.step-1').is_visible()
        for step in range(2, 5):
            press(desk.locator('[data-action="drumLesson:next"]'))
            assert desk.locator(f'.lesson.step-{step}').is_visible()
        assert desk.locator('.control-steps li').count() == 5
        press(desk.locator('[data-action="drumLesson:done"]'))
        assert note.is_visible() and js("state.collection==='full'&&!state.productionMode")
        assert js('serialize(state)') == before
        action('next')
        assert desk.evaluate('w=>w.scenePaused')
        action('pause')
        assert not desk.evaluate('w=>w.scenePaused')
        assert abs(desk.locator('.content').evaluate('c=>c.scrollTop') - top) < 2
        portrait.press('Enter')
        assert note.is_hidden()
        portrait.press('Enter')
        assert note.is_visible()
        assert desk.locator('.control-tabs [aria-selected=true]').get_attribute('data-action') == 'lineControl:tab/loads'

        # Keyboard navigation previews a lesson without changing the rule.
        desk.locator('.control-picks [data-lesson="loads/now"]').press('Tab')
        assert desk.evaluate("w=>w.controlPreview==='loads/half'") and js("state.collection==='full'")
        action('tab/release')
        action('choose/rope')
        drum = desk.locator('[data-field=drum]')
        drum.select_option('pack')
        desk.locator('[data-field=buffer]').select_option('large')
        action('tab/loads')
        assert not drum.count()
        cart = desk.locator('.meter-station').filter(has_text='Teilewagen').last
        press(cart)
        action('local')
        action('override/half')
        assert js("!state.routesPolicy")
        action('close')
        assert js("!state.routesPolicy")
        press(cart)
        action('local')
        action('override/half')
        action('apply')
        action('tab/release')
        assert drum.input_value() == 'pack'
        assert js("state.routesPolicy.cart==='half' && state.reserveSize==='large'")
        for code in js('Object.keys(languageNames)'):
            js('lang=>{setLanguage(lang);updateUI(true)}', code)
            assert desk.locator('.content').evaluate('c=>c.scrollWidth<=c.clientWidth+1'), (code, width)
            assert js("""()=>Object.entries(controlTabs).every(([tab,[,,rules]])=>
                Object.keys(rules).filter(id=>id!=='jit').every(id=>{
                    const examples=Array.from({length:10},(_,i)=>lessonText(tab,id,i,0))
                    return new Set(examples.map(row=>row[1])).size===10&&examples.every(row=>row.every(Boolean)&&
                        row[2]===examples[0][2]&&row[3]===examples[0][3])
                }))"""), code
        js("""()=>{
            setLanguage('de')
            for(let i=0;i<3200&&state.job;i++) {
                tick(state,.1,false)
                if(i===200) state=deserialize(serialize(state))
            }
            updateUI(true)
        }""")
        assert js("state.delivered===47&&dispatchHistory(state).points.reduce((a,b)=>a+b,0)===47")
        history = desk.locator('.course input')
        reading = desk.locator('.shipment-dial > text').text_content()
        assert int(reading) == js('dispatchHistory(state).points.at(-1)')
        # Move off the live hover target before testing the native keyboard controls.
        if not touch:
            page.mouse.move(0, 0)
        history.focus()
        page.keyboard.press('Home')
        assert history.input_value() == '0' and desk.locator('.shipment-dial > text').text_content() == reading
        js('updateUI(true)')
        assert history.evaluate('input=>input===document.activeElement')
        page.keyboard.down('ArrowRight')
        assert js("!keys.has('ArrowRight')")
        page.keyboard.up('ArrowRight')
        assert history.input_value() == '1', (history.input_value(), js('state.drum'))
        page.keyboard.press('End')
        assert history.input_value() == '11', history.get_attribute('aria-valuetext')
        assert js("state.drum==='pack'"), js('state.drum')
        assert js("""()=>{
            // The dispatch book is live. Both analyses close the current half day first.
            const s=state
            for(let i=0;i<5;i++) tick(s,.1,false)
            const g=lineDiagram(s,null,90),v=meterTotals(s,90)
            if(g.finished!==47||Math.round(g.ship.output*g.days/MONTH)!==47||
               !g.flow||g.flow.time!==flowAverage(v,'0:0:total').time) return false
            for(let i=0;i<900&&s.accounts.length;i++) tick(s,.1,false)
            return s.settlements.rows.filter(r=>r.paid&&r.qty===47&&r.line===0).length===1
        }""")
        # Exercise the shared graph at each legitimate founding, including branched inputs.
        assert js("""()=>{
            const w=document.querySelector('#win-production')
            for(const i of Object.keys(startingIndustries).map(Number)) {
                state=startShift(null,i,112350)
                updateUI(true)
                const g=w.meterGraph
                if(g.product!==i||w.querySelectorAll('.meter-station').length!==g.nodes.length||
                   w.querySelectorAll('.meter-station.bottleneck').length!==1) throw Error('recipe '+i+' graph '+g.product)
            }
            const s=state=startShift(null,0,112350)
            arrangeWorkshop(s,0)
            s.feeder.qty=4
            s.stock[0]=6
            s.autoBuy=false
            updateUI(true)
            return true
        }""")
        action('tab/loads')
        index = desk.evaluate("w=>w.meterGraph.nodes.find(n=>n.slot==='blank').at")
        action(f'station/{index}')
        preview = desk.locator('.route-preview').inner_text()
        assert '≥ 10' in preview and '0 / 24' in preview, preview
        assert js("warehouseGoal(state)[3]==='work'")
        action('local')
        action('override/now')
        assert '2 / 24' in desk.locator('.route-preview').inner_text()
        assert js("warehouseGoal(state)[3]==='work'")
        action('apply')
        assert js("warehouseGoal(state)[3]==='fetch'")
        assert not errors, errors[:2]
        print(engine.name, width, 'portrait, arrows, controls and shipping history OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium, 1366)
        check(pw.webkit, 320)
        check(pw.firefox, 360)
