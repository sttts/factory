"""Check the first workshop's actual goods, machines, supplier clocks and signed invoices in the offline game."""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company, select_language


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def play(browser, width, options):
    touch = width < 600
    height = {360: 780, 390: 844, 1366: 768}[width]
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE', has_touch=touch)
    page.set_default_timeout(12000)
    js = page.evaluate
    errors = []
    page.on('pageerror', lambda error: errors.append(error.stack))
    page.goto(game.as_uri(), timeout=40000)
    found_company(page, company='Kleineisen & Co.')
    page.mouse.move(2, 2)
    js("setSpeed(0);setHints('off');panels.replaceChildren()")
    guide = page.locator('#win-guide')
    picture = guide.locator('.workshop-picture')
    receipts = picture.locator('.receipt-pictures')

    def activate(target):
        if touch:
            target.tap()
        else:
            target.focus()
            page.keyboard.press('Enter')

    def capture(name, panel=guide):
        assert not errors, errors
        assert panel.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), name
        if options.capture:
            page.mouse.move(2, 2)
            assert panel.locator('.receipt-goods img:visible').evaluate_all('''async goods=>{
                await Promise.all(goods.map(img=>img.decode()))
                return goods.every(img=>img.naturalWidth>0 && img.clientWidth>0)
            }'''), name
            panel.screenshot(path=options.out / f'workshop-{name}-{width}.png')

    # A header is not a picture if the packed game forgot to include its background.
    def check_banner(panel):
        banner = panel.locator('.workshop-banner')
        assert banner.is_visible()
        assert banner.evaluate(r'''async el=>{
            const url=getComputedStyle(el).backgroundImage.match(/url\(["']?([^"')]+)/)
            if(!url) return false
            const image=new Image()
            image.src=url[1]
            await image.decode()
            return image.naturalWidth>0 && el.clientHeight>0 && el.clientWidth>el.clientHeight
        }''')

    # A value must belong to the same visual column as the product, even at 360 px.
    def check_figures(panel, expected):
        itemized = panel.locator('.receipt-pictures.itemized')
        assert itemized.locator('.order-figures dt').all_inner_texts() == ['Anzahl', 'Kosten', 'Marge']
        cells = itemized.locator('.order-figures dd').all_text_contents()
        assert cells == expected, cells
        assert itemized.evaluate('''el=>{
            const tickets=el.querySelectorAll('.receipt-goods > span')
            return Array.from(el.querySelectorAll('dd')).every((cell,i)=>{
                const box=cell.getBoundingClientRect(),ticket=tickets[i%3].getBoundingClientRect()
                return cell.scrollWidth<=cell.clientWidth+1 && box.bottom<=ticket.bottom &&
                    Math.abs(box.x+box.width/2-ticket.x-ticket.width/2)<1
            })
        }'''), cells

    # A pointer shows an existing entrance. Following it never accepts the highlighted action.
    def visit(panel, entry, step):
        before = js('serialize(state)')
        primary = guide.locator('.primary-action')
        if step == 'care' and not touch:
            # Holding Enter through the window change must not pay for the service.
            primary.focus()
            page.keyboard.down('Enter')
            page.keyboard.down('Enter')
            page.keyboard.up('Enter')
        else:
            activate(primary)
        destination = page.locator('#win-' + panel)
        assert destination.is_visible()
        assert not destination.locator('[data-action=returnProduct],[data-action=stationBack]').count(), step
        assert destination.locator('.title [data-action=close]').is_visible()
        marker = page.locator('.goal-route.visible')
        marker.wait_for(timeout=2500)
        assert marker.evaluate('''(el,selector)=>{
            const r=el.getBoundingClientRect(),label=el.firstChild.getBoundingClientRect()
            const hit=document.elementFromPoint(r.x,r.y)
            if(selector==='#world'&&!mapHit((r.x-camera.x)/camera.scale,
                (r.y-world.getBoundingClientRect().top-camera.y)/camera.scale)?.id.startsWith('press0')) return false
            return hit.closest(selector)&&label.x>=0&&label.right<=innerWidth&&
                label.top>=0&&label.bottom<=innerHeight&&getComputedStyle(el).pointerEvents==='none'
        }''', entry), (step, marker.inner_text())
        if options.capture:
            page.screenshot(path=options.out / f'route-{step}-{width}.png')
        assert js('serialize(state)') == before, step

    def check_voice():
        # A missing translation would silently fall back to the German line.
        lines = set()
        for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
            select_language(page, lang)
            lines.add(guide.locator('.goal-voice p').inner_text())
            assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert len(lines) == 7, lines

    # Following the first load and improving the doorway are two stages of the same lesson.
    titles = {'flow': 'Ersten Auftrag verfolgen', 'layout': 'Durchgang verbessern',
              'order': 'Folgeauftrag wählen', 'supply': 'Material nachbestellen', 'care': 'Maschine warten',
              'paidStreak': 'Rentabel wirtschaften'}
    widgets = {'flow': '.workshop-path', 'layout': '.workshop-choices', 'order': '.workshop-offer',
               'supply': '.workshop-stock', 'care': '.workshop-service', 'paidStreak': '.workshop-progress'}
    checked = set()
    headings = {lang: set() for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']}

    def check_lesson(step):
        expected = titles[step]
        heading = guide.locator('.guide-head b')
        assert heading.inner_text() == expected, guide.inner_text()
        assert page.locator('#guide span').inner_text() == expected
        assert js('goalHelp()').startswith(expected + ' · ')
        assert picture.locator(widgets[step]).count() == 1
        assert picture.locator(','.join(widgets.values())).count() == 1
        if step in ('order', 'supply', 'care'):
            assert not guide.locator('.receipt-pictures,.workshop-banner,.goal-score').count()
            assert not js("$('#guide').dataset.score")
        if width == 360 and step not in checked:
            for lang, seen in headings.items():
                select_language(page, lang)
                title = heading.inner_text()
                assert title and (title == expected) == (lang == 'de') and title not in seen, (step, lang, title)
                assert js('goalHelp()').startswith(title + ' · ')
                assert page.locator('#guide span').inner_text() == title
                assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (step, lang)
                seen.add(title)
            checked.add(step)

    def show(step, setup='', label=None):
        js("""()=>{
            panels.replaceChildren()
            const s=state=startShift(state.identity,1,112350)
            arrangeWorkshop(s,0)
            if(s.autoOrder||s.autoBuy||s.presses.some(p=>p.auto)) throw Error('A routine started without permission')
        """ + setup + """
            chooseAmbition(s,'auto')
            updateUI(true)
            openPanel('guide')
        }""")
        lesson = 'paidStreak' if step in ('review', 'cash') else step
        assert picture.get_attribute('data-step') == lesson, guide.inner_text()
        check_lesson(lesson)
        assert guide.locator('.primary-action').evaluate(
            'b=>b.getBoundingClientRect().bottom<=b.closest(".content").getBoundingClientRect().bottom+1'), step
        if lesson == 'paidStreak':
            check_banner(guide)
        capture(label or step)
        if step in ('supply', 'care'):
            # The signed lot remains accessible without another three-order widget.
            details = guide.locator('[data-fold=own-payments]')
            assert not details.evaluate('el=>el.open')
            activate(details.locator('summary'))
            assert str(js('state.job.qty')) + ' × ' in details.inner_text()
            assert 'Kosten · Schätzung' in details.inner_text() and 'Marge · Schätzung' in details.inner_text()
            activate(details.locator('summary'))
        if width == 360 and (step in ('flow', 'order', 'supply', 'care') or label == 'pending'):
            check_voice()

    # The first shipment has prepaid inputs. The guide paints the actual press and outgoing truck.
    show('flow')
    if touch:
        assert picture.locator('.workshop-path b').evaluate_all("""labels=>labels.length===4&&
            labels.every(b=>b.offsetHeight<2*parseFloat(getComputedStyle(b).lineHeight))""")
    assert picture.locator('canvas').count() == 2
    assert picture.locator('canvas').evaluate_all("""items=>items.every(c=>
        c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v))""")
    visit('order', '#counter', 'flow')
    assert js("$('#win-order').expandedOrder===state.job")
    activate(page.locator('#win-order .title [data-action=close]'))
    show('layout', 'for(let i=0;i<1320;i++) tick(s,step/secondsPerDay,true);')
    assert '25 M' in picture.inner_text() and picture.locator('.mug').count() == 2
    assert guide.locator('[data-action=compareDoor]').first.is_visible()

    # With no money to build, the free alternative opens the regular shift window first.
    js("state.money=0;updateUI(true)")
    visit('shift', 'header [data-panel=crew]', 'layout')
    assert js("state.talks") and page.locator('#win-shift [data-action=talks]').is_visible()
    activate(page.locator('#win-shift .title [data-action=close]'))
    assert picture.is_visible() and js("state.talks")

    # Start a signed follow-up using the monthly quote. All vendors compare the same partial load.
    idle = 'cancelLot(s,s.job);s.job=s.purchase=null;'
    signed = idle + 'selectOrder(s,s.contracts[1]);'
    show('order', idle)
    quote = js('''()=>{
        const {order,income,net}=openingBudget(state,state.product)
        return [order.qty+' × '+products[order.product].name,bankMark(bankAmount(income-net)),unitMark(net)]
    }''')
    text = picture.inner_text()
    assert all(v in text for v in ['Kosten · Schätzung', 'Marge · Schätzung', *quote]), text
    visit('product', '#counter', 'order')
    assert page.locator('#win-product .offer-slip.picked[data-offer="1"]').is_visible()
    activate(page.locator('#win-product .title [data-action=close]'))

    # Before the first personal order the chapter points to a quote. There are no receipts to preview.
    activate(guide.locator('[data-action="panel:career"]').first)
    career = page.locator('#win-career')
    active = career.locator('.goal-card[aria-current=true]')
    assert active.locator('strong').inner_text() == titles['order']
    assert js("buttonHelp(document.querySelector('#win-career [aria-current=true] [data-action=goalOpen]'))").startswith(titles['order'])
    chapter = career.locator('.chapter-checks')
    assert not career.locator('[data-action="goalPreview:paidStreak"],[data-fold=all-goals]').count()
    activate(chapter.locator('[data-action=goalOpen]'))
    check_lesson('order')
    assert not js('state.job || state.orderQueue.length')

    # The current job is fully stocked. Only its signed successor needs a second delivery.
    show('supply', idle + """
        s.contracts[1].qty=84
        selectOrder(s,s.contracts[1])
        s.stock[1]=84
        selectOrder(s,{...s.contracts[1],spot:true,qty:120})
    """, 'follow-up')
    text = picture.inner_text()
    assert all(label in text for label in ('Laufende Aufträge', '✓ Bedarf gedeckt', 'Folgeauftrag', 'Fehlt · 120')), text
    # The successor also needs three sheets for its own prefabrication.
    assert js("""()=>{
        if(!orderMaterials(state,72)) return false
        for(let i=0;i<3600&&state.purchase;i++) tick(state,step/secondsPerDay,true)
        state=deserialize(serialize(state))
        panels.replaceChildren()
        updateUI(true)
        openPanel('guide')
        const stock=stockForecast(state,1),reorder=purchaseWindow(state,stock)
        return state.purchasesLearned===1 && reorder.planned===123 && stock.qty===155 && reorder.missing===52
    }""")
    check_lesson('paidStreak')
    assert not guide.locator('[data-action="followGoal:vendors"]').count()
    activate(guide.locator('[data-action="panel:career"]').first)
    assert not career.locator('[data-goal=supply]').count()
    assert active.get_attribute('data-goal') == 'paidStreak'

    show('supply', idle + 's.contracts[1].qty=84;selectOrder(s,s.contracts[1]);s.stock[1]=6;')
    assert 'Jetzt bestellbar · 72' in picture.inner_text() and 'Fehlt 78' in picture.inner_text()
    assert picture.locator('.workshop-track').evaluate_all("""bars=>bars.length===3&&
        new Set(bars.map(b=>b.offsetWidth)).size===1&&new Set(bars.map(b=>b.style.getPropertyValue('--limit'))).size===1""")
    before = js('serialize(state)')
    visit('market', 'header [data-panel=market]', 'supply')
    assert page.locator('#win-market .vendor-options').is_visible()
    activate(page.locator('#win-market .title [data-action=close]'))
    assert picture.is_visible() and js('serialize(state)') == before

    # A signed order makes its estimate available from both the checklist and the illustrated goal card.
    activate(guide.locator('[data-action="panel:career"]').first)
    assert active.get_attribute('data-goal') == 'supply'
    card = career.locator('.goal-card[data-goal=paidStreak] .card-read')
    preview = page.locator('#win-goalPreview')
    for link in (chapter.locator('[data-action="goalPreview:paidStreak"]'), card):
        activate(link)
        assert preview.locator('.guide-head b').inner_text() == titles['paidStreak']
        assert preview.locator('.receipt-pictures .unpaid').count() == 2
        assert preview.locator('.receipt-pictures .open-receipt').count() == 1
        assert 'Vorkalkulation' in preview.locator('.order-estimate').inner_text()
        assert preview.locator('.content button').count() == 2
        assert not preview.locator('.workshop-stock').count()
        capture('preview', preview)
        activate(preview.locator('[data-action=goalBack]'))
        assert card.is_visible() and active.get_attribute('data-goal') == 'supply'
        assert js('serialize(state)') == before
    activate(card)
    estimate = preview.locator('.workshop-progress').inner_html()
    activate(preview.locator('[data-action="ambition:paidStreak"]'))
    assert active.get_attribute('data-goal') == 'paidStreak'
    activate(active.locator('[data-action=goalOpen]').last)
    check_lesson('paidStreak')
    assert guide.locator('.workshop-progress').inner_html() == estimate
    assert js("!state.purchase && state.stock[1]===6 && state.ambition==='paidStreak'")

    show('care', signed + 's.stock[1]=84;s.presses[0].health=18;')
    assert picture.locator('canvas').get_attribute('data-goal-machine') == js('machineKey(state.presses[0])')
    assert '18 %' in picture.inner_text()
    visit('press0', '#world', 'care')
    assert page.locator('#win-press0').is_visible() and not js('state.presses[0].service')
    activate(page.locator('#win-press0 .title [data-action=close]'))
    assert picture.is_visible()
    show('review', signed + 's.stock[1]=84;s.delivered=12;')
    assert receipts.locator('.open-receipt').all_text_contents() == ['']
    assert picture.locator('.meter i').evaluate('el=>parseFloat(el.style.width)') == 20
    # The first column describes the entire lot, not just the units left to load.
    costs, margin = js('''()=>{
        const {cost,income}=state.job.estimate
        const n=Math.round(income*100)-Math.round(cost*100)
        return ['≈'+bankMark(bankAmount(cost)),'≈'+(n>0?'+':'')+bankMark(n/100)]
    }''')
    check_figures(picture, ['60', '', '', costs, '', '', margin, '', ''])
    assert 'Vorkalkulation' in picture.locator('.order-estimate').inner_text()

    # The first profitable close belongs in the album and cannot displace the active lesson.
    js("""()=>{
        const s=state
        book(s,-70,'Löhne','payroll')
        book(s,90,'Verkauf','sale')
        s.time=MONTH-.001
        tick(s,step/secondsPerDay,true)
        updateUI(true)
    }""")
    activate(guide.locator('[data-action="panel:career"]').first)
    assert active.get_attribute('data-goal') == 'paidStreak'
    assert not career.locator('[data-goal=profit]').count()
    activate(career.locator('[data-fold=memories] > summary'))
    profit = career.locator('[data-fold=keepsake-profit]')
    activate(profit.locator('summary'))
    assert profit.locator('.row b').all_inner_texts() == js('[90,70,20].map(unitMark)'), profit.inner_text()

    # Mix both sources. A founding receipt cannot take a slot and the earliest real invoice comes next.
    two = idle + """
        s.time=15
        function invoice(name,product,margin,month=0,source='manual') {
            const a={name,amount:38,product,month,mainMargin:margin,qty:product===0?24:12,since:10}
            ensureLot(s,a,source)
            if(month) s.accounts.push(a)
            else settleCustomer(s,a)
        }
        invoice('Gründung',1,-3,0,'opening')
        invoice('Meinert',1,14)
        invoice('Stahl',0,3,0,'hilde')
    """
    show('review', two + "invoice('Koch',1,10,1,'auto');invoice('Eisen',1,5,2);", label='pending')
    assert receipts.locator('span > i').all_text_contents() == ['✓', '✓', '']
    assert receipts.locator('.open-receipt').count() == 1
    assert 'Koch' in receipts.inner_text() and 'Dez 1950' in receipts.inner_text()
    assert 'Eisen' not in receipts.inner_text() and 'Gründung' not in receipts.inner_text()
    amounts = ['12', '24', '12', '24 M', '35 M', '28 M', '+14 M', '+3 M', '+10 M']
    check_figures(picture, amounts)
    assert not picture.locator('.order-estimate').count()
    activate(guide.locator('[data-fold=own-payments] > summary'))
    assert 'Meinert' in guide.inner_text() and 'Stahl' in guide.inner_text()
    progress = guide.locator('.workshop-progress').inner_html()
    activate(guide.locator('[data-action="panel:career"]').first)
    check_banner(career)
    capture('chapter', career)

    # The compact chapter overview leads back to the same evidence, then the correct payment date.
    assert '2 / 3' in chapter.inner_text()
    assert not career.locator('.order-figures:visible,.receipt-pictures:visible').count()
    activate(chapter.locator('[data-action=goalOpen]'))
    assert guide.locator('.workshop-progress').inner_html() == progress
    assert guide.locator('.primary-action[data-action="panel:cash"]').is_visible()
    visit('cash', 'header [data-panel=bank]', 'pending')
    assert page.locator('#win-cash').is_visible()
    activate(page.locator('#win-cash .title [data-action=close]'))
    assert guide.is_visible() and guide.locator('.workshop-progress').inner_html() == progress
    activate(guide.locator('.title [data-action=close]'))
    assert career.is_visible() and '2 / 3' in chapter.inner_text()

    # With a payment due there is only one relevant card. Reopening it retains the actual receipt figures.
    assert career.locator('.goal-card').count() == 1
    activate(active.locator('.card-read'))
    assert guide.locator('.workshop-progress').inner_html() == progress
    check_figures(picture, amounts)

    show('cash', two + "book(s,-130,'Löhne','payroll');invoice('Eisen',1,0);", label='loss')
    assert receipts.locator('span > i').all_text_contents() == ['✓', '✓', '✕']
    assert '✓' not in receipts.locator('figcaption').inner_text()
    assert receipts.locator('.receipt-bars .negative').count() == 1
    assert js('paidWindow(state,workshopPayments(state))') == -1600
    assert '54,01' in guide.inner_text()
    check_figures(picture, ['12', '24', '12', '24 M', '35 M', '38 M', '+14 M', '+3 M', '0 M'])
    for lang in ['en', 'fr', 'es', 'it', 'ja', 'zh', 'de']:
        select_language(page, lang)
        assert guide.locator('.content').evaluate('el=>el.scrollWidth<=el.clientWidth+1'), lang
        assert ('Betrieb im Minus' in receipts.inner_text()) == (lang == 'de'), lang
        labels = receipts.locator('.order-figures dt').all_inner_texts()
        assert ('Anzahl' in labels) == (lang == 'de'), (lang, labels)

    # Three paid invoices with positive margins and exactly zero operating cash still earn no check.
    show('cash', two + "book(s,-114,'Löhne','payroll');invoice('Eisen',1,12);", label='even')
    js('state=deserialize(serialize(state));updateUI(true)')
    assert js('paidWindow(state,workshopPayments(state))') == 0
    assert receipts.locator('span > i').all_text_contents() == ['✓', '✓', '✕']
    assert '✕ Betrieb ausgeglichen' in receipts.locator('figcaption').inner_text()
    activate(guide.locator('[data-action="panel:career"]').first)
    assert chapter.locator('i.missed').inner_text() == '✕'
    assert not chapter.locator('.passed').count()
    if width == 360:
        assert checked == set(titles)
    assert not errors, errors
    page.close()
    print(f'{width}px workshop goal views passed')


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--capture', action='store_true')
    parser.add_argument('--out', type=Path, default=Path(gettempdir()))
    args = parser.parse_args()
    if args.capture:
        args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        for engine, widths in [(pw.chromium, [1366, 360]), (pw.webkit, [390])]:
            with engine.launch() as browser:
                for width in widths:
                    play(browser, width, args)
