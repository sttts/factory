"""One paid fitting across paused reloads, real browser locks and two independent companies."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_workshop


root = Path(__file__).resolve().parents[1]
url = 'https://factory.test/'

# Observe the game callback across page reloads. Each tab keeps its own log.
witness = """document.addEventListener('DOMContentLoaded',()=>{
    if(location.href==='about:blank') return
    const complete=retrofitHandover
    retrofitHandover=(s,o,...args)=>{
        complete(s,o,...args)
        const events=JSON.parse(sessionStorage.handovers||'[]')
        const moment=retrofitMoments.get(s)?.get(o.retrofit)
        events.push([gameId,hasControl,machineKey(o),o.retrofit.id,o.retrofit.stage,moment?.label])
        sessionStorage.handovers=JSON.stringify(events)
    }
})"""


def choose(page, slot):
    if not page.locator('#games[open]').is_visible():
        page.locator('#gameMenu').click()
    page.locator(f'#gameList [data-game="{slot}"]').click()
    page.wait_for_function('slot=>hasControl && gameId===slot && !games.open && !speed', arg=slot)


def checkpoint(owner, idle, phase):
    """Reload the paused owner and then pass control via the game's own focus and storage handlers."""
    assert owner.evaluate("hasControl && !speed && saveLocal('resume')"), phase
    saved = owner.evaluate('serialize(state)')
    owner.reload()
    owner.wait_for_function('hasControl && !speed && !games.open && !registry.open')
    assert owner.evaluate('serialize(state)') == saved, (phase, 'reload')

    idle.bring_to_front()
    idle.evaluate("window.dispatchEvent(new Event('focus'))")
    idle.wait_for_function('at=>hasControl && state.time===at', arg=owner.evaluate('state.time'))
    assert idle.evaluate('serialize(state)') == saved, (phase, 'handover')
    assert idle.evaluate('!speed && !saveWarning && !protectedSlot')

    # A full hidden-page interval at 4× would finish even a fresh installation.
    assert owner.evaluate("""()=>{
        if(hasControl||saveLocal('manual')) return false
        const before=serialize(state)
        setSpeed(4)
        last-=2000
        advanceBackground()
        setSpeed(0)
        return before===serialize(state)
    }"""), (phase, 'former owner advanced')
    return idle, owner


def play(engine):
    errors = []
    with engine.launch() as browser, browser.new_context(locale='de-DE') as context:
        context.route(url, lambda route: route.fulfill(path=root / 'dist/Factory.html', content_type='text/html'))
        context.on('page', lambda page: page.on('pageerror', lambda error: errors.append(str(error))))
        context.add_init_script(witness)
        context.set_default_timeout(12000)
        idle = context.new_page()
        idle.goto(url)

        # Both companies have the same starting machines and knowledge.
        found_workshop(idle, company='Reserve')
        reserve = idle.evaluate("setHints('off');grantTechnology(state,1);gameId")
        untouched = idle.evaluate('serialize(state)')
        found_workshop(idle, company='Montage')
        main = idle.evaluate("setHints('off');grantTechnology(state,1);gameId")
        assert main != reserve
        owner = context.new_page()
        owner.goto(url)
        choose(owner, main)

        # Save before spending. A transfer of ownership must not place an order.
        owner, idle = checkpoint(owner, idle, 'before')
        assert owner.evaluate('state.money===foundingCash && !state.fittingKeys && !state.firstRetrofit')
        part = owner.evaluate('retrofitQuote(state,state.presses[0],true).next')
        owner.evaluate("openPanel('press0');updateUI(true)")
        press = owner.locator('#win-press0')
        assert press.locator('.station-flow').is_visible()
        press.locator('[data-action="stationTab:improve"]').click()
        assert owner.evaluate('state.money===foundingCash && !state.fittingKeys')
        press.locator('[data-action^="orderRetrofit:a1-"]').click()
        assert owner.evaluate('state.money===foundingCash-24 && state.presses[0].fitting.remaining===6')

        # Use the same step as the animation loop, stopping exactly two seconds into the fitting.
        owner.evaluate('for(let i=0;i<120;i++) tick(state,step/secondsPerDay,false)')
        owner, idle = checkpoint(owner, idle, 'during')
        mid = owner.evaluate('serialize(state)')
        assert owner.evaluate("""Math.abs(state.presses[0].fitting.remaining-4)<1e-8 &&
            hardwareRate(state,state.presses[0])===0 && !state.firstRetrofit""")
        choose(owner, reserve)
        assert owner.evaluate('serialize(state)') == untouched
        choose(owner, main)
        assert owner.evaluate('serialize(state)') == mid

        # Let the real clock complete the job once and preserve that result across another reload.
        owner.locator('[data-speed="4"]').click()
        owner.wait_for_function('state.firstRetrofit && !state.fittingKeys')
        owner.locator('[data-speed="0"]').click()
        owner, idle = checkpoint(owner, idle, 'after')
        assert owner.evaluate("""part=>{
            const [a,b]=state.presses,rows=state.ledger.filter(r=>r.reason===part)
            return rows.length===1 && rows[0].amount===-24 && a.retrofit.months.length===1 &&
                hardwareRate(state,a)===1.15 && hardwareRate(state,b)===1 && !b.retrofit && !a.fitting
        }""", part)
        callbacks = [event for page in [owner, idle]
                     for event in page.evaluate("JSON.parse(sessionStorage.handovers||'[]')")]
        assert callbacks == [[main, True, 'a1', 'drive', 2, '+15 % Maschinentakt']], callbacks
        assert not errors, errors[:2]
        print(engine.name, '3 reloads and handovers, 2 companies, 1 debit and 1 completed drive', flush=True)


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        play(engine)
