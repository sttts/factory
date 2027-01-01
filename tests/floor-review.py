"""Exercise the local preview built by tools/review-demo.mjs with the packed game."""
from pathlib import Path

from playwright.sync_api import sync_playwright


game = Path(__file__).resolve().parents[1] / 'dist/Werkblick.html'


def try_views(browser, width):
    touch = width < 500
    page = browser.new_page(viewport={'width': width, 'height': 844}, has_touch=touch)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    js = page.evaluate

    def choose(selector):
        item = page.locator(selector)
        (item.tap if touch else item.click)()

    def action(key):
        choose(f'#windows .window:last-child [data-action="{key}"]:visible')

    def desk(key):
        choose('#desk-production')
        choose(f'#deskMenu [data-destination="{key}"]')
        assert js('id=>panels.lastElementChild.id==="win-"+id', key)

    # The planner simulates the alternatives over several animation frames, as in opening.py.
    def compare():
        choose('#planner [data-edit=compare]')
        page.locator('#planner .holiday-trial').wait_for(timeout=40000)

    def focus(name):
        return js('panels.lastElementChild.review?.node?.name') == name

    def marker(key):
        page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
        page.wait_for_function('key=>hits.some(h=>h.marker===1&&h.id===key&&h.w*camera.scale>40)', arg=key)
        coords = js("""key=>{
            const h=hits.findLast(h=>h.marker&&h.id===key)
            const box=world.getBoundingClientRect()
            const x=box.left+camera.x+(h.u+h.w/2)*camera.scale
            const y=box.top+camera.y+(h.v+h.h/2)*camera.scale
            return [x,y,document.elementFromPoint(x,y)===world]
        }""", key)
        assert coords[2], (key, coords)
        (page.touchscreen.tap if touch else page.mouse.click)(*coords[:2])

    # The sample is computed from ordinary production and must never enter the real save list.
    page.goto(game.as_uri(), timeout=30000)
    assert page.locator('#win-production .stock-history').evaluate("""history=>{
        const view=history.closest('.content').getBoundingClientRect()
        const bounds=history.getBoundingClientRect()
        return bounds.top>=view.top&&bounds.bottom<=view.bottom+1
    }""")
    choose('#win-production [data-fold=line-orders]>summary')
    progress = js("state.delivered+' / '+state.job.qty+' verladen'")
    assert js("state.delivered>0&&state.delivered<state.job.qty")
    assert page.locator('.race-count b').inner_text() == progress
    assert not page.locator('[data-fold=line-orders] > .desk-meter').count()
    assert page.locator('.race-margin').inner_text() == '✓ 22 Tage Puffer'
    assert all(date in page.locator('.load-race').inner_text() for date in ('8. Jul 1951', '30. Jul 1951'))

    # The green share uses actual quantity. The remaining distance compares the two dates.
    assert js("""()=>{
        const track=document.querySelector('[data-fold=line-orders] .race-track')
        const done=parseFloat(getComputedStyle(track).getPropertyValue('--done'))
        const work=track.querySelector('.race-work')
        const can=parseFloat(track.querySelector('.race-load').style.left)
        const flag=parseFloat(track.querySelector('.race-flag').style.left)
        return Math.abs(done-100*state.delivered/state.job.qty)<.001&&Math.abs(parseFloat(work.style.left)-done)<.001&&
            Math.abs(parseFloat(work.style.width)+done-can)<.001&&can<flag&&
            getComputedStyle(work,'::after').animationName==='none'
    }""")

    # Walk the same four stages through the control diagram without losing the order.
    for stop, name in [('press1', 'Nietbank'), ('press0', 'Abkantbank'), ('home', 'Teilewagen'),
                       ('table0', 'Packtisch 1'), ('lift', 'Stapler'), ('home', 'Teilewagen')]:
        action('drumNode:' + stop)
        assert focus(name)
        assert page.locator('.race-count b').inner_text() == progress

    # Exercise the inclusive deadline and the date projection without changing a signed contract.
    assert js("""()=>{
        const o=state.job
        const end=(o.due+1)*MONTH
        function example(plan) {
            const pane=document.createElement('div')
            pane.innerHTML=loadingRace(state,{order:o,done:12},plan)
            return pane
        }
        const normal=example({load:end-19})
        const last=example({load:end-1})
        const late=example({load:end+14})
        const tight=example({load:end-10,range:[end-15,end+2]})
        const unknown=example({load:null,issue:'Fahrer fehlt'})
        const spot=loadingRace(state,{order:{...o,spot:true},done:12},{load:end+4})
        const packed=document.createElement('div')
        packed.innerHTML=loadingRace(state,{order:o,done:12,line:1},{load:end-1})
        const marker=(pane,kind)=>parseFloat(pane.querySelector('.race-'+kind).style.left)
        const short=document.createElement('div')
        short.className='load-race'
        short.innerHTML=loadingRace(state,{order:{...o,qty:124},done:123},{load:end-1})
        document.querySelector('#win-production .content').append(short)
        const flag=short.querySelector('.race-flag'), load=short.querySelector('.race-load')
        // The deadline pole and the forecast tick share a date. Keep the flag above the tick.
        const fits=flag.style.left===load.style.left&&flag.getBoundingClientRect().top<load.getBoundingClientRect().top&&
            getComputedStyle(short.querySelector('.race-work'),'::after').display==='none'
        short.remove()
        return fits&&packed.textContent.includes('12 / 84 verpackt')&&
            normal.textContent.includes('18 Tage Puffer')&&marker(normal,'load')<marker(normal,'flag')&&
            last.textContent.includes('letzten Tag')&&marker(last,'load')===marker(last,'flag')&&
            late.textContent.includes('15 Tage zu spät')&&marker(late,'load')>marker(late,'flag')&&
            tight.textContent.includes('Frist gefährdet')&&unknown.textContent.includes('Fahrer fehlt')&&
            unknown.querySelector('.lot-progress')&&!unknown.querySelector('.race-track')&&!spot
    }""")
    assert page.locator('.desk-trend i').count() == 10
    choose('[data-fold="desk-estimate"] summary')
    assert 'Aug 1951' in page.locator('[data-fold="desk-estimate"]').inner_text()
    assert 'Engpassstunde' in page.locator('[data-fold="desk-estimate"]').inner_text()
    choose('[data-fold="desk-estimate"] summary')

    # A quiet production tile raises the controls and leaves their order open.
    if not touch:
        choose('[data-deal="production"]')
        assert js("panels.lastElementChild.id==='win-production'")

    # The controls keep their reading position when raised from a separate analysis.
    scroll = js("""()=>{
        const c=document.querySelector('#win-production .content')
        c.scrollTop=111
        return c.scrollTop
    }""")
    assert scroll > 0
    desk('constraints')
    assert js("panels.lastElementChild.review.rows[0].scene.id==='cart'")
    action('floorPeriod:quarter')
    assert js("panels.lastElementChild.meterGraph.period===90")
    assert js("panels.lastElementChild.meterGraph.days===54.5&&panels.lastElementChild.review.rows[0].time===16*secondsPerDay")
    assert page.locator('#win-constraints :is(.floor-strip,.desk-loss,.floor-quote,.refit-result)').count() == 0
    desk('flowTime')
    assert js("panels.lastElementChild.meterGraph.period===90")
    assert page.locator('#win-flowTime :is(.floor-strip,.meter-note,.floor-report,.meter-map .diamond)').count() == 0
    assert page.locator('.flow-time .meter-station').count() >= 7
    action('floorPeriod:month')
    desk('constraints')
    assert js("panels.lastElementChild.meterGraph.period===90")
    assert page.locator('.floor-strip').count() == 0
    action('floorPeriod:live')
    desk('production')
    assert abs(js("document.querySelector('#win-production .content').scrollTop") - scroll) < 2
    assert page.locator('#win-production [data-fold=line-orders]').evaluate("d=>d.open")
    assert page.locator('.drum-graph').is_visible()
    page.wait_for_selector('#win-production .drum-sheet')
    assert focus('Teilewagen')
    assert js("document.querySelectorAll('.drum-side.out button').length") == 2
    assert js("!state.productionMode&&speed===0")
    # The live dot is separate from the 60 samples used for the half-day history.
    chart = page.locator('.stock-track')
    assert chart.is_visible() and page.locator('.stock-bars i').count() == 61
    assert page.locator('.stock-head strong').inner_text() == 'Jetzt 1 / 6'
    chart.scroll_into_view_if_needed()
    assert page.locator('.stock-bars i.low:last-child').get_attribute('data-qty') == '1'
    assert page.locator('.stock-keyline span:first-child').inner_text() == 'Vor 30 Tagen'
    assert not page.locator('.stock-target').count()
    choose('.stock-track')
    assert page.locator('.stock-history output').is_visible()
    mean = chart.locator('.stock-bars i').evaluate_all("""bars=>{
        const sum=bars.slice(0,60).reduce((total,bar)=>total+Number(bar.dataset.qty),0)
        return (sum/60).toLocaleString('de-DE',{maximumFractionDigits:1})
    }""")
    assert f'Durchschnitt {mean} ·' in page.locator('.stock-history small').inner_text()
    assert 0 < int(chart.get_attribute('aria-valuenow')) < 60
    chart.press('Home')
    assert chart.get_attribute('aria-valuetext').startswith('Vor 30 Tagen')
    chart.press('End')
    assert chart.get_attribute('aria-valuetext').startswith('Jetzt · 1 Stück')
    chart.press('ArrowLeft')
    assert chart.get_attribute('aria-valuenow') == '59'
    assert js("!state.productionMode&&speed===0")
    assert js("""()=>{
        const w=panels.lastElementChild
        for(const code of Object.keys(languageNames)) {
            setLanguage(code)
            for(const view of ['constraints','flowTime','production']) {
                openPanel(view)
                const c=panels.lastElementChild.querySelector('.content')
                if(c.scrollWidth>c.clientWidth+1) return false
                if(code!=='de'&&/22 Tage Puffer|Letzte Verladung erwartet|84 verladen|In 30 Tagen insgesamt|Wenig Vorrat|Vor dem Teilewagen/.test(c.innerText)) return false
            }
        }
        setLanguage('de')
        openPanel('production')
        return true
    }""")
    action('drumLesson:start')
    for step in (1, 2, 3):
        page.wait_for_selector(f'.lesson.step-{step}')
        if step == 2:
            assert chart.is_visible() and page.locator('.stock-head strong').inner_text() == 'Jetzt 1 / 6'
        page.mouse.move(8, 70)
        visible = js("""()=>{
            const go = document.querySelector('[data-action="drumLesson:next"]').getBoundingClientRect()
            return go.bottom <= document.querySelector('#win-production .content').getBoundingClientRect().bottom + 1
        }""")
        assert visible, (step, width)
        page.screenshot(path=game.parent / f'demo-hilde-{step}-{width}.png')
        action('drumLesson:next')
    book = page.locator('.drum-book a')
    assert book.get_attribute('href') == 'https://link.amazon/B0bUpmN90'
    assert {'sponsored', 'noopener', 'noreferrer'} <= set(book.get_attribute('rel').split())
    assert 'Englische Ausgabe' in book.inner_text()
    assert 'Provision' in page.locator('#book-commission').inner_text()
    assert page.locator('.drum-guide p').inner_text().startswith('„Hey Chef, das Buch hier.')
    assert page.locator('.drum-book b').inner_text() == 'The Goal'
    page.screenshot(path=game.parent / f'demo-book-{width}.png')
    # A bookmark is not an order. Open the first tip, inspect the trolley and come back to the same page.
    action('drumLesson:prev')
    action('drumLesson:next')
    action('drumRead:open')
    assert js("state.hilde.reading.length===1&&state.hilde.reading[0].key==='cart'")
    assert '20 → 2' in page.locator('.book-shortcut').inner_text()
    original = page.locator('#win-production .drum-guide p').inner_text()
    page.screenshot(path=game.parent / f'demo-note-{width}.png')
    action('panel:cart')
    assert js("panels.lastElementChild.id==='win-cart'")
    action('close')
    assert js("panels.lastElementChild.readingPage===0")
    action('drumRead:next')
    action('drumRead:prev')
    action('drumRead:done')
    action('drumRead:open')
    assert js("panels.lastElementChild.readingPage===1&&state.hilde.reading.length===2")
    action('drumRead:done')
    action('drumRead:open')
    action('drumRead:basics')
    action('drumLesson:done')
    assert focus('Teilewagen') and js('!state.productionMode')
    # Manual control changes the shared stage, never the operating mode.
    assert page.locator('.drum-choice small').inner_text() == 'Meiste Bremszeit'
    assert page.locator('.pace-proof').inner_text() == 'In 30 Tagen insgesamt 16 Tage gebremst'
    assert js("""()=>{
        const b=document.querySelector('[data-action="productionMode:rope"]')
        return b.getBoundingClientRect().bottom<=b.closest('.content').getBoundingClientRect().bottom+1
    }""")
    action('pace:pick')
    assert page.locator('.drum-pick button').count()==4
    marker('drum:table1')
    assert focus('Packtisch 2') and js("state.paceStation==='pack'&&!state.productionMode")
    action('pace:pick')
    if touch:
        action('pace:cancel')
    else:
        page.keyboard.press('Escape')
    assert focus('Packtisch 2') and js("state.paceStation==='pack'&&!panels.lastElementChild.review.picking")
    action('pace:pick')
    if touch:
        action('pace:lift')
    else:
        page.locator('.drum-pick [data-action="pace:lift"]').press('Enter')
    assert focus('Stapler') and js("state.paceStation==='lift'&&!state.productionMode")
    action('pace:pick')
    marker('drum:press1')
    assert focus('Nietbank') and js("state.paceStation==='feed'&&!state.productionMode")
    action('pace:auto')
    assert focus('Teilewagen') and js("!state.paceStation&&!state.productionMode")
    action('productionMode:rope')
    assert js("state.productionMode==='rope'")
    # A large preference must map to the actual volume after changing the pacemaker.
    action('pace:pick')
    action('pace:feed')
    action('reserveSize:large')
    for stage, volume in [('cart', 6), ('pack', 8), ('lift', 24), ('feed', 24)]:
        action('pace:pick')
        action('pace:' + stage)
        selected = page.locator('[data-action^="reserveSize:"][aria-pressed=true]')
        assert selected.count() == 1 and str(volume) in selected.inner_text()
        assert page.locator('.stock-target').is_visible()
        assert page.locator('.stock-key').inner_text() == 'Pufferziel ' + str(volume)
        if stage == 'pack':
            assert page.locator('.drum-side.here button').count() == 2
            assert 'Gemessener Engpass · Teilewagen' in page.locator('.pace-proof').inner_text()
        if stage == 'lift':
            action('reserveSize:normal')
            assert '12' in selected.inner_text()
            action('reserveSize:large')
            assert '24' in selected.inner_text()
    action('pace:auto')
    action('reserveSize:small')
    assert js("state.reserveSize==='small'&&releaseLimit(state,'cart')===4")
    action('reserveSize:normal')
    assert js("state.reserveSize==='normal'&&releaseLimit(state,'cart')===6")
    action('productionMode:push')
    assert js("state.productionMode==='push'")
    action('drumNode:all')
    marker('drum:press1')
    assert focus('Nietbank'), js('[pointer.over?.id,panels.lastElementChild.id,panels.lastElementChild.review?.node?.name]')
    action('drumNode:press0')
    assert focus('Abkantbank')
    assert js("document.querySelectorAll('.drum-side.in button').length") == 2
    action('drumNode:home')
    assert focus('Teilewagen')
    action('drumNode:table1')
    assert focus('Packtisch 2')
    action('drumNode:table1')
    assert js("panels.lastElementChild.id==='win-table1'")
    action('close')
    assert focus('Packtisch 2') and js('panels.lastElementChild.review.all')

    # The same observation may be read from either side of the transfer.
    # A comparison may borrow the map. Cancellation must restore the exact scroll and time period.
    desk('constraints')
    action('floorPeriod:quarter')
    choose('#win-constraints .meter-station:has(strong:text-is("Teilewagen"))')
    assert js("panels.lastElementChild.id==='win-cartReport'&&panels.lastElementChild.days===90")
    scroll = js("""()=>{
        const c=panels.lastElementChild.querySelector('.content')
        c.scrollTop=111
        return c.scrollTop
    }""")
    action('readingDoor:6')
    assert js("!floorPlan.compare && floorPlan.draft.doors.has(6)")
    compare()
    choose('[data-edit=pickStagger]')
    choose('[data-edit=pickDoor]')
    choose('[data-edit=discard]')
    assert js("panels.lastElementChild.days===90")
    assert abs(js("panels.lastElementChild.querySelector('.content').scrollTop") - scroll) < 2
    action('close')
    assert js("panels.lastElementChild.id==='win-constraints'&&panels.lastElementChild.review.days===90")
    action('floorPeriod:month')
    desk('flowTime')
    assert js("panels.lastElementChild.meterGraph.period===30")
    desk('constraints')
    choose('#win-constraints .meter-station[data-action="deskMachine:'+js('shiftKey(state,state.presses[1])')+'"]')
    assert js("panels.lastElementChild.id==='win-press1'")
    assert js("panels.lastElementChild.review.days===30&&panels.lastElementChild.review.rows[0].role==='back'")
    action('panel:cart')
    assert js("panels.lastElementChild.id==='win-cart'&&!panels.lastElementChild.review&&panels.lastElementChild.days===30")
    assert page.locator('#win-cart .cart-way .stock-track').is_visible()
    action('close')
    assert js("panels.lastElementChild.review.rows[0].role==='back'")
    action('floorPeriod:live')
    page.wait_for_selector('#win-press1 .station-summary')
    assert page.locator('#win-press1 .time-bar').is_visible()
    action('stationTab:staff')
    assert page.locator('#win-press1 .work-slices').is_visible()
    action('stationTab:improve')
    assert page.locator('#win-press1 .desk-warning').is_visible()
    action('close')
    action('close')
    assert js("panels.lastElementChild.id==='win-flowTime'&&panels.lastElementChild.days===30")
    action('close')
    assert js("panels.lastElementChild.id==='win-production'")
    action('close')
    choose('#tools [data-tool=constraints]')
    page.wait_for_selector('#win-constraints .meter-wrap')
    assert js("panels.lastElementChild.review.rows[0].scene.id==='cart'")
    # A contextual question rotates only on request. Returning to the original page keeps its words.
    choose('#win-constraints .title [data-hint=recall]')
    choose('#coach [data-hint=ask]')
    answers = []
    for i in range(4):
        if i:
            action('deskBook:more')
        answers.append(page.locator('#win-reception .drum-guide p').inner_text())
        assert js("panels.lastElementChild.handbook.answer.key==='cart'")
    assert len(set(answers)) == 4, answers
    action('deskBook:original')
    assert page.locator('#win-reception .drum-guide p').inner_text() == original
    action('deskBook:index')
    page.locator('.book-search').fill('Puffer')
    assert page.locator('[data-entry=buffer]').is_visible()
    action('deskBook:buffer')
    assert js("panels.lastElementChild.handbook.answer.key==='buffer'")
    action('deskBook:closed')
    assert js("panels.lastElementChild.id==='win-constraints'&&panels.lastElementChild.review.rows[0].scene.id==='cart'")
    assert js("""()=>{
        for(const code of Object.keys(languageNames)){
            setLanguage(code)
            for(const lines of Object.values(deskReplies)) {
                if(lines.length!==4||new Set(lines.map(tr)).size!==4) return false
                if(code!=='de'&&lines.some(line=>tr(line)===line)) return false
            }
        }
        setLanguage('de')
        return Object.keys(deskReplies).length===16
    }""")
    # Every topic draws from its own pool. A redraw does not advance the comment or the simulation.
    assert js("""()=>{
        const snapshot=serialize(state)
        if(Object.values(passageLines).flat().length<60) return false
        for(const [key,lines] of Object.entries(passageLines)){
            if(lines.length<3) return false
            const last=[]
            for(let i=0;i<10;i++){
                const page={}
                const caption=()=>passageLine(page,key,'listen',[37,'25 M'])
                const text=caption()
                if(caption()!==text||last.includes(text)) return false
                last.unshift(text)
                last.length=Math.min(last.length,3,lines.length-1)
            }
        }
        for(const code of Object.keys(languageNames)){
            setLanguage(code)
            for(const lines of Object.values(passageLines)){
                if(new Set(lines.map(tr)).size!==lines.length) return false
                if(code!=='de'&&lines.some(line=>tr(line)===line)) return false
                const slots=line=>[...line.matchAll(/[{][0-9][}]/g)].map(m=>m[0]).sort().join()
                if(lines.some(line=>slots(line)!==slots(tr(line)))) return false
            }
        }
        setLanguage('de')
        return snapshot===serialize(state)
    }""")
    # A proposal on today's drawing can still be reconsidered. No expense before commissioning.
    choose('#win-constraints .title [data-hint=recall]')
    choose('#coach [data-hint=ask]')
    prior = js("state.money")
    action('readingDoor:6')
    assert js("floorPlan?.draft.doors.has(6)&&!state.doors.has(6)") and js('state.money') == prior
    # Compare, discard, commission and reload without paying for a preview or counting the missed bonus.
    assert js("!floorPlan.compare")
    compare()
    page.wait_for_selector('#planner .month-gain')
    assert page.locator('.holiday-trial [aria-pressed] b').all_inner_texts() == ['16', '22', '16']
    if touch:
        page.wait_for_function("""()=>{
            const [u,v]=iso(5.5,6.5,.4)
            const x=camera.x+u*camera.scale,y=camera.y+v*camera.scale+world.getBoundingClientRect().top
            return document.elementFromPoint(x,y)===world
        }""")
    assert page.locator('#planner .trial-date span:last-child').inner_text().strip() == '✓ Frist 30. Jul 1951'
    assert '-36,26' in page.locator('.month-gain').inner_text()
    assert not page.locator('.projection.routes').is_visible()
    assert page.locator('#planner .passage-note').get_attribute('data-line') == 'door'
    door_joke = page.locator('#planner .passage-note').inner_text()
    assert '6' in door_joke
    choose('[data-edit=pickStagger]')
    assert page.locator('#planner .passage-note').get_attribute('data-line') == 'idleBreak'
    assert '-31,06' in page.locator('.month-gain').inner_text()
    choose('[data-edit=pickWait]')
    assert page.locator('#planner .passage-note').get_attribute('data-line') == 'late'
    choose('[data-edit=pickDoor]')
    assert page.locator('#planner .passage-note').inner_text() == door_joke
    choose('.trial-details summary')
    assert page.locator('.projection.routes').is_visible()
    assert page.locator('#planner .plan-investment').inner_text() == 'Investition · Zweite Tür'
    choose('.trial-details summary')
    assert js("""()=>{
        const rows=[...document.querySelectorAll('.holiday-trial [aria-pressed]')]
        const [picked]=rows.filter(btn=>btn.ariaPressed==='true')
        return new Set(rows.map(btn=>getComputedStyle(btn).backgroundColor)).size===1 &&
            picked?.dataset.edit==='pickDoor' && getComputedStyle(picked).boxShadow!=='none'
    }""")
    assert 'Prämie für keine Option erreichbar' in page.locator('#planner .plan-error').inner_text()
    choose('[data-edit=discard]')
    assert js("!floorPlan&&!state.doors.has(6)&&panels.lastElementChild.id==='win-reception'")
    assert js('state.money') == prior
    action('readingDoor:6')
    choose('[data-edit=order]')
    assert js("!!state.remodel&&state.doors.has(6)") and abs(js('state.money') - prior + 25) < 0.001
    assert js("""()=>{
        const copy=deserialize(serialize(state))
        for(let i=0;i<60*60;i++) tick(copy,step/secondsPerDay)
        const result=refitResult(copy)
        const remark=passageFollowup(copy,result)
        const caption=comparisonSummary(copy)
        return caption.includes('Verladen je 30 Tage (hochgerechnet)')&&caption.includes(' → 22')&&
            copy.doors.has(6)&&!copy.remodel&&result.loaded===22&&result.percent>0&&
            remark.includes('Hilde Band')&&remark.includes('22')&&remark.includes('data-line="built"')
    }""")
    assert not js("Object.keys(window.localStorage)"), 'preview touched real slot storage'
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in (pw.chromium, pw.webkit, pw.firefox):
            with engine.launch() as browser:
                for width in (1350, 390):
                    try_views(browser, width)
                    print(engine.name, width, 'OK')
