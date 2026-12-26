"""Exercise the local game and its visual states without a server or network traffic."""
import sys
from io import BytesIO
from pathlib import Path
from tempfile import gettempdir
from PIL import Image
from playwright.sync_api import sync_playwright

from founding import department, found_company, toggle_audio


root = Path(__file__).resolve().parents[1]
suffix = sys.argv[1] if len(sys.argv) > 1 else 'review'
target = root / ('dist/Factory.html' if '--packed' in sys.argv else 'index.html')


def check_payments(page):
    # Use real maintenance and a building stroke. Inspect painted pixels while simulation time is frozen.
    result = page.evaluate("""() => {
        const s=startShift(),before={...camera}
        service(s,s.presses[0])
        const saved=serialize(s)
        const [u,v]=iso(2,4,1.7)
        const x=camera.x+u*camera.scale,y=camera.y+v*camera.scale
        const sample=(x,y)=>{
            const data=paymentCanvas.getContext('2d').getImageData(x-42,y-80,84,86).data
            return data.reduce((n,a,i)=>n+(i%4===3&&a>100),0)
        }
        render(s,0)
        render(s,380)
        const early=sample(x,y)
        render(s,1080)
        const late=sample(x,y)
        camera.u+=200
        render(s,1080)
        const moved=sample(x-200*camera.scale,y)
        const cleared=sample(x,y)
        render(s,1700)
        const expired=paymentCanvas.hidden
        const unchanged=saved===serialize(s)
        Object.assign(camera,before)
        const plan=layout(state,'fence',[5,9],[7,9])
        const draft=newRemodel(s)
        editRemodel(draft,{kind:'add',cells:plan.cells})
        if(!orderRemodel(s,draft)) throw Error('Fence rejected')
        const entries=receipts.get(s)
        const grouped=entries.length===1&&entries[0].cents===-plan.cost*100
        const remote=startShift()
        remote.network.plants.forEach(p=>{p.owned=true;operatePlant(remote,p)})
        camera.u+=5000
        render(remote,1800)
        const signs=paymentPositions(receipts.get(remote),camera)
        const fallback=signs.length===2&&signs[0].cents<0&&signs[1].cents>0&&signs.every(b=>b.x>camera.width-120)
        Object.assign(camera,before)
        render(deserialize(serialize(s)),2000)
        const restored=paymentCanvas.hidden
        render(state)
        return {early,late,moved,cleared,expired,unchanged,grouped,fallback,restored}
    }""")
    assert result['early'] > 500 and result['late'] > 500 and result['early'] != result['late'], result
    assert result['moved'] > 500 and result['cleared'] == 0, result
    assert all(result[key] for key in ('expired','unchanged','grouped','fallback','restored')), result


def check_traffic(page):
    # Compare pixels at the overlap, then remove the tree to verify a car really is behind it.
    page.evaluate("""() => {
        pointer.x=pointer.y=-1
        window.originalTraffic=traffic
        window.originalTrees=trees.slice()
    }""")
    for month in (0, 400):
        for x,y,time in [(.35,19.35,(33-1.75-.28)/2.35),(20.35,5.35,(1.75+2.72)/2.35)]:
            region=page.evaluate("""([x,y,time,month])=>{
                state.time=time/secondsPerDay
                state.month=savedMonth=month
                const [u,v]=iso(x,y)
                // On the eastern road sample the bonnet, clear of the paint works' rooftop sign.
                Object.assign(camera,{u:x<1?u:u-25,v:v-(x<1?94:145),zoom:2})
                const b=world.getBoundingClientRect()
                return {x:Math.round(b.left+b.width/2)-5,y:Math.round(b.top+b.height/2)-5,width:10,height:10}
            }""",[x,y,time,month])

            def sample(with_tree,with_traffic):
                page.evaluate("""([x,y,tree,cars])=>{
                    trees.length=0
                    trees.push(...originalTrees.filter(([a,b])=>tree||a!==x||b!==y))
                    traffic=cars?originalTraffic:()=>{}
                    render(state)
                }""",[x,y,with_tree,with_traffic])
                with Image.open(BytesIO(page.screenshot(clip=region))) as patch:
                    return [patch.getpixel((u,v)) for u in range(patch.width) for v in range(patch.height)]

            # The leaf pixels have alpha 252–253, so the road may change a few colour levels.
            def contrast(with_tree):
                pairs=zip(sample(with_tree,True),sample(with_tree,False))
                differences=[max(abs(a-b) for a,b in zip(car,road)) for car,road in pairs]
                return sum(differences)/len(differences)

            covered,exposed=contrast(True),contrast(False)
            assert exposed>30, ('vehicle missed sample',x,y,month,exposed)
            assert covered<5 and covered<exposed*.1, ('traffic visible through crown',x,y,month,covered)


def run(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={"width": 1536, "height": 900},locale='de-DE')
        page.set_default_timeout(3500)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(target.as_uri(), timeout=15000)
        found_company(page)

        # Capture the opening and several actual frames rather than rendering the concept artwork.
        def shot(name):
            assert not errors, errors[:4]
            page.screenshot(path=Path(gettempdir()) / f'factory-{suffix}{name}.png')

        def act(name):
            page.locator('[data-action="' + name + '"]').last.click()

        def tab(name):
            department(page, name)

        def close():
            page.keyboard.press('Escape')

        def hit(name):
            pos = page.evaluate("""id => {
              const h=hits.find(item=>item.id===id),b=world.getBoundingClientRect()
              return [b.x+camera.x+(h.u+h.w/2)*camera.scale,b.y+camera.y+(h.v+h.h/2)*camera.scale]
            }""", name)
            page.mouse.click(*pos)

        page.wait_for_timeout(1100)
        assert not errors, errors[:3]
        assert page.evaluate('state.time>0 && Object.values(assets).every(a=>a.naturalWidth>0)')
        shot('')
        page.keyboard.press('Space')
        assert page.evaluate('speed===0')
        check_payments(page)
        page.evaluate("for(let i=0;i<60*11;i++) tick(state); render(state); updateUI(true)")
        shot('-pause')
        hit('press0')
        page.locator('#win-press0').wait_for()
        act('service')
        assert page.evaluate('state.presses[0].service===6 && state.money===foundingCash-12')
        assert page.locator('#win-press0 .title > svg').is_visible()
        page.locator('#planToggle').click()
        page.locator('[data-category=hall]').click()
        shot('-ui')
        page.locator('[data-plan=door]').click()
        page.mouse.click(*page.evaluate("""()=>{
            const [u,v]=iso(5.5,6.5),r=world.getBoundingClientRect()
            return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
        }"""))
        assert page.evaluate('!state.doors.has(6) && worksite().doors.has(6) && state.money===foundingCash-12')
        # The door starts a production trial. Its progress indicator replaces the order button.
        page.locator('#planner [data-trial]').wait_for(state='hidden', timeout=20000)
        page.locator('[data-edit=order]').click()
        assert page.evaluate('state.doors.has(6) && state.money===foundingCash-37')
        close()

        # Bank terms, job applications, production and the company list through regular controls.
        tab('account')
        act('panel:bank')
        act('fixed:100')
        assert page.evaluate('state.debt===100 && state.money===foundingCash+63')
        close()
        close()
        tab('crew')
        act('panel:hire')
        page.locator('#win-hire [data-fold=spontaneous] > summary').click()
        shot('-hire')
        act('hire:0')
        assert page.evaluate('state.workers.length===10')
        close()
        close()
        tab('clock')
        assert page.locator('#gameList [aria-current=true]').is_visible()
        page.locator('#leaveGames').click()
        assert page.evaluate("saveLocal('manual') && readSlot('manual')!==null")
        page.locator('#business [data-deal=lab]').click()
        act('research:1')
        close()

        # Allow the forklift to finish its last trip within the first order's delivery window.
        page.evaluate("""() => {
            const remaining=Math.ceil((state.job.due*MONTH-state.time)/step)
            for(let i=0;i<remaining&&!state.deliveries;i++) tick(state)
            render(state)
            updateUI(true)
        }""")
        assert page.evaluate('state.skills.includes(1) && state.deliveries>=1')

        # Prices and input costs are shown together on the selected product's purchasing sheet.
        tab('market')
        page.locator('#win-market .board-bar [data-action^="supplyFor:"]').click()
        page.locator('#win-market [data-fold=prices] > summary').click()
        history = page.locator('#win-market svg[role=img]')
        history.wait_for()
        assert history.locator('polyline').count() == 2
        close()
        tab('paper')
        shot('-news')
        close()
        page.evaluate("restore(readSlot('manual'))")
        assert page.evaluate('state.month===0 && state.doors.has(6) && speed===0 && !state.skills.includes(1)')

        # Mouse drags, audio from a gesture, a second production line and a large workforce.
        def drag_tile(a, b):
            def screen(tile):
                return page.evaluate("""([x,y])=>{
                  const [u,v]=iso(x+.5,y+.5),r=world.getBoundingClientRect()
                  return [r.x+camera.x+u*camera.scale,r.y+camera.y+v*camera.scale]
                }""",tile)
            page.mouse.move(*screen(a))
            page.mouse.down()
            page.mouse.move(*screen(b),steps=7)
            page.mouse.up()

        toggle_audio(page)
        assert page.evaluate('audible && !!audio')
        page.evaluate("setSpeed(1)")
        page.wait_for_timeout(1050)
        page.evaluate("setSpeed(0)")
        toggle_audio(page)
        assert page.evaluate('!audible')

        # The manual checkpoint includes the active door crew. Finish their shift before a new order.
        page.evaluate("while(state.remodel)tick(state);updateUI(true)")
        page.locator('#planToggle').click()
        page.locator('[data-category=safe]').click()
        page.locator('[data-plan=fence]').click()
        drag_tile([5,9],[7,9])
        assert page.evaluate('protection(worksite())===3 && !protection(state)')
        page.locator('[data-edit=order]').click()
        assert page.evaluate('protection(state)===3'),page.evaluate('state.objects')
        close()
        page.evaluate("""() => {
            const s=state
            s.money=100000

            // The original north strip now comes with the deed. Buy the next parcel behind it.
            buyPlot(s,6)
            for(let i=0;i<2;i++) hire(s,0)
            addBuilding(s,footprint('press',8,7,0))
            addBuilding(s,footprint('bench',10,7,0))
            commission(s,s.objects.find(o=>o.type==='press'))
            selectOrder(s,{...marketLot(s,0),routeLine:s.lines.at(-1).id})
            for(let i=0;i<7200;i++) tick(s)
            render(s)
            updateUI(true)
        }""")
        assert page.evaluate('state.lines[0].done>5'),page.evaluate('state.lines[0]')
        page.locator('#planToggle').click()
        page.locator('[data-category=hall]').click()
        page.locator('[data-plan=hall]').click()
        page.evaluate("focusMap(...iso(2,-8),1,false);render(state)")
        assert page.evaluate("!layout(state,'hall',[0,-9],[3,-8]).issue")
        drag_tile([0,-9],[3,-8])
        assert page.evaluate("count(worksite(),'hall')===8 && !count(state,'hall')")
        page.locator('[data-edit=order]').click()
        assert page.evaluate("count(state,'hall')===8"),page.evaluate('state.objects')
        close()
        page.evaluate("render(state); updateUI(true)")
        shot('-extra')

        # Render each scale, with a window open, on all engines.
        for n in (200, 2000):
            timing=page.evaluate("""n=>{
                const s=state
                for(let i=0;i<plots.length;i++)buyPlot(s,i)
                while(s.workers.length<n)s.workers.push(candidate(s))
                s.revision++
                openPanel('crew')
                for(let i=0;i<120;i++)tick(s)
                render(s)
                const start=performance.now()
                for(let i=0;i<20;i++) {tick(s);render(s);updateUI(true)}
                return [s.workers.length,s.shiftSize,(performance.now()-start)/20]
            }""",n)
            print(engine.name, "workers, on shift, ms/frame",timing)
            assert timing[0]==n and 0<timing[1]<=n
            shot('-staff-'+str(n))
            close()
        page.evaluate("restore(readSlot('manual'))")
        # Check each era, the fire sequence and the company office at different wealth levels.
        page.evaluate("""() => {
            const s=state
            for (const [i,p] of products.entries()) {
                s.month=(research[i][1]-1950)*12
                s.product=i
                s.money=i*3200
                render(s)
            }
            s.product=7
            s.month=855
            for(let i=0;i<20;i++)tick(s)
            render(s)
            updateUI(true)
        }""")
        shot('-modern')
        page.evaluate("""() => {
            for(const type of disasters) {
              disaster(state,type)
              render(state)
            }
            disaster(state,'Feuer')
            pointer.x=pointer.y=-1
            for(let i=0;i<60*13;i++)tick(state)
            render(state)
            updateUI(true)
        }""")
        shot('-fire')

        # Recall can run between loading and the first repaint. The old alarm must not be replayed.
        page.evaluate("""() => {
            const topic='event:'+state.incident.kind
            if(!replayEvent(state,topic)) throw Error('Missing emergency advice')
            restore(readSlot('manual'))
            if(replayEvent(state,topic)) throw Error('Stale emergency advice after loading')
            updateUI(true)
        }""")
        assert page.evaluate("state.month===0&&!state.incident&&!document.querySelector('.alarm[data-event=incident]')")
        # Render the whole catalogue and check every management panel for exceptions.
        page.evaluate("""() => {
            for(const id of Object.keys(titles)) panelText(id,state)
            state.money=9800
            let i=0
            for(const type of Object.keys(buildables)) {
              if(type!=='door') state.objects.push({...footprint(type,i%5*2-4,9+Math.floor(i/5)*2,0),age:0,health:100})
              i++
            }
            render(state)
        }""")
        assert not errors, errors[:3]
        page.set_viewport_size({"width":1280,"height":720})
        tab('market')
        shot('-shop')
        assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
        assert not errors, errors[:3]

        # Replace the artificial gallery layout with a playable game, then resume a later moment.
        page.evaluate("""() => {
            restore(readSlot('manual'))
            for(let i=0;i<120;i++)tick(state)
            state.money=189
            Object.assign(camera,{u:75,v:153,zoom:1.75})
            overlay='Wartung'
        }""")
        saved = page.evaluate('snapshot()')
        page.reload()
        page.wait_for_function('typeof speed !== "undefined" && speed===0')
        assert page.evaluate("snapshot()") == saved
        assert page.locator('#win-welcome').count() == 0
        page.evaluate("restore(readSlot('manual'))")
        assert page.evaluate("state.doors.has(6)&&state.month===0&&state.workers.length===10")

        # A round-trip through the company list restores the order, people and layout.
        tab('clock')
        current = page.evaluate('gameId')
        page.locator('#newCompany').click()
        found_company(page, 'Klara', 'Zweites Werk')
        assert page.evaluate('!state.doors.has(6) && state.workers.length===9')
        tab('clock')
        page.locator(f'#gameList [data-game="{current}"]').click()
        page.wait_for_function('hasControl && state.doors.has(6) && state.money===foundingCash+63 && speed===0')
        assert page.evaluate('state.workers.length===10 && state.job.qty===120')
        assert not errors, errors[:3]
        # Select the actual car in the yard. Keep the same panel open while wealth changes.
        point = page.evaluate("""() => {
            panels.replaceChildren()
            Object.assign(camera,{u:0,v:204,zoom:1})
            render(state)
            const b=world.getBoundingClientRect(),[u,v]=iso(14,5,.5)
            return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
        }""")
        page.mouse.click(*point)
        office = page.locator('#win-office')
        assert 'Alter VW Käfer' in office.inner_text()
        act('focusCar')

        # Keep the car visible beside the office, clear of the panel and the right edge.
        assert page.evaluate("""() => {
            render(state)
            const b=world.getBoundingClientRect(),dock=document.querySelector('#win-office').getBoundingClientRect()
            const [u,v]=iso(14,5,.55)
            const x=b.left+camera.x+u*camera.scale,y=b.top+camera.y+v*camera.scale
            return camera.zoom>2 && x>dock.right+100 && x<b.right-100 &&
                Math.abs(y-(b.top+b.bottom)/2)<2 && document.elementFromPoint(x,y)===world
        }""")
        portraits = set()
        for capital, name in [(2600,'Käfer de Luxe'), (8000,'Ponton-Limousine'), (27000,'Direktionslimousine'),
                              (90000,'Rolls-Royce'), (1000,'Alter VW Käfer')]:
            page.evaluate("""amount => {
                state.money+=amount-wealth(state)
                checkLandmarks(state)
                render(state)
                updateUI(true)
            }""", capital)
            assert office.locator('.speech b').inner_text() == 'Dienstwagen · ' + name
            portraits.add(office.locator('.speech img').get_attribute('src'))
        assert len(portraits) == 5
        close()
        check_traffic(page)
        assert not errors, errors[:3]
        print(engine.name, "OK")


with sync_playwright() as pw:
    run(pw.chromium)
    run(pw.webkit)
    run(pw.firefox)
