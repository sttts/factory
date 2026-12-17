"""Check the first workshop's actual goods, machines, supplier clocks and signed invoices in the offline game."""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(browser, width, options):
    touch = width < 600
    height = {360: 780, 390: 844, 1366: 768}[width]
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(12000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto(game.as_uri(), timeout=40000)
    found_company(page, company='Kleineisen & Co.')
    page.mouse.move(2, 2)
    js("setSpeed(0);setHints('off');panels.replaceChildren()")
    guide = page.locator('#win-guide')
    picture = guide.locator('.workshop-picture')
    receipts = picture.locator('.receipt-pictures')

    def activate(target):
        if touch:
            target.tap()
        else:
            target.focus()
            page.keyboard.press('Enter')

    def capture(name, panel=guide):
        assert not errors, errors
        assert panel.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), name
        if options.capture:
            page.mouse.move(2, 2)
            panel.screenshot(path=options.out / f'workshop-{name}-{width}.png')

    def check_voice():
        # A missing translation would silently fall back to the German line.
        lines = set()
        for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            select_language(page, lang)
            lines.add(guide.locator('.goal-voice p').inner_text())
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert len(lines) == 7, lines

    def show(step, setup='', goal='paidStreak', label=None):
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            if(s.autoOrder||s.autoBuy||s.presses.some(p=>p.auto)) throw Error('A routine started without permission')
        """ + setup + """
            chooseAmbition(s,'""" + goal + """')
            updateUI(true)
            openPanel('guide')
        }""")
        assert picture.get_attribute('data-step') == step, guide.inner_text()
        assert guide.locator('.primary-action').evaluate(
            'b=>b.getBoundingClientRect().bottom<=b.closest(".content").getBoundingClientRect().bottom+1'), step
        capture(label or step)
        if width == 360 and (step in ('flow', 'supply', 'care') or label == 'pending'):
            check_voice()

    # The first shipment has prepaid inputs. The guide paints the actual press and outgoing truck.
    show('flow', goal='auto')
    if touch:
        assert picture.locator('.workshop-path b').evaluate_all("""labels=>labels.length===4&&
            labels.every(b=>b.offsetHeight<2*parseFloat(getComputedStyle(b).lineHeight))""")
    assert picture.locator('canvas').count() == 2
    assert picture.locator('canvas').evaluate_all("""items=>items.every(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))""")
    show('layout', 'for(let i=0;i<1320;i++) tick(s,step/secondsPerDay,true);', goal='auto')
    assert '25 M' in picture.inner_text() and picture.locator('.mug').count() == 2
    assert guide.locator('[data-action=compareDoor]').first.is_visible()

    # Start a signed follow-up using the monthly quote. All vendors compare the same partial load.
    idle = 'cancelLot(s,s.job);s.job=s.purchase=null;'
    signed = idle + 'selectOrder(s,s.contracts[1]);'
    show('order', idle)
    assert 'Geschätzter Gewinn' in picture.inner_text()
    assert receipts.locator('.unpaid').count() == 3
    show('supply', idle + 's.contracts[1].qty=84;selectOrder(s,s.contracts[1]);s.stock[1]=6;')
    assert 'Jetzt bestellbar · 72' in picture.inner_text() and 'Fehlt 78' in picture.inner_text()
    assert picture.locator('.workshop-track').evaluate_all("""bars=>bars.length===3&&
        new Set(bars.map(b=>b.offsetWidth)).size===1&&new Set(bars.map(b=>b.style.getPropertyValue('--limit'))).size===1""")
    before = js('serialize(state)')
    activate(guide.locator('.primary-action'))
    assert page.locator('#win-market .vendor-options').is_visible()
    activate(page.locator('#win-market .title [data-action=close]'))
    assert picture.is_visible() and js('serialize(state)') == before

    show('care', signed + 's.stock[1]=84;s.presses[0].health=18;')
    assert picture.locator('canvas').get_attribute('data-goal-machine') == js('machineKey(state.presses[0])')
    assert '18 %' in picture.inner_text()
    activate(guide.locator('.primary-action'))
    assert page.locator('#win-press0').is_visible() and not js('state.presses[0].service')
    activate(page.locator('#win-press0 .title [data-action=close]'))
    assert picture.is_visible()
    show('review', signed + 's.stock[1]=84;s.delivered=12;')
    assert receipts.locator('.open-receipt').count() == 1
    assert picture.locator('.meter i').evaluate('el=>parseFloat(el.style.width)') == 20
    show('profit', "book(s,-70,'payroll','payroll');book(s,90,'sale','sale');", 'profit')
    assert picture.locator('.workshop-bars b').all_text_contents() == ['90 M', '70 M']

    # An automatic receipt between two personal wins and an earlier automatic invoice cannot take a slot.
    two = idle + """
        s.time=15
        function invoice(name,product,margin,month=0,source='manual') {
            const a={name,amount:38,product,month,mainMargin:margin,qty:12,since:10}
            ensureLot(s,a,source)
            if(month) s.accounts.push(a)
            else settleCustomer(s,a)
        }
        invoice('Meinert',1,14)
        invoice('Koch',1,-3,0,'auto')
        invoice('Stahl',0,3)
    """
    show('review', two + "invoice('Koch',1,5,1,'auto');invoice('Eisen',1,10,2);", label='pending')
    assert receipts.locator('span > i').all_text_contents() == ['✓', '✓', '']
    assert receipts.locator('.open-receipt').count() == 1
    assert 'Eisen' in receipts.inner_text() and 'Jan 1951' in receipts.inner_text()
    assert 'Koch' not in receipts.inner_text()
    activate(guide.locator('[data-fold=own-payments] > summary'))
    assert 'Meinert' in guide.inner_text() and 'Stahl' in guide.inner_text()
    activate(guide.locator('[data-action="panel:career"]').first)
    career = page.locator('#win-career')
    capture('chapter', career)
    assert career.locator('.chapter-checks .receipt-pictures span > i').all_text_contents() == ['✓', '✓', '']
    activate(career.locator('.chapter-checks [data-action="panel:cash"]'))
    assert page.locator('#win-cash').is_visible()
    activate(page.locator('#win-cash .title [data-action=close]'))
    assert career.is_visible()

    # Looking at the same evidence in another goal's preview must not select it or offer to buy anything.
    js("panels.replaceChildren();chooseAmbition(state,'automatic');updateUI(true);openPanel('career')")
    target = js("JSON.stringify(state.guideTarget)")
    activate(career.locator('.chapter-sheet [data-fold=all-goals] > summary'))
    card = career.locator('.goal-card[data-goal=paidStreak] .card-read')
    activate(card)
    preview = page.locator('#win-goalPreview')
    capture('preview', preview)
    assert preview.locator('.workshop-picture .open-receipt').count() == 1
    assert preview.locator('.content button').count() == 2
    activate(preview.locator('[data-action=goalBack]'))
    assert card.is_visible() and js("JSON.stringify(state.guideTarget)") == target

    show('order', two + "invoice('Eisen',1,0);", label='loss')
    assert receipts.locator('.unpaid').count() == 3 and 'Kein Gewinn' in receipts.inner_text()
    for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        select_language(page, lang)
        assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert ('Kein Gewinn' in receipts.inner_text()) == (lang == 'de'), lang
    assert not errors, errors
    page.close()
    print(f'{width}px workshop goal views passed')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--capture', action='store_true')
    parser.add_argument('--out', type=Path, default=Path(gettempdir()))
    args = parser.parse_args()
    if args.capture:
        args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        for engine, widths in [(pw.chromium, [1366, 360]), (pw.webkit, [390])]:
            with engine.launch() as browser:
                for width in widths:
                    play(browser, width, args)
