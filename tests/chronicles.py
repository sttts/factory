"""Exercise the same dated decision in the dossier, archive and local paper."""

import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, select_language

root = Path(__file__).resolve().parents[1]


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1200, 'height': 850}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri())
        found_company(page, 'Anne von der langen Werkbank', 'Westfälische Blechwaren & Maschinenbau AG')
        js = page.evaluate
        js("""() => {
          setSpeed(0)
          panels.replaceChildren()
          state.hours=10
          advanceChronicle(state)
          openPanel('archive')
        }""")
        window = page.locator('#win-archive')
        assert js("state.chronicle[0].id") == 'evening'
        window.locator('[data-action="worker:0"]').click()
        assert page.locator('#win-worker .diary-entry').is_visible()
        assert js("""() => {
          const s=deserialize(serialize(state))
          s.hours=8
          closeTales(s)
          return s.chronicle[0].result==='yes' && !diaryLetter(s,{month:1})
        }""")
        js("state.hours=8;closeTales(state);panels.replaceChildren()")
        for code in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
            select_language(page, code)
            js("panels.replaceChildren();openPanel('archive')")
            entry = window.locator('.diary-entry')
            assert entry.is_visible()
            assert js("tr(diaryPages.get('evening')[1])") in entry.inner_text(), (code, entry.inner_text())
            for width, height in ((1280, 850), (768, 900), (390, 844)):
                page.set_viewport_size({'width': width, 'height': height})
                page.wait_for_timeout(70)
                assert entry.evaluate('n=>n.scrollWidth<=n.clientWidth+1'), (code, width)
                if '--capture' in sys.argv and code in ('de', 'ja') and width == 390:
                    window.screenshot(path=Path(gettempdir()) / f'factory-diary-{code}.png')
            assert js("state.chronicle.length===1 && state.chronicle[0].result==='yes'")
            js('panels.replaceChildren()')
        assert not errors, errors
        print('Chromium · signed journal, two outcomes, 7 languages × 3 widths OK')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        run(playwright.chromium)
