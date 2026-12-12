"""Film four staged month ends at the gate using the packed game and its simulation clock."""
from pathlib import Path
import subprocess
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
folder = root / 'art' / '03-spiel'
movie = folder / 'chefstatue.mp4'
fps = 30
with sync_playwright() as pw, pw.chromium.launch() as browser:
    page = browser.new_page(viewport={'width': 1420, 'height': 902}, locale='de-DE')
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
        for(let i=0;i<900;i++) tick(state)
        openPanel('office')
        act(document.querySelector('#win-office'),'focusTribute')
    }""")
    page.wait_for_timeout(120)

    # Keep the camera and the scale fixed while the statue grows.
    args = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', str(fps),
            '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart', str(movie)]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as encoder:
        for i in range(fps * 14):
            page.evaluate("""i=>{
                if(i%105===0) {
                    const stage=i/105
                    state.month=[4,36,108,144][stage]
                    state.time=state.month*MONTH
                    state.money+=[15000,100000,580000,1200000][stage]-wealth(state)
                    publish(state)
                }
                for(let j=0;j<2;j++) tick(state)
                render(state,i*1000/30)
                updateUI(true)
            }""", i)
            assert not errors, errors[:2]
            encoder.stdin.write(page.screenshot(type='jpeg', quality=95))
            if i == 380:
                page.screenshot(path=folder / 'chefstatue.png')
        encoder.stdin.close()
        assert encoder.wait() == 0
    print(movie)
