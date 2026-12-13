"""Listen in on two colleagues, revisit their exchange and ask a direct question."""
from pathlib import Path
from tempfile import gettempdir
import sys

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check_roster(page):
    js = page.evaluate

    # Use the same individual morale as the shop floor without adding height to the staff list.
    js("""setSpeed(0);state=startShift(state.identity);panels.replaceChildren()
          state.mood=63;state.smoking='Verbot';updateUI(true)""")
    page.locator('header [data-panel=crew]').click()
    roster = page.locator('#win-crew')
    assert 'Unzufrieden' in roster.locator('.staff-warning').inner_text()
    smoker = roster.locator('.row:has([data-action="worker:0"]) [role=meter]')
    assert smoker.get_attribute('aria-valuenow') == '41'
    assert roster.locator('.staff-portrait [role=meter]').count() == js('state.workers.length')
    assert smoker.evaluate("""bar=>{
        const row=bar.closest('.row'), photo=row.querySelector('img')
        const height=row.offsetHeight, box=bar.getBoundingClientRect()
        bar.style.display='none'
        const plain=row.offsetHeight
        bar.style.removeProperty('display')
        return height===plain && box.bottom<=photo.getBoundingClientRect().top &&
            bar.classList.contains('bad') && bar.querySelector('i').style.width==='41%'
    }""")

    # Up to five earned stars end at the same right edge after a live update and sort.
    js("state.mood=100;state.workers[1].ability=5;updateUI(true)")
    assert roster.locator('[data-action="staffSort:Können"]').is_hidden()
    roster.locator('[data-fold=staff-filters] > summary').tap()
    roster.locator('[data-action="staffSort:Können"]').tap()
    stars = roster.locator('.staff-stars')
    assert stars.first.get_attribute('title') == 'Fähigkeit 5/5'
    assert stars.first.locator('svg').count() == 5
    assert stars.nth(1).locator('svg').count() == 2

    # The first row after sorting refers to the same worker by serial, even on touch.
    stars.first.tap()
    assert js('personSerial===state.workers[1].serial')
    assert page.locator('#win-worker .dossier .staff-stars svg').count() == 5
    page.locator('#win-worker [data-action=close]').tap()
    assert stars.evaluate_all("""list=>list.every(el=>
        Math.abs(el.getBoundingClientRect().right-list[0].getBoundingClientRect().right)<1)
    """)
    assert smoker.get_attribute('aria-valuenow') == '78'
    assert smoker.evaluate("bar=>bar.classList.contains('good') && bar.parentElement.title==='Stimmung 78 % · Raucher'")

    # Keep traits in the tooltip and dossier. Sort by individual morale.
    js("state.workers[1].sick=1;state.workers[3].training=1;updateUI(true)")
    roster.locator('[data-action="staffSort:Zufriedenheit"]').tap()
    values = roster.get_by_role('meter').evaluate_all("bars=>bars.map(b=>Number(b.ariaValueNow))")
    assert values == sorted(values) and values[0] == 78 and values[-1] == 100
    assert 'Raucher' not in roster.inner_text()
    assert 'Krankgeschrieben' in roster.inner_text() and 'Im Lehrgang' in roster.inner_text()
    roster.locator('[data-action="worker:0"]').tap()
    assert 'Raucher' in page.locator('#win-worker .dossier').inner_text()
    page.locator('#win-worker [data-action=close]').tap()
    roster.locator('[data-action="staffSort:Eintritt"]').tap()

    # Applicants have their own files. Returning leaves the letter, pay and offer untouched.
    roster.locator('[data-action="panel:hire"]').tap()
    inbox = page.locator('#win-hire')
    applicant = inbox.locator('.letter .staff-stars').last
    js("Object.assign(state.applicants.at(-1),{job:'Forschung',ability:3});updateUI(true)")
    assert '36 %' in applicant.evaluate('el=>buttonHelp(el)')
    before = js('serialize(state)')
    applicant.tap()
    assert js('state.applicants.at(-1).name') in inbox.locator('.dossier').inner_text()
    inbox.locator('[data-action=fileBack]').tap()
    assert applicant.evaluate('el=>el===document.activeElement')
    assert js('serialize(state)') == before
    inbox.locator('[data-action=close]').tap()

    # The file gives touch users the same progress and previews a change of trade.
    js("""state=startShift(state.identity)
          for(let i=0;i<27;i++) { state.month++;labourMonth(state) }
          updateUI(true)""")
    lotte = roster.locator('.row:has([data-action="worker:4"])')
    rating = lotte.locator('.staff-stars')
    assert rating.locator('svg').count() == 3
    rating.tap()
    file = page.locator('#win-worker')
    assert '9 Monate bis zum nächsten Stern' in file.locator('.dossier').inner_text()
    switch = file.locator('[data-action="assign:Lager"]')
    assert '2 ★' in switch.inner_text()
    switch.tap()
    assert 'Lager' in file.locator('.job-skill').inner_text()
    assert '0 Monate' in file.locator('.job-skill').inner_text()
    file.locator('[data-action="assign:Verpackung"]').tap()
    assert '9 Monate bis zum nächsten Stern' in file.locator('.dossier').inner_text()
    file.locator('[data-action=close]').tap()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 820}, locale='de-DE', has_touch=True)
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        panel = page.locator('#win-chats')

        def tap_bubble():
            point = js("""() => {
                const h=hits.findLast(h=>h.id.startsWith('chat:')), r=world.getBoundingClientRect()
                return [r.x+camera.x+(h.u+h.w/2)*camera.scale,r.y+camera.y+(h.v+h.h/2)*camera.scale]
            }""")
            page.touchscreen.tap(*point)
            panel.wait_for()

        check_roster(page)

        # The bubble must remain clickable on the map in the middle of the opening traffic jam.
        js("""setSpeed(0);state=startShift(state.identity);panels.replaceChildren();
              for(let i=0;i<60*11;i++)tick(state);render(state);updateUI(true)""")
        before = js('serialize(state)')
        tap_bubble()
        words = panel.locator('.chat-line span')
        assert words.count() == 10 and 'Kaffee' in panel.inner_text()
        assert 'Willi Krause' in panel.inner_text() and 'Emil Koch' in panel.inner_text()
        assert js('serialize(state)') == before
        early = words.all_text_contents()

        # The panel remains on the selected scene through another meeting and a change of language.
        js("""for(let i=0;i<60*55;i++)tick(state);render(state);updateUI(true)""")
        assert words.all_text_contents() == early and js('state.conversations.length>1')
        page.set_viewport_size({'width': 320, 'height': 480})
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert (words.all_text_contents() == early) == (lang == 'de')
            assert panel.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), lang
            assert panel.evaluate("e=>[...e.querySelectorAll('button')].every(b=>buttonHelp(b))")
        panel.locator('[data-action="listen:2"]').tap()
        assert words.all_text_contents() != early
        panel.locator('[data-action="listen:1"]').tap()
        assert words.all_text_contents() == early

        # A frustrated worker is frank in private but wary of the director.
        page.set_viewport_size({'width': 390, 'height': 844})
        js("""panels.replaceChildren();state=startShift(state.identity);
              state.wage=75;state.mood=30;state.hours=12;buildDoor(state,6);
              for(let i=0;i<60*13;i++)tick(state);render(state);updateUI(true)""")
        tap_bubble()
        assert 'kündige' in panel.inner_text() and panel.locator('.chat-person.bad').count() == 2
        panel.locator('[data-action="staffFile:6"]').tap()
        assert 'Emil Koch' in page.locator('#win-worker .dossier').inner_text()
        page.locator('#win-worker [data-action=close]').tap()
        assert panel.is_visible()
        panel.locator('[data-action="worker:6"]').tap()
        assert 'Emil Koch' in page.locator('#win-worker .dossier').inner_text()
        company = page.locator('#win-worker [data-action="interview:company"]')
        company.tap()
        page.locator('#win-worker blockquote', has_text='direkt vor mir').wait_for()
        assert company.inner_text() == 'Und sonst?'
        company.tap()
        page.locator('#win-worker blockquote', has_text='Bleistift').wait_for()
        page.locator('#win-worker [data-action="listen:1"]').tap()
        assert 'kündige' in panel.inner_text()
        js("panels.replaceChildren();state=deserialize(serialize(state));openPanel('crew')")
        page.locator('#win-crew [data-action="listen:1"]').tap()
        assert 'kündige' in panel.inner_text()
        # A repair keeps the first speaker even when the pair swap sides after a reload.
        js("""panels.replaceChildren();state=startShift(state.identity);setSpeed(0)
              const a=employee(state,5),b=employee(state,6)
              a.name='Konstantin Kupferschläger';b.name='Maximilian Walzenschmidt'
              const first=recordTalk(state,a,b,12,'door')
              if(first.topic!=='press') throw Error(first.topic)
              state.presses[0].health=100
              state=deserialize(serialize(state))
              const fixed=recordTalk(state,employee(state,6),employee(state,5),15,'door')
              if(fixed.topic!=='steadyBeat') throw Error(fixed.topic)
              listen(fixed.id);updateUI(true)""")
        for width, height in [(1280, 850), (768, 1024), (390, 844)]:
            page.set_viewport_size({'width': width, 'height': height})
            for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
                select_language(page, lang)
                assert words.all_text_contents() == js("shopScenes.get('steadyBeat').map(tr)"), (lang, width)
                assert panel.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (lang, width)
                assert panel.locator('.chat-line').first.inner_text().startswith('Maximilian')
                if '--capture' in sys.argv and (width, lang) in [(1280, 'de'), (768, 'ja'), (390, 'zh')]:
                    page.screenshot(path=Path(gettempdir()) / f'factory-workshop-{width}-{lang}.png')
                panel.locator('[data-action="listen:1"]').tap()
                assert panel.locator('.chat-line').first.inner_text().startswith('Maximilian')
                panel.locator('[data-action="listen:2"]').tap()
        # A packing suggestion is useful only when an idle press can form a new production line.
        js("""panels.replaceChildren();state=startShift(state.identity);setHints('off');
              state.money=300;installBuilding(state,footprint('press',1,1,0));
              personIndex=3;openPanel('worker');updateUI(true)""")
        feedback = page.locator('#win-worker .feedback')
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, lang)
            feedback.locator('[data-action="interview:work"]').tap()
            follow = feedback.locator('[data-action="interview:idea"]')
            assert follow.inner_text() == js("tr('Was schlägst du vor?')")
            assert 'primary-action' in follow.get_attribute('class')
            follow.tap()
            assert feedback.locator('blockquote').all_text_contents() == js("""[
                tr('„'+concerns.bench.text+'“'),tr('„'+concerns.bench.advice+'“')]"""), lang
            assert feedback.evaluate("""e=>e.scrollWidth<=e.clientWidth+1&&
                [...e.querySelectorAll('button')].every(b=>buttonHelp(b))"""), lang
            plan = feedback.locator('[data-action="blueprint:bench"]')
            assert plan.inner_text() == js("tr('Packtisch planen')")
            assert plan.evaluate("""b=>{
                const a=b.closest('.content').getBoundingClientRect(), r=b.getBoundingClientRect()
                return r.top>=a.top-1 && r.bottom<=a.bottom+1 && b.classList.contains('primary-action')
            }"""), lang
        plan.tap()
        assert js("!!floorPlan && building==='bench' && !floorPlan.history.length")
        assert not errors, errors[:2]
        print(engine.name, 'shop conversations OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium)
        if '--all' in sys.argv:
            check(pw.webkit)
            check(pw.firefox)
