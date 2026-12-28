"""Exercise the countryside, seasons and occlusion in the packed game."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright
from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check_collection(page):
    # A partial receipt should leave the same card usable on a phone, including after reload.
    js = page.evaluate
    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        const s=state=startShift(state.identity)
        s.month=8
        s.time=MONTH*s.month+1
        s.network.holiday='verpasst'
        mayorMonth(s)
        updateUI(true)
    }""")
    card = page.locator('#deals [data-deal="pond"]')
    panel = page.locator('#win-mayor')
    assert 'Fehlbetrag · 40 M' in card.inner_text()
    card.click()
    panel.locator('[data-action="appealGive:8"]').click()
    assert 'Fehlbetrag · 20 M' in card.inner_text()
    assert js("saveLocal('resume')")
    page.reload()
    page.wait_for_function('typeof speed !== "undefined" && hasControl && state.mayor?.appeal?.answer===20')
    assert card.locator('b').inner_text() == '1:58'
    assert js("""()=>{
        const b=$('#deals').getBoundingClientRect(),p=$('[data-deal=pond]').getBoundingClientRect()
        return p.left>=b.left-1&&p.right<=b.right+1
    }""")
    card.click()
    assert js("""()=>{
        const panel=$('#win-mayor .content')
        for(const code of Object.keys(languageNames)) {
            languageChoice=code
            updateLanguage()
            const more=panel.querySelector('[data-action="appealGive:8-20"]')
            if(!more||!buttonHelp(more)||!buttonHelp($('[data-deal=pond]'))||panel.scrollWidth>panel.clientWidth+1) throw Error(code)
            if(code!=='de'&&more.textContent.includes('Nachspenden')) throw Error('Untranslated '+code)
        }
        languageChoice='de'
        updateLanguage()
        return true
    }""")
    panel.locator('[data-action="appealGive:8-20"]').click()
    assert card.locator('b').inner_text() == '0:20'
    assert js('state.money===foundingCash-40 && !outstandingNotices(state).some(a=>a.panel==="mayor")')
    original = panel.element_handle()
    card.click()
    assert original.is_visible() and original.evaluate("w=>w.classList.contains('map-preview')")
    assert panel.locator('[data-action=pondFocus]').count() == 1

    # Compare the live water colour below the jets and count the fish that remain.
    sample = """days=>{
        state.time+=days
        checkPond(state)
        updateUI(true)
        render(state)
        const [u,v]=iso(...bathingPond)
        const p=ctx.getTransform().transformPoint({x:u-32,y:v+10})
        const image=ctx.getImageData(p.x-5,p.y-5,10,10).data
        let blue=0
        for(let i=2;i<image.length;i+=4) blue+=image[i]
        return [blue,hits.filter(h=>h.summary==='Fischsterben').length]
    }"""
    early = js(sample, 0)
    half = js(sample, 5)
    assert 'Belüftung · 50 %' in card.inner_text()
    assert card.locator('b').inner_text() == '0:10'
    assert js("saveLocal('resume')")
    page.reload()
    page.wait_for_function('typeof speed !== "undefined" && hasControl && state.mayor?.appeal?.answer===40')
    assert 'Belüftung · 50 %' in card.inner_text()
    card.click()
    end = js(sample, 5)
    assert early[0] < half[0] < end[0] and early[1] > half[1] > end[1] == 0, (early, half, end)
    assert 'Wieder offen' in card.inner_text()
    js(sample, 4)
    assert card.count() == 0


def check(engine):
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': 1280, 'height': 820}, locale='de-DE')
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto(game.as_uri())
        found_company(page)
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        js = page.evaluate
        js("setSpeed(0);setHints('off');panels.replaceChildren();updateUI(true);dismissButtonHelp()")

        # Count actual actors at the pond. Neither a pause nor a pan should change their poses.
        js("""()=>{
            const actors=[pondAngler,pondSwimmer,pondSkater]
            let count
            const wrap=i=>(...args)=>{count[i]++;actors[i](...args)}
            ;[pondAngler,pondSwimmer,pondSkater]=actors.map((_,i)=>wrap(i))
            const s=state
            s.rail={start:0,buildUntil:0}
            function frame(month,time,expected) {
                focusMap(...iso(...bathingPond),2.4,false)
                count=[0,0,0]
                s.time=time/secondsPerDay
                s.month=month
                render(s)
                if(String(count)!==expected) throw Error('Visitors '+count+' in month '+month)
                return world.toDataURL()
            }
            const summer=frame(8,1,'1,2,0')
            if(summer===frame(8,3,'1,2,0')) throw Error('Still water')
            frame(8,60,'0,0,0')
            frame(5,1,'1,0,0')
            frame(0,1,'1,0,0')
            const winter=frame(1,1,'0,0,2')
            if(winter===frame(1,2,'0,0,2')) throw Error('Skaters stood still')
            focusMap(...iso(-71,63),.4,false)
            render(s)
            if(summer!==frame(8,1,'1,2,0')) throw Error('Pond changed after panning')
            ;[pondAngler,pondSwimmer,pondSkater]=actors
            delete s.rail
        }""")

        # Compare actual pixels of the masonry and the upper fence rail with and without wildlife.
        js("""()=>{
            const s=state=startShift(state.identity),animals=meadowAnimals
            s.month=5
            focusMap(...iso(8,-3),2.7,false)
            function sample(x,y,z) {
                const [u,v]=iso(x,y,z)
                const p=ctx.getTransform().transformPoint({x:u,y:v})
                return ctx.getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data.join()
            }
            function image() {
                render(s)
                const wall=[],rail=[],field=[]
                for(let i=0;i<78;i++) {
                    const x=6+i*.05
                    rail.push(sample(x,-2.98,.55))
                    wall.push(sample(x+2.9,0,3.01))
                    field.push(sample(x,-4.3,.25))
                }
                return [wall.join(),rail.join(),field.join()]
            }
            let moved=false
            for(let t=0;t<20;t+=.5) {
                s.time=t/secondsPerDay
                meadowAnimals=()=>{}
                const [wall,rail,field]=image()
                meadowAnimals=animals
                const [w,r,f]=image()
                if(w!==wall||r!==rail) throw Error('Herd in front of wall or fence at '+t)
                moved||=f!==field
            }
            if(!moved) throw Error('Missing herd')

            // Put a passing sow right at the wall to force a projection overlap even on a short run.
            meadowAnimals=()=>{}
            const [wall]=image()
            meadowAnimals=(x,y,t,boars,enqueue)=>{if(x===8) animals(7,-2.6,0,true,enqueue)}
            if(image()[0]!==wall) throw Error('Animal or shadow painted on masonry')
            meadowAnimals=animals
            s.money=10000
            buyPlot(s,1)
            const runs=[]
            meadowAnimals=(x,y)=>runs.push([x,y])
            render(s)
            if(!s.parcels.includes(1)||runs.some(([x,y])=>plotAt(x,y)===1)) throw Error('Occupied field')
            meadowAnimals=animals
        }""")

        # Watch the new wildlife in the real world queue. Each group has its own time and parcel.
        js("""()=>{
            const s=state=startShift(state.identity),seed=s.seed
            const original=[redDeer,woollySheep,hillShepherd,yardProwler,hedgehog,swallows]
            let seen
            const record=i=>(...args)=>{
                const key=i===0?(args[3]?'stag':args[4]?'fawn':'doe'):
                    i===3?(args[3]?'marten':'cat'):['','sheep','shepherd','','hedgehog','birds'][i]
                if(i!==5||args[3]&&inDistrictView(args[0],args[1],575)) {
                    const {e,f}=ctx.getTransform()
                    ;(seen[key]??=[]).push([e,f])
                }
                original[i](...args)
            }
            ;[redDeer,woollySheep,hillShepherd,yardProwler,hedgehog,swallows]=original.map((_,i)=>record(i))
            function watch(i,t) {
                const [x,y,w,d]=plots[i]
                focusMap(...iso(x+w/2,y+d/2,.7),2.6,false)
                seen={}
                s.time=t/secondsPerDay
                render(s)
                return seen
            }
            try {
                for(const [i,t,kind] of [[7,8,'stag'],[7,8,'fawn'],[7,8,'doe'],[4,4,'sheep'],[4,4,'shepherd'],
                                         [0,1,'cat'],[3,56,'hedgehog'],[8,57,'marten']]) {
                    const before=watch(i,t)[kind],after=watch(i,t+.7)[kind]
                    if(!before||!after||String(before)===String(after)) throw Error('Stationary or absent '+kind)
                    if(String(watch(i,t)[kind])!==String(before)) throw Error('Wildlife moved while paused')
                }
                if(!watch(0,1).birds||watch(0,60).birds||watch(4,60).shepherd||watch(3,1).hedgehog||watch(8,1).marten)
                    throw Error('Wrong shift')
                if(depthAt(-8,3)>=depthAt(-5,6)) throw Error('Sheep on top of lime tree')
                s.parcels.push(4)
                if(watch(4,1).shepherd) throw Error('Shepherd still grazing on purchased land')
                if(s.seed!==seed) throw Error('Wildlife changed the economic random stream')
            } finally {
                ;[redDeer,woollySheep,hillShepherd,yardProwler,hedgehog,swallows]=original
            }
        }""")

        # A visible edge of a pasture need not contain an animal. Birds and shadows cross separately.
        js("""()=>{
            const right=camera.u+camera.width/(2*camera.scale)
            const bottom=camera.v+camera.height/(2*camera.scale)
            const edge=unproject(right+184,camera.v)
            const queue=[]
            const enqueue=(depth,draw)=>queue.push(draw)
            if(!inDistrictView(...edge,193)) throw Error('Pasture must pass the group test')
            for(const boars of [false,true]) meadowAnimals(...edge,0,boars,enqueue)
            for(const kind of ['deer','flock','cat','hedgehog','marten'])
                meadowVisitors(...edge,0,kind,{night:kind==='flock'?0:1},enqueue)
            if(queue.length) throw Error('Off-screen animals still queued')
            const below=unproject(camera.u,bottom+170)
            swallows(...below,0,1,enqueue)
            if(!queue.length) throw Error('Visible bird lost with its off-screen shadow')
            if(!projectedInView(camera.u,bottom+75,58,112,16)) throw Error('Clipped antlers')
        }""")

        # Use the same projected extension for the garden, both animal layers and the weather pass.
        js("""()=>{
            const s=state=startShift(state.identity)
            arrangeWorkshop(s,2)
            s.parcels.push(3)
            for(let x=-6;x<0;x++) for(let y=-6;y<0;y++) s.objects.push(footprint('hall',x,y,0))
            const pane=footprint('pane',-6,-6,0)
            s.objects.push(pane,footprint('wall',-6,-5,1))
            focusMap(...iso(-3,-3),1.85,false)
            render(s)
            const wall=hits.findIndex(h=>h.id==='obj:'+s.objects.indexOf(pane))
            if(wall<0||hits.findLastIndex(h=>h.id==='estate')>=wall) throw Error('Garden covers the wall')
            if(!panelContains(s,pane,-8.5,-8.1)) throw Error('Upper corner face missing')
            const queue=[]
            swallows(-3,-5.2,0,1,(depth,draw)=>queue.push(draw))
            meadowAnimals(-3,-3,0,true,(depth,draw)=>queue.push(draw))
            if(queue.length) throw Error('Wildlife inside the hall')

            // A neutral background separates actual rain and snow pixels from animated factory sprites.
            const lit=(x,y)=>{
                const [u,v]=iso(x,y),p=ctx.getTransform().transformPoint({x:u,y:v})
                return ctx.getImageData(p.x-32,p.y-32,64,64).data.some((c,i)=>i%4===0&&c>50)
            }
            for(const season of [0,1]) {
                let outside=false
                for(let i=0;i<24;i++) {
                    s.time=i*.13
                    rect(-1500,-1200,3000,2400,'black',null)
                    paintWeather(s,{season,shower:1,night:0,dusk:0})
                    if(lit(-3,-3)||lit(1.7,-3)) throw Error('Wet floor in season '+season)
                    outside||=lit(-3,-8)
                }
                if(!outside) throw Error('No precipitation outside in season '+season)
            }
        }""")

        # Reuse the bank as the water changes. Rebuilding the cache must reproduce the same reeds.
        js("""()=>{
            const s=state=startShift(state.identity)
            focusMap(...iso(-15,28),1.2,false)
            projectCamera()
            const ratio=world.width/camera.width
            const frame=()=>{
                ctx.resetTransform()
                ctx.clearRect(0,0,world.width,world.height)
                ctx.setTransform(camera.scale*ratio,0,0,camera.scale*ratio,camera.x*ratio,camera.y*ratio)
                harborSurface(s)
                return world.toDataURL()
            }
            layers.clear()
            const before=frame()
            const bank=[...layers.keys()].find(k=>k.includes('reeds-'))
            const reeds=layers.get(bank)
            s.time+=1
            if(before===frame()) throw Error('Canal stopped moving')
            if(!reeds||layers.get(bank)!==reeds) throw Error('Missing or rebuilt bank')
            s.time-=1
            layers.clear()
            if(before!==frame()) throw Error('Canal changed after rebuilding the cache')
            s.water.pollution=90
            if(before===frame()) throw Error('Water colour did not respond to pollution')
        }""")

        # An appeal opens from the notification and also from the closed pond itself.
        js("""()=>{
            const s=state=startShift(state.identity)
            s.month=8
            s.time=MONTH*s.month+1
            mayorMonth(s)
            updateUI(true)
        }""")
        page.locator('#notifications button[data-panel=mayor]').first.click()
        panel = page.locator('#win-mayor')
        assert 'Rettet den Badeteich!' in panel.inner_text()
        panel.locator('.appeal summary').click()
        assert panel.locator('.appeal details .row').count() == 10

        # A map preview must leave the same scrolled appeal open before any click on the pond.
        button = panel.locator('.appeal [data-action=pondFocus]')
        assert button.get_attribute('data-intent') == 'view'
        original = panel.element_handle()
        original.evaluate('w=>w.querySelector(".content").scrollTop=60')
        button.scroll_into_view_if_needed()
        position = 'w=>[w.offsetLeft,w.offsetTop,w.querySelector(".content").scrollTop]'
        before = original.evaluate(position)
        assert before[2] > 0
        button.click()
        page.wait_for_function('!sceneDirty && hits.some(h=>h.summary==="Fischsterben")')
        assert original.is_visible() and original.evaluate(position) == before
        assert panel.locator('.appeal details[open]').count() == 1
        assert js('state.money===foundingCash && !state.mayor.appeal.answer')
        point = js("""()=>{
            const b=world.getBoundingClientRect(),[u,v]=iso(...bathingPond)
            return [b.x+camera.x+u*camera.scale,b.y+camera.y+v*camera.scale]
        }""")
        assert js('([x,y])=>document.elementFromPoint(x,y)===world', point)
        panel.locator('[data-action=close]').click()
        page.mouse.click(*point)
        assert panel.is_visible()
        page.set_viewport_size({'width': 390, 'height': 844})
        panel.locator('[data-action="appealCover:8"]').click()
        assert js("state.money===foundingCash-40 && !outstandingNotices(state).some(a=>a.panel==='mayor')")
        assert panel.is_visible() and not panel.locator('[data-action^="appealCover:"]').count()
        assert js("saveLocal('resume')!==false")
        page.reload()
        page.wait_for_function('typeof speed !== "undefined" && state.mayor?.appeal?.answer===40')
        js("""()=>{
            setSpeed(0)
            for(let i=9;i<=10;i++) {state.month=i;mayorMonth(state)}
            focusMap(...iso(...bathingPond),1.25,false)
            render(state)
        }""")
        assert js("!state.mayor.pondUntil && hits.some(h=>h.summary==='Badeteich') && !hits.some(h=>h.summary==='Fischsterben')")
        check_collection(page)
        assert not errors, errors[:2]
        print(engine.name, 'nature OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
