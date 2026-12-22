"""Play both lotteries through the roadside newsstand and the newspaper in the offline build."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company, select_language


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 845}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
        found_company(page, director='Greta & Co.')
        js = page.evaluate
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        js("""setSpeed(0);setHints('off');panels.replaceChildren()
            focusMap(...iso(...kioskDoor),2.1,false)
            updateUI(true);render(state)""")
        kiosk = page.locator('#win-kiosk')
        paper = page.locator('#win-paper')
        invite = page.locator('#win-winter')

        # Keep the counter outside the factory lots with a clear walk to the north kerb at y=15.
        assert js("()=>{const [x,y]=kioskDoor;return y>=13&&y<14.5&&x< -6&&!owned(state,x,y)&&plotAt(x,y)<0}")
        xy = js("()=>{const r=world.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
        page.mouse.click(*xy)
        kiosk.wait_for()
        assert kiosk.locator('.lotto-grid button').count() == 49
        assert kiosk.locator('[data-action="lotto:subscribe"]').is_disabled()
        before = js('state.money')
        assert js('!state.lottery')
        kiosk.locator('[data-action="lotto:quick"]').click()
        assert kiosk.locator('.lotto-grid [aria-pressed=true]').count() == 6
        kiosk.locator('[data-action="lotto:clear"]').click()
        numbers = [10, 15, 17, 36, 38, 41]
        for n in reversed(numbers):
            kiosk.locator(f'[data-action="pickBall:{n}"]').click()
        assert js('state.money') == before and js('!state.lottery')
        js('state.network.district.seed=1234')

        # Looking at the kiosk must keep the unsubmitted ticket intact.
        kiosk.locator('[data-action="lotto:locate"]').click()
        assert kiosk.is_visible() and kiosk.evaluate('el=>el.tip') == numbers
        assert kiosk.locator('.lotto-grid button:disabled').count() == 43
        assert kiosk.locator('[data-action]').evaluate_all('buttons=>buttons.every(b=>buttonHelp(b))')
        kiosk.locator('[data-action="lotto:subscribe"]').click()
        kiosk.locator('[data-action="lotto:stop"]').click()
        assert js('!state.lottery.auto && state.lottery.ticket') == numbers
        kiosk.locator('[data-action="lotto:renew"]').click()
        assert js('state.money') == before - 1
        assert js('deserialize(readSlot("resume")).lottery.ticket') == numbers

        # A real month close pays once. The dated article survives renaming and changing language.
        js("""panels.replaceChildren();state.time=MONTH;monthEnd(state);updateUI(true)
            state.identity={...state.identity,directorName:'Max'}
            openPanel('paper');updateUI(true)""")
        report = paper.locator('.draw-report.won')
        assert report.locator('.lotto-balls .match').count() == 6
        assert 'Greta & Co.' in report.inner_text() and '49.000 M' in report.inner_text().replace('\xa0', ' ')
        assert js('state.lottery.ticket') == numbers and js('state.lottery.auto')
        assert js('state.ledger.filter(a=>a.reason==="Lottogewinn").length') == 1
        assert report.locator('.lotto-winner').count() == 2
        paper.locator('[data-action="panel:kiosk"]').click()
        kiosk.locator('[data-action="lotto:stop"]').click()
        js("panels.replaceChildren();state.time=MONTH*2;monthEnd(state);updateUI(true)")
        assert js('!state.lottery.ticket&&!state.lottery.auto && editionDesks.get(state)?.month===2')

        # An October decline never spends cash or nags. The November counter still sells one ticket.
        check_invitation = 'advanceWindowClock(state,12*60);setSpeed(1);updateUI(true);setSpeed(0)'
        october = 'state.month=releaseMonth(1951,10);state.time=state.month*MONTH;' + check_invitation
        before = js('state.money')
        js(october)
        assert js('!editionDesks.has(state) && unreadExtra===2')
        invite.locator('[data-action="lotto:pass"]').click()

        # A forecast miss the following day may interrupt. The declined invitation must stay closed.
        js('state.job.due=state.month;state.time++;' + check_invitation)
        assert not invite.count() and js('state.money') == before
        assert js('deserialize(readSlot("resume")).lottery.invited===state.month')
        assert js("state.guidance.call.topic==='order' && !callPause.hidden && officeCard.offer.urgent.left>0")
        page.locator('#officeCall [data-call=read]').click()
        page.set_viewport_size({'width': 390, 'height': 844})
        js("state.month++;state.time=state.month*MONTH;publish(state);openPanel('kiosk');updateUI(true)")
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            assert ('Jahresendlotterie' in kiosk.inner_text()) == (code == 'de')
            assert kiosk.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        kiosk.locator('[data-action="lotto:winter"]').click()
        assert not kiosk.locator('[data-action="lotto:winter"]').count()
        ticket = js('deserialize(readSlot("resume")).lottery.lot')
        assert js('state.money') == before - 8
        kiosk.locator('[data-action="lotto:quick"]').click()
        kiosk.locator('[data-action="lotto:once"]').click()
        js("state.month++;state.time=state.month*MONTH;publish(state);updateUI(true)")
        assert js('state.news[0].draw.winter.lot') == ticket and js('!state.lottery.lot&&!state.lottery.ticket')
        assert kiosk.locator('.draw-report .lotto-winner').count() == 2

        # A later invitation is independent and can sell the ticket directly.
        js('panels.replaceChildren();'+october.replace('1951', '1952'))
        invite.locator('[data-action="lotto:winter"]').click()
        assert not invite.count() and js('state.lottery.lot')
        assert not errors, errors[:2]
        print(engine.name, 'lottery passed')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
