"""Exercise the actual Web Audio mixer, including the offline sample bank and camera tracking."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

from founding import found_company, toggle_audio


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
        toggle_audio(page)
        page.wait_for_function("audible&&audio.state==='running'")

        # A drag starts at the arrow and continues on the revealed slider without a second click.
        arrow = page.locator('#volumeButton')
        anchor = arrow.bounding_box()
        x, y = anchor['x'] + anchor['width'] / 2, anchor['y'] + anchor['height'] / 2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x - 9, y)
        slider = page.locator('#soundVolume')
        assert slider.is_hidden()
        page.mouse.move(x, y + 9)
        slider.wait_for()
        group = page.locator('#soundButton').locator('..').bounding_box()
        menu = page.locator('#volumeMenu').bounding_box()
        assert abs(group['x'] + group['width'] / 2 - menu['x'] - menu['width'] / 2) < 1
        assert menu['y'] > group['y'] + group['height']
        track = slider.bounding_box()
        assert track['height'] > track['width']
        page.mouse.move(track['x'] + track['width'] / 2, round(track['y'] + track['height'] * .57))
        page.mouse.up()
        assert slider.input_value() == '43'
        slider.press('ArrowUp')
        assert slider.input_value() == '44'
        slider.press('ArrowDown')
        assert slider.input_value() == '43'
        page.wait_for_function('Math.abs(masterVolume.gain.value-.43)<.01')
        page.keyboard.press('Escape')
        assert slider.is_hidden()
        assert page.locator('#soundButton [data-wave="2"]').is_visible()
        assert page.locator('#soundButton [data-wave="3"]').is_hidden()

        # Keyboard navigation can open a modal while the header's slider is still visible.
        arrow.click()
        page.locator('#gameMenu').focus()
        page.keyboard.press('Enter')
        assert page.locator('#games').is_visible() and js('volumeMenu.hidden')
        page.keyboard.press('Escape')
        assert page.locator('#games').is_hidden()

        # The menu and the mixer must remember the choice independently of the company save.
        page.reload()
        page.wait_for_function("hasControl")
        assert js("audible && soundVolume===43 && document.querySelector('#audio').getAttribute('aria-pressed')==='true'")
        js("async()=>{if(audio?.state==='running') await audio.suspend()}")
        page.locator('#gameMenu').click()
        assert page.locator('#audio span').inner_text() == 'Ton an'
        page.locator('#audio').click(delay=650)
        assert page.locator('#games #soundVolume').is_visible() and slider.input_value() == '43'
        assert js("audible && soundVolume===43")
        page.keyboard.press('Escape')
        assert slider.is_hidden() and page.locator('#games').is_visible()
        page.locator('#leaveGames').click()
        js("async()=>{await soundReady}")
        page.wait_for_function("audio.state==='running'")
        assert js("""()=>{
            const names=[...Object.keys(recordings),'reverse','forkHorn','knock','stamp']
            return audible&&audio.state==='running'&&soundBuffers.size===names.length&&names.every(k=>soundBuffers.has(k))&&
              [...soundBuffers.values()].every(b=>b.duration>.12&&b.getChannelData(0).some(v=>Math.abs(v)>.1))
        }""")

        # The stamp lifts and lands once, followed by a quiet tail at any device sample rate.
        assert js("""()=>{
            const b=soundBuffers.get('stamp'),pcm=b.getChannelData(0)
            const peak=(a,z)=>pcm.subarray(a*b.sampleRate,z*b.sampleRate).reduce((p,v)=>Math.max(p,Math.abs(v)),0)
            return Math.abs(b.duration-.55)<.001&&peak(0,.04)>.30&&peak(.1,.129)<.09&&peak(.129,.16)>.4&&
                peak(.4,.55)<.01&&peak(0,.55)<.55
        }""")

        # Keep the samples and their actual graph connected. Observe the source nodes as they start.
        js("""()=>{
            window.played=[]
            const play=playClip
            playClip=(...args)=>{
                const voice=play(...args)
                played.push(voice.name)
                return voice
            }

            // A late customer order and a supply failure can arrive on the same frame.
            stampSound()
            stampSound()
            const stamps=[...effects].filter(v=>v.name==='stamp')
            if(stamps.length!==1||stamps[0].world||stamps[0].source.loop) throw Error('Expected one desk stamp')

            openPanel('paper')
            if(played.filter(n=>n==='paper').length!==2) throw Error('Newspaper did not unfold')
            lastCue.delete('paper')
            readPaper(issue+1)
            readPaper(issue)
            if(played.filter(n=>n==='paper').length!==3) throw Error('Expected one page turn')
            panels.replaceChildren()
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

        # Fast-forward can trigger a press stroke on delivery. Let it fade before testing the next stroke.
        page.wait_for_function('!soundScene&&!effects.size')
        js('stampSound()')
        assert js("played.filter(n=>n==='stamp').length===2")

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

        # Backing alarms follow displacement. A stationary truck, a held gate and a forward
        # trip with an empty load all need to be quiet. Repainting must not restart the pulse.
        js("""()=>{
            const s=startShift(state.identity),signal=soundBuffers.get('reverse')
            const pcm=signal.getChannelData(0)
            if(signal.duration<.7||signal.duration>1||!pcm.slice(0,signal.sampleRate*.05).some(x=>Math.abs(x)>.3)
               ||pcm.slice(signal.sampleRate*.4).some(x=>x)) throw Error('Warning cadence')
            const check=(name,expected)=>{
                soundFrame(s)
                const voice=soundScene.loops.get('reverse:'+name)
                if(!!voice!==expected) throw Error(name+' should be '+(expected?'beeping':'quiet'))
                if(voice&&(!voice.source.loop||voice.source.buffer!==signal)) throw Error('Wrong alarm source')
                return voice
            }
            const stepSound=(name,expected)=>{
                s.time+=.1/secondsPerDay
                return check(name,expected)
            }
            s.purchase=null
            look(7,10.73)
            check('lift',false)
            s.lift.progress=.12
            const first=stepSound('lift',true)
            if(first!==check('lift',true)) throw Error('Repaint restarted alarm')
            stepSound('lift',false)
            s.lift.progress=.23
            stepSound('lift',true)
            s.lift.progress=.25
            look(-70,4)
            stepSound('lift',false)
            look(8,10.73)
            s.lift.progress=.65
            soundFrame(s)
            s.lift.progress=.7
            stepSound('lift',false)

            // Put the loading ramp beyond the pallet shelf. Now the loaded leg is backwards.
            s.lift.dock=11
            s.lift.load=6
            look(11,10.73)
            soundFrame(s)
            s.lift.progress=.8
            stepSound('lift',true)
            s.lift.progress=s.lift.load=0
            delete s.lift.dock
            check('lift',false)

            // A crosswise reverse move has no X displacement. Stopping must silence the alarm.
            const heading=Math.PI/2
            s.lift.route={start:0,points:[[8,10,heading,0,0],[8,11,heading,1,1]]}
            s.lift.progress=.1
            look(8,10)
            soundFrame(s)
            s.lift.progress=.2
            stepSound('lift',true)
            s.lift.blocked=true
            stepSound('lift',false)
            if(played.includes('forkHorn')) throw Error('Honked at a brief delay')
            s.time+=3/secondsPerDay
            soundFrame(s)
            soundFrame(s)
            if(played.filter(n=>n==='forkHorn').length!==1) throw Error('Forklift horn must be throttled')
            delete s.lift.route
            delete s.lift.blocked
            s.lift.progress=0

            s.purchase={arrives:s.time+2.4/secondsPerDay,product:0,vendor:0}
            look(-3.48,10)
            soundFrame(s)
            stepSound('inbound',true)
            s.purchase.arrives+=.1/secondsPerDay
            stepSound('inbound',false)
            s.time=s.purchase.arrives-1/secondsPerDay
            check('inbound',false)
            s.purchase=null
            s.lastShipment=s.time-1/secondsPerDay
            look(3,14)
            soundFrame(s)
            stepSound('outbound',false)
            s.time=s.lastShipment+4/secondsPerDay
            soundFrame(s)
            stepSound('outbound',true)
            s.time=s.lastShipment+5/secondsPerDay
            check('outbound',false)

            look(...sideGate)
            s.freight=[{elapsed:1}]
            soundFrame(s)
            s.freight[0].elapsed=2
            stepSound('pickup',true)
            s.freight[0].elapsed=4
            stepSound('pickup',false)
            s.freight[0].elapsed=7
            stepSound('pickup',false)
            s.freight=[]

            look(railStop,railY)
            const train={cars:1,elapsed:railRun-1,unloaded:0}
            s.rail={train}
            soundFrame(s)
            train.elapsed=railRun
            stepSound('train',false)
            train.elapsed=railDuration(train)-railRun+1
            stepSound('train',true)
            delete s.rail

            look(10,12)
            s.rescue={start:s.time-13.9/secondsPerDay}
            check('rescue',false)
            s.time+=.4/secondsPerDay
            check('rescue',true)
            if(listenFor('siren')) throw Error('Siren on return')
            delete s.rescue
            if(!beginVisit(s,1,'buy')) throw Error('No appointment')
            const v=s.visit
            v.stage='back'
            v.elapsed=v.trip.toDoor+.04
            const pose=visitWhere(s)
            look(pose.x,pose.y)
            soundFrame(s)
            v.elapsed+=.1
            stepSound('visit',true)
            v.waiting=true
            stepSound('visit',false)
            delete v.waiting
            v.elapsed=v.trip.toDoor+v.trip.road/2
            stepSound('visit',false)
            stopScene()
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
        toggle_audio(page)
        js("lastCue.delete('stamp');stampSound()")
        assert js("!audible&&!soundScene&&!effects.size&&!lastCue.has('stamp')")

        # A muted reload must neither allocate an audio context nor start playback on input.
        page.reload()
        page.wait_for_function("hasControl")
        page.locator('#gameMenu').click()
        assert page.locator('#audio').get_attribute('aria-pressed') == 'false'
        assert page.locator('#audio span').inner_text() == 'Ton aus'
        assert js('!audio&&!audible&&!soundBuffers.size')
        page.locator('#leaveGames').click()
        page.locator('#soundButton').click()
        page.wait_for_function("audible && soundVolume===43 && Math.abs(masterVolume.gain.value-.43)<.01")
        assert not errors, errors[:2]
        print(engine.name, 'audio OK', flush=True)


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
