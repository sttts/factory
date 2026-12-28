"""Check the standalone privacy notice and the round trip from the packaged game."""
import json
import re
import sys
from base64 import b64decode
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import Error, sync_playwright


root = Path(__file__).resolve().parents[1]
site = root / 'dist' / 'site'
notice = 'https://factory.test/privacy.html'
languages = ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh')

# Read the contact used by the game's imprint without launching it.
imprint = re.search(r"atob\('([^']+)'\)", (root / 'game' / 'games.js').read_text())[1]
mailto = 'mailto:' + b64decode(imprint).decode().split('\n\n')[1]


# A withdrawal route must match the actual controls in each game language.
def translated_row(file, label):
    rows = (root / 'game' / file).read_text().splitlines()
    return next(row.split('|') for row in rows if row.startswith(label + '|'))


withdrawal_steps = (
    translated_row('lang-windows.js', 'Spielmenü'),
    translated_row('lang-consent.js', 'Impressum & Datenschutz'),
    translated_row('lang-consent.js', 'Datenschutzeinstellungen'),
)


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
    height = header.evaluate('el => el.offsetHeight')
    assert height == (44 if touch else 36), (width, javascript, height)
    if width == 320:
        assert header.evaluate("""el => {
            const style = document.createElement('style')
            style.textContent = 'header,nav summary,nav select{font-family:monospace}'
            document.head.append(style)
            const height = el.offsetHeight
            style.remove()
            return height
        }""") == 44
    assert header.evaluate('el => getComputedStyle(el).fontSize') == '17px'
    assert page.locator('header select, nav summary').evaluate('el => el.offsetHeight') >= (38 if touch else 28)
    assert page.locator('article:visible h1').evaluate('el => parseFloat(getComputedStyle(el).fontSize)') <= 24
    close = header.locator('.home')
    assert close.inner_text() == '×'
    assert close.evaluate('el => el.offsetHeight === el.offsetWidth && el.offsetWidth') == (38 if touch else 26)
    assert close.evaluate("""el=>{
        const key=el.getBoundingClientRect()
        return Math.abs(key.left-el.previousElementSibling.getBoundingClientRect().right-key.width/2)<.5
    }""")

    # Visit every language through the controls a reader uses, including without JavaScript.
    headings = set()
    for index, code in enumerate(languages):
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
        if javascript:
            label = article.locator('.home').text_content()
            assert close.get_attribute('title') == close.get_attribute('aria-label') == label
        assert article.get_attribute('id') == code, (width, javascript, code)
        assert article.get_attribute('lang') == ('zh-Hans' if code == 'zh' else code)
        sections = article.locator('section')
        assert sections.count() == 9
        content = article.inner_text()
        assert '{choice}' not in content and 'InMobi' not in content
        choice, analytics, ads = sections.nth(2), sections.nth(3), sections.nth(4).inner_text()
        assert 'Cloudflare Zaraz' in choice.inner_text() and 'IAB TCF' in choice.inner_text()
        assert 'InMobi Choice' not in content
        assert choice.locator('b').inner_text() == ' → '.join(step[index] for step in withdrawal_steps), code
        assert analytics.locator('strong').first.inner_text() == 'Cloudflare Web Analytics'
        measurement = analytics.inner_text()
        locale = next(tag for tag in game_purpose['name'] if tag.startswith(code + '-'))
        assert game_purpose['description'][locale] in measurement and game_purpose['name'][locale] in measurement
        assert all(term in measurement for term in ('Cloudflare Web Analytics', 'TDDDG')), code
        issue_change = {
            'de': 'beim Öffnen oder Wechseln der Ausgabe',
            'en': 'Opening the newspaper or changing issues',
            'fr': 'Ouvrir le journal ou changer de numéro',
            'es': 'Al abrir el periódico o cambiar de edición',
            'it': 'Aprire il giornale o cambiare edizione',
            'ja': '新聞を開いたときや別の号に切り替えたとき',
            'zh': '打开报纸或切换期号',
        }
        assert all(term in ads for term in ('Playgama', 'Prebid.js', 'jsDelivr', issue_change[code])), code
        headings.add(article.locator('h1').inner_text().strip())
        assert page.evaluate('document.documentElement.scrollWidth') <= width + 1, (width, code)

        # Inspect the source links without following them.
        links = page.locator('a:visible').evaluate_all('links => links.map(a => a.href)')
        assert mailto in map(unquote, links), (code, 'imprint contact missing')
        hosts = {urlsplit(link).hostname for link in links if link.startswith('https://')}
        assert 'https://developers.cloudflare.com/zaraz/consent-management/iab-tcf-compliance/' in links
        assert 'https://playgama.com/supply-dpa' in links
        assert 'https://crossindie.com/privacy' in links
        assert purposes['oBmD']['description'][locale] in sections.nth(5).inner_text(), code
        for domain in ('github.com', 'cloudflare.com', 'jsdelivr.com', 'prebid.org', 'iabeurope.eu'):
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

    # A direct visit has no game tab. The same key works as a link without scripts.
    page.route('https://factory.test/', lambda route: route.fulfill(content_type='text/html', body='Game'))
    (close.tap if touch else close.click)()
    page.wait_for_url('https://factory.test/')
    assert not failures, failures
    page.close()


def check_return(browser, width):
    touch = width < 500
    page = browser.new_page(viewport={'width': width, 'height': 820}, has_touch=touch, locale='de-DE',
                            is_mobile=touch and browser.browser_type.name != 'firefox')
    page.set_default_timeout(10000)
    home = 'https://playftd.com/'
    launches = []
    external = []

    # Keep the sheet and the standalone page on the packaged site and detect a second game launch.
    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != 'playftd.com':
            external.append(route.request.url)
            return route.abort()
        name = url.path.lstrip('/') or 'index.html'
        if name == 'index.html':
            launches.append(route.request.url)
        return route.fulfill(path=site / name)

    page.context.route('**/*', serve)
    page.goto(home + '?test=imprint', wait_until='domcontentloaded', timeout=60000)
    if touch:
        # A fresh splash in landscape must leave space for the longer public imprint label.
        page.set_viewport_size({'width': 568, 'height': 320})
        page.locator('#reportToggle').tap()
        assert page.locator('#reportToggle span').is_hidden()
        assert page.locator('#showImprint').evaluate('el=>el.offsetHeight<=44 && el.scrollWidth<=el.clientWidth')
        assert page.locator('#reportMenu').is_visible() and page.locator('#reportCopy').is_hidden()
        page.set_viewport_size({'width': width, 'height': 820})
    button = page.locator('#showImprint')
    (button.tap if touch else button.click)()
    assert page.locator('#reportMenu').is_hidden()
    link = page.locator('#privacyLink')

    # A normal click preserves the underlying imprint, its position and the original game tab.
    imprint = page.locator('#imprint')
    original = imprint.bounding_box()
    (link.tap if touch else link.click)()
    reader = page.locator('#privacyNotice[open]')
    body = reader.locator('iframe').content_frame
    body.locator('#de h1').wait_for()
    assert reader.evaluate("d=>d.matches(':modal')") and page.context.pages == [page]

    # Opening the notice focuses its title, leaving the red key styled like the other game windows.
    assert reader.evaluate("""d=>{
        const key=d.querySelector('button'),style=getComputedStyle(key)
        const reference=getComputedStyle(document.getElementById('closeImprint'))
        return document.activeElement===d.querySelector('strong')&&style.outlineStyle==='none'&&
            ['backgroundColor','border','borderRadius','boxShadow','fontSize','width'].every(k=>style[k]===reference[k])
    }""")
    note = reader.locator('.privacy-note')
    for code in languages:
        reader.locator('select').select_option(code)
        body.locator(f'#{code} h1').wait_for()
        assert body.locator('article:visible').count() == 1
        summary = body.locator(f'#{code} .summary')
        summary.wait_for(state='visible' if touch else 'hidden')
        if touch:
            assert not note.is_visible()
        else:
            line = body.locator(f'#{code}').get_attribute('data-hilde')
            assert line and line != summary.locator('p').text_content()
            page.wait_for_function("text=>document.querySelector('#privacyNotice .privacy-note b + span').textContent===text", arg=line)
            assert note.is_visible() and note.locator('b').text_content() == 'Hilde Band'
            assert note.evaluate("""n=>{
                const box=n.getBoundingClientRect(),reader=n.nextElementSibling.getBoundingClientRect()
                return box.left>=0&&box.right<reader.left&&box.bottom<=innerHeight&&n.scrollHeight<=n.clientHeight+1
            }""")
        assert page.evaluate('language') == 'de'
    key = reader.locator('button')
    (key.tap if touch else key.click)()
    reader.wait_for(state='detached')
    assert imprint.bounding_box() == original and link.evaluate("a=>document.activeElement===a")
    assert launches == [page.url] and not external

    # Follow the public URL independently, as when opened from the browser's link menu.
    with page.expect_popup() as popup:
        link.evaluate("""a=>{
            const tab=a.cloneNode(true)
            tab.removeAttribute('id')
            a.after(tab)
            tab.click()
            tab.remove()
        }""")
    policy = popup.value
    policy.wait_for_url(home + 'privacy.html#de')
    assert policy.evaluate('window.opener === null')
    close = policy.locator('header .home')
    assert close.get_attribute('title') == 'Zurück zum Spiel'
    policy.locator('header select').select_option('fr')
    policy.wait_for_url(home + 'privacy.html#fr')

    # Firefox can close the target before Playwright acknowledges the final input.
    with policy.expect_event('close', timeout=5000):
        try:
            if touch:
                close.tap()
            else:
                close.press('Enter')
        except Error:
            if not policy.is_closed():
                raise
    assert launches == [page.url] and page.context.pages == [page]
    assert not external, external
    assert page.locator('#imprint[open]').is_visible() and link.is_visible()
    page.locator('#closeImprint').click()
    assert page.locator('#games[open]').is_visible()
    page.close()


consent = json.loads((root / 'tools/zaraz-consent.json').read_text())['consent']
assert consent['enabled'] and consent['tcfCompliant'] and not consent['hideModal']
purposes = consent['purposesWithTranslations']
advertising = json.loads((root / 'tools/newspaper-ads.json').read_text())
active_purpose = advertising['providers'][advertising['active']]['purpose']
assert advertising['crossIndie']['purpose'] == 'oBmD'
assert set(purposes) == {'ftdWeb1', 'ftdGame1', active_purpose, 'oBmD'}
assert len({purpose['order'] for purpose in purposes.values()}) == len(purposes)
assert {lang.split('-')[0] for lang in purposes['ftdGame1']['name']} == set(languages)
game_purpose = purposes['ftdGame1']
for purpose in purposes.values():
    assert set(purpose['name']) == set(purpose['description']) == set(game_purpose['name'])
assert (site / 'privacy.html').is_file(), 'Run node tools/pack.mjs first'
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for width in (320, 390, 1366):
                for javascript in (False, True):
                    check(browser, width, javascript)
            for width in (390, 1366):
                check_return(browser, width)
            print(engine.name, 'seven-language privacy notice, direct entry and return to the game OK')
