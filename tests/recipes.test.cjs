const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('each product has a single physical finishing family, two real operations and an exit',()=>{
  const results=model(`
    const ids=Object.values(finishFamilies).flatMap(f=>f.products)
    if(ids.length!==products.length||new Set(ids).size!==ids.length) throw Error('Repeated or missing product')
    if([-1,'2',products.length,NaN,null].some(id=>productionRecipe(id))) throw Error('Implicit recipe')
    for(const id of products.keys()) {
      const r=productionRecipe(id)
      if(!r||r.id!==id||r.tech!==productTech(id)||techProduct(r.tech)!==id) throw Error('Identity '+id)
      if(!finishFamilies[r.family].products.includes(id)||!(r.yield>0&&r.cycle>0&&r.setup>0&&r.unit)) throw Error('Equipment '+id)
      const [a,b]=r.operations
      if(a.key===b.key||a.after.length||b.after.join()!==(r.paired?'':a.key)) throw Error('Sequence '+id)
      for(const [i,o] of r.operations.entries()) {
        if(o.station!==i||o.family!==r.family||!o.key||!(o.labour>0&&o.cycle>0&&o.yield>0)) throw Error('Missing local work '+id)
      }
      if(!r.inputs.length||r.inputs.filter(i=>i.raw).length!==1) throw Error('Material '+id)
      if(!r.hazards.volume||r.hazards.smoke!==Number(!!products[id].exhaust)) throw Error('Emission '+id)
    }
    const route=key=>productionRecipes.filter(r=>r.delivery===key).map(r=>r.id).join(',')
    ;[products.length,ids.length,route('rail'),route('launch'),route('flight'),route('heavy'),
      productionRecipes.filter(r=>r.paired).map(r=>r.id).join(','),...Object.values(finishFamilies).map(f=>f.products.length)]
  `)
  assert.deepEqual([...results],[62,62,'35','14,32,44,59','13,36,60','50','0,2',2,10,14,11,1,2,4,6,5,3,4])
})

test('machine, component and research indexes describe different, reachable paths in both directions',()=>{
  const checks=model(`
    const s=startShift()
    s.skills=[...products.keys()]
    s.network.upgrades=techniques.flatMap((_,i)=>techProduct(i)===null?[i]:[])
    let slots=0
    for(const [tech,uses] of technologyUses.entries()) {
      if(uses.products.some(id=>productTech(id)!==tech)||uses.next.some(next=>!requirements(next).includes(tech))) throw Error('Tech '+tech)
      for(const parent of requirements(tech)) if(!technologyUses[parent].next.includes(tech)) throw Error('Next '+tech)
    }
    for(const [type,goods] of Object.entries(machineProducts)) {
      if(!goods.length||!buildables[type]||!technologyUses[departments[type][2]].machines.includes(type)) throw Error('No machine '+type)
      if(goods.some(id=>!toolChains[id].includes(type))) throw Error('False application '+type)
      const fit=footprint(type,1,1,0)
      s.money=fit.cost
      if(buildingIssue(s,fit)||!workSpots(mapOf(s),fit,new Set()).length) throw Error('Unusable '+type)
    }
    for(const r of productionRecipes) {
      if(!technologyUses[r.tech].products.includes(r.id)||!hasTech(s,r.tech)) throw Error('Research '+r.id)
      if(!standardTechnology({...s,month:12*100},r.tech)) throw Error('Never public '+r.id)
      if(r.requirements.join()!==requirements(r.tech).join()) throw Error('Knowledge '+r.id)
      for(const next of r.uses) if(!productionRecipe(next).components.includes(r.id)) throw Error('Customer '+r.id)
      for(const input of r.inputs) {
        slots++
        if(!(input.qty>0&&input.unit&&input.alternatives.length)) throw Error('Quantity '+r.id)
        const kinds=new Set(input.alternatives.map(a=>a.kind))
        if(!kinds.has(input.raw?'stock':'purchase')) throw Error('Unavailable input '+r.id)
        if(kinds.has('purchase')&&input.raw) throw Error('Double supply '+r.id)
        if(input.product!==null) {
          if(!kinds.has('kit')||input.product===r.id||!r.components.includes(input.product)) throw Error('Wrong kit '+r.id)
          if(!productionRecipe(input.product).uses.includes(r.id)) throw Error('Missing use '+r.id)
        }
        for(const a of input.alternatives) {
          if(a.kind!=='parts') continue
          for(const type of a.machines) {
            if(!machineProducts[type].includes(r.id)||!hasTech(s,departments[type][2])) throw Error('Tool '+type)
            if(techniques[departments[type][2]][1]>techniques[r.tech][1]) throw Error('Too early '+r.id)
          }
        }
      }
    }
    ;[slots,partLists.flat().length+products.length-Object.keys(rawSlots).length,Object.keys(machineProducts).length]
  `)
  assert.equal(checks[0],checks[1])
  assert.equal(checks[2],31)
})

test('raw alternatives are exclusive and purchased modules do not substitute unrelated merchandise',()=>{
  const values=model(`
    for(const [id,type] of Object.entries(rawSlots)) {
      const raw=productionRecipe(+id).inputs.filter(i=>i.raw)
      if(raw.length!==1||raw[0].type!==type||!raw[0].replacesRaw||raw[0].alternatives.length!==3) throw Error('Duplicate '+id)
    }
    for(const id of [37,38,41,50,53,54,57,58,59,60]) {
      if(!partLists[id].includes('wire')||ingredients[id].includes(21)) throw Error('Combustion engine at '+id)
    }
    const mill=productionRecipe(41).inputs.find(i=>i.type==='mill')
    ;[ingredients[38].includes(19),partLists[24].join(),partLists[40].join(),
      mill.alternatives.some(a=>a.kind==='purchase'),partLists[56].includes('print'),
      departments.auto[0],techniques[departments.auto[2]][1],
      productionRecipe(10).inputs[0].product,productionRecipe(24).inputs.length]
  `)
  assert.deepEqual([...values],[false,'plane,stamp','circuit,stamp',true,false,'Karosseriebau',1956,9,3])
})

test('every upstream branch contributes once to a complete kit, including shared blanks',()=>{
  const counts=model(`
    for(const r of productionRecipes) {
      if(r.workshop!==worksRecipes[r.id]) throw Error('Different works '+r.id)
      const {stages,kit,duration}=r.workshop
      const demand=partLists[r.id].flatMap(machineChain)
      if(duration<=0||kit.some((i,index)=>stages[i]?.type!==partLists[r.id][index])) throw Error('Invalid kit '+r.id)
      for(const [i,stage] of stages.entries()) {
        if(stage.input>=i||stage.count!==demand.filter(k=>k===stage.type).length||stage.count<=0) throw Error('Overdraw '+r.id)
      }
    }
    ;[worksRecipes[12].stages.find(o=>o.type==='steel').count,worksRecipes[46].stages.find(o=>o.type==='circuit').count]
  `)
  assert.deepEqual([...counts],[2,2])
})

test('all branch routes use their listed tools, charge once and finish one kit at the quoted rate',()=>{
  const counts=model(`
    const s=startShift()
    s.money=100000
    let made=0
    for(const {id,workshop} of productionRecipes) {
      const site=branchSpec(105,id)
      const p=Object.assign(newPlant(105,site),{product:id,owned:true})
      s.network.branches=[p]
      const cost=Math.round(partLists[id].reduce((sum,type)=>sum+materialRate(type),0)*100)/100
      const paid=s.money
      const interval=MONTH/site.lot
      runWorkshop(s,p,site,interval*.75)
      if(!p.started||p.finished||!stagedWorkshop(p)||p.shop.tools.length!==workshop.stages.length) throw Error('Setup '+id)
      validateShop(p,()=>{throw Error('Incorrect intermediate stock '+id)})
      runWorkshop(s,p,site,interval*.25)
      if(p.started||p.finished!==1||p.stock[id]!==site.lot-1||Math.abs(paid-s.money-cost)>.0001) throw Error('Kit '+id)
      validateShop(p,()=>{throw Error('Remaining parts '+id)})
      made+=p.produced
    }
    made
  `)
  assert.equal(counts,62)
})

test('a wardrobe branch waits for its own hardware after reload and finishes without paying twice',()=>{
  const result=model(`
    const s=startShift()
    s.money=100000
    s.skills.push(9,10,23,24)
    if(!bidForLand(s,105)||!buildBranch(s,105,24)) throw Error('Branch')
    s.month=2
    s.time=2*MONTH
    advanceNetwork(s,step)
    const p=plantAt(s,105),site=siteFor(p)
    s.available[24]=1
    plantShop(p).tools.find(t=>t.type==='stamp').paused=true
    runWorkshop(s,p,site,MONTH)
    const copy=deserialize(serialize(s)),q=plantAt(copy,105)
    runWorkshop(copy,q,site,MONTH)
    if(q.finished||!q.started||q.shop.tools.find(t=>t.type==='plane').stock!==1) throw Error('Missing hinge')
    q.shop.tools.find(t=>t.type==='stamp').paused=false
    runWorkshop(copy,q,site,MONTH)
    ;[p.finished,q.finished,q.started,copy.available[24],copy.money===s.money]
  `)
  assert.deepEqual([...result],[0,1,false,0,true])
})

test('a prepaid old workshop keeps its partial operations, pause switches and one output after conversion',()=>{
  const count=model(`
    let resumed=0
    for(const [key,parts] of Object.entries(legacySlots)) {
      const id=Number(key),old=preparationStages([...new Set(parts.flatMap(machineChain))],parts)
      for(const amount of [.1,.5,.95]) {
        const tools=old.stages.map(({type})=>({type,progress:0,stock:0,paused:false}))
        const p={id:105,product:id,started:true,work:0,shop:{tools,assembly:0}}
        processKit(p,old,amount)
        const assembly=p.shop.assembly
        tools.at(-1).paused=true
        convertWorkshopTools(p.shop,id)
        if(!p.shop.tools.some(t=>t.paused)||p.shop.assembly!==assembly||!p.shop.tools.some(t=>t.progress>0)) throw Error('Lost work '+id)
        validateShop(p,()=>{throw Error('Invalid conversion '+id)})
        for(const t of p.shop.tools) t.paused=false
        if(processKit(p,worksRecipes[id],1)===undefined||p.shop.tools.some(t=>t.stock||t.progress)) throw Error('Partial kit '+id)
        resumed++
      }
    }
    resumed
  `)
  assert.equal(count,12)
})
