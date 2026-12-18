"""Verify the public listing, Pages bundle under a project path and standalone file."""
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright


def check_listing(browser, site):
    # Link previews must work without running the game or reading a player's local company name.
    page = browser.new_page(java_script_enabled=False)
    html = page.goto(site).body()
    assert len(html) < 2_000_000
    title = page.title()
    assert title == page.locator('noscript h1').inner_text() == 'Factory Tycoon Deluxe'
    assert page.locator('noscript article').is_visible() and not page.locator('#gameMenu').is_visible()
    assert 'JavaScript' in page.locator('noscript').inner_text()
    root = 'https://playftd.com/'
    assert page.locator('link[rel=canonical]').get_attribute('href') == root
    meta = page.locator('head meta[content]').evaluate_all("""tags=>Object.fromEntries(
        tags.map(tag=>[tag.name||tag.getAttribute('property'),tag.content]))""")
    assert meta['og:title'] == title and meta['og:url'] == root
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


dist = Path(__file__).resolve().parents[1] / 'dist'
handler = partial(SimpleHTTPRequestHandler, directory=dist)
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw, pw.chromium.launch() as browser:
    Thread(target=server.serve_forever, daemon=True).start()
    site = f'http://127.0.0.1:{server.server_port}/site/'
    check_listing(browser, site)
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
    page.goto((dist / 'Factory.html').as_uri())
    assert page.locator('link[rel="icon"]').get_attribute('href').startswith('data:image/png;base64,')
    assert not page.locator('link[rel="manifest"],link[rel="apple-touch-icon"]').count()
    assert logo.evaluate("img => img.src.startsWith('data:image/png;base64,') && img.naturalWidth === 192")
    print('Pages launch icons, portable favicon and menu logo OK')
