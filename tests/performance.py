"""Measure the packed game at normal speed with an adjustable Chromium CPU slowdown."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_workshop


root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
devices = {'desktop': (1366, 768, 1), 'phone': (390, 844, 3), 'tablet': (1024, 768, 2)}
parser.add_argument('--device', choices=devices, default='desktop')
parser.add_argument('--slowdown', type=float, default=4)
args = parser.parse_args()
width, height, density = devices[args.device]
touch = args.device != 'desktop'
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE',
                            is_mobile=touch, has_touch=touch, device_scale_factor=density)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((root / 'dist/Factory.html').as_uri())
    found_workshop(page)
    page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
    js = page.evaluate

    # A slow spell reduces resolution, a single fast frame cannot undo it. Simulation state is untouched.
    assert js("""()=>{
        setSpeed(0)
        const saved=serialize(state),before=mode
        for(let i=1;i<=100;i++) measurePaint(60*i,48)
        if(mode!==2) return false
        measurePaint(6050,1)
        if(mode!==2) return false
        for(let i=1;i<=1100;i++) measurePaint(6050+16*i,1)
        return mode===before&&saved===serialize(state)
    }""")

    # Retry a 15.5 ms scene at 60 FPS on native desktops. Compact devices keep their 30 FPS cap.
    assert js("""()=>{
        const trial=nextTrial
        let now=25000
        const paint=(count,cost,interval)=>{
            for(let i=0;i<count;i++) measurePaint(now+=interval||1000/displayModes[mode].fps,cost)
        }
        paint(100,25,34)
        if(mode!==1) return false
        sizeCanvas()
        paint(550,15.5)
        if(mode!==bestMode) return false
        paint(100,25,34)
        paint(405,15.5)
        if(mode!==1) return false
        paint(450,1)
        nextTrial=trial
        sampleStart=0
        return mode===bestMode
    }""")

    # Run the real frame loop. Only the displayed scene counts, not callbacks that skipped drawing.
    js("""()=>{
        setHints('off')
        panels.replaceChildren()
        window.paintedFrames=[]
        const draw=drawFactory
        drawFactory=s=>{
            draw(s)
            paintedFrames.push([performance.now(),s.time])
        }
        for(let i=0;i<600;i++)tick(state)

        // Keep the office appointment outside the benchmark so no modal pauses the measured clock.
        state.briefings={next:state.time+120,count:0,bonuses:0,heard:[]}
    }""")
    protocol = page.context.new_cdp_session(page)
    protocol.send('Emulation.setCPUThrottlingRate', {'rate': args.slowdown})
    for scene in ('factory', 'neighbours', 'district', 'group', 'crowd', 'diagnosis'):
        js("""scene=>{
            if(scene==='neighbours') {
                // At the intermediate zoom a cache eviction loop used to rebuild the whole floor every frame.
                for(const zoom of [1.2,.68]) {
                    focusMap(0,204,zoom,false)
                    render(state)
                    const key=layers.has('0.75:ground')?'0.75:ground':'ground'
                    const ground=Map.prototype.get.call(layers,key)
                    render(state)
                    if(!ground||layers.get(key)!==ground) throw Error('Factory floor cache churn at '+zoom)
                }
            }
            if(scene==='district') showDistrict()

            // Repeat the same map with four real operating mandates.
            if(scene==='group') {
                state.money=1000000
                for(const id of [1,4,5,7]) {
                    const p=plantAt(state,id)
                    tradeShares(state,p,51)
                    setPlantDirector(state,p,true)
                    if(!p.owned||!p.director) throw Error('Missing operating mandate')
                }
            }
            if(scene==='crowd') {
                showSite(0)
                state.money=1000000
                for(let i=0;i<plots.length;i++)buyPlot(state,i)
                while(state.workers.length<2000)state.workers.push(candidate(state))
                state.revision++
                for(let i=0;i<120;i++)tick(state)
                openPanel('crew')
            }

            // Diagnose the same busy hall that just had its personnel window open.
            if(scene==='diagnosis') {
                panels.replaceChildren()
                document.querySelector('#tools [data-tool=constraints]').click()
            }
            paintedFrames=[]
            setSpeed(1)
        }""", scene)
        page.wait_for_timeout(6500)
        stats = js("""()=>{
            setSpeed(0)
            const last=paintedFrames.at(-1)
            const frames=paintedFrames.filter(f=>f[0]>=last[0]-2500)
            const duration=(last[0]-frames[0][0])/1000
            const intervals=frames.slice(1).map(([time],i)=>time-frames[i][0]).sort((a,b)=>a-b)
            const p95=intervals[Math.ceil(intervals.length*.95)-1]
            return {target:displayModes[mode].fps,onShift:state.shiftSize,
              fps:Math.round(intervals.length/duration*10)/10,p95FrameMs:Math.round(p95*10)/10,
              speed:Math.round(100*motionSeconds(last[1]-frames[0][1])/duration)}
        }""")
        print(args.device, scene, stats, flush=True)
        assert stats['fps'] > 0 and stats['speed'] > 0, stats
        if scene in ('crowd', 'diagnosis'):
            assert js('state.workers.length===2000') and stats['onShift'] >= 200, stats
        if scene == 'diagnosis':
            assert js('!!flowFrame?.overview')
            page.locator('#tools [data-tool=constraints]').click()

    # Visit every plant over several seasons. Canvas accounting must match the real allocated sizes.
    protocol.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    usage = js("""()=>{
        panels.replaceChildren()
        state.month=900
        state.time=state.month*MONTH
        openIndustries(state)
        let peak=0
        for(const offset of [0,3,6,9]){
            state.month=900+offset
            refreshMarket(state)
            for(const p of state.network.plants) {
                showSite(p.id)
                render(state)
                const actual=[...layers.values()].reduce((sum,c)=>sum+c.width*c.height,0)
                if(actual!==layers.pixels||actual>layers.limit) throw Error('Cache budget exceeded')
                peak=Math.max(peak,actual)
            }
        }
        showSite(0)
        render(state)
        if(!hits.some(h=>h.id==='press0')) throw Error('Missing factory on return')
        return {sites:state.network.plants.length,peakMiB:Math.ceil(peak/262144)}
    }""")
    assert usage['sites'] == 12
    print('cache', usage)
    assert not errors, errors[:2]
