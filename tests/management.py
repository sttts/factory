"""One-off purchasing approval and per-site authority in the real management desk."""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
from founding import found_company


def routine_checks(page, width, action):
    js = page.evaluate

    def choose(panel, command):
        target = page.locator(f'#win-{panel} [data-action="{command}"]').first
        if width < 800:
            target.tap()
        else:
            target.click()

    # One earlier delivery, followed by two purchases for separate production runs.
    js("""panels.replaceChildren(); state=startShift(state.identity); state.money=10000
        state.purchasesLearned=1;state.purchase=null;state.autoBuy=false;marketIndex=0;openPanel('market');updateUI(true)""")
    market = page.locator('#win-market')
    assert market.locator('.title > span').inner_text() == 'Einkauf'
    assert market.locator('[data-action=autoBuy]').is_hidden()
    assert market.locator('.supply-action button').get_attribute('data-action') == 'buy:72'
    assert 'An den Maschinen 0:18' in market.locator('.desk-focus').inner_text()
    market.locator('[data-fold=reorder] > summary').click()
    assert all(text in market.inner_text() for text in ('Vorratsdauer', 'Zahlungsgrenze', 'Preisgrenze', 'Meyer'))
    market.locator('[data-fold=lot-size] > summary').click()
    choose('market', 'buy:12')
    js("for(let i=0;i<60*20&&supplierPurchases(state).length;i++)tick(state);updateUI(true)")
    assert not market.locator('[data-action="routineDesk:buying"]').count()
    assert js("state.purchasesLearned===2")
    js("state.job.since=state.time")
    if not market.locator('[data-action="buy:12"]').is_visible():
        market.locator('[data-fold=lot-size] > summary').click()
    choose('market', 'buy:12')
    assert js("state.routines.counts.buying===2 && !state.management")
    assert not market.locator('[data-action="routineDesk:buying"]').count()
    js("for(let i=0;i<60*20&&supplierPurchases(state).length;i++)tick(state);updateUI(true)")
    assert js("state.achievements.buying.qty===3")
    market.locator('[data-action="delegate:buying"]').scroll_into_view_if_needed()
    market.screenshot(path=Path(gettempdir()) / f'factory-reorder-{width}.png')
    content = market.locator('.content')
    scroll = content.evaluate('el=>el.scrollTop')
    choose('market', 'delegate:buying')
    assert js("deskRole==='buying' && deskUnit===0 && !state.management")
    action('resumeDesk')
    after = content.evaluate('el=>el.scrollTop')
    assert after == scroll, (scroll, after)

    # A phone can fit the last lines into fewer rows while the purchasing desk is covered.
    bottom = content.evaluate('el=>{el.scrollTop=el.scrollHeight;return el.scrollTop}')
    for command in ('resumeDesk', 'close'):
        choose('market', 'delegate:buying')
        action(command)
        after = content.evaluate('el=>el.scrollTop')
        assert after == bottom, (command, bottom, after)
        assert market.locator('[data-fold=reorder]').evaluate('el=>el.open')

    choose('market', 'muteRoutine:buying')
    js("state=deserialize(serialize(state));updateUI(true)")
    assert not market.locator('[data-action="routineDesk:buying"]').count()
    choose('market', 'autoBuy')
    assert js('state.autoBuy')
    # Inspect either candidate without disabling the free rule or spending any money.
    desk = page.locator('#win-management')
    before = js('JSON.stringify(state.management)')
    cash = js('state.money')
    for lang in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
        js('code=>{setLanguage(code);updateUI(true)}', lang)
        buttons = market.locator('.routine-switch button')
        assert buttons.count() == 3
        hints = buttons.evaluate_all('nodes=>nodes.map(b=>buttonHelp(b))')
        assert all(hints) and '3' in hints[2] and len(set(hints)) == 3, (lang, hints)
        assert ('Gehalt' in hints[2]) == (lang == 'de'), (lang, hints)
        if width > 800 and lang == 'de':
            for index, expected in enumerate(('Menge und Zeitpunkt', 'Kein Gehalt', 'Bewerbungen ansehen')):
                target = buttons.nth(index)
                target.hover()
                page.wait_for_function('t=>document.querySelector("#buttonHelp")?.innerText.includes(t)', arg=expected)
                assert target.get_attribute('aria-describedby') == 'buttonHelp'
        choose('market', 'delegate:buying')
        assert desk.locator('.manager').count() == 2
        if lang == 'de':
            desk.screenshot(path=Path(gettempdir()) / f'factory-shortlist-{width}.png')
        action('officer:buying-1')
        action('draftDown:budget')
        assert js('state.autoBuy && !managementSalary(state) && managementPolicy(state,0).budget===250')
        assert desk.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert desk.locator('[data-action=hireDelegate]').get_attribute('data-intent') == 'accept'
        if lang == 'de':
            desk.screenshot(path=Path(gettempdir()) / f'factory-delegation-{width}.png')
        action('cancelAppointment')
        action('close')
        assert js('JSON.stringify(state.management)') == before and js('state.money') == cash
    js("setLanguage('de');updateUI(true)")
    choose('market', 'delegate:buying')
    action('officer:buying-2')
    action('hireDelegate')
    assert js("state.autoBuy && supervision(state,0,'buying')===2 && managementSalary(state)===3")
    action('close')
    assert market.locator('[data-action="delegate:buying"]').get_attribute('aria-pressed') == 'true'
    assert 'Theo Pfennig' in market.locator('.lead-contact').inner_text()
    assert 'Abberufung' in market.locator('[data-action=autoBuy]').evaluate('b=>buttonHelp(b)')
    choose('market', 'autoBuy')
    assert js("state.autoBuy && !supervision(state,0,'buying') && managementSalary(state)===3")
    choose('market', 'routineDesk:buying')
    action('mandate:2')
    desk.locator('[data-fold="replace-buying"] summary').click()
    action('officer:buying-0')
    action('close')
    assert js("state.autoBuy && !managementSalary(state) && !supervision(state,0,'buying')")
    choose('market', 'routineDesk:limits')
    action('limitUp:budget')
    action('manageTab:staff')
    action('officer:production-2')
    assert js("!executive(state,'staff')")
    action('draftAdvice')
    action('hireDelegate')
    assert js("supervision(state,0,'staff')===1 && !supervision(state,0,'production')")
    action('mandate:2')
    js("state.workers.splice(5,1);state.revision++;runExecutives(state);updateUI(true)")
    assert js("state.workers.length===9 && state.management.reports[0].action==='recruit'")
    action('mandate:1')
    js("tradeShares(state,plantAt(state,7),51);updateUI(true)")
    action('manageSite:7')
    action('manageTab:limits')
    action('limitDown:price')
    desk = page.locator('#win-management')
    desk.locator('[data-fold="limits-7"] summary').click()
    action('copyLimits:0-7')
    assert js("managementPolicy(state,7).price===50 && managementPolicy(state,7).budget===500")
    assert js("!supervision(state,7,'buying') && !plantAt(state,7).director")
    action('resumeDesk')
    choose('market', 'close')

    # The plant manager starts a real job, and an older report remains attributable after dismissal.
    js('visitSite(7);updateUI(true)')
    choose('plant', 'managePlant:on')
    js("for(let i=0;i<60*15&&!state.routines.takeover.first;i++)tick(state);updateUI(true)")
    assert js("state.routines.takeover.first.action==='production'")
    choose('plant', 'manageSite:7')
    action('manageTab:report')
    assert 'Erste Entscheidung' in desk.inner_text() and 'Otto Eilig' in desk.inner_text()
    desk.screenshot(path=Path(gettempdir()) / f'factory-director-{width}.png')
    action('manageTab:production')
    action('manageSite:0')
    action('manageTab:staff')
    desk.locator('[data-fold="replace-production"] summary').click()
    action('officer:production-0')
    assert js("!supervision(state,0,'staff') && !managementSalary(state)")
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{setLanguage(code);updateUI(true)}', code)
        for tab in ('report', 'limits', 'staff'):
            action('manageTab:'+tab)
            assert desk.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (code, tab)
            assert desk.locator('.content button').evaluate_all("bs=>bs.every(b=>buttonHelp(b))"), (code, tab)
    action('resumeDesk')
    choose('plant', 'managePlant:off')
    assert js("!directorPayroll(state) && state.routines.takeover.first.qty===1")
    choose('plant', 'close')
    js("openPanel('press0')")
    assert js("state.presses.every(p=>!p.auto)")
    choose('press0', 'care')
    assert js("state.presses[0].auto && !state.presses[1].auto")
    choose('press0', 'threshold:40')
    choose('press0', 'manual:technical')
    assert js("!state.presses[0].auto && state.presses[0].threshold===40 && saveLocal('resume')")

    # The receiving tab gets the current company, local exceptions and settings exactly once.
    if width > 800:
        slot = js('gameId')
        sibling = page.context.new_page()
        sibling.goto(page.url)
        sibling.locator(f'#gameList [data-game="{slot}"]').click()
        sibling.wait_for_function('hasControl && !games.open')
        page.wait_for_function('!hasControl')
        assert sibling.evaluate("""!speed && !state.presses[0].auto && state.presses[0].threshold===40 &&
            !routineSuggested(state,'buying') && managementPolicy(state,7).budget===500 &&
            state.routines.takeover.first.qty===1 && state.management.reports.length===1""")
        assert not js("saveLocal('resume')")
        sibling.evaluate("setMandate(state,0,'staff',2);runExecutives(state);saveLocal('resume')")
        js("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function('hasControl')
        assert js("state.management.reports.length===1 && state.workers.length===9")
        sibling.close()


def check_settings(page, width):
    js = page.evaluate
    js("""()=>{
        const s=state=startShift(state.identity,1,112350)
        s.money=8000
        s.rail={product:1,cars:2,auto:true,train:null,received:0}
        tradeShares(s,plantAt(s,4),51)
    }""")
    for window, command, prop, modes in [
        ('parts', 'buyParts', 'state.network.buyParts', ('Nur Eigenfertigung', 'Fehlende zukaufen')),
        ('rail', 'railAuto', 'state.rail.auto', ('Manuell', 'Automatisch')),
        ('crew', 'replacement', 'state.replacement', ('Stelle frei lassen', 'Nachbesetzen')),
        ('plant', 'wholesale', 'plantAt(state,4).wholesale', ('Manuell', 'Automatisch')),
        ('plant', 'sourceLocal', 'plantAt(state,4).sourceLocal', ('Nur Lieferung', 'Vor Ort zukaufen')),
    ]:
        js("""id=>{
            panels.replaceChildren()
            if(id==='plant') visitSite(4)
            else openPanel(id)
            updateUI(true)
        }""", window)
        if window == 'crew':
            assert page.locator('#win-crew [data-action="panel:hire"]').is_visible()
            assert not page.locator('#win-crew [data-action=hireTeam]').count()
        group = page.locator(f'#win-{window} .setting-switch:has([data-action="{command}:1"])')
        if window == 'crew':
            assert group.get_attribute('aria-label') == 'Bei Renteneintritt'
        group.evaluate("el=>el.scrollIntoView({block:'center'})")

        # A second click on the selected value must not flip it back or move the window to the top.
        for value in (0, 1, 1):
            choice = group.locator(f'[data-action="{command}:{value}"]')
            (choice.tap if width < 800 else choice.click)()
            assert js(prop) == bool(value), command
            assert group.locator('[aria-pressed=true]').count() == 1
            assert choice.get_attribute('aria-pressed') == 'true'
            assert choice.text_content() == '✓ ' + modes[value]
            assert group.locator('[aria-pressed=false]').text_content() == modes[1-value]
            assert choice.get_attribute('data-intent') == 'filter'
            if window == 'rail':
                assert ('bei 24 Stück oder weniger' in page.locator('#win-rail').inner_text()) == bool(value)
            assert group.evaluate("""el=>{
                const [a,b]=el.querySelectorAll('button')
                return a.offsetTop===b.offsetTop && [a,b].every(button=>{
                    const text=document.createRange()
                    text.selectNodeContents(button)
                    const box=button.getBoundingClientRect(), label=text.getBoundingClientRect()
                    const centerOffset=(label.left+label.right-box.left-box.right)/2
                    return Math.abs(centerOffset)<1 && label.width<box.width && label.height<26
                })
            }"""), command
            assert choice.evaluate("""el=>{
                const r=el.getBoundingClientRect(), c=el.closest('.content').getBoundingClientRect()
                return r.top>=c.top-1 && r.bottom<=c.bottom+1
            }"""), command
    assert js('!state.rail.train && !plantAt(state,4).sold')

    # Opening the parts window must keep the selected procurement mode.
    js("panels.replaceChildren();showCatalog(1);updateUI(true)")
    details = page.locator('#win-catalog [data-fold=catalog-ready]')
    if not details.evaluate("el=>el.open"):
        summary = details.locator('summary').first
        (summary.tap if width < 800 else summary.click)()
    link = details.locator('.preparation [data-action="proposalParts:1"]')
    assert link.inner_text() == 'Vorfertigung öffnen'
    assert link.get_attribute('data-intent') == 'view'
    (link.tap if width < 800 else link.click)()
    assert js("state.network.buyParts && $('#win-parts').partAdvice.proposal===1")


def check(browser, width, height):
    context = browser.new_context(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=width < 800)
    page = context.new_page()
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
    found_company(page)
    js = page.evaluate
    js("""setSpeed(0); hintBook.off=true; hideHint(); panels.replaceChildren()
        state=startShift(state.identity); state.money=100000
        tradeShares(state,plantAt(state,7),51)
        plantAt(state,7).stock.fill(0)
        visitSite(7); updateUI(true)""")
    desk = page.locator('#win-management')

    def action(key):
        target = desk.locator(f'[data-action="{key}"]').first
        if width < 800:
            target.tap()
        else:
            target.focus()
            page.keyboard.press('Enter')

    page.locator('#win-plant [data-action="manageSite:7"]').click()
    action('officer:buying-1')
    assert js("!executive(state,'buying')")
    action('hireDelegate')
    assert js("supervision(state,7,'buying')===2")
    action('manageTab:limits')
    action('limitDown:price')
    action('limitDown:price')
    assert js('managementPolicy(state,7).price===20 && managementPolicy(state,0).price===100')
    js('runExecutives(state);updateUI(true)')
    assert js('!plantAt(state,7).stock[12]')
    action('manageTab:report')
    assert 'Preisgrenze' in desk.inner_text()
    desk.screenshot(path=Path(gettempdir()) / f'management-{width}.png')
    approve = desk.locator('[data-action^="authorize:buying-7-"]')
    approve.click()
    assert js('plantAt(state,7).stock[12]===5 && managementPolicy(state,7).price===20')
    assert not approve.count()
    js('state=deserialize(serialize(state));runExecutives(state);updateUI(true)')
    assert js('state.management.reports.length===1 && state.management.reports[0].count===1')
    for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
        js('code=>{setLanguage(code);updateUI(true)}', code)
        for tab in ('production', 'sales', 'buying', 'technical', 'limits', 'report'):
            action('manageTab:'+tab)
            assert desk.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (code, tab)
    routine_checks(page, width, action)

    # All three entry points use the same shortlist. A technical appointment may opt in just this machine.
    js("panels.replaceChildren();state=startShift(state.identity);state.autoOrder=true;updateUI(true)")
    for panel, role, index in [('product', 'sales', 1), ('production', 'production', 2), ('press0', 'technical', 1)]:
        js('panel=>{panels.replaceChildren();openPanel(panel);updateUI(true)}', panel)
        entry = page.locator(f'#win-{panel} [data-action="delegate:{role}"]').first
        assert entry.evaluate('b=>buttonHelp(b)').find('Bewerbungen') >= 0
        if width < 800:
            entry.tap()
        else:
            entry.click()
        assert desk.locator('.manager').count() == 2
        action(f'officer:{role}-{index}')
        assert not js('role=>!!executive(state,role)', role)
        action('hireDelegate')
        action('close')
        assert js('role=>supervision(state,0,role)===2', role)
        assert entry.get_attribute('aria-pressed') == 'true'
    assert js('state.autoOrder && careAuthority(state,state.presses[0])===2 && !careEnabled(state,state.presses[1])')
    check_settings(page, width)
    assert not errors, errors[:2]
    context.close()


with sync_playwright() as pw:
    with pw.chromium.launch() as browser:
        check(browser, 1366, 768)
        check(browser, 390, 844)
        print('management desk OK')
