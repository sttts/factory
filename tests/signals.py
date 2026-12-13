"""Verify that signals face the drivers or pedestrians they serve and change with their crossing."""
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
                return junctionPosts.map(([x,y])=>sample(x,y))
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
        # A visible figure lights up inside the lens. With a rear cover the
        # coloured pixels must fall beyond its rim, toward the opposite kerb.
        page.evaluate("""() => {
            const canvas=document.createElement('canvas'),original=ctx
            canvas.width=240
            canvas.height=192
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            try {
                for(const [x,y] of junctionPosts) for(const t of [1,5,9]) {
                    const [u,v]=iso(x,y)
                    ctx.resetTransform()
                    ctx.clearRect(0,0,240,192)
                    ctx.setTransform(2,0,0,2,120-2*u,160-2*v)
                    crossingLight(x,y,t)
                    for(const vertical of [false,true]) {
                        const axis=vertical?-1:1
                        const sign=Math.sign(vertical?crossroads.y-y:crossroads.x-x)
                        const centre=120+44*axis*Math.sign(crossroads.x-x)
                        const pixels=ctx.getImageData(centre-40,25,81,104).data
                        let lit=0,opposite=0,offset=0
                        for(let i=0;i<pixels.length;i+=4) {
                            if(pixels[i+3]<90) continue
                            const diff=(pixels[i+1]-pixels[i])*(walkSignal(t,vertical)?1:-1)
                            if(diff< -98) opposite++
                            if(diff<=98) continue
                            offset+=i/4%81-40
                            lit++
                        }
                        const along=offset/lit*axis*sign
                        if(lit<20||lit<=opposite*2||along<1||(sign<0?along<20:along>16))
                            throw Error('Wrong walk signal '+[x,y,vertical,t,lit,opposite,along])
                    }
                }
            } finally {setup(original)}
        }""")
        print(engine.name, 'four traffic lights and eight directional pedestrian signals OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
