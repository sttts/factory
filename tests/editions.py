"""Exercise the actual illustrated paper in the offline package, including a full founder shift."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import department, found_company, found_workshop, select_language


url = (Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri()


# Reproduce the normal opening at 60 Hz with the desk, movement, guidance and the real help settings.
opening = """()=>{
    frame=()=>{}
    let now=performance.now(),visit=false,acknowledged
    performance.now=()=>now
    setSpeed(1)
    for(let i=0;i<180*60&&!$('#win-paper');i++) {
        now+=1000/60
        advanceClock(step)
        if(!visit&&state.editions.made[0]) visit=!!currentTasting(state)
        if(i%6===0) {
            updateUI(true)
            const elapsed=(i+1)/60
            if(elapsed<90&&(!officeCard.hidden||!partyCard.hidden||panels.childElementCount||decisionDesk.open))
                throw Error('Window interrupted exploration at '+elapsed)
            // The first product is already in print. Hilde was first in line and must keep the desk.
            if(officeCard.dataset.subject==='first'&&!officeCard.hidden&&elapsed>=94) {
                if($('#win-paper')||!editionDesks.get(state)?.page) throw Error('Newspaper interrupted Hilde')
                acknowledged=elapsed
                officeCard.querySelector('[data-call=read]').click()
            }
            if($('#win-paper')&&(!acknowledged||elapsed-acknowledged<60)) throw Error('Missing reading break')
        }
    }
    render(state)
    return [!!$('#win-paper.delivered'),state.editions.pages[0]?.world,officeCard.hidden,state.time,visit]
}"""


def exercise(browser, touch):
    page = browser.new_page(viewport={'width': 390, 'height': 844} if touch else {'width': 1440, 'height': 904},
                            locale='de-DE', has_touch=touch)
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url, timeout=30000)
    js = page.evaluate
    found_workshop(page, 'Frosch & Töchter')
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
    paper = page.locator('#win-paper')

    def hit(locator):
        (locator.tap if touch else locator.click)()

    def capture(name):
        if '--capture' in sys.argv:
            page.wait_for_timeout(440)
            page.screenshot(path='/tmp/ed-' + name + ('-phone' if touch else '') + '.png')

    delivered, first, free, elapsed, visit = js(opening)
    assert delivered and first and free and visit and elapsed >= 75, (delivered, first, free, elapsed, visit, errors)
    assert paper.is_visible() and not page.locator('#paperDrop, [data-news=open]').count()
    assert page.locator('#party').is_hidden() and js('!parties.get(state)?.events.some(e=>e.key==="product")')
    # The January headline stays bookmarked while the original November front page is open.
    assert js('panels.childElementCount===1 && issue===0 && unreadExtra===2 && speed===1'), js('[issue,unreadExtra,state.month,speed]')
    assert paper.locator('h2').inner_text() == 'Blechstädter Tageblatt'
    assert paper.locator('.news-columns').count() == 1
    assert 'Bruno Stempel' in paper.inner_text() and 'Mirakuli' in paper.inner_text()
    assert paper.locator('.content').evaluate('d=>!d.scrollTop && d.scrollWidth<=d.clientWidth+1')
    assert paper.locator('.extra-photo.mayor').count() == 1
    assert 'Frosch & Töchter' in paper.locator('.extra-story').inner_text()
    assert paper.locator('.extra-copy').evaluate("""e=>
        e.getBoundingClientRect().bottom<=e.closest('.content').getBoundingClientRect().bottom+1""")
    capture('debut')

    # A change in the town hall, company or locale must not rewrite the photograph.
    js("""()=>{
        state.identity.companyName="O'Neil & Co."
        state.mayor??={}
        state.mayor.successor=true
    }""")
    if not touch:
        for language, brand in zip(['it', 'fr', 'es', 'ja', 'zh', 'en', 'de'],
                                   ['Tutti', 'Panzaza', 'Solín', 'カゴネ', '罐农', 'Hines 58', 'Mirakuli']):
            select_language(page, language)
            story = paper.locator('.extra-story').inner_text()
            assert brand in story and 'Frosch & Töchter' in story and '{0}' not in story, story
            assert not paper.locator('.otto').count()
            assert paper.locator('.extra-insert').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        assert 'Bruno Stempel' in story

    # Start another edition with three related articles. Preserve the regular article and the reader's place.
    js("""()=>{
        const s=state
        s.month=0
        const o=footprint('press',0,0,0)
        printMachine(s,o)
        o.retrofit={months:[s.month,s.month]}
        printMachine(s,o)
        if(editionInsert(s,{},0).includes('Zusatzpresse')) throw Error('Machine printed before the regular edition')
        s.month=1
        if(!s.news.some(n=>n.month===1)) publish(s)
        printExtra(s,'research',{tech:9})
        printExtra(s,'patent',{key:'t9',author:'Erna'})
        updateUI(true)
    }""")
    assert js('issue===0 && unreadExtra===1 && panels.childElementCount===1 && !editionDesks.has(state)')
    hit(paper.locator('[data-action="extraPage:1"]'))
    assert 'Zusatzpresse' in paper.locator('.extra-story').inner_text()
    assert js('issue===1 && unreadExtra===null')
    capture('archive')
    hit(paper.locator('[data-action="extraPage:2"]'))
    assert 'Automatische Zuführung' in paper.locator('.extra-story').inner_text()
    assert paper.locator('.extra-photo canvas').evaluate('c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(x=>x)')

    # Let the automatic scroll finish before switching from the screen to the keyboard.
    page.mouse.move(1, 1)
    js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))')

    # Even on the phone the page arrows and the punchline fit together. A hover must leave the headline clear.
    assert paper.locator('.extra-insert').evaluate("""el=>{
        const area=el.closest('.content').getBoundingClientRect()
        const top=el.querySelector('.extra-nav').getBoundingClientRect().top
        const bottom=el.querySelector('.extra-copy').getBoundingClientRect().bottom
        return top>=area.top && bottom<=area.bottom+1
    }""")
    if touch:
        paper.locator('[data-action="extraPage:1"]').focus()
        page.keyboard.press('Tab')
        assert js("document.activeElement.dataset.action==='extraPage:3'")
    else:
        paper.locator('[data-action="extraPage:3"]').hover()
    page.locator('#buttonHelp').wait_for()
    assert js("""()=>{
        const r=$('#win-paper .extra-story').getBoundingClientRect(),t=helpBubble.getBoundingClientRect()
        return t.bottom<=r.top||t.right<=r.left||t.left>=r.right
    }""")
    capture('upgrade')
    hit(paper.locator('[data-action="extraPage:3"]'))
    assert 'Rollenbahnen' in paper.locator('.extra-story').inner_text()
    hit(paper.locator('[data-action="extraPage:4"]'))
    assert 'Erna' in paper.locator('.extra-story').inner_text()
    capture('grant')
    hit(paper.locator('[data-action=older]'))
    assert 'Bruno Stempel' in paper.locator('.extra-story').inner_text()
    hit(paper.locator('[data-action=today]'))
    assert 'Erna' in paper.locator('.extra-story').inner_text()
    hit(paper.locator('[data-action=paperMode]'))
    hit(paper.locator('[data-action=close]').first)

    # The thousandth tin waits for the next morning edition. No new alert or automatic window.
    js("""()=>{
        const s=state
        while(s.editions.made[0]<1000) packedForRecord(s,0)
        updateUI(true)
    }""")
    assert js('!automaticPaper && unreadExtra===null && !editionDesks.has(state) && !panels.childElementCount')
    assert js('!editionInsert(state,{},1).includes("Unterschrift")')
    js("()=>{state.month=2;if(!state.news.some(n=>n.month===2)) publish(state)}")
    department(page, 'paper', touch=touch)
    assert 'Unterschrift' in paper.locator('.extra-story').inner_text()
    hit(paper.locator('[data-action="extraPage:5"]'))
    assert 'Gastrokritiker' in paper.locator('.extra-story').inner_text()

    # An insert respects the same quiet period as a monthly extra. It never replaces an open issue.
    hit(paper.locator('[data-action=paperMode]'))
    hit(paper.locator('[data-action=close]').first)
    js("""()=>{
        advanceWindowClock(state,60)
        printExtra(state,'research',{tech:10})
        performance.now=()=>editionDesks.get(state)?.ready??0
        deliverWaitingPaper(state)
    }""")
    assert js("!$('#win-paper') && unreadExtra===2 && !editionDesks.has(state)")

    # The leading story can precede the last item printed. Both are in a single regular paper.
    js("""()=>{
        nextPaperTime=nextPaperMonth=0
        performance.now=()=>10000
        printExtra(state,'patent',{key:'t10',author:'Ruth'})
        printMachine(state,footprint('press',2,2,0))
        performance.now=()=>12000
        deliverWaitingPaper(state)
    }""")
    assert js("$('#win-paper.delivered') && panels.childElementCount===1 && unreadExtra===null")
    assert 'Ruth' in paper.locator('.extra-story').inner_text()
    assert paper.locator('.extra-nav button').last.is_disabled()
    js("()=>{state.month=3;publish(state);updateUI(true)}")
    hit(paper.locator('.extra-nav button').last)
    assert 'Zusatzpresse' in paper.locator('.extra-story').inner_text()
    assert not errors, errors[:2]
    page.close()


def debut_over_window(browser, touch):
    """The first tin must reach a player already reading another window."""
    page = browser.new_page(viewport={'width': 390 if touch else 1366, 'height': 820}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(6000)
    page.goto(url, timeout=30000)
    found_workshop(page, 'Konserven am Kanal')
    js = page.evaluate
    opened = js("""before=>{
        frame=()=>{}
        setHints('off')
        setSpeed(1)
        let now=performance.now()
        performance.now=()=>now
        if(before) openPanel('crew')
        for(let i=0;i<90*60&&!state.editions.made[0];i++) {
            now+=1000/60
            advanceClock(step)
            if(!(i%6)) updateUI(true)
        }
        if(!state.editions.pages[0]?.world||!currentTasting(state)) throw Error('Missing first tin')
        if(!before) openPanel('crew')
        const crew=$('#win-crew')
        const owner=crew.querySelector('.content')
        owner.scrollTop=118
        window.firstDesk={crew,scroll:owner.scrollTop}
        now+=3000
        updateUI(true)
        if($('#win-paper')||!state.guidance.quiet) throw Error('The reading break was cut short')
        for(let i=0;i<910&&!$('#win-paper');i++) {
            now+=100
            advanceClock(.1)
            updateUI(true)
        }
        return [!!$('#win-paper.delivered'),issue,unreadExtra,!!editionDesks.get(state),state.guidance.quiet]
    }""", touch)
    assert opened == [True, 0, None, False, 60], opened
    paper = page.locator('#win-paper')
    assert paper.is_visible() and 'Die erste Dose rollt vom Band' in paper.locator('.extra-story').inner_text()
    assert js("panels.lastElementChild===$('#win-paper')&&panels.children.length===2&&partyCard.hidden")
    close = paper.locator('.title [data-action=close]').first
    close.tap() if touch else close.click()
    assert js("""()=>{
        advanceWindowClock(state,60)
        updateUI(true)
        const {crew,scroll}=firstDesk
        return panels.lastElementChild===crew&&crew.querySelector('.content').scrollTop===scroll&&
            !$('#win-paper')&&!editionDesks.has(state)&&partyCard.hidden
    }""")

    # A front page due inside the game menu or planner arrives on the first frame back.
    js("""plan=>{
        nextPaperTime=nextPaperMonth=0
        printExtra(state,'patent',{key:'t10',author:'Ruth'})
        const due=performance.now()+1800
        performance.now=()=>due
        if(plan) openTool('plan')
        else showGames()
        updateUI(true)
    }""", touch)
    assert js("!clockRunning() && editionDesks.has(state) && !$('#win-paper')")
    if touch:
        page.locator('#planToggle').tap()
    else:
        page.locator('#leaveGames').click()
    js("updateUI(true)")
    assert paper.is_visible() and 'Ruth' in paper.locator('.extra-story').inner_text()
    assert js("panels.lastElementChild===$('#win-paper') && !editionDesks.has(state) && speed===1")

    # A summons takes precedence, but must not add another minute before the waiting issue.
    close.tap() if touch else close.click()
    js("""()=>{
        advanceWindowClock(state,60)
        nextPaperTime=nextPaperMonth=0
        printExtra(state,'research',{tech:10})
        state.presses[0].health=18
        audit(state,'Qualitätsaudit')
        const due=performance.now()+1800
        performance.now=()=>due
        updateUI(true)
    }""")
    assert js("decisionDesk.open && !$('#win-paper') && editionDesks.has(state)")
    accept = page.locator('#decisionDesk [data-action="inspection:accept"]')
    accept.tap() if touch else accept.click()
    assert paper.is_visible() and js("!decisionDesk.open && state.guidance.quiet===60 && !editionDesks.has(state)")
    page.close()


def modal_clocks(browser):
    """Only time spent outside blocking dialogs counts, including for a nested game menu."""
    page = browser.new_page(locale='de-DE')
    page.clock.install()
    page.goto(url, timeout=30000)
    found_workshop(page)
    js = page.evaluate
    js("frame=()=>{}")
    page.clock.pause_at(js("Date.now()/1000")+2)
    js("""()=>{
        setHints('off')
        setSpeed(4)
        advanceWindowClock(state,90)
        packedForRecord(state,0)
        announce(state,'Umbau abgeschlossen.','info','archive','remodel')
        updateUI(true)
    }""")
    paper = page.locator('#win-paper')
    notice = page.locator('#notifications .notice').filter(has_text='Umbau abgeschlossen.')
    assert notice.count() and not paper.count()
    page.clock.fast_forward(700)
    js("showGames()")
    page.clock.fast_forward(30000)
    js("$('#showAbout').click()")
    page.clock.fast_forward(30000)
    js("aboutGame.close()")
    page.clock.fast_forward(30000)
    js("games.close()")
    page.clock.fast_forward(1099)
    js("updateUI(true)")
    assert not paper.count() and notice.count()
    page.clock.fast_forward(1)
    js("updateUI(true)")
    assert paper.is_visible() and notice.count()

    # Freezing the plan also preserves the cooldown saved for the next session.
    js("act($('#win-paper'),'close');openTool('plan')")
    page.clock.fast_forward(95000)
    assert js("decodeSave(snapshot()).session.nextPaperTime-Date.now()===90000")
    js("closePlanner(false)")
    assert js("nextPaperTime-Date.now()===90000")
    page.clock.fast_forward(8199)
    assert notice.count()
    page.clock.fast_forward(1)
    assert not notice.count() and js("nextPaperTime-Date.now()===81800")
    page.close()


def sawmill(browser):
    """Start a competing mill, reload at the first finished board and find the original issue again."""
    page = browser.new_page(locale='de-DE')
    page.goto(url, timeout=30000)
    page.locator('#newCompany').click()
    page.locator('#industries input[value="9"]').check()
    page.locator('#hallLayouts input[value="0"]').check()
    found_company(page, company='Brett & Söhne')
    assert page.evaluate("""()=>{
        frame=()=>{}
        setSpeed(1)
        for(let i=0;i<120*60&&!state.editions.made[9];i++) advanceClock(step)
        setSpeed(0)
        const e=state.editions.pages.find(e=>e.product===9)
        return e&&!e.world&&!currentTasting(state)&&saveLocal('resume')
    }""")
    page.reload()
    page.wait_for_function('hasControl && !speed && !games.open && !registry.open')
    assert page.evaluate("!$('#win-paper') && !editionDesks.has(state) && unreadExtra===null")
    assert page.evaluate("!editionInsert(state,{},0).includes('Schnittholz')")
    page.evaluate("()=>{state.month=1;state.time=MONTH;publish(state)}")
    assert page.evaluate("""()=>{
        const prior=unreadExtra
        bookmarkPaper(state.month+10)
        const valid=decodeSave(snapshot()).session.unreadExtra===null
        bookmarkPaper(prior)
        return valid
    }""")
    department(page, 'paper')
    article = page.locator('#win-paper .extra-story')
    assert 'Schnittholz' in article.inner_text() and 'Brett & Söhne' in article.inner_text()
    assert article.locator('.strip .plate-materials').count() == 1
    assert article.locator('.exhibit').evaluate('el=>el.style.backgroundPosition==="0% 0%"')

    # An old bookmark must not hide today's news. Its original issue remains one click away.
    page.locator('#win-paper [data-action=close]').first.click()
    page.evaluate("""()=>{
        bookmarkPaper(1)
        state.month=3
        state.time=state.month*MONTH
        publish(state)
    }""")
    department(page, 'paper')
    assert page.evaluate('issue===3 && unreadExtra===null')
    page.locator('#win-paper [data-action="extraPage:0"]').click()
    assert page.evaluate('issue===1') and 'Schnittholz' in article.inner_text()
    assert 'Säger Franz' in article.inner_text()

    # The customer's missing board at 100 explains why Hilde intervenes at 1,000.
    page.evaluate("""()=>{
        while(state.editions.made[9]<1000) packedForRecord(state,9)
        if(editionInsert(state,{},3).includes('Lieferschein')) throw Error('Premature anniversary')
        state.month=4
        state.time=4*MONTH
        publish(state)
        updateUI(true)
    }""")
    page.locator('#win-paper [data-action="extraPage:1"]').click()
    assert all(word in article.inner_text() for word in ('Kunde', '99', 'Werkstor'))
    page.locator('#win-paper [data-action="extraPage:2"]').click()
    assert all(word in article.inner_text() for word in ('1.000', 'Hammer', 'Lieferschein'))
    page.close()


def generations(page):
    """Check the foreground itself. A new backdrop alone must never pass as a new model."""
    counts = page.evaluate("""async()=>{
        const proof=document.createElement('section')
        document.body.append(proof)
        const frames=new Set(),sheets=new Set(),paintings=new Set()
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=160
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        const subject=(product,y,props={})=>{
            const e={kind:'product',qty:100,product,month:Math.max(0,releaseMonth(y)),...props}
            proof.innerHTML=editionPhoto(e,0)
            return proof.querySelector('.exhibit')
        }
        for(const id of products.keys()){
            const [,,...years]=exhibitGenerations[id]
            if(years.length!==([11,12].includes(id)?8:4)) throw Error('Missing designs for '+id)
            let previous
            for(const y of years){
                const item=subject(id,y),key=item.outerHTML
                if(frames.has(key)) throw Error('Repeated product '+id+' in '+y)
                if(previous&&subject(id,y-1).outerHTML!==previous) throw Error('Premature change '+id+' in '+y)
                if(!sheets.has(item.className)){
                    const img=new Image()
                    img.src=getComputedStyle(item).backgroundImage.split('"')[1]
                    await img.decode()
                    if(img.naturalWidth!==800||img.naturalHeight!==800) throw Error(item.className)
                    sheets.add(item.className)

                    // Compare the decoded artwork too. Distinct CSS offsets could point at identical drawings.
                    ctx.clearRect(0,0,160,160)
                    ctx.drawImage(img,0,0,160,160)
                    for(let y=0;y<160;y+=40) for(let x=0;x<160;x+=40){
                        const pixels=ctx.getImageData(x,y,40,40).data
                        if(!pixels.some(n=>n)) throw Error('Empty picture on '+item.className)
                        paintings.add(String.fromCharCode(...pixels))
                    }
                }
                frames.add(key)
                previous=key
            }
            if(subject(id,1950).outerHTML!==subject(id,years[0]).outerHTML||
                subject(id,2150).outerHTML!==previous) throw Error('Missing prototype or final design '+id)
        }

        // Completion date, order identity and article type all survive a trip through the archive.
        const first=subject(11,1950).outerHTML,bike=subject(11,1980).outerHTML
        const classic=subject(12,1974,{model:'wolf1'}).outerHTML
        if(first===bike||classic===subject(12,1983,{model:'wolf2'}).outerHTML||
            classic!==subject(12,1985,{model:'wolf1'}).outerHTML) throw Error('Wrong model')
        for(const props of [{qty:1},{qty:1000},{kind:'line'},{kind:'branch'},
            {product:null,kind:'research',tech:productTech(11)},{product:null,kind:'patent',key:'p11'}]){
            if(subject(11,1980,props).outerHTML!==bike) throw Error(JSON.stringify(props))
        }
        const portraits=new Set()
        for(const month of [0,240,480,720]){
            for(const successor of [true,false]){
                portraits.add(photoSetting({kind:'product',product:0,qty:1,successor,month},0))
            }
        }
        const old={kind:'product',product:11,qty:1,month:releaseMonth(1980)}
        const photo=editionPhoto(old,0)
        const month=state.month
        state.month=releaseMonth(2020)
        if(editionPhoto(old,0)!==photo) throw Error('Aged photograph')
        state.month=month
        proof.remove()
        return [frames.size,paintings.size,sheets.size,portraits.size]
    }""")
    assert counts == [256, 256, 16, 8], counts


# Every machine, fixture, upgrade, process, patent and product must draw a nonempty plate.
def proofs(browser):
    page = browser.new_page(locale='de-DE')
    page.goto(url, timeout=30000)
    found_workshop(page)
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
    result = page.evaluate(r"""()=>{
        const s=startShift(),proof=document.createElement('section')
        const b=s.editions
        const backgrounds=new Set()
        for(const product of products.keys()) {
            for(const qty of printRuns) printExtra(s,'product',{product,qty})
        }
        for(const tech of techniques.keys()) if(techniques[tech]) {
            printExtra(s,'research',{tech})
            printExtra(s,'patent',{key:patentKey(tech)})
        }
        for(const type of Object.keys(buildables)) {
            const o=footprint(type,0,0,0)
            reportAssembly(s,o)
            if(!registeredTool(o)) continue
            printExtra(s,'patent',{key:'m'+type})
            for(const stage of retrofitPath(s,o).slice(1)) {
                o.retrofit={months:Array(stage.stage-1).fill(s.month)}
                printMachine(s,o)
            }
        }
        for(const project of ['hall','works','estate','perimeter','rail','harbour']) {
            printExtra(s,'project',{project,level:1})
        }
        printExtra(s,'branch',{product:9})
        printExtra(s,'line',{product:9,line:2})
        for(const [index,e] of b.pages.entries()) {
            const desk=editionColumn(e)
            if(e.kind==='project'||e.kind==='branch') {
                if(desk===buildingStories) throw Error('Generic story for '+e.project)
            }
            if(e.kind==='machine'&&(devices[e.type]||e.type==='dock')) {
                if(!machineQuips[e.type]||desk!==machineQuips[e.type]) throw Error('Generic story for '+e.type)
            }
            proof.innerHTML=illustratedExtra(s,index)
            developPhoto(proof,s)
            const c=proof.querySelector('canvas')
            if(c&&!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x))
                throw Error(JSON.stringify(e))
            if(!c&&!proof.querySelector('.model-art,.exhibit,.mayor')) throw Error('Missing product')
            if(/undefined|NaN|\{\d+\}/.test(proof.textContent)) throw Error(proof.textContent)
        }
        const stamp=editionPhoto(b.pages[3],3)
        for(let decade=0;decade<8;decade++) {
            s.month=120*decade
            for(const qty of printRuns) backgrounds.add(photoSetting({kind:'product',product:1,qty,month:s.month},3))
        }
        if(stamp!==editionPhoto(b.pages[3],3)) throw Error('Changed photograph')
        return [b.pages.length,backgrounds.size]
    }""")
    assert result[0] > 500 and result[1] == 24, result
    generations(page)
    page.close()


def feature_pages(browser):
    """Check editorial evidence, all thirteen new scenes and navigation in the portable game."""
    page = browser.new_page(viewport={'width': 360, 'height': 820}, locale='de-DE', has_touch=True)
    page.goto(url, timeout=30000)
    found_workshop(page, 'Frosch & Töchter')
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
    count = page.evaluate(r"""()=>{
        frame=()=>{}
        const s=state
        s.editions=editionBook()
        s.month=3
        s.time=MONTH*3
        publish(s)
        const site={...careerSite(plantAt(s,4)),shares:51,town:siteFor(plantAt(s,4)).town}
        const months=[0,1,2].map(month=>({month,net:6}))
        printCareerFeature(s,{key:'secondSite',...site,directorName:'Greta'})
        printCareerFeature(s,{key:'siteProfit',...site,amount:18,months})
        printCareerFeature(s,{key:'managedPair',pair:[{...site,director:'Otto',amount:18,months},
            {site:5,works:'Lange Bank',director:'Leni',amount:18,months}]})
        printCareerFeature(s,{key:'chain',...site,shipment:{product:9,target:10,from:4,to:0,stage:'consumed'}})
        printExtra(s,'offering',{amount:125,shares:25})
        printExtra(s,'statue',{previous:'Kupferstatue'})
        printExtra(s,'resumption',{product:0,signed:2,deal:'bonus',name:'Eva'})
        printExtra(s,'recovery',{results:[-1,-1,-1,1,1,1]})
        printExtra(s,'takeover',{...site,rival:{site:4,month:2,units:42},contest:1})
        printExtra(s,'marketLead',{product:9,rival:'Ast & Rein',from:0,through:2,gap:3,
            decisiveDelivery:{name:'Kaufhaus Soll & Haben',qty:5}})
        printExtra(s,'magnate',{qty:7,decisive:site,site:4})
        const pages=s.editions.pages
        const title=pages.at(-1),selected={}
        if(!editionInsert(s,selected,3)||pages[selected.extraPage]!==title) throw Error('Wrong headline')
        const alt=startShift()
        printExtra(alt,'opening',{site:100,works:'Lindenau',town:'Lindenau',product:9,shares:100})
        pages.push(alt.editions.pages[0])
        const keepsakes=[{month:1,key:'product',product:9},{month:2,key:'invoice',customer:'Lange Bank',product:10}]
        printExtra(s,'jubilee',{month:900,product:9,keepsakes})
        const proof=document.createElement('section')
        const before=JSON.stringify(pages)
        for(const code of Object.keys(languageNames)) {
            setLanguage(code)
            for(const [index,e] of pages.entries()) {
                proof.innerHTML=illustratedExtra(s,index)
                if(!proof.querySelector('.extra-photo')||/undefined|NaN|\{\d+\}/.test(proof.textContent))
                    throw Error(code+' '+e.kind+' '+proof.textContent)
                developPhoto(proof,s)
                const c=proof.querySelector('canvas')
                if(c&&!c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)) throw Error(e.kind)
            }
        }
        setLanguage('de')
        if(before!==JSON.stringify(pages)) throw Error('Archive changed')
        const total=new Set(pages.map(e=>e.kind)).size
        pages.splice(-2)
        bookmarkPaper(title.month)
        openPanel('paper',title)
        return total
    }""")
    assert count == 13
    paper = page.locator('#win-paper')
    story = paper.locator('.extra-story')
    assert all(t in story.inner_text() for t in ('Factory Tycoon', '51 %', 'Hilde'))
    assert story.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    if '--capture' in sys.argv:
        page.screenshot(path='/tmp/ed-tycoon-phone.png')
    paper.locator('.extra-link [data-action="visit:4"]').tap()
    page.locator('#win-plant').wait_for()
    page.locator('#win-plant [data-action="close"]').first.tap()
    assert story.is_visible() and 'Factory Tycoon' in story.inner_text()
    page.close()


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.firefox, pw.webkit] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            feature_pages(browser)
            exercise(browser, False)
            exercise(browser, True)
            debut_over_window(browser, False)
            debut_over_window(browser, True)
            modal_clocks(browser)
            sawmill(browser)
            proofs(browser)
            print(engine.name, 'illustrated newspaper OK')
