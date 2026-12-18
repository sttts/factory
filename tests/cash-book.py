"""Check the statement in the packed game at the first day of February, with real dialog navigation."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_company, select_language


url = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


def check(browser, phone):
    viewport = {'width': 320, 'height': 568} if phone else {'width': 1366, 'height': 820}
    page = browser.new_page(viewport=viewport, has_touch=phone, locale='de-DE')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    page.goto(url, timeout=30000)
    found_company(page)
    js = page.evaluate
    js("""setHints('off');setSpeed(0);state=startShift(state.identity);panels.replaceChildren()
        for (const month of [11,14]) {
          state.month=month
          state.time=month*MONTH
          book(state,120,'Kaufhaus Soll & Haben','sale')
          book(state,-36,'Löhne','payroll')
          book(state,-12,'Wartung','service')
          book(state,-24,'Weißblech × 20','material')
          for(let i=0;i<(month===11?100:600);i++) book(state,-.08,'Vorfertigung · Gehäuse','parts')
          book(state,-.12,'Vorfertigung · Schweißrahmen','parts')
        }
        state.month=15;state.time=450;state.network.parts.stamp=24
        book(state,-20,'Tilgung','repayment')
        state=deserialize(serialize(state))
        render(state);updateUI(true)""")
    account = page.locator('#win-account')
    report = account.locator('.cash-report')

    def hit(item):
        (item.tap if phone else item.click)()

    def action(name):
        hit(account.locator(f'[data-action="{name}"]'))

    def check_layout():
        assert account.evaluate("""el=>{
          const c=el.querySelector('.content')
          const fits=row=>row.scrollWidth<=row.clientWidth+1
          const figures=c.querySelectorAll('.flow-report .row,.cash-report .row,.cash-change')
          return fits(c)&&[...figures].every(fits)&&
            [...c.querySelectorAll('.cash-report button')].every(b=>buttonHelp(b))
        }"""), account.inner_text()

    hit(page.locator('#account'))
    assert 'Q1 1952' in report.inner_text() and 'Q4 1951' in report.inner_text()
    assert '−48,12' in report.inner_text() and '−20,12' in report.inner_text()
    assert '24 Stück' in report.locator('.cash-advice').inner_text()
    assert not account.locator('[data-fold=cashJournal]').evaluate('el=>el.open')
    check_layout()
    if '--screenshots' in sys.argv:
        folder = Path(sys.argv[sys.argv.index('--screenshots') + 1])
        account.screenshot(path=folder / ('account-phone.png' if phone else 'account.png'))
    parts = report.locator('[data-fold=cash-parts]')
    hit(parts.locator('summary'))
    assert '600 Stück' in parts.inner_text() and '0,08' in parts.inner_text()
    js("book(state,-.08,'Vorfertigung · Gehäuse','parts');updateUI(true)")
    assert '601 Stück' in parts.inner_text() and parts.evaluate('el=>el.open')
    if '--screenshots' in sys.argv:
        account.screenshot(path=folder / ('parts-phone.png' if phone else 'parts.png'))

    # The source window retains its breakdown when a detail panel opens on top.
    for target in ('storage', 'parts'):
        action('panel:' + target)
        detail = page.locator('#win-' + target)
        assert detail.is_visible() and parts.evaluate('el=>el.open')
        hit(detail.locator('[data-action=close]'))
        assert account.is_visible() and parts.evaluate('el=>el.open')
    action('cashPage:back')
    assert 'Q4 1951' in report.inner_text() and '100 Stück' in parts.inner_text()
    action('cashPage:next')
    action('cashSpan:1')
    assert 'Feb 1952' in report.inner_text() and '−0,08' in parts.locator('summary').inner_text()
    action('cashPage:back')
    assert 'Jan 1952' in report.inner_text() and '−48,12' in parts.locator('summary').inner_text()
    action('cashPage:live')
    action('cashSpan:12')
    assert '−20,20' in report.inner_text()
    action('cashSpan:3')
    assert parts.evaluate('el=>el.open')
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        select_language(page, code)
        check_layout()
        assert parts.evaluate('el=>el.open')
        if code != 'de':
            for key in ('Wartung', 'Vorfertigung', 'Mehr ausgegeben', 'Betriebssaldo', 'Verglichen mit'):
                assert key not in report.inner_text(), (code, key, report.inner_text())
    hit(account.locator('[data-fold=cashJournal] summary'))
    assert 'Gehäuse' in account.locator('[data-fold=cashJournal]').inner_text()
    assert not errors, errors
    page.close()


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            check(browser, False)
            check(browser, True)
            print(engine.name, 'statement, individual costs, calendar comparison and navigation OK')
