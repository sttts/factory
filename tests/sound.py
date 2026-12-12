"""Exercise the actual Web Audio mixer, including the offline sample bank and camera tracking."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
game = root / ('index.html' if '--source' in sys.argv else 'dist/Factory.html')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE', viewport={'width': 1366, 'height': 768})
        page.set_default_timeout(8000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(game.as_uri())
        found_company(page)
        js = page.evaluate
        js("setHints('off');setSpeed(0)")
        assert js("!audio&&!audible")
        page.locator('#audio').click()
        js("async()=>{await soundReady}")
        assert js("""()=>audible&&audio.state==='running'&&soundBuffers.size===Object.keys(recordings).length&&
                     [...soundBuffers.values()].every(b=>b.duration>.12&&b.getChannelData(0).some(v=>Math.abs(v)>.1))""")

        # Keep the samples and their actual graph connected. Observe the source nodes as they start.
        js("""()=>{
            window.played=[]
            const play=playClip
            playClip=(...args)=>{
                const voice=play(...args)
                played.push(voice.name)
                return voice
            }
            window.look=(x,y,zoom=2)=>{
                const [u,v]=iso(x,y,1)
                Object.assign(camera,{u,v,zoom})
                projectCamera()
            }
            window.listenFor=name=>[...soundScene.loops.values()].some(v=>v.name===name)
            window.meter=audio.createAnalyser()
            master.connect(meter)
            state=startShift(state.identity)
            look(-3.48,8.7)
            setSpeed(1)
        }""")
        page.wait_for_function("soundScene&&listenFor('diesel')")
        page.wait_for_function("""()=>{
            const pcm=new Float32Array(meter.fftSize)
            meter.getFloatTimeDomainData(pcm)
            return pcm.some(x=>Math.abs(x)>.002)
        }""")

        # Play the first delivery through the simulation and check the receipt rather than the order.
        js("""()=>{
            for(let i=0;i<320;i++) tick(state,step/secondsPerDay)
            soundFrame(state)
            setSpeed(0)
        }""")
        assert js("state.lastReceipt>=0&&played.includes('metal')&&!played.includes('register')"), js("played")
        page.wait_for_function('!soundScene')

        # Loan proceeds and dispatch on account are not sales receipts. Two same-tick payments ring once.
        js("""()=>{
            book(state,100,'Kredit','loan')
            book(state,-4,'Versand')
            book(startShift(),19,'Andere Firma','sale')
            if(played.includes('register')) throw Error('Phantom income')
            book(state,5,'Verkauf','sale')
            book(state,15,'Verkauf','sale')
        }""")
        assert js("played.filter(n=>n==='register').length===1")

        # Sweep through a real stroke. An idle or powerless machine must not continue a loop.
        js("""()=>{
            const s=state,p=s.presses[0]
            look(2,4,.4)
            const far=soundAt(equipmentPoint(p))
            look(2,4,2)
            if(soundAt(equipmentPoint(p)).gain<far.gain*2) throw Error('Weak zoom response')
            if(soundAt([1,4]).pan>=0||soundAt([3,4]).pan<=0) throw Error('Reversed stereo')
            played.length=0
            p.state='Läuft'
            s.presses[1].state='Los fertig'
            p.phase=.20
            soundFrame(s)
            p.phase=.28
            soundFrame(s)
            soundFrame(s)
            if(!listenFor('workshop')||played.filter(n=>n==='press').length!==1) throw Error('Stroke '+played)
            p.state='Los fertig'
            soundFrame(s)
            if(soundScene.loops.has(p)) throw Error('Stopped press running')
            const saw={type:'saw',x:2,y:4,w:2,d:1,operator:4,progress:.1,status:'Läuft'}
            s.objects.push(saw)
            soundFrame(s)
            if(!listenFor('saw')) throw Error('No saw')
            saw.stopped=true
            soundFrame(s)
            if(listenFor('saw')) throw Error('Saw still running')
            s.objects.pop()
        }""")

        # A stopped car keeps its idle loop at a light. A moving car changes pitch on the same node.
        js("""()=>{
            const s=state
            look(0,17)
            const car={lane:0,p:0,speed:0}
            const trip={from:1,to:0,type:1,leg:1,offset:10,returning:false}
            s.network.traffic.cars.push(car)
            s.network.trips.push(trip)
            soundFrame(s)
            const idle=soundScene.loops.get(car)
            if(idle?.name!=='car'||soundScene.loops.get(trip)?.name!=='diesel') throw Error('Missing motors')
            const pitch=idle.target.rate
            s.time+=.1
            car.p+=.5
            soundFrame(s)
            if(soundScene.loops.get(car)!==idle||idle.target.rate<=pitch) throw Error('Engine acceleration')
            s.network.traffic.cars.pop()
            s.network.trips.pop()
            look(5.52,10.73)
            s.lift.progress=.05
            soundFrame(s)
            if(!listenFor('forklift')||soundScene.loops.has(car)) throw Error('Yard traffic')
            s.lift.progress=0
        }""")

        # Only a visible vessel can sound its horn. Test the cooldown and the arriving emergency crew.
        js("""()=>{
            if(played.includes('ship')) throw Error('Off-screen ship')
            look(...mooring)
            soundFrame(state)
            soundFrame(state)
            if(played.filter(n=>n==='ship').length!==1||!listenFor('harbor')) throw Error('Harbour '+played)
            look(9.48,12.35)
            disaster(state,'Feuer')
            state.time+=4/secondsPerDay
            soundFrame(state)
            if(!listenFor('siren')||listenFor('harbor')) throw Error('Arrival '+played)
            state.time+=2/secondsPerDay
            soundFrame(state)
            if(listenFor('siren')) throw Error('Siren still running at the scene')
            setSpeed(1)
        }""")
        page.wait_for_function('soundScene?.loops.size>0')
        js("window.dispatchEvent(new Event('blur'))")
        assert js('!soundScene&&!effects.size')
        js("window.dispatchEvent(new Event('focus'))")
        page.wait_for_function('hasControl&&soundScene')
        page.locator('#audio').click()
        assert js('!audible&&!soundScene&&!effects.size')
        assert not errors, errors[:2]
        print(engine.name, 'audio OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
