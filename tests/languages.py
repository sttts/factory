"""Check language detection, live switching, persistence and save compatibility offline."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company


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

        # A manual setting overrides browser changes and survives a reload, independently of saves.
        picker.select_option('it')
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
        picker.select_option('ja')
        js("restore(readSlot('manual'))")
        assert js("language==='ja' && state.job.qty===120 && state.workers.length===9")
        assert js("readSlot('manual')") == original
        page.locator('[data-tool=cargo]').click()
        picker.select_option('es')
        assert page.locator('[data-choice=production]').text_content() == 'Flujo y cuellos de botella'
        page.locator('[data-choice=production]').click()
        page.locator('[data-action="productionMode:rope"]').click()
        assert js("state.productionMode==='rope'")
        picker.select_option('auto')
        assert js("language==='fr' && !localStorage.getItem('factory-language')")
        assert 'Flux de matières' in page.locator('#win-production .title').text_content()
        assert not errors, errors[:2]
        print(engine.name, 'all languages OK')


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
