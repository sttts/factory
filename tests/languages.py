"""Check language detection, live switching, persistence and save compatibility offline."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import department, found_company, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')
locales = [
    ('de', 'de-CH', 'Bauen', 'Blechdosen', 'Blechstädter Tageblatt'),
    ('en', 'en-AU', 'Build', 'Tin cans', 'The Blechstadt Daily'),
    ('fr', 'fr-CA', 'Construire', 'Boîtes en fer', 'Le Quotidien de Blechstadt'),
    ('it', 'it-CH', 'Costruisci', 'Barattoli', 'Il Giornale di Blechstadt'),
    ('es', 'es-MX', 'Construir', 'Latas', 'El Diario de Blechstadt'),
    ('ja', 'ja-JP', '建設', 'ブリキ缶', 'ブレヒシュタット日報'),
    ('zh', 'zh-TW', '建造', '马口铁罐', '布莱希施塔特日报'),
]


def browser_language(page, tag):
    page.evaluate("""tag=>{
      Object.defineProperty(navigator,'languages',{configurable:true,value:['nl',tag]})
      window.dispatchEvent(new Event('languagechange'))
    }""", tag)


def check_trade_labels(page):
    js = page.evaluate

    # The first shipment is paid. A different supplier for future orders has just failed.
    js("""()=>{
        panels.replaceChildren()
        setHints('off')
        const s=state=startShift(state.identity,0,112350)
        chooseVendor(s,1)
        disaster(s,'Lieferantenpleite')
        updateUI(true)
    }""")
    purchase = page.locator('[data-deal=purchase]')
    menu = page.locator('#supplierMenu')
    browser_language(page, 'en-US')
    purchase.hover()
    tip = page.locator('#buttonHelp .stock-mode')
    assert tip.locator('strong').first.inner_text() == 'Meyer & Sons'
    assert tip.locator('s').inner_text() == 'Fair & Middling'
    purchase.click()
    assert menu.locator('#suppliers strong').all_inner_texts() == ['Meyer & Sons', 'Fair & Middling', 'Rush & Charge']
    for code, tag, *_ in locales:
        browser_language(page, tag)
        names = js('vendors.map(tr)')
        assert menu.locator('#suppliers strong').all_inner_texts() == names, code
        assert menu.locator('#inbound').inner_text().startswith(names[0])
        assert menu.locator('#inbound summary span b').first.inner_text() == names[0]
        assert menu.locator('#inbound summary small').first.inner_text() == js("tr('Markt')+' · '+tr('Lieferanten-Lkw')")
        assert menu.locator('.stock-mode s').inner_text() == names[1]
        assert names[1] in purchase.get_attribute('aria-description')
        assert menu.locator('[data-queue=close]').get_attribute('aria-label') == js("tr('Schließen')")
        assert menu.locator('[data-action=readingSize]').get_attribute('aria-label') == js("tr('Fenster maximieren')")

    # Keep the comparison open under the enquiry and its production checklist.
    menu.locator('#suppliers button').last.click()
    menu.locator('[data-supply=market]').click()
    market = page.locator('#win-market')
    market.locator('[data-fold=vendors] summary').click()
    market.locator('[data-action="reviewOffer:0"]').click()
    offer = page.locator('#win-product')
    offer.locator('[data-action="prepare:0"]').click()
    saved = js('serialize(state)')
    for code, tag, *_ in locales:
        browser_language(page, tag)
        names, pair = js("[vendors.map(tr), state.presses.map(p=>tr(p.name)).join(' + ')]")
        if code == 'en':
            assert pair == 'Base press + Lid press'
        assert market.locator('.vendor-options button span').all_text_contents() == names, code
        assert names[0] in market.locator('.incoming-order').text_content()
        assert offer.locator('.finish-line b').first.text_content() == pair
        assert pair in page.locator('#win-prepare .proposal-step strong').all_text_contents()
        assert js('state.vendor===2 && state.purchase.vendor===0')
        assert js('serialize(state)') == saved


def check_research_and_sale(page):
    # Render the actual controls. Matching a translated word alone can leave a German argument behind.
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        state=startShift(state.identity,0,112350)
        if(!addBuilding(state,footprint('bench',9,7,0))) throw Error('Missing packing table')
        observeReserve(state,true)
        selected=state.objects.find(o=>o.type==='bench')
        openPanel('object')
        openPanel('lab')
    }""")
    saved = js('serialize(state)')
    lab = page.locator('#win-lab')
    tree = page.locator('#win-labTree')
    back = tree.locator('[data-action="labView:list"]')
    for code, tag, *_ in locales:
        browser_language(page, tag)
        heading = lab.locator('.lab-section').nth(1).text_content()
        sale = page.locator('[data-action=reviewSale]').text_content().split(' · ')[0]
        lab.locator('[data-action="labView:tree"]').click()
        controls = [heading, back.text_content(), tree.locator('.lab-legend b').nth(1).text_content(),
                    tree.locator('[data-action="labZoom:all"]').get_attribute('aria-label'), sale]
        back.click()
        expected = js("""()=>[tr('Weitere Themen'),'‹ '+tr('Projektliste'),tr('Voraussetzung'),
            tr('Alles zeigen'),tr('{0} verkaufen').replace('{0}',tr('Packtisch'))]""")
        assert controls == expected, (code, controls, expected)
        if code != 'de':
            for word in ('Weitere Themen', 'Projektliste', 'Voraussetzung', 'Alles', 'verkaufen'):
                assert all(word not in label for label in controls), (code, word, controls)
        assert js('serialize(state)') == saved


def check_diagnostic_log(page):
    # Keep one saved trace across language changes, including coordinates, a delivery and a payday.
    js = page.evaluate
    saved = js("""()=>{
        const s=startShift(null,0,112350)
        observeFactoryLog(s)
        for(let i=0;i<2000;i++){
            tick(s)
            if(i%30===0) observeFactoryLog(s)
        }
        return serialize(s)
    }""")
    for code, tag, _, product, _ in locales:
        browser_language(page, tag)
        report = js("""saved=>{
            const s=deserialize(saved),before=serialize(s)
            const report=factoryReport(s)
            if(serialize(s)!==before) throw Error('Export changed the save')
            return report
        }""", saved)
        assert product in report and '120 × ' in report and '0/0/0/0/0' in report, (code, report[:500])
        assert '(-3,8 → -3,8,' in report and '0.0s)' in report, code
        assert report.count(js("tr('Meyer & Söhne')")) >= 2, code
        for label in ('Spielstand', 'Materialfluss', 'Bodenpresse', 'Kassenentwicklung', 'Löhne', 'Letzte Buchungen'):
            assert page.evaluate('label=>tr(label)', label) in report, (code, label)
        if code != 'de':
            for word in ('Spielstand', 'Störung', 'Forderungen', 'verladen', 'Weißblech', ' Tag ', 'wartet',
                         'unterwegs', 'Lieferungen', 'erwartet', 'an der Rampe', 'Laufauftrag', 'Löhne', 'Buchungen'):
                assert word not in report, (code, word, next(line for line in report.splitlines() if word in line))


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='fr-CA')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(game.as_uri(), timeout=20000)
        found_company(page, company='Bodenpresse + Deckelpresse')
        js = page.evaluate
        page.wait_for_function('document.documentElement.lang==="fr"')
        js('setSpeed(0)')
        picker = page.locator('#language')
        assert picker.input_value() == 'auto'
        assert picker.locator('option').count() == 8
        department(page, 'paper')
        original = js('serialize(state)')
        assert js("saveLocal('manual')")

        page.locator('#counter').click()

        # Redraw the same open newspaper without mutating its saved articles or losing time.
        for code, tag, build, cans, title in locales:
            browser_language(page, tag)
            assert js("document.documentElement.lang") == ('zh-Hans' if code == 'zh' else code)
            hammer = page.locator('#tools #planToggle')
            assert hammer.text_content() == hammer.get_attribute('aria-label') == build
            assert cans in page.locator('#orderRows').text_content()
            assert cans not in page.locator('#counter').text_content()
            assert page.locator('#counter strong').text_content() == js("tr('Aufträge')")
            assert page.locator('#win-paper h2').text_content() == title
            assert 'Erna Kroll' in page.locator('#win-paper').text_content()
            assert 'Bodenpresse + Deckelpresse' in page.locator('#win-paper .imprint').text_content()
            assert js('document.documentElement.scrollWidth<=innerWidth')
            assert js('serialize(state)') == original
            assert not errors, errors[:2]

        # Switch the menu itself without disturbing the current firm or closing the dialog.
        page.locator('#gameMenu').click()
        assert page.locator('#games #audio').is_visible() and picker.is_visible()
        assert page.locator('#menuTitle').inner_text() == '游戏菜单'
        picker.select_option('it')
        assert page.locator('#menuTitle').inner_text() == 'Menù'
        assert page.locator('#gamesTitle').inner_text() == 'Partite salvate'
        assert page.locator('#audio span').inner_text() == 'Audio spento'
        assert page.locator('#gameList [aria-current=true]').count() == 1
        page.keyboard.press('Escape')

        # A manual setting overrides browser changes and survives a reload, independently of saves.
        js("""Object.defineProperty(navigator,'languages',{value:['en-GB']})
            window.dispatchEvent(new Event('languagechange'))""")
        assert js("language==='it' && speed===0 && localStorage.getItem('factory-language')==='it'")
        page.reload(timeout=20000)
        page.wait_for_function('typeof speed !== "undefined" && speed===0')
        assert js('serialize(state)') == original
        assert picker.input_value() == 'it'
        page.locator('header [data-panel=clock]').click()
        assert page.locator('#gamesTitle').text_content() == 'Partite salvate'
        page.locator('#gameList [aria-current=true]').click()
        select_language(page, 'ja')
        js("restore(readSlot('manual'))")
        assert js("language==='ja' && state.job.qty===120 && state.workers.length===9")
        assert js("readSlot('manual')") == original

        # A map tool keeps the header inert. Browser-language changes must still redraw the open palette.
        select_language(page, 'auto')
        page.locator('#planToggle').click()
        page.locator('[data-category=cargo]').click()
        js("""Object.defineProperty(navigator,'languages',{configurable:true,value:['es-MX']})
            window.dispatchEvent(new Event('languagechange'))""")
        production = page.locator('[data-prerequisite=production]')
        assert 'Control de producción' in production.text_content()
        production.click()
        page.locator('#win-production [data-fold=flow-settings] > summary').click()
        page.locator('#win-production [data-fold=flow-settings] [data-action="productionMode:rope"]').click()
        assert js("state.productionMode==='rope'")
        page.locator('#win-production [data-action=close]').click()
        assert js("floorPlan.category==='cargo'")
        page.locator('#planToggle').click()
        select_language(page, 'es')
        js("""Object.defineProperty(navigator,'languages',{value:['fr-CA']})
            window.dispatchEvent(new Event('languagechange'))""")
        assert js("language==='es'")
        select_language(page, 'auto')
        assert js("language==='fr' && !localStorage.getItem('factory-language')")
        page.locator('#planToggle').click()
        page.locator('[data-category=cargo]').click()
        page.locator('[data-prerequisite=production]').click()
        assert 'Pilotage de la production' in page.locator('#win-production .title').text_content()
        page.locator('#win-production [data-action=close]').click()
        page.locator('#planToggle').click()
        check_trade_labels(page)
        check_research_and_sale(page)
        check_diagnostic_log(page)
        assert not errors, errors[:2]
        print(engine.name, 'all languages OK')


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
