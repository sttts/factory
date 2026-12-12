"""Exercise browser storage at the same URL across releases, reloads and competing tabs."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sys
from threading import Thread
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
legacy = (root / 'tests/fixtures/factory-1.json').read_text()
game = (root / 'dist/Factory.html').read_bytes()


class Site(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/factory/', '/previous'):
            self.send_error(404)
            return
        data = game if self.path == '/factory/' else b'<!doctype html><title>Factory 1</title>'
        self.send_response(200)
        self.send_header('Content-type', 'text/html; charset=utf-8')
        self.send_header('Content-length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def check(engine, origin):
    errors = []
    with engine.launch() as browser:
        context = browser.new_context(locale='de-DE')
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        context.set_default_timeout(12000)
        page = context.new_page()
        js = page.evaluate

        # A first-edition monthly checkpoint is resumed and converted without touching its original.
        page.goto(origin + '/previous')
        js("text=>localStorage.setItem('factory-autosave',text)", legacy)
        page.goto(origin + '/factory/')
        assert js('speed===0 && state.debt===100 && state.doors.has(6)')
        assert js('JSON.parse(readSlot("resume")).version') == 2
        assert js('readSlot("autosave")') == legacy
        assert js('JSON.parse(serialize(state)).state') == json.loads(legacy)['state']

        page.locator('#registrySecondary').click()

        # Unload between periodic writes. The next page should also restore the paused viewport.
        now = js("""()=>{
            for(let i=0;i<101;i++)tick(state)
            state.money=431
            Object.assign(camera,{u:-340,v:138,zoom:1.75})
            overlay='Verkehr'
            return snapshot()
        }""")
        page.goto(origin + '/previous')
        assert js('localStorage.getItem("factory-resume")') == now
        page.close()
        page = context.new_page()
        js = page.evaluate
        page.goto(origin + '/factory/')
        page.locator('#registrySecondary').click()
        assert js('snapshot()') == now
        assert js('!document.querySelector("#win-welcome")')

        # Time can also run. Offline time must not be added to the first animation frame.
        js('setSpeed(2)')
        page.reload()
        page.locator('#registrySecondary').click()
        assert js('speed===2 && state.time>=16 && state.time<22')
        js('setSpeed(0);state.money=902')
        page.wait_for_function('JSON.parse(readSlot("resume")).state.money===902')

        # A stale tab closing last must not rewind the newer save.
        sibling = context.new_page()
        sibling.goto(origin + '/factory/')
        sibling.locator('#registrySecondary').click()
        assert sibling.evaluate('state.money===902')
        sibling.evaluate('state.money=915;saveLocal("resume")')
        page.wait_for_function('saveWarning===otherTab')
        page.goto(origin + '/previous')
        assert sibling.evaluate('JSON.parse(readSlot("resume")).state.money===915')
        sibling.close()

        # Keep a future version or broken file intact even if this build is opened and closed again.
        for broken in ['{"format":"factory","version":999,"state":{}}', '{truncated']:
            js("text=>localStorage.setItem('factory-resume',text)", broken)
            page.goto(origin + '/factory/')
            assert js('speed===0 && state.money===275 && protectedSlot==="resume"')
            assert page.locator('#win-welcome').is_visible()
            assert js('!saveLocal("resume") && !saveLocal("autosave")')
            page.reload()
            assert js('readSlot("resume")') == broken
            page.locator('#win-welcome [data-action=autosave]').click()
            assert js('readSlot("recovery")') == broken
            assert js('JSON.parse(readSlot("resume")).version===2')
            page.goto(origin + '/previous')

        # A freshly started firm replaces the session, while the named monthly slot survives.
        page.goto(origin + '/factory/')
        page.locator('#registrySecondary').click()
        page.locator('header [data-panel=clock]').click()
        page.locator('[data-action="panel:restart"]').click()
        page.locator('[data-action=reset]').click()
        found_company(page)
        js('setSpeed(0)')
        page.reload()
        assert js('state.debt===0 && !state.doors.has(6) && speed===0')
        assert js('readSlot("autosave")') == legacy
        assert not errors, errors[:3]
        print(engine.name, 'persistence OK')


with ThreadingHTTPServer(('127.0.0.1', 0), Site) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
            check(engine, 'http://127.0.0.1:' + str(server.server_port))
    finally:
        server.shutdown()
