"""Record a tour of the industrial district using the offline build and four staged visits."""
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
movie = root / 'art' / '03-spiel' / 'industrie.mp4'
fps = 30
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(viewport={'width': 1440, 'height': 876}, locale='de-DE')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((root / 'dist' / 'Factory.html').as_uri())
    found_company(page)
    page.wait_for_function('typeof speed !== "undefined" && Object.values(assets).every(a=>a.naturalWidth)')
    page.evaluate("""() => {
        frame=()=>{}
        setSpeed(1)
        pointer.x=pointer.y=-1
        state=startShift()
        state.money=30000
        state.month=118
        refreshMarket(state)
        render(state)
        updateUI(true)
    }""")
    page.wait_for_timeout(120)

    # Real simulation ticks move each site between frames. The train runs at double speed.
    args = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', str(fps),
            '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart', str(movie)]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as encoder:
        for i in range(fps * 20):
            page.evaluate("""i=>{
                if(i===0||i===120) {
                    const id=i===0?7:8
                    state.time=i===0?4.1:2.4
                    showSite(id)
                    visitSite(id)
                }
                if(i===240) {
                    panels.replaceChildren()
                    state.network.upgrades.push(9,10,18)
                    buildRail(state)
                    state.available[0]=100
                    orderRail(state)
                    advanceRail(state,11.4)
                    focusRail()
                    openPanel('rail')
                    setSpeed(2)
                }
                if(i===450) {
                    panels.replaceChildren()
                    setSpeed(1)
                    state.month=370
                    state.time=2.8
                    state.skills.push(14)
                    buildDock(state)
                    state.water.pollution=84
                    recordWaste(state,14,18)
                    waterMonth(state)
                    recordWaste(state,14,14)
                    focusHarbor()
                    openPanel('water')
                }
                for(let j=0;j<(i>=240&&i<450?4:2);j++) tick(state)
                render(state,i*1000/30)
                updateUI(true)
            }""", i)
            assert not errors, errors[:2]
            encoder.stdin.write(page.screenshot(type='jpeg', quality=95))
            if i == 449:
                assert page.evaluate('state.rail.received===48')
        encoder.stdin.close()
        assert encoder.wait() == 0
    print(movie)
