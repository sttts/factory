"""Exercise physical machine assemblies in the packed game and optionally save comparison plates."""
import base64
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from founding import found_company


dist = Path(__file__).resolve().parents[1] / 'dist'
proofs = dist / 'retrofit-art'


def compare_sprites(page, capture):
    # The same projection and real fabrication drawings must work independently of markers and camera.
    photos = page.evaluate("""capture=>{
        const s=state=startShift(state.identity),prior=ctx,now=releaseMonth(2020),results={}
        const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
        const check=(test,msg)=>{if(!test)throw Error(msg)}
        const equip=(machine,stage,month=now)=>{
            const o={...machine,x:0,y:0,health:92,age:machine.age||0}
            if(stage>1) o.retrofit={stage,months:Array.isArray(month)?month:Array(stage-1).fill(month)}
            return o
        }
        const stamp=(o,phase=.065,moving=true)=>{
            const c=canvas(340,300)
            setup(c.getContext('2d'))
            const {w,d}=o
            const scale=Math.min(1.16,312/((w+d)*dx))
            ctx.translate(170-(w-d)*dx/2*scale,164)
            ctx.scale(scale,scale)
            const status=moving?'Läuft':'Wartet'
            const sample={...o,state:status,status,progress:phase,phase}
            if(o.type) paintBuildSample(s,sample)
            else {
                shade(o.x,o.y,2,2)
                drawPress(sample,motionTime(s),false,s.product)
            }
            return c
        }
        const founders=[0,1,9,16].flatMap(id=>startShift(null,id).presses)
        const tools=[...Object.keys(departments),...finishTypes,'bench','press']
        const assets=founders.concat(s.fittings.slice(1,3),tools.map(type=>footprint(type,0,0,0)))
        let combinations=0
        try {
            for(const o of assets) {
                const path=retrofitPath(s,o)
                const key=o.kind||o.type
                check(path.length>=4,'Missing upgrade family for '+key)
                const seen=new Set()
                for(const {stage} of path) {
                    const upgraded=equip(o,stage)
                    const signature=stamp(upgraded).toDataURL()
                    if(stage>1) {
                        const prior=equip(o,stage-1)
                        for(const left of [70,44,12]) stamp({...prior,fitting:{stage,duration:100,remaining:left}})
                    }
                    check(!seen.has(signature),key+' indistinguishable stage '+stage)
                    seen.add(signature)
                    combinations++
                }
                const last=equip(o,path.length)
                check(seen.has(stamp(last).toDataURL()),key+' cache changed sprite')
                if(o.type) {
                    const turned=shiftPart(last,0,0,1)
                    check(!seen.has(stamp(turned).toDataURL()),key+' unturned assembly')
                }
            }

            // Repainting another stage, changing the year or stopping the shop must all leave old hardware intact.
            const press=equip(founders[1],6),before=stamp(press,.16,false).toDataURL()
            const running=stamp(press,.16,true).toDataURL()
            check(running!==before&&running!==stamp(press,.27,true).toDataURL(),'Frozen mechanism')
            s.month=now+12*10
            s.time=s.month*MONTH
            check(stamp(press,.16,false).toDataURL()===before,'Calendar changed a held pose')
            check(stamp(equip(founders[1],2,0)).toDataURL()!==stamp(equip(founders[1],2)).toDataURL(),'Motor ignored date')
            check(stamp({...press,age:now},.16,false).toDataURL()!==before,'Late casting lost its enclosure')
            const input=equip(founders[1],2),copy=JSON.stringify(input),a=canvas(1,1),b=canvas(1,1)
            retrofitPreview(a,s,input,3)
            stationPortrait(b,s,{...input,retrofit:{stage:3,months:[now,s.month]}})
            check(a.toDataURL()===b.toDataURL()&&JSON.stringify(input)===copy,'Preview diverged from installed drawing')
            if(capture) {
                const sheet=(key,rows)=>{
                    const c=canvas(1020,rows.length*336),context=c.getContext('2d')
                    rows.flat().forEach(([name,o,phase,active],i)=>{
                        const x=i%3*340,y=336*Math.floor(i/3)
                        context.fillStyle=i%2?'#f5eac5':'#fff4d1'
                        context.fillRect(x,y,340,336)
                        context.drawImage(stamp(o,phase,active),x,y)
                        context.font='bold 17px sans-serif'
                        context.textAlign='center'
                        context.fillStyle='#15394b'
                        context.fillText(name,x+170,y+312)
                    })
                    results[key]=c.toDataURL().split(',')[1]
                }
                const names=['I  Mechanical','II  Guarded drive','III  Roller feed','IV  Hydraulics','V  Controls','VI  Handling']
                const stages=names.map((name,i)=>[name,equip(founders[1],i+1,[0,38,172,545,now].slice(0,i))])
                sheet('press',[stages.slice(0,3),stages.slice(3)])
                sheet('history',[
                    [['1950 casting, 2020 controls',equip(founders[1],5)],
                     ['2020 casting, 2020 controls',equip({...founders[1],age:now},5)],
                     ['2020 handling, stopped',press,.18,false]],
                    [['Edger with CNC fence',equip(founders[4],4)],['Thread monitor',equip(founders[6],4)],
                     ['Weighing and packing',equip(s.fittings[1],4)]],
                    [['Sawmill',equip(footprint('saw',0,0,0),4)],['Rotated sawmill',equip(footprint('saw',0,0,1),4)],
                     ['Sewing feed',equip(footprint('sew',0,0,0),4)]],
                    [['Twin die',equip(footprint('finish-press',0,0,0),6)],['Metal cell',equip(footprint('finish-metal',0,0,0),6)],
                     ['Assembly hall',equip(footprint('finish-aircraft',0,0,0),6)]]])
            }
            return {assets:assets.length,combinations,results}
        } finally {setup(prior)}
    }""", capture)
    for name, data in photos['results'].items():
        (proofs / (name + '.png')).write_bytes(base64.b64decode(data))
    return photos['assets'], photos['combinations']


def workshop(page, capture):
    def photo(name):
        if capture:
            page.wait_for_function('paymentCanvas.hidden')
            page.screenshot(path=proofs / (name + '.png'), scale='css')

    # Exercise an actual purchase and handover. The same charge is visible before and after the mechanic leaves.
    for product, key in [(0, 'cans'), (9, 'timber'), (0, 'busy')]:
        page.emulate_media(reduced_motion='reduce' if key == 'busy' else 'no-preference')
        page.evaluate("""([product,key])=>{
            const s=state=startShift(state.identity,product)
            s.money=10000
            grantTechnology(s,productTech(product?10:1))
            assignPosts(s)
            if(key==='busy') {
                const extra=installBuilding(s,footprint('bench',7,8,1))
                commission(s,installBuilding(s,footprint('press',8,8,0)),extra)
                while(s.workers.length<36)s.workers.push(candidate(s))
                for(const [x,y] of [[1,1],[10,2],[8,4],[4,9],[11,7]])installBuilding(s,footprint('stamp',x,y,0))
                for(const o of s.objects.filter(registeredTool)) {
                    const stage=o.type==='bench'?4:6
                    o.retrofit={stage,months:Array(stage-1).fill(0)}
                }
            }
            for(let i=0;i<320;i++)tick(s)
            const p=s.presses[product?0:1],busy=key==='busy'
            const [u,v]=busy?iso(6,5,.9):iso(p.x+1,p.y+1,1.31)
            Object.assign(camera,{u,v:v-34,zoom:(busy?.75:1.75)/baseScale()})
            updateUI(true)
            render(s)
        }""", [product, key])
        photo(key + '-before')
        page.evaluate("""()=>{
            const s=state,o=s.presses[s.foundingProduct?0:1],q=retrofitQuote(s,o,true),cash=s.money
            if(!orderRetrofit(s,q.token))throw Error('Purchase refused '+JSON.stringify(q))
            advanceRetrofits(s,q.seconds*.54)
            render(s)
            if(!shopMarkers.some(m=>m.kind==='fitting')||o.retrofit||s.money!==cash-q.price)throw Error('Bad installation')
            const saved=JSON.stringify(o.fitting)
            render(s)
            if(saved!==JSON.stringify(o.fitting))throw Error('Painting ran the clock')
        }""")
        photo(key + '-during')
        page.evaluate("""()=>{
            const s=state,o=s.presses[s.foundingProduct?0:1],cash=s.money
            advanceRetrofits(s,o.fitting.remaining)
            render(s)
            if(o.retrofit.stage!==2||o.fitting||s.money!==cash||!shopMarkers.some(m=>m.kind==='restart'))throw Error('No handover')
            const start=shopMarkers.find(m=>m.kind==='restart').v
            visualSessions.get(s).time+=.5
            render(s)
            const still=start===shopMarkers.find(m=>m.kind==='restart').v
            if(still!==reducedPayments.matches)throw Error('Incorrect reduced-motion feedback')
        }""")
        photo(key + '-handover')
        page.evaluate("""()=>{
            const s=state
            visualSessions.get(s).time+=2
            render(s)
            if(shopMarkers.some(m=>['restart','fitting'].includes(m.kind))) throw Error('Stale moment')
            retrofitHandover(s,{...s.presses[0],x:200},'Test',15)
            if(retrofitMoments.has(s)) throw Error('Off-screen feedback')
        }""")
        photo(key + '-after')

    # Touch-sized canvases and a genuine relocation wireframe with no markers covering the machine.
    for width, height in [(1024, 768), (390, 844)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.evaluate("""()=>{
            fit()
            const o=state.presses[1],[u,v]=iso(o.x+1,o.y+1,1.4)
            Object.assign(camera,{u,v,zoom:1.55/baseScale()})
            render(state)
        }""")
        photo('floor-' + str(width))
    page.set_viewport_size({'width': 1200, 'height': 820})
    page.evaluate("""()=>{
        fit()
        startPlanner(state.presses[1])
        const o=floorPlan.target,[u,v]=iso(o.x+1,o.y+1,1.4)
        if(o?.retrofit?.stage!==2||planHeight(o)<3)throw Error('Upgrade missing from plan')
        Object.assign(camera,{u,v,zoom:1.45/baseScale()})
        render(state)
    }""")
    photo('blueprint')


def check(engine):
    capture = '--capture' in sys.argv and engine.name == 'chromium'
    if capture:
        proofs.mkdir(exist_ok=True)
    with engine.launch() as browser:
        errors = []
        page = browser.new_page(viewport={'width': 1300, 'height': 800}, locale='de-DE', has_touch=True)
        page.on('pageerror', lambda error: errors.append(str(error.stack)))
        page.goto((dist / 'Factory.html').as_uri(), timeout=30000)
        found_company(page)
        page.evaluate("setSpeed(0);setHints('off');panels.replaceChildren()")
        page.wait_for_function("Object.values(assets).every(img=>img.naturalWidth)")
        count, total = compare_sprites(page, capture)
        workshop(page, capture)
        assert not errors, errors[:2]
        print(engine.name, count, 'machines,', total, 'installed configurations and 3 fitting scenes OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.firefox)
        check(pw.webkit)
