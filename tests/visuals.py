"""Run every visual sequence through its live drawing layer, with all controls intact."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


root = Path(__file__).resolve().parents[1]
game = root / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')
out = Path(gettempdir())


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1400, 'height': 1000}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri(), timeout=30000)
        found_company(page)
        js = page.evaluate
        count = js("""()=>{
            setHints('off')
            setSpeed(0)
            panels.replaceChildren()
            const sheet=document.createElement('canvas'),p=sheet.getContext('2d')
            sheet.id='visual-proof'
            sheet.width=1400
            sheet.height=1000
            const draw=handAction
            let seen
            handAction=cue=>{seen=cue.id;draw(cue)}
            let i=0
            for(const [role,entries] of Object.entries(visualRoles)) for(const entry of entries) {
                const s=state=startShift(state.identity),[id,,first=1950]=entry
                for(let j=0;j<5;j++) tick(s)
                s.month=Math.max(0,releaseMonth(first))
                if(['empty-purse','bills'].includes(id)) s.money=-23
                else if(['keys','tie','loop'].includes(id)) s.money=35000
                if(id==='adding-tape') s.debt=100
                if(id==='pocket-watch') s.hours=10
                if(id==='red-graph') s.crisis=2
                if(id==='clip-chain'||role==='notes') s.research={id:0}
                if(id==='calendar') s.checks=[{authority:'Gewerbeaufsicht',due:2}]
                if(id==='seconds') s.dinner={month:s.month,tier:0}
                let actor,x,y,z=0
                if(role==='dispatch') {
                    if(['barcode','string'].includes(id)) s.delivered=3
                    const bay=shippingPosition(s)
                    actor=s.job
                    x=bay.x+1.15
                    y=bay.y+.52
                } else if(role==='inspector') {
                    actor=s.lastAudit={authority:'Finanzamt',time:s.time-7}
                    x=6.6
                    y=6.8
                } else if(role==='director'||role==='reception') {
                    actor=s.fittings[0]
                    const pos=role==='director'?officePlan.chair:officePlan.secretary
                    x=actor.x+pos[0]
                    y=actor.y+pos[1]
                    z=officePlan.level
                } else {
                    actor=s.workers[0]
                    const activity=role==='smoke'?'smoke':role==='break'?'talk':role==='notes'?'work':'idle'
                    Object.assign(actor.agent,{x:7,y:8,targetX:7,targetY:8,activity,face:1})
                    if(activity==='idle') actor.pastime=role
                    if(role==='notes') actor.job='Forschung'
                    if(role==='break') actor.chatUntil=s.time+6
                    if(role==='smoke') actor.breakEnd=s.time+5
                    x=7.5
                    y=8.5
                }
                const [u,h]=iso(x,y,z)
                focusMap(u,h-34,1.67,false)
                beginVisuals(s)
                const v=visualSessions.get(s)
                v.active={actor,role,entry,start:0,end:1}
                const poses=new Set()
                for(const phase of [.2,.45,.69]) {
                    v.time=phase
                    seen=null
                    render(s)
                    if(seen!==id) throw Error('Unreachable '+role+' / '+id+' / '+seen)
                    const offset=role==='director'||role==='dispatch'?-14:role==='reception'?3:12
                    const box=ctx.getTransform().transformPoint({x:u+offset,y:h-39})
                    const scale=world.width/camera.width
                    const a=box.x-66*scale,b=box.y-86*scale
                    const bytes=ctx.getImageData(a,b,132*scale,172*scale).data
                    let hash=0
                    for(let n=0;n<bytes.length;n+=11) hash=Math.imul(hash,31)+bytes[n]|0
                    poses.add(hash)
                    if(phase===.45) {
                        const col=i%10*140,row=Math.floor(i/10)*200
                        p.drawImage(world,a,b,132*scale,172*scale,col+4,row,132,172)
                        p.fillStyle='#ffecc2'
                        p.fillRect(col+4,row+172,132,26)
                        p.font='14px sans-serif'
                        p.textAlign='center'
                        p.fillStyle='#142d39'
                        p.fillText(id,col+70,row+189)
                    }
                }
                if(poses.size!==3) throw Error('Repeated pose '+id)
                v.time=1
                render(s)
                if(v.active) throw Error('Never finished '+id)
                i++
            }
            handAction=draw
            sheet.style='position:fixed;inset:0;z-index:9999;background:#12353d'
            document.body.append(sheet)
            return i
        }""")
        assert count == 50
        if '--capture' in sys.argv:
            page.screenshot(path=out / 'factory-visuals.png')
        js("document.getElementById('visual-proof').remove()")

        # A fresh game must also start unscripted sequences on its own, without hitting pause.
        sampled = js("""()=>{
            const s=state=startShift(state.identity)
            focusMap(...iso(8,3,1),1.1,false)
            const history=[]
            setSpeed(1)
            for(let i=0;i<180;i++) {
                for(let j=0;j<12;j++) tick(s,step/secondsPerDay)
                render(s)
                const v=visualSessions.get(s)
                if(v.active&&history.at(-1)!==v.active.entry[0]) history.push(v.active.entry[0])
            }
            setSpeed(0)
            return history
        }""")
        assert len(sampled) >= 2, sampled

        # Lose focus between a simulation tick and its paint. The last redraw must freeze the actor.
        js("state=startShift(state.identity);setSpeed(1)")
        page.wait_for_function("!!visualSessions.get(state)?.active", timeout=12000)
        stopped = js("""()=>{
            tick(state,step/secondsPerDay)
            window.dispatchEvent(new Event('blur'))
            return [state.time,visualSessions.get(state).time]
        }""")
        page.wait_for_function("!sceneDirty")
        page.wait_for_timeout(400)
        frozen = js("!hasControl&&[state.time,visualSessions.get(state).time]")
        assert frozen == stopped, (stopped, frozen)
        js("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function("t=>hasControl&&state.time>t", arg=stopped[0])
        assert js("visualSessions.get(state).time") < stopped[1] + .5
        assert not errors, errors[:2]
        print(engine.name, count, 'live sequences, natural sample', sampled)


with sync_playwright() as pw:
    check(pw.webkit if '--webkit' in sys.argv else pw.chromium)
