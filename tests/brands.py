"""Recognise a model, sell a fleet, fulfil its parts request and resolve a packing complaint."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page, 'Rosa Reuß', "Wolfswerk Kolf I & O'Neil")
        js = page.evaluate

        def click(action, scope=''):
            btn = page.locator(f'{scope} [data-action="{action}"]').first
            assert btn.evaluate('el=>!!buttonHelp(el)'), action
            btn.click()

        def capture(name, scope):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(2, 2)
                if page.locator('#coach .dismiss').is_visible():
                    page.locator('#coach .dismiss').click()
                page.locator(scope).first.screenshot(path=Path(gettempdir()) / f'factory-brand-{name}.png')

        def month(value):
            js("""m=>{
              panels.replaceChildren()
              state.month=m
              state.time=m*MONTH
              refreshMarket(state)
              publish(state)
            }""", value)

        def ship():
            js("""()=>{
              state.delivered=state.job.qty
              dispatch(state)
              state=deserialize(serialize(state))
              panels.replaceChildren()
            }""")

        js("""()=>{
          setSpeed(0)
          panels.replaceChildren()
          state.job=null
          state.skills=products.map((_,i)=>i)
          state.autoOrder=false
          openPanel('market',marketBoard(12))
        }""")
        assert js("!brandMatch(state,12,productMatcher('Kolf I'))")
        month(278)
        js("openPanel('market',marketBoard(12))")
        page.locator('.market-tools input').fill('Kolf I')
        assert page.locator('.goods-row').count() == 1
        assert 'Autos' in page.locator('.goods-row').inner_text()
        assert 'Wolfswerk' in page.locator('.goods-sheet').inner_text()
        capture('market', '#win-market')
        click('reviewOffer:12', '#win-market')
        card = page.locator('#win-product [data-offer="12"]')
        assert 'Kolf I' in card.inner_text() and 'unverbindlich' in card.inner_text()
        assert '20 %' in card.inner_text()
        capture('contract', '#win-product [data-offer="12"]')
        click('accept:12', '#win-product')
        assert js("state.job.requestKey==='wolfFleet' && state.job.modelKey==='wolf1'")
        js("panels.replaceChildren();openPanel('order')")
        assert 'Kolf I' in page.locator('#win-order').inner_text()
        ship()
        buyer = js('state.lastBill.name')
        month(327)
        js('showOffer(25)')
        assert 'WILLI' in page.locator('#win-product [data-offer="25"]').inner_text()
        click('accept:25', '#win-product')
        ship()
        month(328)
        js('openPanel("paper")')
        assert 'Beschlag' in page.locator('#win-paper .buyer-letter').inner_text()
        capture('missing', '#win-paper .buyer-letter')
        click('panel:clients', '#win-paper .buyer-letter')
        before = js('state.money')
        click('findFitting', '#win-clients')
        assert before == js('state.money')
        assert 'Gefunden' in page.locator('.buyer-mail').inner_text()
        month(329)
        js('openPanel("paper")')
        assert 'Regalboden' in page.locator('#win-paper .buyer-letter').inner_text()
        capture('shelf', '#win-paper .buyer-letter')
        month(386)
        js("openPanel('paper')")
        assert buyer in page.locator('#win-paper .buyer-letter').inner_text()
        month(393)
        js('showOffer(20)')
        mirror = page.locator('#win-product [data-offer="20"]')
        assert 'Rückspiegel' in mirror.inner_text() and buyer in mirror.inner_text()
        assert 'Kolf II' in mirror.inner_text()
        capture('spare', '#win-product [data-offer="20"]')
        click('accept:20', '#win-product')
        ship()
        assert js('state.brandBook.wolf.replaced')
        js('showCatalog(12)')
        assert page.locator('.model-catalogue .model-stamp').count() == 3
        page.locator('#win-catalog [data-fold=catalog-study] > summary').click()
        capture('models', '.model-catalogue')
        js('panels.replaceChildren();openPanel("clients")')
        letter = page.locator('.buyer-mail details').first
        letter.locator('summary').click()
        assert 'Rückspiegel' in letter.inner_text() and 'Kolf I' in letter.inner_text()
        capture('mail', '#win-clients')

        # Original case, refusal, cancellation and another current quote, all using real buttons.
        js("panels.replaceChildren();state=startShift();showOffer(0)")
        click('declineQuote:0', '#win-product')
        assert js("state.brandBook.letters[0].status==='declined' && automaticOrder(state,0).spot")
        month(3)
        js('showOffer(0)')
        click('reviewTerms:0', '#win-product')
        click('accept:0', '#win-product')
        js("editOrder(state,state.orderQueue[0],'remove')")
        assert js("state.brandBook.letters[0].status==='failed'")
        month(7)
        js("state.job=null;showOffer(0)")
        click('reviewTerms:0', '#win-product')
        click('accept:0', '#win-product')
        ship()
        js("openPanel('clients')")
        page.locator('.buyer-mail details').first.locator('summary').click()
        click('repeatSale:3', '#win-clients')
        assert js("state.job.repeat && state.job.qty>state.lastBill.qty")

        # Keep the ingredient and the model equally searchable in compact and translated views.
        js("state.skills=products.map((_,i)=>i)")
        month(550)
        for width, height in [(1366, 850), (820, 1024), (360, 740)]:
            page.set_viewport_size({'width': width, 'height': height})
            for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
                js("""lang=>{
                  panels.replaceChildren()
                  setLanguage(lang)
                  showCatalog(45)
                  updateUI(true)
                }""", lang)
                page.locator('#win-catalog [data-fold=catalog-study] > summary').click()
                sheet = page.locator('#win-catalog .content')
                assert sheet.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (width, lang)
                assert js("""()=>{
                  const text=document.querySelector('.model-catalogue').innerText
                  const card=modelCards.get('pear')
                  return [card.maker,card.model,card.founder,card.ad].every(t=>text.includes(tr(t)))&&
                    brandMatch(state,45,productMatcher(tr(card.model)))&&brandMatch(state,45,productMatcher('Birne II'))
                }"""), (lang, width, sheet.inner_text())
                assert page.locator('#win-catalog .model-art i').first.evaluate(
                    "el=>getComputedStyle(el).backgroundImage.includes('webp')")
                if (width, lang) in [(360, 'ja'), (820, 'es')]:
                    capture(f'{width}-{lang}', '#win-catalog')
        assert not errors, errors
        print(engine.name, 'product families, archives, real buttons, repeat orders and 21 layouts OK', flush=True)


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
