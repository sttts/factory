"""Special editions, editorial links and quiet hours in the packed game."""
from pathlib import Path
import sys
from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright

from founding import department, found_company, select_language


root = Path(__file__).resolve().parents[1]
url = (root / 'dist/Factory.html').as_uri()


def check_trends(page):
    # Compare two archived issues even when the live market has moved on.
    page.evaluate("""()=>{
        state=startShift(state.identity)
        for(let i=1;i<=3;i++) {
            state.month=i
            state.time=i*MONTH
            publish(state)
        }
        const [,now,was]=state.news
        Object.assign(now,{rate:4,demand:93,project:2,ideaCost:230,ideaMonths:4})
        Object.assign(was,{rate:3,demand:108,project:2,ideaCost:230,ideaMonths:5})
        Object.assign(now.finance,{loan:6,qty:24,price:8,material:2,margin:-1})
        Object.assign(was.finance,{loan:6,qty:12,price:10,material:2,margin:-2})
        const wages=(pay,power)=>'Löhne · '+unitMark(pay)+' · Energie und Unterhalt · '+unitMark(power)
        const tax='Steuern · '+unitMark(3)
        now.stories=['3 neue Bewerbungen',wages(18,3),tax,'Neue Bewerbung · Lager · Vera Beispiel']
        was.stories=[wages(17,4),tax,'3 neue Bewerbungen']
        now.ticker='Weißblech kostet '+unitMark(2)+' je Einheit. Kroll sucht 24 Stück für '+unitMark(8)+' pro Stück. Die Händler rechnen mit steigenden Bestellungen.'
        readPaper(2)
        updateUI(true)
    }""")
    paper = page.locator('#win-paper')
    rates = paper.locator('article + article > .row .paper-trend')
    assert rates.all_text_contents() == ['→', '↑', '↓']
    assert rates.nth(1).get_attribute('title') == 'Gestiegen · Vormonat · 3 %'
    assert rates.nth(2).get_attribute('aria-label') == 'Gesunken · Vormonat · 108 %'
    assert paper.locator('.paper-order .paper-trend').all_text_contents() == ['↑', '↓', '→', '↑']
    assert paper.locator('.lab-quote .paper-trend').all_text_contents() == ['→', '↓']
    assert '24↑ Stück' in paper.inner_text()
    assert 'neue Bewerbungen' not in paper.inner_text() and 'Vera Beispiel' not in paper.inner_text()
    assert 'Steuern · 3,00 M→' in paper.inner_text().replace('\xa0', ' ')
    assert '18,00 M↑ · Energie und Unterhalt · 3,00 M↓' in paper.inner_text().replace('\xa0', ' ')
    select_language(page, 'en')
    assert rates.nth(2).get_attribute('title') == 'Down · Last month · 108 %'
    assert '24↑ units' in paper.inner_text()
    assert 'new applications' not in paper.inner_text() and 'Vera Beispiel' not in paper.inner_text()
    assert 'Taxes · 3.00 M→' in paper.inner_text().replace('\xa0', ' ')
    select_language(page, 'de')
    assert paper.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')

    # A different order or research topic has no meaningful comparison. The rates still do.
    page.evaluate("state.news[2].finance.product=1;state.news[2].project=3;updateUI(true)")
    assert not paper.locator('.paper-order .paper-trend,.lab-quote .paper-trend').count()
    assert '24↑' not in paper.inner_text() and rates.count() == 3
    page.evaluate("state.news.splice(2,1);updateUI(true)")
    assert not paper.locator('.paper-trend').count()


def check_applications(page):
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        setSpeed(0)
        state=startShift(state.identity)
        state.applicants=[]
        unreadExtra=null
        openPanel('paper')
        updateUI(true)
    }""")
    paper = page.locator('#win-paper')
    inbox = page.locator('#win-hire')
    ad = paper.locator('.paper-vacancies')
    assert not ad.count()
    js("""()=>{
        advertiseJob(state,'Lager')
        advertiseJob(state,'Verpackung',true)
        advertiseJob(state,'Lager')
        state=deserialize(serialize(state))
        updateUI(true)
    }""")
    assert ad.locator('strong').inner_text() == js('state.identity.companyName')
    assert ad.locator('span').all_inner_texts() == ['Lager', 'Verpackung']
    select_language(page, 'en')
    assert ad.locator('b').inner_text() == 'Job openings'
    assert ad.locator('span').all_inner_texts() == ['Warehouse', 'Packing']
    select_language(page, 'de')

    # Replies appear in the existing inbox. Only the original job adverts stay in the archive.
    js('state.time=MONTH;monthEnd(state);readPaper(1);updateUI(true)')
    serial, name = js('[state.applicants[3].serial,state.applicants[3].name]')
    assert name not in paper.inner_text() and 'Bewerbungen' not in paper.inner_text()
    assert not ad.count() and not paper.locator('[data-action^="showApplicant:"]').count()
    target = page.locator(f'#notifications [data-candidate="{serial}"]')
    assert name in target.inner_text() and 'Lager' in target.inner_text()
    assert target.locator('.notice-link').get_attribute('aria-description')

    # A previous rejection shifts every index. A link must still focus the original application.
    js("state.applicants.shift();updateUI(true)")
    target.locator('.notice-link').click()
    letter = inbox.locator('.letter:focus')
    assert name in letter.inner_text() and letter.locator('[data-action="hire:2"]').is_visible()
    assert js('state.applicants.length===4')
    letter.locator('[data-action="reject:2"]').click()
    page.keyboard.press('Escape')
    assert not target.count() and js('state.applicants.length===3')

    js("state.time=2*MONTH;monthEnd(state);state=deserialize(serialize(state));readPaper(0);updateUI(true)")
    assert js('issue===0') and ad.locator('span').all_inner_texts() == ['Lager', 'Verpackung']
    assert not ad.locator('button').count() and name not in paper.inner_text()
    assert js('state.applicants.length===3')


def check(engine):
    # Exercise offline reloads with a fresh disk-backed profile. Chromium can drop an incognito file URL's
    # entire local storage area between documents even when its history entry survives.
    with engine.launch_persistent_context('', viewport={'width': 1440, 'height': 904}, locale='de-DE') as context:
        errors = []
        observer = context.pages[0] if context.pages else context.new_page()
        observer.on('pageerror', lambda error: errors.append(str(error)))
        observer.goto(url, timeout=30000)

        # Set the retired preference once, before the game starts. Reloads must only see real saved data.
        observer.evaluate("localStorage.setItem('factory-paper-auto','off')")
        page = context.new_page()
        page.set_default_timeout(6000)
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url, timeout=30000)
        assert page.evaluate("localStorage.getItem('factory-paper-auto')") == 'off'
        found_company(page)
        page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        paper = page.locator('#win-paper')
        tab = page.locator('header [data-panel=paper]')

        # Use the normal month-end path, with rendering at each issue and no wall-clock drift.
        js("""()=>{
            frame=now=>{drawPayments(state,now);updateUI();requestAnimationFrame(frame)}
            state=startShift(state.identity)
            state.money=4000
            state.nextIncident=1000

            // These calendar jumps run no production. Keep the order feasible until the interruption test.
            state.job.due=24
            setSpeed(4)
            window.nextIssue=()=>{
                state.time=(state.month+1)*MONTH
                monthEnd(state)
                advanceNetwork(state,0)
                render(state)
                updateUI(true)
            }
        }""")
        page.wait_for_timeout(120)
        js('nextIssue()')
        assert not paper.count() and js("unreadExtra===null && state.guidance.call.topic==='premium'")
        js('nextIssue()')
        # Christmas advice expires automatically. The newspaper still respects the reading break.
        assert not paper.count() and js("""unreadExtra===2 && !state.guidance.call && officeCard.hidden &&
            state.guidance.history[0].topic==='premium' && state.guidance.history[0].outdated && speed===4""")
        js("advanceWindowClock(state,60);updateUI(true)")
        assert paper.locator('h3').inner_text() == 'Die Dose lernt Farbe'
        wire = paper.locator('.world-wire')
        assert 'Genf' in wire.inner_text() and wire.locator('time').inner_text() == 'Jan 1951'
        assert js('speed===4 && issue===2 && clockRunning()')
        assert paper.locator('.fair button').count() == 5
        assert 'Mehrfarblack' in paper.locator('.lab-column').inner_text()
        assert '230 M' in paper.locator('.lab-quote').inner_text()
        assert 'Kroll & Söhne' in paper.locator('.quotations').inner_text()
        assert paper.locator('.quotations .up, .quotations .down').count() >= 1
        assert 'Blechdosen' in paper.locator('.paper-order').inner_text()
        assert paper.locator('[data-action="volumes:0"]').count() == 1
        page.wait_for_timeout(450)
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.wait_for_function('paymentCanvas.hidden')
            page.screenshot(path=root / 'art/03-spiel/sonderausgabe.png')

        # A link goes to the correct branch without starting an expensive project.
        paper.locator('.lab-column button').click()
        assert page.locator('#win-lab .press-pick').get_attribute('data-action') == 'research:2'
        assert js('!state.research')
        page.keyboard.press('Escape')
        paper.locator('[data-action="readTech:25"]').click()
        assert js("$('#win-lab').lab.id===25 && !state.research")
        page.locator('#win-lab .lab-sheet [data-action="catalog:15"]').first.click()
        assert js('catalogId===15 && !state.research')
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            assert ('Die Dose lernt Farbe' in paper.inner_text()) == (code == 'de')
            assert ('Forschungsidee' in paper.inner_text()) == (code == 'de')
            assert ('Börsenblatt' in paper.inner_text()) == (code == 'de')
            assert ('Aus aller Welt' in wire.inner_text()) == (code == 'de')
            assert ('Flüchtlingshilfswerk' in wire.inner_text()) == (code == 'de')
            assert ('Morgenausgabe' in paper.inner_text()) == (code == 'de')

        js("document.activeElement.blur()")

        # Back issues use the printed month, including the first issue of a pre-existing game.
        paper.locator('[data-action=older]').click()
        assert 'Stockholm' in wire.inner_text()
        advert = paper.locator('.paper-ad-space > .advert')
        assert advert.is_visible() and advert.locator('small').inner_text() == 'ANZEIGE'
        assert advert.bounding_box()['y'] < paper.locator('.lab-column').bounding_box()['y']
        assert paper.evaluate('win=>win.offsetWidth') == 835
        paper.locator('[data-action=older]').click()
        assert 'Menschenrechtskonvention' in wire.inner_text()
        assert 'Uruguay' in paper.locator('.cup-final').inner_text()
        paper.locator('[data-action=today]').click()
        assert 'Genf' in wire.inner_text()

        # Keep the issue being read in place. Only the newest missed edition gets a bookmark.
        js('state.research={id:1,remaining:1};nextIssue()')
        assert js('issue===2 && unreadExtra===3 && state.patents.popup==="p1"')
        assert 'Genf' in wire.inner_text()
        page.keyboard.press('Escape')
        paper.locator('.extra-story').wait_for()
        assert js("specialReading() && !clockRunning() && issue===3 && speed===4 && nextPaperMonth===8")
        assert not page.locator('#win-patents').count()
        page.keyboard.press('Escape')
        js('advanceWindowClock(state,60);updateUI(true)')
        page.locator('#win-patents [data-action=close]').first.click()
        js('state.crisis=8;nextIssue()')
        assert not paper.count() and js('unreadExtra===4')
        js('nextIssue()')
        assert not paper.count() and js('unreadExtra===4')
        department(page, 'paper')
        assert js('issue===4 && unreadExtra===null && clockRunning() && nextPaperMonth===8')
        assert 'Wirtschaftskrise' in paper.inner_text()
        paper.locator('[data-action=today]').click()
        assert js('issue===5')
        page.keyboard.press('Escape')

        # Test both clocks, construction and panning before leaving a modal map for an open dossier.
        js("""()=>{
            window.alertIssue=()=>{
                // Alternate two real alerts. Research now opens a patent file with its own quiet period.
                state.crisis=state.crisis?0:4
                state.shortage=state.crisis?0:4
                nextIssue()
            }
            nextPaperTime=0
            alertIssue()
        }""")
        assert not paper.count() and js('unreadExtra===6')
        js('nextPaperTime=Date.now()+90000;nextPaperMonth=0;alertIssue()')
        assert not paper.count() and js('unreadExtra===7')
        js("nextPaperTime=0;building='road';alertIssue()")
        assert not paper.count() and js('unreadExtra===8')
        js("building=false;drag={};alertIssue();drag=null")
        assert not paper.count() and js('unreadExtra===9')

        # The transport map exposes playback controls, but the queued issue still waits for the map to close.
        js("openPanel('crew');openTool('fleet');advanceWindowClock(state,60);alertIssue()")
        assert not paper.count() and js('unreadExtra===10 && editionDesks.get(state)?.month===10')
        js("openTool('district')")
        assert not paper.count() and js('unreadExtra===10 && editionDesks.get(state)?.month===10')
        page.locator('#win-district .title [data-action=close]').first.click()
        assert paper.is_visible() and js("issue===10 && unreadExtra===null && panels.lastElementChild===$('#win-paper')")
        page.keyboard.press('Escape')
        assert js("panels.lastElementChild===$('#win-crew') && !editionDesks.has(state)")
        page.keyboard.press('Escape')

        # Give the next issue a fresh slot while Hilde is waiting for a reply about a projected miss.
        js('state.job.due=state.month+1;state.time++;updateUI(true)')
        assert js('!callPause.hidden && officeCard.offer.urgent.left>0 && officeCard.offer.race.gap<0')
        js('nextPaperMonth=nextPaperTime=0;advanceWindowClock(state,60);alertIssue()')
        assert js("!callPause.hidden && state.guidance.call.topic==='order' && !$('#win-winter')")
        assert not paper.count() and js('unreadExtra===11')
        page.locator('#officeCall [data-call=read]').click()
        assert not paper.count()
        js("advanceWindowClock(state,60);updateUI(true)")
        assert paper.count() and js('issue===11 && unreadExtra===null')
        assert not paper.locator('[data-action=paperMode],.paper-support').count()
        page.keyboard.press('Escape')

        # Check the regular autosave, independent of the final pagehide write tested in persistence.py.
        def reload_paper(bookmark, witness=None):
            slot = js('gameId')
            saved = """([slot,bookmark])=>{
                const file=JSON.parse(readSlot('resume',slot))
                return file?.state.month===12 && file.session.speed===0 && file.session.unreadExtra===bookmark
            }"""
            page.wait_for_function(saved, arg=[slot, bookmark], polling=200, timeout=12000)

            # Confirm the first autosave has reached the other document before replacing the writer.
            if witness is not None:
                witness.wait_for_function(saved, arg=[slot, bookmark], polling=200, timeout=12000)
                assert witness.evaluate('!gameId && !hasControl')
            page.reload(timeout=30000)
            assert js("id=>!!readSlot('resume',id)", slot), (
                'Missing offline save after reload', engine.name, bookmark,
                js("[localStorage.length, localStorage.getItem('factory-paper-auto'), !!history.state?.factory]"))
            try:
                page.wait_for_function('hasControl')
            except PlaywrightTimeout:
                print('Newspaper reload', engine.name, bookmark, errors, js("""()=>({
                    selected:!!gameId, menu:games.open, warning:games.warning, protectedSlot,
                    historySlot:!!history.state?.factory, entries:gameEntries().length, reloadedPage,
                    hidden:document.hidden, focus:document.hasFocus(), focused, playMode,
                    pageSuspended, pending:!!pendingControl, hasControl
                })"""))
                raise
            assert not paper.count()
            assert js('gameId') == slot
            assert js('[speed,state.month,unreadExtra]') == [0, 12, bookmark]

        # The next issue belongs to the quiet period even when the previous one was closed immediately.
        js('alertIssue()')
        assert not paper.count() and js('unreadExtra===12')
        assert 'unread' in tab.get_attribute('class')
        js('setSpeed(0)')
        reload_paper(12, observer)
        observer.close()

        # A reload can lose its history entry and miss the departing document's pagehide write.
        js("""history.replaceState(null,'')
              window.addEventListener('pagehide',()=>sessionStorage.removeItem('factory-current'))""")
        reload_paper(12)

        # A visible reload can regain focus just after pageshow, without a second focus event.
        js("sessionStorage.setItem('delay-focus','once')")
        page.add_init_script("""if(sessionStorage.getItem('delay-focus')) {
            sessionStorage.removeItem('delay-focus')
            Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false})
            addEventListener('pageshow',()=>requestAnimationFrame(()=>{delete document.hasFocus}),{once:true})
        }""")
        reload_paper(12)
        assert js("focused && document.hasFocus() && playMode==='focus'")
        department(page, 'paper')
        assert js('issue===12') and not wire.count()

        # A normal restore keeps both deadlines but does not reopen a paper just read.
        deadlines = js('[nextPaperMonth,nextPaperTime]')
        assert deadlines[0] == 17 and js('nextPaperTime>Date.now()')
        reload_paper(None)
        assert js('[nextPaperMonth,nextPaperTime]') == deadlines

        # The mobile layout distinguishes a dated anniversary from the current issue.
        page.set_viewport_size({'width': 390, 'height': 844})
        js('state.month=releaseMonth(2044,7);state.time=state.month*MONTH;publish(state);updateUI(true)')
        department(page, 'paper')
        assert 'Vor 75 Jahren' in wire.inner_text() and wire.locator('time').inner_text() == 'Jul 1969'
        assert paper.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        for year, month, winner, result in [(1954, 7, 'Bundesrepublik Deutschland', '3–2'),
                                            (2018, 7, 'Frankreich', '4–2'), (2022, 12, 'Argentinien', '4–2'),
                                            (2026, 7, 'Spanien', 'Verlängerung'), (2030, 7, 'Fiktives Ergebnis', 'WM')]:
            js("""([y,m])=>{
                state.month=releaseMonth(y,m)
                state.news.unshift({...state.news[0],month:state.month})
                readPaper(state.month)
                updateUI(true)
            }""", [year, month])
            sport = paper.locator('.cup-final').inner_text()
            assert winner in sport and result in sport
            if year == 1954:
                assert 'Bern' in sport and not wire.count()
            if year == 2018:
                assert 'Thailand' in wire.inner_text()
            assert paper.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')

        # A reply opens the original printed issue, preserving its figures and heading.
        js("""()=>{
          state=startShift(state.identity)
          for(let m=1;m<=65;m++) {
            state.month=m
            state.time=m*MONTH
            publish(state)
          }
          readPaper(state.news.find(n=>n.column?.source!=null).month)
          updateUI(true)
        }""")
        source = paper.locator('[data-action^="deskSource:"]')
        assert source.evaluate('b=>!!buttonHelp(b)')
        origin = int(source.get_attribute('data-action').split(':')[1])
        source.click()
        assert js('issue') == origin
        assert paper.locator('[data-column]').get_attribute('data-column') == js('state.news.find(n=>n.month===issue).column.id')

        check_trends(page)
        check_applications(page)
        assert not errors, errors[:2]
        print(engine.name, 'newspaper OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
