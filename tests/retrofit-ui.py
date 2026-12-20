"""Read the installed part on the floor, then buy, resume and compare a single machine."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'
stages = {
    'de': 'Stufe III von VI', 'en': 'Stage III of VI', 'fr': 'Niveau III sur VI',
    'it': 'Livello III di VI', 'es': 'Nivel III de VI', 'ja': '段階 III／VI', 'zh': '第 III 级，共 VI 级',
}


def play(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 850}, locale='de-DE')
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def capture(name):
            if '--capture' in sys.argv and engine.name == 'chromium':
                page.screenshot(path=Path(gettempdir()) / f'factory-retrofit-{name}.png')

        def point(machine='press1', badge=False):
            return js("""([id,badge])=>{
                const r=world.getBoundingClientRect()
                const h=hits.find(item=>item.id===id&&(badge?item.retrofit:!item.marker&&!item.flow))
                const scale=Math.max(.85,Math.min(1.25,camera.scale))
                const x=r.left+camera.x+(h.u+h.w/2)*camera.scale+(badge&&id.startsWith('press')?45*scale:0)
                const y=r.top+camera.y+(h.v+h.h/2)*camera.scale
                if(document.elementFromPoint(x,y)!==world) throw Error('Machine obstructed '+id)
                return [x,y]
            }""", [machine, badge])

        def close():
            page.keyboard.press('Escape')
            page.wait_for_function('!flowFrame&&!sceneDirty')

        def hover(machine='press1', badge=False):
            page.mouse.move(10, 10)
            page.wait_for_function('!sceneDirty')
            page.mouse.move(*point(machine, badge))
            page.wait_for_function("id=>pointer.over?.id===id&&!$('#tip').hidden", arg=machine)
            return page.locator('#tip').text_content()

        def reset(product=0):
            page.mouse.move(10, 10)
            js("""product=>{
                setSpeed(0)
                panels.replaceChildren()
                setHints('off')
                state=startShift(state.identity,product,22)
                Object.assign(camera,{u:-125,v:132,zoom:1})
                render(state)
                updateUI(true)
            }""", product)

        offer = page.locator('#win-press1 .retrofit-offer')
        head = page.locator('#win-press1 .machine-head strong')
        buy = offer.locator('button[data-action^="orderRetrofit:"]')

        # Locked technology opens a route and preserves the machine and account on return.
        reset()
        original = js('serialize(state)')
        assert not js('hits.some(h=>h.retrofit)')
        tip = hover()
        assert tip.startswith('Deckelpresse · Stufe I von VI · Mechanische Presse\n')
        assert 'Forschung fehlt · Biegen und Fügen' in tip
        page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='research')")
        capture('research')
        page.mouse.click(*point())
        assert not offer.count() and page.locator('#win-press1 .station-flow').is_visible()
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        offer.locator('[data-action="upgradePath:1"]').click()
        assert 'Biegen und Fügen' in page.locator('#win-lab .upgrade-route').inner_text()
        page.keyboard.press('Escape')
        assert head.is_visible() and js('serialize(state)') == original
        close()

        # Unlock both machines and drag the first marker without opening a window.
        js('grantTechnology(state,1);render(state);updateUI(true)')
        assert js("hits.filter(h=>h.retrofit==='ready').length===2")
        pos = point(badge=True)
        page.mouse.move(*pos)
        page.mouse.down()
        page.mouse.move(pos[0] + 52, pos[1] + 14)
        page.mouse.up()
        assert js('!panels.childElementCount&&state.money===foundingCash')
        page.mouse.move(10, 10)
        page.wait_for_function('!sceneDirty')
        capture('ready')
        assert '24 M' in hover(badge=True)
        capture('hover')
        page.mouse.click(*point())
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        assert buy.count() == 1 and buy.inner_text() == 'Upgrade · 24 M'
        assert buy.get_attribute('data-intent') == 'accept' and buy.evaluate("b=>b.matches('.primary-action')")
        assert js('state.money===foundingCash&&!state.fittingKeys')

        # A stale offer cannot debit a later balance. The calendar leaves this exact window on the stack.
        js("""()=>{
            const win=$('#win-press1'),button=win.querySelector('.retrofit-offer button')
            state.money=17
            button.click()
        }""")
        assert 'Es fehlen 7,00' in offer.inner_text() and offer.locator('[role=alert]').is_visible()
        assert js('state.money===17&&!state.fittingKeys')
        offer.locator('[data-action="panel:cash"]').click()
        assert page.locator('#win-cash').is_visible()
        page.keyboard.press('Escape')
        assert head.is_visible()
        js('state.money=200;updateUI(true)')
        capture('quote')

        # A paused quote can still be refunded. After the mechanic starts it is binding.
        buy.click()
        cancel = offer.locator('button[data-action^="cancelRetrofit:"]')
        assert cancel.is_visible() and cancel.get_attribute('data-intent') == 'decline'
        assert '24 M' in cancel.inner_text()
        cancel.click()
        assert buy.is_visible() and js('state.money===200&&!state.fittingKeys')

        # One press pays for one part. The old name survives a save in the middle of the work.
        buy.click()
        assert js('state.money===176&&state.fittingKeys.length===1')
        assert 'Stufe I von VI' in head.inner_text() and 'noch 6 s' in offer.inner_text()
        assert not buy.count()
        js('advanceRetrofits(state,2);updateUI(true)')
        assert not cancel.count()
        capture('working')
        close()
        js('state=deserialize(serialize(state));render(state);updateUI(true)')
        tip = hover()
        assert 'Stufe I von VI' in tip.splitlines()[0] and 'noch 4 s' in tip
        js('advanceRetrofits(state,4);render(state);updateUI(true)')
        assert 'Stufe II von VI · Verbesserter Antrieb' in hover()
        assert 'Stufe I von VI' in hover('press0')
        assert js('state.money===176&&!state.fittingKeys')
        js('grantTechnology(state,9);render(state);updateUI(true)')
        page.mouse.click(*point(badge=True))
        assert '55 M' in buy.inner_text()
        buy.focus()
        page.keyboard.press('Enter')
        js('advanceRetrofits(state,9);render(state);updateUI(true)')
        assert js('state.money===121')
        close()

        # Tab into the canvas, then cycle to the lid press without triggering a purchase.
        page.mouse.move(10, 10)
        page.locator('#account').focus()
        page.keyboard.press('Tab')
        assert js('document.activeElement===world'), js('document.activeElement.outerHTML.slice(0,200)')
        page.wait_for_function('!!keyboardStation')
        for _ in range(4):
            if js("keyboardStation==='press1'"):
                break
            page.keyboard.press('ArrowRight')
        page.wait_for_function("$('#tip').textContent.startsWith('Deckelpresse · Stufe III von VI')")
        page.keyboard.press('Enter')
        assert 'Automatische Zuführung' in head.inner_text()
        assert js('state.money===121')
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        assert page.locator('#win-press1 .retrofit-stage').count() == 6
        assert 'III · Automatische Zuführung' in page.locator('.retrofit-stage.installed').inner_text()
        capture('path')
        close()

        # A narrow inspection uses the same stage and full part name as the map.
        for n, (language, text) in enumerate(stages.items()):
            page.set_viewport_size({'width': 390, 'height': 844} if n % 2 == 0 else {'width': 568, 'height': 320})
            select_language(page, language)
            js("""()=>{
                const [u,v]=iso(2,7,1)
                Object.assign(camera,{u,v,zoom:1.55})
                render(state)
                updateUI(true)
            }""")
            save = js('serialize(state)')
            tip = hover()
            assert text in tip.splitlines()[0], (language, tip)
            assert js("""()=>{
                const r=$('#tip').getBoundingClientRect()
                return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
            }""")
            if language != 'de':
                assert 'Automatische Zuführung' not in tip and 'Forschung fehlt' not in tip, tip
            page.mouse.click(*point())
            assert head.text_content() == tip.splitlines()[0]
            role = page.locator('#win-press1 .station-role').inner_text()
            assert role in tip.splitlines() and role == js("tr('Benötigter Beruf · Fertigung')")
            if language != 'de':
                assert 'Benötigter Beruf' not in role
            assert js("""()=>{
                const c=$('#win-press1 .content')
                return c.scrollWidth<=c.clientWidth+1&&[...c.querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), language
            assert js('serialize(state)') == save
            if language in ('de', 'fr'):
                capture('phone-' + language)
            close()

        # Fit through the final public project, then inspect an unrelated four-stage family.
        page.set_viewport_size({'width': 1366, 'height': 850})
        select_language(page, 'de')
        js("""()=>{
            const s=state,o=s.presses[1]
            s.month=releaseMonth(2040)
            s.time=s.month*MONTH
            s.money=5000
            adoptStandards(s)
            for(let i=3;i<6;i++) {
                const q=retrofitQuote(s,o,true)
                if(!orderRetrofit(s,q.token)) throw Error(q.status)
                advanceRetrofits(s,q.seconds)
            }
            render(s)
            updateUI(true)
        }""")
        assert not js("hits.some(h=>h.id==='press1'&&h.retrofit)")
        tip = hover()
        assert 'Stufe VI von VI' in tip.splitlines()[0] and 'Voll ausgebaut' in tip
        page.mouse.click(*point())
        page.locator('#win-press1 [data-action="stationTab:improve"]').click()
        assert not buy.count() and 'Voll ausgebaut' in offer.inner_text()
        close()
        reset(9)
        assert 'Besäumsäge · Stufe I von IV' in hover('press0')
        table = hover('table0')
        assert 'Stufe I von IV' in table and 'Benötigter Beruf · Verpackung' in table
        js('state.posts[3]=null;render(state);updateUI(true)')
        assert 'Verpackung · ⚠ Unbesetzt' in hover('table0')
        page.mouse.click(*point('table0'))
        assert 'Verpackung · ⚠ Unbesetzt' in page.locator('#win-table0 .station-role.vacant').inner_text()
        assert page.locator('#win-table0 .station-summary').inner_text().count('Unbesetzt') == 1
        assert page.locator('#win-table0 .station-state button').first.is_visible()
        close()
        js('assignPosts(state)')

        # Automatic public releases use the very same indicators. Restoring a save never replays their glint.
        for reduced in (False, True):
            page.emulate_media(reduced_motion='reduce' if reduced else 'no-preference')
            page.wait_for_function('reduced => reducedPayments.matches === reduced', arg=reduced)
            reset()
            assert js("""reduced=>{
                const s=state
                s.month=releaseMonth(standardYear(1))
                s.time=s.month*MONTH
                s.money=12
                adoptStandards(s)
                render(s)
                const lamps=()=>hits.filter(h=>h.retrofit==='ready')
                const until=retrofitLights.get(s.presses[0]).until
                if(reduced!==(until===0)||lamps().length!==2) return false
                s.money=100
                render(s)
                if(retrofitLights.get(s.presses[0]).until!==until||lamps().length!==2) return false
                overlay='Verkehr'
                render(s)
                if(lamps().length) return false
                overlay='Keine'
                const old=camera.zoom
                camera.zoom=.4
                render(s)
                if(lamps().length) return false
                camera.zoom=old
                render(s)
                if(retrofitLights.get(s.presses[0]).until!==until) return false
                state=deserialize(serialize(s))
                render(state)
                return retrofitLights.get(state.presses[0]).until===0
            }""", reduced)

        # Firefox touch emulation disables mouse pointer events. Exercise both real input modes separately.
        page.close()
        page = browser.new_page(viewport={'width': 390, 'height': 844}, locale='de-DE', has_touch=True)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        reset()
        js("""()=>{
            const [u,v]=iso(2,7,1)
            Object.assign(camera,{u,v,zoom:1.55})
            overlay='Wartung'
            render(state)
            updateUI(true)
        }""")
        page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='research')")
        capture('touch-research')
        page.touchscreen.tap(*point(badge=True))
        assert 'Forschung fehlt' in page.locator('#win-press1 .retrofit-offer').inner_text()
        page.locator('#win-press1 [data-action="close"]').tap()
        page.wait_for_function('!flowFrame')

        # Render the same control with 12 M and 200 M. Neither a colour change nor another bounce is due.
        js("overlay='Keine';state.money=12;grantTechnology(state,1);render(state);updateUI(true)")
        page.wait_for_function("hits.some(h=>h.id==='press1'&&h.retrofit==='ready')&&!sceneDirty")
        capture('touch-short')
        assert js("""()=>{
            const badge=()=>layers.get('retrofit-badge:ready').toDataURL()
            const short=badge()
            const light=retrofitLights.get(state.presses[1]).until
            state.money=200
            layers.delete('retrofit-badge:ready')
            render(state)
            updateUI(true)
            return short===badge() && light===retrofitLights.get(state.presses[1]).until
        }""")
        capture('touch')
        page.touchscreen.tap(*point(badge=True))
        assert js('state.money===200&&!state.fittingKeys')
        page.locator('#win-press1 .retrofit-offer button').tap()
        assert js("state.money===176&&state.fittingKeys.length===1")
        page.locator('#win-press1 [data-action^="cancelRetrofit:"]').tap()
        assert js("state.money===200&&!state.fittingKeys")
        page.locator('#win-press1 [data-action^="orderRetrofit:"]').tap()
        js("""()=>{
            advanceRetrofits(state,6)
            grantTechnology(state,9)
            updateUI(true)
        }""")
        page.locator('#win-press1 .retrofit-offer button').tap()
        js("advanceRetrofits(state,9);updateUI(true)")
        page.locator('#win-press1 [data-action="close"]').tap()
        for language, text in stages.items():
            select_language(page, language)
            page.wait_for_function('!flowFrame&&!sceneDirty')
            page.touchscreen.tap(*point())
            assert text in page.locator('#win-press1 .machine-head strong').text_content()
            assert js("state.money===121&&!state.fittingKeys")
            page.locator('#win-press1 [data-action="close"]').tap()
        assert not errors, errors[:3]
        print(engine.name, 'retrofit controls and seven-language inspection OK')


with sync_playwright() as pw:
    play(pw.chromium)
    if '--all' in sys.argv:
        play(pw.webkit)
        play(pw.firefox)
