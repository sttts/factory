"""Exercise audit decisions and the factory map from the player's desk."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1400, 'height': 850}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')).as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        audit = page.locator('#win-audit')
        views = page.locator('#win-overlays')

        def click(panel, action):
            panel.locator(f'[data-action="{action}"]').click()

        def confirm_build():
            page.locator('#planner [data-edit=order]').click()
            assert js("!floorPlan && state.remodel.until>state.time")
            js("state.time=state.remodel.until;finishWork(state);updateUI(true)")

        def cancel_exhaust():
            page.locator('#cancelBuild').click()
            page.locator('#planner [data-edit=discard]').click()
            assert js("!floorPlan && !building")

        def capture(panel, name):
            if '--capture' in sys.argv:
                page.mouse.move(10, 10)
                panel.screenshot(path=Path(gettempdir()) / f'factory-inspection-{name}.png')

        # Fill a gap rather than buying an unnecessary new line of fence.
        js("""setSpeed(0);state=startShift(state.identity);state.money=3000;
            addBuilding(state,footprint('fence',7,11,0))
            addBuilding(state,footprint('fence',9,11,0))
            audit(state,'Gewerbeaufsicht');updateUI(true)""")
        assert js('safetyFence(state).cells.length===1 && safetyFence(state).cells[0].x===8')

        # The inspector can move aside but still needs an answer.
        title = audit.locator('.title').bounding_box()
        page.mouse.move(title['x'] + 52, title['y'] + 12)
        page.mouse.down()
        page.mouse.move(10, 8, steps=3)
        page.mouse.up()
        assert js('decisionDesk.offsetLeft===0 && decisionDesk.offsetTop===0')
        page.keyboard.press('Escape')
        assert audit.is_visible() and 'Frist annehmen' in audit.inner_text()
        assert audit.locator('.primary-action').get_attribute('data-action') == 'inspection:fence'
        assert audit.locator('[data-action="inspection:accept"]').get_attribute('data-intent') == 'accept'
        capture(audit, 'citation')
        click(audit, 'inspection:fence')
        assert js("protection(worksite())===3 && state.money===3000-2*buildables.fence[1]")
        confirm_build()
        assert js('protection(state)===3 && state.money===3000-3*buildables.fence[1]')
        assert js('state.checks[0].answered && !pendingInspection(state) && !decisionDesk.open')

        # Accept a deadline without paying, then use the optional report to take action.
        js("state.presses[0].health=18;audit(state,'Qualitätsaudit');updateUI(true)")
        before = js('state.money')
        click(audit, 'inspection:accept')
        assert js('!pendingInspection(state) && !decisionDesk.open') and js('state.money') == before
        js("openPanel('audit')")
        capture(audit, 'report')
        click(audit, 'inspection:service0')
        assert js('state.presses[0].service>0') and js('state.money') == before - 12
        click(audit, 'close')

        # Reopen dated notes after a save. Navigation in a report must lead to the relevant machine.
        js("state=deserialize(serialize(state));openPanel('audit')")
        history = audit.locator('details[data-fold=inspections]')
        history.locator('summary').click()
        assert 'Frist bestätigt' in history.inner_text() and 'Nachbesserung bestätigt' in history.inner_text()
        assert 'Norma Maß' in history.inner_text() and 'Ernst Recht' in history.inner_text()
        history.scroll_into_view_if_needed()
        capture(audit, 'log')
        click(history, 'panel:press0')
        assert page.locator('#win-press0').is_visible()
        js("panels.replaceChildren()")

        # A summons must leave an open report in place, even behind another window.
        js("""()=>{
            state=startShift(state.identity)
            openPanel('audit')
            openPanel('bank')
            window.priorDesk=[...panels.children]
            audit(state,'Gewerbeaufsicht')
            updateUI(true)
        }""")
        assert js("decisionDesk.open && priorDesk.every((w,i)=>w===panels.children[i])")
        assert audit.is_visible() and page.locator('#win-bank').is_visible()
        click(page.locator('#decisionDesk'), 'inspection:accept')
        assert js("!decisionDesk.open && priorDesk.every((w,i)=>w===panels.children[i])")
        assert audit.locator('[data-action="inspection:accept"]').count() == 0

        # A mandatory popup must not dismiss a palette or consume its suspended desktop.
        js("state.presses[0].health=18;openTool('machines');audit(state,'Qualitätsaudit');updateUI(true)")
        assert js("decisionDesk.open && floorPlan.category==='machines' && !$('#catalogue').hidden")
        click(page.locator('#decisionDesk'), 'inspection:accept')
        assert js("!decisionDesk.open && floorPlan.category==='machines' && !$('#catalogue').hidden")
        page.keyboard.press('Escape')
        assert js("priorDesk.every((w,i)=>w===panels.children[i])")
        js("panels.replaceChildren()")

        # The map remains interactive while comparing layers and locating the marked area.
        js("state=startShift(state.identity);state.money=3000;overlay='Keine';updateUI(true)")
        page.locator('[data-tool=overlays]').click()
        assert not views.is_visible()
        page.locator('[data-layer=traffic]').click()
        assert js("overlay==='Verkehr' && !toolView")
        page.locator('[data-layer-details]').click()
        capture(views, 'map')
        assert views.locator('[data-intent=filter][aria-pressed=true]').get_attribute('data-action') == 'overlay:Verkehr'
        assert views.locator('[data-action="inspection:show"]').get_attribute('data-intent') == 'view'
        assert views.locator('[data-action="inspection:door"]').get_attribute('data-intent') != 'view'
        click(views, 'inspection:door')
        assert js("!state.doors.has(6) && worksite().doors.has(6) && state.money===3000")
        confirm_build()
        assert js("overlay==='Verkehr' && state.doors.has(6) && state.money===3000-DOOR_COST")
        click(views, 'overlay:Wartung')
        click(views, 'inspection:service1')
        assert js("overlay==='Wartung' && state.presses[1].service>0")
        click(views, 'overlay:Gefahren')
        click(views, 'inspection:area')
        assert js("toolView.layer==='Gefahren' && building==='fence' && worksite().rot===0") and not views.is_visible()

        # A manual fix must work directly at the highlighted location.
        points = js("""()=>{
            render(state)
            const r=world.getBoundingClientRect()
            return [5,7].map(x=>{
                const [u,v]=iso(x+.5,11.5)
                return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
            })
        }""")
        page.mouse.move(*points[0])
        page.mouse.down()
        page.mouse.move(*points[1], steps=5)
        page.mouse.up()
        assert js("protection(worksite())===3 && !protection(state)")
        confirm_build()
        assert js("protection(state)===3")
        assert views.is_visible() and js("overlay==='Gefahren'")
        js("state.presses[0].speed=1.6;updateUI(true)")
        click(views, 'overlay:Hitze')
        click(views, 'inspection:slow')
        assert js("state.presses[0].speed===1")
        click(views, 'overlay:Abluft')
        click(views, 'inspection:show')
        assert views.is_visible() and js("overlay==='Abluft'")
        assert views.locator('[aria-pressed=true][data-action="overlay:Abluft"]').count() == 1
        click(views, 'close')

        # Two simultaneous inspections require separate answers. The report retains both deadlines.
        js("""state.month=500;state.water.last.pumped=8;state.water.level=10;state.water.well=true
            state.fumes=26;audit(state,'Wasserbehörde');audit(state,'Umweltamt');updateUI(true)""")
        click(audit, 'inspection:water')
        assert audit.locator('.inspection-preview .waterGauge').is_visible()
        assert js("decisionDesk.open && pendingInspection(state).authority==='Wasserbehörde' && state.water.well")
        click(audit, 'inspection:water')
        assert not audit.locator('.inspection-preview').count()
        click(audit, 'inspection:well')
        assert js("!state.water.well && pendingInspection(state).authority==='Umweltamt'")
        click(audit, 'inspection:trace')
        assert audit.locator('.inspection-preview').is_visible()
        assert js("decisionDesk.open && pendingInspection(state).authority==='Umweltamt' && !building")
        click(audit, 'inspection:fan')
        assert js("!pendingInspection(state) && state.checks.length===2 && building==='fan'")
        cancel_exhaust()
        js("openPanel('audit')")
        assert audit.locator('.finding.urgent').count() == 2
        assert 'Brunnen aus' in audit.inner_text()
        click(audit, 'inspection:water')
        assert page.locator('#win-water').is_visible()

        # An inspection of a past tax return settles the bill without asking for an impossible repair.
        js("""panels.replaceChildren();state=startShift(state.identity);state.taxes=[{year:1949,hidden:12,declared:0}]
            openPanel('audit')""")
        click(audit, 'inspection:tax')
        assert page.locator('#win-tax').is_visible()
        before = js('state.money')
        js("audit(state,'Finanzamt');updateUI(true)")
        assert js('!pendingInspection(state) && !decisionDesk.open') and js('state.money') == before - 24

        # Production, the portrait and both remedies must agree about the same two workplaces.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.skills.push(1,2)
            s.product=2
            s.job=labelOrder(s,{...s.contracts[2],since:s.time})
            s.stock[2]=120
            s.presses[1].speed=1.6
            s.money=1000

            // Catch the first hot production run before a full output buffer lets the press cool.
            s.feeder={product:2,qty:feederTarget(s)}
            buildDoor(s,6)
            for(let i=0;i<60*motionSeconds(MONTH);i++) {
              tick(s,step/secondsPerDay)
              if(workerAir(s,s.workers[0])[0]>=coughLevel&&workerAir(s,s.workers[1])[1]>=sweatLevel) break
            }
            focusInspection(s,'Abluft')
            render(s)
            personIndex=0
            openPanel('worker')
        }""")
        worker = page.locator('#win-worker')
        assert js("hits.find(h=>h.id==='worker:0').detail.includes('Hustet')")
        assert 'Smog' in worker.inner_text()

        # Personal exposure includes the worker's local reading and a direct link to its existing view.
        click(worker, 'interview:mood')
        assert js("document.querySelector('#win-worker').reply.observation === 'climate'")
        smog = js("smogPercent(workerAir(state,state.workers[0])[0])+' %'")
        assert smog in worker.locator('.worker-answer blockquote').inner_text()
        click(worker, 'overlay:Abluft')
        assert 'Dichtester Smog' in views.inner_text()
        assert js("overlay==='Abluft' && layers.has('smog')")
        capture(views, 'smog')
        click(views, 'close')
        js("personIndex=1;openPanel('worker')")
        assert 'Schwitzt' in worker.inner_text()
        click(worker, 'interview:mood')
        assert js("document.querySelector('#win-worker').reply.observation === 'climate'")
        heat = js("degrees(workerAir(state,state.workers[1])[1])+' °C'")
        assert heat in worker.locator('.feedback').inner_text()
        click(worker, 'overlay:Hitze')
        assert '°C' in views.inner_text() and js("overlay==='Hitze' && layers.has('hot-air')")
        capture(views, 'heat')
        click(views, 'inspection:slow')
        click(views, 'inspection:fan')
        assert js("building==='fan' && state.presses[1].speed===1")
        cancel_exhaust()
        js("overlay='Keine';updateUI(true)")

        # Insufficient funds must never trap the player. Check narrow layouts in every language.
        page.set_viewport_size({'width': 360, 'height': 740})
        for language in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, language)
            js("""panels.replaceChildren();state=startShift(state.identity);state.money=0
                audit(state,'Gewerbeaufsicht');updateUI(true)""")
            assert audit.locator('[data-action="inspection:fence"]').is_disabled()
            assert audit.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth')
            click(audit, 'inspection:accept')
            js("openPanel('audit')")
            audit.locator('[data-fold=inspections] summary').click()
            audit.locator('[data-fold=findings] summary').click()
            assert audit.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth')
            assert js("""Object.values(observationRules).every(rules=>Object.values(rules).every(([route])=>titles[route]))""")
            click(audit, 'close')
            js("overlay='Keine';openPanel('overlays')")
            assert views.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert not errors, errors[:2]
        print(engine.name, 'inspection OK')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        check(playwright.chromium)
        if '--all' in sys.argv:
            check(playwright.firefox)
            check(playwright.webkit)
