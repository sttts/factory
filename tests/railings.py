"""Sample both handrails in the game's own office renderer, with glass, people and fascia present."""
import base64
from pathlib import Path
import sys
from tempfile import gettempdir

from playwright.sync_api import sync_playwright
from founding import found_company


root = Path(__file__).resolve().parents[1]


def verify(engine):
    with engine.launch() as browser:
        page = browser.new_page(locale='de-DE')
        page.goto((root / 'dist/Factory.html').as_uri())
        found_company(page)
        page.evaluate("setSpeed(0);setHints('off');panels.replaceChildren()")
        capture = '--capture' in sys.argv and engine.name == 'chromium'
        for period in (1950, 1974, 1994, 2025):
            result = page.evaluate("""([yearNumber,capture])=>{
                const s=startShift(state.identity),{flight,landing,steps,level}=officePlan
                const image=document.createElement('canvas'),original=ctx
                s.month=Math.max(0,releaseMonth(yearNumber))
                s.time=s.month*MONTH+8
                image.width=1140
                image.height=1260
                const g=image.getContext('2d',{willReadFrequently:true})
                const draw=()=>{
                    g.setTransform(3,0,0,3,570,648)
                    g.fillStyle='#dedad0'
                    g.fillRect(-190,-216,380,420)
                    setup(g)
                    try {office(0,yearNumber>=1990?8:0,yearNumber,s)}
                    finally {setup(original)}
                }

                // At three render pixels per unit the centre must be solid along the full slope.
                const read=offset=>{
                    const x=flight+offset
                    const start=iso(x,landing,level+.58)
                    const [,y,z]=stairPoint(steps)
                    const end=iso(x,y,z+.68)
                    const pixels=g.getImageData(0,0,image.width,image.height).data
                    return Array.from({length:161},(_,i)=>{
                        const at=k=>Math.floor(3*(start[k]+(end[k]-start[k])*i/160))
                        const pos=((648+at(1))*image.width+570+at(0))*4
                        return [...pixels.slice(pos,pos+3)]
                    })
                }
                const changes=(line,reference)=>line.filter((p,i)=>p.some((c,j)=>Math.abs(c-reference[i][j])>12)).length
                const gaps=line=>changes(line,line.map(()=>line[120]))
                draw()
                const back=read(.04),front=read(.96)
                const plain=capture&&image.toDataURL()
                const crossing={serial:s.workers[0].serial,phase:'climb'}
                s.briefings={current:crossing}
                let covered=0,broken=0,visitor
                for(const part of [.17,.28,.4,.52,.62,.75]) {
                    crossing.start=s.time-part*(stairDays-receptionWait)
                    draw()
                    const hidden=changes(read(.04),back)
                    if(capture&&hidden>covered) visitor=image.toDataURL()
                    covered=Math.max(covered,hidden)
                    broken=Math.max(broken,changes(read(.96),front))
                }
                return {gaps:[gaps(back),gaps(front)],covered,broken,plain,visitor}
            }""", [period, capture])
            if capture:
                for key in ('plain', 'visitor'):
                    if result.get(key):
                        dest = Path(gettempdir()) / f'factory-rail-{period}-{key}.png'
                        dest.write_bytes(base64.b64decode(result[key].split(',')[1]))
            assert result['gaps'] == [0, 0], (period, result['gaps'])
            assert result['covered'] > 0 and result['broken'] == 0, (period, result['covered'], result['broken'])
        print(engine.name, 'both handrails across four eras and six positions per ascent OK')


with sync_playwright() as pw:
    verify(pw.chromium)
    if '--all' in sys.argv:
        verify(pw.webkit)
        verify(pw.firefox)
