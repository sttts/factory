"""Check language detection, live switching, persistence and save compatibility offline."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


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


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='fr-CA')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(game.as_uri(), timeout=20000)
        found_company(page)
        js = page.evaluate
        page.wait_for_function('document.documentElement.lang==="fr"')
        js('setSpeed(0)')
        picker = page.locator('#language')
        assert picker.input_value() == 'auto'
        assert picker.locator('option').count() == 8
        page.locator('header [data-panel=paper]').click()
        original = js('serialize(state)')
        assert js("saveLocal('manual')")

        page.locator('#counter').click()

        # Redraw the same open newspaper without mutating its saved articles or losing time.
        for code, tag, build, cans, title in locales:
            js("""tag=>{
              Object.defineProperty(navigator,'languages',{configurable:true,value:['nl',tag]})
              window.dispatchEvent(new Event('languagechange'))
            }""", tag)
            assert js("document.documentElement.lang") == ('zh-Hans' if code == 'zh' else code)
            hammer = page.locator('#tools #planToggle')
            assert hammer.text_content() == hammer.get_attribute('aria-label') == build
            assert cans in page.locator('#orderRows').text_content()
            assert cans not in page.locator('#counter').text_content()
            assert page.locator('#counter strong').text_content() == js("tr('Aufträge')")
            assert page.locator('#win-paper h2').text_content() == title
            assert 'Erna Kroll' in page.locator('#win-paper').text_content()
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
        assert 'Flujo' in production.text_content()
        production.click()
        page.locator('#win-production [data-fold=flow-settings] > summary').click()
        page.locator('[data-action="productionMode:rope"]').click()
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
        assert 'Flux de matières' in page.locator('#win-production .title').text_content()
        assert not errors, errors[:2]
        print(engine.name, 'all languages OK')


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
