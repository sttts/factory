"""Exercise the bank with an existing loan, including the small-screen controls."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
url = (root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')).as_uri()


def check(browser, phone):
    viewport = {'width': 320, 'height': 480} if phone else {'width': 1366, 'height': 820}
    page = browser.new_page(viewport=viewport, has_touch=phone, locale='de-DE')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    page.goto(url, timeout=30000)
    found_company(page)
    js = page.evaluate
    js("""setSpeed(0);state=startShift(state.identity);panels.replaceChildren()
        state.money=200;borrow(state,100,true,12);updateUI(true);openPanel('bank')""")
    bank = page.locator('#win-bank')
    bank.locator('[data-action="bankPage:loans"]').click()
    comparison = bank.locator('.loan-comparison')
    assert not comparison.is_visible()
    bank.locator('[data-fold="refinance"] summary').click()
    assert comparison.is_visible()
    assert all(value in comparison.inner_text() for value in ('8,84', '3,28', '103,24', '114,24'))
    assert '−5,56' in bank.inner_text() and '+11,00' in bank.inner_text()
    bank.locator('[data-action="refinance"]').click()
    assert bank.locator('[data-action="refinance"]').is_disabled()
    assert js('state.money===295')
    js("""setSpeed(0);state=startShift(state.identity);panels.replaceChildren()
        state.money=180;state.debt=237;state.lastLoan=1
        state.loans=[{id:1,fixed:true,rate:4,balance:237,installment:9,next:1}]
        updateUI(true);openPanel('bank')""")

    def check_layout():
        assert bank.evaluate("""el=>{
            const content=el.querySelector('.content')

            // A balance can overflow its contract even when the window padding conceals the excess.
            const fits=row=>row.scrollWidth<=row.clientWidth+1
            return fits(content) && [...content.querySelectorAll('.bank-contract .row')].every(fits) &&
                [...content.querySelectorAll('button')].every(b=>buttonHelp(b))
        }"""), bank.inner_text()

    def click(action):
        control = bank.locator(f'[data-action="{action}"]')
        if phone:
            control.tap()
        else:
            control.click()
        check_layout()

    # Start directly in offers. Changing the term or inspecting an increase spends nothing.
    check_layout()
    assert '9,79' in bank.inner_text() and '237 M' in bank.inner_text()
    assert bank.evaluate("""el=>[...el.querySelectorAll('[data-intent=filter]')].every(button=>{
        const text=document.createRange()
        text.selectNodeContents(button)
        const box=button.getBoundingClientRect(),label=text.getBoundingClientRect()
        return box.height===30 && Math.abs((label.top+label.bottom-box.top-box.bottom)/2)<=0.5
    })""")
    if phone:
        # The four pixels beyond the visible key still belong to its touch target.
        term = bank.locator('[data-action="loanTerm:12"]')
        term.scroll_into_view_if_needed()
        key = term.bounding_box()
        page.touchscreen.tap(key['x'] + key['width'] / 2, key['y'] - 3)
    else:
        click('loanTerm:12')
    assert js('state.debt===237 && state.money===180')
    click('variable:100')
    assert js('state.loans.length===2 && state.loans[0].rate===4 && state.loans[1].installment===8.34')
    assert bank.locator('.bank-contract').count() == 2
    click('reviewLoan:2')
    click('loanTerm:24')
    assert js('state.debt===337 && state.money===280')
    click('increaseLoan:100:2')
    assert js('state.debt===437 && !state.loans[1].fixed && state.loans[0].rate===4')
    click('pay:50:1')
    assert js('state.loans[0].balance===187 && state.loans[1].balance===200')
    assert bank.locator('.bank-contract [data-action^="reviewLoan:"]').count() == 2
    assert not comparison.is_visible()
    bank.locator('[data-fold="refinance"] summary').click()
    assert 'Kredite zusammenlegen' in bank.inner_text()
    click('refinance')
    assert js('state.money===325 && state.debt===387 && state.loans.length===1 && state.loans[0].fixed')
    click('bankPage:line')
    limit = js('Math.min(availableCredit(state),overdraftCap)')
    click(f'overdraft:{limit}')
    js("book(state,-337.5,'Rechnung');updateUI(true)")
    assert js('state.overdraft.used===12.5 && state.money===0')
    assert bank.locator('[data-action="overdraft:0"]').is_disabled()
    js("book(state,37.5,'Lieferung','sale');updateUI(true)")
    click('overdraft:0')
    assert js('state.money===25 && !state.overdraft.limit && state.debt===387')

    # Every language must keep the controls reachable, also in narrow portrait mode.
    for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
        select_language(page, lang)
        check_layout()
        click('bankPage:offers')
        assert ('Neuer Kredit' in bank.inner_text()) == (lang == 'de')
        click('bankPage:loans')
        click('bankPage:line')
    assert not errors, errors
    page.close()


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, False)
    check(browser, True)
    print('Parallel loans, refinancing and automatic overdraft on desktop and phone OK')
