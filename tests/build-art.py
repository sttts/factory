"""Exercise the actual construction palette across eras and check the canvas edges for clipping."""
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright

from founding import found_company


game = Path(__file__).resolve().parents[1] / "dist/Factory.html"


def check(engine):
    with engine.launch() as browser:
        page = browser.new_page(viewport={"width": 1312, "height": 1250}, locale="de-DE")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(game.as_uri())
        found_company(page)
        page.wait_for_function("Object.values(assets).every(a=>a.naturalWidth)")
        page.evaluate("""()=>{
            setSpeed(0)
            setHints('off')
            const palette=document.createElement('div')
            palette.id='build-sheet'
            palette.style='position:fixed;left:0;top:0;display:grid;grid-template-columns:repeat(8,160px);gap:2px;'+
                'z-index:20000;background:#d6cbaa;text-align:center'
            palette.innerHTML=Object.keys(buildables).map(type=>
                '<div data-plan="'+type+'" style="background:#fff4d8"><canvas style="display:block"></canvas>'+
                '<b style="font:bold 12px sans-serif;line-height:20px">'+buildables[type][0]+'</b></div>'
            ).join('')
            document.body.append(palette)
        }""")

        # Each item must fit the actual source canvas used by the UI, including the corners of tall racks.
        for year in (1950, 1974, 1992, 2015):
            result = page.evaluate("""year=>{
                const palette=document.getElementById('build-sheet')
                state.month=releaseMonth(year,11)
                drawBuildSamples(palette,state)
                const views=new Set(),cropped=[]
                for(const canvas of palette.querySelectorAll('canvas')) {
                    const {width:w,height:h}=canvas
                    const data=canvas.getContext('2d').getImageData(0,0,w,h).data
                    const tag=canvas.parentElement.dataset.plan
                    for(let p=0;p<w*h;p++) {
                        if(data[4*p+3]<120) continue
                        if(p<w||p>=w*(h-1)||p%w===0||p%w===w-1) {
                            cropped.push(tag)
                            break
                        }
                    }
                    const signature=canvas.toDataURL()
                    if(views.has(signature)) throw Error('Repeated construction preview: '+tag)
                    views.add(signature)
                }
                return {count:views.size,cropped}
            }""", year)
            if "--capture" in sys.argv:
                page.locator("#build-sheet").screenshot(path=Path(gettempdir()) / f"factory-build-{year}.png")
            assert not result["cropped"], (year, result)
        assert not errors, errors[:2]
        print(engine.name, result["count"], "construction previews across four eras OK")


with sync_playwright() as pw:
    check(pw.chromium)
    if "--all" in sys.argv:
        check(pw.webkit)
        check(pw.firefox)
