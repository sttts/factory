"""Check the staged privacy notice without starting the game or reaching any provider."""
import re
import sys
from base64 import b64decode
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
site = root / 'dist' / 'site'
notice = 'https://factory.test/privacy.html'
languages = ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh')

# Read the contact used by the game's imprint without launching it.
imprint = re.search(r"atob\('([^']+)'\)", (root / 'game' / 'games.js').read_text())[1]
mailto = 'mailto:' + b64decode(imprint).decode().split('\n\n')[1]


def check(browser, width, javascript):
    touch = width < 500
    locale = 'nl-NL' if width == 320 else 'fr-FR'
    page = browser.new_page(viewport={'width': width, 'height': 800}, has_touch=touch, locale=locale,
                            is_mobile=touch and browser.browser_type.name != 'firefox',
                            java_script_enabled=javascript, service_workers='block')
    page.set_default_timeout(5000)
    failures = []
    page.on('pageerror', lambda error: failures.append(str(error)))

    # Serve only the notice and its local artwork, fonts and styles.
    def serve(route):
        request = route.request
        url = urlsplit(request.url)
        path = site / url.path.lstrip('/')
        document = request.resource_type == 'document' and request.url == notice
        asset = request.resource_type in ('image', 'stylesheet', 'font')
        if url.netloc == 'factory.test' and (document or asset) and path.is_file():
            return route.fulfill(path=path)
        failures.append(request.url)
        route.abort()

    page.context.route('**/*', serve)

    # Reading an empty store must fail the test just like saving to it.
    page.add_init_script("""(() => {
        window.storageAccess = []
        for (const key of ['localStorage', 'sessionStorage', 'indexedDB']) {
            const store = window[key]
            Object.defineProperty(window, key, {get() { storageAccess.push(key); return store }})
        }
    })()""")
    assert page.goto(notice).ok
    assert page.locator('article:visible h1').is_visible()
    expected = 'fr' if javascript and locale == 'fr-FR' else 'en'
    assert page.locator('article:visible').get_attribute('id') == expected
    assert not page.locator('iframe, #gameMenu, canvas').count()
    assert not page.locator('nav a:visible').count()

    # Keep the compact imprint title bar and its larger touch control.
    header = page.locator('header')
    assert header.evaluate('el => el.offsetHeight') == (44 if touch else 36)
    assert header.evaluate('el => getComputedStyle(el).fontSize') == '17px'
    assert page.locator('header select, nav summary').evaluate('el => el.offsetHeight') >= (38 if touch else 28)
    assert page.locator('article:visible h1').evaluate('el => parseFloat(getComputedStyle(el).fontSize)') <= 24

    # Visit every language through the controls a reader uses, including without JavaScript.
    headings = set()
    for code in languages:
        if javascript:
            picker = page.locator('header select')
            assert picker.input_value() == expected
            picker.select_option(code)
        else:
            summary = page.locator('nav summary')
            if not page.locator('nav details[open]').count():
                (summary.tap if touch else summary.click)()
            link = page.locator(f'nav a[href="#{code}"]')
            (link.tap if touch else link.click)()
        page.wait_for_url(notice + '#' + code)
        expected = code
        article = page.locator('article:visible')
        assert article.get_attribute('id') == code, (width, javascript, code)
        assert article.get_attribute('lang') == ('zh-Hans' if code == 'zh' else code)
        assert article.locator('section').count() == 6 and '{choice}' not in article.inner_text()
        headings.add(article.locator('h1').inner_text().strip())
        assert page.evaluate('document.documentElement.scrollWidth') <= width + 1, (width, code)

        # Inspect the source links without following them.
        links = page.locator('a:visible').evaluate_all('links => links.map(a => a.href)')
        assert mailto in map(unquote, links), (code, 'imprint contact missing')
        hosts = {urlsplit(link).hostname for link in links if link.startswith('https://')}
        for domain in ('github.com', 'playgama.com', 'cloudflare.com'):
            assert any(host == domain or host.endswith('.' + domain) for host in hosts), (code, domain)
    assert len(headings) == len(languages) and '' not in headings
    if javascript:
        accesses = page.evaluate('storageAccess')
        assert not accesses, accesses
    page.reload()
    assert page.locator('article:visible').get_attribute('id') == 'zh'
    if javascript:
        assert page.locator('header select').input_value() == 'zh'
        assert not page.evaluate('storageAccess')
    assert not page.context.cookies()
    assert not failures, failures
    page.close()


assert (site / 'privacy.html').is_file(), 'Run node tools/pack.mjs first'
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for width in (320, 390, 1366):
                for javascript in (False, True):
                    check(browser, width, javascript)
            print(engine.name, 'privacy notice in seven languages with and without JavaScript OK')
