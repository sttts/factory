"""Play an interview, office visit and lunch in the packaged browser game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import department, found_company

root = Path(__file__).resolve().parents[1]


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 850}, locale='de-DE')
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        if page.locator('#games.splash[open]').is_visible() and not page.locator('#registry').is_visible():
            page.locator('#newCompany').click()
        director, company = page.locator('#directorName'), page.locator('#companyName')
        assert director.get_attribute('placeholder') == 'z. B. Willi Falz'
        assert company.get_attribute('placeholder') == 'z. B. Falz & Fertig'
        assert not director.input_value() and not company.input_value()
        director.fill('Anna Stahl')
        company.fill('Funk & Co.')
        for value, example in [(1, 'Niet & Nagel'), (9, 'Kern & Kante'), (16, 'Saum & Seide'), (0, 'Falz & Fertig')]:
            page.locator(f'#industries label:has(input[value="{value}"])').click()
            assert company.get_attribute('placeholder') == 'z. B. ' + example
            assert director.input_value() == 'Anna Stahl' and company.input_value() == 'Funk & Co.'
        found_company(page)
        js = page.evaluate

        def click(panel, action):
            target = page.locator(f'#win-{panel} [data-action="{action}"]')
            assert target.evaluate('b=>!!buttonHelp(b)'), action
            target.click()

        def capture(name):
            if '--capture' in sys.argv:
                page.mouse.move(10, 10)
                page.screenshot(path=Path(gettempdir()) / f'factory-satire-{name}.png')

        js("setSpeed(0);panels.replaceChildren();openPanel('office')")
        click('office', 'focusBoss')
        js('panels.replaceChildren()')
        page.wait_for_timeout(200)
        capture('office')

        # Use actual buttons, retaining the original hiring choices.
        js("openPanel('office')")
        click('office', 'panel:reception')
        click('reception', 'panel:hire')
        page.locator('#win-hire [data-fold=spontaneous] > summary').click()
        serial = js('state.applicants[0].serial')
        click('hire', f'askApplicant:{serial}:how')
        click('hire', f'askApplicant:{serial}:why')
        assert page.locator('#win-hire .interview').first.locator('p').count() == 2
        assert page.locator('#win-hire [data-action="hire:0"]').is_enabled()
        capture('interview')
        click('hire', 'reject:0')
        assert not js('state.applicants[0].interview')
        js("panels.replaceChildren();state.presses[0].health=0;openPanel('reception')")
        click('reception', 'advisor')
        assert js('state.advisorMonth===state.month')
        assert 'Dr. Folie' in page.locator('#win-reception').inner_text()
        capture('advisor')
        click('reception', 'panel:canteen')
        capture('menu')
        before = js('state.mood')
        click('canteen', 'dinner:1')
        assert js('state.mood') == before + 5
        assert page.locator('#win-canteen .menu-dish').count() == 0

        # A story in the next edition still belongs to that month after the lunch changes.
        js("""panels.replaceChildren();state=startShift(state.identity);serveDinner(state,0);
            state.time=MONTH;monthEnd(state);state=deserialize(serialize(state));
            recordTalk(state,state.workers[5],state.workers[6],state.time+10,'bench');updateUI(true)""")
        assert 'mit dem Meister reden' in ' '.join(js('chatLines(state.conversations[0])'))
        capture('follow')
        js("""panels.replaceChildren();state.time+=MONTH;monthEnd(state);openPanel('paper')""")
        click('paper', 'older')
        assert 'die Küche um zwölf' in page.locator('#win-paper').inner_text()
        capture('paper')
        assert not page.locator('#win-paper [data-action^="listen:"]').count()
        click('paper', 'close')
        department(page, 'paper', 'staffLetter')
        assert js('issue===1')
        assert page.locator('#win-paper [data-letter="1"]').evaluate("""e=>{
          const r=e.getBoundingClientRect(),p=e.closest('.content').getBoundingClientRect()
          return r.top>=p.top-1 && r.bottom<=p.bottom+1
        }""")

        # A late delivery has specific witnesses, a letter and an actionable follow-up.
        js("""panels.replaceChildren();state=startShift(state.identity);serveDinner(state,0);
              state.purchase.arrives+=1
              for(let i=0;i<60*20;i++) tick(state)
              updateUI(true)""")
        assert 'Laster kam zu spät' in ' '.join(js('chatLines(state.conversations[0])'))
        capture('late-lunch')
        js("""panels.replaceChildren();state.time=MONTH;monthEnd(state);state=deserialize(serialize(state));
              recordTalk(state,employee(state,6),employee(state,5),state.time+10,'door');updateUI(true)""")
        assert js("state.conversations[0].topic==='gateLetter'")
        department(page, 'paper', 'staffLetter')
        assert 'Der Lkw hatte Verspätung' in page.locator('#win-paper').inner_text()
        capture('gate-letter')
        js("panels.replaceChildren();personIndex=5;openPanel('worker')")
        click('worker', 'interview:work')
        assert 'Küchenschluss' in page.locator('#win-worker .feedback').inner_text()
        click('worker', 'interview:idea')
        assert 'Versetzen Sie die Pausen' in page.locator('#win-worker .feedback').inner_text()
        click('worker', 'panel:shift')
        click('shift', 'talks')
        js("panels.replaceChildren();openPanel('worker')")
        click('worker', 'interview:work')
        assert 'Teller kommt warm' in page.locator('#win-worker').inner_text()
        capture('warm-plate')

        # Inspect the compact layout and the actual translated DOM, including a past newspaper.
        page.set_viewport_size({'width': 390, 'height': 844})
        js("panels.replaceChildren();state=startShift(state.identity);setSpeed(0)")
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            js(f"panels.replaceChildren();setLanguage('{lang}');visitSite(3);updateUI(true)")
            assert js("""()=>{
              const text=document.getElementById('win-plant').innerText
              return [siteAt(state,3).name,siteAt(state,3).owner,siteAt(state,3).greeting,declinedAppointment(3,state)].every(t=>text.includes(tr(t)))
            }"""), lang
            for name in ['reception', 'canteen', 'hire', 'paper']:
                js(f"panels.replaceChildren();setLanguage('{lang}');openPanel('{name}');updateUI(true)")
                content = page.locator(f'#win-{name} .content')
                assert 'undefined' not in content.inner_text(), (lang, name)
                assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (lang, name)
                assert content.evaluate('el=>[...el.querySelectorAll("button")].every(b=>buttonHelp(b))'), (lang, name)
                if name == 'canteen':
                    assert js("document.getElementById('win-canteen').innerText.includes(tr(asides.dish2))"), lang
                    if lang == 'ja':
                        capture('mobile')
        # A signed letter follows the new hire to the personnel file, including the answers actually heard.
        js("panels.replaceChildren();openPanel('hire')")
        page.locator('#win-hire [data-fold=spontaneous] > summary').click()
        serial = js('state.applicants[0].serial')
        click('hire', f'askApplicant:{serial}:how')
        click('hire', 'hire:0')
        js(f'panels.replaceChildren();state=deserialize(serialize(state));personIndex=state.workers.findIndex(w=>w.serial==={serial})')
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            js(f"panels.replaceChildren();setLanguage('{lang}');openPanel('worker');updateUI(true)")
            dossier = page.locator('#win-worker .dossier')
            dossier.locator('summary').click()
            assert dossier.evaluate("""el=>{
              const w=state.workers.find(a=>a.serial===personSerial)
              const id=w.application.story
              return [w.name,asides.record,asides['letter'+id],asides['how'+id]].every(t=>el.innerText.includes(tr(t))) &&
                !el.innerText.includes(tr(asides['why'+id])) && el.scrollWidth<=el.clientWidth+1
            }"""), lang
            if lang == 'de':
                capture('dossier')
        assert not errors, errors
        print(engine.name, 'interviews, advice, staff dinner, compact layout and language switches OK')


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
