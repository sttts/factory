"""Use the packed site and intercept every request, including the Playgama SDK."""
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from founding import department, found_company


dist = Path(__file__).resolve().parents[1] / 'dist'
site = dist / 'site'
origin = 'https://playftd.com'
publisher = 'p_95262761-8f37-402a-817f-3e24f435ff2c'
sdk = 'https://playgama.com/ads/v0.3.js?clid=' + publisher


def check(browser, mode, width, touch=False):
    preview = mode == 'preview'
    host = 'https://sttts.github.io' if mode == 'github' else origin
    page = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=touch, locale='de-DE')
    page.set_default_timeout(5000)
    failures, calls, requests = [], [], []
    page.on('pageerror', lambda error: failures.append(str(error)))
    page.on('console', lambda msg: calls.append(msg.text) if msg.text.startswith('slot:') else None)

    def handle(route):
        url = urlsplit(route.request.url)
        if route.request.url == sdk:
            requests.append('sdk')
            if mode == 'blocked':
                return route.abort()

            # A real vendor is never contacted. Check isolation and the exact options passed by press.html.
            return route.fulfill(content_type='application/javascript', body="""
                window.pgAds={init:async()=>{},requestPageAd:async options=>{
                    const ad=new EventTarget()
                    let isolated=false
                    try { void parent.document } catch { isolated=true }
                    console.log('slot:'+JSON.stringify(options)+':'+isolated)
                    document.getElementById(options.el).textContent='Test'
                    setTimeout(()=>ad.dispatchEvent(new Event('EVENT')),20)
                    return ad
                }}
            """.replace('EVENT', 'empty' if mode == 'empty' else 'rendered'))
        if url.netloc != urlsplit(host).netloc:
            failures.append(route.request.url)
            return route.abort()
        name = url.path.removeprefix('/factory/').lstrip('/') or 'index.html'
        if name.startswith('press'):
            requests.append(name)
        return route.fulfill(path=site / name)

    page.route('**/*', handle)
    page.goto(host + ('/factory/' if mode == 'github' else '/?paper=preview' if preview else '/'), timeout=30000)
    found_company(page)
    js = page.evaluate
    js('setSpeed(0)')
    department(page, 'paper', touch=touch)
    paper = page.locator('#win-paper')
    choice = paper.locator('#paperSupportChoice')
    slot = paper.locator('ftd-banner:visible')
    retro = paper.locator('.advert')
    joke = retro.inner_text()
    assert js('state.news[0].ad') in joke
    if mode == 'github':
        assert not choice.count() and not slot.count() and not requests and not failures
        page.close()
        return
    if preview:
        assert not choice.count()
    else:
        assert not choice.is_checked() and not slot.count() and not requests
        summary = paper.locator('.paper-support summary')
        (summary.tap if touch else summary.click)()
        if touch:
            choice.tap()
        else:
            choice.press('Space')
        assert choice.is_checked() and js('speed===0')
        (summary.tap if touch else summary.click)()

    if width == 320:
        assert not slot.count() and not requests
    else:
        if mode in ('empty', 'blocked'):
            paper.locator('ftd-banner[hidden]').first.wait_for(state='attached')
            assert not slot.count() and not paper.locator('iframe').count()
        else:
            slot.scroll_into_view_if_needed()
            frame = slot.locator('iframe')
            frame.content_frame.locator('.creative' if preview else '#placement:text("Test")').wait_for()
            # Firefox rounds the fractional top and bottom independently. Measure the CSS viewport itself.
            size = frame.evaluate('f=>[f.clientWidth,f.clientHeight]')
            assert size == ([320, 100] if touch else [300, 250]), size
            if '--capture' in sys.argv and preview:
                paper.screenshot(path=dist / f'paper-{width}.png')
        assert requests == (['press-preview.html'] if preview else ['press.html', 'sdk']), requests
    assert retro.inner_text() == joke and not failures, failures
    assert paper.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    if mode == 'live':
        position = 'banner_2' if touch else 'banner_1'
        size = '320,100' if touch else '300,250'
        expected = 'slot:{"el":"placement","type":"' + position + '","sizes":[[' + size + ']]}:true'
        assert calls == [expected], calls

        # A regular redraw or language change must not reload the paid frame.
        original = frame.element_handle()
        js('updateUI(true)')
        assert original.evaluate('f=>f.isConnected') and calls == [expected]
        for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            js('code=>{languageChoice=code;updateLanguage()}', language)
            assert original.evaluate('f=>f.isConnected')
            assert summary.inner_text() == js("tr('Externe Werbung an')")
            assert slot.locator('small').text_content() == frame.get_attribute('title') == js("tr('Werbung')")
        assert requests == ['press.html', 'sdk'] and calls == [expected]
        assert retro.inner_text() == joke

        # Reopening an issue, a rapid new issue and browsing the archive must not sell another impression.
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        assert not slot.count() and choice.is_checked()
        js("""()=>{
            state.month++
            state.time=state.month*MONTH
            publish(state)
            state.news[0].extra=false
            updateUI(true)
        }""")
        paper.locator('[data-action=today]').click()
        assert not slot.count()
        paper.locator('[data-action=older]').click()
        assert not slot.count() and requests == ['press.html', 'sdk']

        # Reload forgets the in-memory cooldown but remembers permission. Even then an automatic
        # opening and a special front page should not reach the SDK.
        page.reload(timeout=30000)
        js("""()=>{
            setSpeed(0)
            state.news[0].extra=true
            openPanel('paper')
        }""")
        assert choice.is_checked() and not slot.count()
        page.keyboard.press('Escape')
        js("state.news[0].extra=false;automaticWindow(state,'paper');updateUI(true)")
        assert not slot.count()
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        slot.scroll_into_view_if_needed()
        slot.locator('iframe').content_frame.locator('#placement:text("Test")').wait_for()
        assert requests == ['press.html', 'sdk'] * 2

        # Withdrawing permission removes the third-party context immediately.
        summary.click()
        choice.uncheck()
        assert not paper.locator('iframe').count() and not choice.is_checked()
        assert js("localStorage.getItem('factory-playgama-v1')==='no'")
        assert js('state.news[0].ad') in retro.inner_text()
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        assert not choice.is_checked() and not slot.count()
    assert not failures, failures
    page.close()


assert (site / 'ads.txt').read_text().strip() == f'playgama.com, {publisher}, DIRECT'
assert 'playgama.com/ads/' not in (dist / 'Factory.html').read_text()
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for mode, width in [('preview', 1366), ('preview', 390), ('preview', 320), ('github', 1366),
                                ('live', 1366), ('live', 360), ('empty', 1366), ('blocked', 1366)]:
                print(engine.name, mode, width, flush=True)
                check(browser, mode, width, width < 500)
