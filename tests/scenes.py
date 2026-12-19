"""Run one full shift with real role changes, shipments, cash movements and the archived newspaper."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, found_workshop, select_language, toggle_audio


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def shot(page, name):
    if '--capture' in sys.argv:
        page.screenshot(path=Path(gettempdir()) / f'factory-scene-{name}.png')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', has_touch=True, viewport={'width': 1366, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(18000)
        page.goto(game.as_uri())
        assert not errors, errors
        found_company(page)
        found_workshop(page, company="Dorn & O'Neil")
        page.wait_for_function('hasControl&&Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js("setHints('off');panels.replaceChildren()")
        toggle_audio(page)
        js("async()=>{await soundReady}")
        js("""()=>{
            window.reachFirst=(key,cap=180)=>{
                const s=state
                for(let i=0;i<60*cap&&!s.achievements?.[key];i++) {
                    if(motionSeconds(s.time)>22&&s.talks) sharedBreaks(s,false)
                    tick(s,step/secondsPerDay)
                }
                if(!s.achievements?.[key]) throw Error(key+' missing at '+motionSeconds(s.time))
                return motionSeconds(s.time)
            }

            // Inspect the actual onscreen draw calls, keeping the worker, hand and product in their normal layers.
            const arm=sceneSleeve,glint=sceneGlint
            window.gestures=[]
            sceneSleeve=(cue,...args)=>{gestures.push(cue.cheer);arm(cue,...args)}
            sceneGlint=first=>{gestures.push('glint');glint(first)}
            window.showFirst=key=>{
                const s=state,e=s.achievements[key],o=s.fittings[e.table]
                const [x,y]=o?[o.x+1,o.y+.5]:shippingBay(s)
                focusMap(...iso(x,y,1),2.6,false)
                const v=visualSessions.get(s)
                v.time=sceneStarts.get(e)+.68
                gestures.length=0
                projectCamera()
                render(s)
                updateUI(true)
                if(!gestures.includes(key)||key==='product'&&!gestures.includes('glint')) throw Error('Missing reaction '+key+' '+gestures)
                if(!s.workers.find(w=>w.serial===e.serial)?.onDuty) throw Error('Worker is absent')
                const stationary=sceneMoment(s,key).t
                render(s)
                if(sceneMoment(s,key).t!==stationary||speed) throw Error('Pause changed')
            }
            render(state)
        }""")
        assert 12 < js("reachFirst('product')") < 60
        js("showFirst('product')")
        shot(page, 'product')
        assert js("!state.delivered && state.packed===1 && !receipts.get(state)?.length")
        assert js("reachFirst('pallet')") < 100
        assert js("state.achievements.pallet.qty===state.delivered && !state.lift.load")
        js("showFirst('pallet')")
        shot(page, 'pallet')

        # The bonus and first invoice arrive together. A photograph must leave the supplier view intact.
        js("""()=>{
            const s=state
            showSite(1)
            openPanel('order')
            const win=document.querySelector('#win-order'),focus=win.querySelector('button')
            focus.focus()
            const before=JSON.stringify(camera),h=hits.length
            reachFirst('premium')
            if(hits.length!==h) throw Error('Exposure changed map')
            if(JSON.stringify(camera)!==before||document.activeElement!==focus||!win.isConnected||speed) throw Error('Window interrupted')
            const sounds=[...effects].map(v=>v.name)
            if(sounds.filter(n=>n==='register').length!==1||sounds.filter(n=>n==='chime').length!==2) throw Error('Till '+sounds)
            setSound(false)
            if(effects.size) throw Error('Mute')
            holidayDelivery(s)
            if(s.ledger.filter(l=>l.amount===32).length!==1||s.network.reputation!==45) throw Error('Duplicate premium')
            panels.replaceChildren()
            updateUI(true)
            render(s)
        }""")
        assert page.locator('#notifications div.notice').filter(has_text='32 M').count()
        page.locator('#account').click()
        letter = page.locator('#win-account .scene-letter')
        assert "Dorn & O'Neil" in letter.inner_text() and 'Keksfabrik Krümel' in letter.inner_text()
        shot(page, 'letter')

        # The first shipment has an invoice before the order closes. It survives the first payment and a reload.
        js("""()=>{
            panels.replaceChildren()
            const s=state,e=s.achievements.invoice
            const bill=s.accounts.find(a=>a.instalment&&a.lotId===e.lotId)
            if(!bill||s.lastBill||s.achievements.receipt||e.qty!==24||e.amount!==72||
              e.amount!==bill.amount||e.due!==bill.month) throw Error('Invoice')
            if(!e.photo||e.photo.length>49152) throw Error('Missing factory plate')
            if(scenePress(s,s.news[0])) throw Error('Article printed early')
            reachFirst('receipt',180)
            if(s.achievements.receipt.amount!==e.amount||s.achievements.receipt.month!==e.due) throw Error('Receipt')
            s.identity={...s.identity,companyName:'Dorn Technik'}
            state=deserialize(serialize(s))
            if(sceneMoment(state,'pallet')||state.achievements.invoice.photo!==e.photo) throw Error('Replayed or lost history')
            openPanel('account')
            updateUI(true)
        }""")
        receipt = page.locator('#win-account .scene-receipt')
        assert 'Keksfabrik Krümel' in receipt.inner_text() and '72,00' in receipt.inner_text()
        shot(page, 'receipt')
        js("panels.replaceChildren();openPanel('paper');readPaper(state.achievements.invoice.month+1);updateUI(true)")
        article = page.locator('#win-paper .scene-cutting')
        assert article.locator('h4').inner_text() == 'Erste Lieferung'
        assert "Dorn & O'Neil" in article.inner_text() and '24 × Blechdosen' in article.inner_text()
        assert '72,00' in article.inner_text() and 'Keksfabrik Krümel' in article.inner_text()
        page.wait_for_function("document.querySelector('.scene-plate img').naturalWidth===400")
        article.scroll_into_view_if_needed()
        shot(page, 'article')
        # Follow the same archived record in all languages and reopen the letter with both input methods.
        page.set_viewport_size({'width': 390, 'height': 820})
        for code in ('fr', 'en', 'ja', 'zh', 'it', 'es', 'de'):
            select_language(page, code)
            assert ('Die erste Kiste' in article.inner_text()) == (code == 'de')
            assert '{' not in article.inner_text() and "Dorn & O'Neil" in article.inner_text()
            assert article.evaluate('a=>a.scrollWidth<=a.clientWidth+1')
        page.locator('#win-paper [data-action=close]').tap()
        page.locator('#account').tap()
        fold = page.locator('#win-account [data-fold=scene-premium] summary')
        fold.tap()
        assert letter.is_visible()
        fold.press('Enter')
        assert not letter.is_visible()
        fold.press('Enter')
        assert letter.is_visible()
        for code in ('en', 'fr', 'it', 'es', 'ja', 'zh', 'de'):
            select_language(page, code)
            assert ('Danke für die Dosen' in letter.inner_text()) == (code == 'de')
            assert ('Gebucht' in receipt.text_content()) == (code == 'de')
            assert "Dorn & O'Neil" in letter.inner_text() and '{' not in letter.inner_text()
            assert page.locator('#win-account .content').evaluate('el=>el.scrollWidth<=el.clientWidth+1')

        # Use the rotated bench and make the other packer take over one of the first batches.
        page.set_viewport_size({'width': 1180, 'height': 812})
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function('reducedPayments.matches')
        for product, layout, detour in [(1, 0, False), (9, 2, False), (9, 2, True), (9, 0, False), (16, 1, False)]:
            js("""([product,layout,detour])=>{
                panels.replaceChildren()
                state=startShift(state.identity,product)
                arrangeWorkshop(state,layout)

                // The rotated bench now clears the door. Move it back into the way to miss the deadline.
                if(detour) {
                    const plan=newRemodel(state)
                    const issue=editRemodel(plan,{kind:'move',target:plan.draft.fittings[1],x:6,y:4})
                    const quote=reviewRemodel(plan)
                    if(issue||quote.issue) throw Error(issue||quote.issue)
                    applyRemodel(state,plan.draft,quote,false)
                }
                if(layout===2&&!state.fittings[1].rot) throw Error('Expected rotated bench')
                if(product===1) {
                    state.workers[3].job='Forschung'
                    assignPosts(state)
                }
                render(state)
                reachFirst('product')
                const event=state.achievements.product
                if(event.product!==product||event.table!==(product===1?2:1)) throw Error(JSON.stringify(event))
                showFirst('product')
                const before=sceneMoment(state,'product').t
                visualSessions.get(state).time+=.5
                if(before!==sceneMoment(state,'product').t) throw Error('Motion despite reduced motion')
            }""", [product, layout, detour])
            shot(page, f'product-{product}-{layout}' + ('-detour' if detour else ''))
            js("""detour=>{
                reachFirst('pallet')
                showFirst('pallet')
                const s=state
                if(sceneMoment(s,'product')) throw Error('Replayed reaction')
                if(detour) {
                    reachFirst('missed')
                    if(s.network.holiday!=='verpasst'||s.achievements.missed.qty!==12) throw Error('Wrong shortfall')
                    if(s.achievements.premium||sceneLedger(s).includes('scene-letter')) throw Error('False bonus')
                } else {
                    reachFirst('premium')
                    if(s.network.holiday!=='geliefert'||s.achievements.missed) throw Error('False delay')
                    const copy=sceneKeepsake(s,s.achievements.premium)
                    if(!copy.includes(tr(thanksFromBuyer[s.product]))||copy.includes('undefined')) throw Error('Letter')
                }
                if(effects.size) throw Error('Unexpected sound')
            }""", detour)
        assert not errors, errors
        print(engine.name, 'first pack, pallet, premium, invoice and receipt verified')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
