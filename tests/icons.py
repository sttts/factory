"""Verify the public listing, Pages bundle under a project path and standalone file."""
import json
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright

from founding import department, found_company


def check_listing(browser, site):
    # Link previews must work without running the game or reading a player's local company name.
    page = browser.new_page(java_script_enabled=False)
    html = page.goto(site).body()
    assert len(html) < 2_000_000
    title = page.title()
    assert title == page.locator('#gameIntro h1').inner_text() == 'Factory Tycoon Deluxe'
    assert page.locator('#gameIntro').is_visible() and not page.locator('#gameMenu').is_visible()
    assert '1950' in page.locator('#gameIntro > p').inner_text()
    assert 'JavaScript' in page.locator('noscript').inner_text()
    root = 'https://playftd.com/'
    assert page.locator('link[rel=canonical]').get_attribute('href') == root
    meta = page.locator('head meta[content]').evaluate_all("""tags=>Object.fromEntries(
        tags.map(tag=>[tag.name||tag.getAttribute('property'),tag.content]))""")
    assert meta['og:title'] == title and meta['og:url'] == root
    assert 'noindex' not in meta['robots'].lower()
    assert meta['og:description'] == meta['description'] and '1950' in meta['description']
    assert meta['twitter:card'] == 'summary_large_image' and meta['og:image:alt']
    for field in ('title', 'description', 'image', 'image:alt'):
        assert meta['twitter:' + field] == meta['og:' + field]
    data = json.loads(page.locator('script[type="application/ld+json"]').text_content())
    website, game = data['@graph']
    assert website['@type'] == 'WebSite' and game['@type'] == 'VideoGame'
    assert website['name'] == game['name'] == title and website['url'] == game['url'] == root
    assert set(game['inLanguage']) == {'de', 'en', 'fr', 'it', 'es', 'ja', 'zh-Hans'}

    # Resolve advertised public paths against the staged files, with no external requests.
    cover = meta['og:image']
    assert cover.startswith(root) and cover == game['image']
    poster = page.goto(site + cover.removeprefix(root))
    assert poster.ok and poster.headers['content-type'] == meta['og:image:type']
    size = page.locator('img').evaluate('async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}')
    assert size == [int(meta['og:image:width']), int(meta['og:image:height'])]
    assert 'Sitemap: ' + root + 'sitemap.xml' in page.request.get(site + 'robots.txt').text()
    sitemap = ElementTree.fromstring(page.request.get(site + 'sitemap.xml').body())
    assert sitemap.findtext('{*}url/{*}loc') == root
    page.close()


def check_local_play(page, *, touch):
    # A local copy must stay independent of the consent service through founding, reading and resuming.
    page.locator('#registry[open]').wait_for(timeout=5000)
    found_company(page)
    page.evaluate('setSpeed(0)')
    department(page, 'paper', touch=touch)
    assert page.locator('#win-paper .advert').inner_text().strip()
    assert not page.locator('#win-paper iframe,ftd-banner').count()
    company = page.evaluate('gameId')
    page.reload()
    assert company and page.evaluate('gameId') == company
    assert not page.locator('#privacy,#privacyNotice,#privacyDialog').count()
    assert page.evaluate('!window.beforePlay && !window.__tcfapi && !window.__cfBeacon && !window.pbjs')


def check_crawl(browser, site):
    # Apply the Googlebot limit separately to the document and every decoded script and stylesheet.
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, locale='de-DE')
    failures = []
    page.on('pageerror', lambda error: failures.append(str(error)))

    def limit(route):
        url = urlsplit(route.request.url)
        if url.netloc != urlsplit(site).netloc or url.path.endswith('/factory-services.js'):
            failures.append(('unexpected local request', url.geturl()))
            return route.abort()
        if route.request.resource_type not in ('document', 'script', 'stylesheet'):
            return route.continue_()
        response = route.fetch()
        body = response.body()
        url = urlsplit(response.url)
        if not response.ok or len(body) >= 2_000_000:
            failures.append((url.path, response.status, len(body)))
        if route.request.resource_type in ('script', 'stylesheet'):
            if url.query != 'v=' + sha256(body).hexdigest()[:16]:
                failures.append(('stale asset', url.path))
        route.fulfill(response=response, body=body[:2_000_000])

    page.route('**/*', limit)
    page.goto(site)
    assert not failures, failures
    page.locator('#games[open] #gameIntro').wait_for(timeout=5000)
    assert page.locator('h1:visible').all_text_contents() == ['Factory Tycoon Deluxe']
    assert 'Fabrik' in page.locator('#gameIntro p').inner_text()
    assert page.locator('#games').evaluate('el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight')
    assert page.evaluate('Object.values(assets).every(img => img.naturalWidth > 0)')

    # Verify the separate production module from disk without letting the local game download it.
    services = urlsplit(page.locator('script[data-services]').get_attribute('data-services'))
    assert services.path == 'factory-services.js'
    module = (dist / 'site' / services.path).read_bytes()
    assert len(module) < 2_000_000 and services.query == 'v=' + sha256(module).hexdigest()[:16]
    page.locator('#newCompany').tap()
    check_local_play(page, touch=True)
    assert not failures, failures
    page.close()


def check_interrupted_start(browser, site):
    # A scripting browser ignores noscript even if the application never arrives.
    page = browser.new_page()
    page.route('**/*.js?*', lambda route: route.abort())
    page.goto(site)
    assert page.locator('body > #gameIntro h1').inner_text() == 'Factory Tycoon Deluxe'
    assert page.locator('#gameIntro p').is_visible()
    assert not page.locator('#games[open]').count()
    page.close()


dist = Path(__file__).resolve().parents[1] / 'dist'
handler = partial(SimpleHTTPRequestHandler, directory=dist)
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw, pw.chromium.launch() as browser:
    Thread(target=server.serve_forever, daemon=True).start()
    site = f'http://127.0.0.1:{server.server_port}/site/'
    check_listing(browser, site)
    check_interrupted_start(browser, site)
    check_crawl(browser, site)
    page = browser.new_page()
    page.goto(site)
    page.locator('#boxArt').wait_for()
    logo = page.locator('#gameMenu img')
    assert logo.evaluate("img => img.src.endsWith('/site/icons/android-192.png') && img.naturalWidth === 192")

    # Decode the linked images in Chromium, accounting for manifest-relative paths.
    page.evaluate("""async () => {
        const check = async (url, sizes) => {
            const image = new Image()
            image.src = url
            await image.decode().catch(() => { throw Error('Cannot decode ' + url) })
            const actual = image.naturalWidth + 'x' + image.naturalHeight
            if (!sizes.split(' ').includes(actual)) throw Error(url + ' decoded as ' + actual)
        }
        const favicons = document.querySelectorAll('link[rel="icon"]')
        if (favicons.length !== 2) throw Error('Expected ICO and PNG favicons')
        for (const link of favicons) await check(link.href, link.sizes.value)
        await check(document.querySelector('link[rel="apple-touch-icon"]').href, '180x180')
        const url = document.querySelector('link[rel="manifest"]').href
        const manifest = await (await fetch(url)).json()
        for (const path of [manifest.start_url, manifest.scope]) {
            if (new URL(path, url).href !== location.href) throw Error('Wrong launch URL or scope')
        }
        for (const icon of manifest.icons) await check(new URL(icon.src, url), icon.sizes)
        for (const size of ['192x192', '512x512']) {
            if (!manifest.icons.some(i => i.sizes === size && (i.purpose || 'any') === 'any')) throw Error(size)
        }
        if (!manifest.icons.some(i => i.purpose === 'maskable')) throw Error('Missing maskable icon')
    }""")

    # No manifest or external icons should accompany the portable copy.
    server.shutdown()
    requests = []
    page.on('request', lambda request: requests.append(request.url) if request.url.startswith(('http:', 'https:')) else None)
    page.route('http*/**', lambda route: route.abort())
    page.goto((dist / 'Factory.html').as_uri())
    assert page.locator('link[rel="icon"]').get_attribute('href').startswith('data:image/png;base64,')
    assert not page.locator('link[rel="manifest"],link[rel="apple-touch-icon"]').count()
    assert logo.evaluate("img => img.src.startsWith('data:image/png;base64,') && img.naturalWidth === 192")
    page.locator('#newCompany').click()
    check_local_play(page, touch=False)
    assert not requests, requests
    print('Pages listing, 2 MB search rendering, launch icons and tracking-free local play OK')
