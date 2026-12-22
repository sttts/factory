"""Verify the live party, its album, cohorting and silent reload on desktop and touch."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import department, found_company, found_workshop, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(browser, touch):
    width, height = (390, 844) if touch else (1366, 828)
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.goto(game.as_uri(), timeout=30000)
    found_company(page)
    found_workshop(page, company='Frosch & Söhne')
    js = page.evaluate
    party = page.locator('#party')

    def click(selector):
        target = page.locator(selector).first
        if touch:
            target.tap()
        else:
            target.click()

    def acknowledge_order():
        # A forecast miss must interrupt before the deadline. After expiry only the strip warns.
        js('setSpeed(1);updateUI(true);setSpeed(0)')
        assert js("state.guidance.call?.topic==='order' && officeCard.offer.urgent.left>0")
        assert not js('callPause.hidden') and party.is_hidden()
        click('#officeCall [data-call=read]')
        assert js('!state.guidance.call && partyCard.hidden')
        js('advanceWindowClock(state,60)')

    def resume_for_party():
        # A queued celebration starts on play and stays readable if the player pauses again.
        js('updateUI(true)')
        assert party.is_hidden()
        js('setSpeed(1);updateUI(true);setSpeed(0);updateUI(true)')
        party.wait_for()

    def photograph(name):
        # Allow the resize observer to reframe the card after a device rotation.
        js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        assert js("""()=>{
            const r=partyCard.getBoundingClientRect()
            const body=partyCard.querySelector('.party-body')
            const text=body.querySelector('section')
            const bottom=partyCard.querySelector('.party-actions').getBoundingClientRect().top
            const middle=r.y+r.height/2
            const main=world.getBoundingClientRect()
            const min=main.top+Math.max(6,deskTop())+r.height/2
            const max=main.bottom-6-r.height/2
            return Math.abs(r.x+r.width/2-innerWidth/2)<=1&&
                Math.abs(middle-Math.max(min,Math.min(max,innerHeight/2)))<=1&&
                r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&
                [body,text].every(b=>b.scrollHeight<=b.clientHeight+1&&b.scrollWidth<=b.clientWidth+1)&&
                [...body.querySelectorAll('.party-picture,strong,p,q')].every(el=>{
                    const box=el.getBoundingClientRect()
                    return box.height>0&&box.y>=r.y&&box.bottom<=(el.matches('.party-picture')?r.bottom:bottom+1)
                })&&
                [...partyCard.querySelectorAll('button')].every(b=>{
                    const box=b.getBoundingClientRect()
                    return b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
                })
        }""")
        if '--capture' in sys.argv:
            page.screenshot(path=Path(gettempdir()) / f'factory-party-{name}-{page.viewport_size["width"]}.png')

    # A bookmarked newspaper story still has priority. The crew cheers without a second popup.
    js("""async()=>{
        panels.replaceChildren()
        setHints('off')
        setSound(true)
        await Promise.all([soundReady,audio.resume()])
        for(let i=0;i<60*90&&!state.achievements?.product;i++) tick(state)
        updateUI(true)
    }""")
    assert party.is_hidden() and js('unreadExtra===0 && !!state.achievements.product')
    assert js("lastCue.has('cheers') && soundBuffers.get('cheers').duration>2")
    department(page, 'paper', touch=touch)
    assert 'Frosch & Söhne' in page.locator('#win-paper .extra-story').inner_text()
    if '--capture' in sys.argv:
        page.screenshot(path=Path(gettempdir()) / f'factory-career-paper-{width}.png')
    click('#win-paper [data-action=close]')
    js('updateUI(true)')
    assert party.is_hidden()

    # Match the exact plate on the machine, even if a different upgrade prints in the same month.
    assert js("""()=>{
        const s=startShift()
        const upgrade={key:'retrofit',machine:'p1',stage:2}
        upgrade.eventId=occasionId(upgrade.key,upgrade)
        printExtra(s,'upgrade',{machine:'p2',months:[0]})
        if(coveredGoal(s,upgrade)) return false
        printExtra(s,'upgrade',{machine:'p1',months:[0]})
        const page=s.editions.pages.at(-1)
        const party=cheerOnce(s,page)
        celebrateGoal(s,upgrade)
        if(!coveredGoal(s,upgrade)||party.heard.size!==1) return false
        celebrateGoal(s,{key:'profit'})
        celebrateGoal(s,{key:'chapter1'})
        const remaining=party.events.filter(e=>!coveredGoal(s,e))
        return remaining.length===2&&party.heard.size===3&&partyHighlight(remaining).key==='chapter1'
    }""")

    # Every milestone has at least five distinct scenes paired with their own toasts.
    assert js("""()=>{
        const sets=Object.keys(keepsakeTitles).map(key=>partyStories[key])
        const lines=sets.flat(2)
        return sets.length>=36&&sets.every(set=>set.length>=5&&set.every(pair=>pair.length===2))&&
            Object.keys(languageNames).every(code=>new Set(lines.map(line=>messages.get(line)[code])).size===lines.length)
    }""")

    # A separate achievement after the paper still gets its own celebration.
    js("""()=>{
        for(let i=0;i<60*90&&!state.achievements.pallet;i++) tick(state)
        updateUI(true)
    }""")
    assert party.is_hidden() and js('!!state.achievements.pallet')
    js('advanceWindowClock(state,90)')
    resume_for_party()
    assert 'Erste Palette' in party.inner_text() and 'Frosch & Söhne' in party.inner_text()
    assert party.locator('strong').count() == 1
    photograph('pallet')

    # Planning borrows the map without dismissing or redrawing the current celebration.
    story = party.inner_text()
    click('#planToggle')
    assert js('!!floorPlan') and party.is_hidden()
    click('#planToggle')
    assert js('!floorPlan') and party.is_visible() and party.inner_text() == story
    click('#party .primary-action')
    js('updateUI(true)')
    assert party.is_hidden()

    # Four distinct plates per decade. Repeated successes merge into one card.
    assert js("""async()=>{
        setSound(false)
        lastCue.delete('cheers')
        const photos=new Set()
        const preview=startShift()
        for(let decade=1950;decade<=2020;decade+=10) {
            preview.month=(decade-1950)*12
            delete preview.achievements
            let previous
            for(const key of ['product','pallet','receipt','employer','director']) {
                const e=noteAchievement(preview,key)
                const el=document.createElement('div')
                el.innerHTML=partyPicture(preview,e)
                const plate=el.firstChild
                if(plate.dataset.plate===previous) return false
                previous=plate.dataset.plate
                document.body.append(el)
                const url=getComputedStyle(plate).backgroundImage
                plate.remove()
                if(+plate.dataset.decade!==decade||!url.startsWith('url("data:image/webp')) return false
                const image=new Image()
                image.src=url.slice(5,-2)
                await image.decode()
                photos.add(url+plate.dataset.plate)
            }
        }
        return photos.size===32
    }""")
    # One printed discovery and two other goals yield one story and a single toast.
    js("""()=>{
        state.month=840
        state.time=state.month*MONTH
        state.job.due=state.month
        advanceWindowClock(state,60)
        publish(state)
        printExtra(state,'research',{tech:9})
        careerFirst(state,'invention',{tech:9})
        careerFirst(state,'quarter',{amount:200})
        careerFirst(state,'employer',{percent:84})
        updateUI(true)
    }""")
    js("()=>{setSpeed(1);const now=performance.now()+2000;performance.now=()=>now;updateUI(true)}")
    assert js("!!specialReading() && !clockRunning() && partyCard.hidden && issue===840")
    click('#win-paper [data-action=close]')
    js('setSpeed(0);advanceWindowClock(state,60)')
    acknowledge_order()
    resume_for_party()
    assert party.locator('strong').count() == 1 and not js("lastCue.has('cheers')")
    assert 'Eigene Forschung' not in party.inner_text() and js('unreadExtra===null')
    assert party.locator('.party-picture').get_attribute('data-decade') == '2020'
    photograph('team')
    reading = js('parties.get(state).story')
    for language in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
        select_language(page, language)
        party.wait_for()
        assert js("tr('Ein guter Arbeitgeber')") in party.locator('strong').first.inner_text(), (language, party.inner_text())
        assert [party.locator(tag).inner_text() for tag in ('p', 'q')] == js('lines=>lines.map(tr)', reading)
    click('#party .title button')
    assert party.is_hidden()
    js("state=deserialize(serialize(state));updateUI(true)")
    assert party.is_hidden() and not js("lastCue.has('cheers')")
    js("openPanel('career')")
    click('[data-fold=memories] > summary')
    click('[data-fold="keepsake-product"] summary')
    assert page.locator('[data-fold="keepsake-product"] .party-picture').get_attribute('data-decade') == '1950'

    # Reproduce eight milestones queued behind a window, with a receipt on the notice shelf.
    js("""()=>{
        state=startShift({...state.identity,companyName:'Greta & Co.'})
        state.month=8
        state.time=state.month*MONTH
        state.job.due=state.month
        noteAchievement(state,'relief',{before:10,after:16})
        noteAchievement(state,'pallet',{qty:12})
        noteAchievement(state,'premium',{amount:32,qty:24})
        careerFirst(state,'profit',{amount:10.76,income:40,expenses:29.24})
        noteAchievement(state,'receipt',{amount:360,qty:120,customer:'Keksfabrik Krümel',invoiceMonth:6})
        careerFirst(state,'stable',{amount:193.53})
        careerFirst(state,'quarter',{amount:135.43})
        careerFirst(state,'reserve',{amount:291,required:230})
        announce(state,'Keksfabrik Krümel hat bezahlt.','success','account','receipt')
        render(state)
        updateUI(true)
    }""")
    assert party.is_hidden()
    click('#win-career [data-action=close]')
    acknowledge_order()
    resume_for_party()
    assert page.locator('#notifications').is_visible()
    assert party.locator('strong').all_text_contents() == ['Erster Gewinnmonat']
    reading = [party.locator(tag).inner_text() for tag in ('p', 'q')]
    assert reading in js('partyStories.profit') and not any(ch.isdigit() for ch in party.inner_text())
    photograph('profit')

    # Moving the party to read the floor is a deliberate choice. Keep it on return from the album.
    if not touch:
        before = party.bounding_box()
        handle = party.locator('.title').bounding_box()
        page.mouse.move(handle['x'] + 50, handle['y'] + 15)
        page.mouse.down()
        page.mouse.move(handle['x'] - 50, handle['y'] + 40, steps=4)
        page.mouse.up()
        assert party.bounding_box()['x'] < before['x'] - 90
    position = party.bounding_box()
    click('#party [data-view=album]')
    page.locator('#win-career').wait_for()
    party.wait_for(state='hidden')
    assert page.locator('#win-career .keepsakes').first.locator('details').count() == 8
    click('[data-fold=keepsake-profit] summary')
    assert js('unitMark(10.76)') in page.locator('[data-fold=keepsake-profit]').inner_text()
    click('#win-career [data-action=close]')
    party.wait_for()
    assert party.locator('strong').inner_text() == 'Erster Gewinnmonat'
    assert [party.locator(tag).inner_text() for tag in ('p', 'q')] == reading
    assert party.bounding_box() == position
    if touch:
        for w, h in [(360, 640), (320, 568), (568, 320), (667, 375), (844, 390), (820, 1180), (1180, 820)]:
            page.set_viewport_size({'width': w, 'height': h})
            js('updateUI(true)')
            photograph('profit')
    click('#party .primary-action')
    js('updateUI(true)')
    assert party.is_hidden()

    # Start other companies in the same browser. Each round uses every reading exactly once,
    # even without in-memory history. Text must never select the plate.
    assert js("""()=>{
        localStorage.removeItem('factory-party-profit')
        partyReadings.clear()
        setSpeed(1)
        const pictures=new Set(),variants=partyStories.profit
        let last
        for(let round=0;round<2;round++) {
            const texts=new Set()
            for(let i=0;i<variants.length;i++) {
                state=startShift(state.identity)
                careerFirst(state,'profit',{amount:10.76})
                updateParty(state)
                const picture=partyCard.querySelector('.party-picture')
                pictures.add(picture.dataset.decade+'-'+picture.dataset.plate)
                const [story,toast]=parties.get(state).story
                if(partyCard.hidden||last===story||partyCard.querySelector('p').innerText!==story||
                   partyCard.querySelector('q').innerText!==toast) return false
                texts.add(story)
                last=story
                dismissParty()
                partyReadings.clear()
            }
            if(texts.size!==variants.length) return false
        }
        return pictures.size===1
    }""")

    # The same load can earn two lessons. A separate sale still deserves its own toast.
    assert js("""()=>{
        for(const separate of [false,true]) {
            const s=state=startShift(state.identity),p=plantAt(s,1)
            s.money=100000
            tradeShares(s,p,100)
            sellDepot(s,1,0,p.stock[0])
            p.wholesale=false
            operatePlant(s,p)
            const heard=parties.get(s).heard.size
            if(separate) sellDepot(s,1,0,1)
            s.stock[0]=0
            s.purchase=null
            dispatchTrip(s,1,0,0,1)
            while(s.network.trips.length) drive(s,s.network.trips[0],.25)
            s.feeder.qty=24
            consumeInputs(s,0,s.presses[0],0)
            const {siteDelivery,chain}=s.achievements
            const shared=siteDelivery.shipment.lot===chain.shipment.lot
            if(shared===separate||!coveredGoal(s,chain)||coveredGoal(s,siteDelivery)!==shared) return false
            if(parties.get(s).heard.size!==heard+(shared?1:2)) return false
            // Read the acquisition story before checking for an independent delivery celebration.
            const article=s.editions.pages.find(e=>e.kind==='secondSite'||e.kind==='takeover')
            if(!article) throw Error('Missing acquisition story')
            openPanel('paper',article)
            act($('#win-paper'),'close')
            updateParty(s)
            if(partyCard.hidden!==shared) return false
            if(separate&&!partyStories.siteDelivery.includes(parties.get(s).story)) return false
            dismissParty()
        }
        return true
    }""")
    assert not errors, errors
    page.close()
    print(f'{width} newspaper priority, first pallet, audio, 32 plates, album, five variants, seven languages and silent restore OK')


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, False)
    check(browser, True)
