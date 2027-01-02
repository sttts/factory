"""Overhear colleagues on the floor, then ask a direct question without replaying their words."""
from pathlib import Path
from tempfile import gettempdir
import sys

from playwright.sync_api import sync_playwright

from founding import department, found_company, prepare_shared_lines, select_language


root = Path(__file__).resolve().parents[1]
game = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check_roster(page):
    js = page.evaluate

    # Use the same individual morale as the shop floor without adding height to the staff list.
    js("""setSpeed(0);state=startShift(state.identity);panels.replaceChildren()
          state.mood=63;state.smoking='Verbot';updateUI(true)""")
    department(page, 'crew')
    roster = page.locator('#win-crew')
    assert 'Unzufrieden' in roster.locator('.staff-warning').inner_text()
    smoker = roster.locator('.row:has([data-action="worker:0"]) [role=meter]')
    assert smoker.get_attribute('aria-valuenow') == '41'
    assert roster.locator('.staff-portrait [role=meter]').count() == js('state.workers.length')
    assert smoker.evaluate("""bar=>{
        const row=bar.closest('.row'), photo=row.querySelector('img')
        const height=row.offsetHeight, box=bar.getBoundingClientRect()
        bar.style.display='none'
        const plain=row.offsetHeight
        bar.style.removeProperty('display')
        return height===plain && box.bottom<=photo.getBoundingClientRect().top &&
            bar.classList.contains('bad') && bar.querySelector('i').style.width==='41%'
    }""")

    # Up to five earned stars end at the same right edge after a live update and sort.
    js("state.mood=100;state.workers[1].ability=5;updateUI(true)")
    assert roster.locator('[data-action="staffSort:Können"]').is_hidden()
    roster.locator('[data-fold=staff-filters] > summary').tap()
    roster.locator('[data-action="staffSort:Können"]').tap()
    stars = roster.locator('.staff-stars')
    assert stars.first.get_attribute('title') == 'Fähigkeit 5/5'
    assert stars.first.locator('svg').count() == 5
    assert stars.nth(1).locator('svg').count() == 2

    # The first row after sorting refers to the same worker by serial, even on touch.
    stars.first.tap()
    assert js('personSerial===state.workers[1].serial')
    assert page.locator('#win-worker .dossier .staff-stars svg').count() == 5
    page.locator('#win-worker [data-action=close]').tap()
    assert stars.evaluate_all("""list=>list.every(el=>
        Math.abs(el.getBoundingClientRect().right-list[0].getBoundingClientRect().right)<1)
    """)
    assert smoker.get_attribute('aria-valuenow') == '78'
    assert smoker.evaluate("bar=>bar.classList.contains('good') && bar.parentElement.title==='Stimmung 78 % · Raucher'")

    # Keep traits in the tooltip and dossier. Sort by individual morale.
    js("state.workers[1].sick=1;state.workers[3].training=1;updateUI(true)")
    roster.locator('[data-action="staffSort:Zufriedenheit"]').tap()
    values = roster.get_by_role('meter').evaluate_all("bars=>bars.map(b=>Number(b.ariaValueNow))")
    assert values == sorted(values) and values[0] == 78 and values[-1] == 100
    assert 'Raucher' not in roster.inner_text()
    assert 'Krankgeschrieben' in roster.inner_text() and 'Im Lehrgang' in roster.inner_text()
    roster.locator('[data-action="worker:0"]').tap()
    assert 'Raucher' in page.locator('#win-worker .dossier').inner_text()
    page.locator('#win-worker [data-action=close]').tap()
    roster.locator('[data-action="staffSort:Eintritt"]').tap()

    # Applicants have their own files. Returning leaves the letter, pay and offer untouched.
    roster.locator('[data-action="panel:hire"]').tap()
    inbox = page.locator('#win-hire')
    applicant = inbox.locator('.letter .staff-stars').last
    js("Object.assign(state.applicants.at(-1),{job:'Forschung',ability:3});updateUI(true)")
    inbox.locator('[data-fold=spontaneous] > summary').tap()
    assert '36 %' in applicant.evaluate('el=>buttonHelp(el)')
    before = js('serialize(state)')
    applicant.tap()
    assert js('state.applicants.at(-1).name') in inbox.locator('.dossier').inner_text()
    inbox.locator('[data-action=fileBack]').tap()
    assert applicant.is_visible()
    assert applicant.evaluate('el=>el===document.activeElement')
    assert js('serialize(state)') == before
    inbox.locator('[data-action=close]').tap()

    # The file gives touch users the same progress and previews a change of trade.
    js("""state=startShift(state.identity)
          for(let i=0;i<27;i++) { state.month++;labourMonth(state) }
          updateUI(true)""")
    lotte = roster.locator('.row:has([data-action="worker:4"])')
    rating = lotte.locator('.staff-stars')
    assert rating.locator('svg').count() == 3
    rating.tap()
    file = page.locator('#win-worker')
    assert '9 Monate bis zum nächsten Stern' in file.locator('.dossier').inner_text()
    switch = file.locator('[data-action="assign:Lager"]')
    assert switch.locator('b').inner_text().strip() == '2' and switch.locator('b svg').count() == 1
    switch.tap()
    assert 'Lager' in file.locator('.job-skill').inner_text()
    assert '0 Monate' in file.locator('.job-skill').inner_text()
    file.locator('[data-action="assign:Verpackung"]').tap()
    assert '9 Monate bis zum nächsten Stern' in file.locator('.dossier').inner_text()
    file.locator('[data-action=close]').tap()


def check_trades(page, touch):
    js = page.evaluate
    page.set_viewport_size({'width': 320 if touch else 1366, 'height': 820})
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        const w=Object.assign(s.applicants[0],{job:'Instandhaltung',trait:1,ability:4,wage:5})
        if(!hire(s,0)||!assignJob(s,w,'Fertigung')) throw Error('missing mechanic')
        roster(s,mapOf(s))
        for(let i=0;i<9;i++) {s.time=++s.month*MONTH;labourMonth(s)}
        const topic=briefingTopics(s).find(t=>t.kind==='transfer')
        s.briefings={count:0,bonuses:0,heard:[],next:0,current:{key:topic.key,serial:w.serial,
            phase:'knock',start:s.time,urgent:true,remote:true}}
        state=deserialize(serialize(s))
        updateUI(true)
    }""")

    def hit(button):
        (button.tap if touch else button.click)()

    # The warning uses the existing visit and opens this employee's ordinary file.
    hit(page.locator('[data-action="briefing:admit"]'))
    office = page.locator('#win-briefing')
    assert 'Zurück in die Instandhaltung' in office.inner_text()
    hit(office.locator('[data-action="briefing:tradeFile"]'))
    file = page.locator('#win-worker')
    assert 'Lehrgang Fertigung' in file.locator('[data-action=training]').inner_text()
    assert 'Instandhaltung' in file.locator('.trade-title').inner_text()
    assert file.locator('.trade-now .skill-scale > svg').count() == 3

    # A check alone is insufficient. Exactly one key must stay physically pressed after every redraw.
    def pressed(job):
        key = file.locator('.trade-grid [aria-pressed=true]')
        assert key.get_attribute('data-action') == 'assign:' + job
        assert key.locator('.trade-check').count() == 1
        assert key.evaluate("""b=>{
            const css=getComputedStyle(b)
            return css.boxShadow.includes('inset') && parseFloat(css.paddingTop)>parseFloat(css.paddingBottom)
        }""")
        assert file.locator('.trade-grid .qualified').get_attribute('data-action') == 'assign:Instandhaltung'

    pressed('Fertigung')
    mood = file.locator('.trade-mood')
    assert '−45' in mood.inner_text() and '−5 / Monat' in mood.inner_text()

    # Keep scope and its control on one baseline. No staffing rows may split morale and trade choices.
    assert file.evaluate("""win=>{
        const scope=win.querySelector('[data-action^="staffScope:"]')
        const label=document.createRange()
        label.selectNodeContents(scope.parentElement.firstChild)
        const text=label.getBoundingClientRect(),button=scope.getBoundingClientRect()
        const mood=win.querySelector('.trade-mood'),grid=win.querySelector('.trade-grid'),job=grid.previousElementSibling
        const roles=[...job.querySelectorAll('b')].map(el=>el.textContent)
        const activity=win.querySelector('.staff-activity'),plant=grid.nextElementSibling
        const [pin,traffic,task]=[...activity.children].map(c=>c.getBoundingClientRect())
        const frame=activity.getBoundingClientRect()
        const icons=[...grid.querySelectorAll('.job-icon')]
        return plant.textContent.trim()==='WerkStammwerk' && plant.nextElementSibling.contains(scope) &&
          icons.length===8 && icons.every(i=>i.offsetWidth>=20 && i.offsetHeight>=20) &&
          activity.querySelectorAll('button[aria-label] svg').length===2 &&
          Math.abs(pin.left+traffic.right-frame.left-frame.right)<2 && pin.top===traffic.top &&
          pin.right<=traffic.left && traffic.left-pin.right<10 && task.top>pin.bottom && task.width>=frame.width-11 &&
          pin.width===traffic.width && pin.height===traffic.height &&
          label.toString().trim()==='Springer' && label.getClientRects().length===1 &&
          text.right<=button.left && text.top>=button.top && text.bottom<=button.bottom &&
          button.top>=grid.getBoundingClientRect().bottom && roles.join('/')==='Instandhaltung/Fertigung' &&
          mood.parentElement.nextElementSibling===job && job.textContent.includes('Arbeitsplatz') &&
          job.getBoundingClientRect().top-mood.getBoundingClientRect().bottom<12
    }""")
    warning = mood.locator('[data-action=transferWarning]')
    warning.scroll_into_view_if_needed()
    assert warning.evaluate("""b=>{
        const sign=b.getBoundingClientRect(),labels=b.parentElement.querySelectorAll('span')
        const top=labels[0].getBoundingClientRect(),bottom=labels[1].getBoundingClientRect()
        return sign.left>=top.right && sign.top<top.bottom && sign.bottom>bottom.top && sign.height>35
    }""")
    hit(warning)
    page.locator('#buttonHelp', has_text='Kündigung droht').wait_for()
    locked = file.locator('[data-action="assign:Forschung"]')
    if touch:
        # A locked job explains the qualification when touched without performing a transfer.
        box = locked.bounding_box()
        page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    else:
        file.locator('.trade-grid .qualified').focus()
        page.keyboard.press('Shift+Tab')
        assert locked.evaluate('b=>b===document.activeElement')
    page.locator('#buttonHelp', has_text='Laborausbildung').wait_for()
    page.keyboard.press('Enter')
    pressed('Fertigung')
    assert js("state.workers.at(-1).transferLoss===45")

    # Reassignment and training update the same file, including the state where both marks coincide.
    original = file.locator('.trade-grid .qualified')
    original.scroll_into_view_if_needed()
    top = original.bounding_box()['y']
    hit(original)
    pressed('Instandhaltung')
    assert abs(original.bounding_box()['y'] - top) <= 1
    assert not warning.count() and '+20 / Monat' in mood.inner_text()
    assert not file.locator('.trade-now').count()
    hit(file.locator('[data-action=training]'))
    pressed('Instandhaltung')
    assert js("state.workers.at(-1).training===1")
    assert file.locator('.trade-grid button:disabled').count() == 8
    hit(file.locator('[data-action=close]'))

    # A worker at another plant can call even though the main workshop has no walking agent.
    js("""()=>{
        const s=state=startShift(state.identity,0,112350),w=s.workers[1]
        plantAt(s,1).owned=true
        if(!assignJob(s,w,'Verpackung')||!assignScope(s,w,null,1)) throw Error('missing transfer')
        roster(s,mapOf(s))
        for(let i=0;i<4;i++) {s.time=++s.month*MONTH;labourMonth(s)}
        advanceBriefings(s)
        s.time+=3
        advanceBriefings(s)
        state=deserialize(serialize(s))
        advanceBriefings(state)
        updateUI(true)
    }""")
    assert 'Anruf annehmen' in office.inner_text()
    hit(office.locator('[data-action="briefing:admit"]'))
    assert 'Zurück in die Fertigung' in office.inner_text()
    hit(office.locator('[data-action="briefing:tradeFile"]'))
    assert js('personSerial===1 && state.workers[1].plantId===1')
    assert 'Schichtfrei' not in file.locator('.staff-activity').inner_text()
    assert file.locator('.staff-activity button:disabled').count() == 2
    assert file.locator('.trade-grid + .row [data-action^="staffTransfer:"]').count() == 1
    hit(file.locator('[data-action="assign:Fertigung"]'))
    assert '+20 / Monat' in mood.inner_text()
    hit(file.locator('[data-action=close]'))


def worker_focus_on_map(page, serial):
    return page.evaluate("""serial=>{
        render(state)
        const worker=workerBySerial(state,serial),id='worker:'+state.workers.indexOf(worker)
        if(flowFrame?.target!==worker) return false
        const h=hits.findLast(hit=>hit.id===id&&!hit.flow&&hit.robot==null)
        const [u,v]=h?[h.u+h.w/2,h.v+h.h/2]:iso(...staffPoint(state,worker))
        const map=world.getBoundingClientRect()
        return document.elementFromPoint(map.left+camera.x+u*camera.scale,map.top+camera.y+v*camera.scale)===world
    }""", serial)


def check_floor_talk(page, touch):
    js = page.evaluate

    def activate(button):
        if touch:
            button.tap()
        else:
            button.click()

    def position():
        return win.evaluate("el=>[el.offsetLeft,el.offsetTop,el.querySelector('.content').scrollTop]")

    # Keep an actual scroll range after the file closes, even when WebKit expands the restored window.
    page.set_viewport_size({'width': 390 if touch else 1280, 'height': 670 if touch else 844})
    js("""setSpeed(0);state=startShift(state.identity);panels.replaceChildren()
          for(let i=0;i<60*11;i++) tick(state)
          focusMap(0,175,1.35,false);render(state);updateUI(true)""")
    page.wait_for_function('camera.width===innerWidth && !sceneDirty')

    # Hit the actual worker on the floor, then enter and leave the full file by either route.
    point = js("""()=>{
        const h=hits.find(item=>item.id==='worker:0'),r=world.getBoundingClientRect()
        return [r.left+camera.x+(h.u+h.w/2)*camera.scale,r.top+camera.y+(h.v+h.h/2)*camera.scale]
    }""")
    (page.touchscreen.tap if touch else page.mouse.click)(*point)
    win = page.locator('#win-workerTalk')
    file = page.locator('#win-worker')
    title = win.locator('.title span').first
    assert title.inner_text() == 'Gespräch' and win.locator('.speech img').is_visible()
    assert 'Erna Kroll' in win.inner_text() and not win.locator('.dossier').count()
    assert win.evaluate("el=>windowHint(el,state).text.includes(actionHelp('interview','company'))")
    assert win.locator('[data-action^="interview:"]').count() == 3
    activate(win.locator('[data-action="interview:work"]'))
    answer = win.locator('.worker-answer').inner_text()
    before = js('serialize(state)')
    for selector in ['.content > [data-action="staffFile:0"]', '.speech .staff-stars']:
        trigger = win.locator(selector)
        trigger.scroll_into_view_if_needed()
        origin = position()
        original = win.element_handle()
        activate(trigger)
        assert original.evaluate("el=>el.nextElementSibling===panels.lastElementChild && el.querySelector('.worker-answer')!==null")
        assert touch or win.is_visible()
        assert file.locator('.title span').first.inner_text() == 'Personalakte'
        assert 'Erna Kroll' in file.locator('.dossier').inner_text()
        assert worker_focus_on_map(page, 0) and js("flowFrame.personnel.id==='win-worker' && following?.workerSerial===0")
        assert not file.locator('[data-action=fileBack]').count()
        assert file.evaluate("el=>windowHint(el,state).text.includes(actionHelp('worker'))")
        activate(file.locator('[data-action^="offerRaise:"]').first)
        activate(file.locator('[data-action=cancelRaise]'))
        activate(file.locator('[data-action=close]'))
        assert not file.count() and original.evaluate("el=>el===panels.lastElementChild")
        assert worker_focus_on_map(page, 0) and js("flowFrame.personnel.id==='win-workerTalk'")
        # A toast can expire while the file is open and give the conversation more visible height.
        max_scroll = win.locator('.content').evaluate('el=>el.scrollHeight-el.clientHeight')
        assert position() == [*origin[:2], min(origin[2], max_scroll)]
        assert title.inner_text() == 'Gespräch' and win.locator('.worker-answer').inner_text() == answer
        assert js('serialize(state)') == before

    # Open the same person's assignment from the conversation and leave both titles reachable.
    assignment = page.locator('#win-staffScope')
    edit = win.locator('[data-action="staffScope:0"]')
    if touch:
        activate(edit)
    else:
        edit.press('Enter')
    assert assignment.locator('.shift-head .route-name > b').inner_text() == 'Erna Kroll'
    assert assignment.evaluate('el=>el.draft.serial===0&&el.draft.mode==="all"')
    assert assignment.locator('[data-action="staffMode:all"]').evaluate('el=>el===document.activeElement')
    assert title.evaluate("""el=>{
        const r=el.getBoundingClientRect()
        return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('.window')===el.closest('.window')
    }""")
    if not touch:
        assert win.bounding_box()['x'] + win.bounding_box()['width'] < assignment.bounding_box()['x']
    activate(assignment.locator('[data-action="staffMode:product"]'))
    js('render(state)')
    assert js("flowFrame?.personnel?.id==='win-staffScope' && flowFrame.target.serial===0")
    draft = assignment.evaluate_handle('el=>el.draft')
    camera_before = js('flowFrame.before')
    activate(page.locator('#tools [data-tool=region]'))
    activate(page.locator('#win-region .title [data-action=close]'))
    assert js("render(state);flowFrame?.personnel?.id==='win-staffScope' && flowFrame.target.serial===0")
    assert js('flowFrame.before') == camera_before
    assert assignment.evaluate('(el,draft)=>el.draft===draft&&draft.mode==="product"', draft)
    avatar = assignment.locator('.shift-head [data-action="stationTalk:0"]')
    if touch:
        activate(avatar)
    else:
        avatar.press('Space')
    assert win.evaluate('el=>el===panels.lastElementChild')
    assert win.locator('.worker-answer').inner_text() == answer
    assert assignment.evaluate('(el,draft)=>el.draft===draft&&draft.mode==="product"', draft)
    assert js("render(state);flowFrame?.personnel?.id==='win-workerTalk' && flowFrame.target.serial===0")
    if touch:
        viewport = page.viewport_size
        for width, height in [(568, 320), (844, 390)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.wait_for_function('camera.width===innerWidth')
            assert worker_focus_on_map(page, 0), (width, height)
            assert js("""()=>{
                return ['#win-workerTalk','#win-staffScope'].every(id=>{
                    const title=document.querySelector(id+' .title > span'),box=title.getBoundingClientRect()
                    return document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('.window')===title.closest('.window')
                })
            }"""), (width, height)
        page.set_viewport_size(viewport)
        page.wait_for_function('camera.width===innerWidth')
    activate(assignment.locator('.title > span'))
    activate(assignment.locator('.title [data-action=close]'))
    assert js('serialize(state)') == before and not assignment.count()
    assert edit.evaluate('el=>el===document.activeElement')
    assert win.locator('.worker-answer').inner_text() == answer
    activate(edit)
    activate(assignment.locator('[data-action="staffMode:product"]'))
    activate(assignment.locator('[data-action=applyStaff]'))
    assert js('state.workers[0].assignment?.product===state.product') and not assignment.count()
    assert edit.evaluate('el=>el===document.activeElement')
    assert win.locator('.worker-answer').inner_text() == answer

    # Looking up somebody else must not redirect the conversation or overwrite its answer.
    js("personIndex=1;openPanel('worker');updateUI(true)")
    assert js('state.workers[1].name') in file.locator('.dossier').inner_text()
    if not touch:
        activate(title)

        # A map shortcut belongs to its own file even when another person is in front.
        js("""()=>{
            for(const [win,x] of [[$('#win-worker'),590],[$('#win-workerTalk'),92]]) {
                win.classList.remove('cascade');win.style.margin='0';win.style.bottom=win.style.right='auto'
                moveWindow(win,x,100)
            }
        }""")
        focus = file.locator('[data-action=focusWorker]')
        focus.scroll_into_view_if_needed()
        bounds = file.bounding_box(), win.bounding_box()
        assert js("render(state);following?.workerSerial===0")
        activate(focus)
        assert worker_focus_on_map(page, 1) and js("following?.workerSerial===1")
        assert win.evaluate('el=>el===panels.lastElementChild')
        assert (file.bounding_box(), win.bounding_box()) == bounds
        before_map = js('flowFrame.before')
        activate(page.locator('#tools [data-tool=region]'))
        activate(page.locator('#win-region .title [data-action=close]'))
        assert worker_focus_on_map(page, 1) and js("following?.workerSerial===1")
        assert js('flowFrame.before') == before_map
        assert win.evaluate('el=>el===panels.lastElementChild')
    activate(file.locator('[data-action="interview:mood"]'))
    activate(file.locator('[data-action=close]'))
    assert 'Erna Kroll' in win.locator('.speech').inner_text() and js('personIndex') == 0
    assert win.locator('.worker-answer').inner_text() == answer
    activate(win.locator('[data-action=close]'))

    # The machine's conversation action takes the same route without losing the staffing tab.
    js("openPanel('press0')")
    machine = page.locator('#win-press0')
    activate(machine.locator('[data-action="stationTab:staff"]'))
    activate(machine.locator('[data-action="stationTalk:0"]'))
    assert title.inner_text() == 'Gespräch' and 'Erna Kroll' in win.locator('.speech').inner_text()
    stars = win.locator('.speech .staff-stars')
    stars.press('Enter')
    assert file.locator('[data-action=close]').evaluate('el=>el===document.activeElement')
    page.keyboard.press('Escape')
    assert not file.count() and stars.evaluate('el=>el===document.activeElement')
    activate(win.locator('[data-action=close]'))
    assert machine.locator('.station-person').is_visible()
    activate(machine.locator('[data-action="stationAssign:0"]'))
    assert file.locator('.title span').first.inner_text() == 'Personalakte' and file.locator('[data-action^="assign:"]').first.is_visible()


def check_cart_talk_with_notices(page):
    page.set_viewport_size({'width': 390, 'height': 820})
    prepare_shared_lines(page)
    page.evaluate("""()=>{
        setHints('off');panels.replaceChildren()
        const s=state,line=shiftLines(s).find(l=>l.id===1),paths=transportPaths(s,line)
        s.workers[2].assignment={lines:[1],paths:{1:[paths[0].key,paths.at(-1).key]}}
        for(let i=0;i<60;i++) tick(s,.1,false)
        updateUI(true);openPanel('cart',{driver:2})
    }""")
    cart = page.locator('#win-cart')
    talk = page.locator('#win-workerTalk')
    context = cart.evaluate('w=>[w.cartDriver,w.cartWay,w.days]')
    cart.locator('.haul-person [data-action="stationTalk:2"]').tap()
    assert talk.evaluate('w=>w.talkSerial===2') and page.locator('#nextNotice').is_visible()
    assert worker_focus_on_map(page, 2)
    talk.locator('.title [data-action=close]').tap()
    assert cart.evaluate('w=>w===panels.lastElementChild')
    assert cart.evaluate('w=>[w.cartDriver,w.cartWay,w.days]') == context


def check_worker_recall(page, touch):
    js = page.evaluate
    activate = lambda locator: locator.tap() if touch else locator.click()
    js("""setSpeed(0);setHints('off');state=startShift(state.identity,1,22);arrangeWorkshop(state,2)
          for(let i=0;i<60*109;i++)tick(state,step/secondsPerDay)
          state=deserialize(serialize(state));panels.replaceChildren();personIndex=3;openPanel('worker');updateUI(true)""")
    worker = page.locator('#win-worker')
    activate(worker.locator('[data-action="interview:work"]'))
    activate(worker.locator('[data-action="interview:idea"]'))
    link = worker.locator('[data-action="deskCause:0/part:join:supply/quarter/delivery/1"]')
    link.wait_for()
    activate(link)
    report = page.locator('#win-constraints')
    assert 'Schweißrahmen' in report.locator('.meter-speaker strong').inner_text()
    activate(report.locator('[data-action="close"]'))
    link.wait_for()

    # Expire the evidence before the next refresh, then activate the still-rendered link.
    js("""()=>{state.time+=workerReviewDays;
          document.querySelector('#win-worker [data-action^="deskCause:"]').click()}""")
    assert not report.count()
    assert worker.is_visible() and not link.count() and not worker.locator('.worker-evidence').count()
    assert js("""()=>{const win=document.querySelector('#win-worker')
          return win.querySelector('.worker-answer blockquote').textContent===workerCoreSpeech('resolved',win.reply.variant)}""")


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 820}, locale='de-DE', has_touch=True)
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        check_roster(page)
        check_trades(page, engine.name != 'chromium')
        check_floor_talk(page, engine.name != 'chromium')
        if engine.name == 'webkit':
            check_cart_talk_with_notices(page)

        # Capture text from the real bubble painter. There must be no archive or replay targets.
        page.set_viewport_size({'width': 1280, 'height': 820})
        js("""setSpeed(0);panels.replaceChildren();
              window.startTalkShift=legacy=>{
                state=startShift(state.identity)
                if(legacy) delete state.collection
                for(let i=0;i<60*11;i++)tick(state)
                focusMap(0,175,1.35,false)
                render(state);updateUI(true)
              }
              startTalkShift(false)
              window.bubbleWords=()=>{
                const lines=[],draw=ctx.fillText
                ctx.fillText=text=>lines.push(text)
                try {conversation(state)} finally {ctx.fillText=draw}
                return lines.join(/^(ja|zh)$/.test(language)?'':' ')
              }""")
        # At this encounter a full load clears the press. The old pickup rule still produces the coffee scene.
        assert js("state.conversations[0].topic==='press' && chatLines(state.conversations[0]).includes(bubbleWords())")
        js("startTalkShift(true)")
        before = js('serialize(state)')
        early = js('chatLines(state.conversations[0])')
        assert len(early) == 10 and 'Kaffee' in ' '.join(early)
        assert js("state.conversations[0].people.map(w=>w.name)") == ['Willi Krause', 'Emil Koch']
        assert js("bubbleWords()") in early
        assert js("!hits.some(h=>h.id.startsWith('chat:'))&&!titles.chats")
        assert js('serialize(state)') == before
        js("focusMap(0,175,.75,false);render(state)")
        assert not js('bubbleWords()')
        js("focusMap(0,175,1.35,false);render(state)")
        page.set_viewport_size({'width': 320, 'height': 480})
        for lang in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            select_language(page, lang)
            assert js("chatLines(state.conversations[0]).map(tr).includes(bubbleWords())"), lang
            assert js('serialize(state)') == before
        js("for(let i=0;i<60*55;i++)tick(state);render(state);updateUI(true)")
        assert js('state.conversations.length>1&&!document.querySelector("#win-chats")')

        # A frustrated worker is frank in private but wary of the director.
        page.set_viewport_size({'width': 390, 'height': 844})
        js("""panels.replaceChildren();state=startShift(state.identity);
              state.wage=75;state.mood=30;state.hours=12;buildDoor(state,6);
              for(let i=0;i<60*13;i++)tick(state);render(state);updateUI(true)""")
        assert 'kündige' in ' '.join(js('chatLines(state.conversations[0])'))
        assert js("state.conversations[0].people.every(w=>moodTone(w.mood)==='bad')")
        department(page, 'crew', touch=True)
        roster = page.locator('#win-crew')
        roster.locator('[data-action="staffFile:6"]').tap()
        assert 'Emil Koch' in page.locator('#win-worker .dossier').inner_text()
        page.locator('#win-worker [data-action=close]').tap()
        assert roster.is_visible()
        roster.locator('[data-action="worker:6"]').tap()
        assert 'Emil Koch' in page.locator('#win-worker .dossier').inner_text()
        company = page.locator('#win-worker [data-action="interview:company"]')
        company.tap()
        page.locator('#win-worker blockquote', has_text='direkt vor mir').wait_for()
        assert company.inner_text() == 'Und sonst?'
        company.tap()
        page.locator('#win-worker blockquote', has_text='Bleistift').wait_for()
        assert not page.locator('[data-action^="listen:"]').count()
        js("panels.replaceChildren();state=deserialize(serialize(state));openPanel('crew')")
        assert not roster.locator('[data-action^="listen:"]').count()

        # A repair keeps the first speaker even when the pair swap sides after a reload.
        js("""panels.replaceChildren();state=startShift(state.identity);setSpeed(0)
              const a=employee(state,5),b=employee(state,6)
              a.name='Konstantin Kupferschläger';b.name='Maximilian Walzenschmidt'
              const first=recordTalk(state,a,b,12,'door')
              if(first.topic!=='press') throw Error(first.topic)
              state.presses[0].health=100
              state=deserialize(serialize(state))
              const fixed=recordTalk(state,employee(state,6),employee(state,5),15,'door')
              if(fixed.topic!=='steadyBeat') throw Error(fixed.topic)
              for(const [w,x] of [[employee(state,5),4],[employee(state,6),5]]) {
                w.agent={activity:'talk',x,y:5,targetX:x,targetY:5}
              }
              state.meeting={talkId:fixed.id,until:fixed.until,a:5,b:6}
              focusMap(0,140,1.35,false);render(state);updateUI(true)""")
        assert js("""state.conversations.every(c=>c.people[chatSpeaker(c,0)].name.startsWith('Maximilian'))""")
        for width, height in [(1280, 850), (768, 1024), (390, 844)]:
            page.set_viewport_size({'width': width, 'height': height})
            for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
                select_language(page, lang)
                assert js("chatLines(state.conversations[0]).map(tr)") == js("shopScenes.get('steadyBeat').map(tr)"), (lang, width)
                assert js("bubbleWords()===tr(shopScenes.get('steadyBeat')[0])"), (lang, width)
                if '--capture' in sys.argv and (width, lang) in [(1280, 'de'), (768, 'ja'), (390, 'zh')]:
                    page.screenshot(path=Path(gettempdir()) / f'factory-workshop-{width}-{lang}.png')
        js("state.time=state.conversations[0].until")
        assert not js('bubbleWords()')

        select_language(page, 'de')
        check_worker_recall(page, engine.name != 'chromium')

        # A packing suggestion is useful only when an idle press can form a new production line.
        js("""panels.replaceChildren();state=startShift(state.identity);setHints('off');
              state.money=300;installBuilding(state,footprint('press',1,1,0));
              personIndex=3;openPanel('worker');updateUI(true)""")
        feedback = page.locator('#win-worker .feedback')
        for lang in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, lang)
            feedback.locator('[data-action="interview:work"]').tap()
            follow = feedback.locator('[data-action="interview:idea"]')
            assert follow.inner_text() == js("tr('Was schlägst du vor?')")
            assert 'primary-action' in follow.get_attribute('class')
            follow.tap()
            assert feedback.locator('blockquote').all_text_contents() == js("""()=>{
                const {variant}=document.querySelector('#win-worker').reply
                return [workerCoreSpeech('report',variant,'Packtisch','Packtisch fehlt'),workerCoreSpeech('tip',variant,'Bauen')]
            }"""), lang
            assert js("tr(concerns.bench.advice)") in feedback.locator('.worker-answer').inner_text()
            assert feedback.evaluate("""e=>e.scrollWidth<=e.clientWidth+1&&
                [...e.querySelectorAll('button')].every(b=>buttonHelp(b))"""), lang
            plan = feedback.locator('[data-action="blueprint:bench"]')
            assert plan.inner_text() == js("tr('Packtisch planen')")
            assert plan.evaluate("""b=>{
                const a=b.closest('.content').getBoundingClientRect(), r=b.getBoundingClientRect()
                return r.top>=a.top-1 && r.bottom<=a.bottom+1 && b.classList.contains('primary-action')
            }"""), lang
        plan.tap()
        assert js("!!floorPlan && building==='bench' && !floorPlan.history.length")
        assert not errors, errors[:2]
        print(engine.name, 'shop conversations OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        check(pw.chromium)
        if '--all' in sys.argv:
            check(pw.webkit)
            check(pw.firefox)
