"""First-use speech bubbles follow the active company, window and device."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import department, found_company, select_language


game = Path(__file__).resolve().parents[1] / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
        page.set_default_timeout(5500)
        errors = []
        page.on('pageerror', lambda error: errors.append(error.stack))
        page.goto(game.as_uri(), timeout=30000)
        js = page.evaluate
        bubble = page.locator('#coach')
        recall = '[data-hint=recall]'

        def topic(key):
            page.locator(f'#coach[data-topic="{key}"]:visible').wait_for()
            assert js("""()=>{
                const r=coach.getBoundingClientRect()
                return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight+1 &&
                  coach.querySelector('p').textContent && getComputedStyle(coach,'::before').clipPath!=='none' &&
                  [...coach.querySelectorAll('button')].every(b=>buttonHelp(b))
            }"""), key

        def help_action(action):
            page.locator('footer [data-panel=help]').click()
            page.locator(f'#win-help [data-action="hints:{action}"]').click()

        def close_panel(panel):
            page.locator(f'#win-{panel} [data-action=close]').first.click()

        def beside_dialog():
            page.wait_for_function("""()=>{
                const host=coach.tip.host.getBoundingClientRect()
                const r=coach.getBoundingClientRect()
                const clear=el=>{
                    const b=el.getBoundingClientRect()
                    return !b.width||b.left>=r.right||b.right<=r.left||b.top>=r.bottom||b.bottom<=r.top
                }
                return (r.left>=host.right||r.right<=host.left)&&
                  [...document.querySelectorAll('.window:not(.stowed),#notifications,#buttonHelp')].every(clear)&&
                  coach.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
            }""")

        found_company(page)
        js('setSpeed(0);updateUI(true)')
        topic('tour:0')
        assert all(text in bubble.inner_text() for text in js("""[state.job.name,products[state.product].name,
            modelCards.get(state.job.modelKey).model,products[state.product].material,state.presses[0].name,'24','32 M']"""))
        assert js("coach.anchor===$('#guide') && !coach.innerText.includes(' / 7')")

        # The introductory bubble leaves both rows of controls usable on a phone.
        size = page.viewport_size
        for w, h in [(390, 844), (520, 320), (320, 480)]:
            page.set_viewport_size({'width': w, 'height': h})
            page.wait_for_function("""()=>{
                const r=coach.getBoundingClientRect()
                const point=parseFloat(getComputedStyle(coach,'::before').height)
                return r.top-point+2>=$('header').getBoundingClientRect().bottom &&
                    r.left>=$('#tools').getBoundingClientRect().right && r.bottom<=$('.zoom').getBoundingClientRect().top
            }""")

        # A long translation or a wide system font may need more room than the map provides.
        large = page.add_style_tag(content='#coach p { font-size: 22px !important }')
        page.wait_for_function("""()=>{
            const info=coach.querySelector('.advice')
            const r=coach.getBoundingClientRect()
            return info.scrollHeight>info.clientHeight && getComputedStyle(info).overflowY==='auto' &&
                r.top>=document.querySelector('header').getBoundingClientRect().bottom+15 &&
                r.bottom<=document.querySelector('.zoom').getBoundingClientRect().top &&
                [...coach.querySelectorAll('.hint-actions button')].every(b=>b.getBoundingClientRect().bottom<=r.bottom)
        }""")
        large.evaluate("el=>el.remove()")
        page.set_viewport_size(size)

        # A player following the map can tap an off-site building without losing the introduction.
        js('window.homeView=cameraPosition();focusMap(...iso(...shelterDoor),3,false);updateUI(true)')
        assert bubble.is_hidden() and js('hintBook.step===0')
        js('Object.assign(camera,homeView);projectCamera();updateUI(true)')
        topic('tour:0')
        first = js('gameId')
        snapshot = js('snapshot()')

        # Opening a menu is independent of the welcome. Dismissal leaves the floor clear, even after reload.
        page.locator('#counter').click()
        topic('panel:order')
        beside_dialog()
        page.keyboard.press('Escape')
        topic('tour:0')
        page.locator('#coach [data-hint=next]').click()
        assert bubble.is_hidden() and js('hintBook.step===1')
        assert js("snapshot()") == snapshot
        js("saveLocal('resume')")
        page.reload(timeout=30000)
        page.wait_for_function('hasControl')
        assert js("hintBook.step===1 && coach.hidden")
        page.locator('[data-speed="0"]').click()
        topic('controls')
        assert 'Ⅱ' in bubble.inner_text() and '▶' in bubble.inner_text()
        page.locator('#coach .dismiss').click()
        assert bubble.is_hidden()

        # Each panel has its own recall button. Muting tips never disables deliberate help.
        lab = page.locator('#business [data-deal=lab]')
        lab.click()
        topic('panel:lab')
        beside_dialog()
        for selector in ('#win-lab button.tech', 'header [data-panel=bank]'):
            page.locator(selector).first.hover()
            page.locator(selector+'[aria-describedby=buttonHelp]').wait_for()
            beside_dialog()
            assert js("""()=>{
                const r=helpBubble.getBoundingClientRect(),lab=$('#win-lab').getBoundingClientRect()
                return r.left>=lab.right||r.right<=lab.left
            }""")
        close_panel('lab')
        lab.click()
        assert bubble.is_hidden()
        page.locator('#win-lab '+recall).click()
        topic('panel:lab')
        page.locator('#coach .dismiss').click()
        assert bubble.is_hidden() and page.locator('#win-lab').is_visible()
        page.keyboard.press('?')
        topic('panel:lab')
        close_panel('lab')

        # Older steps of a stack must not force a tip back into the active window.
        department(page, 'bank')
        department(page, 'crew')
        topic('panel:crew')
        beside_dialog()
        close_panel('crew')
        close_panel('bank')
        help_action('off')
        page.locator('#account').click()
        assert bubble.is_hidden() and js('hintBook.off')
        page.locator('#win-account '+recall).click()
        topic('panel:account')
        beside_dialog()
        title = page.locator('#win-account .title span').bounding_box()
        page.mouse.move(title['x'] + 10, title['y'] + 10)
        page.mouse.down()
        page.mouse.move(580, 150, steps=5)
        page.mouse.up()
        beside_dialog()
        close_panel('account')
        help_action('on')
        assert not js('hintBook.off')
        assert page.locator('#win-help [data-action="hints:off"]').is_visible()
        close_panel('help')

        # First events point to the real action without placing orders or accepting terms.
        js('state.time=10;state.lastReceipt=10;state.purchase=null;state.reorderProduct=0;updateUI(true)')
        assert bubble.is_hidden()
        js('state.deliveries=1;state.network.holiday="geliefert";updateUI(true)')
        topic('event:receipt')
        assert js("coach.anchor.dataset.deal==='purchase' && state.money===200")
        page.locator('#coach [data-hint=next]').click()
        js("state.time+=5;updateUI(true)")
        assert js("coach.dataset.topic!=='event:receipt' && !state.purchase")
        js("state.cart.stopped=true;updateUI(true)")
        topic('event:jam')
        assert js("coach.anchor===$('#guide')")
        page.locator('#coach .dismiss').click()
        page.locator('footer [data-panel=help]').click()
        jam = page.locator('#win-help [data-action^="recall:"]').filter(has_text="Durchgang blockiert")
        jam.click()
        topic('event:jam')
        assert jam.is_visible()
        js("state.cart.stopped=false;state.time+=5;updateUI(true)")
        page.locator('footer [data-panel=help]').click()
        assert jam.count() == 0
        close_panel('help')
        js("state.completedResearch=1;state.skills.push(1);updateUI(true)")
        topic('event:invention')
        assert js("coach.anchor.dataset.deal==='lab'")
        js('delete state.completedResearch;updateUI(true)')

        # Recalling the placement tip must not drop the preview or purchase a machine.
        page.locator('#planToggle').click()
        page.locator('[data-category=machines]').click()
        page.locator('#catalogue [data-plan=bench]').click()
        topic('build:bench')
        page.locator('#coach .dismiss').click()
        page.locator('#project [data-hint=recall]').click()
        topic('build:bench')
        assert js("building==='bench' && state.money===200")
        page.locator('#planToggle').click()

        # Check the explanation catalogue in every language and replay the current goal on a narrow phone.
        page.set_viewport_size({'width': 320, 'height': 480})
        help_action('reset')
        topic('tour:0')
        assert js("coach.querySelector('strong').innerText===tr(guideGoal(state))")
        page.locator('#coach [data-hint=next]').click()
        assert bubble.is_hidden()
        lab.click()
        topic('panel:lab')
        assert js("""coach.classList.contains('inline')&&
          coach.getBoundingClientRect().bottom<=$('#win-lab .content').getBoundingClientRect().top""")
        for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            select_language(page, language)
            assert js("""Object.keys(titles).every(k=>panelAdvice(k,state)) &&
              Object.keys(toolGroups).every(k=>actionHelp('tool',k)) &&
              Object.keys(buildables).every(constructionHelp) &&
              coach.querySelector('p').textContent===panelAdvice('lab',state)"""), language
        close_panel('lab')
        help_action('tour')
        topic('tour:0')
        assert js("hintBook.seen.includes('panel:lab')")
        page.locator('#coach [data-hint=off]').click()
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        found_company(page, 'Ida Kurz', 'Idas Fabrik')
        topic('tour:0')
        assert js("!hintBook.off && !hintBook.seen.includes('panel:lab')")
        js("id=>selectGame(id)", first)
        page.wait_for_function('hasControl && hintBook.off')
        assert bubble.is_hidden() and js("hintBook.seen.includes('panel:lab')")
        assert not errors, errors[:2]
        print(engine.name, 'first-use hints OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
