"""Exercise the research desk, automatic patent notice, hiring and expiry in the browser."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(game.as_uri(), timeout=20000)
        found_company(page)
        js = page.evaluate
        page.wait_for_function('typeof state !== "undefined" && !!state')
        js('setSpeed(0);state.money=10000;state.nextIncident=1000')
        step = 'months=>{for(let i=0;i<months;i++)monthEnd(state); updateUI(true)}'

        # The early quote must change the actual cost and unlock a future process immediately.
        page.locator('header [data-panel=lab]').click()
        card = page.locator('#win-lab [data-action="research:9"]')
        assert card.is_disabled()
        page.locator('#win-lab [data-action=earlyLab]').click()
        assert '175 M' in card.text_content()
        card.click()
        assert js('state.research.id===9 && state.money===9825')
        # A proposal waits for the map tool and keeps the research window underneath.
        js("window.labDesk=$('#win-lab');openTool('machines')")
        js(step, 2)
        desk = page.locator('#win-patents')
        assert not desk.count() and js("activeGroup==='machines' && !!state.patents.popup")
        page.keyboard.press('Escape')
        assert desk.is_visible() and js("labDesk===$('#windows #win-lab')")
        assert not page.locator('#win-paper').count()
        assert 'Rollenbahnen' in desk.locator('h3').text_content()
        apply = desk.locator('[data-action="patentFile:t9"]')
        assert apply.is_disabled()
        desk.locator('[data-action="lawyers:1"]').click()
        apply.click()
        assert js("patentWorkload(state)===1 && !patentActive(state,'t9')")
        assert desk.locator('[data-action="lawyers:-1"]').is_disabled()
        js(step, 12)
        assert desk.locator('.invention.active').count() == 1
        desk.locator('[data-action="lawyers:-1"]').click()
        assert js("patentPayroll(state)===0 && patentSpeed(state,'pack','bench')===1.15")

        # The file stays selected when the narrow layout or language changes.
        page.set_viewport_size({'width': 390, 'height': 844})
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            assert desk.locator('.content').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
            assert ('Patentbüro' in desk.locator('.title').text_content()) == (code == 'de')
        js(step, 120)
        assert desk.locator('.invention.expired').count() == 1
        assert js("patentSpeed(state,'pack','bench')===1")
        # A prospective buyer can compare a paid head start and the public date in the market.
        js("replaceGame(startShift(),null,0);setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true)")
        page.locator('header [data-panel=market]').click()
        market = page.locator('#win-market')
        market.locator('input').fill('Schmuckdosen')
        market.locator('.goods-row').click()
        assert 'Kostenlos ab 1956' in market.locator('.goods-preview').inner_text()
        assert 'Forschung ab 1951' in market.locator('.goods-preview').inner_text()
        market.locator('[data-action=earlyLab]').click()
        assert 'Forschung ab 1950' in market.locator('.goods-preview').inner_text()
        assert '276 M' in market.locator('.board-next').inner_text()
        assert js('state.money===200&&!state.research')

        # Waiting grants a usable product without taking out a patent or buying a machine.
        js("""()=>{
            panels.replaceChildren()
            state.money=5000
            state.month=releaseMonth(1955)-1
            refreshMarket(state)
            updateUI(true)
        }""")
        page.locator('header [data-panel=lab]').click()
        lab = page.locator('#win-lab')
        tool = lab.locator('.tree [data-action="research:1"]')
        assert tool.is_disabled() and 'Kostenlos ab 1955' in tool.inner_text()
        js(step, 1)
        assert 'Standard seit 1955' in tool.inner_text()
        assert not desk.count() and js('!state.completedResearch&&!state.research&&!state.objects.length')
        assert js('hasTech(state,1)&&state.skills.includes(9)&&state.skills.includes(10)')
        lab.locator('.standards [data-action="readTech:19"]').click()
        assert 'Schnittholz' in page.locator('#win-catalog .hub').inner_text()
        assert page.locator('#win-catalog [data-action="reviewOffer:9"]').first.is_enabled()
        assert not errors, errors[:2]
        print(engine.name, 'patent workflow OK')


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
