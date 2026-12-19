"""Check both freight sprites in motion, with cargo and on the empty return."""
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

from founding import acknowledge_party, found_company


game = Path(__file__).resolve().parents[1] / 'dist/Factory.html'


def check_loading(page):
    # Keep the pointer over the loading bay while the quantities change under it.
    point = page.evaluate("""()=>{
        state=startShift(state.identity)
        const {x,y}=shippingPosition(state),[u,v]=iso(x,y)
        Object.assign(camera,{u,v:v-35,zoom:1.5})
        render(state)
        return {x:camera.width/2,y:camera.height/2}
    }""")
    page.locator('#world').hover(position=point)
    tip = page.locator('#tip')
    expect(tip).to_contain_text('0 von 24 Blechdosen verladen.')
    page.evaluate('state.delivered=24;holidayDelivery(state);render(state);updateUI(true)')
    acknowledge_party(page)
    page.locator('#world').hover(position=point)
    expect(tip).to_contain_text('24 von 24 Blechdosen verladen.')
    page.evaluate('state.time+=3;render(state);updateUI(true)')
    expect(tip).to_contain_text('0 von 96 Blechdosen verladen.')
    page.evaluate('state.delivered=36;render(state);updateUI(true)')
    expect(tip).to_contain_text('12 von 96 Blechdosen verladen.')

    # The outgoing lorry keeps its own completed lot even after the job has been cleared.
    page.evaluate('state.delivered=120;completeShipment(state);render(state);updateUI(true)')

    # This delivery can also win market leadership. Return to the same truck after the toast.
    acknowledge_party(page)
    page.locator('#world').hover(position=point)
    expect(tip).to_be_visible()
    expect(tip).to_contain_text('96 von 96 Blechdosen verladen.')
    page.evaluate('state.time+=3;render(state);updateUI(true)')
    expect(tip).to_be_visible()
    expect(tip).to_contain_text('Kein Auftrag')

    # A missed December pickup leaves the entire order for one truck.
    page.evaluate('state=startShift(state.identity);state.month=2;holidayDelivery(state);render(state);updateUI(true)')
    expect(tip).to_contain_text('0 von 120 Blechdosen verladen.')
    page.evaluate('state.delivered=120;completeShipment(state);render(state);updateUI(true)')
    acknowledge_party(page)
    page.locator('#world').hover(position=point)
    expect(tip).to_contain_text('120 von 120 Blechdosen verladen.')

    # At the side gate use the same loading stage as the painted cargo.
    page.evaluate("""()=>{
        state.freight=[{line:2,customer:'Großhandel',product:1,qty:24,elapsed:4.5}]
        const {x,y}=pickupPosition(state),[u,v]=iso(x,y)
        Object.assign(camera,{u,v:v-35})
        render(state)
        updateUI(true)
    }""")
    expect(tip).to_contain_text('Linie 2 · Großhandel')
    expect(tip).to_contain_text('12 von 24 Werkzeugkästen verladen.')


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE')
        page.goto(game.as_uri())
        found_company(page)
        page.evaluate("setSpeed(0);setHints('off')")
        page.wait_for_function('Object.values(assets).every(img=>img.naturalWidth)')

        # Isolate the actual sprites so a different label or shadow cannot pass as a change of cargo.
        page.evaluate("""() => {
            const original=ctx,canvas=document.createElement('canvas')
            canvas.width=canvas.height=400
            const isolated=canvas.cloneNode().getContext('2d',{willReadFrequently:true})
            setup(canvas.getContext('2d',{willReadFrequently:true}))
            const paint=ctx.drawImage.bind(ctx)
            // Both roads in both directions, plus the two intermediate headings at the northern gates.
            const winter={type:0,departure:releaseMonth(1989,12)}
            if(freightFrame(winter,{vx:1},1990)!==fleetSheets[0].front) throw Error('Truck changed mid-trip')
            const views=[[1,0,0,.3],[1,0,1,6],[1,0,2,.3],[0,1,1,6],[0,1,1,.25],[0,1,1,-.8]]
            for(const modern of [false,true]) for(const zoom of [.65,1.8]) for(const type of [0,1]) {
                state.month=modern?releaseMonth(1990):0
                camera.zoom=zoom
                projectCamera()
                const frames=[],sheet=(modern?cabOverSheets:fleetSheets)[type]
                let matrix,crop,sprite,lots
                ctx.drawImage=(img,...args)=>{
                    paint(img,...args)

                    // The freight overlay is its own cached image. Count it independently of the chassis.
                    if(img===layers.get('stock-0')) {
                        lots++
                        return
                    }
                    sprite=img
                    matrix=ctx.getTransform()
                    crop=args
                    isolated.setTransform(matrix)
                    isolated.drawImage(img,...args)
                }
                for(const returning of [false,true]) for(const [a,b,leg,offset] of views) {
                    const [from,to]=returning?[b,a]:[a,b]
                    const trip={from,to,type,leg,returning,offset,material:0,qty:vehicles[type].lot,wait:0}
                    if(offset<0) trip.offset+=tripPose(trip).length
                    const pose=tripPose(trip),[u,v]=iso(pose.x,pose.y)
                    const scale=camera.scale
                    ctx.resetTransform()
                    ctx.clearRect(0,0,400,400)
                    ctx.setTransform(scale,0,0,scale,200-scale*u,240-scale*v)
                    hits.length=0
                    isolated.resetTransform()
                    isolated.clearRect(0,0,400,400)
                    lots=0
                    sprite=null
                    freightCar(state,trip,pose)
                    const detail=JSON.stringify({modern,type,zoom,returning,pose})
                    if(lots!==(returning?0:type+1)) throw Error('Wrong load '+detail)

                    // Compare the painted wheelbase to a real step on the same road, independent of zoom.
                    const next={...trip}
                    drive(state,next,.15)
                    const moved=tripPose(next),[p,q]=iso(moved.x,moved.y)
                    if(leg===1&&offset<1) {
                        const side=offset>0
                        const parallel=side?p<u&&Math.abs(q-v)<.001:q<v&&Math.abs(p-u)<.001
                        if(!parallel||sprite!==(modern?assets.frontlenker:assets.abbiegen)||(crop[2]>crop[3])!==side)
                            throw Error('Wrong turning direction '+detail)
                    } else {
                        const rear=q<v
                        const frame=rear?sheet.rear:sheet.front
                        if(modern) {
                            if(sprite!==assets.frontlenker||crop[4]!==frame.crop[0]||crop[5]!==frame.crop[1])
                                throw Error('Wrong cab-over view '+detail)
                        } else if(sprite!==assets[sheet.name]||(crop[0]>0)!==rear||(crop[1]>0)!==returning)
                            throw Error('Wrong view '+detail)
                        const [left,right]=frame.axles.map(([x,y])=>matrix.transformPoint({x,y}))
                        const slope=(right.y-left.y)/(right.x-left.x)
                        if(Math.abs(Math.abs(slope)-1/Math.sqrt(3))>.00001||Math.abs(slope*(p-u)-(q-v))>.001)
                            throw Error('Wheelbase not parallel to travel '+detail)
                        const transverse=(matrix.b-frame.cross*matrix.d)/matrix.a
                        if(Math.abs(slope+transverse)>.00001||matrix.c!==0)
                            throw Error('Non-isometric body '+detail)
                    }

                    // Cab-over loads are separate objects painted directly onto the empty bed.
                    const pixels=(modern?ctx:isolated).getImageData(0,0,400,400).data
                    if(!hits.some(h=>h.id==='fleet'&&u>=h.u&&u<=h.u+h.w&&v-20>=h.v&&v-20<=h.v+h.h))
                        throw Error('Unclickable vehicle '+detail)
                    let opaque=0
                    for(let i=3;i<pixels.length;i+=4) if(pixels[i]>150) opaque++
                    if(opaque<1500*scale*scale) throw Error('Empty freight frame '+detail)
                    for(const frame of frames) {
                        let differences=0
                        for(let i=0;i<pixels.length;i+=4) {
                            if(Math.abs(pixels[i]-frame[i])+Math.abs(pixels[i+1]-frame[i+1])>50) differences++
                        }
                        if(differences<opaque*.03) throw Error('Duplicate freight frame '+detail)
                    }
                    frames.push(pixels)
                }
            }
            setup(original)
        }""")

        check_loading(page)

        # A real click at the projected centre of the moving vehicle must open the fleet panel.
        point = page.evaluate("""() => {
            state=startShift(state.identity)
            plantAt(state,1).owned=true
            dispatchTrip(state,1,0,0,1)
            const trip=state.network.trips[0]
            Object.assign(trip,{leg:1,offset:6,wait:0})
            const {x,y}=tripPose(trip),[u,v]=iso(x,y)
            Object.assign(camera,{u,v:v-20,zoom:1.5})
            render(state)
            return {x:camera.width/2,y:camera.height/2}
        }""")
        page.locator('#world').click(position=point)
        page.locator('#win-fleet').wait_for(timeout=4000)
        print(engine.name, '96 freight views, wheel alignment and fleet click OK')


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
