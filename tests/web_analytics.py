"""Verify the hosted consent boundary with all third-party requests intercepted."""
import json
import re
import sys
from base64 import b64encode
from hashlib import sha384
from itertools import product
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from zaraz import cmp_script, script_url


dist = Path(__file__).resolve().parents[1] / 'dist'
site = dist / 'site'
origin = 'https://playftd.com'
beacon = 'https://static.cloudflareinsights.com/beacon.min.js'
fixture = b'window.__cfBeacon=JSON.parse(document.querySelector("script[data-cf-beacon]").dataset.cfBeacon)'


def check(browser):
    context = browser.new_context(locale='de-DE', has_touch=True, viewport={'width': 390, 'height': 844})
    errors, requests = [], []
    context.on('page', lambda page: page.on('pageerror', lambda error: errors.append(str(error))))

    # Keep subresource integrity active while serving a tiny local substitute.
    bundle = (site / 'factory-services.js').read_bytes()
    signature = re.search(rb"beacon\.min\.js'\s+script.integrity='(sha384-[^']+)'", bundle)[1]
    script = bundle.replace(signature, b'sha384-' + b64encode(sha384(fixture).digest()))

    def serve(route):
        url = urlsplit(route.request.url)
        if route.request.url == script_url:
            return route.fulfill(content_type='application/javascript', body=cmp_script)
        if route.request.url == beacon:
            requests.append(route.request.url)
            return route.fulfill(content_type='application/javascript', body=fixture,
                                 headers={'Access-Control-Allow-Origin': '*'})
        if url.hostname != 'playftd.com':
            errors.append(route.request.url)
            return route.abort()
        if url.path == '/factory-services.js':
            return route.fulfill(content_type='application/javascript', body=script)
        return route.fulfill(path=site / (url.path.lstrip('/') or 'index.html'))

    def launch():
        page = context.new_page()
        page.goto(origin)
        page.evaluate("localStorage.fixture='yes'")
        page.locator('#newCompany').tap()
        page.locator('#registry[open]').wait_for()
        return page

    context.route('**/*', serve)
    player = launch()
    js = player.evaluate

    # A cached ad grant does not imply statistics. Reject missing, stale and inconsistent signals.
    child = "privacyDialog.querySelector('iframe').contentWindow"
    assert js("!!paperSupport({classList:{contains:()=>false}},{month:0},true)")
    for patch in ['{cmpStatus:"error"}', '{cmpId:10}', '{tcString:""}', '{gdprApplies:false}']:
        js(child + ".report('tcloaded'," + patch + ",{ftdWeb1:true})")
        assert not player.locator('script[data-cf-beacon]').count(), patch
    for values in ['{}', '{ftdWeb1:false}', '{ftdWeb1:"true"}', '{other:true}', '{ftdWeb1:1}']:
        js(child + ".report('tcloaded',{}," + values + ")")
        assert not player.locator('script[data-cf-beacon]').count(), values
    js(child + ".report('tcloaded',{},{ftdWeb1:true},false)")
    assert not requests and not player.locator('script[data-cf-beacon]').count()

    # InMobi's old choice and the standard TCF vendor grants cannot authorize Playgama.
    js(child + ".report('tcloaded',{},{ftdAds1:true,ftdAds2:false})")
    assert not js("paperSupport({classList:{contains:()=>false}},{month:0},true)")

    # Exercise all eight combinations of the independently stored site purposes.
    for web, game, ads in product((False, True), repeat=3):
        choice = {'ftdWeb1': web, 'ftdGame1': game, 'ftdAds2': ads}
        player.evaluate("choice=>" + child + ".report('tcloaded',{},choice)", choice)
        assert js("!!paperSupport({classList:{contains:()=>false}},{month:0},true)") is ads, choice
        assert bool(player.locator('script[data-cf-beacon]').count()) is web, choice
        if not web:
            assert not requests, choice

    # Analytics alone can be accepted. A second cached signal cannot count the same page twice.
    grant = child + ".report('tcloaded',{vendor:{}},{ftdWeb1:true,ftdAds2:false})"
    js(grant)
    assert not js("paperSupport({classList:{contains:()=>false}},{month:0},true)")
    player.wait_for_function('window.__cfBeacon?.token')
    config = json.loads(player.locator('script[data-cf-beacon]').get_attribute('data-cf-beacon'))
    assert set(config) == {'token', 'spa'} and config['spa'] is False
    assert re.fullmatch('[a-f0-9]{32}', config['token'])
    js(grant)
    assert js('!!window.__cfBeacon') and requests == [beacon]

    # Revocation in a second tab must also stop the first, with no change to the open company form.
    other = launch()
    other.evaluate(grant)
    other.wait_for_function('window.__cfBeacon?.token')
    other.evaluate(child + ".report('useractioncomplete',{},{ftdWeb1:false})")
    player.wait_for_function('!window.__cfBeacon')
    for page in [player, other]:
        assert not page.locator('script[data-cf-beacon]').count()
        assert page.locator('#registry[open]').is_visible()

    # A late cached positive callback in the first tab must not undo the withdrawal.
    js(child + ".report('tcloaded',{},{ftdWeb1:true})")
    assert not js("window.__cfBeacon||paperSupport({classList:{contains:()=>false}},{month:0},true)")

    # A blocked measurement script must never hold up founding or hide the form.
    blocked = launch()
    blocked.route(beacon, lambda route: route.abort())
    with blocked.expect_event('requestfailed', predicate=lambda req: req.url == beacon):
        blocked.evaluate(grant)
    assert blocked.locator('#registry[open]').is_visible() and blocked.evaluate('!window.__cfBeacon')
    assert not errors, errors
    context.close()


for path in [dist / 'Factory.html', site / 'privacy.html', site / 'press-preview.html', site / 'consent.html', site / 'index.html']:
    assert beacon not in path.read_text(), path
services = (site / 'factory-services.js').read_text()
assert not any(item in services for item in ('ftd-metrics', 'gameMetrics(', 'zaraz.track(', 'cmp.inmobi.com'))
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            check(browser)
            print(engine.name, 'independent Web Analytics consent and withdrawal OK')
