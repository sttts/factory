"""Follow the group lessons through their normal windows in the offline game."""
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company

target = Path(__file__).resolve().parents[1] / 'dist' / 'Factory.html'


def play(engine, width, height):
    touch = width < 500
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
        page.set_default_timeout(9000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(target.as_uri(), timeout=45000)
        found_company(page)
        js = page.evaluate
        guide = page.locator('#win-guide')
        js("setSpeed(0);setHints('off')")

        def start(goal, setup=''):
            js("""()=>{
                panels.replaceChildren()
                const s=state=startShift(state.identity)
                s.money=100000
                s.earlierFirsts=['chapter1','chapter2','chapter3']
                const close=()=>{s.time=(s.month+1)*MONTH;monthEnd(s,true)}
                """ + setup + """
                if(empireGoals.includes('""" + goal + """')) s.earlierFirsts.push('chapter4')
                chooseAmbition(s,'""" + goal + """')
                openPanel('guide')
                updateUI(true)
            }""")
            assert guide.locator('.guide-head').get_attribute('data-goal') == goal
            assert guide.locator('[data-step="' + goal + '"]').is_visible()
            assert not errors, errors

        def click(action, scope=guide):
            btn = scope.locator('[data-action="' + action + '"]:visible').first
            if touch:
                btn.tap()
            else:
                btn.click()
            assert not errors, errors

        def marks(selector, *expected):
            badges = guide.locator(selector + ' .condition-mark')
            assert badges.all_text_contents() == list(expected), (selector, badges.all_text_contents())
            assert badges.evaluate_all("""nodes=>nodes.every(n=>n.getAttribute('aria-label') &&
                n.offsetWidth===n.offsetHeight && n.offsetWidth>0)""")

        def inspect(goal, shares=None):
            funding = guide.locator('[data-fold=site-cost]') if shares or goal == 'building' else None
            if funding:
                summary = funding.locator('summary')
                if touch:
                    summary.tap()
                else:
                    summary.click()

            for language in ('de', 'fr', 'es', 'it', 'en', 'zh', 'ja', 'de'):
                js('l=>{setLanguage(l);updateUI(true);refreshPanel($("#win-guide"))}', language)
                if funding:
                    assert funding.locator('.row').first.is_visible()
                    labels = funding.locator('.row span').all_inner_texts()
                    if shares:
                        assert labels[0] == js("tr('Anteilskauf')") + f' · {shares} %', (language, labels)
                    else:
                        assert labels[:2] == js("[tr('Fixkosten'), tr('Material und Verarbeitung')]"), (language, labels)
                    if language != 'de':
                        assert not any(word in funding.inner_text() for word in ('Anteil', 'Fixkosten', 'Verarbeitung'))
                if goal == 'sales' and language == 'en':
                    assert guide.locator('.site-steps > span').last.inner_text().strip() == 'Paid'
                    assert guide.locator('.row').filter(has_text='Sell surplus').locator('b').inner_text() == 'On'
                assert guide.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (goal, language,
                    guide.locator('.content').evaluate("""e=>Array.from(e.querySelectorAll('*')).filter(n=>
                        n.getBoundingClientRect().right>e.getBoundingClientRect().right+1).slice(0,4)
                        .map(n=>n.outerHTML.slice(0,80))"""))
            assert not errors, errors
            page.locator('.goal-route').wait_for(state='detached')
            guide.screenshot(path=Path(gettempdir()) / f'ftd-empire-{goal}-{width}.png')

        start('secondSite', 's.money=1260')
        marks('[data-step=secondSite]', '')
        original = js('state.money')
        click('sitePlan:buy')
        inspect('secondSite', shares=51)
        marks('[data-step=secondSite]', '✓')
        plant = js('sitePlans(state).buy.p.id')
        click(f'stakeAt:{plant}')
        assert page.locator('#win-plant').is_visible() and js('state.money') == original
        click('close', page.locator('#win-plant'))
        assert guide.locator('[data-action="sitePlan:buy"]').get_attribute('aria-pressed') == 'true'
        click('sitePlan:build')
        lot = js('sitePlans(state).build.site.id')
        click(f'lot:{lot}')
        assert page.locator('#win-land').is_visible() and js('state.money') == original

        land = page.locator('#win-land')
        click('close', land)
        assert guide.is_visible()

        # Only missing shares have to be bought. An unavailable route cannot select an unrelated plan.
        start('secondSite', 'tradeShares(s,linkedPlant(s).p,20);s.skills=[]')
        assert guide.locator('[data-action="sitePlan:build"]').is_disabled()
        stake = guide.locator('[data-step=secondSite] .row').filter(has_text='Beteiligung · sofort')
        assert '20 % → 51 %' in stake.inner_text()
        assert not guide.locator('[data-step=secondSite] > p').count()
        assert js('sitePlans(state).buy.price===stakeValue(sitePlans(state).buy.p,31)')
        inspect('partialStake', shares=31)

        # Opening Land commits no product. Even a purchased plot can still change its intended output.
        start('secondSite', 's.skills.push(9)')
        inspect('build')
        assert js('sitePlans(state).build.site.product===undefined')
        click('lot:105')
        click('buyLot:105', land)
        assert not land.locator('[data-action^="buildBranch:"]').count()
        click('lotProduct:0', land)
        assert land.locator('[data-action="buildBranch:0"]').is_visible()
        click('lotProduct:9', land)
        assert not js("state.network.land[105].plan")
        click('buildBranch:9', land)
        assert js("state.network.land[105].plan.product===9")
        click('close', land)
        inspect('building')

        # The disclosed first batch excludes the paid land and building.
        expected = js('''()=>{
            const plan=sitePlans(state).build
            const fixed=plan.site.fee
            return [fixed,bankAmount(plan.startup-fixed),plan.reserve].map(bankMark)
        }''')
        assert guide.locator('[data-fold=site-cost] .row b').all_inner_texts() == expected
        assert not guide.locator('.site-plans').count()
        assert 'Schnittholz' in guide.locator('[data-step=secondSite]').inner_text()

        # A known recipe is not a request for supplies. Both actions open the owned plant.
        start('siteDelivery', """
            s.job=null
            s.purchase=null
            tradeShares(s,plantAt(s,1),51)
        """)
        plant = page.locator('#win-plant')
        assert not guide.locator('[data-action="supplyRoute:1"]').count()
        assert 'Kunde' in guide.locator('.site-road').inner_text()
        inspect('sales')
        original = js('state.money')
        click('visitSales:1')
        assert js('[siteIndex,state.money]') == [1, original]
        in_view = '''b=>{
            const r=b.getBoundingClientRect(), c=b.closest('.content').getBoundingClientRect()
            return r.top>=c.top-1 && r.bottom<=c.bottom+1 && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }'''

        def verify_sales(automatic):
            for enabled in (False, True):
                button = plant.locator(f'[data-action="wholesale:{int(enabled)}"]')
                assert button.evaluate(in_view)
                assert button.get_attribute('aria-pressed') == str(enabled == automatic).lower()

        verify_sales(True)
        click('close', plant)
        for choice in ('on','off'):
            click('visitDirector:1')
            action = 'managePlant:' + choice
            assert js('[siteIndex,state.money]') == [1, original]
            control = plant.locator('[data-action="' + action + '"]')
            assert control.evaluate(in_view)
            click(action, plant)
            assert js('!!plantAt(state,1).director') == (choice == 'on')
            click('close', plant)
            assert guide.is_visible()
        assert js('state.money') == original

        # The local sales switch also controls what the delegated sales office can offer.
        js("appointExecutive(state,1,'sales',1);setMandate(state,1,'sales',2);updateUI(true)")
        sales = guide.locator('.workshop-picture .row').filter(has_text='Überschüsse verkaufen')
        assert 'Vertrieb' in sales.inner_text()
        click('visitSales:1')
        verify_sales(True)
        click('wholesale:0', plant)
        verify_sales(False)
        click('close', plant)
        assert not js('plantAt(state,1).wholesale')
        assert 'Aus' in sales.inner_text() and 'Vertrieb' not in sales.inner_text()
        assert 'Der automatische Verkauf ist aus.' in guide.inner_text()
        click('visitSales:1')
        verify_sales(False)
        click('wholesale:1', plant)
        verify_sales(True)
        click('close', plant)
        assert 'Vertrieb' in sales.inner_text() and 'Der automatische Verkauf ist aus.' not in guide.inner_text()

        # A real load qualifies only at the consuming station. Both lessons use the very same lot.
        truck = """
            const p=plantAt(s,1)
            tradeShares(s,p,100)
            sellDepot(s,1,0,p.stock[0])
            p.wholesale=false
            operatePlant(s,p)
            s.stock[0]=0
            s.purchase=null
            dispatchTrip(s,1,0,0,1)
        """
        start('siteDelivery', truck)
        inspect('siteDelivery')
        marks('.site-steps', '✓', '', '')
        assert js("siteProgress(state).shipment.stage==='loaded'")
        start('chain', truck)
        js("""while(state.network.trips.length) drive(state,state.network.trips[0],.25)
              updateUI(true)""")
        inspect('chain')
        marks('.site-steps', '✓', '✓', '')
        assert js("chainProgress(state).stage==='received' && !careerDone(state,'chain')")
        click('panel:production')
        assert page.locator('#win-production').is_visible()
        js("""state.feeder.qty=24;consumeInputs(state,0,state.presses[0],0);checkChapters(state);updateUI(true)""")
        assert js("""state.achievements.chain.shipment.lot===state.achievements.siteDelivery.shipment.lot &&
                   state.editions.pages.filter(e=>e.kind==='chain').length===1""")

        # A partial opening month is excluded. An unfinished month cannot earn a check.
        start('siteProfit', """
            s.time=1
            const p=plantAt(s,4)
            tradeShares(s,p,100)
            runWorkshop(s,p,siteFor(p),MONTH/siteFor(p).lot)
            sellFinished(s,p)
            close()
            for(const net of [-30.48,29.04]) {
                book(s,net,'werk',net>0?'sale':'works',plantPoint(4),4)
                close()
            }
        """)
        assert '1,45' in guide.inner_text() and '-1,44' in guide.inner_text()
        assert 'Läuft' in guide.locator('.site-blank').inner_text()
        click('siteMonth:4-2')
        inspect('subtotal')
        click('visit:4')
        assert '29,04' in plant.locator('.acquisition').inner_text()
        click('close', plant)
        assert guide.locator('.site-detail').is_visible()

        # The opening month is partial. Inspect a loss before the fourth full closing rolls it away.
        start('siteProfit', """
            s.time=1
            const p=plantAt(s,4)
            tradeShares(s,p,100)
            runWorkshop(s,p,siteFor(p),MONTH/siteFor(p).lot)
            sellFinished(s,p)
            close()
            for(const net of [-46,10,26]) {
                book(s,net,'werk',net>0?'sale':'works',plantPoint(4),4)
                close()
            }
        """)
        click('siteMonth:4-1')
        inspect('siteProfit')
        marks('.site-report', '✕')
        assert js("siteProgress(state).total===-10 && !careerDone(state,'chapter4')")
        assert guide.locator('.site-detail').is_visible()
        js("""book(state,16,'werk','sale',plantPoint(4),4)
              state.time=(state.month+1)*MONTH;monthEnd(state,true);checkChapters(state);updateUI(true)""")
        assert js("state.achievements.siteProfit.amount===52 && activeChapter(state)===4 && currentGoalKey(state)==='chain'")

        # An ownership change leaves the first shipment earned. Reacquire a site within the profit lesson.
        start('siteProfit', """
            const p=plantAt(s,4)
            tradeShares(s,p,51)
            runWorkshop(s,p,siteFor(p),MONTH/siteFor(p).lot)
            sellFinished(s,p)
            p.owned=false
            p.shares=50
            checkSiteLedger(s)
        """)
        assert js("lessonSatisfied(state,'siteDelivery') && !careerOptions(state).has('secondSite')")
        assert guide.locator('[data-step=siteProfit] .site-plans').is_visible()
        click('sitePlan:buy')
        assert js("currentGoalKey(state)==='siteProfit'")

        start('marketLead', """
            s.skills.push(1)
            s.applicants=[]
            s.month=11
            s.time=11*MONTH+18
            s.volumes=Array.from({length:12},(_,i)=>({month:11-i,main:{0:30,1:0},branches:{},local:{0:40},
                sources:{0:{4:40}},outside:{},loads:[{day:12,product:0,qty:30,total:i===11?72:30,lot:i+1}]}))
            // The current opening estimate stays hidden until the month closes.
            s.volumes[1].local[0]=s.volumes[1].sources[0][4]=80
            s.volumes[4].branches[1]=1
            s.volumes[4].outside[1]=2000
            s.volumes[4].local[0]=s.volumes[4].sources[0][4]=0
            s.volumes[4].paused=[4]
            for(const i of [5,6,7]) {
                s.volumes[i].main={}
                s.volumes[i].loads=[]
            }
            s.volumes[2].main[0]=120
            s.volumes[2].loads=[[21,48,96,2],[22,24,24,7],[21,48,96,29]].map(([lot,qty,total,day])=>
                ({lot,qty,total,day,product:0}))
            s.volumes[2].stops={0:{order:[[18,25]],material:[[0,9]],maintenance:[[9,17]]}}
            updateVolumes(s)
        """)
        inspect('marketLead')
        assert not guide.locator('[data-fold=race-product]').evaluate('e=>e.open')
        assert 'November 1950 – Ende Oktober 1951' in guide.locator('.race-period').inner_text()
        assert guide.locator('.race-sales .factory').count() == 2
        assert guide.locator('.race-voice').is_visible()
        assert guide.locator('.race-sales.own b').inner_text() == '360 Stück'
        assert guide.locator('.race-sales.rival b').inner_text() == '440 Stück'
        assert guide.locator('.race-sales.rival').inner_text().startswith(js('siteFor(plantAt(state,4)).name'))
        assert guide.locator('.race-volume [data-action*="gap"]').count() == 2
        # Six prior lots plus the first two shipments before the gap, excluding the returning lot's final 48.
        gap = guide.locator('.own .gap')
        boundary, sold_width, length = gap.evaluate("""b=>{
            const mark=b.getBoundingClientRect(), sales=b.parentElement.getBoundingClientRect()
            const rail=b.closest('.race-volume').getBoundingClientRect()
            return [mark.left-sales.left, sales.width-mark.width, sales.width/rail.width]
        }""")
        assert abs(boundary - (6*30+48+24)/360*sold_width) < 1, (boundary, sold_width)
        assert abs(length - 360/440) < .001, length
        assert guide.locator('.race-timeline button').count() == 2
        for rail in ('.own', '.rival'):
            assert 'gradient' in guide.locator(rail+' .race-volume button').first.evaluate('b=>getComputedStyle(b).background')
        assert guide.locator('.race-causes button').first.evaluate('b=>getComputedStyle(b).borderWidth') == '0px'
        guide.locator('[data-fold=race-product] summary').click()

        def check_products(count):
            cells = guide.locator('.race-pick button').evaluate_all('''buttons=>buttons.map(b=>
                [b.offsetWidth, b.offsetHeight, b.querySelector('img').width, b.scrollWidth])''')
            assert len(cells) == count and len({tuple(c[:3]) for c in cells}) == 1, cells
            assert all(c[2] and c[3] <= c[0] for c in cells), cells

        check_products(2)
        js("state.volumes[4].branches[2]=1;refreshPanel($('#win-guide'))")
        check_products(3)
        click('raceProduct:2')
        assert guide.locator('.race-sales.own b').inner_text() == '1 Stück'
        click('raceProduct:1')
        assert guide.locator('.race-sales.own b').inner_text() == '1 Stück'
        assert guide.locator('[data-action^=raceMaintenance]').count() == 0
        click('raceProduct:0')
        guide.locator('[data-fold=race-product] summary').click()
        click('raceDetail:0-0-own0')
        assert '30 von 72' in guide.locator('.race-detail').inner_text()
        click('raceDetail:0-0-material')
        voice = guide.locator('.race-voice')
        assert voice.locator('[data-action^=raceMaintenance]').count() == 0
        click('raceDetail:0-0-maintenance')
        assert '80 %' in voice.inner_text() and 'ab 3 M / Monat' in voice.inner_text()
        # The market advice uses the normal inline Hilde frame and portrait.
        assert voice.evaluate("""el=>{
            const reference=el.cloneNode(true)
            reference.classList.remove('race-voice')
            el.after(reference)
            const a=getComputedStyle(el),b=getComputedStyle(reference)
            const keys=['border','borderRadius','backgroundColor','padding','gap']
            const portrait=el.querySelector('.hilde-portrait').getBoundingClientRect()
            const equal=keys.every(key=>a[key]===b[key])&&a.borderTopWidth==='1px'&&
                portrait.width===58&&portrait.height===58
            reference.remove()
            return equal
        }""")
        assert voice.locator('[data-action="raceMaintenance:0"]').is_visible()
        js("""state.money=100; updateUI(true); refreshPanel($("#win-guide"))""")
        assert voice.locator('[data-action^=raceMaintenance]').count() == 0
        # A stale click must still check the reserve.
        js("""act($("#win-guide"),"raceMaintenance:0")""")
        assert not page.locator('#win-hire').count()
        js("""state.money=100000; updateUI(true); refreshPanel($("#win-guide"))""")
        click('raceMaintenance:0')
        inbox = page.locator('#win-hire')
        assert inbox.locator('.job-popup [data-action=jobMenu]').inner_text() == 'Instandhaltung'
        assert js("!state.jobAds?.includes('Instandhaltung')")
        click('advertiseJob:Instandhaltung', inbox)
        click('close', inbox)
        assert voice.locator('[data-action^=raceMaintenance]').count() == 0
        assert 'Stelle ausgeschrieben' in voice.inner_text()
        serial = js("""()=>{
            const applicant=Object.assign(candidate(state),{job:'Instandhaltung',ability:2,wage:3})
            state.applicants=[applicant]
            updateUI(true)
            refreshPanel($("#win-guide"))
            return applicant.serial
        }""")
        click(f'showApplicant:{serial}')
        assert inbox.locator(f'[data-candidate="{serial}"]').is_visible()
        click('close', inbox)
        click('volumes:0')
        assert page.locator('#win-volumes').is_visible()
        click('close', page.locator('#win-volumes'))
        assert guide.locator('[data-action="raceDetail:0-0-maintenance"]').get_attribute('aria-pressed') == 'true'

        # Known sales in a partial month still show up, but cannot certify a complete month.
        js("""state.volumes[0].main[0]=5000;state.volumes[2].incomplete=true
              updateUI(true);refreshPanel($("#win-guide"))""")
        assert guide.locator('.race-sales.own b').inner_text() == '5150 Stück'
        assert guide.locator('.guide-head').get_attribute('data-score') == '1 / 12'

        # A missing statement ends the series.
        js("state.volumes.splice(2,1);refreshPanel($('#win-guide'))")
        assert guide.locator('.race-sales.own b').inner_text() == '5030 Stück'
        assert guide.locator('.guide-head').get_attribute('data-score') == '1 / 12'

        start('managedPair', """
            for(const id of [4,5]) {
                const p=plantAt(s,id)
                tradeShares(s,p,100)
                setPlantDirector(s,p,true)
            }
            for(const [a,b] of [[10,-10],[20,10],[-8,-4]]) {
                for(const [id,n] of [[4,a],[5,b]]) book(s,n,'werk',n>0?'sale':'works',plantPoint(id),id)
                close()
            }
        """)
        click('siteMonth:5-2')
        inspect('managedPair')
        marks('.site-report', '✓', '✕')
        assert guide.locator('.site-report').count() == 2 and '1 / 2' in guide.inner_text()
        assert guide.locator('.site-detail').is_visible()

        start('magnate', """
            for(let id=1;id<=6;id++) tradeShares(s,plantAt(s,id),51)
            tradeShares(s,plantAt(s,7),40)
            s.money=2160
        """)
        inspect('magnate')
        marks('.title-stakes', *['✓'] * 6, '')
        assert guide.locator('.title-stakes .won').count() == 6
        js('tradeShares(state,plantAt(state,7),11);updateUI(true)')
        assert js("""state.guideTarget.key==='record' && state.achievements.magnate.holdings.length===7 &&
                   state.editions.pages.filter(e=>e.kind==='magnate').length===1""")
        inspect('title')
        marks('.title-stakes', *['✓'] * 7)
        click('followGoal:titlePaper')
        assert js("state.editions.pages[$('#win-paper').extraPage]?.kind==='magnate'")
        paper = page.locator('#win-paper')
        assert 'Factory Tycoon' in paper.locator('.extra-story').inner_text()
        page.locator('.goal-route').wait_for(state='detached')
        paper.screenshot(path=Path(gettempdir()) / f'ftd-empire-paper-{width}.png')
        click('close', paper)
        click('followGoal:album')
        assert page.locator('#win-career [data-fold=memories]').evaluate('e=>e.open')
        assert not errors, errors
        print(f'Chapters 4 and 5 passed on {engine.name} at {width}px in seven languages.')


with sync_playwright() as pw:
    play(pw.chromium, 1366, 768)
    play(pw.webkit, 360, 800)
