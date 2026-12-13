"""Check the packed live conversation and Gustav's changing greeting on a small screen."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import found_company, select_language

root = Path(__file__).resolve().parents[1]


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 390, 'height': 750}, locale='de-DE', has_touch=True)
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root / 'dist/Factory.html').as_uri(), timeout=60000)
        found_company(page)
        js = page.evaluate

        # On the first real coffee break, read the rendered bubble in the current language.
        js("""setSpeed(0);setHints('off');state=startShift(state.identity);panels.replaceChildren()
            const recipient=employee(state,5)
            grantRaise(state,recipient,raiseQuote(state,recipient,'raise2'))
            for(let i=0;i<60*11;i++) tick(state)
            focusMap(0,175,1.35,false)
            render(state);updateUI(true)
            window.readBubble=()=>{
                const lines=[],draw=ctx.fillText
                ctx.fillText=text=>lines.push(text)
                try {conversation(state)} finally {ctx.fillText=draw}
                return lines.join(/^(ja|zh)$/.test(language)?'':' ')
            }""")
        assert js("state.conversations[0].topic==='foldedNote'")
        first = js('serialize(state)')
        for code in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, code)
            assert js("chatLines(state.conversations[0]).map(tr).includes(readBubble())"), (code, js('readBubble()'))
            assert js("serialize(state)") == first
            assert js("""()=>{
                ctx.save()
                ctx.font='bold 14px Trebuchet MS,sans-serif'
                try {
                    const words=Object.keys(payWitnesses).flatMap(k=>shopScenes.get(k)).map(tr)
                    return words.every(t=>{
                        const lines=speechLines(t,210)
                        return lines.length<=3&&lines.every(line=>ctx.measureText(line).width<=210)
                    })
                } finally {ctx.restore()}
            }"""), code

        # The same two people remember the blank sheet during a downturn after reload.
        story = js("""()=>{
            state=deserialize(serialize(state))
            state.crisis=4
            for(let i=0;i<60*120;i++) {
                tick(state)
                if(state.conversations[0]?.topic==='scrapPaper') break
            }
            const c=state.conversations[0]
            return [c.topic,c.people[c.voice].name,chatLines(c)]
        }""")
        assert story[:2] == ['scrapPaper', 'Willi Krause'], story

        # Names and long amounts stay readable at the negotiating table, then the canteen keeps its terms.
        page.set_viewport_size({'width': 320, 'height': 480})
        js("""panels.replaceChildren();state=startShift(state.identity)
            Object.assign(state,{money:12345678.91,mood:40,union:true})
            unionRepresentative(state).name='Konstantin Kupferschläger'
            openPanel('union')""")
        panel = page.locator('#win-union')
        for code in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, code)
            assert 'Konstantin Kupferschläger' in panel.inner_text()
            assert panel.locator('.content').evaluate("e=>e.scrollWidth<=e.clientWidth+1"), code
            assert panel.locator('.union-offers button').evaluate_all(
                "buttons=>buttons.length===4&&buttons.every(b=>b.scrollWidth<=b.clientWidth+1)"), code
        panel.locator('[data-action="pact:meal"]').tap()
        panel.locator('[data-action="panel:canteen"]').tap()
        cook = page.locator('#win-canteen .speech p')
        for code in ['de', 'en', 'fr', 'it', 'es', 'ja', 'zh']:
            select_language(page, code)
            assert js('tr(asides.cookInk)') in cook.inner_text(), (code, cook.inner_text())
        js("state=deserialize(serialize(state));state.time=MONTH;monthEnd(state);updateUI(true)")
        assert js('tr(asides.cookBowls)') in cook.inner_text()
        assert not errors, errors
        print(engine.name, 'Pay voices, loyalty, contract and canteen OK', flush=True)


with sync_playwright() as pw:
    for name in sys.argv[1:] or ['chromium', 'firefox', 'webkit']:
        check(getattr(pw, name))
