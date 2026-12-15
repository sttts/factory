"""Verify the live party, its album, cohorting and silent reload on desktop and touch."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company, found_workshop, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(browser, touch):
    width, height = (390, 844) if touch else (1366, 828)
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.goto(game.as_uri(), timeout=30000)
    found_company(page)
    found_workshop(page, company='Frosch & Söhne')
    js = page.evaluate
    party = page.locator('#party')

    def click(selector):
        target = page.locator(selector).first
        if touch:
            target.tap()
        else:
            target.click()

    def photograph(name):
        assert js("""()=>{
            const r=partyCard.getBoundingClientRect()
            return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&
                [...partyCard.querySelectorAll('button')].every(b=>{
                    const box=b.getBoundingClientRect()
                    return b.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
                })
        }""")
        if '--capture' in sys.argv:
            page.screenshot(path=Path(gettempdir()) / f'factory-party-{name}-{width}.png')

    # A real first pack, shown only once and recorded under the correct founding company.
    js("""async()=>{
        panels.replaceChildren()
        setHints('off')
        automaticPaper=false
        setSound(true)
        await soundReady
        for(let i=0;i<60*90&&!state.achievements?.product;i++) tick(state)
        updateUI(true)
    }""")
    party.wait_for()
    assert 'Erstes Produkt' in party.inner_text() and 'Frosch & Söhne' in party.inner_text()
    assert js("lastCue.has('cheers') && soundBuffers.get('cheers').duration>2")
    photograph('product')
    click('#party > button')
    js('updateUI(true)')
    assert party.is_hidden()

    # Four distinct plates per decade. Repeated successes merge into one card.
    assert js("""async()=>{
        setSound(false)
        lastCue.delete('cheers')
        const photos=new Set()
        const preview=startShift()
        for(let decade=1950;decade<=2020;decade+=10) {
            preview.month=(decade-1950)*12
            delete preview.achievements
            let previous
            for(const key of ['product','pallet','receipt','employer','director']) {
                const e=noteAchievement(preview,key)
                const el=document.createElement('div')
                el.innerHTML=partyPicture(preview,e)
                const plate=el.firstChild
                if(plate.dataset.plate===previous) return false
                previous=plate.dataset.plate
                document.body.append(el)
                const url=getComputedStyle(plate).backgroundImage
                plate.remove()
                if(+plate.dataset.decade!==decade||!url.startsWith('url("data:image/webp')) return false
                const image=new Image()
                image.src=url.slice(5,-2)
                await image.decode()
                photos.add(url+plate.dataset.plate)
            }
        }
        return photos.size===32
    }""")
    js("""()=>{
        state.month=840
        state.time=state.month*MONTH
        careerFirst(state,'quarter',{amount:200})
        careerFirst(state,'employer',{percent:84})
        updateUI(true)
    }""")
    assert party.locator('strong').count() == 2 and not js("lastCue.has('cheers')")
    assert party.locator('.party-picture').get_attribute('data-decade') == '2020'
    photograph('team')
    for language in ['en', 'fr', 'it', 'es', 'ja', 'zh', 'de']:
        select_language(page, language)
        party.wait_for()
        assert js("tr('Ein guter Arbeitgeber')") in party.locator('strong').first.inner_text(), (language, party.inner_text())
        assert ('Belegschaft' in party.inner_text()) == (language == 'de')
    click('#party .title button')
    assert party.is_hidden()
    js("state=deserialize(serialize(state));updateUI(true)")
    assert party.is_hidden() and not js("lastCue.has('cheers')")
    js("openPanel('career')")
    click('[data-fold="keepsake-product"] summary')
    assert page.locator('[data-fold="keepsake-product"] .party-picture').get_attribute('data-decade') == '1950'
    assert not errors, errors
    page.close()
    print(f'{width} first pack, audio, 32 plates, album, seven languages and silent restore OK')


with sync_playwright() as pw, pw.chromium.launch() as browser:
    check(browser, False)
    check(browser, True)
