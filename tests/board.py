"""Confirm a public offering, reload the game, lose a board vote and start over."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(6000)
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=30000)
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate

        def click(action):
            page.locator('[data-action="'+action+'"]').last.click()

        def advance(months):
            js("""months=>{
                for(let i=0;i<months;i++){
                    state.time+=MONTH
                    monthEnd(state)
                    advanceNetwork(state,.01)
                    updateUI(true)
                }
            }""", months)

        # The next dividend appears once in the calendar and agrees with the actual board payment.
        js("""()=>{
            replaceGame(startShift(state.identity),null,0)
            tradeEquity(state,40)
            book(state,363,'Customer','sale')
        }""")
        advance(2)
        js("openPanel('cash');updateUI(true)")
        calendar = page.locator('#win-cash')
        assert 'Aktionärsdividende' in calendar.inner_text() and '64,20' in calendar.inner_text()
        expected = js('forecastCash(state).next')
        advance(1)
        assert js('state.money') == expected
        assert 'Aktionärsdividende' not in calendar.inner_text()

        js('replaceGame(startShift(state.identity),null,0);openPanel("bank");updateUI(true)')
        click('panel:exchange')
        click('equity:51')
        assert not js('!!state.listing')
        assert '40 %' in page.locator('.share-ticket').inner_text()
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.screenshot(path=root / 'art/03-spiel/boerse.png')
        click('equity:confirm')
        assert js('state.listing.outside===51 && !state.lost')
        advance(6)
        assert 'Letzte Warnung' in page.locator('.board-vote').inner_text()
        js('saveLocal("resume")')
        page.reload(timeout=30000)
        page.wait_for_function("typeof state!=='undefined' && state.listing?.trust===15")
        advance(3)
        assert 'Abberufung' in page.locator('#win-lost .title').inner_text()
        assert not page.locator('.last-edition').count()
        assert not page.locator('#win-lost [data-action=readingSize]').count()
        assert js('state.money>0 && state.lost && !speed')
        page.reload(timeout=30000)
        page.locator('#win-lost').wait_for()
        page.keyboard.press('Space')
        assert js('state.lost && !speed')
        dismissed = js('gameId')
        click('reset')
        found_company(page)
        assert js('!state.lost && !state.listing && speed===1')

        # A recoverable overdraft must not look like the board dismissal in the previous slot.
        insolvent = js('book(state,-400,"Maschinen","investment");showGames();gameId')
        removed = page.locator(f'#gameList [data-game="{dismissed}"]')
        failed = page.locator(f'#gameList [data-game="{insolvent}"]')
        assert removed.locator('b').inner_text() == 'ABBERUFEN'
        assert 'Aufsichtsrats' in removed.evaluate('b=>buttonHelp(b)')
        assert not failed.locator('b').count()
        page.locator('#leaveGames').click()

        # A cash failure replaces the board notice with a single, illustrated newspaper.
        js("""()=>{
            advanceClock(242)
            updateUI(true)
        }""")
        article = page.locator('#win-lost .last-edition')
        assert '400,00' in article.locator('blockquote').inner_text()
        assert 'Kaufpreis' in article.locator('.retry-advice').inner_text()
        assert js("$('.retry-advice').textContent.includes(unitMark(investmentReserve(state)))")
        assert article.evaluate('a=>a.scrollHeight<=a.clientHeight && a.scrollWidth<=a.clientWidth')
        assert js('state.lost && !speed && panels.childElementCount===1')

        # Shorten the actual paper, scroll the cover and check the fixed controls and restore button.
        paper = page.locator('#win-lost')
        grip = paper.locator('.height-grip.lower').bounding_box()
        page.mouse.move(grip['x'] + 100, grip['y'] + 2)
        page.mouse.down()
        page.mouse.move(grip['x'] + 100, grip['y'] - 195, steps=4)
        page.mouse.up()
        bounds = paper.bounding_box()
        assert article.evaluate('a=>a.scrollHeight>a.clientHeight && a.scrollWidth<=a.clientWidth')
        controls = paper.locator('.group')
        buttons = controls.bounding_box()
        article.hover()
        page.mouse.wheel(0, 130)
        page.wait_for_function("document.querySelector('.last-edition').scrollTop > 0")
        assert controls.bounding_box() == buttons
        paper.locator('.title span').dblclick()
        assert paper.bounding_box()['height'] == 820
        paper.locator('[data-action=readingSize]').click()
        assert paper.bounding_box() == bounds

        # Turning the page and inspecting the chart must never change the year-end books.
        original = js('serialize(state)')
        assert js('!!document.querySelector("#win-lost .primary-action[data-action=readVerdict][data-intent=view]")')
        click('readVerdict')
        chart = article.locator('.closing-track')
        assert 'Seite 2 von 2' in page.locator('#win-lost .title').inner_text()
        assert paper.bounding_box()['height'] == bounds['height']
        assert article.evaluate('a=>a.scrollHeight>a.clientHeight && a.scrollWidth<=a.clientWidth')
        assert '400,00' in article.locator('.last-story').inner_text()
        assert js('''[...document.querySelectorAll('#win-lost .closing-chart button')].every(b=>buttonHelp(b))''')
        chart.hover(position={'x': 1, 'y': 20})
        assert chart.get_attribute('aria-valuenow') == '0'
        chart.press('ArrowRight')
        assert chart.get_attribute('aria-valuenow') == '1'
        chart.press('End')
        assert chart.get_attribute('aria-valuenow') == chart.get_attribute('aria-valuemax')
        assert js("$('.closing-readout b').textContent===unitMark(state.money)")
        click('ledgerStep:-1')
        selected = chart.get_attribute('aria-valuenow')
        click('compareVerdict')
        assert not chart.locator('path.example').is_visible()
        click('returnVerdict')
        assert article.locator('.last-photo').is_visible()
        click('readVerdict')
        assert chart.get_attribute('aria-valuenow') == selected
        assert not chart.locator('path.example').is_visible()
        click('compareVerdict')
        assert chart.locator('path.example').is_visible()
        click('returnVerdict')
        assert js('serialize(state)') == original

        # Develop each decade from the packed CSS, including the last plate in endless mode.
        assert article.evaluate("""async a=>{
            const plate=a.querySelector('.last-photo'),sources=new Set()
            for(let y=1950;y<=2030;y+=10) {
                const template=document.createElement('template')
                template.innerHTML=insolvencyEdition({...state,month:releaseMonth(y,12)})
                const decade=template.content.querySelector('.last-photo').dataset.decade
                if(+decade!==Math.min(y,2020)) return false
                plate.dataset.decade=decade
                const url=getComputedStyle(plate).backgroundImage
                const image=new Image()
                image.src=url.slice(5,-2)
                await image.decode()
                if(image.width<900||image.width!==2*image.height) return false
                sources.add(url)
            }
            return sources.size===8
        }""")
        page.set_viewport_size({'width': 844, 'height': 390})
        assert article.evaluate('a=>a.scrollWidth<=a.clientWidth')

        # Open each stamped save through the actual menu, including a click on the ink itself.
        click('panel:clock')
        assert failed.locator('b').inner_text() == 'INSOLVENT'
        assert 'Zeitung' in failed.evaluate('b=>buttonHelp(b)')
        removed.press('Enter')
        page.locator('#win-lost .title', has_text='Abberufung').wait_for()
        assert js('state.lost && state.listing.dismissed && !speed')
        click('panel:clock')
        failed.scroll_into_view_if_needed()
        stamp = failed.locator('b').bounding_box()
        page.mouse.click(stamp['x'] + stamp['width']/2, stamp['y'] + stamp['height']/2)
        article.locator('.last-photo').wait_for()
        assert js('gameId') == insolvent and js('state.lost && !speed')
        click('readVerdict')
        assert '400,00' in article.locator('.last-story').inner_text()
        click('reset')
        found_company(page)
        assert js('!state.lost && speed===1 && !document.querySelector(".last-edition")')
        assert not errors, errors[:2]
        print(engine.name, 'board OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
