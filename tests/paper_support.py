"""Use the packed site with all requests intercepted, including InMobi Choice and Prebid."""
import sys
from base64 import b64encode
from hashlib import sha384
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from founding import department, found_company


dist = Path(__file__).resolve().parents[1] / 'dist'
site = dist / 'site'
origin = 'https://playftd.com'
choice = 'https://cmp.inmobi.com/choice/E5yE19VJ4KQhs/playftd.com/choice.js?tag_version=V3'
sdk = ('https://cdn.jsdelivr.net/npm/prebid.js@11.60.0/dist/bundle.js'
       '?modules=inmobiBidAdapter,consentManagementTcf,tcfControl,safeRendering')
integrity = 'sha384-7x9WqU8JbJ0MvzpUFNGxrHJCmeK8UItUQfYMjzxWIL7kzEC5J9GZrmPwsckhuU7Z'

# Emulate both a cached choice and a fresh consent screen, including the vendor tag's startup queue.
cmp_script = """
const queue=window.__tcfapi()
const choiceLocale=document.documentElement.lang
let listener
function report(eventStatus) {
    const yes=localStorage.fixture==='yes'
    const purposes={1:yes,2:yes,7:yes}
    listener({cmpStatus:'loaded',gdprApplies:true,eventStatus,tcString:'test',
        vendor:{consents:{333:yes}},purpose:{consents:purposes},publisher:{consents:purposes}},true)
}
function show(settings=false) {
    const root=document.getElementById('qc-cmp2-container')||document.createElement('div')
    root.id='qc-cmp2-container'
    if(!root.isConnected) document.body.prepend(root)
    const main=document.createElement('div')
    main.id='qc-cmp2-main'
    main.innerHTML='<div class="qc-cmp-cleanslate" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center">'+
        '<div id="qc-cmp2-ui" role="dialog" style="position:relative;width:min(770px,100%);height:380px">'+
        '<div class="qc-cmp2-summary-section"><div class="qc-cmp2-consent-info">'+
        '<div class="qc-cmp2-publisher-logo-container"><div><figure><span class="span-heading">We value your privacy</span></figure>'+
        '<a href="https://playftd.com/privacy.html" target="_blank" rel="noreferrer">View Privacy Policy</a></div></div></div></div>'+
        '<div class="qc-cmp2-summary-buttons"><button id="accept-btn" mode="primary"><span>Yes</span></button>'+
        '<button id="more-options-btn" mode="secondary">Options</button><button id="disagree-btn" mode="secondary">No</button></div></div></div>'
    let decision=localStorage.fixture||'no'
    main.onclick=e=>{
        const button=e.target.closest('button')
        if(!button||button.closest('#privacyNotice')||button.id==='privacyBack') return
        const title=main.querySelector('.qc-cmp2-publisher-logo-container')
        if(button.id==='more-options-btn') {
            const ui=main.querySelector('#qc-cmp2-ui')
            ui.querySelector('.qc-cmp2-summary-section').replaceWith(ui.querySelector('.qc-cmp2-consent-info'))
            title.querySelector('a').remove()
            if(settings) {
                title.style.position='relative'
                title.insertAdjacentHTML('beforeend','<div class="qc-cmp2-close" style="position:absolute;display:flex">'+
                    '<button class="qc-cmp2-close-icon" aria-label="Schließen"></button></div>')
            }
            title.insertAdjacentHTML('beforeend','<div class="description"><div>'+('Datenschutz '.repeat(130))+'</div></div>'+
                '<div class="qc-cmp2-header-links"><button mode="link" id="reject-all-btn">Alle ablehnen</button>'+
                '<button mode="link" id="accept-all-btn">Alle annehmen</button></div>')
            ui.querySelector('.qc-cmp2-summary-buttons').outerHTML='<div class="qc-cmp2-scrollable-section"><ul>'+
                '<li><button class="qc-cmp2-list-item-header">Geräteinformationen</button></li>'.repeat(12)+'</ul></div>'+
                '<div class="qc-cmp2-footer" style="display:flex"><button id="save-and-exit" mode="primary">Speichern &amp; verlassen</button>'+
                '<div class="qc-cmp2-footer-links"><button mode="link">Partner</button>'+
                '<button mode="link">Berechtigtes Interesse</button></div></div>'
            return
        }
        if(button.closest('.qc-cmp2-footer-links')) {
            title.insertAdjacentHTML('afterbegin','<button class="qc-cmp2-home-button" style="position:absolute">Back</button>')
            return
        }
        if(button.classList.contains('qc-cmp2-home-button')) return button.remove()
        if(button.classList.contains('qc-cmp2-close-icon')) return main.remove()
        if(button.closest('.qc-cmp2-header-links')) {
            decision=button.id==='accept-all-btn'?'yes':'no'
            return
        }
        localStorage.fixture=button.id==='save-and-exit'?decision:button.textContent.toLowerCase()
        main.remove()
        report('useractioncomplete')
    }
    if(settings) main.querySelector('#more-options-btn').click()
    root.append(main)
    report('cmpuishown')
}
window.__tcfapi=(command,version,cb)=>{
    if(version!==2) throw Error('Wrong TCF version')
    if(command==='addEventListener') {
        listener=cb
        if(localStorage.fixture) report('tcloaded')
        else show()
    } else if(command==='displayConsentUi') show(true)
}
for(const args of queue) window.__tcfapi(...args)
"""

# Match the auction and isolated rendering contract without sending any live traffic.
auction_script = """
const pb=window.pbjs
pb.setConfig=options=>{
    if(options.deviceAccess!==false||options.userSync.syncEnabled!==false||
        !options.safeRendering.exclusive||options.consentManagement.gdpr.cmpApi!=='iab') throw Error('Prebid config')
}
const auctionId='private-auction'
pb.getEvents=()=>[
    {eventType:'bidderError',args:{bidderRequest:{auctionId:'previous'},error:{status:500}}},
    {eventType:'bidRequested',args:{auctionId}},
    ...(['network','http'].includes('MODE')?[{eventType:'bidderError',args:{
        bidderRequest:{auctionId},error:{status:'MODE'==='http'?403:0,responseText:'private-reply'}
    }}]:[]),
    {eventType:'noBid',args:{auctionId}}
]
pb.requestBids=async({adUnits})=>{
    const [unit]=adUnits
    const [w,h]=unit.mediaTypes.banner.sizes[0]
    console.log('slot:'+JSON.stringify([unit.code,unit.bids,w,h]))
    if(['empty','network','http','timeout'].includes('MODE')) return {bids:{},auctionId,timedOut:'MODE'==='timeout'}
    if('MODE'==='late') await new Promise(resolve=>window.finishBid=resolve)
    return {bids:{[unit.code]:{bids:[{adId:'sample',bidderCode:'inmobi',width:w,height:h,element:unit.element}]}}}
}
pb.onEvent=(name,fn)=>pb[name]=fn
pb.offEvent=name=>delete pb[name]
pb.renderBid=bid=>{
    const frame=document.createElement('iframe')
    frame.sandbox='allow-scripts'
    frame.srcdoc='<strong>Test</strong>'
    bid.element.append(frame)
    if('MODE'==='render') setTimeout(()=>pb.adRenderFailed({bid}),30)
}
pb.que.forEach(fn=>fn())
"""


def check(browser, mode, width):
    touch = width < 500
    cdp_touch = touch and browser.browser_type.name == 'chromium'
    preview = mode == 'preview'
    host = 'https://sttts.github.io' if mode == 'github' else origin
    page = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=touch, locale='de-DE')
    page.set_default_timeout(6000)
    failures, calls, requests, services = [], [], [], []
    page.on('pageerror', lambda error: failures.append(str(error)))
    page.on('console', lambda msg: calls.append(msg.text) if msg.text.startswith('slot:') else None)
    mock = auction_script.replace('MODE', mode)
    mock_integrity = 'sha384-' + b64encode(sha384(mock.encode()).digest()).decode()

    def handle(route):
        url = urlsplit(route.request.url)
        if route.request.url == choice:
            requests.append('choice')
            if mode == 'no-cmp':
                return route.abort()
            if mode == 'silent':
                return route.fulfill(content_type='application/javascript', body='/* No callbacks */')
            return route.fulfill(content_type='application/javascript', body=cmp_script)
        if route.request.url == sdk:
            requests.append('sdk')
            if mode == 'blocked':
                return route.abort()
            return route.fulfill(content_type='application/javascript', body=mock, headers={'Access-Control-Allow-Origin': '*'})
        if url.netloc != urlsplit(host).netloc:
            failures.append(route.request.url)
            return route.abort()
        name = url.path.removeprefix('/factory/').lstrip('/') or 'index.html'
        if name.startswith('press'):
            requests.append(name)
        if name == 'factory-services.js':
            services.append(name)
            if mode == 'no-services':
                return route.abort()

            # Pin the intercepted script too. The shipped integrity attribute must stay present.
            source = (site / name).read_bytes()
            assert source.count(integrity.encode()) == 1
            return route.fulfill(content_type='application/javascript', body=source.replace(integrity.encode(), mock_integrity.encode()))
        return route.fulfill(path=site / name)

    def click(button):
        (button.tap if touch else button.click)()

    def move_title(title, dy):
        bounds = title.bounding_box()
        x, y = bounds['x'] + 22, bounds['y'] + 12
        if cdp_touch:
            session = page.context.new_cdp_session(page)
            for event, fraction in [('touchStart', 0), ('touchMove', .5), ('touchMove', 1), ('touchEnd', None)]:
                points = [] if fraction is None else [{'x': x, 'y': y + dy * fraction}]
                session.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints': points})
            session.detach()
        elif touch and browser.browser_type.name == 'firefox':
            # Firefox touch contexts suppress mouse pointer events. Extend a real tap with one move.
            page.evaluate("""dy=>window.addEventListener('pointerdown',e=>{
                e.target.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerType:e.pointerType,
                    pointerId:e.pointerId,isPrimary:true,clientX:e.clientX,clientY:e.clientY+dy}))
            },{once:true})""", dy)
            page.touchscreen.tap(x, y)
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x, y + dy, steps=4)
            page.mouse.up()
        assert abs(title.bounding_box()['y'] - bounds['y'] - dy) < 2

    def check_hilde(message):
        note = page.locator('#privacyDialog > .privacy-note')
        note.wait_for()
        assert note.locator('b').inner_text() == 'Hilde Band · Vorschriften' and note.locator('.hilde-portrait').is_visible()
        assert message in note.inner_text()
        assert note.evaluate("""note=>{
            const n=note.getBoundingClientRect()
            const box=document.querySelector('#qc-cmp2-ui').getBoundingClientRect()
            return n.top>=0&&n.left>=0&&n.bottom<=innerHeight&&n.right<=innerWidth&&
                (innerWidth>=1024?n.right<=box.left:n.bottom<=box.top)
        }""")
        return note

    def check_policy(link, suffix=''):
        assert link.get_attribute('href') == origin + '/privacy.html' + suffix
        assert link.get_attribute('target') == '_blank'
        assert link.evaluate("""a=>{
            const rect=a.getBoundingClientRect()
            const key=getComputedStyle(a).getPropertyValue('--title-key')
            return getComputedStyle(a,'::after').content.includes('↗')&&rect.height>=(parseFloat(key)||40)&&
                rect.left>=0&&rect.right<=innerWidth&&a.scrollWidth<=a.clientWidth
        }""")
        if mode == 'live':
            click(link)
            reader = page.locator('#privacyNotice[open]')
            reader.locator('iframe').content_frame.locator('#de h1').wait_for()
            assert page.context.pages == [page] and reader.evaluate("d=>d.matches(':modal')")
            click(reader.locator('button'))
            reader.wait_for(state='detached')
            assert link.is_visible() and link.evaluate("a=>document.activeElement===a")

    # Intercept the embedded notice as well as requests from the game.
    page.context.route('**/*', handle)
    page.add_init_script("if(window===window.top) localStorage.setItem('factory-playgama-v1','yes')")
    page.goto(host + ('/factory/' if mode == 'github' else '/?paper=preview' if preview else '/'), timeout=60000)
    js = page.evaluate
    screen = page.locator('#qc-cmp2-ui')
    saved = mode in ('cached-no', 'back') or (mode == 'live' and touch) or (mode == 'decline' and not touch)

    # Browsing the splash, legal notice and interview must not start any consent or ad requests.
    assert page.locator('#games[open]').is_visible() and not screen.count() and not requests and not services
    if mode == 'github':
        assert not page.locator('#privacy,#privacyNotice').count()
        assert js("!window.beforePlay && !window.paperSupport && !customElements.get('ftd-banner')")
    if mode == 'languages':
        # Match the selected game language even when the browser still requests German.
        for code in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            js("code=>localStorage.setItem('factory-language',code)", code)
            page.reload(timeout=60000)
            click(page.locator('#newCompany'))
            screen.wait_for()
            assert js("choiceLocale") == code
            assert js("document.documentElement.lang") == ('zh-Hans' if code == 'zh' else code)
            note = page.locator('.privacy-note > div > span')
            note.wait_for()
            assert note.text_content() in js("privacyRemarks.map(([,line])=>tr(privacyIntro)+' '+tr(line))"), code
            click(screen.locator('#disagree-btn'))
            page.locator('#registry[open]').wait_for()
            js("localStorage.removeItem('fixture')")
        assert requests == ['choice'] * 7 and not failures, failures
        page.close()
        return
    if mode == 'live':
        click(page.locator('#showImprint'))
        assert page.locator('#privacyLink').is_visible()
        click(page.locator('#closeImprint'))
        click(page.locator('#showAbout'))
        click(page.locator('#closeAbout'))
        assert not requests and js("typeof window.__tcfapi==='undefined'")
    if saved:
        js("""()=>{
            const s=startShift({directorName:'Greta Dorn',companyName:'Froschwerke'})
            arrangeWorkshop(s,0)
            localStorage.setItem('factory-resume',serialize(s,{...startingView,speed:0}))
            listGames()
        }""")
    if mode == 'cached-no':
        js("localStorage.fixture='no'")
    if mode == 'back':
        slot = page.locator('#gameList [data-game="main"]')
        create = page.locator('#newCompany')
        original = js("localStorage.getItem('factory-resume')")

        # Back from the policy must restore this very consent screen, without a second tab or decision.
        click(slot)
        screen.wait_for()
        if cdp_touch:
            # Only the title drag should cancel native scrolling. The very next tap must open the notice.
            js("""()=>{
                window.titleTouches=[]
                window.addEventListener('touchstart',e=>titleTouches.push(e.defaultPrevented))
            }""")
        move_title(screen.locator('.span-heading'), 30)
        position = screen.bounding_box()
        click(screen.locator('a'))
        if cdp_touch:
            assert js("titleTouches") == [True, False]
        reader = page.locator('#privacyNotice[open]')
        reader.locator('iframe').content_frame.locator('#de h1').wait_for()
        assert page.context.pages == [page] and js("games.inert&&!registry.open&&!gameId")
        move_title(reader.locator('.title'), -24)
        assert not page.locator('#privacyDialog > .privacy-note').is_visible()
        if not touch:
            note = reader.locator('.privacy-note')
            assert note.locator('.hilde-portrait').text_content() == ''
            assert note.locator('b + span').text_content().startswith('Deine Spielstände')
            assert note.evaluate('e=>e.scrollHeight<=e.clientHeight+1')
        page.go_back()
        reader.wait_for(state='detached')
        assert screen.bounding_box() == position and requests == ['choice']

        # The provider traps clicks outside its notice. An unanswered exit must release that trap.
        for i, trigger in enumerate([slot, create, slot]):
            if i:
                click(trigger)
                screen.wait_for()
            key = page.get_by_role('button', name='Zurück zum Spielmenü')
            key.wait_for()
            assert js("!gameId&&!registry.open&&games.inert&&!localStorage.fixture")
            with page.expect_event('domcontentloaded', timeout=30000):
                if i == 0:
                    page.go_back()
                elif i == 1:
                    click(screen.locator('#more-options-btn'))
                    click(key)
                else:
                    page.keyboard.press('Escape')
            trigger.wait_for()
            assert js("games.open&&!games.inert&&!registry.open&&!gameId&&!localStorage.fixture")
            assert js("localStorage.getItem('factory-resume')") == original
            assert trigger.evaluate("button=>document.activeElement===button")
            assert requests == ['choice'] * (i + 1)

        # Only the last requested action may run, even after switching from a save to a new company.
        click(create)
        click(screen.locator('#disagree-btn'))
        page.locator('#registry[open]').wait_for()
        assert js("!history.state?.factoryDialog&&!gameId&&localStorage.fixture==='no'")
        assert page.context.pages == [page] and requests == ['choice'] * 4 and not failures, failures
        page.close()
        return
    click(page.locator('#gameList [data-game="main"]' if saved else '#newCompany'))
    if not preview and mode not in ('github', 'no-services', 'no-cmp', 'silent', 'cached-no'):
        screen.wait_for()
        check_policy(screen.locator('a'))
        assert js("""()=>{
            const heading=document.querySelector('#qc-cmp2-ui .span-heading')
            const title=heading.closest('figure').parentElement
            const reference=getComputedStyle(document.querySelector('#imprint .title'))
            const style=id=>getComputedStyle(document.getElementById(id))
            const actions=Array.from(document.querySelectorAll('.qc-cmp2-summary-buttons button'))
            return title.offsetHeight===parseInt(reference.minHeight)&&title.offsetWidth===document.getElementById('qc-cmp2-ui').clientWidth&&
                actions.every(b=>b.offsetHeight===actions[0].offsetHeight&&Math.abs(b.offsetWidth-actions[0].offsetWidth)<=1)&&
                getComputedStyle(heading).fontSize===reference.fontSize&&getComputedStyle(heading).textAlign==='left'&&
                getComputedStyle(document.querySelector('#accept-btn span')).fontWeight==='900'&&
                style('accept-btn').backgroundImage.includes('rgb(94, 212, 147)')&&
                style('disagree-btn').backgroundImage.includes('rgb(255, 172, 149)')&&
                style('more-options-btn').backgroundImage.includes('rgb(196, 227, 239)')
        }""")
        assert requests == ['choice'] and page.locator('#games[open]').is_visible()
        assert js('!gameId&&!registry.open')
        note = check_hilde('Ich mach hier den Papierkram im Spiel. Wir sehen uns noch öfter.')
        if mode == 'decline' and touch:
            click(screen.locator('#more-options-btn'))
            assert not note.is_visible() and js('games.open&&games.inert&&!registry.open&&!localStorage.fixture')
            for w, h in [(320, 640), (720, 390), (390, 844)]:
                page.set_viewport_size(dict(width=w, height=h))
                assert screen.evaluate("""ui=>{
                    const list=ui.querySelector('.qc-cmp2-scrollable-section')
                    const actions=ui.querySelectorAll('.qc-cmp2-header-links button,.qc-cmp2-footer button')
                    return list.clientHeight>45&&list.scrollHeight>list.clientHeight&&ui.scrollWidth<=ui.clientWidth&&
                        [...actions].every(b=>{
                            const r=b.getBoundingClientRect()
                            return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
                        })
                }""")
            click(screen.locator('#save-and-exit'))
        else:
            click(screen.locator('#disagree-btn' if mode == 'decline' else '#accept-btn'))
        screen.wait_for(state='hidden')
        assert not note.count()
    if mode == 'partial':
        js("""()=>{
            for(const patch of [{gdprApplies:false},{vendor:{consents:{333:false}}},{publisher:{}},
                               {purpose:{consents:{1:true,2:true}}},{tcString:''},{cmpStatus:'error'}]) {
                const approved={consents:{1:true,2:true,7:true}}
                listener({gdprApplies:true,cmpStatus:'loaded',eventStatus:'tcloaded',tcString:'test',
                          vendor:{consents:{333:true}},purpose:approved,publisher:approved,...patch},true)
                if(paperSupport({classList:{contains:()=>false}},{month:0},true)) throw Error('Incomplete consent')
            }
        }""")

    if saved:
        page.wait_for_function("gameId==='main'&&hasControl")
        assert js("state.identity.companyName==='Froschwerke'&&!games.open&&!registry.open")
    else:
        page.locator('#registry[open]').wait_for()
        found_company(page)
    js('setSpeed(0)')
    assert 'sdk' not in requests
    department(page, 'paper', touch=touch)
    paper = page.locator('#win-paper')
    assert not paper.locator('#paperSupportChoice,.paper-support,[data-action=paperMode]').count()
    slot = paper.locator('ftd-banner:visible')
    retro = paper.locator('.advert')
    joke = retro.inner_text()
    assert js('state.news[0].ad') in joke
    assert len(services) == (0 if preview or mode == 'github' else 1), services
    if mode in ('github', 'no-services', 'no-cmp', 'silent', 'cached-no', 'decline', 'partial') or width == 320:
        assert not slot.count() and requests == ([] if preview or mode in ('github', 'no-services') else ['choice']), requests
    else:
        reasons = {'empty': 'Kein Gebot', 'blocked': 'Prebid konnte nicht geladen werden',
                   'network': 'Verbindungsfehler', 'http': 'HTTP 403', 'timeout': 'Zeitlimit für Gebote erreicht',
                   'render': 'Darstellung fehlgeschlagen'}
        if mode in reasons:
            slot.scroll_into_view_if_needed()
            page.wait_for_function("reason=>factoryReport(state).includes(reason+' · Eigenanzeige')", arg=reasons[mode])
            report = js('factoryReport(state)')
            assert 'Zeitungswerbung · ' in report and ('320 × 100' if touch else '300 × 250') in report
            assert 'private-' not in report and 'HTTP 500' not in report
            assert not js("serialize(state).includes('Eigenanzeige')")
            print_ad = slot.locator('.house-ad')
            assert print_ad.is_visible() and not paper.locator('iframe').count()
            assert print_ad.locator('strong').inner_text() not in joke
            assert slot.evaluate('e=>e.offsetHeight') == (119 if touch else 269)
            if '--capture' in sys.argv and mode == 'empty':
                paper.screenshot(path=dist / f'house-ad-{width}.png')

            # The printer uses existing translations and never reruns an auction on language change.
            if mode == 'empty':
                for code in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
                    js('code=>{languageChoice=code;updateLanguage()}', code)
                    assert print_ad.locator('span').inner_text()
                    assert slot.locator('small').inner_text().lower() == js("tr('ANZEIGE')").lower()
                    assert slot.evaluate('e=>e.offsetHeight') == (119 if touch else 269)

                    # Check even the classifieds translated as a single sentence without a headline.
                    assert slot.evaluate("""slot=>{
                        const original=slot.issue
                        const ad=slot.querySelector('.house-ad')
                        const options=newspaperAds.filter(text=>text.includes(' • ')).concat(classifiedCampaigns.map(ad=>ad.text))
                        try {
                            return options.length>=100&&options.every(houseAd=>{
                                slot.issue={houseAd}
                                slot.refreshLabel()
                                return ad.firstChild.textContent&&ad.lastChild.textContent&&
                                    ad.scrollHeight<=ad.clientHeight+1&&ad.scrollWidth<=ad.clientWidth+1
                            })
                        } finally {
                            slot.issue=original
                            slot.refreshLabel()
                        }
                    }"""), code
            assert len(calls) == (0 if mode == 'blocked' else 1)
        elif mode == 'late':
            page.wait_for_function('typeof window.finishBid==="function"')
            js("localStorage.fixture='no';report('useractioncomplete');finishBid()")
            assert not paper.locator('ftd-banner,iframe').count()
        else:
            slot.scroll_into_view_if_needed()
            frame = slot.locator('iframe')
            frame.content_frame.locator('.creative' if preview else 'strong:text("Test")').wait_for()
            size = frame.evaluate('f=>[f.clientWidth,f.clientHeight]')
            assert size == ([320, 100] if touch else [300, 250]), size
            assert not slot.locator('.house-ad').count()
            if not preview:
                assert 'Banner eingeblendet' in js('factoryReport(state)')
            assert frame.content_frame.locator('body').evaluate('()=>{try{void parent.document;return false}catch{return true}}')
            if '--capture' in sys.argv and preview:
                paper.screenshot(path=dist / f'paper-{width}.png')
        assert requests == (['press-preview.html'] if preview else ['choice', 'sdk']), requests
    assert retro.inner_text() == joke and not failures, failures
    assert paper.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    if mode == 'live':
        size = '320,100' if touch else '300,250'
        expected = 'slot:["newspaper",[{"bidder":"inmobi","params":{"plc":"10000935789"}}],' + size + ']'
        assert calls == [expected], calls

        # A regular redraw or language change must not reload the paid frame.
        original = frame.element_handle()
        js('updateUI(true)')
        assert original.evaluate('f=>f.isConnected') and calls == [expected]
        for language in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            js('code=>{languageChoice=code;updateLanguage()}', language)
            assert original.evaluate('f=>f.isConnected')
            assert slot.locator('small').text_content() == frame.get_attribute('title') == js("tr('Werbung')")
        assert requests == ['choice', 'sdk'] and calls == [expected]
        assert retro.inner_text() == joke

        # Reopening an issue, a rapid new issue and browsing the archive must not sell another impression.
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        assert not slot.count()
        js("""()=>{
            state.month++
            state.time=state.month*MONTH
            publish(state)
            state.news[0].extra=false
            updateUI(true)
        }""")
        paper.locator('[data-action=today]').click()
        assert not slot.count()
        paper.locator('[data-action=older]').click()
        assert not slot.count() and requests == ['choice', 'sdk']

        # Consent is re-read from Choice on reload. Automatic and special editions remain local.
        page.reload(timeout=60000)
        page.wait_for_function("typeof listener==='function'")
        assert not screen.count() and js('!!gameId&&!games.open')
        js("""()=>{
            setSpeed(0)
            state.news[0].extra=true
            openPanel('paper')
        }""")
        assert not slot.count()
        page.keyboard.press('Escape')
        js("state.news[0].extra=false;automaticWindow(state,'paper');updateUI(true)")
        assert not slot.count()
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        slot.scroll_into_view_if_needed()
        slot.locator('iframe').content_frame.locator('strong:text("Test")').wait_for()
        assert requests == ['choice', 'sdk'] * 2 and calls == [expected] * 2

        # Reopening settings adds Choice's own close control. Its wrapper must not cover the title or text.
        click(page.locator('#gameMenu'))
        click(page.locator('#showImprint'))
        check_policy(page.locator('#privacyLink'), '#de')
        click(page.locator('#privacySettings'))
        check_hilde('Hier können Sie Ihre Meinung ändern.')
        assert screen.evaluate("""ui=>{
            const title=ui.querySelector('.span-heading')
            const bar=title.closest('figure').parentElement.getBoundingClientRect()
            const label=title.getBoundingClientRect()
            const close=ui.querySelector('.qc-cmp2-close').getBoundingClientRect()
            return close.left>=label.right&&close.right<=bar.right&&close.top>=bar.top&&close.bottom<=bar.bottom&&
                title.contains(document.elementFromPoint(label.left+10,label.top+8))
        }""")

        # Back and close sit side by side and keep their separate destinations.
        click(screen.get_by_role('button', name='Partner'))
        back = screen.locator('.qc-cmp2-home-button')
        assert back.evaluate("""button=>{
            const close=document.querySelector('.qc-cmp2-close-icon').getBoundingClientRect()
            const b=button.getBoundingClientRect()
            return b.right<close.left&&b.top===close.top&&b.height===close.height&&
                getComputedStyle(button).backgroundColor==='rgb(228, 240, 243)'
        }""")
        click(back)
        assert not back.count() and screen.is_visible()
        click(screen.locator('.qc-cmp2-close-icon'))
        screen.wait_for(state='detached')
        assert page.locator('#imprint[open]').is_visible() and js("localStorage.fixture==='yes'")

        # Withdraw permission through the same settings on mouse and touch.
        click(page.locator('#privacySettings'))
        check_hilde('Hier können Sie Ihre Meinung ändern.')
        click(screen.locator('#reject-all-btn'))
        click(screen.locator('#save-and-exit'))
        assert page.locator('#imprint[open]').is_visible() and not paper.locator('iframe').count()
        click(page.locator('#closeImprint'))
        click(page.locator('#leaveGames'))
        assert js('state.news[0].ad') in retro.inner_text()
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        assert not slot.count() and js('speed===0')
    assert not failures, failures
    page.close()


lines = (site / 'ads.txt').read_text().splitlines()
assert lines[:2] == [
    'inmobi.com, 26cadab88b1b400baee8ed4e0552c348, DIRECT, 83e75a7ae333ca9d',
    'playgama.com, p_95262761-8f37-402a-817f-3e24f435ff2c, DIRECT',
]
assert len(lines) == len(set(lines)) == 38 and all(', RESELLER' in line for line in lines[2:])
portable = (dist / 'Factory.html').read_text()
for token in ['playgama.com/ads/', 'InMobi', 'Cloudflare', 'prebid.js@', 'factory-services.js', '__tcfapi',
              'privacySettings', 'privacyLink', 'privacyRemarks', 'webAnalyticsConsent', 'cmp.inmobi.com']:
    assert token not in portable, token
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for mode, width in [('preview', 1366), ('preview', 390), ('preview', 320), ('github', 1366),
                                ('live', 1366), ('live', 360), ('empty', 1366), ('blocked', 1366), ('late', 1366),
                                ('empty', 360), ('http', 1366), ('network', 390), ('timeout', 1366), ('render', 390),
                                ('no-services', 390), ('no-cmp', 390), ('silent', 1366), ('decline', 390), ('decline', 1366),
                                ('cached-no', 390), ('partial', 1366), ('languages', 390), ('back', 1366), ('back', 390)]:
                print(engine.name, mode, width, flush=True)
                check(browser, mode, width)
