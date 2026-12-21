"""Measure the packed game at normal speed with an adjustable Chromium CPU slowdown."""
import argparse
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_workshop


root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
devices = {'desktop': (1366, 768, 1), 'retina': (1440, 900, 2), 'phone': (390, 844, 3), 'tablet': (1024, 768, 2)}
parser.add_argument('--device', choices=devices, default='desktop')
parser.add_argument('--slowdown', type=float, default=4)
parser.add_argument('--seconds', type=int, default=30)
parser.add_argument('--gpu', action='store_true', help='Request hardware acceleration in full Chromium and verify it')
parser.add_argument('--game', type=Path, default=root / 'dist/Factory.html')
args = parser.parse_args()
if args.seconds < 30:
    parser.error('Allow at least 30 seconds for adaptation and recovery in each scene')
width, height, density = devices[args.device]
touch = args.device in ('phone', 'tablet')


def new_game(browser, errors):
    page = browser.new_page(viewport={'width': width, 'height': height}, locale='de-DE',
                            is_mobile=touch, has_touch=touch, device_scale_factor=density)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.game.resolve().as_uri())
    found_workshop(page)
    page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
    return page


# Playwright's headless shell can use a software renderer even on a desktop with a fast GPU.
options = {}
if args.gpu:
    flags = ['--enable-gpu']
    if sys.platform == 'darwin':
        flags.append('--use-angle=metal')
    options = {'channel': 'chromium', 'args': flags}

with sync_playwright() as pw, pw.chromium.launch(**options) as browser:
    errors = []
    print('Chromium', browser.version, args.game, 'CPU slowdown', args.slowdown, 'seconds/scene', args.seconds, flush=True)
    gpu = browser.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']
    renderer = gpu['auxAttributes'].get('glRenderer', 'unknown')
    features = {key: gpu['featureStatus'].get(key) for key in ('gpu_compositing', 'rasterization')}
    canvas = {key: value for key, value in gpu['featureStatus'].items() if 'canvas' in key}
    print('Renderer', renderer, features, canvas or 'canvas status unavailable', flush=True)
    software = any(name in renderer.lower() for name in ('swiftshader', 'llvmpipe', 'software', 'unknown'))
    if args.gpu and (software or any(status != 'enabled' for status in features.values())):
        raise RuntimeError('Hardware rendering unavailable for --gpu')
    page = new_game(browser, errors)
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

    # Retry a 15.5 ms scene at 60 FPS on desktops. Touch devices keep their 30 FPS cap.
    assert js("""()=>{
        // Begin this separate recovery scenario after the previous trial cooldown.
        let now=60000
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
        sampleStart=0
        return mode===bestMode
    }""")

    # Start with a fresh adaptation clock, canvas size and cache after the synthetic frame tests.
    page.close()
    page = new_game(browser, errors)
    js = page.evaluate
    js("""()=>{
        setSpeed(0)
        setHints('off')
        panels.replaceChildren()
        state=startShift(state.identity,0,22)
        arrangeWorkshop(state,0)
        window.paintedFrames=[]
        window.travelStart=0
        window.travelRange={left:0,right:0,near:0,far:Infinity}
        const draw=render
        render=(s,now)=>{
            // Follow the same real-time path at every frame rate, from the hall out to the district.
            if(travelStart&&now!==undefined) {
                const phase=(now-travelStart)*Math.PI/5000
                focusMap(440*Math.sin(phase),204+200*Math.sin(2*phase),.93+.53*Math.cos(phase),false)
            }
            draw(s,now)
            if(travelStart) {
                travelRange.left=Math.min(travelRange.left,camera.u)
                travelRange.right=Math.max(travelRange.right,camera.u)
                travelRange.near=Math.max(travelRange.near,camera.zoom)
                travelRange.far=Math.min(travelRange.far,camera.zoom)
            }
        }
        const measure=measurePaint
        measurePaint=(now,cost)=>{
            paintedFrames.push([performance.now(),state.time,cost,world.width,world.height,displayModes[mode].fps])
            measure(now,cost)
        }
        for(let i=0;i<600;i++)tick(state)
    }""")
    protocol = page.context.new_cdp_session(page)
    protocol.send('Emulation.setCPUThrottlingRate', {'rate': args.slowdown})
    for scene in ('factory', 'neighbours', 'district', 'group', 'crowd', 'diagnosis', 'travel'):
        js("""([scene,seconds])=>{
            // Keep the measured clock moving without resetting adaptive quality between scenes.
            state.briefings={next:state.time+seconds+30,count:0,bonuses:0,heard:[]}
            specialBreaks.set(state,pressNow()+(seconds+30)*1000)
            state.guidance??=newGuidance()
            state.guidance.quiet=seconds+30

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
            if(scene==='travel') {
                document.querySelector('#tools [data-tool=constraints]').click()
                panels.replaceChildren()
                travelStart=performance.now()
            }
            paintedFrames=[]
            if(scene==='factory') setSpeed(1)
        }""", [scene, args.seconds])
        page.wait_for_timeout(args.seconds * 1000 + 300)
        stats = js("""seconds=>{
            if(!clockRunning()||paintedFrames.length<2) throw Error('Benchmark stopped in '+panels.lastElementChild?.id)
            const frames=paintedFrames,last=frames.at(-1),changes=[]
            for(const [i,[time,,,w,h,cap]] of frames.entries()) {
                const prev=frames[i-1]
                if(!prev||prev[3]!==w||prev[4]!==h||prev[5]!==cap)
                    changes.push([Math.round((time-frames[0][0])/100)/10,w,h,cap])
            }
            const duration=(last[0]-frames[0][0])/1000
            if(duration<seconds-.5||performance.now()-last[0]>1000) throw Error('Incomplete frame sample')
            const intervals=frames.slice(1).map(([time],i)=>time-frames[i][0]).sort((a,b)=>a-b)
            const p95=intervals[Math.ceil(intervals.length*.95)-1]
            return {frames:frames.length,onShift:state.shiftSize,changes,
              workMs:Math.round(frames.reduce((sum,f)=>sum+f[2],0)*10/frames.length)/10,
              fps:Math.round(intervals.length/duration*10)/10,p95FrameMs:Math.round(p95*10)/10,
              speed:Math.round(100*motionSeconds(last[1]-frames[0][1])/duration)}
        }""", args.seconds)
        print(args.device, scene, stats, flush=True)
        assert stats['fps'] > 0 and stats['speed'] > 0, stats
        if scene in ('crowd', 'diagnosis'):
            assert js('state.workers.length===2000') and stats['onShift'] >= 200, stats
        if scene == 'diagnosis':
            assert js('!!flowFrame?.overview')
        if scene == 'travel':
            assert js('!flowFrame?.overview && travelStart>0')
            travel = js('travelRange')
            assert travel['left'] < -400 and travel['right'] > 400, travel
            assert travel['near'] > 1.4 and travel['far'] < .45, travel
            js('travelStart=0;setSpeed(0)')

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
                let terrain
                for(let i=0;i<3;i++) {
                    render(state)
                    const actual=[...layers.values()].reduce((sum,c)=>sum+c.width*c.height,0)
                    if(actual!==layers.pixels||actual>layers.limit) throw Error('Cache budget exceeded')
                    peak=Math.max(peak,actual)

                    // The first paint moves the camera, the second projects and the third must reuse it.
                    const image=Map.prototype.get.call(layers,'terrain-view')
                    if(i===1) terrain=image
                    if(i===2&&typeof drawTerrain==='function'&&(!terrain||image!==terrain))
                        throw Error('Terrain churn at plant '+p.id+' in month '+state.month)
                }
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
