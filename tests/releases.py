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
          'title': 'ui/shift: keep <b>Monday</b> &amp; Tuesday apart<script>bad()</script><img src="/bad">'}
updated = [newest, *feed[:39]]


def check(browser, width):
    touch = width < 500
    context = browser.new_context(viewport={'width': width, 'height': 820}, locale='de-DE', has_touch=touch,
                                  is_mobile=touch and browser.browser_type.name != 'firefox')
    context.set_default_timeout(10000)
    errors, requests, visits = [], [], []
    deployed = False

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
            return route.fulfill(json=updated) if deployed else route.abort()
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
    focus(page, 2 * hour - 500)
    assert len(requests) == 1 and not page.locator('#reviewRelease').count()
    focus(page, 2 * hour)
    assert len(requests) == 2 and len(visits) == 1
    click('#reviewRelease')
    assert js('releaseDialog.open && !clockRunning() && modalHold!==null')
    assert page.locator('#releaseTitle').inner_text() == 'Neue Version verfügbar'
    assert page.locator('#applyRelease').inner_text() == 'Update einspielen'
    assert 'IBM 604' in page.locator('.release-quote').inner_text()
    assert not page.locator('#releaseNotes li').is_visible()
    click('#releaseStatus')
    text = page.locator('#releaseNotes li').inner_text()
    assert 'keep Monday & Tuesday apart' in text and 'bad()' not in text and '<b>' not in text
    assert not page.locator('#releaseNotes li :is(b,img,script)').count()
    assert js('releaseDialog.scrollWidth<=releaseDialog.clientWidth')
    click('#laterRelease')
    page.locator('#reviewRelease').wait_for(state='detached')
    assert len(visits) == 1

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
    click('#laterRelease')
    click('#showReleases')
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
    assert len(requests) == 3 and len(visits) == 3 and not errors, (requests, visits, errors)

    # A new deployment in the reloaded page remembers the expanded list, then a deliberate collapse.
    js("releaseHistory=[{...buildHistory[0],id:'f'.repeat(40)},...buildHistory.slice(0,39)]")
    click('#gameMenu')
    click('#showAbout')
    click('#showReleases')
    assert page.locator('#releaseNotes li').is_visible()
    assert 'IBM 604' not in page.locator('.release-quote').inner_text()
    click('#releaseStatus')
    page.wait_for_function("localStorage.getItem('factory-release-expanded')==='off'")
    click('#closeReleases')
    click('#showReleases')
    assert not page.locator('#releaseNotes li').is_visible()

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
