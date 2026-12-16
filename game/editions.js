'use strict'

// Store facts instead of translated copy or pixels. The catalogue IDs survive a language change.
const printRuns=[1,100,1000]
function editionBook(legacy=false) {
  return {legacy,first:{},made:{},pages:[]}
}
// A print and its achievement may arrive in either order. The subject identifies the occasion.
function occasionId(kind,event) {
  switch(kind) {
    case 'product':return 'product:'+event.product+':'+event.qty
    case 'invention':case 'research':return 'research:'+event.tech
    case 'branch':return 'branch:'+event.site
    case 'parallel':case 'third':case 'line':return event.line?'line:'+event.line:undefined
    case 'retrofit':case 'upgrade':
      if(event.machine&&(event.stage||event.months)) return 'upgrade:'+event.machine+':'+(event.stage??event.months.length+1)
  }
}
let onEdition
function printExtra(s,kind,details) {
  if(s.trial||s.design||s.lost) return
  const page={kind,month:s.month,companyName:s.identity?.companyName??'FACTORY AG',...details}
  const id=occasionId(kind,page)
  if(id) page.eventId=id
  if(page.product!=null) page.model??=modelFor(s,page.product)
  const b=s.editions??=editionBook(true)
  b.pages.push(page)
  onEdition?.(s,page)
}

// Both packing desks and the last process in a neighbour's works hand over finished pieces.
// The winning site never changes hands retroactively when the company buys its rival.
function editionOutput(s,product,plant,model) {
  if(s.trial||s.design||s.lost) return
  const b=s.editions??=editionBook(true)
  if(!b.legacy) b.first[product]??=plant&&!plant.owned?plant.id:0
  if(plant&&!plant.owned) return
  const qty=b.made[product]=(b.made[product]||0)+1
  if(!printRuns.includes(qty)) return

  // Older saves have no lifetime production ledger. Do not replay a debut we know already happened.
  if(b.legacy&&qty===1&&(s.packingBook?.current[product]||s.packingBook?.best[product]||
    s.achievements?.product?.product===product&&s.achievements.product.time<s.time)) return
  const site=plant?.id??0
  const details={product,qty,site,world:qty===1&&b.first[product]===0,model}
  if(!product&&qty===1) details.successor=!!s.mayor?.successor
  printExtra(s,'product',details)
}

// Capture the immutable founder's operation, vintage and installation dates before another rebuild.
function printMachine(s,o) {
  const seat=s.presses.indexOf(o)
  const tool=seat<0?{type:o.type}:{founder:s.foundingProduct??0,seat}
  const months=o.retrofit?.months
  if(months) tool.machine=machineKey(o)
  printExtra(s,months?'upgrade':'machine',{...tool,age:o.age??0,site:o.worksId??0,months})
}
function printedTool(e) {
  const tool=e.type?footprint(e.type,0,0,0):{...founderEquipment({foundingProduct:e.founder},e.seat),x:0,y:0}
  tool.age=e.age
  if(e.months) tool.retrofit={stage:e.months.length+1,months:e.months}
  return tool
}

// A newly coupled line may already be operational or may wait for a construction order.
function printLine(s,line) {
  printExtra(s,'line',{product:line.product,line:line.id})
  delete line.inauguration
}
function reportAssembly(s,o) {
  if(o.inauguration) return printLine(s,o)
  if(o.buildFrom&&!o.replacement) return
  delete o.replacement
  if(s.presses.includes(o)||registeredTool(o)||devices[o.type]||o.type==='dock') return printMachine(s,o)
  const project=o===s.water?'harbour':o===s.rail?'rail':o===s.estate?'estate':o===s.perimeter?'perimeter':
    o.owned?'works':o.type
  if(!project||strokes.includes(project)||['tree','door','pane','gate'].includes(project)) return
  printExtra(s,'project',{project,level:o.level,site:o.owned?o.id:0})
}

function validateEditions(s,fail) {
  const b=s.editions
  if(b===undefined) return
  const product=id=>Number.isInteger(id)&&id>=0&&id<products.length
  const whole=n=>Number.isSafeInteger(n)&&n>=0
  const tool=type=>typeof type==='string'&&Object.hasOwn(buildables,type)
  const dict=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  if(!dict(b)||typeof b.legacy!=='boolean'||!dict(b.first)||!dict(b.made)||!Array.isArray(b.pages)) fail()
  for(const counts of [b.first,b.made]) for(const [id,n] of Object.entries(counts)) {
    if(String(+id)!==id||!product(+id)||!whole(n)) fail()
  }
  let month=0
  for(const e of b.pages) {
    if(!dict(e)||!whole(e.month)||e.month<month||e.month>s.month||!validName('companyName',e.companyName)) fail()
    month=e.month
    if(e.site!==undefined&&!whole(e.site)||e.model!==undefined&&(!product(e.product)||modelCards.get(e.model)?.product!==e.product)) fail()
    switch(e.kind) {
      case 'product':
        if(e.successor!==undefined&&typeof e.successor!=='boolean') fail()
        if(!product(e.product)||!printRuns.includes(e.qty)||!(b.made[e.product]>=e.qty)||
          e.world!==(e.qty===1&&b.first[e.product]===0)||!whole(e.site)) fail()
        break
      case 'line':
      case 'branch':
        if(!product(e.product)||e.kind==='line'&&!whole(e.line)) fail()
        break
      case 'machine':
      case 'upgrade': {
        if(!whole(e.age)||e.age>month||!(e.type?tool(e.type):product(e.founder)&&[0,1].includes(e.seat))) fail()
        if(e.kind==='machine'&&e.months!==undefined) fail()
        if(e.kind==='upgrade'&&(!Array.isArray(e.months)||e.months.at(-1)!==month||
          e.months.some(m=>!whole(m)||m>month)||!retrofitPath(s,printedTool(e))[e.months.length])) fail()
        break
      }
      case 'project':
        if(!tool(e.project)&&!['hall','rail','harbour','estate','perimeter','works'].includes(e.project)) fail()
        if(e.level!==undefined&&!whole(e.level)||e.tiles!==undefined&&!whole(e.tiles)) fail()
        if(e.project==='estate'&&!(e.level<=estateThresholds.length)||e.project==='perimeter'&&!(e.level<fences.length)) fail()
        break
      case 'research':
        if(!whole(e.tech)||!techniques[e.tech]) fail()
        break
      case 'patent':
        if(typeof e.key!=='string'||!(e.key[0]==='m'?tool(e.key.slice(1)):
          /^p\d+$/.test(e.key)?product(+e.key.slice(1)):/^t\d+$/.test(e.key)&&techniques[+e.key.slice(1)])) fail()
        if(e.author!==undefined&&typeof e.author!=='string') fail()
        break
      default: fail()
    }
  }
}
