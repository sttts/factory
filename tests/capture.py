"""Capture the README film and opening stills from the current offline game."""
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

from founding import found_workshop


root = Path(__file__).resolve().parents[1]
folder = root / 'art' / '03-spiel'
fps = 30
movie = 'erste-schicht.mp4'
preview = 'erste-schicht.webp'


def record(page, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((root / 'dist/Factory.html').as_uri())
    found_workshop(page, company='Blechstadt Tin Works')
    page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')

    # Freeze the browser-driven loop. Advance the actual workshop at 60 ticks per second.
    page.evaluate("""() => {
        frame=()=>{}
        setHints('off')
        setSpeed(1)
        pointer.x=pointer.y=-1
        const base=performance.now()
        window.filmTime=0
        performance.now=()=>base+window.filmTime
    }""")

    def click(selector):
        page.locator(selector).evaluate('button => button.click()')

    stills = {3: 'gruendung-reihenbau', 4: 'spielansicht', 7: 'engpass', 9: 'shift-choice', 12: 'shift-trial',
              20: 'sonderausgabe'}

    # The same choices and times appear in the first-shift walkthrough.
    command = ['ffmpeg', '-v', 'error', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', str(fps), '-i', '-',
               '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p',
               '-movflags', '+faststart', str(output / movie)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        elapsed = 0

        def scene(start, duration, zoom=None):
            # A cut advances simulation time. While the planner or paper is open the workshop stands still.
            nonlocal elapsed
            for n in range(duration * fps):
                if n == 0 and zoom:
                    page.evaluate("""zoom => {
                        if(zoom>1.5) focusMap(...iso(5.2,5.7,.45),zoom,false)
                        else focusMap(0,204,zoom,false)
                    }""", zoom)
                now = elapsed + n / fps
                target = start + (n + 1) / fps
                page.evaluate("""([now, target]) => {
                    window.filmTime=now*1000
                    if(!floorPlan&&!specialReading()) {
                        while(motionTime(state)+.0001<target) {
                            const before=motionTime(state)
                            tick(state,step/secondsPerDay)
                            if(motionTime(state)<=before) throw Error('Workshop stopped before the next shot')
                        }
                    }
                    render(state)
                    updateUI(true)
                }""", [now, target])
                assert not errors, errors[:2]
                if now == 20:
                    assert page.evaluate('state.cart.distance>8 && !!specialReading()')
                if now in stills:
                    page.screenshot(path=output / (stills[now] + '.png'), animations='disabled')
                encoder.stdin.write(page.screenshot(type='jpeg', quality=96))
            elapsed += duration

        scene(0, 5, 1.04)
        scene(17, 3, 1.64)
        assert page.evaluate('state.chatting && state.cart.stopped && state.cart.load')
        click('#guide')
        click('#win-guide .group [data-action="followGoal:cart"]:visible')
        scene(20, 2)
        assert page.evaluate('Math.abs(motionTime(state)-22)<.001')
        click('#win-guide [data-action=compareDoor]')
        click('#planner [data-edit=compare]')
        page.locator('.holiday-trial').wait_for(timeout=40000)
        assert page.evaluate('floorPlan.draft.doors.has(6) && floorPlan.result.cost===25')
        scene(22, 3)
        click('#planner [data-edit=order]')
        click('#win-guide [data-action=close]')
        assert page.evaluate('state.doors.has(6) && state.money===275')
        scene(22, 3, 1.64)
        scene(42, 5, 1.04)
        assert elapsed == 21
        encoder.stdin.close()
        assert encoder.wait() == 0

    # A half-size animated image can play on GitHub without a hosted video attachment.
    subprocess.run(['ffmpeg', '-v', 'error', '-i', str(output / movie), '-an', '-vf', 'fps=15,scale=iw/2:ih/2:flags=lanczos',
                    '-c:v', 'libwebp_anim', '-quality', '78', '-loop', '0', str(output / preview)], check=True)


if __name__ == '__main__':
    folder.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=folder) as temp, sync_playwright() as pw, pw.chromium.launch() as browser:
        output = Path(temp)
        page = browser.new_page(viewport={'width': 1366, 'height': 768}, locale='en-US')
        record(page, output)

        # Only replace the published captures once the whole shift has succeeded.
        for file in output.iterdir():
            file.replace(folder / file.name)
            print(file.name)
