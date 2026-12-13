"""Navigate every research dependency and compare the pinned project on mouse, keyboard and touch."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_workshop, select_language
from outlook import check_goal


game = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 850}, has_touch=True)
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(game, timeout=30000)
        found_workshop(page)
        js = page.evaluate
        js("setHints('off');panels.replaceChildren();updateUI(true)")
        page.locator('#business [data-deal=lab]').click()
        lab = page.locator('#win-lab')
        controls = lab.locator('.lab-tools')
        search = controls.locator('input')
        cards = lab.locator('.lab-stack')
        sheet = lab.locator('.lab-sheet')
        cash = js('state.money')

        def act(root, action):
            return root.locator(f'[data-action="{action}"]')

        def picture(label):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-lab-{label}.png')

        # Use the actual paged register. It must include the process IDs and all later products exactly once.
        ids = []
        while True:
            ids.extend(cards.locator('.tech').evaluate_all("buttons=>buttons.map(b=>+b.dataset.action.split(':')[1])"))
            next_page = act(cards, 'labPage:1')
            if next_page.is_disabled():
                break
            next_page.click()
        assert sorted(ids) == list(range(72)), ids

        # Independently derive both ends of each arrow from the prerequisites the lab enforces.
        assert js("""()=>{
            const root=document.createElement('section')
            const errors=[]
            for(const [id] of techniques.entries()) {
                const expected=techniques.flatMap((_,i)=>requirements(i).includes(id)?[[id,i]]:[])
                expected.unshift(...requirements(id).map(parent=>[parent,id]))
                root.innerHTML=labDetail(state,labBook(id))
                const shown=[...root.querySelectorAll('[data-from][data-to]')].map(e=>[+e.dataset.from,+e.dataset.to])
                if(JSON.stringify(expected)!==JSON.stringify(shown)) errors.push(id)
                const start=root.querySelector('[data-action="research:'+id+'"]')
                if(!start||start.disabled!==!!techIssue(state,id)) errors.push(id)
                const product=techProduct(id)
                if(product!=null&&!root.querySelector('[data-action="catalog:'+product+'"]')) errors.push(id)
            }
            return errors
        }""") == []

        # Hover, keyboard focus and a deliberate pin all show the same project without spending.
        controls.locator('[name=sector]').select_option('road')
        controls.locator('[name=period]').select_option('1950')
        search.fill('Autos')
        car = act(cards, 'labPick:22')
        car.hover()
        assert 'Fahrzeugmontage' in lab.locator('.lab-preview').inner_text()
        page.mouse.move(2, 2)
        car.focus()
        assert 'Fahrzeugmontage' in lab.locator('.lab-preview').inner_text()
        car.press('Enter')
        assert 'Fahrzeugmontage' in sheet.inner_text()
        assert act(sheet, 'research:22').is_disabled()
        assert sheet.locator('.lab-edge.required[data-to]').count() == 2
        assert sheet.locator('.lab-edge.direct').count() >= 1
        assert sheet.locator('.lab-edge.later').count() >= 1
        picture('cars')
        act(sheet, 'labPick:21').click()
        assert 'Motorräder' in sheet.locator('.lab-project').inner_text()
        assert search.input_value() == 'Autos'
        act(sheet, 'labPick:22').click()
        act(sheet, 'catalog:12').first.click()
        assert js("catalogId===12")
        act(page.locator('#win-catalog'), 'returnProduct').first.click()
        assert search.input_value() == 'Autos' and controls.locator('[name=sector]').input_value() == 'road'
        assert controls.locator('[name=period]').input_value() == '1950'
        assert js("$('#win-lab').lab.id===22")
        act(cards, 'labClear').click()
        for key in ('fits', 'goods', 'eco', 'process', 'goal', 'all', 'now'):
            control = act(lab, 'labFilter:' + key)
            control.click()
            assert control.get_attribute('aria-pressed') == 'true'
        assert js("""[...document.querySelectorAll('#win-lab .tech')].every(b=>
            !techIssue(state,+b.dataset.action.split(':')[1]))""")
        assert js("state.money") == cash and js("!state.research && overlay==='Keine' && !speed")
        assert js("[...document.querySelectorAll('#win-lab button')].every(b=>buttonHelp(b))")

        # A tap selects a project on a small screen, including future projects. Search in each locale.
        page.set_viewport_size({'width': 360, 'height': 740})
        act(cards, 'labClear').tap()
        for lang in ('fr', 'es', 'it', 'en', 'ja', 'zh', 'de'):
            select_language(page, lang)
            search.fill(js('tr(products[10].name)'))
            act(cards, 'labPick:20').tap()
            assert sheet.is_visible() and act(sheet, 'research:20').is_disabled()
            assert js("""['.content','.lab-sheet'].every(sel=>{
                const el=$('#win-lab '+sel)
                return el.scrollWidth<=el.clientWidth+1
            })"""), lang
            if lang == 'ja':
                picture('phone')
            act(sheet, 'labList').tap()
            assert search.input_value() == js('tr(products[10].name)')

        # Only the named, priced order starts a project. No click on a requirement may pay for it.
        act(cards, 'labPick:20').tap()
        act(sheet, 'labPick:19').tap()
        assert js('state.money') == cash and js('!state.research')
        act(sheet, 'research:19').tap()
        assert js('state.research.id===19 && state.money===135 && !speed')
        assert act(sheet, 'research:19').is_disabled()
        assert lab.locator('.treeIntro .meter').is_visible()
        check_goal(page)
        assert not errors, errors[:2]
        print(engine.name, 'all 72 research projects, dependencies, pinning and translated touch navigation OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
