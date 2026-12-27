"""Check which parts of the packaged desk lose colour during a pause."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company, playback, press


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(page, width, engine, touch):
    page.set_default_timeout(10000)
    js = page.evaluate

    def choose(selector):
        press(page.locator(selector), touch=touch)

    def picture(*expected):
        # The native top layer escapes the body filter. Check the actual dialog and both map canvases.
        filtered = js("""async()=>{
            await new Promise(requestAnimationFrame)
            const nodes=document.querySelectorAll('body,header,footer,#world,#payments,#windows .window,#officeCall,dialog[open]')
            const muted=[...nodes].filter(n=>getComputedStyle(n).filter.includes('grayscale'))
            return muted.map(n=>n.id||n.localName)
        }""")
        assert filtered == list(expected), (filtered, expected, js("[speed,clockRunning(),state.guidance?.call?.topic]"))

    def capture(name):
        if '--capture' in sys.argv:
            page.screenshot(path=game.parent / f'pause-{engine}-{width}-{name}.png', scale='css')

    page.goto(game.as_uri(), timeout=30000)
    page.locator('#games.splash[open]').wait_for()
    picture()
    choose('#newCompany')
    picture()
    found_company(page, touch=touch)
    js("setHints('off')")
    picture()

    # A paused order remains operable. Two nested dialogs block it without losing its expanded section.
    playback(page, 0, touch=touch)
    choose('#counter')
    history = '#win-order [data-fold=order-history]'
    picture('world', 'payments')
    capture('manual')
    choose(history + ' > summary')
    stamp = js('state.time')
    choose('#gameMenu')
    picture('body')
    choose('#showAbout')
    picture('body', 'games')
    choose('#aboutPoster')
    picture('body', 'games', 'about')
    choose('#closePoster')
    picture('body', 'games')
    choose('#closeAbout')
    picture('body')
    choose('#leaveGames')
    picture('world', 'payments')
    assert page.locator(history).evaluate('el=>el.open') and js('state.time') == stamp

    # A real demand disables the whole desk. Paying it returns to the manual pause.
    js("""()=>{
        state=startShift(state.identity)
        state.month=state.network.lastMonth=24
        state.time=24*MONTH
        state.money=1000
        finishTalks(state,{from:2,to:6,kind:'alliance'})
        updateUI(true)
    }""")
    picture('body')
    capture('decision')
    choose('#win-boycott [data-action="aid:pay"]')
    picture('world', 'payments')
    assert js('state.money===960 && !speed && !decisionDesk.open')
    choose('#win-order .title [data-action=close]')

    # Start a fresh order. The earlier test advanced two years, so that one is severely overdue.
    js("state=startShift(state.identity);state.guidance=newGuidance();state.guidance.level=0;updateUI(true)")

    # The plan and the heat display need their colours. Opening the chooser alone changes nothing.
    choose('[data-tool=plan]')
    picture()
    page.keyboard.press('Escape')
    picture('world', 'payments')
    choose('[data-tool=overlays]')
    picture('world', 'payments')
    choose('[data-layer=conditions]')
    picture()
    choose('[data-filter=Keine]')
    choose('[data-layer-close]')
    picture('world', 'payments')

    playback(page, 2, touch=touch)
    page.wait_for_function('clockRunning() && state.time>0')
    picture()

    # Hilde and her linked bank file keep the same pause, independently of the selected speed.
    js("""()=>{
        book(state,-foundingCash-45,'Miete','service')
        advanceClock(1)
        updateUI(true)
    }""")
    page.locator('#officeCall[data-subject=cash]').wait_for()
    assert js('!clockRunning() && speed===2')
    stamp = js('state.time')
    picture('world', 'payments')
    capture('hilde')
    choose('#officeCall [data-call=do-bank]')
    picture('world', 'payments')
    choose('#win-bank .title [data-action=close]')
    assert js('state.time') == stamp
    choose('#officeCall [data-call=read]')
    picture()
    assert js('clockRunning() && speed===2')


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for width, height, touch in [(1366, 768, False), (360, 780, True)]:
                page = browser.new_page(viewport=dict(width=width, height=height), locale='de-DE',
                                        is_mobile=touch and engine.name != 'firefox', has_touch=touch)
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                check(page, width, engine.name, touch)
                assert not errors, errors[:2]
                page.close()
                print(engine.name, width, 'pause and modal colours OK')
