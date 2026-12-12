"""Verify that the four signal heads point at the approaching drivers and actually change colour."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE')
        page.goto(game.as_uri())
        found_company(page)

        # Render the game's junction on transparent ground so a passing vehicle cannot mask a light.
        phases = page.evaluate("""() => {
            setSpeed(0)
            const canvas=document.createElement('canvas'),original=ctx
            canvas.width=560
            canvas.height=400
            const [u,v]=iso(17.5,16.7)
            Object.assign(camera,{u,v})
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            ctx.translate(280-u,260-v)
            function sample(x,y) {
                const [a,b]=iso(x,y)
                const data=ctx.getImageData(280-u+a-50,260-v+b-127,100,100).data
                let red=0,green=0,sx=0,sy=0
                for(let i=0;i<data.length;i+=4) {
                    if(data[i+3]<90) continue
                    const diff=data[i]-data[i+1]
                    if(Math.abs(diff)<85) continue
                    if(diff>0) red++
                    else green++
                    sx+=i/4%100-50
                    sy+=Math.floor(i/400)-50
                }
                return {red,green,x:sx/(red+green),y:sy/(red+green)}
            }
            let road
            const phases=[1,9].map(seconds=>{
                ctx.clearRect(u-280,v-260,560,400)
                const heads=[]
                junctionLights(seconds,(_,draw)=>heads.push(draw))
                const pavement=canvas.toDataURL()
                if(road&&pavement!==road) throw Error('Signal colours leaked onto the road')
                road=pavement
                for(const draw of heads) draw()
                return [sample(15.69,18.79),sample(19.31,14.68),sample(15.69,14.68),sample(19.31,18.79)]
            })
            setup(original)
            return phases
        }""")

        # In screen space the rear signals shine outwards, with a wider halo than the front lenses.
        for i, direction in enumerate((-1, 1, 1, -1)):
            green, red = phases[0][i], phases[1][i]
            if i >= 2:
                green, red = red, green
            assert green['green'] > max(20, green['red'] * 2), (i, green)
            assert red['red'] > max(20, red['green'] * 2), (i, red)
            assert red['y'] + 20 < green['y'], (i, green, red)
            for light in (green, red):
                assert light['x'] * direction > (15 if i in (0, 2) else 2), (i, light)
        print(engine.name, 'four directional traffic lights OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
