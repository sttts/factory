"""Play the optional guide and verify that visiting a suggested project spends nothing."""
import sys
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


root = Path(__file__).resolve().parents[1]
target = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')

with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(target.as_uri(), timeout=15000)
    found_company(page)
    js = page.evaluate
    js('setSpeed(0);state=startShift(state.identity);panels.replaceChildren();render(state);updateUI(true)')

    # New windows step left and down, leaving earlier titles in place and accessible.
    page.locator('#account').click()
    account = page.locator('#win-account .title')
    start = account.bounding_box()
    page.locator('#win-account [data-action="panel:bank"]').click()
    assert account.bounding_box() == start
    assert page.locator('#windows .window:visible').count() == 2
    assert not page.locator('.desk-nav').count()
    assert js("""()=>{
        const rect=id=>$(id).getBoundingClientRect()
        const bank=rect('#win-bank'),account=rect('#win-account .title')
        return bank.left>rect('#tools').right && bank.left<account.left && bank.bottom<rect('.zoom').top &&
            account.bottom<bank.top && bank.right>account.left
    }""")
    bank = page.locator('#win-bank .title').bounding_box()
    page.locator('#win-bank [data-action="panel:exchange"]').click()
    assert account.bounding_box() == start and page.locator('#win-bank .title').bounding_box() == bank
    front = page.locator('#win-exchange').bounding_box()
    assert front['x'] < bank['x'] and front['y'] > bank['y'] + bank['height']
    page.keyboard.press('Escape')
    assert page.locator('#win-bank .title').bounding_box() == bank

    # Drag the bank out for a side-by-side comparison. Reading the other window keeps the order.
    page.mouse.move(bank['x'] + 60, bank['y'] + 12)
    page.mouse.down()
    page.mouse.move(start['x'] + start['width'] + 80, bank['y'] + 12, steps=4)
    page.mouse.up()
    assert page.locator('#win-bank').bounding_box()['x'] > start['x'] + start['width']
    page.locator('#win-account .title + .content').click(position={'x': 6, 'y': 6})
    assert js("panels.lastElementChild.id==='win-bank'")

    # Follow the same path back on a phone.
    page.set_viewport_size({'width': 320, 'height': 480})
    close = page.locator('#windows .window:last-child .title [data-action=close]')
    close.wait_for()
    page.locator('#win-account').wait_for(state='hidden')
    assert 'Firmenkasse' in close.evaluate('b=>buttonHelp(b)')
    page.locator('#win-bank [data-action="panel:exchange"]').click()
    for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
        select_language(page, lang)
        assert page.locator('#windows .window:visible').count() == 1
        assert not page.locator('#windows :is([data-action=back],[data-action=closeAll])').count()
        assert page.locator('#win-exchange .desk-nav').is_hidden()
        assert close.evaluate("""b=>buttonHelp(b).includes(tr('Hausbank Blechstadt')) &&
            b.offsetHeight>=38 && b.closest('.title').scrollWidth<=b.closest('.title').clientWidth"""), lang
    close.click()
    assert page.locator('#win-bank').is_visible() and 'Firmenkasse' in close.evaluate('b=>buttonHelp(b)')
    page.keyboard.press('Escape')
    assert page.locator('#win-account').is_visible() and 'Firmenkasse' not in close.evaluate('b=>buttonHelp(b)')
    page.locator('#win-account [data-action="panel:bank"]').click()
    close.click()
    assert page.locator('#win-account').is_visible()
    close.click()
    assert not page.locator('#windows .window').count() and js('state.money===foundingCash')

    # A missing middle window must never uncover an unrelated one. A mandatory visitor has no close shortcuts.
    page.set_viewport_size({'width': 990, 'height': 768})
    # The wide newspaper and an active notification leave room for just the newest window.
    js("announce(state,'Material fehlt','warning','market');updateUI(true);openPanel('guide');openPanel('paper');openPanel('bank');updateUI(true)")
    assert page.locator('#windows .window:visible').count() == 1
    assert 'Morgenausgabe' in close.evaluate('b=>buttonHelp(b)')
    js("audit(state,'Gewerbeaufsicht');updateUI(true)")
    page.keyboard.press('Escape')
    assert js("decisionDesk.open && !decisionDesk.querySelector('.desk-nav')")
    page.locator('#decisionDesk [data-action="inspection:accept"]').click()
    assert page.locator('#win-bank').is_visible() and close.is_visible()
    # The coach and a duplicate notice should never compete. With tips off, the compact reminder takes over.
    js("panels.replaceChildren();state=startShift(state.identity);updateUI(true)")
    assert not page.locator('#notifications [data-panel=guide]').count()
    js("setHints('off');state=startShift(state.identity);updateUI(true)")

    goal = page.locator('#guide')
    panel = page.locator('#win-guide')
    primary = panel.locator('.primary-action')
    goal.hover()
    page.locator('#buttonHelp').wait_for()
    assert js("tr(nextGuideGoal(state).title)") in page.locator('#buttonHelp .goal-hint').inner_text()
    help_texts = "() => ['','truck','market','lab','site-1'].map(key=>goalHelp(key))"
    german = js(help_texts)
    assert all(german) and len(set(german)) == 5
    goal.click()

    # The goal stays between News and the clock. Research and Help remain in the business strip.
    viewports = [(1920, 1080), (1366, 768), (768, 1024), (576, 320), (390, 844), (320, 480)]
    for width, height in viewports:
        page.set_viewport_size({'width': width, 'height': height})
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert js("""() => {
                const header=$('header'),footer=$('footer'),content=$('#win-guide .content')
                const title=$('#win-guide .title'),caption=title.querySelector('span')
                const compact=innerWidth<=760||innerHeight<=500
                if(caption.innerText!==tr(titles.guide)||caption.scrollWidth>caption.clientWidth+1||
                   title.offsetHeight>44||[...title.querySelectorAll('button')].filter(b=>b.offsetWidth).length!==(compact?2:4)) return false
                const star=header.querySelector('#guide'),r=star.getBoundingClientRect()
                const speeds=header.querySelector('.speeds').getBoundingClientRect()
                const head=content.querySelector('.guide-head'),goal=tr('Ersten Auftrag verfolgen')
                const labels=document.querySelectorAll('#tools [data-tool] span')
                const crew=getComputedStyle(header.querySelector('[data-panel=crew]'))
                const desktop=header.offsetHeight===footer.offsetHeight && parseFloat(crew.fontSize)===14 &&
                  Number(crew.fontWeight)<=600 && crew.boxShadow!=='none' && [...labels].every(label=>
                    getComputedStyle(label).fontSize===crew.fontSize && getComputedStyle(label.parentElement).boxShadow!=='none' &&
                    label.parentElement.offsetHeight===label.parentElement.offsetWidth &&
                    label.scrollWidth<=label.parentElement.clientWidth && label.parentElement.scrollHeight<=label.parentElement.clientHeight+1)
                return (innerWidth<=960 || desktop) &&
                  header.scrollWidth<=header.clientWidth+1 && footer.scrollWidth<=footer.clientWidth &&
                  $('header [data-panel=paper]').getBoundingClientRect().right<=r.left &&
                  (r.right<=speeds.left || r.bottom<=speeds.top) &&
                  star.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) &&
                  r.height>=40 && content.scrollWidth<=content.clientWidth+1 &&
                  r.width>=40 && $('#counter').getBoundingClientRect().width>=(innerWidth<600?40:80) &&
                  $('#counter').dataset.caption===tr('Auftrag') && $('#guide').dataset.caption===tr('Karriere') &&
                  footer.querySelector('[data-panel=help]').getAttribute('aria-label')===tr('Hilfe') &&
                  content.querySelector('.group button').getBoundingClientRect().bottom<=content.getBoundingClientRect().bottom &&
                  star.dataset.score==='' && star.lastElementChild.textContent===goal && star.getAttribute('aria-label').endsWith(goal) &&
                  head.dataset.score==='' && head.querySelector('b').textContent===goal && !head.querySelector('.goal-score')
            }"""), (width, height, lang)
            assert primary.inner_text() == js("tr('Auftrag zeigen')"), (width, lang)
            assert primary.get_attribute('data-action') == 'followGoal:order-1'
            assert not panel.locator('[data-action=compareDoor]').count()
            translated = js(help_texts)
            assert all(translated) and all((text in german) == (lang == 'de') for text in translated)
        if '--capture' in sys.argv:
            page.screenshot(path=Path(gettempdir()) / f'factory-guide-{width}.png')

    # The first click opens the real order. The second shortcut just follows the lorry.
    assert js('state.money===foundingCash&&state.doors.size===1')
    primary.click()
    assert js("document.querySelector('#win-order').expandedOrder===state.job && !floorPlan")
    page.locator('#win-order .title [data-action=close]').click()
    panel.locator('[data-action="followGoal:truck"]').first.click()
    assert js('state.money===foundingCash&&!floorPlan&&panels.lastElementChild.id==="win-guide"')
    js('for(let i=0;i<60*22;i++) tick(state,step/secondsPerDay);updateUI(true)')
    assert js('state.cart.load>0 && state.cart.stopped')
    assert goal.get_attribute('data-score') == '0 / 2' and 'Durchgang verbessern' in goal.get_attribute('aria-label')
    assert primary.get_attribute('data-action') == 'compareDoor' and primary.inner_text() == 'Durchgang planen'
    primary.click()
    assert js('state.money===foundingCash&&!state.doors.has(6)&&floorPlan.draft.doors.has(6)')
    page.locator('#planner [data-edit=order]').click()
    assert js('state.money===foundingCash-25&&state.doors.has(6)&&state.remodel')
    assert primary.get_attribute('data-action') == 'panel:shift'
    assert primary.inner_text() == 'Pausen regeln'
    primary.click()
    assert js('state.talks') and page.locator('#win-shift [data-action=talks]').is_visible()
    page.locator('#win-shift .title [data-action=close]').click()
    assert goal.get_attribute('data-score') == '0 / 2' and not panel.locator('.workshop-choices i').count()

    # Empty both stores after delivery and let the press report the actual shortage.
    stock = js('[state.stock[state.product],state.feeder.qty]')
    assert min(stock) > 0 and js('!state.purchase && !state.receipt')
    js("""state.stock[state.product]=state.feeder.qty=0;marketIndex=2;
          tick(state,step/secondsPerDay);updateUI(true)""")
    assert js("state.presses[0].state==='Material fehlt'")
    assert 'Durchgang verbessern' in goal.get_attribute('aria-label')
    alert = page.locator('#notifications [data-event=production] .alarm-action')
    assert alert.get_attribute('data-action') == 'followGoal:market'
    alert.click()
    assert page.locator('#win-market').is_visible() and js('marketIndex===state.product')
    js("""([qty,feed])=>{
        state.stock[state.product]=qty
        state.feeder.qty=feed
        tick(state,step/secondsPerDay)
        updateUI(true)
    }""", stock)
    assert not alert.count()
    js("panels.replaceChildren();state.network.holiday='verpasst';openPanel('order');updateUI(true)")
    page.locator('#win-order .order-slip').first.click()
    assert '32 M' not in page.locator('#win-order').inner_text()

    # Follow the normal delivery and deferred payment without fabricating a sale.
    assert js("""()=>{
        state.network.holiday='offen'
        for(let i=0;i<60*10&&state.doorWork;i++) tick(state)
        updateUI(true)
        const star=$('#guide svg'), pulses=star.getAnimations()
        if($('#guide').dataset.score!=='1 / 2'||pulses.length!==1) return false
        pulses[0].cancel()

        // Only finishing the door advances the lesson. The Christmas bonus has its own celebration.
        for(let i=0;i<60*60&&state.network.holiday==='offen';i++) tick(state)
        updateUI(true)
        return !$('#guide svg').getAnimations().length
    }""")
    assert '✓ Weihnachts-Eilauftrag' in page.locator('#win-order').inner_text()
    assert '+32 M' in page.locator('#win-order').inner_text()
    assert js("""state.accounts.some(a=>a.instalment && a.qty===24 && a.amount===72) &&
        !careerDone(state,'receipt') && !state.deliveries""")
    js("for(let i=0;i<60*30&&state.accounts.length;i++) tick(state);updateUI(true)")
    goal.click()
    assert js("""state.achievements.receipt.amount===72 && state.achievements.receipt.qty===24 &&
        !state.deliveries && !state.settlements.rows.length && !state.accounts.length""")
    assert '+72' not in panel.inner_text()
    panel.locator('[data-action="panel:career"]').first.click()
    career = page.locator('#win-career')
    career.locator('[data-fold=memories] > summary').click()
    newest = career.locator('.keepsakes summary').first
    assert 'Erste Rechnung beglichen' in newest.inner_text() and '+72,00' in newest.inner_text()
    # The current decision now precedes the album. Preserve a clear route to the last receipt.
    assert career.locator('.goal-card[aria-current] strong').first.evaluate(
        "el=>el.getBoundingClientRect().bottom<=el.closest('.content').getBoundingClientRect().bottom")
    newest.evaluate("el=>el.scrollIntoView({block:'center'})")
    assert newest.evaluate("el=>el.getBoundingClientRect().bottom<=el.closest('.content').getBoundingClientRect().bottom")
    newest.click()
    assert career.locator('.scene-receipt').is_visible()
    assert not career.locator('.goal-list [data-fold=all-goals][open]').count()
    career.locator('.title [data-action=close]').first.click()
    # The second truck finishes the order. The first receipt stays in the album.
    js("for(let i=0;i<60*200&&!state.deliveries;i++) tick(state);updateUI(true)")
    assert js("""state.accounts.some(a=>a.qty===96 && a.amount===288 && a.lotId===state.achievements.invoice.lotId) &&
        !state.settlements.rows.length""")
    js("for(let i=0;i<60*30&&state.accounts.length;i++) tick(state);updateUI(true)")
    assert js("""state.achievements.receipt.amount===72 && !state.accounts.length && !personalWindow(state).length &&
        state.settlements.rows.length===1 && state.settlements.rows[0].proceeds===36000""")
    assert goal.get_attribute('data-goal') == js('nextGuideGoal(state).key') == 'order'
    js("for(let i=0;i<60*31&&reserveStatus(state).days<30;i++) tick(state);updateUI(true)")

    # A profitable quarter has closed, but only one month of the 90-day reserve is covered.
    assert js("""()=>{
        const r=reserveStatus(state)
        return state.achievements.quarter.amount>0 && !state.achievements.reserve &&
            r.cash>=r.limit && r.limit===300 && Math.abs(r.days-30)<.01
    }"""), js('[state.month,reserveStatus(state),state.achievements.quarter]')
    js("chooseAmbition(state,'invention');updateUI(true)")
    assert primary.get_attribute('data-action') == 'readTech:1'

    before = js('state.money')
    primary.click()
    research = page.locator('#win-lab [data-action="research:1"].press-pick')
    assert research.count() == 1
    assert js('state.money') == before and not js('state.research')
    research.click()
    js("for(let i=0;i<60*65&&state.research;i++) tick(state);updateUI(true)")
    assert js('state.skills.includes(1)')

    # A pending bid is unavailable. Each chapter offers only its own live lessons.
    js("""state.money=10000;tradeShares(state,plantAt(state,1),10);
          plantAt(state,1).offer={amount:200,reply:30};updateUI(true)""")
    goal.click()
    assert js('sitePlans(state).buy.p.id!==1')
    assert not js("careerOptions(state).has('secondSite')")
    js("""state.earlierFirsts=['chapter1','chapter2'];chooseAmbition(state,'auto');updateUI(true)""")
    # The cash already on hand after buying shares covers the example, so the next lesson is construction.
    assert js("""careerDone(state,'expansion') && state.achievements.expansion.amount >= state.achievements.expansion.required &&
        !careerOptions(state).has('expansion') && careerOptions(state).has('parallel')""")
    assert goal.get_attribute('data-goal') == 'parallel'
    js("""state.earlierFirsts.push('chapter3');plantAt(state,1).offer=null;
          chooseAmbition(state,'auto');updateUI(true)""")
    assert goal.get_attribute('data-goal') == 'secondSite'
    panel.locator('[data-action="sitePlan:buy"]').click()
    assert js('sitePlans(state).buy.price===stakeValue(plantAt(state,1),41)')
    before = js('state.money')
    panel.locator('[data-action="stakeAt:1"]').click()
    assert js('state.money') == before and panel.count() == 1
    page.locator('#win-plant [data-action="shares:41"]').click()
    js("checkChapters(state);updateUI(true)")
    goal.click()
    assert goal.get_attribute('data-goal') == 'siteDelivery'
    assert panel.locator('[data-action="visitDirector:1"]:visible').is_visible()
    panel.locator('[data-fold=guide-stages] > summary').click()
    assert '1 / 7' in panel.inner_text()

    # Check the regular market window before a seventh majority permanently closes the guide.
    js("state.earlierFirsts.push('chapter4');chooseAmbition(state,'marketLead');updateUI(true)")
    panel.locator('[data-step=marketLead] + .group [data-action^="volumes:"]').click()
    assert page.locator('#win-volumes').is_visible()
    js("""panels.replaceChildren();chooseAmbition(state,'magnate');state.money=100000;
          for(let id=2;id<=magnateGoal;id++) tradeShares(state,plantAt(state,id),51);
          openPanel('guide');updateUI(true)""")
    assert 'Factory Tycoon' in panel.inner_text() and '7 / 7' in panel.inner_text()
    assert panel.locator('.title-stakes .won').count() == 7

    # A real jam must go away as soon as the cart moves again.
    page.set_viewport_size({'width': 390, 'height': 844})
    notice = page.locator('#notifications .memo:has(.jam)')

    def locate_cart_and_open_order():
        assert notice.is_visible() and notice.locator('.clear-notice').is_visible()
        js("focusMap(...iso(45,34),.75,false);render(state)")
        notice.locator('.jam [role=button]').click()
        assert js('!panels.childElementCount&&camera.zoom===1.4')
        page.locator('#business [data-deal=order]').click()
        page.locator('#win-order .order-slip').first.click()

    js("""panels.replaceChildren();state=startShift(state.identity);
          for(let i=0;i<60*12;i++) tick(state);updateUI(true)""")
    assert js('state.cart.stopped')
    locate_cart_and_open_order()
    assert goal.get_attribute('data-goal') == 'layout'
    assert page.locator('#win-order [data-action=compareDoor]').is_visible()
    js("for(let i=0;i<60*15;i++)tick(state);updateUI(true)")
    receipt = page.locator('#notifications div.notice[data-level=success]').filter(has_text='rollt wieder')
    assert not js('state.cart.stopped') and receipt.is_visible()
    assert not receipt.get_attribute('data-caption') and not receipt.locator('..').locator('button').count()
    assert not page.locator('#win-order .work-problem').count()
    assert page.locator('#win-order .order-steps b').all_text_contents() == js("""[
        Math.min(...state.presses.map(p=>p.made)),
        state.packed+state.lift.load+state.delivered,state.delivered].map(String)""")

    # The jam and the ordinary remedy still lead to the home workshop when we own several factories.
    js("""panels.replaceChildren();state=startShift(state.identity);state.money=100000;
          for(let id=1;id<=3;id++) tradeShares(state,plantAt(state,id),51);
          for(let i=0;i<60*12;i++) tick(state);updateUI(true)""")
    assert js('state.cart.stopped && controlledPlants(state)===3')
    locate_cart_and_open_order()
    compare = page.locator('#win-order [data-action=compareDoor]')
    assert compare.is_visible()
    js('state.deliveries=2;updateUI(true)')
    assert compare.is_visible()

    # The next majority is affordable today, but payroll would take us into the red.
    js("""panels.replaceChildren();state=startShift(state.identity);
          state.skills.push(1);state.deliveries=1;state.money=linkedPlant(state).price+1;
          state.earlierFirsts=['chapter1','chapter2','chapter3'];chooseAmbition(state,'auto');updateUI(true)""")
    goal.click()
    before = js('state.money')
    panel.locator('[data-action="sitePlan:buy"]').click()
    assert panel.locator('[data-action="followGoal:order-1"]').is_visible()
    panel.locator('[data-fold=site-cost] > summary').click()
    assert panel.locator('[data-step=secondSite] .loss').is_visible()
    js("state.job=null;updateUI(true)")
    panel.locator('[data-action="followGoal:compare"]').click()
    assert page.locator('#win-product [data-action="offerSort:profit"]').get_attribute('aria-pressed') == 'true'
    assert js('state.money') == before and not js('state.orderQueue.length')

    # A missing dock leads to the same remedy from both problem views and the alert.
    js("""panels.replaceChildren();state.skills.push(14);state.job=state.contracts[14];
          state.product=14;state.purchase=null;state.money=1200;updateUI(true)""")
    for kind in ('order', 'production'):
        assert js("id=>{openPanel(id);return coach.hidden||!coach.tip.anchor}", kind)
        if kind == 'order':
            page.locator('#win-order .order-slip').click()
        assert page.locator('#win-' + kind + ' [data-action="followGoal:dock"]').count() == 1
    assert not page.locator('#win-production .work-problem [data-action="panel:production"]').count()
    assert goal.get_attribute('data-goal') == 'secondSite'
    assert alert.get_attribute('data-action') == 'followGoal:dock'
    alert.click()
    assert page.locator('#win-water [data-action="buildDock"]').is_enabled() and js('state.money===1200')

    # Buying the last affordable units must work at the displayed price.
    js("""panels.replaceChildren();state=startShift(state.identity);state.purchase=null;
          state.money=10.80;state.materials[0]=1.33;state.presses[0].state='Material fehlt';updateUI(true)""")
    alert.click()
    buy = page.locator('#win-market [data-action="buy:7"]')
    assert buy.inner_text() == '7 × Weißblech · 10\xa0M' and buy.is_enabled()
    assert buy.get_attribute('data-intent') == 'accept' and buy.is_visible()
    assert 'primary-action' in buy.get_attribute('class')
    buy.click()
    assert js('state.purchase.qty===7 && state.money===0.80')

    # Navigate to the faulty press or the smog source, without paying for a repair.
    js("""panels.replaceChildren();state.presses[0].health=0;updateUI(true)""")
    assert alert.get_attribute('data-panel') == 'press0'
    assert alert.evaluate("e=>!!buttonHelp(e)")
    alert.click()
    assert page.locator('#win-press0').is_visible()
    js("state.presses[0].health=100;state.fumes=91;updateUI(true)")
    alert.click()
    assert js("overlay==='Abluft' && state.money===0.80") and page.locator('#win-overlays').is_visible()
    # One real second moves the trolley and the lift at full speed, at two seconds per day.
    assert js("""()=>{
      state=startShift(state.identity);remaining=0;setSpeed(1)
      state.cart.load=2
      state.atLift=state.packed=6
      for(let i=0;i<60;i++) advanceClock(step)
      const {time,cart,lift}=state
      if(Math.abs(time-.5)>1e-6||cart.distance<1.8||cart.distance>2||Math.abs(lift.progress-1/9)>1e-6) return false
      setSpeed(0)
      const frozen=motionTime(state)
      advanceClock(1)
      return frozen===motionTime(state)&&Math.abs(frozen-1)<1e-6
    }""")

    # Drive the real frame clock up to both sides of the first calendar boundary.
    for tempo, seconds in [(1, 60), (2, 30), (4, 15)]:
        assert js("""([tempo,seconds])=>{
          state=startShift(state.identity);remaining=0;setSpeed(tempo)
          const eta=countdown(MONTH)
          for(let i=0;i<seconds*10-1;i++) advanceClock(.1)
          const before=state.month
          advanceClock(.1+2*step/tempo)
          setSpeed(0)
          return eta===seconds && before===0 && state.month===1 && Math.abs(state.time-MONTH)<.03
        }""", [tempo, seconds]), tempo

    # A savings goal follows the live order, then its unpaid invoice. A finished bill is not a new task.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,1,1)
        s.deliveries=2
        s.earlierFirsts=['profit','regular','quarter','reserve']
        s.network.holiday='geliefert'
        s.money=94
        s.month=16
        s.time=s.month*MONTH
        s.job.qty=60
        s.delivered=36
        for(const station of activeStations(s)) station.made=38
        s.packed=2
        s.stock[1]=100
        chooseAmbition(s,'invention',s.product,{tech:guideResearch(s)})
        s.purchase=null
        updateUI(true)
    }""")
    goal.click()

    # A study for another industry reserves no hardware. The current press needs both study and drive.
    assert js('nextGuideGoal(state).funding.required') == 300 + 65 and 'Es fehlen 271 M' in panel.inner_text()
    assert primary.get_attribute('data-action') == 'readTech:19' and 'Schnittholz' in panel.inner_text()
    assert not panel.locator('.project-machine').count()
    js("chooseAmbition(state,'invention',state.product,{tech:productTech(15)});updateUI(true)")
    target_cash = js('nextGuideGoal(state).funding.required')
    assert target_cash == 300 + 150 + 24 and 'Es fehlen 380 M' in panel.inner_text()
    assert panel.locator('.project-pair b').all_text_contents() == ['Stahlträger', 'Verbesserter Antrieb']
    assert panel.locator('.project-pair span').all_text_contents() == ['150 M', '24 M']
    assert not any(term in panel.inner_text() for term in ('Tiefster Kontostand', 'Holzlinie', 'Schnittholz'))
    locked, free = panel.locator('.reserve-fund i').evaluate_all('bars=>bars.map(e=>parseFloat(e.style.width))')
    assert abs(locked - 9400 / target_cash) < 0.01 and free == 0
    assert primary.get_attribute('data-action') == 'readTech:25'
    calculation = panel.locator('[data-fold=funding-invention]')
    assert not calculation.evaluate('e=>e.open')
    calculation.locator('summary').click()
    assert 'Fehlbetrag' in calculation.inner_text() and '24 × Werkzeugkästen' in calculation.inner_text()
    income = calculation.locator('button[data-action]')
    assert income.get_attribute('data-action') == 'followGoal:order-1'
    income.click()
    assert page.locator('#win-order .order-slip[aria-expanded=true]').is_visible()
    assert js("$('#win-order').expandedOrder===state.job")
    page.keyboard.press('Escape')
    assert panel.is_visible() and calculation.evaluate('e=>e.open') and js('state.money===94')
    js("state.job=null;state.delivered=state.packed=0;state.accounts=[{month:17,amount:154,name:'Eil'}];updateUI(true)")
    assert income.get_attribute('data-action') == 'panel:cash' and '+154,00' in calculation.inner_text()
    js("state.accounts=[];updateUI(true)")
    assert income.get_attribute('data-action') == 'followGoal:compare' and '+154' not in calculation.inner_text()
    js('state.money=nextGuideGoal(state).funding.required;updateUI(true)')
    assert primary.get_attribute('data-action') == 'readTech:25' and not calculation.count()
    assert 'Finanzierung gesichert' in panel.inner_text()

    # After the free solution, help and the replayed tour must not sell a second intervention.
    js("""panels.replaceChildren();state=startShift(state.identity);sharedBreaks(state,false)
        openPanel('help');updateUI(true)""")
    help_window = page.locator('#win-help')
    assert '✓ Pausen versetzt' in help_window.inner_text() and 'Baue einen zweiten Durchgang' not in help_window.inner_text()
    help_window.locator('[data-action="hints:tour"]').click()
    assert all(text in page.locator('#coach').inner_text() for text in ['120', '24', 'Packtisch'])
    assert js('state.money===foundingCash&&!state.talks')

    # The preview and its confirmation must describe the first load before the passage lesson.
    js('''()=>{
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity)
        chooseAmbition(state,'paidStreak')
        openPanel('career')
        updateUI(true)
    }''')
    preview = page.locator('#win-career [data-action="goalPreview:layout"]')
    assert preview.is_visible()
    assert preview.evaluate('b=>buttonHelp(b)') == 'Zielvorschau · Ersten Auftrag verfolgen'
    preview.click()
    proposal = page.locator('#win-goalPreview')
    assert proposal.locator('.guide-head b').inner_text() == 'Ersten Auftrag verfolgen'
    assert proposal.locator('[data-action="ambition:layout"]').evaluate('b=>buttonHelp(b)') == 'Ziel wählen · Ersten Auftrag verfolgen'
    assert 'Durchgang verbessern' not in proposal.inner_text()

    # A pinned lesson with no crossing left must offer a deliberate switch.
    js('''()=>{
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity)
        chooseAmbition(state,'layout')
        state.talks=false
        state.job.source='manual'
        state.deliveries=1
        syncCareerGoal(state)
        openPanel('guide')
        updateUI(true)
    }''')
    before = js('JSON.stringify(state.guideTarget)')
    panel.locator('[data-action=guidePick]').click()
    assert page.locator('#win-career .goal-list').is_visible()
    assert js('JSON.stringify(state.guideTarget)') == before
    assert not page.locator('#win-career [data-action="ambition:automatic"]').count()
    page.locator('#win-career [data-action="ambition:paidStreak"]').click()
    assert goal.get_attribute('data-goal') == 'paidStreak'

    # Only new progress on this goal animates the star once.
    assert js("""()=>{
        const bill={product:0,name:'Kaufhaus Soll',amount:40,mainMargin:10,qty:12,spot:true,month:0}
        ensureLot(state,bill,'manual')
        settleCustomer(state,bill)
        updateUI(true)
        const star=$('#guide svg'), animations=star.getAnimations()
        if(animations.length!==1||$('#guide').dataset.score!=='1 / 3') return false
        animations[0].cancel()
        updateUI(true)
        return !star.getAnimations().length
    }""")
    assert not errors, errors
    print(f'Guide passed with seven languages, {len(viewports)} viewports, delivery, lab, takeovers and production stops.')
