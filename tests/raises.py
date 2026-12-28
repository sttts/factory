"""Use the packed personnel file to preview, cancel and confirm a raise at both roster sizes."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import department, found_company, press

root = Path(__file__).resolve().parents[1]


def check_conversation_raise(page, width):
    touch = width < 500
    page.set_viewport_size({'width': width, 'height': 820})
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,0,112350)
        s.month=8
        s.time=MONTH*s.month+6
        const w=s.workers[0]
        Object.assign(w,{name:'Käthe Glanz',wage:3,ability:5})
        openPanel('press0')
        updateUI(true)
    }""")
    machine = page.locator('#win-press0')
    press(machine.locator('[data-action="stationTab:staff"]'), touch=touch)
    press(machine.locator('[data-action="stationTalk:0"]'), touch=touch)
    talk = page.locator('#win-workerTalk')
    open_file = talk.locator('.content > [data-action="staffFile:0"]')
    raise_pay = talk.locator('[data-action="staffFile:0:pay"]')
    press(talk.locator('[data-action="interview:mood"]'), touch=touch)
    answer = talk.locator('.worker-answer').inner_text()
    assert '3,00' in answer and '4,50' in answer
    assert not talk.locator('.worker-answer [data-action="panel:pay"]').count()
    assert raise_pay.inner_text() == 'Gehaltserhöhung'
    assert raise_pay.evaluate('el=>el.dataset.intent==="view"&&!!buttonHelp(el)')
    assert open_file.evaluate('el=>el.dataset.intent') == 'view'
    language_choice = js('languageChoice')
    if touch:
        page.set_viewport_size({'width': 320, 'height': 820})
    for language in js('Object.keys(languageNames)'):
        js("code=>{languageChoice=code;updateLanguage()}", language)
        left, right = open_file.bounding_box(), raise_pay.bounding_box()
        assert left['x'] + left['width'] <= right['x'] and abs(left['y']-right['y']) < 1, language
        assert language == 'de' or raise_pay.inner_text() != 'Gehaltserhöhung'
    js("code=>{languageChoice=code;updateLanguage()}", language_choice)
    if touch:
        page.set_viewport_size({'width': width, 'height': 820})
    else:
        talk.evaluate('el=>moveWindow(el,innerWidth,el.offsetTop)')
    before = js('serialize(state)')

    press(raise_pay, touch=touch)
    file = page.locator('#win-worker')
    offer = file.locator('[data-action="offerRaise:raise3"]')
    first = file.locator('[data-action="offerRaise:raise"]')
    accept = file.locator('[data-action="grantRaise"]')
    assert 'Käthe Glanz' in file.locator('.dossier').inner_text()
    assert first.evaluate('''el=>{
        const b=el.getBoundingClientRect(),c=el.closest('.content').getBoundingClientRect()
        return el===document.activeElement&&b.top>=c.top&&b.bottom<=c.bottom
    }''')
    assert talk.is_visible() and file.is_visible()
    if not touch:
        assert file.bounding_box()['x'] + file.bounding_box()['width'] < talk.bounding_box()['x']
    assert js('serialize(state)') == before
    press(offer, touch=touch)
    assert '1,50' in accept.inner_text()

    # Both ways back into the same file retain its unfinished proposal and the conversation's response.
    for trigger in (open_file, raise_pay):
        press(talk.locator('.title span').first, touch=touch)
        assert js('panels.lastElementChild.id') == 'win-workerTalk'
        assert talk.locator('.worker-answer').inner_text() == answer
        press(trigger, touch=touch)
        assert accept.is_visible() and js('serialize(state)') == before
    press(accept, touch=touch)
    assert js("monthlyWage(state,state.workers[0])===4.5 && state.workers.filter(w=>w.lastRaise).length===1")
    assert 'Letzte Erhöhung' in file.locator('.personal-pay').inner_text()
    assert talk.is_visible() and file.is_visible() and machine.count() == 1
    press(file.locator('.title [data-action=close]'), touch=touch)
    assert raise_pay.evaluate('el=>el===document.activeElement')
    assert talk.is_visible() and machine.count() == 1


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, has_touch=True, locale='de-DE')
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        js("setHints('off');setSpeed(0);panels.replaceChildren()")
        department(page, 'crew')
        roster = page.locator('#win-crew')
        roster.locator('[data-action="worker:0"]').click()
        file = page.locator('#win-worker')
        pay = file.locator('.personal-pay')
        offers = pay.locator('[data-action^="offerRaise:"]')
        accept = pay.locator('[data-action="grantRaise"]')
        cancel = pay.locator('[data-action="cancelRaise"]')

        # Previewing and cancelling by keyboard must leave the entire save untouched.
        before = js('serialize(state)')
        assert offers.count() == 3 and 'Üblicher Monatslohn' in pay.inner_text()
        offers.nth(1).press('Enter')
        assert accept.evaluate('el=>el===document.activeElement&&el.dataset.intent==="accept"')
        assert cancel.evaluate('el=>el.dataset.intent==="decline"&&!!buttonHelp(el)')
        assert js('serialize(state)') == before
        cancel.press('Enter')
        assert offers.nth(1).evaluate('el=>el===document.activeElement')
        assert js('serialize(state)') == before
        offers.nth(1).click()
        js("state.hours=10;updateUI(true)")
        assert not accept.count() and 'Vorschlag veraltet' in pay.inner_text()
        assert js("!state.workers[0].lastRaise&&state.workers[0].wage===2")
        offers.nth(1).click()
        accept.click()
        assert file.is_visible() and 'Letzte Erhöhung' in pay.inner_text()
        assert js("monthlyWage(state,state.workers[0])===3.64&&state.workers[0].lastRaise.voluntary")
        file.locator('[data-action=close]').click()

        # Find the last recruit via the same paged list, at phone size and in every language.
        page.set_viewport_size({'width': 375, 'height': 667})
        js("""()=>{
            const s=state
            while(s.workers.length<500) s.workers.push(candidate(s))
            s.workers.at(-1).name='Dorothea Elisabeth von Schraubenschlüssel'
            window.balance=s.money
            window.total=payroll(s)
            updateUI(true)
        }""")
        roster.locator('[data-action=lastStaff]').tap()
        roster.locator('[data-action="worker:499"]').tap()
        assert js("personSerial===state.workers.at(-1).serial")
        offers.nth(2).tap()
        assert js("""()=>{
            const win=$('#win-worker')
            for(const code of Object.keys(languageNames)) {
                setLanguage(code)
                win.lastText=null
                refreshPanel(win)
                const card=win.querySelector('.personal-pay')
                const labels=[...Object.values(payReasons),briefingHelp.grantRaise,briefingHelp.cancelRaise,
                    briefingHelp.resolved,'Letzte Erhöhung','Lohn erhöhen','Vorschlag veraltet. Bitte erneut prüfen.']
                if(code!=='de'&&labels.some(text=>tr(text)===text)) throw Error(code+' · untranslated')
                if(card.scrollWidth>card.clientWidth+1||[...card.querySelectorAll('button')].some(b=>!buttonHelp(b)))
                    throw Error(code+' · overflow or missing help')
            }
            setLanguage('de')
            win.lastText=null
            refreshPanel(win)
            return true
        }""")
        if '--capture' in sys.argv:
            page.screenshot(path=root / 'dist/raise-phone.png')
        accept.tap()
        assert js("""()=>{
            const w=state.workers.at(-1)
            return w.lastRaise?.extra===1.5&&state.money===balance&&bankAmount(payroll(state)-total)===1.5&&
                state.workers.filter(a=>a.lastRaise).length===2
        }""")
        file.locator('[data-action=close]').tap()
        assert roster.locator('[data-action="worker:499"]').is_visible()
        for width in (1366, 360):
            check_conversation_raise(page, width)
        assert not errors, errors[:2]
        print(engine.name, 'voluntary raises OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
