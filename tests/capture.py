"""Record real browser frames of the opening order with a deterministic clock."""
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
folder = root / 'art' / '03-spiel'
folder.mkdir(exist_ok=True)
fps = 30
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(viewport={"width": 1366, "height": 768},locale='de-DE')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root / 'index.html').as_uri())
    found_company(page)
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
    page.evaluate("""() => {
        frame=()=>{}
        setSpeed(0)
        state=startShift()
        remaining=0
        pointer.x=pointer.y=-1
        render(state)
        updateUI(true)
    }""")

    page.wait_for_timeout(120)
    page.evaluate('setSpeed(1)')

    # The simulation is stepped by hand between captures. The game controls open the real windows.
    movie = folder / 'erste-schicht.mp4'
    with subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-vcodec','png',
                           '-framerate',str(fps),'-i','-','-c:v','libx264','-preset','veryfast','-crf','16',
                           '-pix_fmt','yuv420p','-movflags','+faststart',str(movie)],stdin=subprocess.PIPE) as encoder:
        for i in range(fps * 21):
            page.evaluate("""frame=>{
                for(let j=0;j<2;j++) tick(state)
                if(frame===240)openPanel('press0')
                if(frame===333)act(document.querySelector('#win-press0'),'construct:door')
                if(frame===392) {
                    const h=hits.find(it=>it.id==='door6')
                    pointer.x=camera.x+(h.u+h.w/2)*camera.scale
                    pointer.y=camera.y+(h.v+h.h/2)*camera.scale
                    updateUI(true)
                    place()
                    pointer.x=pointer.y=-1
                }
                render(state,frame*1000/30)
                updateUI(true)
            }""", i)
            assert not errors,errors[:3]
            frame = page.screenshot()
            encoder.stdin.write(frame)
            if i == 102:
                (folder / 'spielansicht.png').write_bytes(frame)
            if i == 320:
                (folder / 'engpass.png').write_bytes(frame)
        encoder.stdin.close()
        assert encoder.wait() == 0
    assert page.evaluate('state.doors.has(6) && state.cart.distance>8')
    print(movie)
