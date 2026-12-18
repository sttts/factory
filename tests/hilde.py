"""Play Hilde's reception on the actual offline page. Capture each expression and opening route."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page, 'Annette Langermann', 'Werkzeugfabrik Morgenstern')
        js = page.evaluate
        js("setSpeed(0); panels.replaceChildren(); openPanel('office')")
        page.locator('#win-office [data-action="panel:reception"]').click()
        desk = page.locator('#win-reception')
        intro = desk.locator('.hilde-speech p')

        def act(key):
            btn = desk.locator(f'[data-action="hilde:{key}"]')
            assert btn.evaluate('el=>!!buttonHelp(el)'), key
            btn.click()

        def pose(face):
            assert desk.locator('.hilde-portrait').get_attribute('data-face') == face, (face, intro.inner_text())

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.mouse.move(2, 2)
                if page.locator('#coach .dismiss').is_visible():
                    page.locator('#coach .dismiss').click()
                desk.screenshot(path=Path(gettempdir()) / f'factory-hilde-{name}.png')

        pose('listen')
        page.wait_for_function("getComputedStyle(document.querySelector('.hilde-portrait')).backgroundImage.includes('webp')")
        first = intro.inner_text()
        capture('intro')
        act('next')
        act('go')
        assert page.locator('#win-order').is_visible()
        page.locator('#win-order [data-action="close"]').click()
        act('older')
        assert intro.inner_text() == first
        assert not desk.locator('[data-action="hilde:go"]').count()
        act('newer')
        assert intro.inner_text() != first
        js("book(state,-state.money-20,'Energie und Unterhalt');openPanel('reception')")
        pose('phone')
        assert js('hildeGesture(state)') == 'phone'
        capture('call')
        act('excuse')
        pose('laugh')
        js("book(state,30,'Eingang','sale');openPanel('reception')")
        pose('proud')
        js("book(state,-20,'Energie und Unterhalt');openPanel('reception')")
        pose('cover')
        assert js('hildeGesture(state)') == 'cover'
        capture('again')
        act('promise')
        pose('listen')
        js("state.month++;hildeDeadline(state);openPanel('reception')")
        pose('ice')
        capture('broken')
        js("book(state,20,'Eingang','sale');book(state,-50,'Löhne');state.assetValue=100000;checkLandmarks(state);openPanel('reception')")
        pose('ice')
        assert 'Frühschicht' in intro.inner_text()
        capture('car')
        js("book(state,55,'Eingang','sale');openPanel('reception')")
        assert 'Frühschicht' not in intro.inner_text()
        js("""()=>{
          state=startShift()
          state.money=20
          beginVisit(state,3,'boss')
          state.money=30000
          tradeShares(state,plantAt(state,3),51)
          state=deserialize(serialize(state))
          panels.replaceChildren()
          openPanel('reception')
        }""")
        pose('laugh')
        assert js("hildeGesture(state)==='chair' && document.querySelector('.hilde-caption').textContent.includes(siteAt(state,3).owner)")
        capture('chair')
        act('go')
        assert js("siteIndex===3 && !!document.getElementById('win-plant')")
        js("""()=>{
          state=startShift()
          state.accounts.push({since:0,month:1,amount:321,name:customers[1]})
          panels.replaceChildren()
          openPanel('reception')
        }""")
        act('next')
        act('next')
        assert '321' in desk.inner_text()
        act('go')
        assert '321' in page.locator('#win-account .hilde-receipt').inner_text()
        js("""()=>{
          state=startShift()
          state.workers[1].sick=1
          panels.replaceChildren()
          openPanel('reception')
        }""")
        pose('worry')
        act('go')
        assert js('personSerial===state.workers[1].serial')
        js("""()=>{
          state=startShift()
          state.assetValue=120000
          checkLandmarks(state)
          panels.replaceChildren()
          openPanel('reception')
        }""")
        pose('joy')
        capture('paid')
        js("state=startShift();state.money=-100;openPanel('reception')")
        for size in [(1366, 850), (820, 1024), (360, 740)]:
            page.set_viewport_size(dict(zip(['width', 'height'], size)))
            for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
                js("lang=>{panels.replaceChildren();setLanguage(lang);openPanel('reception');updateUI(true)}", lang)
                assert js("""()=>{
                  const q=document.querySelector('.hilde-speech p').innerText
                  return q===tr('„'+hildeText(hildeLines.get(state.hilde.history[0].id))+'“')
                }"""), (lang, intro.inner_text())
                assert desk.evaluate("""el=>{
                  const content=el.querySelector('.content'), face=el.querySelector('.hilde-portrait').getBoundingClientRect()
                  return face.width>=90&&content.scrollWidth<=content.clientWidth+1&&
                    !el.innerText.includes('undefined')&&[...el.querySelectorAll('button')].every(b=>buttonHelp(b))
                }"""), (lang, size, desk.inner_text())
                if (size[0], lang) in [(360, 'ja'), (820, 'fr'), (360, 'de')]:
                    capture(f'{size[0]}-{lang}')

        # A third overdue reminder reuses a joke and keeps the status, figures and shipping link.
        js("""()=>{
            panels.replaceChildren()
            state=startShift(state.identity)
            state.job.due=0
            for(let i=1;i<=3;i++) {
              state.time=i*MONTH
              state.month=i
              greetHilde(state)
            }
            state=deserialize(serialize(state))
        }""")
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            js("code=>{panels.replaceChildren();setLanguage(code);openPanel('reception');updateUI(true)}", code)
            expected = js("tr('„'+hildeText(hildeLines.get(state.hilde.history[0].id))+'“')")
            assert intro.inner_text() == expected
            caption = desk.locator('.hilde-caption').inner_text()
            assert js("tr('Überfällig')") in caption and '120' in caption
            assert js("state.hilde.history[0].brief && state.hilde.history.length===3")
        capture('reminder')
        act('go')
        assert page.locator('#win-shipping').is_visible()

        # Acknowledging a phone call leaves the post open until the player hires someone.
        js("""()=>{
          panels.replaceChildren()
          state=startShift()
          dispatch(state)
          state.money=500
          state.guidance=newGuidance()
          for(let i=0;i<3;i++) {
            if(routineSuggested(state,'buying')) throw Error('Purchasing suggested before third delivery')
            manualRoutine(state,'buying')
            receivePractice(state,{product:state.product,practice:true})
          }
          chooseCall(state,businessAdvice(state).filter(c=>c.role==='buying'),0)
          finishCall(state,'read')
          state=deserialize(serialize(state))
          openPanel('reception')
        }""")
        card = desk.locator('[data-decision="expansion.manage.buying"]')
        assert card.is_visible()
        assert desk.locator('.hilde-questions').evaluate('''el=>el.getBoundingClientRect().bottom<=
          el.closest('.hilde-note').querySelector('.hilde-speech').getBoundingClientRect().top''')
        card.locator('[data-call=decide-later]').click()
        card.locator('[data-call=remind-5]').click()
        assert '5:00' in card.locator('summary').inner_text()
        card.locator('[data-call=do-automation]').click()
        market = page.locator('#win-market')
        market.locator('.title [data-action=close]').click()
        assert card.is_visible()
        card.locator('[data-call=do-automation]').click()
        market.locator('[data-action=autoBuy]').click()
        assert js("state.autoBuy && !executive(state,'buying')")
        market.locator('.title [data-action=close]').click()
        assert desk.is_visible() and not card.count()
        assert js("!executive(state,'buying') && !managementSalary(state)")
        assert not errors, errors
        print(engine.name, 'reception, bank callbacks, payroll, rival, worker, invoice and 21 layouts OK', flush=True)


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
