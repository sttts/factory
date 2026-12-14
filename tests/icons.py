"""Verify the Pages bundle under a project path and the standalone file without a server."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


dist = Path(__file__).resolve().parents[1] / 'dist'
handler = partial(SimpleHTTPRequestHandler, directory=dist)
with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw, pw.chromium.launch() as browser:
    Thread(target=server.serve_forever, daemon=True).start()
    page = browser.new_page()
    page.goto(f'http://127.0.0.1:{server.server_port}/site/')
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
