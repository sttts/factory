"""Create, edit and restore named companies through the same controls used on phones."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from founding import found_company, press, select_language


root = Path(__file__).resolve().parents[1]
url = (root / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')).as_uri()
bug_form = 'https://github.com/sttts/factory/issues/new?template=bug_report.yml'


def check_save_files(browser, touch=False):
    width = 320 if touch else 1366
    page = browser.new_page(viewport={'width': width, 'height': 820}, has_touch=touch, locale='de-DE')
    page.goto(url, timeout=30000)
    found_company(page, 'Erika Muster', 'Beispielwerke', touch=touch)
    page.evaluate('setSpeed(0); state.money=407.25')
    press(page.locator('#gameMenu'), touch=touch)
    assert page.evaluate("""()=>{
        const row=document.querySelector('.game-options').getBoundingClientRect()
        const controls=['#audio','#saveGame','#importGame','.language','#showAbout']
            .map(selector=>document.querySelector(selector).getBoundingClientRect())
        const center=rect=>(rect.top+rect.bottom)/2
        return controls.every((rect,index)=>Math.abs(center(rect)-center(controls[0]))<4 &&
            rect.left>=row.left && rect.right<=row.right && (!index||rect.left>=controls[index-1].right-.5))
    }""")
    previous_id, previous = page.evaluate('[gameId,readSlot("resume")]')
    dialog = page.locator('#saveDialog[open]')
    save_button = page.locator('#saveGame')

    def open_save(anonymous=False):
        press(save_button, touch=touch)
        assert dialog.locator('#saveCompany').inner_text() == 'Beispielwerke'
        assert not dialog.locator('#anonymizeGame').is_checked()
        if anonymous:
            press(dialog.locator('#anonymizeGameLabel'), touch=touch)

    def save_closed():
        dialog.wait_for(state='hidden')
        assert page.locator('#games').is_visible()
        page.wait_for_function("document.activeElement===document.querySelector('#saveGame')")

    files = []
    for anonymous in (False, True):
        open_save(anonymous)
        with page.expect_download() as downloaded:
            press(dialog.locator('#downloadGame'), touch=touch)
        save_closed()
        name = 'factory-anonymized.json' if anonymous else 'factory-save.json'
        assert downloaded.value.suggested_filename == name
        data = Path(downloaded.value.path()).read_bytes()
        files.append({'name': name, 'mimeType': 'application/json', 'buffer': data})
        save = json.loads(data)
        assert save['state']['money'] == 407.25
        identity = save['state']['identity']
        if anonymous:
            assert b'Erika Muster' not in data and b'Beispielwerke' not in data and previous_id.encode() not in data
        else:
            assert identity == {'directorName': 'Erika Muster', 'companyName': 'Beispielwerke'}
    page.evaluate("""Object.defineProperties(navigator,{
        canShare:{configurable:true,value:({files:[file]})=>file.type==='text/plain'},
        share:{configurable:true,value:async({files:[file]})=>{
            window.shareAttempts=(window.shareAttempts||0)+1
            if(window.shareError) throw new DOMException('Share failed',window.shareError)
            window.sharedSave=[file.name,await file.text()]
        }}
    })""")
    open_save(anonymous=True)
    page.evaluate("window.shareError='AbortError'")
    press(dialog.locator('#sendGame'), touch=touch)
    page.wait_for_function('window.shareAttempts===1')
    assert dialog.is_visible() and not dialog.locator('#saveStatus').inner_text()
    page.evaluate("window.shareError='NotAllowedError'")
    press(dialog.locator('#sendGame'), touch=touch)
    dialog.locator('#saveStatus').wait_for()
    assert dialog.is_visible() and dialog.locator('#anonymizeGame').is_checked()
    page.evaluate('window.shareError=null')
    press(dialog.locator('#sendGame'), touch=touch)
    page.wait_for_function('window.sharedSave')
    save_closed()
    shared_name, shared_contents = page.evaluate('window.sharedSave')
    assert shared_name == 'factory-anonymized.txt'
    assert shared_contents.encode() == files[1]['buffer']
    page.evaluate("""Object.defineProperties(navigator,{
        canShare:{configurable:true,value:()=>false},
        clipboard:{value:{writeText:async text=>{window.copiedSave=text}}}
    })""")
    open_save(anonymous=True)
    press(dialog.locator('#sendGame'), touch=touch)
    page.wait_for_function('window.copiedSave')
    assert page.evaluate('window.copiedSave') == shared_contents
    save_closed()
    assert 'Spielstand kopiert' in save_button.get_attribute('aria-description')
    assert page.evaluate('readSlot("resume")') == previous

    def open_file(file):
        with page.expect_file_chooser() as picker:
            press(page.locator('#importGame'), touch=touch)
        picker.value.set_files(file)

    open_file({'name': 'broken.json', 'mimeType': 'application/json', 'buffer': b'{"format":'})
    page.locator('#gameList [role=alert]').wait_for()
    assert not page.locator('#registry').is_visible()
    assert page.locator('#gameList button').count() == 1
    open_file(files[0])
    page.locator('#registry[open]').wait_for()
    assert page.locator('#directorName').input_value() == 'Erika Muster'
    assert page.locator('#companyName').input_value() == 'Beispielwerke'
    press(page.locator('#registrySecondary'), touch=touch)
    assert page.locator('#gameList button').count() == 1
    open_file(files[0])
    page.locator('#registry[open]').wait_for()
    page.locator('#companyName').fill('Meine Kopie')
    press(page.locator('#register'), touch=touch)
    page.wait_for_function('previous=>hasControl && gameId!==previous && !registry.open && !games.open', arg=previous_id)
    assert page.evaluate("state.identity.companyName==='Meine Kopie' && state.money===407.25 && speed===0")
    assert page.evaluate('id=>readSlot("resume",id)', previous_id) == previous
    page.reload(timeout=30000)
    page.wait_for_function('hasControl')
    assert page.evaluate("state.identity.companyName==='Meine Kopie' && state.money===407.25 && speed===0")
    page.close()

    # A shared backup can also be opened from a fresh title screen with no browser saves.
    page = browser.new_page(viewport={'width': width, 'height': 820}, has_touch=touch, locale='de-DE')
    page.goto(url, timeout=30000)
    assert page.locator('#saveGame').is_hidden()
    open_file({'name': shared_name, 'mimeType': 'text/plain', 'buffer': shared_contents.encode()})
    page.locator('#registry[open]').wait_for()
    assert page.locator('#companyName').input_value() != 'Beispielwerke'
    page.locator('#directorName').fill('Erika')
    page.locator('#companyName').fill('Kopie ohne Namen')
    press(page.locator('#register'), touch=touch)
    page.wait_for_function('hasControl && !games.open && !registry.open')
    assert page.evaluate("state.identity.companyName==='Kopie ohne Namen' && state.money===407.25")
    page.close()


def drag_dialog(page, selector, dx, dy, handle='.title'):
    dialog = page.locator(selector)
    start = dialog.bounding_box()
    title = dialog.locator(handle).bounding_box()
    x, y = title['x'] + 45, title['y'] + title['height']/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + dx, y + dy, steps=4)
    page.mouse.up()
    end = dialog.bounding_box()
    assert abs(end['x'] - start['x'] - dx) <= 1 and abs(end['y'] - start['y'] - dy) <= 1, (selector, start, end)


def check_founding_advice(page):
    # Cycle through each branch's remarks without starting a company.
    card = page.locator('#foundingAdvice')
    box = card.bounding_box()
    assert box['x'] + box['width'] < page.locator('#registryForm').bounding_box()['x']
    assert page.locator('#foundingFunds strong').inner_text() == '300 M'
    assert page.locator('#industries b').all_text_contents() == ['Leicht', 'Mittel', 'Fortgeschritten', 'Schwer']
    page.locator('#hallLayouts input[value="2"]').check()
    for product, label in [(0, 'Mittelschwer'), (9, 'Leicht'), (16, 'Fortgeschrittene'), (1, 'Schwer')]:
        page.locator(f'#industries input[value="{product}"]').check()
        line = card.locator('q')
        first = line.inner_text()
        assert label in first and 'Chefsekretärin' in first, first
        card.focus()
        page.keyboard.press('Enter')
        assert line.inner_text() != first
        assert page.evaluate("""()=>{
            const lines=new Set()
            for(let i=0;i<5;i++){
                lines.add(foundingAdvice.querySelector('q').textContent)
                foundingAdvice.click()
            }
            return lines.size===5 && registry.open && !gameEntries().length && !state.time
        }""")
    assert page.locator('#hallLayouts input:checked').input_value() == '2'
    page.locator('#hallLayouts input[value="0"]').check()


def check_imprint(page, escape=False):
    # Only the open dialog may expose the postal address and the mail link.
    address = page.locator('#imprint address')
    button = page.locator('#showImprint')
    assert not address.text_content()
    button.click()
    assert page.locator('#imprintTitle').inner_text() == button.text_content()
    assert len(address.inner_text().splitlines()) >= 5
    mail = address.locator('a')
    assert mail.inner_text().split('@') == ['mail', 'playftd.com']
    assert mail.get_attribute('href') == 'mailto:' + mail.inner_text()
    if escape:
        drag_dialog(page, '#imprint', -120, 55)
        page.keyboard.press('Escape')
    else:
        page.locator('#closeImprint').click()
    page.wait_for_selector('#imprint:not([open]) address:empty', state='attached')
    assert page.locator('#games').is_visible()


def check_cover(page, wide=False):
    # The poster keeps its proportions and leaves the current save and controls reachable.
    page.wait_for_function('wide=>games.classList.contains("wide")===wide', arg=wide)
    art = page.locator('#boxArt')
    rect = art.bounding_box()
    assert page.evaluate("""()=>{
        const [start,...settings]=document.querySelectorAll('.game-options>*')
        const size=el=>parseFloat(getComputedStyle(el).fontSize)
        return start.classList.contains('primary-action') && settings.every(el=>size(el)<size(start))
    }""")
    if wide:
        assert rect['width'] >= 480
        assert page.locator('#gameList').bounding_box()['x'] >= rect['x'] + rect['width'] - 1
        assert page.evaluate("""()=>{
            const bg=getComputedStyle(games,'::backdrop')
            return bg.backgroundImage==='none' && bg.backgroundColor==='rgba(0, 0, 0, 0)'
        }""")
        assert page.evaluate("games.offsetWidth<innerWidth && games.offsetHeight<innerHeight && !$('#leaveGames').hidden")

        # Check the painted text and the transparent native language picker after rotation.
        assert page.evaluate("""()=>{
            const settings=[...document.querySelectorAll('.game-options>*:not(#newCompany)')]
            return settings.every(el=>{
                const r=el.getBoundingClientRect()
                return el.offsetTop===settings[0].offsetTop && [...el.children].filter(child=>!child.hidden).every(child=>{
                    const box=child.getBoundingClientRect()
                    return box.left>=r.left-.5 && box.right<=r.right+.5 && box.height<=r.height+.5
                })
            })
        }""")

        # No blank strip between the print, caption and window frame.
        cover = page.locator('#cover').bounding_box()
        caption = page.locator('#cover .strap').bounding_box()
        assert abs(cover['y'] - rect['y']) < 1, (cover, rect)
        assert abs(caption['y'] - rect['y'] - rect['height']) < 1, (caption, rect)
        assert abs(cover['height'] - rect['height'] - caption['height']) < 1, (cover, rect, caption)
    else:
        assert 100 < rect['width'] < page.locator('#games').bounding_box()['width'] * .6
    assert abs(rect['width'] * 941 / 1672 - rect['height']) < 1
    assert art.evaluate("el=>getComputedStyle(el).backgroundImage!=='none'")
    assert page.evaluate('games.scrollHeight<=games.clientHeight+1 && games.scrollWidth<=games.clientWidth+1')
    assert page.locator('#boxArt, #gameList button:first-of-type, .game-options>*').evaluate_all("""items=>items.every(el=>{
        const r=el.getBoundingClientRect()
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })""")


def check_poster(page):
    assert page.locator('#posterView[open]').is_visible()
    assert page.evaluate("""()=>{
        const art=posterView.querySelector('.title-print'),r=art.getBoundingClientRect()
        return buttonHelp(document.querySelector('#closePoster')) &&
            getComputedStyle(art).backgroundImage===getComputedStyle(boxArt).backgroundImage &&
            Math.abs(r.width-Math.min(innerWidth,innerHeight*1672/941))<1 &&
            Math.abs(r.height-r.width*941/1672)<1 && r.left>=-1 && r.top>=-1 &&
            r.right<=innerWidth+1 && r.bottom<=innerHeight+1
    }""")


def check_issue_link(page):
    # Intercept the new tab locally. Only the template name may leave the game.
    toggle = page.locator('#reportToggle')
    link = page.locator('#reportLink')
    toggle.press('Enter')
    assert link.evaluate('el => document.activeElement === el')
    assert link.locator('span').inner_text() == 'Fehler melden'
    assert page.evaluate("['reportToggle','reportLink','reportCopy'].every(id=>buttonHelp(document.getElementById(id)))")
    assert link.get_attribute('href') == bug_form
    assert page.locator('#checkRelease').is_hidden()
    if '--source' not in sys.argv:
        assert len(page.locator('#runningVersion').inner_text()) == 7

    page.locator('#reportCopy').click()
    page.locator('#reportCopy.copied').wait_for()
    assert page.evaluate("window.report===factoryReport(state)")
    assert link.get_attribute('href') == bug_form
    page.context.route('https://github.com/**', lambda route: route.fulfill(content_type='text/html', body='GitHub'))
    with page.expect_popup() as popup:
        link.click()
    tab = popup.value
    tab.wait_for_url(bug_form)
    assert tab.evaluate('!window.opener && !document.referrer')
    tab.close()
    page.bring_to_front()
    assert page.locator('#reportCopy.copied').is_visible()
    page.keyboard.press('Escape')
    assert page.locator('#reportMenu').is_hidden() and toggle.evaluate('el=>document.activeElement===el')
    assert page.locator('#games[open]').is_visible()


def check_title_menu(page):
    # On a landscape phone the save list leaves less than half the viewport for settings.
    page.set_viewport_size({'width': 667, 'height': 375})
    page.goto(url, timeout=30000)
    page.locator('#gameList button').first.wait_for()
    assert page.locator('#games.splash[open]').is_visible()
    assert page.locator('#boxArt').is_visible()
    openings = []
    report_labels = set()
    for language in ('de', 'en', 'fr', 'it', 'es', 'ja', 'zh'):
        page.locator('#language').select_option(language)
        page.locator('#reportToggle').click()
        assert page.locator('#reportMenu').is_visible() and page.locator('#reportCopy').is_hidden()
        assert page.locator('#reportLink span').inner_text() == page.locator('#reportToggle').get_attribute('aria-label')
        report_labels.add(page.locator('#reportLink span').inner_text())
        assert page.locator('#reportLink').get_attribute('href') == bug_form
        assert page.evaluate("""()=>{
            const options=document.querySelectorAll('.game-options>*')
            return games.scrollHeight<=games.clientHeight+1 && [...options].every(el=>{
                const text=el.querySelector('span')
                return el.scrollWidth<=el.clientWidth+1 && (!text||text.offsetHeight<26)
            })
        }"""), language
        check_imprint(page)
        assert page.locator('#reportMenu').is_hidden()
        page.locator('#showAbout').click()
        assert not page.locator('#about #copyLog, #about textarea').count()
        assert page.evaluate("""()=>['menuPoster','aboutPoster'].every(id=>{
            const button=document.getElementById(id)
            return button.getAttribute('aria-label')===tr('Titelbild vergrößern')&&buttonHelp(button)
        })""")
        assert page.locator('#showAbout span').text_content() == page.evaluate("tr('Über')")
        assert page.locator('#aboutTitle').text_content() == page.evaluate("tr('Über das Spiel')")
        assert ('Führungserfahrung' in page.locator('#about').inner_text()) == (language == 'de')
        openings.append(page.locator('#pressQuestion,.boss-quote span,.shop-quote span').all_text_contents())
        if language == 'de':
            # The punchline should be visible above the navigation buttons on a phone.
            page.set_viewport_size({'width': 390, 'height': 640})
            assert page.evaluate("""()=>$('.shop-quote').getBoundingClientRect().bottom<=
                $('#about article').getBoundingClientRect().bottom""")
            page.set_viewport_size({'width': 667, 'height': 375})
        assert page.evaluate("""()=>['#backToMenu','#nextQuestion'].every(id=>{
            const el=$(id),r=el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })""")
        page.locator('#closeAbout').click()

    # The origin story opens the interview in every language, followed by the six original exchanges.
    for line, word in zip(openings[0], ('Schublade', 'Jugendtraum', 'Dreischichtbetrieb'), strict=True):
        assert word in line
    assert all(len(set(lines)) == 7 for lines in zip(*openings, strict=True))
    page.locator('#showAbout').click()
    assert page.locator('#nextQuestion small').inner_text() == '1 / 7'
    answers = []
    for _ in range(7):
        answers.append(page.locator('.shop-quote span').inner_text())
        page.locator('#nextQuestion').click()
    assert len(set(answers)) == 7 and page.locator('.shop-quote span').inner_text() == answers[0]
    assert page.evaluate('!gameId && !hasControl && gameEntries().length===2')
    page.locator('#backToMenu').click()
    page.set_viewport_size({'width': 320, 'height': 480})
    check_cover(page)

    # Reloading the chooser keeps both slots available without a second splash.
    page.reload(timeout=30000)
    assert page.locator('#games[open]:not(.splash)').is_visible()
    assert page.locator('#gameList button').count() == 2 and not page.evaluate('gameId')
    check_cover(page)
    assert len(report_labels) == 7

    # A fresh tab uses the most recent readable slot, leaving both saved companies untouched.
    expected = page.evaluate("""()=>{
        const latest=gameEntries()[0]
        const identity=JSON.parse(readSlot('resume',latest.id)).state.identity
        storeResume('bad', JSON.stringify({state:{identity:{directorName:'Invalid',companyName:'Broken'}}}))
        localStorage.setItem(slotKey('saved','bad'),latest.at+1)
        return identity.directorName
    }""")
    assert expected in ('花子', 'Greta')
    page.locator('#newCompany').click()
    assert page.locator('#directorName').input_value() == expected
    assert page.locator('#companyName').input_value() == ''
    page.locator('#directorName').fill('Discarded draft')
    page.locator('#registrySecondary').click()
    page.locator('#newCompany').click()
    assert page.locator('#directorName').input_value() == expected
    assert page.evaluate("!gameId && !hasControl && gameEntries().length===3 && !JSON.stringify(localStorage).includes('Discarded draft')")
    page.close()


def check_layout_previews(page):
    # Cancel and switch branches within one turn. Only the last set of plans may be painted.
    probe = page.evaluate_handle("""() => {
        const canvases=()=>[...document.querySelectorAll('#hallLayouts canvas')]
        const painted=c=>c.getContext('2d').getImageData(0,c.height/2,c.width,1).data.some(value=>value)
        $('#newCompany').click()
        const discarded=canvases()
        $('#registrySecondary').click()
        $('#newCompany').click()
        $('#hallLayouts input[value="2"]').click()
        discarded.push(...canvases())
        $('#industries input[value="9"]').click()
        const current=canvases()
        let ready
        requestAnimationFrame(()=>{
            ready=registry.open && registryForm.elements.hallPlan.value==='2' &&
                current.length===3 && !current.some(painted)
        })
        return ()=>current.every(painted) && {ready,obsolete:discarded.some(painted)}
    }""")
    result = page.wait_for_function('check=>check()', arg=probe).json_value()
    probe.dispose()
    assert result == {'ready': True, 'obsolete': False}, result
    page.locator('#registrySecondary').tap()
    assert page.evaluate('!gameEntries().length')


def check_first_desk(browser):
    # A pending answer survives a reload, without a second order or a running clock.
    page = browser.new_page(viewport={'width': 360, 'height': 740}, has_touch=True, locale='de-DE')
    page.set_default_timeout(6500)
    page.goto(url, timeout=30000)
    check_layout_previews(page)
    page.locator('#newCompany').tap()
    page.locator('#directorName').fill('Greta Dorn')
    page.locator('#companyName').fill('Dorn & Co.')
    page.locator('#register').tap()
    prompt = page.locator('#firstDesk[open]')
    prompt.wait_for()
    js = page.evaluate

    # Exclude Firefox's focus tooltip and WebKit's optional trailing line break after the final paragraph.
    snapshot = """[gameId, state.firstDesk, state.job.lotId, state.money,
                   firstDesk.querySelector('.title').innerText, firstDesk.querySelector('.first-desk-body').innerText.trimEnd()]"""
    before = js(snapshot)
    page.reload(timeout=30000)
    prompt.wait_for()
    assert before == js(snapshot)
    assert js('state.time===0 && !clockRunning() && !routineStatus(state).count')
    assert 'Chefsekretärin' in prompt.inner_text() and not prompt.locator('.hilde-portrait').inner_text()
    assert prompt.locator('.first-answers small').all_text_contents() == ['Automatik anfangs aus', 'Automatik anfangs an']
    assert prompt.evaluate('el=>el.scrollWidth<=el.clientWidth && el.querySelector(".first-desk-body").scrollHeight<=el.querySelector(".first-desk-body").clientHeight')

    # Choosing Hilde is a preset. Changing one of the ordinary switches must survive another reload.
    page.locator('#askHilde').tap()
    assert js('!firstDesk.open && !("firstDesk" in state) && routineStatus(state).count===3')
    assert [before[0], before[2], before[3]] == js('[gameId, state.job.lotId, state.money]')
    page.locator('[data-deal=purchase]').tap()
    page.locator('#supplierMenu [data-supply=market]').tap()
    page.locator('#win-market [data-fold=reorder]:not([open]) summary').tap()
    page.locator('#win-market [data-action="manual:buying"]').tap()
    assert js('!state.autoBuy && state.autoOrder && routineStatus(state).care')
    page.reload(timeout=30000)
    page.wait_for_function('hasControl')
    assert js('!firstDesk.open && !state.autoBuy && state.autoOrder && routineStatus(state).care')
    page.close()


def check(engine):
    with engine.launch() as browser:
        context = browser.new_context(locale='de-DE', viewport={'width': 1366, 'height': 820})
        errors = []
        context.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
        context.set_default_timeout(6500)
        page = context.new_page()
        page.goto(url, timeout=30000)
        js = page.evaluate
        dialog = page.locator('#registry')
        assert page.title() == 'Factory Tycoon Deluxe'
        assert page.locator('#games.splash #boxArt').is_visible()
        assert js('!gameId && !hasControl && !state.time && !readSlot("resume")')
        drag_dialog(page, '#games', 45, 0, '#boxArt')
        assert not js('posterView.open')
        page.keyboard.press('Enter')
        dialog.wait_for()
        assert not page.locator('#directorName').input_value() and not page.locator('#companyName').input_value()
        drag_dialog(page, '#registry', 80, 16)
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        assert js('!speed && state.time===0 && !readSlot("resume")')
        page.keyboard.press('Escape')
        assert not dialog.is_visible() and page.locator('#newCompany').is_visible()
        assert js('!gameId && !gameEntries().length')
        page.locator('#newCompany').click()
        page.locator('#register').click()
        assert dialog.is_visible() and page.locator('#registryError').inner_text() == 'Bitte gib deinen Namen ein.'
        page.locator('#directorName').fill('   ')
        page.locator('#register').click()
        assert js('!speed && !state.identity')
        page.reload(timeout=30000)
        assert page.locator('#games[open]:not(.splash)').is_visible()
        page.locator('#newCompany').click()
        dialog.wait_for()

        # Shortcuts, language changes and IME text must not affect the factory.
        page.locator('#directorName').press_sequentially("Rita O'Neil")
        page.locator('#companyName').fill('  Müller & Töchter  ')
        assert page.locator('#industries img').count() == 4
        assert page.locator('#industries input:checked').input_value() == '0'
        check_founding_advice(page)
        page.locator('#industries input[value="9"]').check()
        current = js('foundingChoices.get(9).turn')
        examples = {'en': 'e.g. Wood & Grain', 'fr': 'p. ex. Dupré & Dubois', 'es': 'p. ej. Robles y Pinos',
                    'it': 'es. Legno & Figli', 'zh': '例如：成材木业', 'ja': '例：木戸製材', 'de': 'z. B. Kern & Kante'}
        for language, example in examples.items():
            page.locator('#registryLanguage').select_option(language)
            assert page.locator('#directorName').input_value() == "Rita O'Neil"
            assert page.locator('#companyName').input_value() == '  Müller & Töchter  '
            assert page.locator('#companyName').get_attribute('placeholder') == example
            assert js('!speed && state.time===0 && !state.rot')
            assert ('Dein Name' in dialog.inner_text()) == (language == 'de')
            assert page.locator('#industries input:checked').input_value() == '9'
            assert js("$('#firstOrder').innerText.includes(tr('Gattersäge'))")
            assert js("foundingChoices.get(9).turn") == current
            assert js("""()=>{
                const text=foundingAdvice.querySelector('q').textContent
                const choice=foundingChoices.get(9)
                return text.includes(tr(choice.lead)) && text.includes(tr(foundingLines[9][choice.turn])) &&
                    text.includes(tr(foundingIntroductions[(choice.turn+choice.intro)%foundingIntroductions.length]))
            }""")
        page.locator('#industries input[value="0"]').check()
        if '--capture' in sys.argv and engine.name == 'chromium':
            page.locator('#companyName').blur()
            page.screenshot(path=root / 'art/03-spiel/gruendung.png')
        page.locator('#companyName').press('Enter')
        dialog.wait_for(state='hidden')
        page.locator('#firstDesk[open]').wait_for()
        assert js('state.time===0 && !clockRunning() && !routineStatus(state).count')
        page.keyboard.press('Escape')
        assert js('firstDesk.open && !state.time')
        page.locator('#runMyself').press('Enter')
        assert js('!firstDesk.open && !routineStatus(state).count && !("firstDesk" in state)')
        assert js('speed===1 && state.identity.companyName==="Müller & Töchter"')
        assert page.title() == 'Factory Tycoon Deluxe · Müller & Töchter'

        # The illustrated F fills a single square at the start of the bar.
        menu = page.locator('#gameMenu').bounding_box()
        assert menu['width'] == menu['height'] == page.locator('header').bounding_box()['height']
        assert page.locator('#gameMenu img').bounding_box() == menu
        page.locator('#gameMenu img').click()
        check_cover(page, wide=True)
        page.locator('#boxArt').press('Enter')
        assert not dialog.is_visible() and js('games.open')
        clock = js('state.time')
        page.locator('#boxArt').click()
        check_poster(page)
        page.locator('#closePoster').click()
        page.locator('#menuPoster').press('Enter')
        check_poster(page)
        page.keyboard.press('Escape')
        assert js('games.open && !posterView.open && state.time') == clock

        # A wide desk leaves room for a long drag without hitting the right edge.
        page.set_viewport_size({'width': 1600, 'height': 820})
        drag_dialog(page, '#games', 130, -70)
        menu_position = page.locator('#games').bounding_box()
        check_imprint(page, escape=True)
        js("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.report=text}}})""")
        check_issue_link(page)
        assert page.locator('#games').bounding_box() == menu_position
        assert js('state.time') == clock
        page.locator('#showAbout').click()
        drag_dialog(page, '#about', 120, 50)

        # The diagnostic action lives only in the GitHub menu, even with an active game.
        assert page.locator('#about .registry-actions button').count() == 2
        assert not page.locator('#about #copyLog, #about textarea').count()
        assert js("window.report===factoryReport(state) && state.time") == clock
        page.locator('#nextQuestion').click()
        question = page.locator('#pressQuestion').inner_text()
        position = page.locator('#about').bounding_box()
        page.locator('#aboutPoster').click()
        check_poster(page)
        page.keyboard.press('Escape')
        assert page.locator('#pressQuestion').inner_text() == question
        assert page.locator('#about').bounding_box() == position
        assert js('aboutGame.open && !posterView.open && state.time') == clock

        # A smaller viewport must recover both the foreground dialog and the underlying menu.
        page.set_viewport_size({'width': 390, 'height': 580})
        page.wait_for_function("""()=>[games,aboutGame].every(dialog=>{
            const r=dialog.getBoundingClientRect()
            return r.x>=0 && r.y>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1
        })""")
        page.keyboard.press('Escape')
        assert not page.locator('#about').is_visible() and js('games.open && state.time') == clock
        page.keyboard.press('Escape')
        page.set_viewport_size({'width': 1366, 'height': 820})
        page.wait_for_function('t=>!games.open && state.time>t', arg=clock)
        js('setSpeed(0);state.money=320;openPanel("office");updateUI(true)')
        office = page.locator('#win-office')
        def rename():
            administration = office.locator('[data-fold=administration]')
            if not administration.evaluate('el=>el.open'):
                administration.locator('summary').click()
            office.locator('[data-action=rename]').click()

        assert "Rita O'Neil" in office.locator('.identity').inner_text()
        if '--capture' in sys.argv and engine.name == 'chromium':
            office.locator('[data-action=focusBoss]').click()
            page.wait_for_function('!sceneDirty')
            page.mouse.move(150, 73)
            page.screenshot(path=root / 'art/03-spiel/firmenschild.png')
        rename()
        assert not page.locator('#industry').is_visible()
        page.locator('#companyName').fill('Vorsicht <b>')
        page.locator('#register').click()
        assert dialog.is_visible()
        page.keyboard.press('Escape')
        assert js('state.identity.companyName==="Müller & Töchter" && !speed')

        # A live balance update must not detach the next button before the pointer reaches it.
        page.mouse.move(7, 7)
        assert office.evaluate("""win=>{
            const admin=win.querySelector('[data-fold=administration]')
            admin.querySelector('summary').focus()
            const button=admin.querySelector('[data-action=rename]'),before=win.lastText
            state.money=321
            refreshPanel(win)
            return before!==win.lastText && admin.open && button.isConnected
        }""")

        # Use a dictionary key as a proper name. Printed names must remain literal and historical.
        rename()
        found_company(page, '花子', 'Blechdosen')
        assert js('!speed && state.money===321')
        select_language(page, 'en')
        assert 'Blechdosen' in office.locator('.identity').inner_text()
        js('openPanel("exchange");openPanel("paper");updateUI(true)')
        assert page.locator('.share-cert>b').text_content() == 'Blechdosen'
        assert 'Müller & Töchter' in page.locator('.imprint').inner_text()
        assert js('JSON.parse(readSlot("resume")).state.identity.directorName==="花子"')
        page.reload(timeout=30000)
        assert not dialog.is_visible()
        assert js('state.identity.companyName==="Blechdosen" && state.money===321 && !speed')
        js('openPanel("office")')
        rename()
        assert page.locator('#directorName').input_value() == '花子'
        page.locator('#registrySecondary').click()
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        assert page.locator('#directorName').input_value() == '花子'
        assert page.locator('#companyName').input_value() == ''
        page.locator('#register').click()
        assert page.locator('#registryError').inner_text() == 'Enter a company name.'
        assert js("registry.open && document.activeElement.id==='companyName' && gameEntries().length===1")
        page.locator('#directorName').fill('Discarded draft')
        page.locator('#industries input[value="1"]').check()
        assert page.locator('#directorName').input_value() == 'Discarded draft'
        page.keyboard.press('Escape')
        assert js('state.money===321 && state.identity.directorName==="花子" && state.product===0')

        # An unfinished edit cannot replace the last confirmed name or leave a running game paused.
        js('state.money=430;setSpeed(2);openPanel("office")')
        rename()
        page.locator('#directorName').fill('Unfinished')
        assert js('!speed')
        page.reload(timeout=30000)
        assert js('state.identity.directorName==="花子" && state.money===430 && speed===2')

        # An independent company keeps the selected industry through the first reload and game switch.
        page.locator('header [data-panel=clock]').click()
        page.locator('#newCompany').click()
        assert page.locator('#directorName').input_value() == '花子'
        assert page.locator('#industries input:checked').input_value() == '0'
        page.locator('#industries input[value="16"]').check()
        found_company(page, 'Greta', 'Weberei')
        page.reload(timeout=30000)
        assert js('state.product===16 && state.foundingProduct===16 && state.objects[0].type==="loom"')
        page.locator('#guide').click()
        assert js("$('#win-guide').innerText.includes(tr('Stoffballen'))")
        assert 'Krümel' not in page.locator('#win-guide').inner_text()
        page.locator('header [data-panel=clock]').click()
        assert page.locator('#gameList button').count() == 2
        page.set_viewport_size({'width': 1333, 'height': 570})
        check_cover(page, wide=True)
        assert js("$('#gameList').scrollHeight<=$('#gameList').clientHeight+1")

        # Measure the gaps between the painted edges, including the raised yellow button.
        page.set_viewport_size({'width': 390, 'height': 720})
        check_cover(page)
        gaps = js("""()=>{
            const [a,b,start,settings]=[...document.querySelectorAll('#gameList button,#newCompany,.game-options>.language')]
                .map(el=>el.getBoundingClientRect())
            return [b.top-a.bottom,start.top-b.bottom-2,settings.top-start.bottom-3]
        }""")
        assert all(abs(gap - 10) < 1 for gap in gaps), gaps
        page.locator('#gameList button', has_text='Blechdosen').click()
        page.wait_for_function('hasControl && state.product===0 && state.money===430')

        # Keep the second tab's list and most recent director stable across the two registration attempts.
        assert js("setSpeed(0);saveLocal('resume')")
        check_title_menu(context.new_page())
        assert not errors, errors[:2]
        check_first_desk(browser)

        # A small touch viewport can choose an existing legacy save after reloading the menu.
        phone = browser.new_page(viewport={'width': 320, 'height': 480}, has_touch=True, locale='ja-JP')
        phone.set_default_timeout(6500)
        phone.goto(url, timeout=30000)
        phone.locator('#newCompany').tap()
        assert phone.locator('#directorLabel').inner_text() == 'あなたの名前'
        assert phone.locator('#companyName').get_attribute('placeholder') == '例：折田包装'

        # A clipped placeholder does not make the surrounding dialog overflow.
        for language in ('de', 'en', 'fr', 'it', 'es', 'zh', 'auto'):
            phone.locator('#registryLanguage').select_option(language)
            assert phone.evaluate("""()=>{
                const ctx=document.createElement('canvas').getContext('2d')
                for(const trade of registryForm.elements.industryProduct) {
                    trade.click()
                    for(const field of nameInputs) {
                        const css=getComputedStyle(field)
                        ctx.font=css.font
                        const width=field.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
                        if(field.value||!field.placeholder||ctx.measureText(field.placeholder).width>width) return false
                    }
                }
                return registry.scrollWidth<=registry.clientWidth
            }"""), language
        phone.locator('#registrySecondary').tap()
        assert phone.locator('#games.splash').is_visible() and not phone.evaluate('gameEntries().length')
        check_imprint(phone)
        phone.locator('#newCompany').tap()
        phone.locator('#industries label:has(input[value="1"])').tap()
        assert phone.evaluate("$('#firstOrder').innerText.includes(tr('Schweißerei'))")
        phone.set_viewport_size({'width': 390, 'height': 844})
        advice = phone.locator('#foundingAdvice')
        assert phone.evaluate("""()=>{
            const bounds=id=>document.getElementById(id).getBoundingClientRect()
            const card=bounds('foundingAdvice')
            return card.top>=bounds('industries').bottom && card.bottom<=bounds('firstOrder').top &&
                card.left>=bounds('registryForm').left && card.right<=bounds('registryForm').right
        }""")
        phrase = advice.inner_text()
        advice.tap()
        assert advice.inner_text() != phrase and phone.evaluate('registry.open && !gameEntries().length')
        phone.set_viewport_size({'width': 320, 'height': 480})
        phone.evaluate("value=>localStorage.setItem('factory-autosave',value)", (root / 'tests/fixtures/factory-1.json').read_text())
        phone.reload(timeout=30000)
        assert phone.locator('#games[open]:not(.splash)').is_visible()
        phone.locator('#gameList [data-game="main"]').tap()
        phone.wait_for_function('state.debt===100 && registry.open')
        assert not phone.locator('#industry').is_visible()
        assert not advice.is_visible() and not phone.locator('#foundingFunds').is_visible()
        found_company(phone, '山田 太郎', '青空工業')
        assert phone.evaluate('state.debt===100 && !speed && state.identity.companyName==="青空工業"')
        phone.locator('#gameMenu').tap()
        check_cover(phone)
        assert phone.evaluate("$('#coverDate').textContent===tr('Blechstadt · '+dateAt(state.month))")
        phone.set_viewport_size({'width': 1024, 'height': 768})
        check_cover(phone, wide=True)
        phone.locator('#boxArt').tap()
        check_poster(phone)
        phone.locator('#closePoster').tap()
        phone.set_viewport_size({'width': 568, 'height': 320})
        check_cover(phone)
        phone.locator('#showAbout').tap()
        phone.locator('#aboutPoster').tap()
        check_poster(phone)
        phone.set_viewport_size({'width': 320, 'height': 480})
        check_poster(phone)
        phone.locator('#posterView .title-print').tap()
        assert phone.evaluate('!posterView.open && aboutGame.open')
        phone.locator('#backToMenu').tap()
        check_cover(phone)
        phone.locator('#leaveGames').tap()
        assert phone.evaluate('!games.open && !speed && state.identity.companyName==="青空工業"')

        # A registered legacy slot provides the player's name, never the next factory's name.
        phone.locator('#gameMenu').tap()
        phone.locator('#newCompany').tap()
        assert phone.locator('#directorName').input_value() == '山田 太郎'
        assert phone.locator('#companyName').input_value() == ''
        phone.locator('#register').tap()
        assert phone.locator('#registryError').inner_text() == '会社名を入力してください。'
        phone.locator('#registrySecondary').tap()
        assert phone.evaluate('state.identity.companyName==="青空工業" && gameEntries().length===1')

        # End a real shift in debt, reload it and reach the manual fallback through the loss window.
        phone.evaluate("""()=>{
            const s=startShift(state.identity)
            s.money=s.startingCash=200
            book(s,-300,'Umbau','investment')
            replaceGame(s,null,1)
            advanceClock(242)
            updateUI(true)
        }""")
        phone.locator('#win-lost').wait_for()
        article = phone.locator('#win-lost .last-edition')
        assert article.locator('h3 bdi').inner_text() == '青空工業'
        assert '倒産' in article.locator('h3').inner_text()
        assert '300.00' in article.locator('blockquote').inner_text()
        assert '次の挑戦' in article.locator('.retry-advice').inner_text()
        assert article.locator('.last-photo').get_attribute('data-decade') == '1950'
        before = article.inner_text()
        phone.reload(timeout=30000)
        assert article.inner_text() == before
        assert article.evaluate('a=>a.scrollWidth<=a.clientWidth')
        assert phone.evaluate("""()=>[...document.querySelectorAll('#win-lost .group button')].every(b=>{
            const r=b.getBoundingClientRect()
            return r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })""")

        # Each page scrolls as one column. The full cover photo starts above the fixed page turn.
        size = phone.locator('#win-lost [data-action=readingSize]')
        assert size.get_attribute('aria-label') == 'ウィンドウを最大化'
        size.tap()
        assert phone.locator('#win-lost').bounding_box() == dict(x=0, y=0, width=320, height=480)
        size.tap()
        photograph = article.locator('.last-photo')
        first = photograph.bounding_box()
        footer = phone.locator('#win-lost .group')
        controls = footer.bounding_box()
        assert first['y']+first['height'] <= controls['y']
        offset = article.evaluate('el=>{el.scrollTop=500; return el.scrollTop}')
        assert offset > 0 and photograph.bounding_box()['y'] < first['y']
        assert footer.bounding_box() == controls
        phone.locator('[data-action=readVerdict]').tap()
        assert '最後の決算' in article.inner_text()
        assert article.evaluate('a=>a.scrollWidth<=a.clientWidth')
        track = article.locator('.closing-track')
        track.tap(position={'x': 2, 'y': 18})
        assert track.get_attribute('aria-valuenow') == '0'
        phone.locator('[data-action=compareVerdict]').tap()
        assert not track.locator('path.example').is_visible()
        phone.locator('[data-action=returnVerdict]').tap()
        assert article.evaluate('el=>el.scrollTop') == offset
        assert article.inner_text() == before
        phone.locator('#win-lost [data-action="panel:clock"]').tap()

        # A tap on the translated stamp returns to the same issue, even at 320 pixels.
        current = phone.locator('#gameList [aria-current=true]')
        assert current.locator('b').inner_text() == '倒産'
        assert current.evaluate("""button=>{
            const stamp=button.querySelector('b').getBoundingClientRect()
            return button.scrollWidth<=button.clientWidth && [...button.querySelectorAll('strong,span,time')].every(el=>{
                const r=el.getBoundingClientRect()
                return r.bottom<=stamp.top || r.right<=stamp.left
            })
        }""")
        current.locator('b').scroll_into_view_if_needed()
        ink = current.locator('b').bounding_box()
        phone.touchscreen.tap(ink['x'] + ink['width']/2, ink['y'] + ink['height']/2)
        assert not phone.locator('#games').is_visible() and article.inner_text() == before
        phone.locator('#win-lost [data-action="panel:clock"]').tap()
        phone.evaluate("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied')}}})""")
        phone.locator('#reportToggle').tap()
        phone.locator('#reportCopy').tap()
        phone.locator('#reportCopy.failed').wait_for()
        assert not phone.locator('#reportMenu input, #reportMenu textarea, #reportMenu [contenteditable]').count()
        assert phone.locator('#reportCopy span').inner_text() == phone.evaluate("tr('Kopieren fehlgeschlagen')")
        assert phone.evaluate("""()=>{
            const box=games.getBoundingClientRect(),popup=reportMenu.getBoundingClientRect()
            return popup.left>=box.left && popup.right<=box.right && popup.bottom<=box.bottom
        }""")

        # Repeat through the same button. The log only goes to the test clipboard.
        phone.evaluate("navigator.clipboard.writeText=async text=>{window.report=text}")
        phone.locator('#reportCopy').tap()
        phone.locator('#reportCopy.copied').wait_for()

        # The saved trace keeps its original labels. The clipboard follows the player's language.
        original, report = phone.evaluate('[factoryReport(state, String), window.report]')
        assert 'Betrieb · Insolvenz' in original and 'Umbau · -300' in original
        assert '運転 · 倒産' in report and '改装 · -300.00\xa0M → -100.00\xa0M' in report
        assert '青空工業' not in report and '山田 太郎' not in report
        phone.locator('#reportToggle').tap()
        assert phone.locator('#reportMenu').is_hidden()
        phone.locator('#showAbout').tap()
        assert not phone.locator('#about #copyLog, #about textarea').count()
        phone.locator('#backToMenu').tap()
        phone.locator('#leaveGames').tap()
        assert phone.evaluate("state.lost && !speed && !$('#logText')")
        check_save_files(browser, touch=engine.name=='webkit')
        print(engine.name, 'names and registration OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
