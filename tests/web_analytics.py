"""Verify the hosted consent boundary with all third-party requests intercepted."""
import json
import re
import sys
from base64 import b64encode
from hashlib import sha384
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


dist = Path(__file__).resolve().parents[1] / 'dist'
site = dist / 'site'
origin = 'https://playftd.com'
beacon = 'https://static.cloudflareinsights.com/beacon.min.js'
fixture = b'window.__cfBeacon=JSON.parse(document.querySelector("script[data-cf-beacon]").dataset.cfBeacon)'
choice = """
const queue=window.__tcfapi()
const cloudflare={vendorId:42,name:'Cloudflare Web Analytics',nonIabPurposeConsentIds:[1,8]}
let listener,answer
window.report=({ads=false,stats=false,ids=[1,8],publisher=ids,vendors=[cloudflare],delay=false,
                success=true,status='useractioncomplete'}={})=>{
    const map=ids=>Object.fromEntries(ids.map(id=>[id,true]))
    answer={vendors,delay,success,consents:{42:stats,1:true}}
    listener({cmpStatus:'loaded',gdprApplies:true,eventStatus:status,tcString:'test',
        vendor:{consents:{333:ads}},purpose:{consents:map(ids)},publisher:{consents:map(publisher)}},true)
}
window.__tcfapi=(command,version,cb)=>{
    if(command==='addEventListener') listener=cb
    if(command==='getConfig') cb({nonIabVendorsInfo:{nonIabVendorList:answer.vendors}},true)
    if(command==='getNonIABVendorConsents') {
        const {consents,success,delay}=answer
        const respond=()=>cb({gdprApplies:true,nonIabVendorConsents:consents},success)
        if(delay) window.finish=respond
        else respond()
    }
}
for(const args of queue) window.__tcfapi(...args)
"""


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
        if url.hostname == 'cmp.inmobi.com':
            return route.fulfill(content_type='application/javascript', body=choice)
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
        page.locator('#newCompany').tap()
        page.wait_for_function('typeof window.report==="function"')
        return page

    context.route('**/*', serve)
    player = launch()
    js = player.evaluate

    # Ads only, incomplete choices, another vendor, a missing entry and stale callbacks must all fail closed.
    js("report({ads:true,ids:[1,2,7]})")
    player.locator('#registry[open]').wait_for()
    for fields in ['publisher:[1]', 'ids:[8]', 'vendors:[]', 'vendors:[cloudflare,cloudflare]',
                   'vendors:[{...cloudflare,nonIabPurposeConsentIds:[1,7]}]',
                   'vendors:[{...cloudflare,nonIabPurposeLegitimateInterestIds:[8]}]',
                   'vendors:[{...cloudflare,vendorId:99}]', 'success:false', "status:'cmpuishown'", 'delay:true']:
        js('report({stats:true,' + fields + '})')
        assert not player.locator('script[data-cf-beacon]').count(), fields
    js('report({ads:true,ids:[1,2,7,8]}); finish()')
    assert not requests and not player.locator('script[data-cf-beacon]').count()

    # Analytics alone can be accepted. A second cached signal cannot count the same page twice.
    js("report({stats:true,status:'tcloaded'})")
    player.wait_for_function('window.__cfBeacon?.token')
    config = json.loads(player.locator('script[data-cf-beacon]').get_attribute('data-cf-beacon'))
    assert set(config) == {'token', 'spa'} and config['spa'] is False
    assert re.fullmatch('[a-f0-9]{32}', config['token'])
    js("report({stats:true,status:'tcloaded'})")
    assert js('!!window.__cfBeacon') and requests == [beacon]

    # Revocation in a second tab must also stop the first, with no change to the open company form.
    other = launch()
    other.evaluate("report({stats:true,status:'tcloaded'})")
    other.wait_for_function('window.__cfBeacon?.token')
    other.evaluate('report({stats:false})')
    player.wait_for_function('!window.__cfBeacon')
    for page in [player, other]:
        assert not page.locator('script[data-cf-beacon]').count()
        assert page.locator('#registry[open]').is_visible()

    # A blocked measurement script must never hold up founding or hide the form.
    blocked = launch()
    blocked.route(beacon, lambda route: route.abort())
    with blocked.expect_event('requestfailed', predicate=lambda req: req.url == beacon):
        blocked.evaluate('report({stats:true})')
    assert blocked.locator('#registry[open]').is_visible() and blocked.evaluate('!window.__cfBeacon')
    assert not errors, errors
    context.close()


for path in [dist / 'Factory.html', site / 'privacy.html', site / 'press-preview.html', site / 'index.html']:
    assert beacon not in path.read_text(), path
with sync_playwright() as pw:
    for engine in ([pw.chromium, pw.webkit, pw.firefox] if '--all' in sys.argv else [pw.chromium]):
        with engine.launch() as browser:
            check(browser)
            print(engine.name, 'independent Web Analytics consent and withdrawal OK')
