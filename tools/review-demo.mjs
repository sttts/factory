// Run after pack.mjs. Only this separate offline preview gets a sample firm and temporary storage.
import {readFileSync,writeFileSync} from 'node:fs'
import {cornerDetour} from '../tests/model.cjs'

const folder=new URL('../dist/',import.meta.url)
const html=readFileSync(new URL('Factory.html',folder),'utf8')
const memory=`<script>
class DemoStorage {
  getItem(key) {return this[key]??null}
  setItem(key,value) {this[key]=String(value)}
  removeItem(key) {delete this[key]}
}
const localStorage=new DemoStorage(),sessionStorage=new DemoStorage()
localStorage.setItem('factory-language','de')
</script>`
// The ordinary simulation produces this backlog. No figures or historical outcomes are seeded.
const demo=`<script>
{
const sample=startShift({companyName:'Froschwerke',directorName:'Greta Dorn'},1,22)

// Use the same congested corner as the model checks, even when the starter layout changes.
${cornerDetour}
cornerDetour(sample)
for(let i=0;i<60*109;i++) tick(sample,step/secondsPerDay)
const sampleId=crypto.randomUUID().replaceAll('-','')
const sampleGame={state:sample,session:{...startingView,speed:0}}
const sampleSave=serialize(sample,sampleGame.session)
storeResume(sampleId,sampleSave)
enterSlot(sampleId,{game:sampleGame,resume:sampleSave,protectedSlot:null,warning:''})
function firstLook() {
  if(!hasControl||!Object.values(assets).every(a=>a.complete)) return requestAnimationFrame(firstLook)
  setHints('off')
  const tab=location.hash.slice(1)
  if(tab==='machine') {
    openPanel('press1')
    return changeFloorPeriod(state,panels.lastElementChild,'month')
  }
  openPanel('production')
  turnDesk(state,panels.lastElementChild,Object.hasOwn(boardLabels,tab)?tab:'summary')
}
requestAnimationFrame(firstLook)
}
</script>`
writeFileSync(new URL('Werkblick.html',folder),html.replace('<body>',()=>'<body>'+memory).replace('</body>',()=>demo+'</body>'))
