"""Exercise the actual safety menus, rescue scene, handover to the ambulance and local fire crew."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', viewport={'width': 1270, 'height': 766})
        page.set_default_timeout(8000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((Path(__file__).resolve().parents[1] / 'dist/Factory.html').as_uri())
        found_company(page)
        js = page.evaluate
        js("setSpeed(0);setHints('off');tick(state);updateUI(true)")
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        page.locator('#planToggle').click()
        page.locator('[data-category=safe]').click()
        assert page.locator('#catalogue [data-plan=kit]').count()
        assert not page.locator('#catalogue [data-plan=aed]').count()
        page.locator('[data-prerequisite=safety]').click()
        panel = page.locator('#win-safety')

        # One course runs at a time. Paying for the watch must be a separate decision.
        panel.locator('[data-action="drill:fireSafety"]').click()
        assert panel.locator('[data-action="drill:firstAid"]').is_disabled()
        js("state.time=state.drill.until;tick(state);updateUI(true)")
        assert not js("!!state.brigade")
        panel.locator('[data-action=brigade]').click()
        js("disaster(state,'Feuer');updateUI(true);render(state)")
        assert 'Werkfeuerwehr im Einsatz' in panel.inner_text()
        assert js("state.incident.brigade && roadOccupants(state).length===roadOccupants(state,'fire').length")
        # Compare actual pixels, including pause and the last second of steam. Leave the live game untouched.
        js("""()=>{
            const s=deserialize(serialize(state))
            const target=ctx,canvas=document.createElement('canvas')
            canvas.width=300
            canvas.height=340
            setup(canvas.getContext('2d'))
            const frame=seconds=>{
                s.time=s.incident.start+seconds/secondsPerDay
                const fire=pressFire(s)
                ctx.resetTransform()
                ctx.clearRect(0,0,300,340)
                ctx.translate(140-fire.point[0],285-fire.point[1])
                drawPressFire(fire)
                return canvas.toDataURL()
            }
            const blaze=frame(1.3)
            if(blaze!==frame(1.3)||blaze===frame(1.45)) throw Error('Paused or moving fire')
            frame(motionSeconds(s.incident.until-s.incident.start)-.8)
            const end=pressFire(s)
            if(end.heat!==0||end.steam<=0||end.tail<=0) throw Error('Extinguishing sequence')
            const before=end.point
            s.presses[0].x+=2
            const moved=pressFire(s).point
            if(Math.abs(moved[0]-before[0]-2*dx)>1e-6||moved[1]-before[1]!==2*dy) throw Error('Fire anchor')
            s.incident.brigade=false
            frame(5)
            if(pressFire(s).front>0) throw Error('Water before the crew reaches the yard')
            frame(11)
            if(pressFire(s).front!==1||!pressFire(s).steam) throw Error('Missing water jet')
            setup(target)
        }""")
        panel.locator('[data-action=repair]').click()
        panel.locator('[data-action=close]').click()
        assert js("!!floorPlan && !floorPlan.visit")
        page.keyboard.press('Escape')
        assert js("!floorPlan")

        # Follow a real incident from the notification, then release the floor before the ambulance leaves.
        js("disaster(state,'Verbrennung');updateUI(true)")
        page.locator('[data-event=accident] .alarm-action').click()
        assert 'Verbrennung' in panel.inner_text()
        panel.locator('[data-action=accidentSite]').click()
        assert js("camera.zoom===1.85")
        assert js("""()=>[...document.querySelectorAll('#win-safety button')].every(b=>buttonHelp(b))""")
        panel.locator('[data-action=releaseFloor]').click()
        assert js("!state.incident&&!!state.rescue&&state.workers[0].sick===1")
        assert not page.locator('[data-event=accident]').count()
        js("state.month=602;updateUI(true)")
        assert panel.locator('[data-plan=aed]').count()
        assert js("""()=>[...document.querySelectorAll('#win-safety canvas')].every(c=>
            c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0))""")

        # Capture the actual vehicle transform on approach and in reverse, in both eras and at two zooms.
        js("""()=>{
            const img=assets.rettungsdienst,draw=ctx.drawImage.bind(ctx)
            let pose
            ctx.drawImage=(image,...args)=>{
                if(image===img) pose=ctx.getTransform()
                draw(image,...args)
            }
            for(const month of [0,602]) for(const zoom of [.75,1.9]) {
                state.month=month
                const frame=ambulanceFrames[Number(year(state)>=1980)]
                const centers=[]
                for(const age of [3.8,5,14,15.2]) {
                    const body=ambulanceBody(age)
                    const [u,v]=iso(body.x,body.y)
                    focusMap(u,v,zoom,false)
                    projectCamera()
                    ctx.setTransform(camera.scale,0,0,camera.scale,camera.x,camera.y)
                    pose=null
                    ambulance(state,age,body)
                    const [a,b]=frame.axles.map(([x,y])=>pose.transformPoint({x,y}))
                    if(Math.abs((b.y-a.y)/(b.x-a.x)-dy/dx)>1e-6) throw Error('Wheel alignment')
                    centers.push(body.x)
                }
                if(!(centers[0]>centers[1]&&centers[1]===centers[2]&&centers[3]>centers[2])) throw Error('Driveway')
            }
            ctx.drawImage=draw
        }""")
        assert not errors, errors[:2]
        print(engine.name, 'workplace safety and ambulance OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
