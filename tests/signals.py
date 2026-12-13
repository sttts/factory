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
            canvas.width=740
            canvas.height=620
            const [u,v]=iso(17.5,16.7)
            Object.assign(camera,{u,v})
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            function sample({heads},seconds) {
                // Isolate the lenses at their native scale. Walking signals on the same
                // post can show red while the vehicle signal is already green.
                const lamp=heads.find(h=>!h.walk),k=1/lamp.scale
                ctx.resetTransform()
                ctx.clearRect(0,0,740,620)
                ctx.setTransform(k,0,0,k,50-k*lamp.u,50-k*(lamp.v+lamp.half))
                drawSignalHead(lamp,seconds,false)
                const data=ctx.getImageData(0,0,100,100).data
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
                ctx.setTransform(1,0,0,1,370-u,400-v)
                ctx.clearRect(u-370,v-400,740,620)
                const heads=[]
                junctionLights(seconds,(_,draw)=>heads.push(draw))
                const pavement=canvas.toDataURL()
                if(road&&pavement!==road) throw Error('Signal colours leaked onto the road')
                road=pavement
                if(heads.length!==4) throw Error('Missing pole')
                for(const draw of heads) draw()
                for(const post of junctionPosts) {
                    const [a,b]=iso(post.x,post.y,signalTop)
                    const pixels=ctx.getImageData(370-u+a-28,400-v+b-20,56,74).data
                    if(!pixels.some((c,i)=>i%4===0&&Math.abs(c-pixels[i+1])>90))
                        throw Error('Missing illuminated assembly')
                }
                return junctionPosts.map(post=>sample(post,seconds))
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

        # Rotate each assembly back into the approach frame. Brackets must stay
        # short and identical, with the walking lenses ending above head height.
        page.evaluate("""() => {
            let reference
            for(const {x,y,vertical,heads} of junctionPosts) {
                for(const path of [...footways,...streetLanes.slice(2)]) {
                    if(Math.abs((path.vertical?x:y)-path.fixed)<pathWidth/2+.18)
                        throw Error('Post in a pavement or cycling strip')
                }
                const side=Math.sign(vertical?y-crossroads.y:x-crossroads.x)
                if(heads.length!==3||!heads.some(h=>!h.walk&&h.dir===side&&h.vertical===vertical))
                    throw Error('Missing approach signal')
                const layout=heads.map(h=>{
                    const [a,b]=unproject(h.u,h.v)
                    if(Math.hypot(a,b)>.3||signalTop*unit-2*h.half-4<(h.walk?95:80)||signalTop*unit>132)
                        throw Error('Check bracket reach or head clearance')
                    const [along,across]=vertical?[b,-a]:[a,b]
                    return [h.walk,h.vertical===vertical,side*along,side*across,h.half]
                }).sort()
                const key=JSON.stringify(layout,(_,n)=>typeof n==='number'?Math.round(1000*n):n)
                if(reference&&key!==reference) throw Error('Asymmetric signal brackets')
                reference=key
            }
        }""")

        # A visible figure lights up inside the lens. With a rear cover the
        # coloured pixels must fall beyond its rim, toward the opposite kerb.
        page.evaluate("""() => {
            const canvas=document.createElement('canvas'),original=ctx
            canvas.width=81
            canvas.height=104
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            try {
                for(const {x,y,heads} of junctionPosts) for(const t of [1,5,9]) {
                    for(const vertical of [false,true]) {
                        const axis=vertical?-1:1
                        const sign=Math.sign(vertical?crossroads.y-y:crossroads.x-x)
                        const lamp=heads.find(h=>h.walk&&h.vertical===vertical)
                        if(lamp.dir!==sign||lamp.scale!==.5) throw Error('Misplaced walking signal')
                        ctx.resetTransform()
                        ctx.clearRect(0,0,81,104)
                        ctx.setTransform(4,0,0,4,40-4*lamp.u,52-4*(lamp.v+lamp.half))
                        drawSignalHead(lamp,t,false)
                        const pixels=ctx.getImageData(0,0,81,104).data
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
