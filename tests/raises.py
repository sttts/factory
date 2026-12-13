"""Use the packed personnel file to preview, cancel and confirm a raise at both roster sizes."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import department, found_company

root = Path(__file__).resolve().parents[1]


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
        assert not errors, errors[:2]
        print(engine.name, 'voluntary raises OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
