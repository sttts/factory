"""Exercise the order book, production desk, shift editor and staff file with mouse and touch."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from founding import found_company, prepare_shared_lines

dist = Path(__file__).resolve().parents[1] / 'dist'


def slide(origin, target):
    for event, control in [('pointerdown', origin), ('pointermove', target)]:
        box = control.bounding_box()
        point = dict(pointerType='touch', isPrimary=True,
                     clientX=box['x']+box['width']/2, clientY=box['y']+box['height']/2)
        origin.dispatch_event(event, point)
    return point


def check_meter(page, click):
    def destination(key):
        click('#desk-production')
        click(f'#deskMenu [data-destination="{key}"]')
        panel = page.locator('#win-' + key)
        assert panel.is_visible() and not panel.locator('.desk-tabs').count()
        return panel

    def instruments(panel, label):
        history = panel.locator('.course input')
        assert history.get_attribute('aria-label') == label
        history.focus()
        page.keyboard.press('Home')
        assert history.input_value() == '0' and history.get_attribute('aria-valuetext').endswith('—')
        js('updateUI(true)')
        assert history.evaluate('input=>input===document.activeElement')
        page.keyboard.press('ArrowRight')
        assert history.input_value() == '1'
        page.keyboard.press('End')
        assert history.input_value() == '11'
        assert panel.evaluate("""w=>{
            const h=w.lineHistory,box=w.querySelector('.instruments')
            const line=deskLine(state,w)
            const last=w.dataset.kind==='flowTime'?lineDiagram(state,line,30).flow?.time:packedThroughput(state,line,30).monthly
            return box.scrollWidth<=box.clientWidth+1&&box.querySelector('.shipment-dial > text').textContent===meterNumber(last)&&
              box.querySelectorAll('.course circle').length===h.points.filter(n=>n!=null).length
        }""")

    js = page.evaluate
    prepare_shared_lines(page)
    js("""()=>{
        panels.replaceChildren()
        setLanguage('de')
        setHints('off')
        const s=state
        s.talks=false
        s.autoBuy=true
        for(let i=0;i<320;i++) tick(s,.1)
        s.presses[0].health=0
        s.presses[0].auto=false
        for(let i=0;i<60;i++) tick(s,.1)
        updateUI(true)
        openPanel('constraints')
    }""")
    win = page.locator('#win-constraints')
    assert js("document.querySelector('#win-constraints').days===90")
    assert win.locator('.meter-map .meter-station').count() >= 10
    assert win.locator('.meter-key span').nth(1).inner_text().strip() == 'Kapazität'
    win.locator('.meter-note:is(.beside,.above)').wait_for()
    assert win.locator('.bottleneck.line-pace strong').inner_text() == 'Bodenpresse'
    assert win.locator('.line-pace').count() == win.locator('.bottleneck').count() == 1
    assert win.locator('.floor-quote,.desk-loss,.refit-result,[data-fold=flow-settings]').count() == 0
    assert win.evaluate("w=>!w.querySelector('.meter-wrap').nextElementSibling")
    assert win.locator('.desk-lines').input_value() == '0'

    # Keep the speech bubble outside the window. Jump inside the historical view.
    def anchored():
        return win.evaluate("""w=>{
          const note=w.querySelector('.meter-note'),tip=note.getBoundingClientRect(),box=w.getBoundingClientRect()
          if(tip.left<0||tip.right>innerWidth||tip.top<0||tip.bottom>innerHeight) return false
          if(note.classList.contains('above')) {
            const tail=getComputedStyle(note,'::before')
            return getComputedStyle(note).overflowY==='visible'&&tail.content!=='none'&&
              parseFloat(tail.height)>=10&&tip.bottom+parseFloat(tail.height)<=box.top+1
          }
          const target=w.querySelector('.meter-station.watched').getBoundingClientRect()
          const y=tip.top+note.clientTop+parseFloat(note.style.getPropertyValue('--tip'))
          return tip.width>=240&&(tip.left>box.right||tip.right<box.left)&&Math.abs(y-Math.max(box.top+22,Math.min(box.bottom-22,target.top+target.height/2)))<1
        }""")

    def jump():
        click('#win-constraints .meter-result button')
        page.wait_for_function("""()=>{
          const w=document.querySelector('#win-constraints')
          const box=w.querySelector('.line-pace.watched')?.getBoundingClientRect()
          if(!box) return false
          const c=w.querySelector('.content'),head=w.querySelector('.meter-head')
          const top=c.getBoundingClientRect().top+(getComputedStyle(head).position==='sticky'?head.offsetHeight:0)
          const bottom=c.getBoundingClientRect().top+c.clientHeight
          const target=c.scrollTop+(box.top+box.bottom-top-bottom)/2
          const expected=Math.max(0,Math.min(target,c.scrollHeight-c.clientHeight))
          return Math.abs(c.scrollTop-expected)<1.5&&box.top>=head.getBoundingClientRect().bottom&&box.bottom<=bottom+1
        }""")

    assert anchored()
    click('#win-constraints .meter-note [data-action="meterPick:hide"]')
    note = win.locator('.meter-note')
    portrait = win.locator('.title [data-action="meterPick:toggle"]')
    assert note.is_hidden() and portrait.is_visible()
    key = note.get_attribute('data-key')
    js('updateUI(true)')
    click('#win-constraints .title [data-action="meterPick:toggle"]')
    assert note.is_visible() and note.get_attribute('data-key') == key and portrait.is_hidden()
    jump()

    # A desk refresh after inspecting a lower station must keep it in sight in WebKit.
    win.evaluate("""w=>{
      const tile=w.querySelectorAll('.meter-station')[w.meterGraph.tables[0].at]
      tile.scrollIntoView({block:'center',behavior:'instant'})
      inspectMeter(w,w.meterGraph.tables[0])
      refreshPanel(w)
    }""")
    page.wait_for_function("""()=>{
      const w=document.querySelector('#win-constraints')
      const selected=w.querySelector('.meter-station.watched')?.getBoundingClientRect()
      const box=w.querySelector('.content').getBoundingClientRect()
      return selected&&selected.top>=box.top&&selected.bottom<=box.bottom
    }""")
    jump()
    assert anchored()
    assert win.locator('.meter-note .meter-loss').count() >= 1
    win.evaluate("w=>w.testTop=w.querySelector('.content').scrollTop")
    click('#win-constraints .meter-station.line-pace')
    assert js("panels.lastElementChild.id==='win-press0'")
    click('#windows .window:last-child .title [data-action=close]')
    assert win.locator('.desk-lines').input_value() == '0'
    assert win.evaluate("w=>w.days===90&&Math.abs(w.querySelector('.content').scrollTop-w.testTop)<1.5")
    # The book stays in Hilde's existing lesson, outside the measurements.
    win = destination('production')
    assert win.locator('.control-tabs [role=tab]').count() == 3
    click('#win-production [data-action="drumLesson:start"]')
    for _ in range(3):
        click('#win-production [data-action="drumLesson:next"]')
    book = win.locator('.drum-book a')
    assert win.locator('.drum-book b').inner_text() == 'The Goal'
    assert book.get_attribute('href') == 'https://link.amazon/B0bUpmN90'
    assert book.get_attribute('target') == '_blank'
    assert book.evaluate('n=>n.scrollWidth<=n.clientWidth')
    page.context.route('https://link.amazon/**', lambda route: route.fulfill(body='book'))
    with page.expect_popup() as popup:
        click('#win-production .drum-book a')
    popup.value.close()
    page.context.unroute('https://link.amazon/**')
    click('#win-production [data-action="drumLesson:done"]')
    win = destination('constraints')
    assert page.locator('#win-production .title span').first.evaluate('''title=>{
        const r=title.getBoundingClientRect()
        return document.elementFromPoint(r.left+8,r.top+r.height/2)?.closest('.window')?.id==='win-production'
    }''')
    assert win.locator('.floor-period button').evaluate_all('bs=>bs.every(b=>b.offsetHeight<=30&&b.scrollWidth<=b.clientWidth)')
    assert win.locator('.floor-period button').all_inner_texts() == ['Jetzt', '30 Tage', '3 Monate', '1 Jahr']
    click('#win-constraints [data-action="floorPeriod:year"]')
    assert win.evaluate('w=>w.days===360&&w.meterGraph.period===360')
    assert '/ 360' in win.locator('.meter-result .meter-coverage').inner_text()
    instruments(win, 'Stück / Monat')
    click('#win-constraints [data-action="floorPeriod:month"]')
    assert js("document.querySelector('#win-constraints').days===30")
    win.locator('.desk-lines').select_option('1')
    assert not win.locator('.meter-detail').count()
    win = destination('flowTime')
    assert win.evaluate('w=>w.days===90')
    click('#win-flowTime [data-action="floorPeriod:month"]')
    assert win.locator('.desk-lines').input_value() == '1'
    assert win.locator('.meter-map .meter-station').count() >= 7
    instruments(win, 'Tage')

    # A slow shipment may have spent years in storage. Keep every axis digit and hit point visible.
    assert win.evaluate("""w=>{
        const h=w.lineHistory
        w.lineHistory={...h,scale:12500,points:Array(12).fill(12490)}
        drawLineHistory(w)
        const area=w.querySelector('.course'),input=area.querySelector('input')
        const fits=area.querySelector('text').getBBox().x>=0&&
          +area.querySelector('circle').getAttribute('cx')===input.offsetLeft+8
        w.lineHistory=h
        drawLineHistory(w)
        return fits
    }""")

    # Flow time ends at the tree. Each tile opens its own times and shares the longest scale.
    assert win.locator('.desk-interval button').all_inner_texts() == ['30 Tage', '90 Tage']
    assert win.locator('.floor-period button').evaluate_all('bs=>bs.every(b=>b.offsetHeight<=30&&b.scrollWidth<=b.clientWidth)')
    assert win.locator('.meter-note,.diamond,.meter-stock,.floor-strip,.bottleneck').count() == 0
    assert win.evaluate("w=>w.days===30 && !w.querySelector('.flow-time').nextElementSibling")
    click('#win-flowTime .flow-time .meter-station')
    assert win.locator('.stay-details').count() == 1
    click('#win-flowTime [data-action="floorPeriod:quarter"]')
    assert win.evaluate('''w=>{
        const nodes=w.meterGraph.nodes
        const max=Math.max(...nodes.map(n=>n.flow?.time||0))
        const bars=[...w.querySelectorAll('.stay-track')]
        return w.days===90&&max>0&&bars.length===nodes.length&&bars.every(bar=>{
            const i=+bar.closest('.meter-station').dataset.index
            const percent=[...bar.children].reduce((sum,b)=>sum+parseFloat(b.style.width),0)
            return Math.abs(percent-100*(nodes[i].flow?.time||0)/max)<.001
        })
    }''')
    assert not win.locator('.stay-details').count()

    # Long native select options must not add horizontal scrolling to the time tree.
    for language in ('it', 'es', 'de'):
        js("l=>{setLanguage(l);updateUI(true)}", language)
        assert win.locator('.content').evaluate("c=>c.scrollWidth<=c.clientWidth+1")
        assert win.locator('.desk-lines').input_value() == '1'
    win.locator('.desk-lines').select_option('0')
    win = destination('constraints')
    assert win.evaluate('w=>w.days===30')
    assert win.locator('.meter-note').count() == 1
    assert win.locator('.desk-lines').input_value() == '1'

    # The clock in the background counts for both the bottleneck and the station meters.
    js('''()=>{
        panels.replaceChildren()
        const s=startShift(null,0,112350)
        s.purchase=null
        s.autoBuy=s.talks=false
        s.stock[0]=60
        s.feeder.qty=24
        s.presses[0].health=0
        s.presses[0].auto=false
        for(let i=0;i<200;i++) tick(s,.1,false)
        state=deserialize(serialize(s))
        updateUI(true)
        openPanel('constraints')
    }''')
    assert win.evaluate('w=>w.meterGraph.days===20&&w.meterGraph.pace.loss.time===20*secondsPerDay')
    assert win.locator('.bottleneck strong').inner_text() == 'Bodenpresse'

    # Two real delays survive a reload. Only the one limiting the line is red.
    js('''()=>{
        panels.replaceChildren()
        const s=state=startShift(null,1,22)
        arrangeWorkshop(s,2)
        // The cart leads over the full history, the press failure over the last month.
        for(let i=0;i<60*45;i++) tick(s,step/secondsPerDay)
        s.presses[0].auto=false
        s.presses[0].health=0
        for(let i=0;i<60*7;i++) tick(s,step/secondsPerDay)
        state=deserialize(serialize(s))
        updateUI(true)
        openPanel('constraints')
    }''')
    assert win.evaluate('w=>w.meterGraph.nodes.filter(n=>n.hot).length>1')
    assert win.locator('.meter-station.bottleneck').count() == 1
    assert win.locator('.line-pace.bottleneck .diamond').count() == 1
    assert not win.locator('.meter-station:not(.line-pace) .local').count()
    assert anchored()

    # The alarm and Hilde must leave the menu accessible even after jumping to the constraint.
    if page.viewport_size['width'] < 500:
        size = page.viewport_size
        page.set_viewport_size({'width': 568, 'height': 320})
        click('#win-constraints .meter-result button')
        assert anchored()
        assert destination('production').locator('.control-card .meter-map').count() == 1
        page.set_viewport_size(size)

    # A specific press lost time even though the cart sets the pace for the line.
    js("panels.replaceChildren();openStation(state,state.presses[1])")
    link = page.locator('#win-press1 [data-action^="deskCause:"]')
    link.evaluate("a=>{const fold=a.closest('details');if(fold)fold.open=true}")
    _, cause, period, kind, product = link.get_attribute('data-action').split('/')
    assert period == 'month'
    click('#win-press1 [data-action^="deskCause:"]')
    report = page.locator('#win-constraints')
    assert report.evaluate('w=>w.review?.linked') == f'{cause}/{kind}/{product}'
    assert report.evaluate("""w=>{
        const row=w.review.rows[w.review.index]
        const target=meterCause(state,w.meterGraph,row.scene)
        return target&&w.querySelector('.meter-note').dataset.key===target.key
    }""")
    assert report.locator('.bottleneck.line-pace strong').inner_text() == 'Teilewagen'
    click('#win-constraints .meter-result button')
    assert report.locator('.meter-speaker strong').inner_text().startswith('Teilewagen')

    # An older, longer breakdown belongs to the previous product. Hilde opens the current loss.
    js('''()=>{
        panels.replaceChildren()
        const s=state=startShift(null,0,112350)
        s.purchase=null
        s.autoBuy=s.talks=false
        s.stock[0]=60
        s.feeder.qty=24
        s.job.qty=6
        s.presses[1].health=0
        s.presses[1].auto=false
        for(let i=0;i<860&&s.job;i++) {
          if(i===240) s.presses[1].health=100
          tick(s,.1)
        }
        s.skills.push(2)
        s.stock[2]=30
        selectOrder(s,{...marketLot(s,2),qty:6,routeLine:0})
        s.presses[0].health=0
        s.presses[0].auto=false
        for(let i=0;i<75;i++) tick(s,.1)
        updateUI(true)
        openPanel('constraints')
    }''')
    assert win.locator('.bottleneck strong').inner_text() == 'Bodenpresse'
    assert win.evaluate('w=>w.meterGraph.pace.loss.scene.product===2')
    click('#win-constraints .meter-note button:last-child')
    assert js("panels.lastElementChild.id==='win-press0'")

    # A dismissed live explanation must not turn into a shortcut to a different fault.
    prepare_shared_lines(page)
    js("""()=>{
        panels.replaceChildren()
        const s=state
        for(let i=0;i<800;i++) tick(s,.1,false)
        s.presses[0].health=0
        s.presses[0].auto=false
        for(let i=0;i<60;i++) tick(s,.1,false)
        updateUI(true)
        openPanel('constraints')
    }""")
    click('#win-constraints [data-action="floorPeriod:live"]')
    assert report.locator('.meter-speaker strong').inner_text().startswith('Bodenpresse')
    click('#win-constraints .meter-note [data-action="meterPick:hide"]')
    portrait = report.locator('.title [data-action="meterPick:toggle"]')
    assert portrait.is_visible()
    portrait.focus()
    js("""()=>{
        const s=state
        s.presses[0].health=100
        s.presses[0].service=0
        s.presses[1].health=0
        s.presses[1].auto=false
        for(let i=0;i<100;i++) tick(s,.1,false)
        updateUI(true)
    }""")
    assert report.locator('.meter-note').is_hidden() and portrait.is_hidden()
    cause = report.locator('.meter-result [data-action="meterPick:cause"]')
    assert cause.evaluate('b=>document.activeElement===b')
    page.keyboard.press('Space')
    assert js('speed===0')
    assert report.locator('.meter-speaker strong').inner_text().startswith('Deckelpresse')

    # The speech bubble follows the analysis colours when one station has all three types of wait.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(undefined,0,112350)
        arrangeWorkshop(s,0)
        s.time=89.5
        s.month=2
        const prefix=meterLine(s.job)
        const diagram=lineDiagram(s,null,90)
        const press=diagram.nodes.find(n=>n.machine===s.presses[1])
        for(let day=1;day<=problemSecond(s.time);day++) {
            const row=meterDay(s,day)
            row.observed=row[prefix+'ticks']=1
            if(day<=11) row[press.key+':out']=row[diagram.cart.key+':pickup']=1
            else if(day<=41) row[press.key+':empty']=row[press.key+':empty:blank']=1
        }
        s.lineMeters.scenes=[{start:42,end:42,id:press.focus,stage:'feed',cause:'traffic',product:0,
          places:[[press.focus,'cause',press.machine.x,press.machine.y]]}]
        updateUI(true)
    }""")
    win = destination('constraints')
    click('#win-constraints .meter-result button')
    rows = win.locator('.meter-note .meter-loss')
    assert rows.evaluate_all("rows=>rows.map(r=>[r.classList[1],r.querySelector('b').textContent])") == [
        ['in', '15 Tage'], ['local', '0,5 Tage'], ['out', '5,5 Tage']
    ]

    # Hatch the unused capacity with the same two measured stops as the ports.
    assert win.evaluate("""w=>{
        const station=w.querySelector('.meter-station.watched')
        const bar=station.querySelector('.meter-bar')
        return ['in','out'].every(k=>bar.querySelector('i.'+k).offsetWidth>0)&&bar.scrollWidth<=bar.clientWidth+1
    }""")

    # Without a route log the cart can still explain the historical station observations.
    win.evaluate("""w=>{
        const {cart,tables}=w.meterGraph
        for(const {day,values} of state.lineMeters.days) {
            if(day>=10&&day<=22) {
                values[cart.key+':pickup']=1
                for(const table of tables) values[table.key+':empty']=1
            }
            if(day===10||day===11) values[cart.key+':both']=1
            if(day>=23&&day<=28) values[cart.key+':blocked']=1
        }
        updateUI(true)
        const current=w.meterGraph.cart
        w.querySelector('.meter-station[data-index="'+current.at+'"]').scrollIntoView({block:'center'})
        inspectMeter(w,current)
    }""")
    assert rows.evaluate_all("""rows=>rows.map(r=>[r.classList[1],r.querySelector('span').textContent,
        r.querySelector('b').textContent])""") == [
        ['out', 'Deckelpresse wartete auf Abholung', '5,5 Tage'],
        ['local', 'Beide Seiten warteten gleichzeitig', '1 Tag'],
        ['local', 'Packtisch voll', '3 Tage'],
        ['in', 'Packtisch 1 wartete auf den Wagen', '6,5 Tage'],
        ['in', 'Packtisch 2 wartete auf den Wagen', '6,5 Tage'],
    ]
    click('#win-constraints .meter-note button:last-child')
    assert page.locator('#win-cartReport').is_visible()
    assert page.locator('#win-cartReport .desk-lines').input_value() == '0:output'


def check_refill_navigation(page, click):
    page.evaluate("""() => {
        setSpeed(0)
        const s=state=startShift(undefined,0,112350)
        arrangeWorkshop(s,0)
        s.money=8000
        s.autoOrder=s.talks=false
        for(let i=0;i<2;i++) {
            selectOrder(s,{...s.contracts[0],routeLine:0})
            for(const job of lineJobs) {
                Object.assign(s.applicants[0],{job,trait:0})
                if(!hire(s,0)) throw Error(job)
            }
            if(!orderRemodel(s,parallelPlan(s).plan)) throw Error('commission')
            selectOrder(s,{...marketLot(s,0),routeLine:s.lines[i].id})
            for(let j=0;j<500&&(s.remodel||!s.month);j++) tick(s,.1,false)
        }
        state=deserialize(serialize(s))
        panels.replaceChildren()
        setHints('off')
        updateUI(true)
    }""")
    click('#desk-production')
    click('#deskMenu [data-destination=constraints]')
    analysis = page.locator('#win-constraints')
    report = page.locator('#win-cartReport')
    market = page.locator('#win-market')
    line = analysis.locator('.desk-lines')
    assert line.locator('option').evaluate_all('options=>options.map(o=>o.value)') == ['0', '1', '2']

    # Internal replenishment and supplier deliveries use their own standard windows.
    for scope in ('0', '1', '2'):
        line.select_option(scope)
        click('#win-constraints [data-action="floorPeriod:quarter"]')
        click('#win-constraints .meter-station:has(strong:text-is("Nachschub"))')
        assert report.is_visible() and not market.count()
        assert report.locator('.desk-lines').input_value() == scope + ':input:blank'
        assert report.locator('[data-action="floorPeriod:quarter"]').get_attribute('aria-pressed') == 'true'
        click('#win-cartReport [data-action="floorPeriod:month"]')
        assert report.locator('[data-action="floorPeriod:month"]').get_attribute('aria-pressed') == 'true'
        click('#win-cartReport .title [data-action=close]')
        assert analysis.is_visible() and line.input_value() == scope
        assert analysis.locator('[data-action="floorPeriod:quarter"]').get_attribute('aria-pressed') == 'true'

    for label in ('Anlieferung', 'Weißblech'):
        click(f'#win-constraints .meter-station:has(strong:text-is("{label}"))')
        assert market.is_visible() and not report.count()
        click('#win-market .title [data-action=close]')


def check_transport_analysis(page, click, photo, touch):
    js = page.evaluate
    prepare_shared_lines(page)
    js("""() => {
        const s=state
        for(let i=0;i<800;i++) tick(s,.1,false)
        state=deserialize(serialize(s))
        panels.replaceChildren()
        setHints('off')
        updateUI(true)
    }""")
    # Hilde and the tile lead to the same route. The source survives both round trips.
    click('#desk-production')
    click('#deskMenu [data-destination=constraints]')
    tree = page.locator('#win-constraints')
    tree.locator('.desk-lines').select_option('1')
    click('#win-constraints [data-action="floorPeriod:quarter"]')
    tile = tree.locator('.meter-station[data-haul="1:output"]')
    tile.scroll_into_view_if_needed()
    tile.focus()
    if touch:
        origin = page.locator('header [data-panel=bank]')
        point = slide(origin, tile)
        origin.dispatch_event('pointerup', point)
    else:
        page.keyboard.press('Tab')
        page.keyboard.press('Shift+Tab')
    hint = tree.locator('.meter-note .haul-mini-head')
    hint.wait_for(state='visible')
    assert 'Nietbank → Packtisch' in hint.inner_text()
    assert '12 Felder' in tree.locator('.meter-note .change').inner_text()
    assert '1 Wechsel' in tree.locator('.meter-note p').inner_text()
    team = page.locator('#win-cartReport')
    def check_average(panel):
        row = panel.locator('[data-action="haulPath:loaded"]')
        row.scroll_into_view_if_needed()
        if touch:
            start = page.locator('header [data-panel=bank]')
            point = slide(start, row)

            # WebKit can synthesize mouse hover at the last tap after the details expand.
            other = panel.locator('[data-action="haulPath:change"]')
            other.dispatch_event('pointerover', dict(pointerType='mouse'))
        else:
            row.hover()
        tip = page.locator('#route-tip')
        tip.wait_for()
        assert 'Ø 1,2 Tage pro Fahrt' in tip.inner_text()
        if touch:
            start.dispatch_event('pointerup', point)

            # A real mouse over a different row works immediately after release.
            other.hover()
            tip.wait_for()
            assert 'Ø 2,4 Tage pro Fahrt' in tip.inner_text()
            page.mouse.move(1, 1)
        else:
            page.mouse.move(1, 1)
            row.focus()
            tip.wait_for()
            assert 'Ø 1,2 Tage pro Fahrt' in tip.inner_text()
        (row.tap if touch else row.click)()
        assert 'Ø 1,2 Tage pro Fahrt' in panel.locator('.haul-paths').inner_text()

    for origin in ('.meter-note', '.meter-map'):
        click(f'#win-constraints {origin} [data-haul="1:output"]')
        assert team.locator('.desk-lines').input_value() == '1:output'
        assert team.evaluate('w=>w.scope===1&&w.days===90')
        assert team.locator('.change small').inner_text().startswith('Ø 12 Felder')
        if origin == '.meter-note':
            check_average(team)
            click('#win-cartReport .haul-driver')
            click('#win-cart [data-fold=cart-time] summary')
            check_average(page.locator('#win-cart'))
            click('#win-cart .title [data-action=close]')
        click('#win-cartReport .title [data-action=close]')
        assert tree.locator('.desk-lines').input_value() == '1'
    click('#win-constraints .title [data-action=close]')
    click('#desk-production')
    click('#deskMenu [data-destination=cartReport]')
    team = page.locator('#win-cartReport')
    assert team.locator('.haul-packing tbody tr').count() == 2
    supply = team.locator('.haul-supply')
    assert supply.locator('[data-lane="1"]').count()
    assert '12 Stahlblech' in supply.inner_text() and '12 / 12' in supply.inner_text()
    assert team.locator('.haul-driver').count() == 1
    def check_time(panel, days, unit):
        assert panel.evaluate("""(w, [days, unit]) => {
            const report=w.haulCache.report
            const row=w.haulRoute?report.routes.get(w.haulRoute):report.lines.get(w.scope)
            const label=w.querySelector('.haul-base b')?.textContent
            const bar=w.querySelector('.haul-row.loaded em')
            return Math.abs(report.total-days)<.001 && (row?.time ?
              label==='100 % = '+meterNumber(row.time)+' '+unit &&
              (!row.activities.loaded||Math.abs(parseFloat(bar.style.width)-100*row.activities.loaded.time/row.time)<.01)
              : !label&&w.textContent.includes(tr('Noch keine Messung')))
        }""", [days, unit])

    check_time(team, 90, 'Personentage')
    deliveries = team.locator('.haul-output').all_inner_texts()
    team.locator('.desk-lines').select_option('1:output')
    check_time(team, 90, 'Personentage')
    assert team.locator('.loaded small').inner_text().startswith('Ø 6 Felder')
    assert '6 Felder · 1 Fahrt' in team.locator('[data-action="haulPath:loaded"]').get_attribute('aria-description')
    team.locator('.desk-lines').select_option('1:input:blank')
    check_time(team, 90, 'Personentage')
    assert team.locator('.loaded small').inner_text().startswith('Ø 20 Felder')
    team.locator('.desk-lines').select_option('1')
    assert deliveries == team.locator('.haul-output').all_inner_texts()
    click('#win-cartReport [data-action="haulPath:change"]')
    assert team.locator('.haul-paths [data-lane="0"]').count()
    assert team.locator('.haul-paths [data-lane="1"]').count()
    assert team.locator('.meter-note').is_visible()
    assert team.evaluate("""w=>{
        const bar=w.querySelector('.control-anchor em')
        const line=w.haulCache.report.lines.get(1)
        return Math.abs(parseFloat(bar.style.width)-haulChanges(line.activities).time/line.time*100)<.01
    }""")
    photo('transport-routes')

    # A second entry from the bottleneck tree must raise the existing report intact.
    inspect = 'w=>[w.scope,w.days,w.haulDetail,w.querySelector(".content").scrollTop]'
    before = team.evaluate(inspect)
    click('#desk-production')
    click('#deskMenu [data-destination=constraints]')
    page.locator('#win-constraints .desk-lines').select_option('0')
    click('#win-constraints [data-action="floorPeriod:month"]')
    click('#win-constraints .meter-station:has(strong:text-is("Teilewagen"))')
    after = team.evaluate(inspect)
    assert before[:3] == [1, 90, 'change'] == after[:3] and abs(before[3] - after[3]) < 2, (before, after)
    click('#win-cartReport .haul-driver')
    cart = page.locator('#win-cart')
    assert cart.locator('.desk-lines').input_value() == '1'
    assert cart.locator('.haul-supply').inner_text() == supply.inner_text()
    assert team.locator('.title').is_visible()
    assert cart.evaluate('w=>!w.review && w.querySelector(".content").scrollTop===0')
    assert not page.locator('dialog[open]').count()

    # Start with live stock and deliveries. Only a deliberate click opens time and path details.
    def folds():
        return cart.locator('[data-fold^="cart-"]').evaluate_all('els=>els.map(e=>e.open)')

    assert folds() == [True, True, False]
    click('#win-cart [data-fold=cart-time] summary')
    check_time(cart, 90, 'Tage')
    click('#win-cart [data-action="haulPath:change"]')
    assert cart.locator('.haul-paths').inner_text() == team.locator('.haul-paths').inner_text().replace('Personentage', 'Tage')
    click('#win-cart [data-fold=cart-time] summary')
    assert cart.locator('.meter-note').is_hidden()
    assert folds() == [True, True, False]
    click('#win-cart [data-fold=cart-time] summary')
    click('#win-cart .meter-note [data-action="meterPick:hide"]')
    assert cart.locator('.meter-note').is_hidden()
    click('#win-cart [data-fold=cart-time] summary')
    click('#win-cart .title [data-action="meterPick:toggle"]')
    assert cart.locator('.meter-note').is_visible() and folds() == [True, True, True]
    assert cart.evaluate('w=>w.haulDetail') == 'change'
    click('#win-cart .meter-note [data-action="meterPick:hide"]')
    cart.locator('.cart-path').select_option('1:input:blank')
    assert cart.locator('.drum-side .stop').evaluate_all('els=>new Set(els.map(e=>e.offsetHeight)).size') == 1

    # Switching to the supplied machine and back retains both independent selections.
    driver = cart.evaluate('w=>w.cartDriver')
    click('#win-cart .drum-side.out button')
    click(f'#windows > .window:last-child [data-action="inspectCart:{driver}:1:input:blank"]')
    assert cart.locator('.cart-path').input_value() == '1:input:blank'
    assert cart.locator('.desk-lines').input_value() == '1'
    assert folds() == [True, True, True]
    cart.locator('.cart-path').select_option('1:output')

    # The chart reports the actual pickup and delivery buffers for the selected line.
    stock = cart.locator('.stock-head strong')
    assert stock.inner_text() == js("'Jetzt '+state.lines[0].parts+' / 6'")
    click('#win-cart [data-action="stationBuffer:out"]')
    assert stock.inner_text() == js("'Jetzt '+state.lines[0].packed+' / '+bufferLimit(state,'line-1')")
    click('#win-cart [data-fold=cart-buffer] summary')
    click('#win-cart [data-action="floorPeriod:month"]')
    assert folds() == [False, True, True]
    check_time(cart, 30, 'Tage')
    cart.locator('.desk-lines').select_option('0')
    click('#win-cart [data-fold=cart-buffer] summary')
    assert cart.locator('.cart-path').input_value() == '1:output'
    assert stock.inner_text() == js("'Jetzt '+state.lines[0].packed+' / '+bufferLimit(state,'line-1')")
    cart.locator('.cart-path').select_option('0:output')
    assert stock.inner_text() == js("'Jetzt '+state.waiting+' / '+bufferLimit(state,'pack')")
    click('#win-cart [data-action=close]')
    assert js("panels.lastElementChild.dataset.kind==='object'")
    click('#windows > .window:last-child .title [data-action=close]')
    assert team.locator('.desk-lines').input_value() == '1'
    check_time(team, 90, 'Personentage')
    assert team.locator('.haul-paths').is_visible()
    click('#win-cartReport .meter-note [data-action="meterPick:hide"]')
    assert team.locator('.meter-note').is_hidden()
    click('#win-cartReport .title [data-action="meterPick:toggle"]')
    assert team.locator('.meter-note').is_visible()
    assert team.evaluate(inspect)[:3] == [1, 90, 'change']
    click('#win-cartReport .meter-note [data-action="meterPick:hide"]')

    # A second employee gets a personal window, with their own conversation and roster.
    name = js("""() => {
        const s=state
        while(Math.abs(s.time-Math.round(s.time))>1e-6) tick(s,.1,false)
        Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
        if(!hire(s,0)) throw Error('hire')
        for(let i=0;i<20;i++) tick(s,.1,false)
        updateUI(true)
        return s.workers.at(-1).name
    }""")
    click('#win-cartReport .haul-driver + .haul-driver')
    assert name in cart.locator('.haul-person').inner_text()
    assert folds() == [True, True, False]
    driver = cart.evaluate('w=>w.cartDriver')
    assert cart.locator('.cart-assignment > div > b').inner_text() == 'Einsatz'
    click(f'#win-cart .cart-assignment [data-action="staffScope:{driver}"]')
    editor = page.locator('#win-staffScope')
    assert editor.evaluate('w=>w.draft.serial') == driver and name in editor.locator('.shift-head').inner_text()
    assert cart.locator('.title').evaluate("""el=>{
        const {x,y,width,height}=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(x+width/2,y+height/2))
    }""")
    wide_text = None
    if page.viewport_size['width'] < 480:
        wide_text = page.add_style_tag(content='#win-staffScope .content * {letter-spacing:1.5px !important}')
    click('#win-staffScope [data-action="staffMode:lines"]')
    click('#win-staffScope .staff-lanes input[value="1"]')
    assert editor.evaluate('w=>[w.draft.mode,w.draft.ids]') == ['lines', [1]]
    click('#win-cart .title > span')
    click(f'#win-cart .cart-assignment [data-action="staffScope:{driver}"]')
    assert editor.evaluate('w=>[w.draft.mode,w.draft.ids]') == ['lines', [1]]
    if wide_text:
        wide_text.evaluate('style=>style.remove()')
    click('#win-staffScope .title [data-action=close]')
    assert cart.locator('.desk-lines').input_value() == '1'
    assert folds() == [True, True, False]
    click('#win-cart [data-fold=cart-time] summary')
    check_time(cart, 2, 'Tage')
    assert not cart.locator('.floor-report,.station-tabs,[data-action="floorPeriod:live"]').count()
    assert cart.locator(f'.cart-assignment [data-action="staffScope:{driver}"]').is_visible()
    click('#win-cart [data-action^="stationTalk:"]')
    assert name in page.locator('#win-workerTalk').inner_text()
    click('#win-workerTalk [data-action=close]')
    click('#win-cart [data-action=close]')

    # When a hidden observation expires, focus goes to the visible title control.
    viewport = page.viewport_size
    page.set_viewport_size({'width': 320, 'height': viewport['height']})
    portrait = team.locator('.title [data-action="meterPick:toggle"]')
    options = team.locator('.title [data-action=windowOptions]')
    options.wait_for(state='visible')
    assert options.get_attribute('aria-expanded') == 'false'
    portrait.focus()
    js("""()=>{
        setSpeed(0)
        state.lineMeters.days.forEach(r=>r.day-=92*secondsPerDay)
        state.revision++
        updateUI(true)
    }""")
    assert not portrait.count() and options.evaluate('b=>document.activeElement===b')
    page.keyboard.press('Space')
    assert options.get_attribute('aria-expanded') == 'true' and js('speed') == 0
    page.keyboard.press('Escape')
    page.set_viewport_size(viewport)
    click('#win-cartReport [data-action=close]')
    click('#win-constraints [data-action=close]')

    # A previous station's retrospective must never replace a driver's operating window.
    js("openPanel('press1'); changeFloorPeriod(state, panels.lastElementChild, 'month')")
    js("openPanel('cart')")
    assert cart.evaluate('w=>!w.review && w.days===30 && !!w.querySelector(".cart-way")')
    click('#win-cart .title [data-action=close]')
    assert js("panels.lastElementChild.id==='win-press1' && panels.lastElementChild.review.days===30")
    click('#win-press1 .title [data-action=close]')

    # An independently opened station must not choose the first floater for a shared route.
    js("openStationRun(state,state.presses[0])")
    press = page.locator('#win-press0')
    tile = '#win-press0 .out button'
    click(tile)
    picker = press.locator('.station-carts')
    assert picker.is_visible() and picker.locator('.driver-rows button').count() == 2
    assert picker.evaluate("""p=>{
        const buttons=[...p.querySelectorAll('.driver-rows button')]
        const active=state.workers.filter(w=>shiftTrade(w)==='Transport'&&cartLeg(state,w)==='0:output')
        return buttons.filter(b=>b.classList.contains('on-route')).length===active.length&&
          buttons.slice(0,active.length).every(b=>active.some(w=>b.dataset.action==='inspectCart:'+w.serial+':0:output'))
    }""")
    photo('transport-picker')
    other = js('state.workers.at(-1).serial')
    click(f'#win-press0 [data-action="inspectCart:{other}:0:output"]')
    assert cart.evaluate('w=>w.cartDriver') == other
    assert cart.locator('.cart-path').input_value() == '0:output'
    assert not picker.count()
    assert press.is_visible()

    # The driver's live header is independent of the inspected stock chart.
    live = cart.locator('.haul-now').all_inner_texts()
    cart.locator('.cart-path').select_option('1:input:blank')
    assert cart.locator('.haul-now').all_inner_texts() == live
    click('#win-cart .drum-side.out button')
    station = '#windows > .window:last-child .station-fleet'
    click(station)
    assert page.locator('.station-carts .driver-rows button').count() == 2
    click('.station-carts .pop-title button')

    # A packing-only assignment cannot fill an empty machine supply route.
    js("""() => {
        const team=state.workers.filter(w=>shiftTrade(w)==='Transport')
        for(const w of team) {
            if(!assignScope(state,w,{lines:[1],paths:{1:['output']}})) throw Error('scope')
        }
        for(let i=0;i<500&&team.some(w=>w.pendingScope);i++) tick(state,.1,false)
        if(team.some(w=>w.pendingScope)) throw Error('pending')
        updateUI(true)
    }""")
    assert page.locator(station).get_attribute('data-action') == 'staffFor:Transport'
    click(station)
    assert page.locator('#win-staffing').evaluate('w=>w.trade') == 'Transport'
    click('#win-staffing .title [data-action=close]')

    # The press may have been stowed behind the supply station. Reopen it before reading its tile.
    js('openStationRun(state,state.presses[0])')
    assert page.locator(tile).is_visible()
    assert page.locator(tile).get_attribute('data-action') == 'staffFor:Transport'
    click(tile)
    assert page.locator('#win-staffing').evaluate('w=>w.trade') == 'Transport'
    js('panels.replaceChildren()')


    # A compatible finished kit takes precedence over loose parts on the same route.
    js("""() => {
        const s=state=startShift(undefined,0,112350)
        arrangeWorkshop(s,0)
        s.talks=s.network.buyParts=s.autoOrder=s.autoBuy=false
        s.purchase=null
        s.smoking='Verbot'
        s.skills.push(9,10)
        s.product=10
        s.job={...s.contracts[10],qty:12}
        s.stock[10]=0
        s.feeder={product:10,qty:0}
        s.components={9:12}
        s.network.parts={}
        updateUI(true)
    }""")
    click('#desk-production')
    click('#deskMenu [data-destination=cartReport]')
    click('#win-cartReport .haul-driver')
    route = cart.locator('.cart-path')
    assert route.input_value() == '0:output'
    route.focus()
    page.keyboard.down('ArrowUp')
    assert not js("keys.has('ArrowUp')")
    page.keyboard.up('ArrowUp')
    assert route.input_value() == '0:input:plane'
    pickup = cart.locator('.drum-side.in .station-stock')
    assert pickup.inner_text().split() == ['Schnittholz', '12']
    assert stock.inner_text() == 'Jetzt 12'
    assert js("""() => {
        const s=state
        for(let i=0;i<500;i++) {
            s.time+=.1
            advanceStaff(s,.1)
            const b=inputLoad(s,0,'plane')
            if(readyQty(b)) {
                updateUI(true)
                return [b.type,b.product,readyQty(b)]
            }
        }
    }""") == [None, 9, 12]
    assert stock.inner_text() == 'Jetzt 0'
    assert cart.locator('.drum-side.out .station-stock').inner_text().split()[0] == 'Schnittholz'
    route.press('ArrowDown')
    assert route.input_value() == '0:output'
    js('panels.replaceChildren()')


def check_carts(page, photo):
    js = page.evaluate
    js("panels.replaceChildren(); setLanguage('de'); setHints('off')")
    for dedicated in (False, True):
        prepare_shared_lines(page)
        if dedicated:
            assert js("Object.assign(state.applicants[0],{job:'Transport',trait:0}); !!hire(state,0)")

        # Follow actual trips at the corner, then back to the main workshop or the next side pickup.
        for stage, zoom in [('empty', 1.4), ('loaded', 2.4), ('turn', 2.1), ('back', 1.7)]:
            result = js("""([stage,zoom])=>{
              const s=state,l=s.lines[0]
              let w,a,found=false
              for(let i=0;i<2400;i++){
                tick(s,.1,false)
                w=s.workers.find(p=>p.serial===l.crew[2])
                a=w?.agent
                if(!a?.frac||!personalCart(w)) continue
                found=stage==='empty'&&!l.transit&&a.cartBack||stage==='loaded'&&l.transit&&!a.cartBack||
                   stage==='turn'&&l.transit&&a.cartBack||stage==='back'&&!l.transit
                if(found) break
              }
              if(!found) throw Error('missing trip: '+stage)
              const [x,y]=staffPoint(s,w)
              focusMap(...iso(x,y,.8),zoom,false)
              const draw=partsCart,seen=[]
              partsCart=(plant,driver,load,...args)=>{
                if(plant===s&&driver===a) seen.push([load?.product??null,load?.transit||0,driver.face,args[2]])
                return draw(plant,driver,load,...args)
              }
              try {render(s)} finally {partsCart=draw}
              const hit=hits.find(h=>h.id==='worker:'+s.workers.indexOf(w))
              const main=hits.some(h=>h.id==='cart')
              if(!hit?.detail.includes('Teilewagen')) throw Error('missing cart hover: '+hit?.detail)
              if(l.transit&&!hit.detail.includes(l.transit+' × Werkzeugkästen')) throw Error(hit.detail)
              if(w.post===2&&l.transit&&!cartWindow(s,{cartDriver:w.serial}).includes('Aktueller Weg · Nietbank → Packtisch'))
                throw Error('missing trip in the cart window')
              return [seen, l.transit||0, a.dx-a.dy, a.dx+a.dy<0, main, w.serial]
            }""", [stage, zoom])
            seen, qty, face, back, main, driver = result
            assert (qty > 0) == (stage in ('loaded', 'turn')), result
            assert seen == [[1 if qty else None, qty, face, back]], result
            assert (driver != 2) == dedicated, result
            if not dedicated:
                assert not main, result
            photo(f'cart-{"own" if dedicated else "shared"}-{stage}')


def check_restock(page, click):
    # A can reservation is ahead of the next toolbox lot. Only the current 18 frames are on the road.
    prepare_shared_lines(page)
    js = page.evaluate
    js("""()=>{
        panels.replaceChildren()
        const s=state
        s.stock[1]=18
        s.guidance??=newGuidance()
        s.guidance.buyingIntroduced=true
        selectOrder(s,{...marketLot(s,1),qty:60,routeLine:s.lines[0].id})
        updateUI(true)
    }""")
    assert js("!state.autoBuy && pendingPart(state,'join')===18 && state.orderQueue[0].product===0")
    click('#deals [data-deal=purchase]')
    click('#supplySettings')
    click('#win-market [data-action=autoBuy]')
    click('#win-market .title [data-action=close]')
    assert js("state.autoBuy && pendingPart(state,'join')===18 && !state.purchase.qty")

    # Reload with a cart in transit. One later truck must bring both inputs before the line changes lots.
    trip = js("""()=>{
        const s=state,l=s.lines[0]
        for(let i=0;i<6000;i++){
            tick(s,step/secondsPerDay)
            const bin=inputLoad(s,l.id,'blank')
            if(!bin?.carrying) continue
            const w=s.workers.find(w=>w.serial===bin.worker)
            state=deserialize(serialize(s))
            return [shiftTrade(w),personalCart(w),bin.carrying,l.lotId]
        }
    }""")
    assert trip and trip[:3] == ['Transport', True, 12], trip
    assert js("""lot=>{
        const s=state,l=s.lines[0]
        for(let i=0;i<12000&&l.lotId===lot;i++){
            tick(s,step/secondsPerDay)
            if(blankTruck(s,1)) return l.lotId===lot&&l.remaining>0&&s.purchase.qty===60&&
                pendingPart(s,'join')===60&&s.purchase.automatic
        }
        return false
    }""", trip[3])


def check(engine, width, touch):
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': width, 'height': 820}, has_touch=touch, locale='de-DE')
        page.on('pageerror', lambda e: (errors.append(str(e)), print(e.stack)))
        page.set_default_timeout(4500)
        page.goto((dist / 'Factory.html').as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate

        def click(selector):
            button = page.locator(selector).first
            (button.tap if touch else button.click)()

        def photo(name):
            page.screenshot(path=dist / f'shared-{width}-{name}.png')

        def open_orders(side):
            prepare_shared_lines(page, side=side)
            js("""() => {
              state=deserialize(serialize(state))
              panels.replaceChildren()
              updateUI(true)
              openPanel('order')
            }""")

        # A second tin press enables a real choice, including the busy main workshop.
        book = page.locator('#win-order')
        open_orders(2)
        assert js('lineChoices(state,state.orderQueue[0]).map(q=>q.id).sort()') == [0, 1]

        # The queued lot can start on H while its predecessor is still being loaded.
        cards = book.locator('#orderRows article')
        assert cards.locator('.order-terms .lane-tag').all_inner_texts() == ['H', 'H', '1']
        assert cards.evaluate_all('rows=>rows.map(r=>r.entry.order.lotId)') == js('[state.job.lotId,state.orderQueue[0].lotId,state.lines[0].lotId]')
        assert cards.locator('.race-track:visible').count() == 3
        assert not book.locator('.order-plan').count()
        before = js('serialize(state)')
        click('[data-queue=queued]')
        assert cards.count() == 1 and cards.locator('.queue-warning').is_visible()
        assert not book.locator('.order-slip i:visible').count()
        click('.order-disclosure')
        assert cards.locator('.order-detail').is_visible()
        change = cards.locator('[data-action^="chooseLane:"]')
        assert 'Linie wechseln' in change.inner_text()

        # A wider fallback face can wrap the line switch. Keep both controls separately tappable.
        for spacing in (0, 2):
            style = page.add_style_tag(content=f'.order-routing button {{ letter-spacing:{spacing}px }}')
            left, right, height, target, fits = change.evaluate("""button=>{
                const arrow=button.closest('article').querySelector('.order-disclosure').getBoundingClientRect()
                const box=button.getBoundingClientRect()
                return [box.left,arrow.right,box.height,arrow.height,button.scrollWidth<=button.clientWidth+1]
            }""")
            assert left >= right - 1 and height <= target + 1 and fits, (spacing, left, right, height, target, fits)
            style.evaluate('el=>el.remove()')
        click('.order-routing [data-action^="chooseLane:"]')
        click('[data-action="laneChoice:0"]')
        assert page.locator('#win-lineOrder .plan-result').count() == 2
        assert 'Vorschau · Hauptlinie' in page.locator('#win-lineOrder .plan-result').last.inner_text()
        assert page.locator('#win-lineOrder .plan-lot.picked').get_attribute('data-show-lot') == str(js('state.orderQueue[0].lotId'))
        photo('line-comparison')
        click('[data-action="cancelStaff"]')
        assert book.locator('.queue-warning').is_visible()
        assert cards.locator('.order-detail').is_visible()
        assert js('serialize(state)') == before
        click('.order-routing [data-action^="chooseLane:"]')
        click('[data-action="laneChoice:0"]')
        click('[data-action="reserveLane"]')
        assert js('state.orderQueue[0].routeLine===0')
        click('[data-queue=all]')
        assert book.locator('.order-terms .lane-tag').all_inner_texts() == ['H', 'H', '1']

        # A new contract can reuse the physical line, but not the previous product's picture.
        pictures = book.locator('.order-slip img')
        main = pictures.first.get_attribute('src')
        assert pictures.last.get_attribute('src') != main
        js('state.lines[0].product=0;lineMachine(state,1).tooling=0;updateUI(true)')
        assert pictures.last.get_attribute('src') == main

        # A real vacancy opens the affected line without changing the staffing decision.
        js("state.lines[0].crew[2]=null;updateUI(true)")
        before = js('serialize(state)')
        click('[data-action="orderLine:1"]')
        assert page.locator('#win-production .desk-lines').input_value() == '1'
        assert 'Personal fehlt · Transport' in page.locator('#win-production .desk-staff').inner_text()
        assert page.locator('#win-production [data-action="staffFor:Transport"]').is_visible()
        click('#win-production .title [data-action=close]')
        assert book.is_visible() and js('serialize(state)') == before

        # Automatic dispatch is a deliberate release. A removed line invalidates its open preview.
        click('.order-routing [data-action^="chooseLane:"]')
        click('[data-action="laneChoice:auto"]')
        click('[data-action="reserveLane"]')
        assert js('state.orderQueue[0].routeLine==null')

        # On touch only the front window refreshes. Read each translation before opening the preview.
        titles = []
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            js('code=>{languageChoice=code;updateLanguage()}', code)
            title = cards.first.locator('.order-disclosure').get_attribute('aria-label').split(' · ')[0]
            assert title == js("tr('Details')"), (code, title)
            titles.append(title)
            terms = book.locator('.order-terms small').nth(1).text_content()
            assert js("tr('Umsatz')") in terms and js("tr('Marge')") in terms, (code, terms)
            assert book.locator('.content').evaluate("el=>el.scrollWidth<=el.clientWidth+1"), code
            click('.order-routing [data-action^="chooseLane:"]')
            preview = page.locator('#win-lineOrder')
            assert preview.locator('.content').evaluate("el=>el.scrollWidth<=el.clientWidth+1"), code
            click('[data-action="cancelStaff"]')
        assert titles == ['Details', 'Détails', 'Dettagli', 'Detalles', '詳細', '详情', 'Details'], titles

        click('.order-routing [data-action^="chooseLane:"]')
        click('[data-action="laneChoice:1"]')
        js('retireLine(state,1);updateUI(true)')
        assert page.locator('[data-action="reserveLane"]').is_disabled()
        click('[data-action="cancelStaff"]')
        assert not book.locator('[data-action^="chooseLane:"]').count()
        assert js('state.orderQueue[0].routeLine==null')

        # Forecast the release after the last unit is packed, before the shipment leaves.
        open_orders(2)
        js("""()=>{
            const s=state,l=s.lines[0]
            s.month=48
            s.time=s.month*MONTH
            // Both active lots and the successor have enough stock for the dates being compared.
            s.stock[0]=145
            s.job.due=48
            Object.assign(l,{product:0,remaining:1,qty:60,done:59,hauled:54,truckReady:54,due:48,spot:false,state:'Läuft'})
            delete l.setup
            lineMachine(s,1).tooling=0
            s.floorLog={count:13,at:problemSecond(s.time),staff:{},machines:{},buffers:{},
                        rates:{1:{product:0,total:59,points:Array(12).fill(2)}}}
            Object.assign(s.orderQueue[0],{qty:24,due:48,spot:false,routeLine:1})
            updateUI(true)
        }""")
        assert js("$('#counter').deal.lots[1].race.load===1453")
        assert js("$('#counter').deal.lots.at(-1).race.start===1440")

        # A signed release at the next month aligns the two dates. Both buttons must stay usable.
        js("""()=>{
            state.time=state.month*MONTH+17
            state.floorLog.at=problemSecond(state.time)
            state.orderQueue[0].release=state.month+1
            updateUI(true)
        }""")
        assert js("$('#counter').deal.lots[1].race.load===1470 && $('#counter').deal.lots.at(-1).race.start===1470")
        lane = cards.nth(1)
        photo('handover')
        for card in (lane, cards.last):
            target = card.locator('.order-disclosure')
            target.evaluate("el=>el.scrollIntoView({block:'center'})")
            assert target.evaluate("""el=>{
                const r=el.getBoundingClientRect()
                return r.width>=40 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
            }""")
            (target.tap if touch else target.click)()
            assert card.locator('.order-detail').is_visible()
            assert cards.locator('.order-detail:visible').count() == 1

        # A retired line still owns its load, but cannot take a new contract.
        js("""()=>{
            state.freight=[{...state.orderQueue[0],line:4,qty:57,hauled:3,elapsed:0,lotId:99}]
            updateUI(true)
        }""")
        assert cards.locator('.order-terms .lane-tag').all_inner_texts() == ['H', '1', '1', '4']
        click('article[data-stage=pickup] .order-disclosure')
        assert cards.last.evaluate('row=>row.entry.order.lotId===99')
        assert cards.last.locator('.order-detail').is_visible()
        click('.order-routing [data-action^="chooseLane:"]')
        assert not page.locator('[data-action="laneChoice:4"]').count()
        click('[data-action="cancelStaff"]')

        # Deadlines sit above undated tickets and merchandise, without intercepting real clicks.
        js("state.lines[0].state='Ausgabe voll';delete state.floorLog;updateUI(true)")
        assert lane.locator('.load-race.unknown .race-flag').is_visible()
        assert not lane.locator('.race-load').count()
        click('.order-routing [data-action^="chooseLane:"]')
        preview_lane = page.locator('#win-lineOrder .plan-lane').nth(1)
        assert preview_lane.locator('.plan-pending').is_visible()
        marker = preview_lane.locator('.plan-flag').first
        marker.scroll_into_view_if_needed()
        assert marker.evaluate("""el=>{
            const r=el.getBoundingClientRect()
            if(getComputedStyle(el).pointerEvents!=='none') return false
            el.style.pointerEvents='auto'
            const hit=document.elementFromPoint(r.x+1,r.y+r.height/2)
            el.style.pointerEvents=''
            return hit===el
        }""")
        photo('deadline')
        click('[data-action=cancelStaff]')

        open_orders(1)
        assert js('orderEntries(state).map(e=>[e.stage,e.order.product])') == [
            ['active', 0], ['active', 1], ['queued', 0]]
        # A vacancy on a station still opens the usual applicant or recruitment action.
        assert js("""staffingAction(state,'Transport').includes('data-action')""")
        photo('orders')

        # The active toolbox line cannot take tins. The badge alone shows the only route.
        assert js('lineChoices(state,state.orderQueue[0]).map(q=>q.id)') == [0]
        assert not book.locator('[data-action^="chooseLane:"]').count()
        assert book.locator('.order-terms .lane-tag').all_inner_texts() == ['H', 'H', '1']
        assert not book.locator('[data-action^="orderLine:"]').count()
        assert js('assignOrderLine(state,state.orderQueue[0],0)')

        # The order book reports the wait. The matching line in production opens the roster.
        roster = ':is([data-action="panel:staffing"],[data-action^="staffFor:"])'
        assert not page.locator('#win-order ' + roster).count()
        waiting = 'Wartet auf ' + js('state.workers[0].name')
        assert waiting in cards.last.locator('.order-routing').inner_text()
        click('#desk-production')
        click('[data-destination=production]')
        assert page.locator('#win-production .control-card .meter-map').is_visible()

        # Updating the live pack buffer must preserve the open line selector.
        lines = page.locator('#win-production .desk-lines')
        refresh = lines.evaluate("""select => {
          const win = select.closest('.window')
          const options = [...select.options]
          const old = win.lastText
          select.focus()
          state.waiting++
          updateUI(true)
          return [win.lastText !== old, document.activeElement === select,
            options.every((option, i) => select.options[i] === option)]
        }""")
        assert refresh == [True, True, True], refresh
        for key, code in (('ArrowDown', 'ArrowDown'), (' ', 'Space'), ('Escape', 'Escape')):
            assert lines.evaluate("""(select, [key, code]) =>
              select.dispatchEvent(new KeyboardEvent('keydown', {key, code, bubbles: true, cancelable: true}))
            """, [key, code])
        assert lines.evaluate("""select => {
          select.blur()
          const win = select.closest('.window')
          const old = win.lastText
          state.waiting--
          updateUI(true)
          return win.lastText !== old && select.isConnected
        }""")
        lines.select_option('1')
        assert lines.input_value() == '1'
        assert lines.locator('option[value="-1"]').count() == 0

        # The two line-specific staffing links are available on their respective lines.
        cards = page.locator('#win-production')
        assert waiting in cards.locator('.desk-staff').inner_text()
        lines.select_option('0')
        assert cards.locator(roster).count() == 1
        click('#win-production .desk-staff [data-action="panel:staffing"]')
        click('#win-staffing .title [data-action=close]')
        assert lines.input_value() == '0'
        lines.select_option('1')
        assert cards.locator(roster).count() == 1 and waiting in cards.locator('.desk-staff').inner_text()
        assert cards.locator('.desk-staff button').evaluate("""button => {
          const label = document.createRange()
          label.selectNodeContents(button)
          return label.getClientRects().length === 1 && button.scrollWidth <= button.clientWidth
        }""")
        photo('production')
        click('#win-production .desk-staff [data-action="staffFor:Fertigung"]')
        assert page.locator('#win-staffing [data-action="staffTrade:0"]').get_attribute('aria-pressed') == 'true'
        assert lines.input_value() == '1'
        assert js('state.orderQueue[0].routeLine===0 && state.workers.every(w=>!w.assignment)')
        click('[data-action="staffTrade:2"]')
        photo('roster')
        click('[data-action="staffScope:2"]')
        click('[data-action="staffMode:lines"]')
        click('.lane-grid input[value="1"]')
        if not touch:
            page.locator('.lane-grid input[value="1"]').hover()
        assert js('lanePreview?.markers[0].id===1')
        page.wait_for_function('lanePreview && !sceneDirty', timeout=5000)
        assert js("""()=>{
            const before=JSON.stringify(cameraPosition())
            const target=lanePreview.target,worker=workerBySerial(state,2),name=worker.name
            worker.name=name+' Jr.'
            updateUI(true)
            worker.name=name
            updateUI(true)
            render(state)
            if(lanePreview?.target!==target||!target.isConnected) return false
            const {a,b}=lanePreview.markers[0]
            return before===JSON.stringify(cameraPosition())&&[a,b].every(([u,v])=>projectedInView(u,v,0))
        }""")
        photo('picker')
        all_routes = page.locator('[data-staff-all="1"]')
        paths = page.locator('[data-staff-path="1"]')
        assert all_routes.is_checked() and not paths.count()

        # A checkbox can start an inspection without toggling or changing the draft.
        bank = page.locator('header [data-panel=bank]')
        point = slide(all_routes, bank)
        assert bank.get_attribute('aria-describedby') == 'buttonHelp'
        all_routes.dispatch_event('pointercancel', point)
        assert page.locator('#buttonHelp').is_hidden() and all_routes.is_checked() and not paths.count()
        if touch:
            # The same gesture must scroll when it starts in a shorter, overflowing editor.
            page.set_viewport_size({'width': width, 'height': 680})
            assert all_routes.evaluate("el=>{const box=el.closest('.content');return box.scrollHeight>box.clientHeight}")
            point = slide(all_routes, bank)
            assert bank.get_attribute('aria-describedby') is None
            all_routes.dispatch_event('pointercancel', point)
            assert all_routes.is_checked() and not paths.count()
            page.set_viewport_size({'width': width, 'height': 820})
        click('[data-staff-all="1"]')
        assert not all_routes.is_checked()
        assert {box.get_attribute('value') for box in paths.all()} == {'input:blank', 'input:join', 'output'}
        assert 'Nietbank → Packtisch' in page.locator('.staff-ways').inner_text()
        assert all(box.is_checked() for box in paths.all())
        for key in ('input:blank', 'input:join'):
            click(f'[data-staff-path="1"][value="{key}"]')
        photo('preview')
        assert not js('state.workers[2].assignment')
        click('[data-action="applyStaff"]')
        assert js('''() => {
          const scope=state.workers[2].assignment||state.workers[2].pendingScope
          return scope.lines.join()==="1"&&scope.paths[1].join()==="output"
        }''')
        click('[data-action="staffScope:2"]')
        assert not all_routes.is_checked()
        assert [box.get_attribute('value') for box in paths.all() if box.is_checked()] == ['output']
        click('[data-action="staffMode:all"]')
        assert page.locator('.staffScope .shift-head .lane-tag').count() == 0
        assert page.locator('.staffScope .shift-every .lane-tag').all_inner_texts() == ['H', '1']
        badge = page.locator('.staffScope .shift-every [data-lanes="1"]')
        if touch:
            badge.tap()
        else:
            badge.hover()
        assert 'Linie 1 · Werkzeugkästen' in page.locator('#route-tip').inner_text(timeout=3000)
        click('[data-action="applyStaff"]')
        assert js('!state.workers[2].assignment&&!state.workers[2].pendingScope')
        # A fixed list of all current lines remains a draft when switching modes.
        click('[data-action="staffScope:2"]')
        click('[data-action="staffMode:lines"]')
        assert page.locator('.staffScope [data-action="applyStaff"]').is_disabled()
        click('.lane-grid input[value="0"]')
        click('.lane-grid input[value="1"]')
        assert page.locator('.lane-grid input:checked').count() == 2
        click('[data-action="staffMode:all"]')
        click('[data-action="staffMode:lines"]')
        assert page.locator('.lane-grid input:checked').count() == 2
        click('[data-action="cancelStaff"]')
        assert js('!state.workers[2].assignment&&!state.workers[2].pendingScope')
        click('#win-staffing .title [data-action=close]')
        assert lines.input_value() == '1'
        assert cards.count() == 1 and cards.first.is_visible()
        photo('return')

        # Reach the same editor in the normal staff file and transfer Karl without retraining him.
        js("""() => {
          panels.replaceChildren()
          plantAt(state,1).owned=true
          personIndex=2
          openPanel('worker')
        }""")
        click('.worker [data-action="staffScope:2"]')
        click('[data-action="staffMode:product"]')
        click('[data-action="lanePopup"]')
        assert page.locator('[data-action="staffProduct:1"] img').count() == 1
        assert page.locator('[data-action="staffProduct:1"] [data-lane="1"]').count() == 1
        click('[data-action="staffProduct:1"]')
        click('[data-action="applyStaff"]')
        assert js('(state.workers[2].assignment||state.workers[2].pendingScope).product===1')
        click('.worker [data-action="staffTransfer:2"]')
        assert page.locator('.staffTransfer .shift-warning .lane-tag').all_inner_texts() == ['H', '1']
        photo('transfer')
        click('[data-action="applyStaff"]')
        assert js('state.workers[2].plantId===1||state.workers[2].pendingPlant===1')

        # The localized, keyboard-operable selector still fits the narrowest viewport.
        labels = set()
        for code in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
            js("""code => {
              setLanguage(code)
              panels.replaceChildren()
              openStaffDraft(state,'staffScope',state.workers[3])
            }""", code)
            labels.add(page.locator('[data-action="staffMode:all"]').inner_text())
            click('[data-action="staffMode:lines"]')
            click('.lane-grid input[value="1"]')
            assert js("""[...document.querySelectorAll('.staff-lanes,.staff-route,.shift-modes')].every(el=>el.scrollWidth<=el.clientWidth+1)"""), code
            assert js('laneTags([0,1,2,3,4,5]).endsWith("<b>+3</b>")')
        assert len(labels) >= 6, labels
        check_meter(page, click)
        check_transport_analysis(page, click, photo, touch)
        check_carts(page, photo)

        # The second cart belongs to the new hire. Select it from the existing machine window.
        js('''() => {
            setLanguage('de')
            panels.replaceChildren()
            const s=state=startShift(undefined,0,112350)
            arrangeWorkshop(s,0)
            s.talks=false
            Object.assign(s.applicants[0],{job:'Transport',name:'Rita Brandt',trait:0})
            if(!hire(s,0)) throw Error('hire')
            for(let i=0;i<800&&!(s.cart.load&&s.cart.transit);i++) tick(s,.1,false)
            if(!s.cart.load||!s.cart.transit) throw Error('no parallel loads')
            state=deserialize(serialize(s))
            openStation(state,state.presses[0])
            updateUI(true)
        }''')
        click('[data-action="stationTab:staff"]')
        click('[data-action="stationCrew:Transport"]')
        drivers = page.locator('.driver-rows button')
        assert drivers.count() == 2
        loads = js('lineDrivers(state).map(w=>driverLoad(state,w))')
        meters = page.locator('.driver-load')
        assert meters.all_text_contents() == [f'{n} / 6 Paar' for n in loads], (meters.all_inner_texts(), loads)
        assert [meters.nth(i).locator('i.full').count() for i in range(2)] == loads
        click('.driver-rows button:nth-child(2)')
        assert 'Rita Brandt' in page.locator('.station-person').inner_text()
        assert 'true' == drivers.last.get_attribute('aria-pressed')
        photo('transport-team')

        # One driver carries shells to the welder while another feeds frames to the press.
        loads = js('''() => {
            panels.replaceChildren()
            const s=state=startShift(undefined,1,112350)
            arrangeWorkshop(s,0)
            s.talks=s.network.buyParts=s.autoOrder=false
            Object.assign(s.applicants[0],{job:'Transport',name:'Rita Brandt',trait:0})
            if(!hire(s,0)) throw Error('hire')
            // The first two trips can also include the raw sheet for the stamping press.
            const bothParts=()=>['stamp','join'].every(type=>s.partLoads.some(b=>b.type===type&&b.carrying))
            for(let i=0;i<3200&&!bothParts();i++) tick(s,.1,false)
            const saved=state=deserialize(serialize(s))
            const team=lineDrivers(saved)
            const loads=team.map(w=>partTrip(saved,w))
            if(loads.some(b=>!b?.carrying)||new Set(loads.map(b=>b.type)).size!==2) throw Error('missing loads')
            focusMap(...iso(3,3,.8),1.6,false)
            render(saved)
            for(const w of team) {
              const hit=hits.find(h=>h.id==='worker:'+saved.workers.indexOf(w))
              if(!hit?.detail.includes('Teilewagen')||!hit.detail.includes(partLabel(partTrip(saved,w))))
                throw Error('incomplete trip hover: '+hit?.detail)
            }
            openStation(saved,saved.presses[0])
            updateUI(true)
            return loads.map(b=>b.carrying)
        }''')
        click('[data-action="stationTab:staff"]')
        click('[data-action="stationCrew:Transport"]')
        assert drivers.count() == 2
        assert meters.all_text_contents() == [f'{n} / 12' for n in loads], meters.all_text_contents()
        assert [meters.nth(i).locator('i.full').count() for i in range(2)] == loads
        trips = ' '.join(drivers.all_inner_texts())
        assert 'Gehäuse' in trips and 'Schweißrahmen' in trips, trips
        assert js('[...document.querySelectorAll(".driver-rows button")].every(el=>el.scrollWidth<=el.clientWidth+1)')
        photo('parts-team')
        # A frame on the side line must lead to the toolbox order, even while the home line makes cans.
        js("""()=>{
          panels.replaceChildren()
          const s=state=startShift(undefined,0,112350)
          arrangeWorkshop(s,0)
          s.skills.push(1)
          s.money=8000
          s.talks=s.network.buyParts=false
          s.stock[1]=100
          for(const job of lineJobs) {
            Object.assign(s.applicants[0],{job,trait:0})
            if(!hire(s,0)) throw Error(job)
          }
          if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('commission')
          for(let i=0;i<220&&s.lines[0].buildUntil>s.time;i++) tick(s,.1,false)
          selectOrder(s,{...marketLot(s,1),qty:18,routeLine:s.lines[0].id})
          for(let i=0;i<40;i++) tick(s,.1,false)
          openStation(s,lineMachine(s,s.lines[0].id))
          updateUI(true)
        }""")
        click('.station-flow .in [data-action^="proposalParts:"]')
        parts = page.locator('#win-parts')
        assert js("state.product===0 && $('#win-parts').partAdvice.proposal===1")
        assert 'Werkzeugkästen' in parts.inner_text() and 'Schweißrahmen' in parts.inner_text()
        assert parts.locator('[data-action="buyParts:0"]').text_content() == '✓ Nur Eigenfertigung'
        assert 'nur selbst gefertigte Teile' in parts.inner_text() and 'Der Lkw bringt' not in parts.inner_text()
        click('#win-parts [data-action="buyParts:1"]')
        assert parts.locator('[data-action="buyParts:1"]').text_content() == '✓ Fehlende zukaufen'
        assert 'Der Lkw bringt die Teile' in parts.inner_text()
        assert parts.locator('[data-action="buyParts:1"]').get_attribute('aria-pressed') == 'true'
        click('#win-parts [data-action^="supplyParts:"]')
        assert js('marketIndex===1 && !state.purchase')
        click('#win-market [data-action^="buyComponents:"]')
        assert js("pendingPart(state,'join')===18 && !state.purchase.qty && !state.purchase.automatic")
        click('#win-market .title [data-action=close]')
        click('#win-parts .title [data-action=close]')
        column = page.locator('#deals [data-material=join]')
        assert column.locator('data').inner_text() == '0'
        assert column.locator('.supply-band .supply-travel').count() == 1
        if not touch:
            column.hover()
            overview = page.locator('#buttonHelp .material-table')
            overview.wait_for()
            assert 'Schweißrahmen' in overview.locator('[data-pointed]').inner_text()
            assert all(text in overview.inner_text() for text in ['Ankunft', 'Stahlblech', 'Weißblech'])

            # The parts switch is independent of the raw-material buyer and their mandate.
            modes = overview.locator('.stock-mode span')
            tile = page.locator('#deals [data-deal=purchase]')
            assert modes.all_inner_texts() == ['Rohstoffe · Manuell', 'Teilezukauf · Ein']
            js("appointExecutive(state,0,'buying',1)")
            for mode, label in [(1, 'Nur Vorschläge'), (2, 'Delegiert')]:
                js("m=>{setMandate(state,0,'buying',m); updateUI(true)}", mode)
                modes.filter(has_text=label).wait_for()
                assert modes.all_inner_texts() == ['Rohstoffe · ' + label, 'Teilezukauf · Ein']
                desc = tile.get_attribute('aria-description')
                assert 'Rohstoffe · ' + label + ' · Rosa Vorrat' in desc and 'Teilezukauf · Ein' in desc
            js("appointExecutive(state,0,'buying',0);state.autoBuy=true;state.network.buyParts=false;updateUI(true)")
            modes.filter(has_text='Teilezukauf · Aus').wait_for()
            assert modes.all_inner_texts() == ['Rohstoffe · Automatisch', 'Teilezukauf · Aus']
            js("state.autoBuy=false;state.network.buyParts=true;updateUI(true)")
        click('#deals [data-material=join]')
        if touch:
            # A single icon represents the whole assortment on narrow screens.
            assert page.locator('#supplierMenu').is_visible()
            assert set(page.locator('#supplyChoices button').evaluate_all("bs=>bs.map(b=>b.value)")) == {'0', '1', 'join'}
            click('#supplyChoices [value=join]')
        assert js("marketIndex===1 && $('#win-market [data-fold=component-buy]').open")
        assert '18 × Schweißrahmen' in page.locator('#win-market .incoming-order').inner_text()
        photo('supplier-parts')

        # The standard supplier picker must point to the same shipment, without placing a second order.
        click('#win-market .title [data-action=close]')
        page.locator('#deals [data-deal=purchase]').first.press('Enter')
        click('#supplyProduct')
        click('#supplyChoices [value=join]')
        assert js("marketIndex===1 && $('#win-market [data-fold=component-buy]').open && pendingPart(state,'join')===18")
        click('#win-market .title [data-action=close]')

        def verify_supply(label):
            tile = page.locator('#counter')
            description = tile.get_attribute('aria-description')
            assert 'Nachbestellen' not in description, description
            if 'Schweißrahmen' in label:
                assert label in description, description
            else:
                assert 'Schweißrahmen' not in description, description
            if not touch:
                tile.hover()
                note = page.locator('#buttonHelp .lot-stock')
                note.wait_for()
                assert note.inner_text() == label, note.inner_text()
                page.mouse.move(20, 20)

        verify_supply('Unterwegs · 18 × Schweißrahmen')
        assert js("""()=>{
          const s=state=deserialize(serialize(state))
          for(let i=0;i<500&&!s.receipt?.parts;i++) tick(s,.1,false)
          updateUI(true)
          return unloadingPart(s,'join')===18 && !suppliedParts(s,'join')
        }""")
        verify_supply('Wird entladen · 18 × Schweißrahmen')
        assert js("""()=>{
          const s=state=deserialize(serialize(state))
          for(let i=0;i<650&&suppliedParts(s,'join')!==17;i++) tick(s,.1,false)
          updateUI(true)
          return s.lines[0].formed && suppliedParts(s,'join')===17 && s.stock[1]===99
        }""")
        verify_supply('✓ Bedarf gedeckt')

        # Both inputs have a common supplier but run out on different days. The tile and the
        # supplier window must use the same deadlines, including when a component leads the strip.
        supply = page.locator('#deals [data-deal=purchase]')
        frame = supply.locator('[data-material=join]')
        assert frame.get_attribute('data-point') is None
        js("state.lines[0].speed=.5;state.network.supplied.join=13;state.stock[1]=15;updateUI(true)")
        assert supply.locator('[data-order-by]').count() == 2
        assert frame.get_attribute('data-order-by') is not None
        assert frame.evaluate("""col=>{
          const clock=getComputedStyle(col.querySelector('u'),'::after')
          const width=matchMedia('(max-width:599px)').matches?8:13
          return clock.content!=='none'&&parseFloat(clock.width)===width&&
            parseFloat(col.style.getPropertyValue('--stock'))>parseFloat(col.style.getPropertyValue('--point'))
        }""")
        if touch:
            # The strip scrolls, so start outside it to inspect both full-size clocks.
            origin = page.locator('header [data-panel=bank]')
            point = slide(origin, supply)
            table = page.locator('#buttonHelp .material-table')
            table.wait_for()
            assert table.locator('[data-order-by]').count() == 2
            assert table.locator('[data-material=join]').evaluate("""col=>{
              const tile=$('#deals [data-material=join]')
              return col.style.getPropertyValue('--point')===tile.style.getPropertyValue('--point')&&
                parseFloat(getComputedStyle(col.querySelector('u'),'::after').width)===13
            }""")
            origin.dispatch_event('pointerup', point)
            supply.tap()
        else:
            supply.locator('[data-material="1"]').click()
        choices = page.locator('#supplyChoices')
        due = choices.locator('[value=join] time')
        assert due.is_visible() and choices.locator('time:visible').count() == 2
        assert due.inner_text() != choices.locator('[value="1"] time').inner_text()
        click('#supplyProduct')
        deadline = choices.locator('[value=join] small').inner_text()
        assert 'bestellen' in deadline and deadline in supply.get_attribute('aria-description')
        click('#supplyChoices [value=join]')
        assert deadline in page.locator('#win-market [data-fold=component-buy]').inner_text()
        click('#win-market .title [data-action=close]')

        # One frame is still in stock. Only the frame is at risk. Buying parts cannot order extra steel.
        js("state.stock[1]=17;state.network.supplied.join=1;updateUI(true)")
        assert supply.evaluate("b=>b.hasAttribute('data-alarm') && b.alarms.size===1 && b.alarms.has('join')")
        assert frame.get_attribute('data-supply-tone') == 'late'
        click('#deals [data-material=join]')
        if touch:
            assert '−' in due.inner_text()
            click('#supplyChoices [value=join]')
        assert 'Tage fehlen' in page.locator('#win-market [data-fold=component-buy]').inner_text()
        click('#win-market [data-action^="buyComponents:"]')
        assert js("pendingPart(state,'join')===16 && !nextSupplierTruck(state).qty && !nextSupplierTruck(state).automatic")
        assert frame.get_attribute('data-order-by') is None
        assert frame.locator('data').inner_text() == '1'
        assert frame.locator('.supply-band .supply-travel').count() == 1

        check_restock(page, click)
        # A fixed path stays visible on Karl's card and stays fixed when a new machine arrives.
        js("""()=>{
            setLanguage('de')
            panels.replaceChildren()
            const s=state=startShift(undefined,0,112350)
            arrangeWorkshop(s,0)
            s.skills.push(1)
            s.money=8000
            if(!orderRemodel(s,parallelPlan(s,1).plan)) throw Error('side line')
            for(let i=0;i<200&&s.remodel;i++) tick(s,.1,false)
            installBuilding(s,remedySite(s,'stamp','',[8,7]).cells[0])
            openPanel('staffing','Transport')
        }""")
        karl = page.locator('#win-staffing .content>section:has([data-action="staffScope:2"]) .shift-head')
        click('[data-action="staffScope:2"]')
        click('[data-action="staffMode:lines"]')
        click('.staffScope .lane-grid input[value="1"]')
        click('[data-staff-all="1"]')
        for key in ('input:blank', 'input:join', 'output'):
            click(f'[data-staff-path="1"][value="{key}"]')
        click('[data-action="applyStaff"]')
        assert 'Nach der Fahrt · Linie 1 · Nur 1 von 4 Wegen' in karl.inner_text()
        assert 'Lager → Stanzerei · Stahlblech' in karl.inner_text()
        js("""()=>{
            const s=state=deserialize(serialize(state))
            for(let i=0;i<500&&s.workers[2].pendingScope;i++) tick(s,.1,false)
            updateUI(true)
        }""")
        assert 'Nach der Fahrt' not in karl.inner_text() and 'Nur 1 von 4 Wegen' in karl.inner_text()
        click('[data-action="staffScope:2"]')
        old_shop = page.locator('[data-staff-path="1"][value^="shop:"]').first
        old_shop.focus()
        assert old_shop.is_checked()
        js("""()=>{
            installBuilding(state,remedySite(state,'stamp','',[8,7]).cells[0])
            updateUI(true)
        }""")
        assert old_shop.evaluate('box=>box===document.activeElement&&box.checked')
        assert not page.locator('[data-staff-path="1"][value^="shop:"]').last.is_checked()
        click('[data-action="cancelStaff"]')
        assert 'Nur 1 von 5 Wegen' in karl.inner_text() and 'Stanzerei 1' in karl.inner_text()
        click('[data-action="staffScope:2"]')
        click('[data-staff-path="1"][value="output"]')
        click('.staffScope .lane-grid input[value="0"]')
        click('[data-action="applyStaff"]')
        assert 'Hauptlinie · Alle Wege' in karl.inner_text() and 'Linie 1 · 2 von 5 Wegen' in karl.inner_text()
        details = karl.locator('small [data-route-tip]')
        (details.tap if touch else details.hover)()
        assert page.locator('#route-tip').text_content().splitlines() == [
            'Nietbank → Packtisch · Werkzeugkästen', 'Lager → Stanzerei 1 · Stahlblech']
        details.focus()
        js("state.workers[2].assignment.paths[1]=['input:blank','output'];updateUI(true)")
        assert details.evaluate('el=>el===document.activeElement')
        assert page.locator('#route-tip').text_content().splitlines() == [
            'Lager → Abkantbank · Stahlblech', 'Nietbank → Packtisch · Werkzeugkästen']

        # A long fixed list cannot rely on scrolling a pointer-transparent preview.
        if touch:
            page.set_viewport_size({'width': 568, 'height': 320})
            js("""()=>{
                for(let i=0;i<8;i++) installBuilding(state,remedySite(state,'stamp','',[8,7]).cells[0])
                state.workers[2].assignment.paths[1]=transportPaths(state,state.lines[0]).map(p=>p.key)
                updateUI(true)
            }""")
            details.tap()
            tip = page.locator('#route-tip')
            names = tip.text_content().splitlines()
            total = len(details.get_attribute('data-route-tip').splitlines())
            assert names[-1] == f'… +{total - len(names) + 1} · Einsatz ändern'
            assert tip.evaluate('e=>e.scrollHeight<=e.clientHeight && e.getBoundingClientRect().bottom<=innerHeight')
        page.set_viewport_size({'width': width, 'height': 820})
        check_refill_navigation(page, click)
        assert not errors, errors
        print(engine.name, width, 'OK')


with sync_playwright() as playwright:
    check(playwright.chromium, 1366, False)
    check(playwright.webkit, 360, True)
