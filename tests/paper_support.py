"""Use the packed site with all requests intercepted, including Zaraz and Prebid."""
import json
import sys
from base64 import b64encode
from hashlib import sha384
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from founding import department, found_company
from zaraz import config, cmp_script, consent_purposes, consent_scope, script_url as choice


dist = Path(__file__).resolve().parents[1] / 'dist'
site = dist / 'site'
origin = 'https://playftd.com'
sdk = ('https://cdn.jsdelivr.net/npm/prebid.js@11.60.0/dist/bundle.js'
       '?modules=playgamaBidAdapter,consentManagementTcf,tcfControl,safeRendering')
integrity = 'sha384-7x9WqU8JbJ0MvzpUFNGxrHJCmeK8UItUQfYMjzxWIL7kzEC5J9GZrmPwsckhuU7Z'

exchange_sdk = 'https://api.crossindie.com/embed.js'
exchange_integrity = 'sha384-6/p+Seez6Cu9LrnKip3wnZ7zKsyajbxUaZgtsnbOsc8ZS6yJjKew3+iugcEiP9Zl'
exchange_script = """
window.CrossIndie={async createBanner({el,appId,apiBase,category,format,lang,video}) {
    if(el!=='crossindie-banner'||appId!=='39beede2-a55e-4729-aa7c-ce99b30d1234'||category!=='game'||lang!=='de'||video!==false) throw Error('Widget options')
    const response=await fetch(apiBase+'/ad-fixture?format='+format)
    if(!response.ok||response.status===204) return false
    const ad=document.createElement('a')
    ad.href='https://game.example/'
    ad.target='_blank'
    ad.style.cssText='display:grid;place-items:center;background:#18211b;color:white;height:100vh'
    ad.textContent='Other indie game'
    document.getElementById(el).append(ad)
    return true
}}
"""

# Match the auction and isolated rendering contract without sending any live traffic.
auction_script = """
const pb=window.pbjs
let denyBid
pb.setConfig=options=>{
    if(options.deviceAccess!==false||options.userSync.syncEnabled!==false||
        !options.safeRendering.exclusive||options.consentManagement.gdpr.cmpApi!=='iab') throw Error('Prebid config')
    const activities=options.allowActivities
    if(['accessDevice','syncUser','transmitEids','transmitPreciseGeo','transmitTid','transmitUfpd']
        .some(name=>activities[name]?.default!==false)) throw Error('Profile and storage blocking')
    denyBid=activities.fetchBids.rules[0].condition
    if(!denyBid({componentName:'inmobi'})) throw Error('Inactive advertiser may bid')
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
    if(denyBid({componentName:unit.bids[0].bidder})) throw Error('Blocked active auction')
    const [w,h]=unit.mediaTypes.banner.sizes[0]
    console.log('slot:'+JSON.stringify([unit.code,unit.bids,w,h]))
    if(['empty','network','http','timeout'].includes('MODE')) return {bids:{},auctionId,timedOut:'MODE'==='timeout'}
    if('MODE'==='late') await new Promise(resolve=>window.finishBid=resolve)
    return {bids:{[unit.code]:{bids:[{adId:'sample',bidderCode:'playgama',width:w,height:h,element:unit.element}]}}}
}
pb.onEvent=(name,fn)=>pb[name]=fn
pb.offEvent=name=>delete pb[name]
pb.renderBid=bid=>{
    const frame=document.createElement('iframe')
    frame.sandbox='allow-scripts'
    frame.srcdoc='<strong>Test</strong><script>window.creativeLoad=Math.random()</script>'
    bid.element.append(frame)
    if('MODE'==='render') setTimeout(()=>pb.adRenderFailed({bid}),30)
    else pb.adRenderSucceeded({bid})
}
pb.que.forEach(fn=>fn())
"""


def check(browser, mode, width):
    touch = width < 500
    cdp_touch = touch and browser.browser_type.name == 'chromium'
    preview = mode == 'preview'
    # Exercise the actual Pages bundle on CI, third-party and look-alike origins.
    host = {'github': 'https://sttts.github.io', 'ci': 'http://localhost:8000',
            'mirror': 'https://factory.example.org', 'staging': 'https://staging.playftd.com'}.get(mode, origin)
    external = host != origin
    use_services = not external and not preview
    page = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=touch, locale='de-DE')
    page.set_default_timeout(6000)
    failures, calls, requests, services = [], [], [], []
    page.on('pageerror', lambda error: failures.append(str(error)))
    page.on('console', lambda msg: calls.append(msg.text) if msg.text.startswith('slot:') else None)
    exchange = mode.startswith('exchange-')
    exchange_calls = []
    exchange_mock_integrity = 'sha384-' + b64encode(sha384(exchange_script.encode()).digest()).decode()
    scenario = mode.removeprefix('exchange-')
    bid_mode = {'show': 'empty', 'legacy': 'empty', 'paid': 'live', 'no-fill': 'empty', 'sdk-error': 'empty', 'scope-close': 'empty',
                'only': 'live', 'withdraw': 'late'}.get(scenario, scenario)
    mock = auction_script.replace('MODE', bid_mode)
    mock_integrity = 'sha384-' + b64encode(sha384(mock.encode()).digest()).decode()

    def handle(route):
        url = urlsplit(route.request.url)
        if route.request.url == choice:
            requests.append('choice')
            if mode == 'no-cmp':
                return route.abort()
            if mode == 'quota':
                return route.fulfill(status=429, content_type='text/plain', body='limit reached')
            if mode == 'silent':
                return route.fulfill(content_type='application/javascript', body='/* No callbacks */')
            if mode == 'scope-mismatch':
                old = {**config, 'purposesWithTranslations': {k: v for k, v in config['purposesWithTranslations'].items() if k != 'oBmD'}}
                return route.fulfill(content_type='application/javascript', body=cmp_script.replace(json.dumps(config), json.dumps(old)))
            if mode == 'scope-vendor':
                old = cmp_script.replace("'CrossIndie']", "'Previous provider']")
                return route.fulfill(content_type='application/javascript', body=old)
            return route.fulfill(content_type='application/javascript', body=cmp_script)
        if route.request.url == exchange_sdk:
            requests.append('crossindie')
            if mode == 'exchange-sdk-error':
                return route.abort()
            return route.fulfill(content_type='application/javascript', body=exchange_script,
                                 headers={'Access-Control-Allow-Origin': '*'})
        if url.netloc == 'api.crossindie.com' and url.path == '/ad-fixture':
            exchange_calls.append(url.query.removeprefix('format='))
            return route.fulfill(status=204 if mode == 'exchange-no-fill' else 200,
                                 headers={'Access-Control-Allow-Origin': '*'})
        # Beacon integrity, consent and withdrawal are covered separately in web_analytics.py.
        if route.request.url == 'https://static.cloudflareinsights.com/beacon.min.js':
            if not use_services or mode in ('decline', 'no-cmp', 'silent', 'quota', 'cached-no', 'back', 'languages'):
                failures.append(route.request.url)
            return route.abort()
        if route.request.url == sdk:
            requests.append('sdk')
            if bid_mode == 'blocked':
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
            source = source.replace(integrity.encode(), mock_integrity.encode())
            assert source.count(exchange_integrity.encode()) == 1
            source = source.replace(exchange_integrity.encode(), exchange_mock_integrity.encode())
            return route.fulfill(content_type='application/javascript', body=source)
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
        assert note.locator('b').inner_text() == 'Hilde Band · Vorzimmer' and note.locator('.hilde-portrait').is_visible()
        assert message in note.inner_text()
        assert note.evaluate("""note=>{
            const n=note.getBoundingClientRect()
            const box=document.querySelector('#privacyDialog > section').getBoundingClientRect()
            return n.top>=0&&n.left>=0&&n.bottom<=innerHeight&&n.right<=innerWidth&&
                (innerWidth>=761?n.right<=box.left:n.bottom<=box.top)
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
    screen = page.locator('#privacyDialog[open]')
    provider = screen.frame_locator('iframe')
    saved = mode in ('cached-no', 'back', 'auto-resume') or (mode == 'live' and touch) or (mode == 'decline' and not touch)

    # Browsing the splash, legal notice and interview must not start any consent or ad requests.
    assert page.locator('#games[open]').is_visible() and not screen.count() and not requests and not services
    if external:
        assert not page.locator('#privacy,#privacyNotice').count()
        assert js("!window.beforePlay && !window.paperSupport && !customElements.get('ftd-banner')")
    if mode == 'languages':
        # Match the selected game language even when the browser still requests German.
        for code in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            js("code=>localStorage.setItem('factory-language',code)", code)
            page.reload(timeout=60000)
            click(page.locator('#newCompany'))
            screen.wait_for()
            assert js("privacyDialog.querySelector('iframe').contentWindow.locale.split('-')[0]") == code
            assert js("document.documentElement.lang") == ('zh-Hans' if code == 'zh' else code)
            note = page.locator('.privacy-note > div > span')
            note.wait_for()
            assert note.text_content() == js("tr(privacyIntro)"), code
            locale = next(key for key in config['buttonTextTranslations']['accept_all'] if key.startswith(code + '-'))
            assert provider.locator('#accept').inner_text() == js("tr('Alle akzeptieren')")
            assert provider.locator('summary .ftd-purpose').first.inner_text() == config['purposesWithTranslations']['ftdWeb1']['name'][locale]
            assert provider.locator('summary .ftd-purpose').last.inner_text() == config['purposesWithTranslations']['oBmD']['name'][locale]
            assert provider.locator('.request:visible').count() == 4
            assert provider.locator('.mail-art:visible').count() == 4
            assert provider.locator('.request p').all_text_contents() == js("privacyRequests.map(tr)")
            click(provider.locator('.ftd-settings'))
            assert note.text_content() == js("tr(privacyOptions)")
            assert provider.locator('input:visible').count() == 4
            assert provider.locator('.cf_consent-buttons button:visible').count() == 1
            assert provider.locator('.ftd-stage').inner_text() == js("tr('Auswahl übernehmen')")
            assert provider.locator('.ftd-provider').all_inner_texts() == ['Cloudflare', 'Playgama', 'CrossIndie']
            assert provider.locator('details').last.locator('p').first.inner_text() == config['purposesWithTranslations']['oBmD']['description'][locale]
            assert provider.locator('.ftd-partner-policy a:visible').count() == 3
            off = provider.locator('#ftdWeb1').evaluate("e=>getComputedStyle(e,'::after').content")
            assert off.strip('"') == js("tr('Aus')")
            click(screen.locator('#privacyBack'))
            assert note.text_content() == js("tr(privacyIntro)")
            click(provider.locator('.ftd-settings'))
            click(provider.locator('#VakN'))
            click(provider.locator('.ftd-stage'))
            assert note.text_content() == js('tr(privacyOmitted)'), code
            click(provider.locator('#reject'))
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
    if mode in ('quota', 'exchange-legacy'):
        # The previous consent cookie could allow Playgama but had no CrossIndie field.
        js("localStorage.fixture='yes'")
    if mode == 'cached-no':
        js("scope=>{localStorage.fixture='no';localStorage.setItem('factory-consent-scope',scope)}", consent_scope())
    if mode.startswith('scope-'):
        scope_key = 'factory-consent-scope'
        # A previous release may have accepted every then-known purpose or refused every purpose.
        prior = mode != 'scope-reject'
        js("""([accepted,scope])=>{
            localStorage.fixture=accepted?'yes':'no'
            localStorage.fixtureChoices=JSON.stringify({ftdWeb1:accepted,ftdGame1:accepted,VakN:accepted})
            localStorage.setItem('factory-consent-scope',scope)
        }""", [prior, consent_scope() if mode == 'scope-mismatch' else 'old-scope'])
        if mode == 'scope-close':
            old_purposes = consent_purposes()
            old_purposes.pop('oBmD')
            old_purposes['ftdWeb1'] = 'previous-scope'
            js("""purposes=>{
                localStorage.setItem('factory-consent-review',JSON.stringify({purposes}))
                localStorage.fixtureChoices=JSON.stringify({ftdWeb1:true,ftdGame1:true,VakN:true,oBmD:true})
            }""", old_purposes)
        click(page.locator('#newCompany'))
        if mode == 'scope-mismatch':
            page.locator('#registry[open]').wait_for()
            assert not screen.count() and js("privacySettings.hidden&&!window.__tcfapi&&!paperSupport({},{month:0})")
            assert requests == ['choice'] and not failures, (requests, failures)
            page.close()
            return
        screen.wait_for()
        assert js("!registry.open&&!gameId&&!paperSupport({},{month:0})")
        assert js("localStorage.getItem('factory-consent-scope')") == 'old-scope'
        if mode == 'scope-close':
            key = screen.get_by_role('button', name='Bisherige Auswahl behalten')
            click(provider.locator('.ftd-settings'))
            assert not provider.locator('input[data-purpose-id]:checked').count()
            click(provider.locator('#oBmD'))
            click(provider.locator('.ftd-stage'))
            click(key)
            page.locator('#registry[open]').wait_for()
            assert js("localStorage.getItem('factory-consent-scope')==='old-scope'&&!!paperSupport({},{month:0})")
            assert js("!privacyDialog.querySelector('iframe').contentWindow.submissions.length")
            assert js("!document.querySelector('script[data-cf-beacon]')")
            found_company(page, touch=touch)
            page.reload(timeout=60000)
            page.wait_for_function("gameId && hasControl && typeof window.__tcfapi==='function' && paperSupport({},{month:0})")
            assert not screen.count() and js("!document.querySelector('script[data-cf-beacon]')")
            js('setSpeed(0)')
            click(page.locator('#gameMenu'))
            click(page.locator('#showImprint'))
            click(page.locator('#privacySettings'))
            click(provider.locator('.ftd-settings'))
            assert provider.locator('#VakN').is_checked()
            assert not provider.locator('#oBmD').is_checked() and not provider.locator('#ftdWeb1').is_checked()
            click(screen.locator('#privacyBack'))
            click(screen.locator('#privacyBack'))
            screen.wait_for(state='detached')
            click(page.locator('#closeImprint'))
            click(page.locator('#leaveGames'))
            department(page, 'paper', touch=touch)
            page.locator('ftd-banner:visible').scroll_into_view_if_needed()
            page.wait_for_function("factoryReport(state).includes('Kein Gebot · Eigenanzeige')")
            assert requests == ['choice', 'choice', 'sdk'] and not failures, (requests, failures)
            page.close()
            return
        if mode == 'scope-vendor':
            click(provider.locator('#accept'))
            page.locator('#registry[open]').wait_for()
            assert js("localStorage.getItem('factory-consent-scope')==='old-scope'&&!paperSupport({},{month:0})")
            assert requests == ['choice'] and not failures, (requests, failures)
            page.close()
            return
        assert requests == ['choice'] and provider.locator('.ftd-purpose').last.text_content() == 'Spieleempfehlungen in der Zeitung'
        click(provider.locator('#accept' if prior else '#reject'))
        page.locator('#registry[open]').wait_for()
        assert js("JSON.parse(localStorage.fixtureChoices)") == dict.fromkeys(('ftdWeb1', 'ftdGame1', 'VakN', 'oBmD'), prior)
        assert js("localStorage.getItem('factory-consent-scope')") == consent_scope()
        found_company(page, touch=touch)
        page.reload(timeout=60000)
        page.wait_for_function("gameId && hasControl && typeof window.__tcfapi==='function'")
        assert not screen.count() and not js("privacyDialog.querySelector('iframe').contentWindow.submissions.length")
        assert js("!!paperSupport({},{month:0})") is prior
        assert requests.count('choice') == 2 and 'sdk' not in requests and not failures, (requests, failures)
        page.close()
        return
    if mode == 'auto-resume':
        click(page.locator('#gameList [data-game="main"]'))
        click(provider.locator('#reject'))
        page.wait_for_function("gameId==='main'&&hasControl")

        # An expired choice must be requested again after an ordinary reload of the selected company.
        js("localStorage.removeItem('fixture')")
        page.reload(timeout=60000)
        screen.wait_for()
        check_hilde('Die Hauspost hat den Neustart ebenfalls überlebt.')
        assert page.locator('#privacyBack').is_hidden()
        assert js("gameId==='main'&&!games.open&&!registry.open&&!localStorage.fixture")
        click(provider.locator('#reject'))
        screen.wait_for(state='detached')
        assert js("gameId==='main'&&localStorage.fixture==='no'")
        assert requests == ['choice'] * 2 and not failures, failures
        page.close()
        return
    if mode == 'back':
        slot = page.locator('#gameList [data-game="main"]')
        create = page.locator('#newCompany')
        original = js("localStorage.getItem('factory-resume')")

        # Back from the policy must restore this very consent screen, without a second tab or decision.
        click(slot)
        screen.wait_for()
        check_hilde('Ihre Fabrik hat auf Sie gewartet.')
        if cdp_touch:
            # Only the title drag should cancel native scrolling. The very next tap must open the notice.
            js("""()=>{
                window.titleTouches=[]
                window.addEventListener('touchstart',e=>titleTouches.push(e.defaultPrevented))
            }""")
        move_title(screen.locator('.title'), 30)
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
            assert note.locator('b + span').text_content().startswith('Den Schlüssel zum Aktenschrank')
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
            if i:
                click(provider.locator('.ftd-settings'))
                click(provider.locator('#ftdWeb1'))
                frame = screen.locator('iframe')
                assert frame.evaluate("f=>f.contentWindow.submissions.length") == 0
                if i == 1:
                    click(screen.get_by_role('button', name='Einzelauswahl abbrechen'))
                else:
                    page.keyboard.press('Escape')
                assert key.is_visible() and provider.locator('#accept').is_visible()
                assert provider.locator('.ftd-excluded:visible').count() == 0
            with page.expect_event('domcontentloaded', timeout=30000):
                if i == 0:
                    page.go_back()
                else:
                    click(key)
            trigger.wait_for()
            assert js("games.open&&!games.inert&&!registry.open&&!gameId&&!localStorage.fixture")
            assert js("localStorage.getItem('factory-resume')") == original
            assert trigger.evaluate("button=>document.activeElement===button")
            assert requests == ['choice'] * (i + 1)

        # Only the last requested action may run, even after switching from a save to a new company.
        click(create)
        click(provider.locator('#reject'))
        page.locator('#registry[open]').wait_for()
        assert js("!history.state?.factoryDialog&&!gameId&&localStorage.fixture==='no'")
        assert page.context.pages == [page] and requests == ['choice'] * 4 and not failures, failures
        page.close()
        return
    click(page.locator('#gameList [data-game="main"]' if saved else '#newCompany'))
    if use_services and mode not in ('no-services', 'no-cmp', 'quota', 'silent', 'cached-no'):
        screen.wait_for()
        check_policy(screen.locator('.title a'))
        assert js("""()=>{
            const title=document.querySelector('#privacyDialog .title')
            const reference=getComputedStyle(document.querySelector('#imprint .title'))
            const frame=document.querySelector('#privacyDialog iframe')
            const doc=frame.contentDocument.querySelector('.cf_modal_container').shadowRoot
            const actions=[...doc.querySelectorAll('.cf_consent-buttons button')].filter(b=>b.offsetWidth)
            const style=id=>getComputedStyle(doc.getElementById(id))
            const axis='left'
            const order=['reject','','accept']
            if(!doc.querySelector('.memo')?.offsetWidth||doc.querySelectorAll('.mail-art').length!==4||
                doc.querySelectorAll('.request').length!==4||!doc.querySelector('.cf_consent-intro').offsetWidth) return false
            if(actions.some((b,i)=>b.id!==order[i]||i&&b.getBoundingClientRect()[axis]<=actions[i-1].getBoundingClientRect()[axis])) return false
            if(actions.length!==3||doc.querySelector('input').offsetWidth||doc.querySelector('#save').offsetWidth||
                doc.querySelector('.ftd-settings').textContent!=='Einzeln auswählen'||doc.querySelector('#accept').textContent!=='Alle akzeptieren'||
                style('reject').fontWeight!=='700'||style('reject').boxShadow.includes('1.5px')||
                style('accept').fontWeight!=='900'||!style('accept').backgroundImage.includes('rgb(94, 212, 147)')||
                !style('accept').boxShadow.includes('1.5px')||!style('reject').backgroundImage.includes('rgb(255, 196, 174)')||
                getComputedStyle(doc.querySelector('.ftd-settings')).backgroundColor!=='rgb(228, 240, 243)') return false
            return title.offsetHeight>=parseInt(reference.minHeight)&&title.offsetWidth===frame.clientWidth&&
                actions.every(b=>b.offsetHeight>=40&&Math.abs(b.offsetWidth-actions[0].offsetWidth)<=1)&&
                getComputedStyle(title).fontSize===reference.fontSize&&getComputedStyle(title.querySelector('strong')).textAlign==='left'
        }""")
        assert requests == ['choice'] and page.locator('#games[open]').is_visible()
        assert js('!gameId&&!registry.open')
        note = check_hilde('Ihre Fabrik hat auf Sie gewartet.' if saved else 'Schauen Sie noch mal drüber?')
        if not saved:
            assert 'Ihren Papierkram' in note.inner_text()
        assert 'Ab acht Stunden zählt das Laden als Schicht.' in provider.locator('.request').first.inner_text()
        if mode == 'decline' and touch:
            click(provider.locator('.ftd-settings'))
            assert note.is_visible() and js('games.open&&games.inert&&!registry.open&&!localStorage.fixture')
            for w, h in [(320, 640), (720, 390), (390, 844)]:
                page.set_viewport_size(dict(width=w, height=h))
                assert screen.evaluate("""ui=>{
                    const host=ui.querySelector('iframe').contentDocument
                    const doc=host.querySelector('.cf_modal_container').shadowRoot
                    const list=doc.querySelector('.copy')
                    const actions=[...doc.querySelectorAll('.cf_consent-buttons button')].filter(b=>b.offsetWidth)
                    return list.clientHeight>45&&(list.scrollHeight<=list.clientHeight||getComputedStyle(list).overflowY==='auto')&&
                        ui.scrollWidth<=ui.clientWidth&&host.body.scrollWidth<=host.body.clientWidth&&
                        actions.length===1&&actions.every(b=>{
                            const r=b.getBoundingClientRect()
                            return r.left>=0&&r.right<=host.body.clientWidth&&r.bottom<=ui.querySelector('iframe').clientHeight&&
                                b.scrollWidth<=b.clientWidth&&doc.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b
                        })
                }""")
            assert provider.locator('.cf_consent-element:visible').count() == 4

            # The illustrated flow only applies to the known providers and purposes.
            modal = provider.locator('.cf_modal')
            for selector in ['#cf_modal_body ul', '#cf_modal_vendors ul']:
                modal.evaluate("""(m,selector)=>{
                    const extra=document.createElement('li')
                    extra.className='cf_consent-element'
                    if(selector.includes('vendors')) extra.innerHTML='<input data-vendor-id="another-vendor">'
                    else extra.textContent='Other purpose'
                    m.querySelector(selector).append(extra)
                }""", selector)
                assert provider.locator('.ftd-settings').is_hidden() and provider.locator('#accept').is_visible()
                assert provider.locator('#save').is_visible() and provider.locator('#vendors').is_visible()
                modal.evaluate("(m,selector)=>m.querySelector(selector).lastElementChild.remove()", selector)
                assert provider.locator('.ftd-settings').is_visible() and not js('localStorage.fixture')
            assert provider.locator('#vendors').is_hidden()

            # An individual draft starts off. Staging and editing do not commit a native choice.
            click(provider.locator('.ftd-settings'))
            assert not provider.locator('input[data-purpose-id]:checked').count()
            click(provider.locator('#ftdGame1'))
            assert note.locator('b + span').text_content() == js('tr(privacyReplies[1])')
            click(provider.locator('.ftd-stage'))
            assert not provider.locator('input:visible').count() and js('!localStorage.fixture')
            assert provider.locator('#accept').is_hidden() and provider.locator('#save').is_visible()
            assert provider.locator('#save').inner_text() == 'Auswahl akzeptieren'
            assert provider.locator('.ftd-excluded:visible').count() == 3
            check_hilde('Die durchgestrichenen Anträge habe ich zur Kenntnis genommen.')

            # Closing the second edit retains the earlier staged choice.
            click(provider.locator('.ftd-settings'))
            assert provider.locator('#ftdGame1').is_checked()
            click(provider.locator('#ftdGame1'))
            click(provider.locator('#VakN'))
            click(screen.locator('#privacyBack'))
            assert provider.locator('.ftd-excluded:visible').count() == 3
            assert provider.locator('#ftdGame1').is_checked() and not provider.locator('#VakN').is_checked()
            assert screen.locator('iframe').evaluate("f=>f.contentWindow.submissions.length") == 0
            click(provider.locator('#save'))
            assert js("JSON.parse(localStorage.fixtureChoices)") == {'ftdWeb1': False, 'ftdGame1': True, 'VakN': False, 'oBmD': False}
        elif mode in ('empty', 'blocked', 'network', 'http', 'timeout', 'render', 'exchange-only', 'exchange-legacy'):
            # Each individual choice leaves the other provider off.
            click(provider.locator('.ftd-settings'))
            purpose = provider.locator('#oBmD' if mode == 'exchange-only' else '#VakN')
            if not purpose.is_checked():
                click(purpose)
            click(provider.locator('.ftd-stage'))
            click(provider.locator('#save'))
        else:
            click(provider.locator('#reject' if mode == 'decline' else '#accept'))
        # The confirmed choice must lead straight to the requested company, without a receipt or a timer.
        screen.wait_for(state='hidden', timeout=1500)
        assert not page.locator('.privacy-filed').count()
        assert not note.count()
    if mode in ('quota', 'silent', 'no-cmp'):
        page.locator('#registry[open]').wait_for()
        assert not screen.count() and js("!window.__tcfapi&&!window.__cfBeacon&&privacySettings.hidden")
    if mode == 'partial':
        js("""()=>{
            const child=privacyDialog.querySelector('iframe').contentWindow
            const placement=()=>paperSupport({},{month:0})
            for(const patch of [{cmpId:1},{gdprApplies:false},{tcString:''},{cmpStatus:'error'}]) {
                child.report('tcloaded',patch,{VakN:true})
                if(placement()) throw Error('Incomplete consent')
            }
            for(const choice of [{ftdAds1:true,VakN:false},{VakN:'true'},{VakN:1},{VakN:false,oBmD:'true'},{VakN:false,oBmD:1}]) {
                child.report('tcloaded',{},choice)
                if(placement()) throw Error('Invalid newspaper consent')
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
    joke = retro.text_content()
    assert js('state.news[0].ad') in joke
    assert len(services) == int(use_services), services
    if exchange:
        slot.scroll_into_view_if_needed()
        report = lambda: js('factoryReport(state)')
        size = 'mobile' if touch else 'rectangle'
        frame = slot.locator('iframe:not([hidden])')

        def game_recommendation(total):
            slot.scroll_into_view_if_needed()
            ad = frame.content_frame.get_by_role('link', name='Other indie game')
            ad.wait_for()
            assert ad.get_attribute('href') == 'https://game.example/'
            assert frame.evaluate('f=>[f.clientWidth,f.clientHeight]') == ([320, 50] if touch else [300, 250])
            assert slot.locator('small').text_content() == js("tr('Werbung')") and not slot.locator('.house-ad').count()
            dimensions = '320 × 50' if touch else '300 × 250'
            assert f'CrossIndie · {dimensions} · Banner eingeblendet' in report(), report()
            assert exchange_calls == [size] * total, (total, exchange_calls, requests)

        if mode == 'exchange-only':
            game_recommendation(1)
            assert requests == ['choice', 'crossindie'] and not calls and 'Playgama' not in report()

            # Resume the same company without asking again or promoting a single choice to both.
            page.reload(timeout=60000)
            page.wait_for_function("gameId && hasControl && typeof window.__tcfapi==='function'")
            assert not screen.count() and not js("privacyDialog.querySelector('iframe').contentWindow.submissions.length")
            department(page, 'paper', touch=touch)
            game_recommendation(2)
            assert requests == ['choice', 'crossindie'] * 2 and not calls
            js("privacyDialog.querySelector('iframe').contentWindow.report('useractioncomplete',{}, {VakN:false,oBmD:false})")
            assert not paper.locator('iframe,ftd-banner').count() and retro.is_visible()
        elif mode == 'exchange-show':
            game_recommendation(1)
            assert retro.text_content() == joke
            old = frame.element_handle()
            js('updateUI(true)')
            assert old.evaluate('f=>f.isConnected') and exchange_calls == [size]
            if '--capture' in sys.argv:
                paper.screenshot(path=dist / f'cross-indie-{width}.png')

            # A page turn gets a new slot. The third opening exercises automatic special editions.
            js("""()=>{
                state.month++
                state.time=state.month*MONTH
                publish(state)
                state.news[0].extra=false
                updateUI(true)
            }""")
            click(paper.locator('[data-action=today]'))
            game_recommendation(2)
            assert not old.evaluate('f=>f.isConnected')
            click(paper.locator('[data-action=older]'))
            game_recommendation(3)
            # Closing the paper before the SDK counts a view must be immediate.
            page.keyboard.press('Escape')
            assert not paper.count()
            js("""()=>{
                const story=printExtra(state,'research',{tech:10})
                automaticWindow(state,'paper',{bundle:[state.editions.pages.indexOf(story)],month:story.month})
            }""")
            assert paper.locator('.folio b').text_content() == 'Sonderausgabe'
            game_recommendation(4)

            # Withdrawal keeps Playgama authorised and destroys the exchange frame immediately.
            js("privacyDialog.querySelector('iframe').contentWindow.report('useractioncomplete',{}, {VakN:true})")
            assert not frame.count() and slot.locator('.house-ad').is_visible()
            page.keyboard.press('Escape')
            department(page, 'paper', touch=touch)
            slot.scroll_into_view_if_needed()
            page.wait_for_function("factoryReport(state).includes('Kein Gebot · Eigenanzeige')")
            assert exchange_calls == [size] * 4
        elif mode == 'exchange-paid':
            frame.content_frame.locator('strong:text("Test")').wait_for()
            assert 'Banner eingeblendet' in report() and 'crossindie' not in requests
        elif mode == 'exchange-withdraw':
            page.wait_for_function('typeof window.finishBid==="function"')
            js("privacyDialog.querySelector('iframe').contentWindow.report('useractioncomplete',{}, {VakN:false,oBmD:true});finishBid()")
            assert not frame.count() and not exchange_calls
            page.keyboard.press('Escape')
            department(page, 'paper', touch=touch)
            game_recommendation(1)
            assert len(calls) == 1
        elif mode in ('exchange-legacy', 'exchange-no-fill', 'exchange-sdk-error'):
            outcome = {'exchange-legacy': 'Kein Gebot', 'exchange-no-fill': 'Keine Empfehlung verfügbar',
                       'exchange-sdk-error': 'SDK konnte nicht geladen werden'}[mode]
            page.wait_for_function("outcome=>factoryReport(state).includes(outcome+' · Eigenanzeige')", arg=outcome)
            assert slot.locator('.house-ad').is_visible() and not frame.count()
            assert ('crossindie' in requests) is (mode != 'exchange-legacy')
            assert exchange_calls == ([size] if mode == 'exchange-no-fill' else [])
        else:
            game_recommendation(1)
            assert requests == ['choice', 'sdk', 'crossindie'] and len(calls) == int(bid_mode != 'blocked')
        if mode != 'exchange-only':
            assert requests[:2] == ['choice', 'sdk'], requests
    elif external or mode in ('no-services', 'no-cmp', 'quota', 'silent', 'cached-no', 'decline', 'partial') or width == 320:
        assert not slot.count() and requests == ([] if not use_services or mode == 'no-services' else ['choice']), requests
        assert retro.is_visible()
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
            assert retro.is_hidden()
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
            if mode == 'empty':
                page.keyboard.press('Escape')
                department(page, 'paper', touch=touch)
                slot.scroll_into_view_if_needed()
                slot.locator('.house-ad').wait_for()
                assert len(calls) == 2 and not paper.locator('iframe').count()
        elif mode == 'late':
            page.wait_for_function('typeof window.finishBid==="function"')
            # A second opening waits for the earlier auction but cannot render its result.
            js('()=>{window.firstBid=window.finishBid}')
            page.keyboard.press('Escape')
            department(page, 'paper', touch=touch)
            slot.scroll_into_view_if_needed()
            slot.locator('.house-ad').wait_for()
            assert len(calls) == 1
            js('firstBid()')
            page.wait_for_function('window.finishBid!==window.firstBid')
            assert len(calls) == 2 and not paper.locator('iframe').count()
            js("localStorage.fixture='no';privacyDialog.querySelector('iframe').contentWindow.report('useractioncomplete');finishBid()")
            assert not paper.locator('ftd-banner,iframe').count()
        else:
            slot.scroll_into_view_if_needed()
            frame = slot.locator('iframe')
            frame.content_frame.locator('.creative' if preview else 'strong:text("Test")').wait_for()
            size = frame.evaluate('f=>[f.clientWidth,f.clientHeight]')
            assert size == ([320, 100] if touch else [300, 250]), size
            assert not slot.locator('.house-ad').count()
            assert retro.is_hidden()
            if not preview:
                assert 'Banner eingeblendet' in js('factoryReport(state)')
            assert frame.content_frame.locator('body').evaluate('()=>{try{void parent.document;return false}catch{return true}}')
            if '--capture' in sys.argv and preview:
                paper.screenshot(path=dist / f'paper-{width}.png')
        assert requests == (['press-preview.html'] if preview else ['choice', 'sdk']), requests
    if mode != 'exchange-show':
        assert retro.text_content() == joke
    assert not failures, failures
    assert paper.locator('.content').evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    if mode == 'live':
        size = '320,100' if touch else '300,250'
        expected = 'slot:["newspaper",[{"bidder":"playgama","params":{"publisherId":"p_95262761-8f37-402a-817f-3e24f435ff2c","adUnitId":"banner-fffc8760"}}],' + size + ']'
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
        assert retro.text_content() == joke

        def verify_auction(total):
            slot.scroll_into_view_if_needed()
            slot.locator('iframe').content_frame.locator('strong:text("Test")').wait_for()
            assert calls == [expected] * total, calls
            assert requests == ['choice', 'sdk'], requests

        # A reading starts again on reopening and each time the reader browses the archive.
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        assert not original.evaluate('f=>f.isConnected')
        verify_auction(2)
        can_cache = js("typeof document.body.moveBefore==='function'")
        mark = slot.locator('iframe').content_frame.locator('body').evaluate('()=>window.creativeLoad')
        assert mark is not None
        js("""()=>{
            state.month++
            state.time=state.month*MONTH
            publish(state)
            state.news[0].extra=false
            updateUI(true)
        }""")
        assert calls == [expected] * 2
        click(paper.locator('[data-action=today]'))
        verify_auction(3)
        click(paper.locator('[data-action=older]'))
        verify_auction(3 if can_cache else 4)
        returned = slot.locator('iframe').content_frame.locator('body').evaluate('()=>window.creativeLoad')
        assert (returned == mark) is can_cache
        click(paper.locator('[data-action=newer]'))
        total = 3 if can_cache else 5
        verify_auction(total)
        if can_cache:
            # The cache runs from the first render, even when the ad was shown a second time.
            js("()=>{const now=performance.now.bind(performance);performance.now=()=>now()+120001}")
            click(paper.locator('[data-action=older]'))
            total += 1
            verify_auction(total)
            js('()=>{delete performance.now}')
            assert slot.locator('iframe').content_frame.locator('body').evaluate('()=>window.creativeLoad') != mark

            if browser.browser_type.name == 'chromium' and not touch:
                # Seven consecutive reads evict the farthest earlier issue.
                js("""()=>{
                    for(let i=0;i<6;i++) {
                        state.month++
                        state.time=state.month*MONTH
                        publish(state)
                        state.news[0].extra=false
                    }
                    updateUI(true)
                }""")
                for _ in range(6):
                    click(paper.locator('[data-action=newer]'))
                    total += 1
                    verify_auction(total)
                assert js("$('#win-paper').sponsorCache.size") == 5
                for _ in range(5):
                    click(paper.locator('[data-action=older]'))
                    verify_auction(total)
                click(paper.locator('[data-action=older]'))
                total += 1
                verify_auction(total)
                assert js("$('#win-paper').sponsorCache.size") == 5

        # A fresh visit can show a banner in an older issue or an automatic special edition.
        page.reload(timeout=60000)
        page.wait_for_function("typeof window.__tcfapi==='function'")
        assert not screen.count() and js('!!gameId&&!games.open')
        if touch:
            js("""()=>{
                setSpeed(0)
                const story=printExtra(state,'research',{tech:10})
                automaticWindow(state,'paper',{bundle:[state.editions.pages.indexOf(story)],month:story.month})
            }""")
            assert paper.locator('.folio b').text_content() == 'Sonderausgabe'
            assert js("$('#win-paper').classList.contains('automatic-window')")
        else:
            js("""()=>{
                setSpeed(0)
                if(!state.month) {
                    state.month=1
                    state.time=MONTH
                    publish(state)
                }
                openPanel('paper',state.month)
                act($('#win-paper'),'older')
            }""")
            assert js('issue<state.month') and paper.locator('[data-action=today]').is_enabled()
        slot.scroll_into_view_if_needed()
        slot.locator('iframe').content_frame.locator('strong:text("Test")').wait_for()
        assert requests == ['choice', 'sdk'] * 2 and calls == [expected] * (total + 1)
        if can_cache and not touch:
            click(paper.locator('[data-action=today]'))
            slot.scroll_into_view_if_needed()
            slot.locator('iframe').content_frame.locator('strong:text("Test")').wait_for()
            assert js("$('#win-paper').sponsorParking.querySelectorAll('iframe').length") == 1

        # The game's close key remains separate from the provider's nested navigation.
        click(page.locator('#gameMenu'))
        click(page.locator('#showImprint'))
        check_policy(page.locator('#privacyLink'), '#de')
        click(page.locator('#privacySettings'))
        check_hilde('Die Mappe ist wieder offen, Chef.')
        click(provider.locator('.ftd-settings'))
        check_hilde('Hier sind die Einzelanträge.')
        assert screen.evaluate('''ui=>{
            const title=ui.querySelector('.title')
            const label=title.querySelector('strong').getBoundingClientRect()
            const close=title.querySelector('button').getBoundingClientRect()
            return close.left>=label.right&&close.right<=title.getBoundingClientRect().right&&
                title.contains(document.elementFromPoint(label.left+10,label.top+8))
        }''')
        assert provider.locator('#VakN').is_visible()
        click(provider.locator('#VakN'))
        click(provider.locator('.ftd-stage'))
        assert screen.is_visible() and provider.locator('#save').is_visible()
        click(screen.locator('#privacyBack'))
        screen.wait_for(state='detached')
        assert page.locator('#imprint[open]').is_visible() and js("localStorage.fixture==='yes'")

        # Withdraw permission through the same settings on mouse and touch.
        click(page.locator('#privacySettings'))
        click(provider.locator('.ftd-settings'))
        check_hilde('Hier sind die Einzelanträge.')
        assert provider.locator('#VakN').is_checked()
        click(provider.locator('#VakN'))
        click(provider.locator('.ftd-stage'))
        click(provider.locator('#save'))
        screen.wait_for(state='detached')
        assert page.locator('#imprint[open]').is_visible() and not paper.locator('iframe').count()
        assert js("!$('#win-paper').sponsorParking?.querySelector('iframe')")
        click(page.locator('#closeImprint'))
        click(page.locator('#leaveGames'))
        assert js('(state.news.find(item=>item.month===issue)||state.news[0]).ad') in retro.inner_text()
        page.keyboard.press('Escape')
        department(page, 'paper', touch=touch)
        # CrossIndie is still authorised. Only the paid provider and its archive were revoked.
        slot.scroll_into_view_if_needed()
        slot.locator('iframe').content_frame.get_by_role('link', name='Other indie game').wait_for()
        assert exchange_calls == ['mobile' if touch else 'rectangle'] and js('speed===0')
    assert not failures, failures
    page.close()


lines = (site / 'ads.txt').read_text().splitlines()
assert lines[:2] == [
    'inmobi.com, 26cadab88b1b400baee8ed4e0552c348, DIRECT, 83e75a7ae333ca9d',
    'playgama.com, p_95262761-8f37-402a-817f-3e24f435ff2c, DIRECT',
]
assert len(lines) == len(set(lines)) == 38 and all(', RESELLER' in line for line in lines[2:])
portable = (dist / 'Factory.html').read_text()
for token in ['playgama.com/ads/', 'Playgama', 'InMobi', 'Cloudflare', 'prebid.js@', 'factory-services.js', '__tcfapi',
              'zaraz', 'ftd-metrics', 'privacySettings', 'privacyLink', 'privacyRequests', 'webAnalyticsConsent', 'cmp.inmobi.com', 'CrossIndie', 'crossindie.com']:
    assert token not in portable, token
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            ordinary = [('preview', 1366), ('preview', 390), ('preview', 320), ('github', 1366),
                                ('ci', 1366), ('mirror', 390), ('staging', 1366),
                                ('live', 1366), ('live', 360), ('empty', 1366), ('blocked', 1366), ('late', 1366),
                                ('empty', 360), ('http', 1366), ('network', 390), ('timeout', 1366), ('render', 390),
                                ('no-services', 390), ('no-cmp', 390), ('quota', 390), ('silent', 1366), ('decline', 390), ('decline', 1366),
                                ('cached-no', 390), ('partial', 1366), ('languages', 390), ('back', 1366), ('back', 390), ('auto-resume', 390),
                                ('scope-accept', 1366), ('scope-reject', 360), ('scope-mismatch', 1366), ('scope-vendor', 1366),
                                ('scope-close', 1366), ('scope-close', 360)]
            fallback = [('exchange-show', 1366), ('exchange-show', 360), ('exchange-legacy', 1366),
                        ('exchange-paid', 1366), ('exchange-no-fill', 360), ('exchange-only', 360), ('exchange-only', 1366),
                        ('exchange-network', 390), ('exchange-http', 1366), ('exchange-timeout', 360),
                        ('exchange-blocked', 1366), ('exchange-render', 390), ('exchange-sdk-error', 1366),
                        ('exchange-withdraw', 1366)]
            scenarios = ordinary + fallback
            if '--exchange' in sys.argv:
                scenarios = fallback
            if '--scope' in sys.argv:
                scenarios = [item for item in ordinary if item[0].startswith('scope-') or item[0] == 'auto-resume']
            for mode, width in scenarios:
                print(engine.name, mode, width, flush=True)
                check(browser, mode, width)
