"""Exercise both upstairs doors and the staircase in a new and a relocated office."""
from pathlib import Path
import subprocess
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


root = Path(__file__).resolve().parents[1]
game = root / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')
out = Path(gettempdir())
fps = 12


def check(engine, movie):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1280, 'height': 850}, locale='de-DE', has_touch=True)
        page.set_default_timeout(10000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        page.mouse.move(8, 8)
        js("""()=>{
            setHints('off')
            setSpeed(0)
            panels.replaceChildren()
            const door=officeDoor
            window.openings=[]
            officeDoor=(inner,open,rich)=>{
                openings.push([inner,open])
                door(inner,open,rich)
            }
            window.shift=(seconds,includeVisitor=true)=>{
                for(let i=0;i<Math.round(seconds/step);i++) {
                    tick(state,step/secondsPerDay)
                    if(includeVisitor) advanceBriefings(state)
                }
            }
            window.centre=(zoom,follow=false)=>{
                const o=state.fittings[0],p=follow&&visitWhere(state)
                const x=o.x+2,y=o.y+2
                if(p) {
                    const d=Math.min(1,Math.max(0,(Math.hypot(p.x-x,p.y-y)-2)*.34))
                    focusMap(...iso(x+d*(p.x-x),y+d*(p.y-y),1.96-d),zoom,false)
                } else focusMap(...iso(x,y,1.96),zoom,false)
                render(state)
            }
        }""")

        def frame():
            if movie:
                movie.stdin.write(page.screenshot(type='jpeg', quality=91))

        def capture(name):
            if movie:
                page.screenshot(path=out / ('office-' + name + '.png'))

        def select(point, panel, touch):
            x, y = js("""key=>{
                const o=state.fittings[0],p=officePlan[key],box=world.getBoundingClientRect()
                const [u,v]=iso(o.x+p[0],o.y+p[1],officePlan.level+(key==='wait'?.18:1))
                return [box.left+camera.x+u*camera.scale,box.top+camera.y+v*camera.scale]
            }""", point)
            (page.touchscreen.tap if touch else page.mouse.click)(x, y)
            page.locator('#win-' + panel).wait_for()
            js('panels.replaceChildren()')

        for moved, zoom in [(False, 1.17), (True, 2.28)]:
            js("""moved=>{
                state=startShift(state.identity)
                if(!moved) return
                const plan=newRemodel(state)
                const move=()=>editRemodel(plan,{kind:'move',target:plan.draft.fittings[0],x:6,y:1})
                move()
                undoRemodel(plan)
                if(!reviewRemodel(plan).empty) throw Error('Undo did not restore the office')
                move()
                if(!orderRemodel(state,plan)) throw Error(reviewRemodel(plan).issue)
                shift(15,false)
                if(state.remodel||officeExit(state)[1]!==5) throw Error('Incomplete construction')
                state=deserialize(serialize(state))
            }""", moved)
            js('zoom=>{centre(zoom);updateUI(true)}', zoom)
            capture('relocated' if moved else 'starter')
            select('secretary', 'reception', moved)
            select('wait', 'reception', not moved)
            select('chair', 'office', moved)
            js("""moved=>{
                // A worn press outside the bottleneck only needs a visit when it actually breaks.
                if(moved) Object.assign(state.presses[0],{health:1,auto:false})
                for(let i=0;i<480&&!state.briefings?.current;i++) shift(.2)
                for(let i=0;i<180&&state.briefings?.current?.phase==='walk';i++) shift(.1)
                if(state.briefings?.current?.phase!=='climb') throw Error(JSON.stringify(state.briefings))
                if(moved&&(state.presses[0].health>0||!state.briefings.current.key.startsWith('repair-')))
                    throw Error('Expected the press breakdown at the relocated office')
                openings.length=0
            }""", moved)

            # A real briefing pauses at reception, then the admission animation runs on UI time.
            for i in range(fps * 5):
                phase = js("""zoom=>{
                    shift(1/12)
                    centre(zoom)
                    return state.briefings.current.phase
                }""", zoom)
                if i == fps:
                    # Repaint an ordinary shop worker in the passage under the landing for one frame.
                    js("""()=>{
                        const o=state.fittings[0],v=state.briefings.current
                        const w=state.workers.find(a=>a.serial!==v.serial&&a.agent)
                        const old=w.agent
                        w.agent={...old,x:o.x+2,y:o.y+2,dx:1,dy:0,frac:.32,wait:0}
                        render(state)
                        w.agent=old
                    }""")
                    capture('under-stairs-' + str(moved))
                frame()
                if phase == 'knock':
                    break
            assert phase == 'knock' and js('briefingPose(state).waiting')
            assert js("openings.some(([inner,f])=>!inner&&f>.95)&&openings.every(([inner,f])=>!inner||f===0)")
            capture('waiting-' + str(moved))
            js('updateUI(true)')
            assert js("decisionDesk.open")
            page.locator('[data-action="briefing:admit"]').click()
            if movie:
                for _ in range(fps):
                    frame()
            page.wait_for_function('!admissions.has(state.briefings.current)')
            assert js('briefingPose(state).y>state.fittings[0].y+officePlan.partition')
            assert js('openings.some(([inner,f])=>inner&&f>.5)')
            page.locator('[data-action="briefing:advice"]').click()
            page.locator('[data-action="briefing:thanks"]').click()
            for _ in range(fps * 5):
                done = js("zoom=>{shift(1/12);centre(zoom);return !state.briefings.current}", zoom)
                frame()
                if done:
                    break
            assert done

            # Use the saved journey and the normal traffic rules for the entire round trip.
            assert js("state.money=300;openings.length=0;beginVisit(state,1,'sell')")
            js('updateUI(true)')
            for back in [False, True]:
                for i in range(fps * 55):
                    stage = js("""zoom=>{
                        const p=visitWhere(state)
                        shift(p.stage==='toCar'?1/12:.25,false)
                        centre(zoom,true)
                        return state.visit?.stage||'home'
                    }""", zoom)
                    if i == fps * 2 and not back:
                        capture('depart-' + str(moved))
                    frame()
                    if stage in ['meeting', 'home']:
                        break
                assert stage == ('home' if back else 'meeting'), stage
                if not back:
                    assert js('returnFromVisit(state)')
            assert js("openings.some(([inner,f])=>inner&&f>.95)&&openings.some(([inner,f])=>!inner&&f>.95)")
            assert js('!state.visit&&openings.slice(-2).every(([,f])=>f===0)')
        if movie:
            js('state.month=900;state.money=89000;centre(2.28);updateUI(true)')
            capture('prosperity')
            for _ in range(fps):
                frame()
        assert not errors, errors[:2]
        print(engine.name, 'office routes and pointer/touch targets OK')


movie = None
if '--capture' in sys.argv:
    movie = subprocess.Popen([
        'ffmpeg', '-loglevel', 'error', '-y', '-framerate', str(fps), '-f', 'image2pipe', '-vcodec', 'mjpeg',
        '-i', '-', '-vf', 'scale=1280:-2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'veryfast',
        '-movflags', '+faststart', str(out / 'factory-office.mp4')
    ], stdin=subprocess.PIPE)
try:
    with sync_playwright() as pw:
        check(pw.webkit if '--webkit' in sys.argv else pw.chromium, movie)
finally:
    if movie:
        movie.stdin.close()
        assert movie.wait() == 0
