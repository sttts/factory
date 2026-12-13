"""Exercise payroll decisions with mouse, keyboard and touch in the packaged game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 820}, locale='de-DE', has_touch=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
        found_company(page)
        js = page.evaluate
        page.set_default_timeout(7000)
        js("""setSpeed(0);setHints('off');panels.replaceChildren()
            state=startShift(state.identity);state.wage=125;state.hours=10;updateUI(true)
            openPanel('pay')""")
        win = page.locator('#win-pay')

        def action(name):
            return win.locator(f'[data-action="{name}"]')

        # Legacy values are never rounded to a preset. A preview is private to the open window.
        assert '125 %' in win.inner_text() and win.locator('.pay-levels button').count() == 4
        before = js('serialize(state)')
        action('wage:115').click()
        assert '115 %' in action('wageApply:115').inner_text()
        assert 'Heute keine Zahlung' in win.inner_text()
        assert js('serialize(state)') == before
        action('wageCancel').click()
        assert not win.locator('.primary-action').count()
        action('wage:85').focus()
        page.keyboard.press('Enter')
        action('wageApply:85').press('Enter')
        assert js('state.wage===85 && state.money===200 && state.ledger.length===0')
        assert win.is_visible() and action('wage:85').is_disabled()
        action('wage:130').click()
        action('close').click()
        js("openPanel('pay')")
        assert not action('wageApply:130').count() and js('state.wage===85')

        # A binding minimum blocks only lower offers. Confirmations remain reachable on short screens.
        js("""Object.assign(state,{wage:108.16,pact:{until:6,wage:108.16},money:1});updateUI(true)""")
        assert action('wage:100').is_disabled() and 'Apr 1951' in win.inner_text()
        action('wage:130').tap()
        assert 'Fehlbetrag' in win.inner_text()
        for code, size in zip(('fr', 'it', 'es', 'ja', 'zh', 'en', 'de'),
                              ((375, 700), (760, 360), (820, 940), (375, 650), (768, 390), (390, 844), (1280, 800))):
            page.set_viewport_size(dict(zip(('width', 'height'), size)))
            js('code=>{languageChoice=code;updateLanguage()}', code)
            assert action('wageApply:130').get_attribute('data-intent') == 'accept'
            assert win.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
            buttons = js("""[...document.querySelectorAll('#win-pay .content button')].map(
                b=>[b.dataset.action,b.offsetHeight,buttonHelp(b)])""")
            assert all(height >= 44 and help_text for _, height, help_text in buttons), (code, buttons)
            assert js("state.wage===108.16 && state.money===1 && !speed"), code
            assert ('Tarifminimum' in win.inner_text()) == (code == 'de'), code
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-pay-{code}.png')

        page.set_viewport_size({'width': 760, 'height': 360})
        action('wageCancel').tap()
        action('wage:130').tap()
        assert action('wageApply:130').evaluate("""button=>{
            const r=button.getBoundingClientRect(),box=button.closest('.content').getBoundingClientRect()
            return r.top>=box.top-1 && r.bottom<=box.bottom+1
        }""")
        action('wageApply:130').tap()
        assert js('state.wage===130 && state.money===1')
        action('close').tap()
        js("""state=startShift(state.identity);state.wage=115;state.hours=10;openPanel('hire')""")

        # Each applicant and the hiring button for a group quote real monthly cost.
        first = page.locator('#win-hire .letter').first
        assert js('tr(unitMark(monthlyWage(state,state.applicants[0])))') in first.text_content()
        first.locator('[data-action="hire:0"]').tap()
        assert js('state.workers.length===10')
        js('state.plots=1;updateUI(true)')
        amount = js('payroll(state)')
        batch = page.locator('#win-hire [data-action^="groupHire:10"]')
        quoted = js('recruitmentGroup(state,10).monthly')
        assert js('v=>tr(unitMark(v))', quoted) in batch.text_content()
        batch.tap()
        assert js('state.workers.length===20') and round(js('payroll(state)') - amount, 2) == quoted
        assert not errors, errors
        print(engine.name, 'pay preview, cancellation, agreement, binding minimum, hiring and seven layouts OK', flush=True)


with sync_playwright() as playwright:
    for engine in (playwright.chromium, playwright.webkit, playwright.firefox):
        check(engine)
