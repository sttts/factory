"""Exercise shipments, company signs, callbacks and an optional supplier meeting on the packed game."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, select_language


def run(browser, touch):
    width, height = (390, 844) if touch else (1366, 820)
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch,
                            reduced_motion='reduce' if touch else 'no-preference')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
    found_company(page, 'Anne Maier', "O'Neil & Gold")
    js = page.evaluate

    def capture(name):
        if '--capture' in sys.argv:
            page.wait_for_function('!sceneDirty')
            page.screenshot(path=Path(gettempdir()) / f'factory-memory-{name}-{width}.png')

    def command(action, keyboard=False):
        target = page.locator(f'#win-reception [data-action^="appointment:{action}:"]')
        assert target.evaluate('b=>!!buttonHelp(b)')
        if touch:
            target.tap()
        elif keyboard:
            target.press('Enter')
        else:
            target.click()
        assert not errors, errors[:2]

    # Start with a batch crossing at the warehouse. Compare the rendering with the same work after a reload.
    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.money=10000
        sharedBreaks(s,false)
        for(let i=0;i<2700;i++) tick(s,step/secondsPerDay)
        s.totalSales=995
        s.components={9:10}
        sellComponents(s,9)
        for(let i=0;i<125;i++) tick(s,step/secondsPerDay)
        showSite(0)
        updateUI(true)
        render(s)
    }""")
    assert js("state.achievements.thousand.product===9 && !speed && !panels.childElementCount")
    assert js("""()=>{
        const s=state,copy=deserialize(serialize(s)),old=salesPennant
        let n=0
        try {
            salesPennant=c=>{n++;old(c)}
            render(s)
            const visible=n
            render(copy)
            return visible>0&&n===visible
        } finally {salesPennant=old;render(s)}
    }""")
    capture('wave')

    # A minority does not replace a sign. Owning a supplier adds one strip, even after a language switch.
    assert js("""()=>{
        const s=state,p=plantAt(s,1),original=ctx.fillText
        tradeShares(s,p,10)
        showSite(1)
        const lettering=[]
        ctx.fillText=function(text,...args) {
            if(text.startsWith(s.identity.companyName+' · ')) lettering.push(text)
            return original.call(this,text,...args)
        }
        try {
            render(s)
            if(lettering.length||p.changeover) return false
            tradeShares(s,p,41)
            render(s)
            updateUI(true)
            return lettering.length===1&&lettering[0].includes('51')&&p.changeover.firm===siteFor(p).name
        } finally {ctx.fillText=original}
    }""")
    capture('sign')

    # A letter with a genuine prior refusal leads to a meeting. Asking for terms never charges the player.
    js("""()=>{
        const s=state=startShift(state.identity)
        s.money=0
        beginVisit(s,3,'boss')
        s.money=10000
        s.skills.push(4)
        tradeShares(s,plantAt(s,3),10)
        s.month=1
        inviteOwner(s)
        showSite(0)
        updateUI(true)
    }""")
    before = js('state.money')
    for lang in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
        select_language(page, lang)
        js("panels.replaceChildren();openPanel('reception')")
        desk = page.locator('#win-reception')
        assert js("tr('Bittet um einen Termin')") in desk.inner_text(), lang
        assert desk.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        if lang == 'de':
            command('meet', True)
            assert js("state.money") == before
            capture('offer')
        assert js("tr('Lieferpakt')") in desk.inner_text()
        assert js("pactCaller(state).id===3 && !speed")
        js("panels.replaceChildren()")
    js("state=deserialize(serialize(state));openPanel('reception')")
    command('decline' if touch else 'agree')
    assert js("state.money") == before - (0 if touch else 15)
    assert js("!pactCaller(state) && !!document.querySelector('#win-reception')")
    assert js("!!activeAccord(state,plantAt(state,3))") != touch

    # A switched product has separate lines for the first piece, sale and paid invoice.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity,9)
        s.autoOrder=false
        s.money=10000
        s.skills.push(24)
        for(let i=0;s.job&&i<5000;i++) tick(s,.1,false)
        const quote=finishPlan(s,24)
        if(quote.issue||!orderRemodel(s,quote.plan)) throw Error(quote.issue)
        selectOrder(s,{...s.contracts[24],qty:12})
        if(!orderMaterials(s,12)) throw Error('Missing materials for the new product')
        for(let i=0;!s.news[0].runColumn&&i<5000;i++) tick(s,.1,false)
        state=deserialize(serialize(s))
    }""")
    assert js("state.news[0].runColumn==='paid'")
    for lang in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
        select_language(page, lang)
        js("panels.replaceChildren();openPanel('archive')")
        archive = page.locator('#win-archive')
        heading = archive.locator('details[data-fold=run] summary')
        if touch:
            heading.tap()
        else:
            heading.press('Enter')
        for key in ('sample', 'sold', 'paid'):
            line = js('key=>tr(runLines[key])', key)
            entry = archive.locator(f'[data-run="{key}"]')
            speaker = js("state.runNotes.sample.name || tr('Packtisch')" if key == 'sample' else "tr('Hilde Band')")
            assert speaker == entry.locator('bdi').first.inner_text(), (lang, key)
            assert line in entry.inner_text(), (lang, key)
        assert archive.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert js("[...Object.values(runLines),...Object.values(runHeadlines)].every(text=>language==='de'||tr(text)!==text)")
        if lang == 'de':
            capture('switch')
        js("panels.replaceChildren();openPanel('paper')")
        assert js("tr(runHeadlines.paid)") in page.locator('#win-paper').inner_text(), lang

    # Compare calendar months, inspect a printed issue, and let an actual founding worker recall the breaks.
    js("""()=>{
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        sharedBreaks(s,false)
        for(const count of [12,25]) {
            for(let i=0;i<count;i++) packedForRecord(s,0,s.workers[3])
            s.time=++s.month*MONTH
            publish(s)
        }
        openPanel('paper')
    }""")
    assert '12 → 25' in page.locator('#win-paper').inner_text()
    js("""()=>{
        panels.replaceChildren()
        const s=state
        s.month=240
        s.time=240*MONTH
        rememberWorkshop(s)
        state=deserialize(serialize(s))
    }""")
    for lang in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
        select_language(page, lang)
        js("panels.replaceChildren();openPanel('archive')")
        archive = page.locator('#win-archive')
        note = js('state.achievements.anniversary')
        assert note['name'] in archive.inner_text() and note['memory'] == 'stagger'
        assert js("tr(anniversaryLine(state.achievements.anniversary))") in archive.inner_text(), lang
        assert archive.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        if lang == 'de':
            capture('anniversary')
        js("panels.replaceChildren()")
    assert not errors, errors
    page.close()
    print(f'{width}px · shipped unit, pennants, sign, supplier meeting, changeover, record and 20-year callback in 7 languages OK')


if __name__ == '__main__':
    with sync_playwright() as pw:
        with pw.chromium.launch() as browser:
            run(browser, False)
            run(browser, True)
