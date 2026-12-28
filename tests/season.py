"""Play through the January circular in the packaged game without touching any real saves."""
from contextlib import contextmanager
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]


@contextmanager
def season_page(engine, width, touch):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': width, 'height': 820}, has_touch=touch, locale='de-DE')
        page.set_default_timeout(5000)
        trace = page.context.tracing
        trace.start(screenshots=True, snapshots=True)
        try:
            yield page
        except Exception:
            # Keep the original error even if WebKit no longer responds to screenshots.
            target = root / 'dist' / 'diagnostics' / f'season-{engine.name}-{width}'
            try:
                page.screenshot(path=target.with_suffix('.png'), timeout=3000)
            except Exception as error:
                print('Screenshot unavailable', error, file=sys.stderr)
            try:
                trace.stop(path=target.with_suffix('.zip'))
            except Exception as error:
                print('Trace unavailable', error, file=sys.stderr)
            raise
        else:
            trace.stop()


def check(engine, width, touch):
    with season_page(engine, width, touch) as page:
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)

        # A touch-capable context alone does not turn a Playwright click into a tap.
        pointers = page.evaluate_handle("""() => {
            const events=[]
            for(const button of document.querySelectorAll('#newCompany,#register,#runMyself')) {
                button.addEventListener('pointerdown',e=>events.push([button.id,e.pointerType]),{once:true})
            }
            return events
        }""")
        # Cold WebKit runs can spend most of a five-second action on the first traced layout.
        page.set_default_timeout(10000)
        found_company(page)
        page.set_default_timeout(5000)
        expected = [[key, 'touch' if touch else 'mouse'] for key in ('newCompany', 'register', 'runMyself')]
        assert pointers.json_value() == expected, pointers.json_value()
        js = page.evaluate
        book = page.locator('#win-product')

        def tap(target):
            target.tap() if touch else target.click()

        def capture(name, target=book):
            if '--capture' in sys.argv:
                target.screenshot(path=root / 'dist' / f'season-{name}-{width}.png')

        # A regular can contract changes sign without any change in quantity, equipment or shipping time.
        js("""()=>{
          panels.replaceChildren()
          setSpeed(0)
          const s=state=startShift(state.identity)
          s.job=s.purchase=null
          s.deliveries=2
          s.autoBuy=true
          s.rates={0:[16],1:[30]}
          s.vendor=1
          s.wage=128
          s.money=900
          s.skills=[1,0,9,10]
          s.objects.push(commissionAsset(s,{...footprint('finish-metal',1,7,0),age:0,health:100}))
          for(let m=39;m<=50;m++) {
            s.month=m
            s.time=m*MONTH
            refreshMarket(s)
            Object.assign(s.contracts[0],{qty:48,due:m+6})
            Object.assign(s.contracts[1],{qty:60,due:m+5})
            recordOfferMargins(s)
          }
          s.guidance=newGuidance()
          chooseCall(s,businessAdvice(s).filter(c=>c.change),0)
          updateUI(true)
          updateGuidance(s,true)
        }""")
        assert not errors, errors
        call = page.locator('#' + js('officeCard.id'))
        assert 'Weihnachtsgans' in call.inner_text(), call.inner_text()
        capture('hilde', call)
        tap(call.locator('[data-call=do-quote]'))
        assert book.locator('.picked .bid-history').is_visible()
        assert book.locator('.picked [data-action="prepare:0"].primary-action').is_visible()
        assert js('!state.orderQueue.length && !state.job')
        assert js("[0,48,49,50].map(month=>paperTicker({month,ticker:'x'}).includes('Festtagsdose'))") == [False, True, False, False]
        js("setHints('off');panels.replaceChildren();showOffer();updateUI(true)")
        before = js('JSON.stringify([state.job,state.money,state.orderQueue,state.objects])')
        row = book.locator('[data-offer="0"]')
        capture('list')
        assert '20 %' in row.inner_text() and 'Verlust' in row.inner_text(), row.inner_text()
        assert row.locator('.bid-unit').inner_text().replace('\xa0', ' ') == '3,00 M je Stück'
        assert not book.locator('[data-offer="9"]').is_visible()
        if row.locator('.bid-costs').is_hidden():
            tap(row.locator('.bid-head'))
        assert row.locator('.bid-history circle').count() == 12
        assert row.locator('.bid-history rect').count() == 3
        capture('quote')
        assert '−3,14' in row.locator('.bid-costs').inner_text()
        tap(row.locator('[data-action="prepare:0"]').first)
        plan = page.locator('#win-prepare')
        assert plan.is_visible()
        tap(plan.locator('[data-action="returnProduct"]'))
        assert row.locator('.bid-costs').is_visible()
        tap(row.locator('.bid-head'))
        tap(book.locator('[data-fold="plant-offers"] > summary'))
        wood = book.locator('[data-offer="9"]')
        assert 'Holzlinie' in wood.inner_text() and '130' in wood.inner_text()
        capture('expand')
        tap(wood.locator('.bid-head'))
        assert not wood.locator('[data-action^="accept:"]:visible').count()
        tap(wood.locator('[data-action="prepare:9"]').first)
        assert 'Holzlinie' in plan.inner_text()
        tap(plan.locator('[data-action="returnProduct"]'))
        assert wood.locator('.bid-costs').is_visible()
        assert before == js('JSON.stringify([state.job,state.money,state.orderQueue,state.objects])')
        tap(row.locator('.bid-head'))
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            assert book.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), code
            assert ('Weihnachten' in row.inner_text()) == (code == 'de'), code
            assert ('Direkt produzierbar' in book.inner_text()) == (code == 'de'), code
            assert row.locator('.bid-unit').inner_text() == js("tr(unitMark(state.contracts[0].price)+' je Stück')")

        # A sawmill knows how to make tins but needs a press. Keep the tender out of the strip until built.
        js("""()=>{
          panels.replaceChildren()
          state=startShift(state.identity,9)
          state.month=3
          state.time=3*MONTH
          updateUI(true)
        }""")
        assert js('tenderFor(state).product===0 && finishBudget(state,0)===175')
        strip = page.locator('[data-deal="tender"]')
        assert not strip.count()
        tap(page.locator('#counter'))
        tap(page.locator('#win-order [data-fold=order-history] > summary'))
        tap(page.locator('#win-order .order-history [data-action="panel:tender"]'))
        tender = page.locator('#win-tender')
        fold = tender.locator('[data-fold^="plant-offers"] > summary')
        letter = tender.locator('.bid-letter')
        empty = tender.get_by_text('Zurzeit passt keine Ausschreibung zu deinen Anlagen.', exact=True)
        assert empty.is_visible() and tender.locator('.tender-next b').inner_text() == 'Mai 1951'
        assert 'Mit Ausbau möglich' in fold.inner_text() and letter.is_hidden()
        tap(fold)
        assert letter.is_visible() and '175' in tender.inner_text()
        plan = tender.locator('[data-action="finishPlan:0"]')
        cash = js('state.money')
        tap(plan)
        assert js('floorPlan.forProduct===0 && floorPlan.result.cost===175')
        tap(page.locator('#planner [data-edit=discard]'))
        assert letter.is_visible() and js('state.money') == cash and not strip.count()
        tap(plan)
        tap(page.locator('#planner [data-edit=order]'))
        assert js('state.money') == cash - 175 and js('!state.orderQueue.length')
        assert strip.is_visible() and letter.is_visible() and not fold.count()
        assert not empty.count() and not tender.locator('.tender-next').count()
        assert not errors, errors
        print(engine.name, width, 'January bids, Hilde, equipment, tenders and return OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium, 1366, False)
        check(pw.webkit, 360, True)
        if '--all' in sys.argv:
            check(pw.firefox, 390, False)
