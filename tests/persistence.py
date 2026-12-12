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


def choose(page, slot):
    page.locator(f'#gameList [data-game="{slot}"]').click()
    page.wait_for_function('hasControl && !games.open')


def focus(page):
    # Headless browsers report all pages as focused. Exercise the browser focus event explicitly.
    page.evaluate("window.dispatchEvent(new Event('focus'))")
    page.wait_for_function('hasControl')


def check_restart(page):
    js = page.evaluate

    def restart():
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        page.locator('#directorName').fill('Stefan')
        page.locator('#companyName').fill('Dosen und mehr')

    # Cancelling either way must preserve the whole old factory, including the viewport.
    js("""addBuilding(state,footprint('bench',8,8,0));state.money=140
          Object.assign(camera,{u:120,v:175,zoom:1.6});overlay='Wartung';saveLocal('manual')""")
    old = js('snapshot()')
    manual = js('readSlot("manual")')
    for escape in (False, True):
        restart()
        assert page.locator('#registry').is_visible()
        if escape:
            page.keyboard.press('Escape')
        else:
            page.locator('#registrySecondary').click()
        assert not page.locator('#registry[open],#games[open]').count()
        assert js('snapshot()') == old == js('readSlot("resume")')

    # Blur freezes a visible browser too. Returning must not run the missed time, or unpause manually.
    js("setSpeed(2);window.dispatchEvent(new Event('blur'))")
    stopped = js("state.time")
    page.wait_for_timeout(450)
    assert js("!hasControl && speed===2 && state.time") == stopped
    focus(page)
    page.wait_for_function('t=>state.time>t', arg=stopped)
    assert js("state.time") - stopped < .5
    js("setSpeed(0);window.dispatchEvent(new Event('blur'))")
    focus(page)
    assert js('speed===0')

    # A second page can adopt this firm while the first page still has an unfinished form.
    restart()
    slot = js('gameId')
    sibling = page.context.new_page()
    sibling.goto(page.url)
    choose(sibling, slot)
    assert sibling.evaluate('state.money===140 && state.objects[0].type==="bench"')
    sibling.evaluate('state.money=171;saveLocal("resume")')
    page.wait_for_function('!hasControl && state.money===171')
    assert page.locator('#companyName').input_value() == 'Dosen und mehr'
    assert js('!saveLocal("resume") && !saveWarning')
    focus(page)
    page.locator('#registrySecondary').click()
    assert js('state.money===171 && state.objects[0].type==="bench" && !speed && !saveWarning')

    # The outgoing leader hands over even changes since its last autosave.
    js("state.money=188")
    focus(sibling)
    assert sibling.evaluate('state.money===188')
    assert js('!hasControl && !saveLocal("manual")')
    focus(page)
    restart()
    page.locator('#register').click()
    page.wait_for_function('hasControl && !registry.open')
    assert js('state.identity.companyName==="Dosen und mehr" && state.money===200 && state.month===0')
    assert js('!state.objects.length && !state.remodel && speed===1 && overlay==="Keine" && camera.zoom===1')
    assert js('!readSlot("manual") && !readSlot("autosave")')
    fresh = js('gameId')
    assert fresh != slot
    js("setSpeed(0);saveLocal('resume')")
    page.reload()
    page.wait_for_function('hasControl')
    assert js('state.identity.directorName==="Stefan" && !state.objects.length && state.money===200')

    # Different games have independent save files and control locks, even in one profile.
    focus(sibling)
    assert sibling.evaluate('gameId') == slot
    assert sibling.evaluate('state.money===188 && hasControl')
    assert js('state.money===200 && hasControl')
    sibling.close()
    js("id=>localStorage.setItem(slotKey('saved',id),Date.now()-3*60000)", slot)
    page.locator('header [data-panel=clock]').click()
    assert page.locator('#gameList button').first.get_attribute('data-game') == fresh
    assert page.locator('#gameList time').first.inner_text() == 'Gerade eben'
    assert page.locator(f'#gameList [data-game="{slot}"] time').inner_text() == 'vor 3 Minuten'
    assert not page.locator('[data-action=import],[data-action=export]').count()
    choose(page, slot)
    assert js('readSlot("manual")') == manual
    assert js('!speed && state.money===188 && state.objects[0].type==="bench" && camera.zoom===1.6')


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
        page.wait_for_function('hasControl')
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
        choose(page, 'main')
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
        choose(sibling, 'main')
        sibling.locator('#registrySecondary').click()
        assert sibling.evaluate('state.money===902')
        sibling.evaluate('state.money=915;saveLocal("resume")')
        page.wait_for_function('!hasControl && state.money===915 && !saveWarning')
        assert js('!saveLocal("resume")')
        page.goto(origin + '/previous')
        assert sibling.evaluate('JSON.parse(readSlot("resume")).state.money===915')
        sibling.close()

        # Keep a future version or broken file intact even if this build is opened and closed again.
        for broken in ['{"format":"factory","version":999,"state":{}}', '{truncated']:
            js("text=>localStorage.setItem('factory-resume',text)", broken)
            page.goto(origin + '/factory/')
            page.wait_for_function('hasControl && gameId==="main"')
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
        page.wait_for_function('hasControl && gameId==="main"')
        page.locator('#registrySecondary').click()
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        found_company(page)
        js('setSpeed(0)')
        page.reload()
        assert js('state.debt===0 && !state.doors.has(6) && speed===0')
        assert js('readSlot("autosave","main")') == legacy
        page.wait_for_function('hasControl')
        check_restart(page)
        assert not errors, errors[:3]
        print(engine.name, 'persistence OK')


with ThreadingHTTPServer(('127.0.0.1', 0), Site) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
            check(engine, 'http://127.0.0.1:' + str(server.server_port))
    finally:
        server.shutdown()
