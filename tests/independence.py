"""Run the four independence lessons through their usual windows in the offline game."""
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


def play(browser, width, out):
    touch = width < 600
    page = browser.new_page(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(10000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri(), timeout=50000)
    found_company(page, company='Kleineisen & Co.')
    guide = page.locator('#win-guide')
    primary = guide.locator('.primary-action').first
    titles = {}

    def press(control):
        control.tap() if touch else control.click()
        assert not errors, errors

    def snapshot(key, label=None):
        assert not errors, errors
        assert guide.locator('.independence').get_attribute('data-step') == key, guide.inner_text()
        assert guide.locator('[data-goal]').first.get_attribute('data-goal') == key
        if width == 360 and not label:
            for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
                select_language(page, lang)
                title = guide.locator('.guide-head b').inner_text()
                assert title and title not in titles.setdefault(lang, set()), (key, lang, title)
                titles[lang].add(title)
                assert title == page.locator('#guide span').inner_text(), (key, lang)
                assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (key, lang)
        if out:
            page.mouse.move(2, 2)
            guide.screenshot(path=out / f'chapter2-{label or key}-{width}.png')

    def visit(name):
        before = js('serialize(state)')

        # A slow first frame must not use up the ripple before the machine is clickable.
        if width == 360 and name == 'press1':
            js("""()=>{
                const style=document.createElement('style')
                style.textContent='canvas {pointer-events:none !important}'
                document.addEventListener('click',()=>{
                    document.head.append(style)
                    setTimeout(()=>style.remove(),700)
                },{once:true,capture:true})
            }""")
        press(primary)
        window = page.locator('#win-' + name)
        assert window.is_visible(), js('panels.lastElementChild.id')
        marker = page.locator('.goal-route.visible')
        marker.wait_for()
        assert marker.evaluate("""el=>{
            const {left,top}=el.getBoundingClientRect()
            const hit=document.elementFromPoint(left,top)
            return hit===world||!!hit?.closest('button')
        }"""), name
        assert js('serialize(state)') == before, name
        return window

    def close(window):
        press(window.locator('.title [data-action=close]').first)
        assert guide.is_visible()

    def advance(condition, limit=2300):
        js("""([limit,until])=>{
            const s=state
            for(let i=0;i<limit;i++) {
                if(until==='research'&&!s.research||
                    until==='output'&&careerDone(s,'modernize')||s.time>=until) break
                tick(s,.1,false)
            }
            updateUI(true)
        }""", [limit, condition])
        assert not errors, errors

    # Start right after the first chapter. Only the player can authorize the three routines.
    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        const s=state=startShift(state.identity,1,112350)
        arrangeWorkshop(s,0)
        s.money=780
        careerFirst(s,'chapter1')
        chooseAmbition(s,'auto')
        updateUI(true)
        openPanel('guide')
    }""")
    snapshot('routines')
    for count, name, command in [(0, 'market', 'autoBuy'), (1, 'product', 'autoOrder'),
                                 (2, 'press0', 'care'), (2, 'press1', 'care')]:
        assert js('routineStatus(state).count') == count
        target = visit(name)
        press(target.locator('[data-action=' + command + ']').first)
        close(target)
    assert js("careerDone(state,'routines')&&!careerDone(state,'reserve')")
    advance(66)
    snapshot('reserve')
    calendar = visit('cash')
    assert calendar.locator('[data-fold=operating-reserve]').evaluate('el=>el.open')
    close(calendar)
    js('state=deserialize(serialize(state));updateUI(true)')
    advance(89)
    assert js("!careerDone(state,'reserve') && reserveStatus(state).days>=89")
    advance(91)
    assert js("careerDone(state,'reserve') && state.guideTarget.tech===productTech(15)")
    before_study = js('serialize(state)')
    proof = js("certificateDetail(state,state.achievements.reserve)")
    assert 'Eigene Kasse' in proof and 'NaN' not in proof and 'undefined' not in proof

    # Show the same project's funding gap and full price without posting a lab bill on navigation.
    js("state.money=428;updateUI(true)")
    assert js("nextGuideGoal(state).need==='cash' && nextGuideGoal(state).funding.required===474")
    snapshot('invention')
    preview = visit('lab')
    assert '46' in preview.locator('.lab-cost .retrofit-issue').inner_text()
    assert preview.locator('[data-action^="research:"]').first.is_enabled()
    close(preview)
    js("state.money=780;updateUI(true)")
    lab = visit('lab')
    press(lab.locator('button[data-action^="research:"]').first)
    close(lab)
    assert js('state.money===630 && nextGuideGoal(state).project.cost===24')
    advance(126)
    snapshot('invention', 'running')
    advance('research')
    if page.locator('#win-patents').is_visible():
        close(page.locator('#win-patents'))
    snapshot('modernize')
    key = js('state.guideTarget.machine')
    assert key == 'a1'
    before = js('state.money')
    machine = visit('press0')
    press(machine.locator('.retrofit-offer button[data-action^="orderRetrofit:"]').first)
    close(machine)
    assert js('bankAmount(state.money+24)') == before
    snapshot('modernize', 'building')

    # Separate the handover from a production stroke that may occur on the very same tick.
    js("advanceRetrofits(state,nextGuideGoal(state).project.quote.remaining);updateUI(true)")
    assert js("state.firstRetrofit && !careerDone(state,'modernize') && !careerDone(state,'chapter2')")
    snapshot('modernize', 'trial')
    advance('output')
    assert js("careerDone(state,'chapter2') && state.achievements.modernize.machine") == key
    assert js("careerDone(deserialize(serialize(state)),'chapter2') && activeChapter(state)===2")

    # Reload an old lab goal after the final public release. The other lessons keep their own evidence.
    if width == 360:
        js("""data=>{
            panels.replaceChildren()
            const s=deserialize(data)
            chooseAmbition(s,'invention')
            s.month=releaseMonth(lastStandardYear)
            s.time=s.month*MONTH
            state=deserialize(serialize(s))
            updateUI(true)
            openPanel('career')
        }""", before_study)
        assert js("state.guideTarget.key==='modernize' && !careerDone(state,'invention')")
        career = page.locator('#win-career')
        assert career.locator('#chapter-1[aria-selected=true]').is_visible()
        assert career.locator('.goal-card[aria-current]').get_attribute('data-goal') == 'modernize'
        assert not career.locator('.goal-card[data-goal=invention]').count()
        checks = career.locator('.chapter-checks')
        assert checks.locator('i.passed').count() == 2, checks.inner_text()
        labels = set()
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, lang)
            labels.add(checks.locator('i.waived ~ b').inner_text())
            assert checks.evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert 'Entfällt · Allgemeinwissen' in labels and len(labels) == 7, labels

        # A waived research lesson can still open the public catalogue without awarding a discovery.
        before = js('serialize(state)')
        press(checks.locator('[data-action="panel:lab"]'))
        lab = page.locator('#win-lab')
        assert lab.is_visible()
        press(lab.locator('.title [data-action=close]'))
        assert career.is_visible() and js('serialize(state)') == before
        assert js("orderRetrofit(state,nextGuideGoal(state).project.quote.token)")
        advance('output')
        assert js("careerDone(state,'chapter2') && !careerDone(state,'invention')")
        assert 'Entfällt · Allgemeinwissen' in js('certificateDetail(state,state.achievements.chapter2)')
    assert not errors, errors
    print(browser.browser_type.name, width, 'routines, reserve, research and verified machine output passed')
    page.close()


parser = ArgumentParser()
parser.add_argument('--out', type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    for engine, width in [(pw.chromium, 1366), (pw.chromium, 390), (pw.webkit, 360)]:
        with engine.launch() as browser:
            play(browser, width, args.out)
