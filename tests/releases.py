"""Check the packed release log, hour shared by tabs, and opt-in reload without hitting Pages."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


site = Path(__file__).resolve().parents[1] / 'dist' / 'site'
url = 'https://factory.test/'
hour = 3600000
original = (site / 'index.html').read_text()
feed = json.loads((site / 'changes.json').read_text())
assert feed and feed[0]['title']
newest = {'id': '1234567' + '9' * 33, 'time': feed[0]['time'] + 10,
          'title': 'ui/shift: keep <b>Monday</b> &amp; Tuesday apart when moving shifts between distant factories'
                   '<script>bad()</script><img src="/bad">'}
updated = [newest, *feed[:39]]


def check(browser, width):
    touch = width < 500
    context = browser.new_context(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch,
                                  is_mobile=touch and browser.browser_type.name != 'firefox')
    context.set_default_timeout(10000)
    errors, requests, visits = [], [], []
    deployed = False
    available = None

    def serve(route):
        target = urlsplit(route.request.url)
        if target.netloc != 'factory.test':
            errors.append(route.request.url)
            return route.abort()
        name = target.path.lstrip('/') or 'index.html'
        if name == 'index.html':
            visits.append(name)
            html = original
            if deployed:
                html = re.sub(r'(id="buildHistory">).*?(</script>)',
                              lambda m: m[1] + json.dumps(updated).replace('<', r'\u003c') + m[2], html)
            return route.fulfill(content_type='text/html', body=html)
        if name == 'changes.json':
            requests.append(target.path)
            return route.fulfill(json=available) if available is not None else route.abort()
        return route.fulfill(path=site / name)

    context.route('**/*', serve)
    context.add_init_script('Date.now=()=>Number(localStorage.testNow||1800000000000)')
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, timeout=60000)
    js = page.evaluate

    def click(selector):
        item = page.locator(selector)
        (item.tap if touch else item.click)()

    def focus(tab, elapsed):
        tab.evaluate("""elapsed=>{
            localStorage.testNow=1800000000000+elapsed
            window.dispatchEvent(new Event('focus'))
            document.dispatchEvent(new Event('visibilitychange'))
            return navigator.locks.request('factory-release-check',()=>true)
        }""", elapsed)

    # The About menu already has the local version. Viewing it costs no network request.
    click('#showAbout')
    click('#showReleases')
    assert page.locator('#releaseNotes li').count() == len(feed)
    assert page.locator('#releaseTitle').inner_text() == 'Versionsverlauf'
    assert page.locator('#releaseNotes li code').first.inner_text() == feed[0]['id'][:7]
    assert not page.locator('#releaseNotes a').count()
    assert js("""()=>releaseDetails.open && [...releaseDetails.querySelectorAll('li')].every(row=>{
        const subject=row.querySelector('.release-subject'), id=row.querySelector('code')
        const style=getComputedStyle(subject)
        const a=subject.getBoundingClientRect(), b=id.getBoundingClientRect()
        return style.textOverflow==='ellipsis' && style.whiteSpace==='nowrap' &&
            a.height<=parseFloat(style.lineHeight)+1 && a.right<=b.left && a.top<b.bottom && b.top<a.bottom
    })""")
    assert not page.locator('#applyRelease').is_visible()
    click('#closeReleases')
    click('#closeAbout')
    if touch:
        for language in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
            page.locator('#language').select_option(language)
            click('#showAbout')
            click('#showReleases')
            assert js("""()=>releaseDialog.scrollWidth<=releaseDialog.clientWidth &&
                document.querySelector('#releaseTitle').textContent===tr('Versionsverlauf') &&
                document.querySelector('#showReleases').textContent===tr('Was ist neu?')"""), language
            click('#closeReleases')
            click('#closeAbout')

    # Several short visits must still reach the first check one hour after the first launch.
    focus(page, hour // 2)
    page.reload(timeout=60000)
    js("""()=>{
        const s=startShift({directorName:'Greta Dorn',companyName:'Froschwerke'})
        arrangeWorkshop(s,0)
        localStorage.setItem('factory-resume',serialize(s,{...startingView,speed:0}))
        listGames()
    }""")
    click('#gameList [data-game="main"]')
    page.wait_for_function('hasControl && !games.open && !modalHold')

    # Leave the final half second on the real timer. No focus event at the hour mark.
    focus(page, hour - 500)
    assert not requests, requests
    with page.expect_request('**/changes.json*'):
        js('localStorage.testNow=1800003600000')
    js("navigator.locks.request('factory-release-check',()=>true)")
    assert len(requests) == 1

    # A failed check also consumes the hour. Repeated focus events must not retry early.
    deployed = True
    available = updated
    focus(page, 2 * hour - 500)
    assert len(requests) == 1 and not page.locator('#reviewRelease').count()
    focus(page, 2 * hour)
    assert len(requests) == 2 and len(visits) == 2
    click('#reviewRelease')
    assert js('releaseDialog.open && !clockRunning() && modalHold!==null')
    assert page.locator('#releaseTitle').inner_text() == 'Neue Version verfügbar'
    assert page.locator('#applyRelease').inner_text() == 'Update einspielen'
    assert 'IBM 604' in page.locator('.release-quote').inner_text()
    assert page.locator('#releaseNotes li').is_visible()
    text = page.locator('#releaseNotes li').inner_text()
    assert 'keep Monday & Tuesday apart' in text and 'bad()' not in text and '<b>' not in text
    assert not page.locator('#releaseNotes li :is(b,img,script)').count()
    assert js('releaseDialog.scrollWidth<=releaseDialog.clientWidth')
    subject = page.locator('.release-subject')
    assert subject.evaluate('el=>el.scrollWidth>el.clientWidth && buttonHelp(el)===el.textContent')
    if not touch:
        subject.hover()
        page.locator('#releaseNotes #buttonHelp').wait_for()
        assert page.locator('#buttonHelp').text_content() == subject.text_content()

    # A single comparison link opens the exact revisions without toggling or installing the update.
    comparison = f"https://github.com/sttts/factory/compare/{feed[0]['id']}...{newest['id']}"
    assert page.locator('#releaseNotes a').count() == 1
    assert page.locator('#releaseStatus a').get_attribute('href') == comparison
    assert js("buttonHelp($('#releaseCompare'))===tr('Versionen auf GitHub vergleichen')")
    assert js("""()=>{
        const status=$('#releaseStatus').getBoundingClientRect(), link=$('#releaseCompare').getBoundingClientRect()
        return Math.abs(link.right-status.right)<1 && link.left>$('#releaseStatus span').getBoundingClientRect().right &&
            getComputedStyle($('#releaseCompare svg')).color==='rgb(0, 0, 0)'
    }""")
    context.route(comparison, lambda route: route.fulfill(content_type='text/html', body='Local comparison'))
    with context.expect_page() as opened:
        click('#releaseCompare')
    preview = opened.value
    preview.wait_for_url(comparison)
    preview.close()
    page.bring_to_front()
    assert js('releaseDialog.open && releaseDetails.open && !!gameId')
    click('#laterRelease')
    page.locator('#reviewRelease').wait_for(state='detached')
    assert len(visits) == 2

    # A second tab shares the throttle. A later check of the same version cannot replay the card.
    other = context.new_page()
    other.goto(url, timeout=60000)
    focus(other, 2 * hour + 8000)
    assert len(requests) == 2
    other.close()
    page.bring_to_front()
    focus(page, 3 * hour)
    page.wait_for_function('hasControl')
    assert len(requests) == 3 and not page.locator('#reviewRelease').count()
    click('#gameMenu')
    click('#showAbout')
    click('#showReleases')
    assert page.locator('#releaseNotes li').is_visible()
    assert 'IBM 604' in page.locator('.release-quote').inner_text()
    click('#releaseStatus')
    assert not page.locator('#releaseNotes li').is_visible()
    click('#laterRelease')
    click('#showReleases')
    assert page.locator('#releaseNotes li').is_visible()

    # A passive opening starts collapsed even after reading the changes manually.
    click('#laterRelease')
    js('showReleaseNotes()')
    assert not page.locator('#releaseNotes li').is_visible()
    click('#releaseStatus')

    # Refuse to reload if another writer has changed the slot, then retry with a real snapshot.
    js("window.prior=lastResume;lastResume='stale'")
    click('#applyRelease')
    assert js('releaseDialog.open && document.querySelector("#releaseMessage.error")!==null')
    js('lastResume=prior;state.money=321.75')
    with page.expect_navigation(timeout=60000):
        click('#applyRelease')
    page.wait_for_function('hasControl && gameId==="main" && !games.open')
    assert js('state.identity.companyName==="Froschwerke" && state.money===321.75 && speed===0')
    assert js('buildHistory[0].id') == newest['id']
    assert len(requests) == 3 and len(visits) == 4 and not errors, (requests, visits, errors)

    # Each opening checks once, even within the hour. Closing the menu must not fetch.
    def check_version(selector):
        with page.expect_request('**/changes.json*'):
            click(selector)
        js("navigator.locks.request('factory-release-check',()=>true)")
        assert page.locator('#reportMenu').is_visible()

    js("localStorage.removeItem('factory-release-check')")
    page.reload(timeout=60000)
    page.wait_for_function('hasControl && gameId==="main" && !games.open')
    click('#gameMenu')
    languages = ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de'] if touch else ['de']
    for lang in languages:
        page.locator('#language').select_option(lang)
        check_version('#reportToggle')
        page.wait_for_function("document.querySelector('#availableVersion').textContent==='1234567'")
        assert page.locator('#runningVersion').inner_text() == newest['id'][:7]
        assert page.locator('#viewRelease').is_hidden()
        assert js("""()=>{
            const button=$('#checkRelease'), r=reportMenu.getBoundingClientRect()
            return button.getAttribute('aria-label')===tr('Nach Updates suchen') && buttonHelp(button) &&
                $('#availableLabel').textContent===tr('Verfügbare Version') &&
                reportMenu.scrollWidth<=reportMenu.clientWidth && r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
        }"""), lang
        if lang!='de':
            click('#reportToggle')
    assert len(requests) == 3 + len(languages)

    # An explicit refresh bypasses the shared hour, even after an error. It never reloads the game.
    before = len(requests)
    for bad in (None, [{'id': 'invalid'}], feed):
        available = bad
        check_version('#checkRelease')
        assert page.locator('#checkStatus').inner_text() == 'Prüfung fehlgeschlagen'
        assert page.locator('#viewRelease').is_hidden() and page.locator('#checkRelease').is_enabled()

    # Reopening after an error recovers immediately even when the version has not changed.
    click('#reportToggle')
    available = updated
    check_version('#reportToggle')
    assert page.locator('#availableVersion').inner_text() == '1234567'
    assert page.locator('#checkStatus').inner_text() == ''

    # A deployment after a successful check must appear without touching the refresh button.
    click('#reportToggle')
    available = [{'id': 'f'*40, 'time': newest['time']+1, 'title': 'ui/menu: show both versions'}, *updated[:39]]
    check_version('#reportToggle')
    assert page.locator('#viewRelease').is_visible()
    assert page.locator('#availableVersion').inner_text() == 'fffffff'
    assert len(requests) == before + 5 and len(visits) == 5

    check_version('#checkRelease')
    assert len(requests) == before + 6 and len(visits) == 5
    assert page.locator('#availableVersion').inner_text() == 'fffffff'
    assert page.locator('#runningVersion').inner_text() == newest['id'][:7]
    assert js("!releaseDialog.open && games.open && buttonHelp($('#viewRelease')) && state.money===321.75")
    if '--capture' in sys.argv and browser.browser_type.name == 'chromium':
        page.screenshot(path=site.parent / f'version-menu-{width}.png')
    if touch:
        # A clipboard failure stays on the button and leaves room for the update action.
        page.set_viewport_size({'width': 667, 'height': 375})
        js("Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}}})")
        click('#reportCopy')
        page.locator('#reportCopy.failed').wait_for()
        assert not page.locator('#reportMenu input, #reportMenu textarea, #reportMenu [contenteditable]').count()
        assert js("""()=>reportMenu.getBoundingClientRect().bottom<=games.getBoundingClientRect().bottom &&
            games.scrollTop===0 && games.scrollHeight<=games.clientHeight+1""")
    click('#viewRelease')
    assert page.locator('#releaseStatus span').inner_text() == '1234567 → fffffff'
    assert page.locator('#releaseNotes li').is_visible()
    assert js("""()=>{
        const article=releaseDialog.querySelector('article'), view=article.getBoundingClientRect()
        return article.scrollTop===0 && ['#releasePhoto','.release-quote','#releaseNotes li'].every(selector=>{
            const rect=$(selector).getBoundingClientRect()
            return rect.height>0 && rect.top>=view.top && rect.bottom<=view.bottom+1
        })
    }""")
    click('#laterRelease')
    assert page.locator('#reportMenu').is_visible()
    click('#reportToggle')
    if touch:
        page.set_viewport_size({'width': width, 'height': 820})

    # The old browser preference must never override an explicit request to see the changes.
    click('#showAbout')
    click('#showReleases')
    assert page.locator('#releaseNotes li').is_visible()
    assert 'IBM 604' not in page.locator('.release-quote').inner_text()
    click('#releaseStatus')
    assert not page.locator('#releaseNotes li').is_visible()
    click('#closeReleases')
    js("localStorage.setItem('factory-release-expanded','off')")
    click('#showReleases')
    assert page.locator('#releaseNotes li').is_visible()

    # A busy player can see an offer well after its fetch. The next hour starts at the offer.
    click('#closeReleases')
    click('#closeAbout')
    available = [{'id': 'e'*40, 'time': newest['time']+2, 'title': 'ui/menu: show a later release'}, *available[:39]]
    focus(page, 4 * hour)
    assert js("releaseHistory[0].id==='e'.repeat(40) && games.open")
    focus(page, 4 * hour + hour // 2)
    click('#leaveGames')
    click('#reviewRelease')
    click('#laterRelease')
    page.reload(timeout=60000)
    page.wait_for_function('hasControl && gameId==="main" && !games.open')

    # Advance only wall time while hidden, then discover a newer release on return.
    available = [{'id': 'd'*40, 'time': newest['time']+3, 'title': 'ui/menu: offer a newer release'}, *available[:39]]
    before = len(requests)
    js("Object.defineProperty(document,'hidden',{configurable:true,value:true})")
    focus(page, 5 * hour)
    assert len(requests) == before
    js("delete document.hidden")
    focus(page, 5 * hour)
    assert len(requests) == before + 1 and js("releaseHistory[0].id==='d'.repeat(40)")
    focus(page, 5 * hour + hour // 2 - 1000)
    js('updateUI(true)')
    assert not page.locator('#reviewRelease').count()
    focus(page, 5 * hour + hour // 2)
    click('#reviewRelease')
    click('#laterRelease')
    page.locator('#reviewRelease').wait_for(state='detached')
    assert len(requests) == before + 1 and js('speed===0')

    # A tab can sleep through the entire cooldown. Check and offer on return.
    available = [{'id': 'c'*40, 'time': newest['time']+4, 'title': 'ui/menu: check after a long absence'}, *available[:39]]
    js("Object.defineProperty(document,'hidden',{configurable:true,value:true})")
    focus(page, 5 * hour + hour // 2)
    focus(page, 6 * hour + hour // 2 + 1)
    assert len(requests) == before + 1
    js("delete document.hidden")
    focus(page, 6 * hour + hour // 2 + 1)
    page.locator('#reviewRelease').wait_for()
    assert len(requests) == before + 2 and js("releaseHistory[0].id==='c'.repeat(40) && speed===0")

    # Check every illustration and all translations without touching the factory's random stream.
    if touch:
        assert js("""()=>{
            const positions=new Set()
            releaseReadings.clear()
            for(let i=0;i<8;i++){
                localStorage.removeItem('factory-release-line-'+i)
                state.month=(5+i*10)*12
                showReleaseStory()
                positions.add(document.querySelector('#releasePhoto i').style.backgroundPosition)
                const lines=releaseQuips[i]
                if(lines.length!==20) return false
                for(const lang in languageNames) {
                    if(new Set(lines.map(line=>messages.get(line)[lang])).size!==20) return false
                }
                const cycle=[releaseLine(i,releaseHistory[0].id)]
                for(let n=1;n<=20;n++){
                    const line=releaseLine(i,'test-'+n)
                    if(line!==releaseLine(i,'test-'+n)) return false
                    cycle.push(line)
                }
                if(new Set(cycle.slice(0,20)).size!==20||cycle[19]===cycle[20]) return false
            }
            return positions.size===8
        }""")
    assert not errors, errors
    context.close()
    print(browser.browser_type.name, width, 'hourly release notice, commit titles, later and safe reload OK')


with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            for width in (1366, 360):
                check(browser, width)
