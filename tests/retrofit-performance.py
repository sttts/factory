"""Compare real frames and retained memory in two packed builds of Factory."""
import argparse
import hashlib
from math import ceil
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright
from founding import found_workshop


# Rebuild the same district after registration and discard the randomly drawn opening landscape.
setup = """([staff,variant])=>{
    setHints('off')
    panels.replaceChildren()
    const s=state=startShift(state.identity,0,22)
    arrangeWorkshop(s,0)

    // Both builds need the original benchmark floor, including the four press bays at the rear.
    s.fittings[0]=originalFurniture()[0]
    for(const id of [1,9,13]) grantTechnology(s,id)
    if(staff===500) {
        s.money=1000000
        for(let i=0;i<plots.length;i++) buyPlot(s,i)
        while(s.workers.length<staff) s.workers.push(candidate(s))
        for(const x of [1,4,7,10]) {
            const press=installBuilding(s,footprint('press',x,-4,0))
            const table=installBuilding(s,footprint('bench',x,-1,0))
            if(!commission(s,press,table)) throw Error('Missing line')
        }
    }

    // Pay for all stage II parts, then let the actual handovers finish before timing.
    if(variant==='fitted') {
        for(const o of machineAssets(s)) {
            if(!orderRetrofit(s,retrofitQuote(s,o,true).token)) throw Error('Missing order')
        }
    }
    for(let i=0;i<600;i++) tick(s)
    if(!s.presses.every(p=>p.made)||!s.lines.every(l=>l.crew.length===3)) throw Error('Idle fixture')
    s.briefings={next:s.time+120,count:0,bonuses:0,heard:[]}
    focusMap(0,90,1,false)
    layers.clear()
    render(s)
    updateUI(true)

    // The game reports only painted frames. Keep its adaptive resolution and frame cap active.
    window.timings=[]
    const measure=measurePaint
    measurePaint=(now,cost)=>{
        measure(now,cost)
        timings.push([performance.now(),cost,motionTime(s),displayModes[mode].fps])
    }
    setSpeed(1)
}"""


def measure(browser, game, staff, variant):
    errors = []
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='de-DE')
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(game.as_uri())
    found_workshop(page)
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
    page.evaluate(setup, [staff, variant])
    page.wait_for_timeout(6500)
    frames, workers, shift, badges, fitted = page.evaluate("""()=>{
        setSpeed(0)
        const start=performance.now()-4000
        const frames=timings.splice(0).filter(f=>f[0]>=start)
        return [frames,state.workers.length,state.shiftSize,hits.filter(h=>h.retrofit==='ready').length,
            typeof machineAssets==='function'?machineAssets(state).filter(o=>o.retrofit?.stage===2).length:0]
    }""")

    # Collect after timing so a forced GC does not perturb the frame distribution.
    cdp = page.context.new_cdp_session(page)
    cdp.send('HeapProfiler.collectGarbage')
    heap = cdp.send('Runtime.getHeapUsage')['usedSize']
    pixels, limit = page.evaluate('[layers.pixels,layers.limit]')
    page.close()
    assert not errors, errors[:2]
    stations = 4 if staff == 9 else 12
    assert workers == staff and shift >= min(staff, 200), (workers, shift)
    assert badges == (0 if variant == 'live' else stations), badges
    assert fitted == (stations if variant == 'fitted' else 0), fitted
    assert 0 < pixels <= limit and len(frames) > 1

    # Compare completed frame intervals separately from the work on the main thread.
    intervals = [b[0] - a[0] for a, b in zip(frames, frames[1:])]
    elapsed = sum(intervals) / 1000
    speed = (frames[-1][2] - frames[0][2]) / elapsed
    assert speed > 0 and elapsed > 3.5, (speed, elapsed)
    return dict(shift=shift, badges=badges, target=min(f[3] for f in frames), fps=len(intervals)/elapsed,
                p50=median(intervals), p95=sorted(intervals)[ceil(.95*len(intervals))-1],
                work=median(f[1] for f in frames), speed=100*speed, heap=heap/2**20, layers=4*pixels/2**20,
                combined=(heap + 4*pixels)/2**20)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline', type=Path, help='Original packed HTML before individual retrofits')
parser.add_argument('--runs', type=int, default=1, help='Use 3 to balance the order of the variants')
args = parser.parse_args()
if args.runs < 1:
    parser.error('--runs must be positive')
current = Path(__file__).resolve().parents[1] / 'dist/site/index.html'
builds = {'live': args.baseline.resolve(), 'badges': current, 'fitted': current}
for path in dict.fromkeys(builds.values()):
    print(path, hashlib.sha256(path.read_bytes()).hexdigest())

with sync_playwright() as pw, pw.chromium.launch() as browser:
    print('Chromium', browser.version, flush=True)
    for staff in (9, 500):
        # Rotate which build runs first to distribute warm-up and background load.
        results = {name: [] for name in builds}
        order = list(builds)
        for _ in range(args.runs):
            for name in order:
                row = measure(browser, builds[name], staff, name)
                results[name].append(row)
                print(staff, name, {k: round(v, 2) for k, v in row.items()}, flush=True)
            order = order[1:] + order[:1]
        if args.runs > 1:
            for name, rows in results.items():
                values = {k: round(median(r[k] for r in rows), 2) for k in rows[0]}
                print('median', staff, name, values, flush=True)
