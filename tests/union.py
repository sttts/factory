"""Check binding union offers, the real strike alert and payroll in the packaged game."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_company, select_language

root = Path(__file__).resolve().parents[1]


def comparisons(page):
    # Run each case at the game's 1x step. Change only the ballot draw for the second refusal.
    return page.evaluate("""() => {
        const s=startShift()
        buildDoor(s,6)
        Object.assign(s,{union:true,mood:40,money:550})
        const original=serialize(s)
        const rows=[]
        for(const kind of ['raise','meal','bonus','refuse','refuse']) {
            let company=deserialize(original)
            if(kind==='refuse') company.seed=rows.length===3?0:1300
            if(!bargain(company,kind)) throw Error('rejected '+kind)
            company.seed=s.seed
            const pay=payroll(company)
            const record={kind,now:company.money,pay,walkout:company.refusal?.walkout,samples:[]}
            rows.push(record)
            company=deserialize(serialize(company))
            let lostDays=0
            const dt=step/secondsPerDay
            for(const month of [1,2,12,24,25]) {
                while(company.month<month&&!company.lost) {
                    if(company.strike) lostDays+=dt
                    tick(company,dt)
                }
                if(company.lost) throw Error('insolvent '+kind)
                const bill=company.ledger.find(e=>e.reason==='Löhne')
                if(!bill||bill.amount!==-pay) throw Error('wrong payslip '+kind)
                const facts=[company.money,company.mood,packedLifetime(company),Math.round(lostDays),
                    !!activePact(company),!!company.strike,unionDemand(company)]
                record.samples.push(facts)
                const copy=deserialize(serialize(company))
                if(packedLifetime(copy)!==facts[2]||copy.money!==facts[0]||copy.strike!==company.strike||
                    copy.ledger.length!==company.ledger.length) throw Error('bad snapshot '+kind)
            }
        }
        return rows
    }""")


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 850}, locale='de-DE', has_touch=True)
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=60000)
        found_company(page)
        js = page.evaluate
        js("""setSpeed(0);panels.replaceChildren()
            Object.assign(state,{union:true,mood:40,wage:125})
            openPanel('union')""")
        panel = page.locator('#win-union')
        for index, code in enumerate(['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']):
            width, height = [(1280, 850), (390, 844), (760, 390), (768, 1024)][index % 4]
            page.set_viewport_size({'width': width, 'height': height})
            select_language(page, code)
            assert panel.is_visible(), code
            assert panel.evaluate("""w=>{
                const b=[...w.querySelectorAll('.union-offers button')]
                return b.length===4&&b.every(x=>buttonHelp(x)&&x.offsetHeight>=44&&
                    x.scrollWidth<=x.clientWidth+1&&x.dataset.intent===(x===b[3]?'decline':'accept'))&&
                    w.querySelector('.content').scrollWidth<=w.querySelector('.content').clientWidth+1
            }"""), (code, panel.inner_text())
            assert js("!state.pact&&state.wage===125&&!speed")
            if code != 'de':
                for word in ('Streikrisiko', 'sofort', 'Arbeitsfrieden', 'Einmalzahlung', 'danach', 'Unzufriedene', 'Monat'):
                    assert word not in panel.inner_text(), (code, panel.inner_text())

        # A stale click refreshes the proposal in place. Enter accepts the updated terms once.
        js("""window.startCash=state.money
            const win=document.querySelector('#win-union')
            hire(state,0)
            win.querySelector('[data-action="pact:meal"]').click()""")
        assert js("!state.pact&&state.money===startCash")
        meal = panel.locator('[data-action="pact:meal"]')
        meal.press('Enter')
        assert js("state.pact.meal&&state.wage===130&&state.pact.until===state.month+24")
        assert js("state.money===startCash-state.workers.length*1.5")
        select_language(page, 'de')
        assert 'Mittagessen bezahlt' in panel.inner_text()
        assert js("state.ledger.filter(e=>e.reason==='Tarifessen für 24 Monate').length===1")

        # Open the actual strike alarm on a phone. Preserve an unrelated fault through settlement.
        js("""panels.replaceChildren()
            delete state.pact
            Object.assign(state,{strike:1,strikeSince:state.month,mood:30})
            state.presses[0].health=0
            updateUI(true)""")
        page.set_viewport_size({'width': 390, 'height': 844})
        alarm = page.locator('[data-event="strike"] .alarm-action')
        assert alarm.evaluate("""b=>{
            const r=b.getBoundingClientRect()
            return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }""")
        alarm.tap()
        assert 'Streik seit' in panel.inner_text()
        assert not panel.locator('[data-action="pact:refuse"]').count()
        panel.locator('[data-action="pact:bonus"]').tap()
        assert js("!state.strike&&state.pact.kind==='bonus'&&state.wage===130&&state.presses[0].health===0")
        assert panel.is_visible() and not page.locator('[data-event="strike"]').count()
        assert not errors, errors
        print(engine.name, 'Union terms, stale offer, keyboard settlement and touch alarm OK', flush=True)

        if engine.name == 'chromium':
            results = comparisons(page)
            print(results, flush=True)
            assert [r['walkout'] for r in results[3:]] == [True, False]
            assert [r['samples'][-1][3] for r in results] == [0, 0, 0, 30, 0]
            assert [r['samples'][2][4] for r in results] == [True, True, False, False, False]
            assert all(not r['samples'][3][4] and not r['samples'][4][6] for r in results)
            assert results[3]['samples'][1][2] < results[4]['samples'][1][2]


with sync_playwright() as playwright:
    for browser_engine in (playwright.chromium, playwright.webkit, playwright.firefox):
        run(browser_engine)
