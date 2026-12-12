"""Play the optional guide and verify that visiting a suggested project spends nothing."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
target = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')

with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(target.as_uri(), timeout=15000)
    found_company(page)
    js = page.evaluate
    js('setSpeed(0);state=startShift(state.identity);panels.replaceChildren();render(state);updateUI(true)')
    flag = page.locator('#guide')
    panel = page.locator('#win-guide')
    primary = panel.locator('.group button').first
    flag.hover()
    page.locator('#buttonHelp').wait_for()
    assert page.locator('#buttonHelp').inner_text() == js('goalHelp()')
    help_texts = "() => ['','door','market','lab','site-1'].map(key=>goalHelp(key))"
    german = js(help_texts)
    assert all(german) and len(set(german)) == 5
    flag.click()

    # Each locale and form factor must leave the order counter and other footer controls reachable.
    for width, height in [(1366, 768), (768, 1024), (576, 320), (390, 844), (320, 480)]:
        page.set_viewport_size({'width': width, 'height': height})
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            page.select_option('#language', lang)
            assert js("""() => {
                const footer=$('footer'),content=$('#win-guide .content')
                return footer.scrollWidth<=footer.clientWidth && content.scrollWidth<=content.clientWidth+1 &&
                  $('#guide').getBoundingClientRect().width>=40 && $('#counter').getBoundingClientRect().width>=80 &&
                  content.querySelector('.group button').getBoundingClientRect().bottom<=content.getBoundingClientRect().bottom &&
                  $('#guide').getAttribute('aria-label').includes(tr('Weihnachtsprämie'))
            }"""), (width, height, lang)
            assert ('Zweiten Durchgang' in primary.inner_text()) == (lang == 'de'), (width, lang)
            translated = js(help_texts)
            assert all(translated) and all((text in german) == (lang == 'de') for text in translated)
        if '--capture' in sys.argv:
            page.screenshot(path='/private/tmp/factory-guide-'+str(width)+'.png')

    # A priced action may spend once. A missed bonus must still lead to the first regular shipment.
    assert js('state.money===200&&state.doors.size===1')
    primary.click()
    assert js('state.money===175&&state.doors.has(6)')
    assert primary.get_attribute('data-action') == 'find'

    # When supplies run out, both the guide and the market must point at the running product.
    js("""window.guidePurchase=state.purchase;state.purchase=null;
          state.presses[0].state='Material fehlt';marketIndex=2;updateUI(true)""")
    assert 'Material fehlt' in flag.get_attribute('aria-label')
    primary.click()
    assert page.locator('#win-market').is_visible() and js('marketIndex===state.product')
    js("state.presses[0].state='Läuft';state.purchase=window.guidePurchase;updateUI(true)")
    flag.click()
    js("state.network.holiday='verpasst';updateUI(true)")
    assert 'Erste Lieferung' in panel.inner_text() and '32 M' not in panel.inner_text()

    # Follow the normal delivery and deferred payment without fabricating a sale.
    js("""state.network.holiday='offen';
          for(let i=0;i<60*60&&state.network.holiday==='offen';i++) tick(state);
          updateUI(true)""")
    flag.click()
    assert '✓ Weihnachtsprämie' in panel.inner_text() and '+32 M' in panel.inner_text()
    js("for(let i=0;i<60*200&&!state.deliveries;i++) tick(state);updateUI(true)")
    flag.click()
    assert 'Eingang' in panel.inner_text() and '+360 M' in panel.inner_text()
    js("for(let i=0;i<60*30&&state.accounts.length;i++) tick(state);updateUI(true)")
    flag.click()
    assert primary.get_attribute('data-action') == 'followGoal:lab'
    before = js('state.money')
    primary.click()
    research = page.locator('#win-lab [data-action="research:1"].press-pick')
    assert research.count() == 1
    assert js('state.money') == before and not js('state.research')
    research.click()
    js("for(let i=0;i<60*65&&state.research;i++) tick(state);updateUI(true)")
    assert js('state.skills.includes(1)')

    # A pending bid is unavailable. A minority stake discounts the bidder's next majority.
    js("""state.money=10000;tradeShares(state,plantAt(state,1),10);
          plantAt(state,1).offer={amount:200,reply:30};updateUI(true)""")
    flag.click()
    assert js('guidePlant(state).p.id!==1')
    js("plantAt(state,1).offer=null;updateUI(true)")
    assert js('guidePlant(state).price===stakeValue(plantAt(state,1),41)')
    assert primary.get_attribute('data-action') == 'followGoal:site-1'
    before = js('state.money')
    primary.click()
    assert js('state.money') == before
    page.locator('#win-plant [data-action="shares:41"]').click()
    flag.click()
    assert 'Nächste Mehrheit' in panel.inner_text() and '1 / 7' in panel.inner_text()
    js("""state.money=100000;
          for(let id=2;id<=magnateGoal;id++) tradeShares(state,plantAt(state,id),51);
          updateUI(true)""")
    assert 'Industriemagnat' in panel.inner_text() and '7 / 7' in panel.inner_text()
    primary.click()
    assert page.locator('#win-volumes').is_visible()
    assert not errors, errors
    print('Guide passed with all seven languages, five viewport sizes, first delivery, lab and takeovers.')
