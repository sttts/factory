"""Exercise the research desk, automatic patent notice, hiring and expiry in the browser."""
import sys
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright

from founding import department, found_company, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def staff_proposal(page, touch):
    """Review a worker's actual design without ever closing the visit or opening a different case."""
    js = page.evaluate
    visit = page.locator('#decisionDesk #win-briefing')

    def hit(control):
        if touch:
            control.tap()
        else:
            control.click()

    def click(action):
        hit(visit.locator(f'[data-action="{action}"]'))

    def capture(name):
        if '--capture' in sys.argv:
            size = 'phone' if touch else 'desktop'
            page.screenshot(path=Path(gettempdir()) / f'factory-patent-{size}-{name}.png')

    # A packed can and a used press give us two genuine ideas. Start with the other file open.
    page.set_viewport_size({'width': 390, 'height': 844} if touch else {'width': 1366, 'height': 768})
    js("""()=>{
        setHints('off')
        setSpeed(0)
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.talks=false
        s.money=1000
        for(let i=0;i<3600&&!s.packed;i++) tick(s)
        if(!s.packed) throw Error('No finished tins')
        patentSuggestion(s)
        patentSuggestion(s)
        if(!s.patents.cases.mpress||!s.patents.cases.p0) throw Error('Missing shop proposal')
        patentSelection.set(s,'mpress')
        updateUI(true)
    }""")
    note = page.locator('#notifications .notice:has([data-panel=patents])').filter(has_text=js("patentTitle('p0')"))
    hit(note.locator('.notice-link'))
    assert page.locator('#win-patents h3').inner_text() == js("patentTitle('p0')")
    hit(page.locator('#win-patents .title [data-action=close]'))

    # The employee brings the particular file, even if a different document was last selected.
    now = js("""()=>{
        const s=state,b=s.briefings={next:0,count:0,bonuses:0,heard:[]}
        const t=briefingTopics(s).find(t=>t.patent==='p0')
        patentSelection.set(s,'mpress')
        const {worker:w,remote}=briefingCandidate(s,b,t)
        if(remote||w.serial!==s.patents.cases.p0.author.serial) throw Error('Wrong visitor')
        b.current={key:t.key,serial:w.serial,phase:'knock',start:s.time}
        updateUI(true)
        window.sameVisit=$('#win-briefing')
        window.transitions=0
        new MutationObserver(list=>transitions+=list.length).observe(decisionDesk,{attributes:true,attributeFilter:['open']})
        return state.time
    }""")
    assert js("sameVisit.innerText.includes(patentTitle('p0'))")
    personnel = visit.locator('details[data-fold=personnel]')
    dismissal = personnel.locator('[data-action="briefing:fire"]')
    assert personnel.is_visible() and dismissal.is_hidden()
    click('briefing:admit')
    assert dismissal.is_hidden()
    assert visit.locator('.primary-action').get_attribute('data-action') == 'briefing:advice'

    # The personnel file leaves this invention, the inventor and the clock intact.
    hit(personnel.locator('summary'))
    assert dismissal.is_visible()
    hit(personnel.locator('[data-action^="staffFile:"]'))
    assert js("state.patents.cases.p0.author.name") in visit.locator('.dossier').inner_text()
    click('fileBack')
    assert dismissal.is_hidden() and js('sameVisit === $("#win-briefing") && state.money === 1000')
    assert visit.locator('h3').inner_text() == js("patentTitle('p0')")
    assert 'Anmeldefrist' in visit.inner_text() and 'Anmeldegebühr' in visit.inner_text()
    assert visit.locator('.patent-origin').is_visible()
    capture('visit')
    frame = visit.bounding_box()
    click('briefing:advice')
    assert visit.bounding_box() == frame
    assert not page.locator('#win-patents').count()
    assert js("decisionDesk.open && !briefingShelf.firstChild && briefingFocus.site.office && !transitions")
    assert js("sameVisit===$('#win-briefing') && state.money===1000")
    assert visit.locator('[data-action="patentFile:p0"]').is_disabled()
    reminder = visit.locator('.patent-answer')
    assert reminder.inner_text() == js("tr('„Die Idee bleibt bis zur Frist im Patentbüro. Ich gehe vorher.“')")
    assert dismissal.is_hidden() and visit.locator('.primary-action').get_attribute('data-action') == 'lawyers:1'
    if touch:
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            js('code=>{languageChoice=code;updateLanguage()}', code)
            assert visit.locator('h3').inner_text() == js("tr(patentTitle('p0'))")
            assert reminder.inner_text() == js("tr('„Die Idee bleibt bis zur Frist im Patentbüro. Ich gehe vorher.“')")
            assert visit.locator('.content').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
            assert ('Kein Anwalt frei' in visit.inner_text()) == (code == 'de')
    capture('review')
    assert visit.locator('[data-action="briefing:thanks"]').evaluate(
        '(b)=>b.getBoundingClientRect().bottom<=decisionDesk.getBoundingClientRect().bottom'), js(
        "[$('#win-briefing .content').clientHeight,$('#win-briefing .content').scrollHeight]")
    click('lawyers:1')
    assert js("state.money===1000-lawyerFee && patentWorkload(state)===0")
    assert visit.locator('.primary-action').get_attribute('data-action') == 'patentFile:p0'
    click('patentFile:p0')
    assert visit.locator('.invention.pending').is_visible() and visit.bounding_box() == frame
    assert reminder.inner_text() == js("tr('„Der Antrag ist raus. Jetzt ist das Amt am Zug. Also erst mal keiner.“')")
    assert js("""state.money===1000-lawyerFee-patentCost('p0') && state.patents.cases.mpress.filed===undefined &&
        state.patents.cases.p0.filed===state.month && !transitions && sameVisit===$('#win-briefing')""")
    assert js("state.time") == now
    capture('filed')

    # The pause and the exact file survive a reload, without a second fee.
    assert js("deserialize(readSlot('resume')).briefings.current.key==='patent-p0'")
    page.reload(timeout=30000)
    visit.locator('.invention.pending').wait_for()
    assert js("state.time") == now and js("patentWorkload(state)===1 && state.money===1000-lawyerFee-patentCost('p0')")
    click('briefing:thanks')
    assert js("!decisionDesk.open && state.briefings.current.phase==='return' && !speed")


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE', has_touch=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(game.as_uri(), timeout=20000)
        found_company(page)
        js = page.evaluate
        page.wait_for_function('typeof state !== "undefined" && !!state')
        js('setSpeed(0);state.money=10000;state.nextIncident=1000')
        step = 'months=>{for(let i=0;i<months;i++)monthEnd(state); advanceWindowClock(state,months*60);updateUI(true)}'

        # The early quote must change the actual cost and unlock a future process immediately.
        page.locator('#business [data-deal=lab]').click()
        page.locator('#win-lab .lab-tools input').fill('Rollenbahnen')
        page.locator('#win-lab .lab-stack [data-action="labPick:9"]').click()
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
        assert not desk.count() and js("floorPlan?.category==='machines' && !!state.patents.popup")
        page.keyboard.press('Escape')
        assert js("!speed && editionDesks.has(state) && labDesk===$('#windows #win-lab')")
        js('setSpeed(1)')
        page.locator('#win-paper.delivered .extra-story').wait_for()
        assert js("!clockRunning() && !!state.patents.popup")
        page.keyboard.press('Escape')
        js('setSpeed(0);advanceWindowClock(state,60);updateUI(true)')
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
        js("replaceGame(startShift(state.identity),null,0);setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true)")
        department(page, 'market')
        market = page.locator('#win-market')
        market.locator('input').fill('Schmuckdosen')
        market.locator('.goods-row').click()
        assert 'Kostenlos ab 1956' in market.locator('.goods-preview').inner_text()
        assert 'Forschung ab 1951' in market.locator('.goods-preview').inner_text()
        market.locator('[data-action=earlyLab]').click()
        assert 'Forschung ab 1950' in market.locator('.goods-preview').inner_text()
        assert '276 M' in market.locator('.board-next').inner_text()
        assert js('state.money===foundingCash&&!state.research')

        # Waiting grants a usable product without taking out a patent or buying a machine.
        js("""()=>{
            panels.replaceChildren()
            state.money=5000
            state.month=releaseMonth(1955)-1
            refreshMarket(state)
            updateUI(true)
        }""")
        page.locator('#business [data-deal=lab]').click()
        lab = page.locator('#win-lab')
        lab.locator('.lab-tools input').fill('Biegen und Fügen')
        lab.locator('.lab-stack [data-action="labPick:1"]').click()
        tool = lab.locator('.tree [data-action="research:1"]')
        assert tool.is_disabled() and 'Kostenlos ab 1955' in tool.inner_text()
        js(step, 1)
        assert 'Standard seit 1955' in tool.inner_text()
        assert not desk.count() and js('!state.completedResearch&&!state.research&&!state.objects.length')
        assert js('hasTech(state,1)&&state.skills.includes(9)&&state.skills.includes(10)')
        lab.locator('.standards [data-action="readTech:19"]').click()
        assert js("$('#win-lab').lab.id===19 && !state.research")
        lab.locator('.lab-sheet [data-action="catalog:9"]').first.click()
        assert 'Schnittholz' in page.locator('#win-catalog .hub').inner_text()
        assert page.locator('#win-catalog [data-action="reviewOffer:9"]').first.is_enabled()
        staff_proposal(page, False)
        staff_proposal(page, True)
        assert not errors, errors[:2]
        print(engine.name, 'patent workflow OK')


with sync_playwright() as pw:
    run(pw.chromium)
    if '--all' in sys.argv:
        run(pw.webkit)
        run(pw.firefox)
