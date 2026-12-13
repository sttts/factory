"""Render the real game artwork in contact sheets, including late-game and founding-era designs."""
from pathlib import Path
import sys
from tempfile import gettempdir
from playwright.sync_api import sync_playwright

from founding import found_company


root = Path(__file__).resolve().parents[1]
sheet = """([section,period])=>{
    state.month=releaseMonth(period,11)
    const previous=ctx,canvas=document.createElement('canvas')
    const list=section==='parts'?Object.keys(departments):products.map((p,id)=>id)
    const w=148,h=130,columns=8
    canvas.width=w*columns
    canvas.height=h*Math.ceil(list.length/columns)
    const sheet=canvas.getContext('2d')
    const samples=[]
    try {
        setup(sheet)
        for(const [i,id] of list.entries()) {
            const x=i%columns*w,y=Math.floor(i/columns)*h
            rect(x,y,w,h,(i+Math.floor(i/columns))%2?'#f8eaca':'#fff7dd',null)
            ctx.fillStyle=ink
            ctx.textAlign='center'
            ctx.font='bold 13px sans-serif'
            const label=section==='parts'?departments[id][3]:id+' '+products[id][section==='raw'?'material':'name']
            ctx.fillText(label,x+w/2,y+h-9,w-8)
            const icon=section==='parts'?null:goodsSample(id,section==='raw').canvas
            if(icon) ctx.drawImage(icon,x+19,y+1,110,110)
            else local(x+w/2,y+78,()=>{ctx.scale(1.95,1.95);partBundle(id,3)})
            const pixels=icon?icon.getContext('2d').getImageData(0,0,90,90).data:sheet.getImageData(x+5,y+5,w-10,100).data
            let count=0,touch=0,hash=0
            for(let j=0;j<pixels.length;j+=4) {
                if(icon?pixels[j+3]<100:pixels[j+1]>215) continue
                hash=Math.imul(hash^pixels[j]^pixels[j+1]<<8^pixels[j+2]<<16,16777619)^(j%360)
                count++
                const p=j/4
                if(icon&&(p<90||p>=8010||p%90===0||p%90===89)) touch++
            }
            samples.push([id,count,touch,hash])
        }
    } finally {setup(previous)}
    document.getElementById('goods-sheet')?.remove()
    canvas.id='goods-sheet'
    canvas.style='position:fixed;left:0;top:0;z-index:1000000;max-width:none;max-height:none;display:block'
    document.body.append(canvas)
    return samples
}"""


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={'width': 1366, 'height': 1130}, locale='de-DE')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((root / 'dist/Factory.html').as_uri())
        found_company(page)
        page.evaluate("setSpeed(0);setHints('off');panels.replaceChildren()")
        page.wait_for_function('Object.values(assets).every(a=>a.naturalWidth)')
        for section in ['goods', 'raw', 'parts']:
            signatures = {}
            for period in [1950, 1975, 1995, 2025]:
                samples = page.evaluate(sheet, [section, period])
                if '--capture' in sys.argv:
                    page.locator('#goods-sheet').screenshot(path=Path(gettempdir()) / f'factory-{section}-{period}.png')
                faults = [(i, count, edges) for i, count, edges, _ in samples if count <= 80 or edges]
                assert not faults, (section, period, faults)
                signatures[period] = {i: value for i, _, _, value in samples}
                assert len(set(signatures[period].values())) == len(samples), (section, period, 'duplicate sprite')
            print(engine.name, len(samples), section, 'OK')
            if section == 'goods':
                changed = {i for i in signatures[1950] if signatures[1950][i] != signatures[2025][i]}
                assert set(page.evaluate('Object.keys(redesignYear).map(Number)')).union({12, 33}) <= changed, changed

        # A model change can fall inside the same year, and switching saves must restore the earlier design.
        page.evaluate("""()=>{
            const model=(y,m)=>{
                state.month=releaseMonth(y,m)
                return sampleImage(12,false)
            }
            const before=model(1974,4),after=model(1974,5)
            if(before===after||model(1974,4)!==before) throw Error('Car edition cache')
        }""")
        assert not errors, errors[:2]


with sync_playwright() as pw:
    check(pw.chromium)
    if '--all' in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
