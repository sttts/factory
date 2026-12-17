"""Exercise chapter three in the packaged game through the same previews players use."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


def play(browser, width, out):
    touch = width < 600
    page = browser.new_page(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(9000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=50000)
    found_company(page, company='Kleineisen & Co.')
    guide = page.locator('#win-guide')
    titles = {}

    def press(control):
        control.tap() if touch else control.click()
        assert not errors, errors

    def snapshot(key):
        if out:
            page.mouse.move(2, 2)
            # Let the tap highlight fade before capturing the illustration.
            page.wait_for_timeout(350)
            guide.screenshot(path=out / f'chapter3-{key}-{width}.png')

    def check(key, setup):
        # Enter from a different goal, preview the illustration, then select that goal.
        js("""()=>{
            setSpeed(0)
            setHints('off')
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            careerFirst(s,'chapter1')
            careerFirst(s,'chapter2')
            s.deliveries=2
            s.lastBill={name:'Z',product:1,qty:12}
            """ + setup + """
            chooseAmbition(s,'automatic')
            updateUI(true)
            openPanel('career')
        }""")
        assert not errors, errors
        candidate = page.locator(f'#win-career .goal-card[data-goal={key}] .card-read')
        assert candidate.count() == 1, (key, js('[...careerOptions(state).keys()]'))
        if not candidate.is_visible():
            press(page.locator('#win-career [data-fold=all-goals] > summary'))
        press(candidate)
        preview = page.locator('#win-goalPreview')
        widget = f'.workshop-picture[data-step={key}]'
        contents = preview.locator(widget).text_content()
        press(preview.locator('.goal-select button').first)
        press(page.locator('#win-career .goal-card[aria-current] button:last-child'))
        assert guide.locator(widget).text_content() == contents
        if width == 360:
            for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
                select_language(page, lang)
                title = guide.locator('.guide-head b').inner_text()
                assert title and title not in titles.setdefault(lang, set()), (key, lang, title)
                titles[lang].add(title)
                assert title == page.locator('#guide span').inner_text(), (key, lang)
                assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (key, lang)
        assert not errors, errors
        snapshot(key)

    check('series', 's.skills.push(9)')
    check('parallel', 's.skills.push(9); careerFirst(s,"series",{product:9}); s.mainMargins=[12,10]')
    assert js('state.guideTarget.product===9 && nextGuideGoal(state).id===9')
    check('paidDuo', """
        s.money=8000
        s.autoOrder=s.talks=false
        s.skills.push(9)
        s.stock[9]=s.stock[s.product]=200
        for(let i=0;i<3;i++) hire(s,0)
        const machine=installBuilding(s,footprint('finish-wood',8,8,0))
        const table=installBuilding(s,footprint('bench',9,5,0))
        if(!commission(s,machine,table,9)) throw Error('missing line')
        s.job.qty=48
        s.job.price=12
        s.autoBuy=true
        for(let i=0;i<16000&&!paidDuoProgress(s,true);i++) {
            if(!s.lines[0].remaining) Object.assign(s.contracts[9],{qty:24,price:12})
            tick(s)
        }
    """)
    assert js("nextGuideGoal(state).score==='1 / 2'")
    assert guide.locator('.growth-time').count() == 2
    check('capital', """
        s.month=6
        s.time=MONTH*6
        s.history=[-50,10,5,6,-3,14].map((profit,i)=>({month:5-i,profit,operating:profit}))
        s.money+=760-earnedWealth(s)
    """)
    assert guide.locator('.growth-chart .negative').count() == 2
    assert guide.locator('.growth-chart .positive').count() == 4
    assert guide.locator('.growth-capital .meter i').evaluate('i=>parseFloat(i.style.width)') == 76
    press(guide.locator('[data-fold=growth-months] summary'))
    assert guide.locator('[data-fold=growth-months] > .row').count() == 6
    press(guide.locator('.primary-action').first)
    assert page.locator('#win-account').is_visible()
    press(page.locator('#win-account .title [data-action=close]'))
    assert guide.locator('[data-fold=growth-months]').evaluate('el=>el.open')

    # Use a real constrained run and change the amount through the normal production window.
    check('buffer', """
        s.autoBuy=s.autoOrder=true
        for(const p of s.presses) p.auto=true
        s.productionMode='rope'
        s.paceStation='cart'
        s.reserveSize='small'
        for(let i=0;i<7200;i++) tick(s,step/secondsPerDay,true)
    """)
    press(guide.locator('.primary-action').first)
    board = page.locator('#win-production')
    press(board.locator('[data-action="reserveSize:normal"]'))
    assert js("!!state.packingTrial && !careerDone(state,'buffer')")
    js("""()=>{
        for(let i=0;i<3600;i++) tick(state,step/secondsPerDay,true)
        updateUI(true)
    }""")
    assert js("state.achievements.buffer.afterWait < state.achievements.buffer.beforeWait")
    assert board.locator('.packing-wait').count() == 2
    assert not errors, errors
    print(browser.browser_type.name, width, 'growth previews, selection, ledger and buffer passed')
    page.close()


parser = ArgumentParser()
parser.add_argument('--out', type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    for engine, width in [(pw.chromium, 1366), (pw.chromium, 390), (pw.webkit, 360)]:
        with engine.launch() as browser:
            play(browser, width, args.out)
