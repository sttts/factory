"""An employee leaves the shop floor, knocks on the door and gets paid only after admission."""
from pathlib import Path
from tempfile import gettempdir
import sys

from playwright.sync_api import sync_playwright
from founding import found_company, toggle_audio


root = Path(__file__).resolve().parents[1]
game = root / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')


def check_shelf_drag(page, engine):
    """The visit pauses the clock at normal speed while the parts window stays usable."""
    js = page.evaluate
    page.set_viewport_size({'width': 1366, 'height': 768})
    js("""()=>{
        panels.replaceChildren()
        focusMap(0,204,1,false)
        setSpeed(1)
        const s=state=startShift(state.identity)
        s.skills.push(2)
        s.job=s.purchase=null
        selectOrder(s,marketLot(s,2))
        const topic=briefingTopics(s).find(t=>t.kind==='make')
        s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:topic.key,phase:'advice',start:s.time,serial:3}}
        updateUI(true)
    }""")
    page.locator('#win-briefing [data-action="briefing:open"]').click()
    page.locator('#win-parts').wait_for()
    page.wait_for_function('briefingShelf.firstElementChild && !sceneDirty')
    assert js('speed===1 && !clockRunning() && !floorPlan')
    before = js('state.time')

    # Check the transformation actually applied to the world canvas before releasing each drag.
    def check_frame(x):
        page.wait_for_function("""expected=>drag?.moved && Math.abs(
            world.getContext('2d').getTransform().e*camera.width/world.width-expected)<1""", arg=start+x-1100)

    start = js('camera.x')
    page.mouse.move(1100, 420)
    page.mouse.down()
    for x in (1040, 980):
        page.mouse.move(x, 420)
        check_frame(x)
    page.mouse.up()

    if engine.name == 'chromium':
        cdp = page.context.new_cdp_session(page)
        cdp.send('Emulation.setTouchEmulationEnabled', {'enabled': True})
        for kind, x in [('touchStart', 980), ('touchMove', 1040), ('touchMove', 1100)]:
            cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': 420}]})
            if kind == 'touchMove':
                check_frame(x)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

    assert js('state.time') == before
    page.locator('#briefingShelf [data-action="briefing:thanks"]').click()
    assert js('clockRunning() && !briefingShelf.firstElementChild')
    assert page.locator('#win-parts').is_visible()


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
        page.set_default_timeout(6500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        office = page.locator('#win-briefing')

        def click(action):
            office.locator(f'[data-action="briefing:{action}"]').click()

        def capture(name):
            if '--capture' in sys.argv:
                page.mouse.move(10, 10)
                js("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
                page.screenshot(path=Path(gettempdir()) / f'factory-werkbesuch-{name}.png')

        def visible_site():
            # The canvas is below the toolbar, whereas the modal uses viewport coordinates.
            page.wait_for_function("""()=>{
                if(!briefingFocus?.arrived||admissions.has(state.briefings.current)||!decisionDesk.classList.contains('show-site')) return false
                const [u,v]=iso(...briefingFocus.site.point)
                const map=world.getBoundingClientRect(),box=decisionDesk.getBoundingClientRect()
                const x=map.left+camera.x+u*camera.scale,y=map.top+camera.y+v*camera.scale
                return x>document.querySelector('#tools').getBoundingClientRect().right+24&&x<map.right-24&&
                    y>map.top+32&&y<map.bottom-24&&(x<box.left-22||y<box.top-22)
            }""")

        def visible_visitor():
            page.wait_for_function('camera.width===innerWidth && !sceneDirty')
            visible_site()

            # Inspect the real shade and the name drawn above the person, even with Hilde beside them.
            assert js("""()=>{
                const {x,y,z,worker}=briefingPose(state)
                const [u,v]=iso(x,y,z),k=camera.scale
                const cx=camera.x+u*k,feet=camera.y+v*k
                const map=world.getBoundingClientRect(),box=decisionDesk.getBoundingClientRect()
                const alpha=(a,b)=>flowShade.getContext('2d').getImageData(
                    a*flowShade.width/camera.width,b*flowShade.height/camera.height,1,1).data[3]
                if(alpha(cx,feet-40*k)>8||alpha(cx-50*k,feet-40*k)<100) return false
                const paint=world.getContext('2d'),write=paint.fillText
                let visible=false
                paint.fillText=function(text,a,b,...args) {
                    if(text===worker.name) {
                        const p=this.getTransform().transformPoint({x:a,y:b}),ratio=world.width/camera.width
                        const half=this.measureText(text).width/2
                        visible=Math.abs(p.x/ratio-cx)<1&&p.y/ratio>14&&p.y/ratio<feet-76*k&&
                            (map.left+cx+half<box.left||map.top+feet<box.top)
                    }
                    return write.call(this,text,a,b,...args)
                }
                try {render(state)} finally {paint.fillText=write}
                return visible
            }""")

        js("setHints('off');setSpeed(0)")
        toggle_audio(page)
        js("""async()=>{
            await soundReady
            window.knocks=0
            const play=playClip
            playClip=(...args)=>{
                if(args[0]==='knock') knocks++
                return play(...args)
            }
            panels.replaceChildren()
            state=startShift(state.identity)
            setSpeed(1)
            for(let i=0;i<220&&!state.briefings?.current;i++) advanceClock(.2)
            if(state.briefings?.current?.phase!=='walk') throw Error(JSON.stringify(state.briefings))
            for(let i=0;i<180&&state.briefings.current?.phase==='walk';i++) advanceClock(.1)
            if(state.briefings.current?.phase!=='climb') throw Error('No stair climb')
            advanceClock(1)
            render(state,performance.now())
            for(let i=0;i<30&&state.briefings.current?.phase==='climb';i++) advanceClock(.1)
            updateUI(true)
        }""")
        office.wait_for()
        visible_visitor()
        capture('door')
        assert js("knocks===1&&speed===1&&decisionDesk.open")
        before = js('state.time')
        page.keyboard.press('Escape')
        page.wait_for_timeout(150)
        assert js('state.time') == before and js('knocks===1&&decisionDesk.open')
        assert 'Durchgang' not in office.inner_text()
        visible_site()
        assert js('briefingFocus.site.office && !briefingFocus.site.queue && !briefingFocus.site.machine')
        js('focusMap(...iso(40,25),.8,false)')
        click('admit')
        visible_site()
        assert js("briefingFocus.site.queue.length===2&&!briefingFocus.site.door")
        text = office.inner_text()
        assert 'Durchgang' in text and text.count('„') == text.count('“') == 1, text
        capture('report')
        click('show')
        assert js("!briefingFocus&&decisionDesk.classList.contains('show-floor')&&flowFrame.overview")
        capture('hall')
        click('back')
        click('advice')
        assert 'zweite Tür' in office.inner_text()
        assert 'Prämie zahlen · 5 M' in office.inner_text()
        assert office.locator('[data-action="briefing:fire"]').is_hidden()
        assert js("""()=>{
            const s=deserialize(serialize(state))
            s.network.holiday='verpasst'
            return briefingPanel(s,{}).includes('regelmäßigem Stau')
        }""")
        visible_site()
        assert js('!flowFrame&&briefingFocus.site.door===nextPassage(state)&&state.doors.size===1')
        js('window.proposedDoor=briefingFocus.site.door')
        capture('advice')
        js("window.openingReport=serialize(state);window.openingBudget=state.money")
        assert js("deserialize(openingReport).briefings.current.phase==='advice'")
        js("window.balance=state.money;window.spokespersonAtDoor=briefingWorker(state,state.briefings.current)")

        # A visitor proposes the same editable door as the planner. Cancelling leaves the conversation intact.
        js("window.doorVisitor=document.getElementById('win-briefing')")
        click('door')
        assert js("floorPlan.result.cost===DOOR_COST && worksite().doors.has(proposedDoor) && state.money===balance")
        page.locator('#planner [data-edit=discard]').click()
        assert js("decisionDesk.open && !floorPlan && state.money===balance && state.doors.size===1")
        assert js("document.getElementById('win-briefing')===doorVisitor && !waitingFor.ordered")
        click('door')
        page.locator('#planner [data-edit=order]').click()
        assert js("decisionDesk.open&&state.money===balance-DOOR_COST&&state.doors.size===2&&state.doorWork.length===1")
        assert 'Beauftragt' in office.inner_text()
        visible_site()
        assert js("""()=>{
            const s=deserialize(serialize(state)),v=s.briefings.current
            return v.ordered&&briefingFocus.ordered&&briefingSite(s,v).door===proposedDoor&&
                state.doorWork[0].y===proposedDoor
        }""")
        assert js('state.time') == before
        capture('commission')
        click('twenty')
        assert js("!decisionDesk.open&&!briefingFocus&&knocks===1&&state.money===balance-DOOR_COST-20&&spokespersonAtDoor.goodwill===16")
        assert js("state.ledger[0].reason==='Prämie · '+spokespersonAtDoor.name&&speed===1")
        assert js("!answerBriefing(state,'twenty')&&deserialize(serialize(state)).briefings.bonuses===1")
        assert js(r"""state.messages.some(m=>m.level==='info'&&m.text.startsWith(spokespersonAtDoor.name+' · 20 M Prämie erhalten\n„'))""")
        reply = page.locator('#notifications .notice:has(em)')
        assert '20 M Prämie erhalten' in reply.inner_text() and not reply.locator('button').count()
        assert js("""()=>{
            const s=deserialize(serialize(state))
            for(const action of ['five','twenty','thanks','dismiss','raise','coach','advert','recruit','decline']) {
                const lines=briefingRemarks[payOffers[action]?'raise':action],seen=new Set()
                for(let i=0;i<lines.length;i++) {
                    briefingReceipt(s,spokespersonAtDoor,action)
                    seen.add(s.messages[0].text)
                }
                if(seen.size!==lines.length||seen.size<2) return false
            }
            return true
        }""")
        page.wait_for_timeout(300)
        assert not errors, errors[:2]
        page.wait_for_function("!state.briefings.current", timeout=14000)

        # Reproduce the tooling plant with an empty frame bin, a full upstream bin and no cash.
        page.set_viewport_size({'width': 375, 'height': 667})
        js("""()=>{
            setSpeed(0)
            const s=state=startShift(state.identity,1)
            for(let i=0;i<150;i++) tick(s,step/secondsPerDay)
            s.money=-36.52
            s.network.buyParts=true
            s.network.parts.stamp=36
            s.network.parts.join=0
            s.partLoads=[]
            s.objects.find(o=>o.type==='join').status='Wartet auf freien Weg'
            for(const p of s.presses) p.state='Zulieferer wartet auf Geld'
            const issue=briefingTopics(s)[0]
            if(issue?.kind!=='credit') throw Error(JSON.stringify(issue))
            s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:issue.key,phase:'knock',start:s.time,serial:1}}
            updateUI(true)
        }""")
        page.set_viewport_size({'width': 480, 'height': 320})
        visible_visitor()
        capture('knock-landscape')
        page.set_viewport_size({'width': 375, 'height': 667})
        visible_visitor()
        click('admit')
        text = office.inner_text()
        for word in ('Großhandel', 'Schweißerei', 'Gehäuse', '36 / 36', 'Schweißrahmen', '0 / 36', 'Weg'):
            assert word in text, text
        assert office.locator('[data-action="briefing:advice"]').evaluate('b=>b.getBoundingClientRect().bottom<=innerHeight')
        visible_site()
        assert js("briefingFocus.site.machine===state.objects.find(o=>o.type==='join')")
        capture('mobile')
        click('show')
        capture('mobile-hall')
        click('back')
        click('advice')
        assert office.locator('[data-action="briefing:five"]').is_disabled()
        assert 'Bank' in office.inner_text() and 'Weg planen' in office.inner_text()
        js("window.visitWin=document.getElementById('win-briefing')")
        click('open')
        assert js("!briefingFocus&&briefingShelf.firstElementChild===visitWin&&floorPlan.target.type==='join'")
        capture('mobile-action')
        js('closePlanner(false)')
        click('bank')
        assert page.locator('#win-bank').is_visible()
        assert js("briefingShelf.firstElementChild===visitWin&&state.briefings.current.phase==='advice'")
        capture('mobile-bank')
        click('thanks')
        assert office.count() == 0 and page.locator('#win-bank').is_visible()
        assert js("!decisionDesk.open&&speed===0&&state.money===-36.52&&knocks===2")

        # A service order and a reward are independent. Changing the diagnosis must keep the visit open.
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity)
            s.purchase=null
            s.stock[0]=100
            s.feeder.qty=10
            Object.assign(s.presses[0],{health:17,auto:false,state:'Läuft',speed:.5})
            const issue=briefingTopics(s).find(t=>t.kind==='wear')
            s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:issue.key,phase:'advice',start:s.time,serial:3}}
            window.balance=s.money
            updateUI(true)
        }""")
        visible_site()
        assert js('briefingFocus.site.machine===state.presses[0]&&!briefingFocus.ordered')
        capture('service')
        click('service')
        visible_site()
        assert js('briefingFocus.ordered&&briefingFocus.site.machine===state.presses[0]')
        capture('maintenance')
        assert js("state.presses[0].service>0&&state.money===balance-SERVICE_COST&&decisionDesk.open")
        assert 'Beauftragt' in office.inner_text()
        # A freshly loaded visit has no cached complaint after maintenance has begun.
        assert js("""()=>{
            const restored=deserialize(serialize(state))
            return briefingPanel(restored,document.querySelector('#win-briefing')).includes(orderedAdvice)
        }""")
        click('five')
        assert js("!decisionDesk.open&&state.money===balance-SERVICE_COST-5&&knocks===2")
        # A courtesy response without an order should leave the original camera alone.
        page.emulate_media(reduced_motion='reduce')
        page.set_viewport_size({'width': 844, 'height': 390})
        js("""()=>{
            const s=state=startShift(state.identity)
            s.purchase=null
            s.stock[0]=100
            s.feeder.qty=10
            Object.assign(s.presses[1],{health:17,auto:false,state:'Läuft',speed:.5})
            const issue=briefingTopics(s).find(t=>t.kind==='wear')
            s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:issue.key,phase:'advice',start:s.time,serial:3}}
            focusMap(...iso(-5,21),.8,false)
            window.beforePeek=cameraPosition()
            openPanel('lab')
            window.researchDesk=$('#win-lab')
            const list=researchDesk.querySelector('.content')
            list.scrollTop=178
            window.researchTop=list.scrollTop
            updateUI(true)
        }""")
        visible_site()
        assert js('briefingFocus.quiet&&briefingFocus.site.machine===state.presses[1]')
        assert page.locator('#win-lab').is_visible()
        capture('landscape')
        click('thanks')
        assert js('!briefingFocus&&Object.keys(beforePeek).every(k=>beforePeek[k]===camera[k])')
        assert js("researchTop>0 && $('#win-lab')===researchDesk && researchDesk.querySelector('.content').scrollTop===researchTop")
        page.locator('#win-lab [data-action=close]').click()

        # No physical location for a wage discussion. A new game must not retain the last highlight.
        js("""()=>{
            const s=state=startShift(state.identity)
            s.hours=10
            s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:'shift-',phase:'advice',start:s.time,serial:3}}
            updateUI(true)
        }""")
        assert js("decisionDesk.open&&!briefingFocus&&!decisionDesk.classList.contains('show-site')")
        click('thanks')
        assert not errors, errors[:2]
        # Use the same employee, mood and wage rules as the shop floor for each personal request.
        def request(kind, mood):
            js("""([kind,mood])=>{
                const s=state=startShift(state.identity)
                s.talks=false
                if(kind==='raise') s.wage=75
                if(kind==='mentor') employee(s,1).ability=1
                if(kind==='relief') {
                    s.workers.splice(4,1)
                    s.applicants=[]
                }
                tick(s,step/secondsPerDay)
                s.mood=mood
                const t=staffDemand(s)
                if(t?.kind!==kind) throw Error('Wrong request '+t?.key)
                s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:t.key,phase:'knock',start:s.time,serial:t.speaker}}
                window.speaker=briefingWorker(s,s.briefings.current)
                window.balance=s.money
                updateUI(true)
            }""", [kind, mood])
            assert js("""()=>{
                const meter=document.querySelector('#win-briefing [role=meter]')
                const mood=workerMood(state,speaker)
                return Number(meter.getAttribute('aria-valuenow'))===mood&&meter.firstElementChild.style.width===mood+'%'
            }""")
            assert js("""()=>{
                const win=document.getElementById('win-briefing')
                for(const code of Object.keys(languageNames)) {
                    setLanguage(code)
                    win.lastText=null
                    refreshPanel(win)
                    const gauge=win.querySelector('.briefing-mood')
                    if(gauge.offsetHeight>23||gauge.scrollWidth>gauge.clientWidth+1) throw Error('Meter wraps '+code)
                    const stars=win.querySelector('.briefing-speaker .staff-stars')
                    const tip=buttonHelp(stars)
                    if(stars.children.length!==speaker.ability||!tip.includes(tr('Fähigkeit '+speaker.ability+'/5'))||
                       !tip.includes(tr('Personalakte öffnen'))) throw Error('Wrong skill '+code)
                    if(code==='de') continue
                    const messages=[...briefingLines.raise,...briefingLines.mentor,...briefingLines.relief,
                        ...Object.values(briefingRemarks).flat(),...Object.values(briefingOutcomes),'20 M Prämie erhalten','Monatslohn +0,50 M','Kündigung','Eigenkündigung','Kündigungsfrist','Monatslohn erhöhen',
                        'Aktueller Monatslohn','Üblicher Monatslohn','Kündigungsrisiko unverändert. Teamstimmung 35 %, kritisch unter 30 %.',
                        'Forderung ablehnen','Ja, kündigen',briefingHelp.raise,briefingHelp.decline]
                    for(const line of messages) if(tr(line)===line) throw Error(code+' · '+line)
                }
                setLanguage('de')
                win.lastText=null
                refreshPanel(win)
                return true
            }""")
            if kind == 'raise':
                visible_site()
                capture('angry')
            click('admit')
            page.wait_for_function('!admissions.has(state.briefings.current)')
            assert js("""Array.from(document.querySelectorAll('#win-briefing [data-action^="briefing:"]')).every(b=>buttonHelp(b))""")

        page.set_viewport_size({'width': 1366, 'height': 768})
        request('raise', 35)
        visible_site()
        assert js("briefingFocus.site.office&&moodExpression(workerMood(state,speaker))===3")
        assert 'Monatslohn erhöhen' in office.inner_text()
        offers = office.locator('[data-action^="briefing:raise"]')
        assert [' '.join(label.split()) for label in offers.all_inner_texts()] == [
            '+0,50 M → 67 % 2,00 M / Monat', '+1,00 M → 83 % 2,50 M / Monat', '+1,50 M → 100 % 3,00 M / Monat']
        # Even a three-digit rate fits on the first line at phone width.
        page.set_viewport_size({'width': 320, 'height': 768})
        assert offers.evaluate_all("""buttons=>buttons.every(b=>b.scrollWidth<=b.clientWidth+1&&
            Array.from(b.children).every(el=>el.offsetHeight<=Math.ceil(parseFloat(getComputedStyle(el).lineHeight))))""")
        page.set_viewport_size({'width': 1366, 'height': 768})
        before = js('serialize(state)')
        offers.nth(1).hover()
        page.locator('#buttonHelp', has_text='Kündigungsrisiko unverändert').wait_for()
        tip = page.locator('#buttonHelp').inner_text()
        assert 'Teamstimmung 35 %' in tip and '100 %' in tip
        assert js('serialize(state)') == before
        # Compare actual pixels, including a new employee in each era, against the floor renderer at the same pose.
        assert js("""()=>{
            const s=startShift(),old=ctx
            const canvas=document.createElement('canvas')
            canvas.width=146
            canvas.height=160
            s.time=.4/secondsPerDay
            try {
                for(const w of [s.workers[0],candidate(s)]) {
                    const pictures=new Set()
                    for(const month of [0,300,480,720]) for(const mood of [90,50,35,15]) {
                        s.month=month
                        s.mood=mood
                        w.joined=month
                        const src=portrait(w.look,w.serial,workerAppearance(s,w))
                        pictures.add(src)
                        setup(canvas.getContext('2d'))
                        ctx.resetTransform()
                        ctx.clearRect(0,0,146,160)
                        ctx.translate(74,320)
                        ctx.scale(4.5,4.5)
                        crewSprite(s,w,0,0,w.look%2===0?-1:1,'idle',{showMood:false})
                        if(canvas.toDataURL()!==src) throw Error('Portrait mismatch '+[w.name,month,mood])
                    }
                    if(pictures.size!==16) throw Error('Stale portrait '+pictures.size)
                }
                return true
            } finally {setup(old)}
        }""")

        # Reading the file is reversible and does not settle the visitor's demand.
        stars = office.locator('.briefing-speaker .staff-stars')
        stars.hover()
        page.locator('#buttonHelp', has_text='Personalakte öffnen').wait_for()
        assert 'Pressen' in page.locator('#buttonHelp').inner_text()
        before = js('serialize(state)')
        stars.click()
        assert js('speaker.name') in office.locator('.dossier').inner_text()
        assert js('decisionDesk.open && !clockRunning()')
        office.locator('[data-action=fileBack]').press('Enter')
        assert stars.evaluate('el=>el===document.activeElement')
        assert js('serialize(state)') == before
        capture('pay')
        assert office.locator('[data-action^="briefing:raise"]').count() == 3
        click('raise2')
        assert js('serialize(state)') == before
        office.locator('[data-action=cancelRaise]').click()
        assert js('serialize(state)') == before
        click('raise2')
        office.locator('[data-action=grantRaise]').press('Enter')
        assert js("monthlyWage(state,speaker)===2.5&&state.money===balance&&!decisionDesk.open")
        after = js('rapport(state,speaker)')
        assert f"→ {after['mood']} %" in tip and f"→ {after['trust']} %" in tip

        page.set_viewport_size({'width': 375, 'height': 667})
        request('mentor', 48)
        visible_site()
        assert js("briefingFocus.site.machine===state.presses[1]")
        capture('coach')
        click('coach')
        assert js("employee(state,1).training===1&&state.money===balance-16&&!briefingFocus")
        request('relief', 70)
        visible_site()
        assert js("briefingFocus.site.machine===state.fittings[2]")
        capture('help')
        click('advert')
        assert js("state.jobAds.includes('Verpackung')&&!decisionDesk.open")

        # The review button is reversible. Only the identified visitor may be dismissed.
        request('mentor', 43)
        personnel = office.locator('details[data-fold=personnel] summary')
        assert office.locator('[data-action="briefing:fire"]').is_hidden()
        personnel.click()
        click('fire')
        assert js('state.workers.includes(speaker)') and js('speaker.name') in office.inner_text()

        # Escape returns from the file to the pending dismissal, without closing the visit.
        stars.click()
        office.locator('.dossier').wait_for()
        page.keyboard.press('Escape')
        office.locator('[data-action="briefing:terminate"]').wait_for()
        assert js('decisionDesk.open && !speaker.notice')
        capture('review')
        click('cancel')
        assert js('state.workers.includes(speaker)') and 'Lehrgang' in office.inner_text()
        personnel.click()
        click('fire')
        assert '3 Monate' in office.inner_text()
        click('terminate')
        assert js("""!decisionDesk.open&&!briefingFocus&&state.briefings.current.phase==='return'&&state.workers.length===9&&
            deserialize(serialize(state)).workers.find(w=>w.serial===speaker.serial).notice.until===state.month+3""")
        assert js("inbox(state).notes.get('notice:'+speaker.serial).text.includes(speaker.name)")
        js("""()=>{
            for(let i=0;i<190;i++) {tick(state,step/secondsPerDay); advanceBriefings(state)}
            personIndex=6
            updateUI(true)
        }""")
        capture('letter')
        page.locator('#notifications .notice-link[data-panel=worker]').click()
        dossier = page.locator('#win-worker')
        assert js('personSerial===speaker.serial')
        assert 'Kündigung' in dossier.inner_text() and not dossier.locator('[data-action="fire"]').count()
        capture('notice')
        assert js("""()=>{
            monthEnd(state)
            monthEnd(state)
            if(!state.workers.includes(speaker)) return false
            monthEnd(state)
            updateUI(true)
            return !state.workers.includes(speaker)&&inbox(state).notes.get('notice:'+speaker.serial).text.includes('verlässt')
        }""")
        assert 'Akte geschlossen' in dossier.inner_text()
        check_shelf_drag(page, engine)

        # The same saved report can take the free alternative. A stale ticket must leave it open.
        js("panels.replaceChildren(); setSpeed(0); state=deserialize(openingReport); updateUI(true)")
        free = office.locator('[data-action^="remedy:apply:stagger:"]')
        assert free.is_visible() and free.evaluate('b=>buttonHelp(b)')
        assert js('state.talks && !floorPlan && state.money===openingBudget')
        # Change the terms on the actual keypress. A redraw between Playwright calls can retire the button.
        js("document.addEventListener('keydown',()=>{state.talks=false},{capture:true,once:true})")
        free.press('Enter')
        assert js('!waitingFor.ordered && !state.problemFollowup && decisionDesk.open')
        assert 'veraltet' in office.inner_text()
        js("state.talks=true; updateUI(true)")
        free.press('Enter')
        assert js("""()=>{
            const s=deserialize(serialize(state)), v=s.briefings.current
            return v.ordered && !s.talks && s.money===openingBudget && s.doors.size===1 &&
                s.problemFollowup.action==='stagger' && s.problemFollowup.witness===v.serial
        }""")
        click('thanks')

        # A phone call about a failing drive stays at the machine, even while the office is being rebuilt.
        page.set_viewport_size({'width': 390, 'height': 844})
        js("""()=>{
            const s=state=startShift(state.identity)
            s.purchase=null
            s.stock[0]=100
            s.feeder.qty=10
            Object.assign(s.presses[0],{health:6,auto:false,state:'Läuft',speed:.5})
            const key=briefingTopics(s).find(t=>t.kind==='wear').key
            s.fittings[0].buildUntil=s.time+6
            s.briefings={count:0,bonuses:0,heard:[],next:0,current:{
                key,serial:1,urgent:true,remote:true,phase:'knock',start:s.time}}
            updateUI(true)
        }""")
        assert 'Anruf annehmen' in office.inner_text() and 'Dringend' in office.inner_text()
        assert js('!briefingPose(state) && briefingFocus.site.machine===state.presses[0]')
        click('admit')
        click('advice')
        click('service')
        assert js('state.presses[0].service>0 && waitingFor.ordered')
        click('thanks')
        assert not errors, errors[:2]
        print(engine.name, 'office visits OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
