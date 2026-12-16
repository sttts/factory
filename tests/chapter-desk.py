"""Follow a company target, inspect the receipts and return from the order desk with the chapter intact."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, select_language

game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(engine, width, height):
    with engine.launch() as browser:
        mobile = width < 600
        page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=mobile)
        js = page.evaluate
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=40000)
        found_company(page, company='Froschwerke')
        panel = page.locator('#win-career')
        content = panel.locator('.content')

        def act(locator):
            if mobile:
                locator.tap()
            else:
                locator.click()

        def fold(key):
            return panel.locator(f'[data-fold="{key}"]')

        def capture(name, element=None):
            if element:
                element.evaluate("el=>el.scrollIntoView({block:'start'})")
            if '--capture' in sys.argv:
                page.screenshot(path=Path(gettempdir()) / f'factory-career-{name}-{width}.png')
            assert not errors, errors
            assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1')

        # Use the actual posting callbacks. Keep the third invoice open across a save while viewing an unrelated goal.
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            state=startShift(state.identity,1,112350)
            const s=state
            arrangeWorkshop(s,0)
            s.autoOrder=s.autoBuy=false
            s.time=15
            chooseAmbition(s,'automatic')
            for (const [name,amount,margin] of [['Blechmann',38,14],['Stahl & Sohn',24,8]]) {
                const a={name,amount,product:1,month:0,mainMargin:margin,qty:12,since:10}
                ensureLot(s,a,'manual')
                settleCustomer(s,a)
            }
            book(s,-52,'Löhne','payroll')
            const pending={name:'Emil Eisen',product:1,month:1,amount:17,mainMargin:5,qty:8,since:15}
            ensureLot(s,pending,'manual')
            s.accounts.push(pending)
            state=deserialize(serialize(s))
            updateUI(true)
            openPanel('career')
        }""")
        capture('goal')
        act(fold('career-payments').locator(':scope > summary'))
        act(fold('career-forecast').locator(':scope > summary'))
        capture('forecast', fold('career-forecast'))
        assert '2 / 3' in fold('career-payments').inner_text()
        assert '+27,00' in fold('career-forecast').inner_text(), fold('career-forecast').inner_text()
        act(fold('career-forecast').locator('[data-action="panel:order"]'))
        page.locator('#win-order').wait_for()
        assert fold('career-forecast').evaluate('el=>el.open')
        act(page.locator('#win-order [data-action=close]').first)
        assert fold('career-forecast').evaluate('el=>el.open')
        assert js("state.guideTarget.key==='automatic' && state.accounts.length===1 && !state.achievements.paidStreak")

        # Verify the same three paid orders against the two possible operating results.
        js("""()=>{
            const s=state
            s.time=MONTH-.001
            tick(s,step/secondsPerDay,true)
            refreshPanel(document.querySelector('#win-career'))
        }""")
        assert js('paidWindow(state)===2700&&positiveStreak(state)===3')
        capture('settled', fold('career-payments'))
        act(fold('keepsake-chapter1').locator(':scope > summary'))
        capture('certificate', fold('keepsake-chapter1'))
        certificate = fold('keepsake-chapter1').inner_text()
        assert 'Blechmann' in certificate and '+14,00' in certificate and '+5,00' in certificate, certificate
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert js("""()=>Object.values(chapterTitles).every(t=>language==='de'||messages.has(t))""")
            assert content.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
            if lang != 'de':
                text = content.inner_text()
                assert not any(key in text for key in ['Erinnerungen', 'Erster Gewinnmonat', 'Kein Zufallstreffer',
                                                        'Folgeauftrag', 'Drei Aufträge mit Gewinn']), (lang, text)

        # The star must point to the missing cash, even if an earlier period already earned the reserve.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.job=s.purchase=null
            s.autoOrder=s.autoBuy=false
            s.time=15
            careerFirst(s,'profit',{amount:8})
            careerFirst(s,'reserve',{amount:s.money,required:65})
            s.deliveries=3
            chooseAmbition(s,'auto')
            book(s,8,'Erlös','sale')
            book(s,-21,'Löhne','payroll')
            for(const amount of [38,24,17]) {
                if(amount===17) book(s,-82,'Löhne','payroll')
                const sale={name:'Z',product:1,month:0,amount,mainMargin:2,qty:1,spot:true}
                ensureLot(s,sale,'manual')
                settleCustomer(s,sale)
            }
            book(s,83-s.money,'Umbau','investment')
            checkChapters(s)
            state=deserialize(serialize(s))
            updateUI(true)
        }""")
        star = page.locator('#guide')
        assert star.get_attribute('data-goal') == 'paidCash'
        if mobile:
            act(star)
        else:
            star.focus()
            page.keyboard.press('Enter')
        guide = page.locator('#win-guide')
        guide.wait_for()
        text = guide.inner_text()
        assert all(n in text for n in ('-16,00', '-41,00', '41,01', '83,00')) and 'Fehlbetrag' not in text, text
        assert guide.locator('[data-action="followGoal:compare"]').first.is_visible()
        if '--capture' in sys.argv:
            page.screenshot(path=Path(gettempdir()) / f'factory-career-shortfall-{width}.png')
        act(guide.locator('[data-action="followGoal:compare"]').first)
        page.locator('#win-product').wait_for()
        assert js("state.money===83 && state.guideTarget.key==='paidCash' && !state.job")
        assert not errors, errors
        print(engine.name, width, 'chapter evidence, back, payment dates and seven languages passed', flush=True)


with sync_playwright() as pw:
    play(pw.chromium, 1366, 810)
    play(pw.webkit, 360, 800)
