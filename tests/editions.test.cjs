'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a rival keeps priority even after a takeover, a raw supplier never wins, own factories share totals',()=>{
  const results=model(`
    let s=startShift({directorName:"O'Neil",companyName:'Frosch & Töchter'})
    for(let i=0;i<560;i++) tick(s,.1,false)
    const b=s.editions,tin=b.pages.find(e=>e.product===0)
    if(!tin?.world||tin.successor||!b.made[0]||b.first[9]!==4||b.made[9]) throw Error('Wrong race')
    const p=plantAt(s,4)
    p.owned=true
    p.stock[9]+=100
    runNeighbour(s,p,siteFor(p),MONTH)
    if(!b.made[9]||b.pages.at(-1).world) throw Error('Rewritten priority')
    const old=b.made[9]
    packedForRecord(s,9)
    s.identity.companyName='Neue Firma'
    s.mayor={successor:true}
    ;[b.made[9]-old,tin.companyName,tin.successor,b.first[9]]
  `)
  assert.deepEqual([...results],[1,'Frosch & Töchter',false,4])
})

test('all 62 products have separate production runs with no reprints after reload or preview',()=>{
  assert.equal(model(`
    let s=startShift()
    for(let id=0;id<products.length;id++) {
      editionOutput({...s,design:true},id)
      editionOutput({...s,trial:true},id)
      for(let j=0;j<99;j++) packedForRecord(s,id)
    }
    if(s.editions.pages.length!==products.length) throw Error('Early issue')
    s=deserialize(serialize(s))
    for(let id=0;id<products.length;id++) {
      for(let j=99;j<1001;j++) packedForRecord(s,id)
      const pages=s.editions.pages.filter(e=>e.product===id)
      if(pages.map(e=>e.qty).join()!=='1,100,1000'||!pages[0].world||pages[2].world) throw Error(id)
    }
    const saved=serialize(s)
    if(serialize(deserialize(saved))!==saved) throw Error('Changed on reload')
    const legacy=JSON.parse(saved)
    delete legacy.state.editions
    const old=deserialize(JSON.stringify(legacy))
    packedForRecord(old,1)
    if(old.editions.pages.length) throw Error('Replayed an existing product')
    const previous=startShift()
    delete previous.editions
    packedForRecord(previous,1)
    if(!previous.editions.legacy||previous.editions.pages[0].world) throw Error('Invented a world first')
    s.editions.pages.length
  `),186)
})

test('a paired construction plan only goes to press on handover, a subsequent move stays quiet',()=>{
  const pages=model(`
    let s=startShift(null,9,1)
    arrangeWorkshop(s,0)
    s.money=2000
    const q=parallelPlan(s)
    if(!orderRemodel(s,q.plan)||s.editions.pages.length) throw Error('Premature ceremony')
    s=deserialize(serialize(s))
    s.time=s.remodel.until
    finishWork(s)
    const press=lineMachine(s,s.lines[0].id)
    startAssembly(s,press,4)
    press.buildFrom=[1,3]
    holdLine(s.lines[0],s.time+4)
    s.time+=4
    finishWork(s)
    const saved=deserialize(serialize(s))
    saved.editions.pages.map(p=>p.type||p.kind).sort()
  `)
  assert.deepEqual([...pages],['bench','finish-wood','line'])
})

test('research, rebuilding a specific machine and a granted patent each get one datable portrait',()=>{
  const pages=model(`
    let s=startShift(null,0,1)
    learn(s,1)
    for(let i=0;i<800&&s.research;i++) tick(s,.1,false)
    if(!orderRetrofit(s,retrofitQuote(s,s.presses[1]).token)) throw Error('No drive')
    if(s.editions.pages.some(e=>e.kind==='upgrade'||e.kind==='patent')) throw Error('Too early')
    s=deserialize(serialize(s))
    advanceRetrofits(s,6)
    const before=serialize(s)
    s=deserialize(before)
    const e=s.editions.pages.find(e=>e.kind==='upgrade')
    if(printedTool(e).name!=='Deckelpresse'||e.months.length!==1) throw Error('Wrong machine')
    const office=patentOffice(s)
    for(const key of ['mpress','t9','p1']) office.cases[key]={created:s.month,filed:s.month}
    s.month+=patentReview-1
    patentMonth(s)
    adoptStandards(s)
    s.month++
    patentMonth(s)
    s.month+=patentTerm
    patentMonth(s)
    s.editions.pages.map(e=>e.key||e.kind).filter(k=>k!=='product')
  `)
  assert.deepEqual([...pages],['research','upgrade','p1','mpress','t9'])
})

test('invalid historic facts are rejected before reaching the typesetter',()=>{
  for(const mutation of ['b.pages[0].month=8','b.made[0]=-1','b.pages[0].product=99','b.first[0]=1','b.pages[0].model="missing"']) {
    assert.throws(()=>model(`
      const s=startShift()
      packedForRecord(s,0)
      const b=s.editions
      ${mutation}
      deserialize(serialize(s))
    `))
  }
})

const editorialFiles=['i18n','lang-editions','lang-extra-a','lang-extra-b','lang-extra-c','lang-extra-machine','lang-extra-upgrade','lang-extra-lab']
test('every language has 186 distinct dispatches plus the captions for every machine, upgrade and invention',()=>{
  const sizes=model(`
    const tools=Object.keys(buildables).filter(type=>registeredTool({type})).map(type=>({type}))
    for(const id of Object.keys(startingIndustries)) {
      const company=startShift(null,+id)
      tools.push(...company.presses)
    }
    const parts=new Set()
    for(const tool of tools) {
      if(machineStories(tool).length<3) throw Error(tool.type||tool.kind)
      for(const stage of retrofitPath(null,tool).slice(1)) {
        if(upgradeStories[stage.id].length<3) throw Error(stage.id)
        parts.add(stage.id)
      }
    }
    const dispatches=products.flatMap((p,id)=>featureCopy[id])
    const captions=[...Object.values(machineQuips).flat(),...Object.values(upgradeStories).flat(),...inventionStories,
      ...patentStories,...lineStories,...buildingStories,...Object.values(projectStories).flat()]
    const scores=Object.keys(languageNames).map(lang=>{
      setLanguage(lang)
      const copy=dispatches.map(tr),quips=captions.map(tr)
      if(!copy[0].includes('{0}')||copy.slice(1).some(text=>/[{}]/.test(text))) throw Error(lang)
      if(quips.some(text=>!text||/[{}]/.test(text))||new Set(quips).size!==quips.length) throw Error(lang)
      return new Set(copy).size
    })
    ;[parts.size,...scores]
  `,editorialFiles)
  assert.deepEqual([...sizes],[11,...Array(7).fill(186)])
})

test('all seven papers mention the milestone in the caption itself, independently of the headline',()=>{
  const words={
    de:[/erste/i,/hundert/i,/tausend/i],
    en:[/first/i,/hundred/i,/thousand/i],
    fr:[/premi/i,/cent/i,/mill/i],
    it:[/prim/i,/cent/i,/mill/i],
    es:[/prim/i,/cien|cent/i,/mil/i],
    ja:[/初|第一|第1|一号/,/百/,/千/],
    zh:[/头一|首|初|第一|第1/,/百/,/千/]
  }
  const digits=[/\b1(?!\d)/,/\b100(?!\d)/,/1[\s,.'’]?000/]
  const editions=model(`
    Object.keys(languageNames).map(lang=>{
      setLanguage(lang)
      return [lang,featureCopy.map(stories=>stories.map(tr))]
    })
  `,editorialFiles)
  for(const [lang,columns] of editions) {
    for(const [id,stories] of columns.entries()) {
      for(const [run,story] of stories.entries()) {
        const text=story.normalize('NFKC')
        assert.ok(words[lang][run].test(text)||digits[run].test(text),lang+' product '+id+' · '+story)
      }
    }
  }
})

test('machine, infrastructure and upgrade records survive removal of their subjects',()=>{
  assert.equal(model(`
    const s=startShift()
    for(const type of Object.keys(buildables)) {
      const o=footprint(type,0,0,0)
      reportAssembly(s,o)
      if(registeredTool(o)) {
        for(const step of retrofitPath(s,o).slice(1)) {
          o.retrofit={months:Array(step.stage-1).fill(s.month)}
          printMachine(s,o)
        }
      }
    }
    const old=deserialize(serialize(s))
    for(const e of old.editions.pages) if(e.kind==='upgrade') {
      const o=printedTool(e)
      if(!retrofitPath(s,o)[o.retrofit.stage-1]) throw Error(e.type)
    }
    old.editions.pages.filter(e=>e.kind==='machine').length
  `),53)
})

test('only front pages interrupt, full batches include every milestone and archives keep the original photograph',()=>{
  const results=model(`
    let s=startShift({directorName:"O'Neil",companyName:'Frosch & Töchter'})
    editionOutput(s,0,null,undefined,1010)
    editionOutput(s,9,plantAt(s,4))
    editionOutput(s,9)
    const b=s.editions
    if(b.pages[3].world||!b.pages.every(p=>frontEdition(p,0))) throw Error('Missing local premiere')
    const machine=s.presses[0]
    machine.retrofit={stage:2,months:[0]}
    printMachine(s,machine)
    machine.retrofit.months.push(1)
    delete machine.retrofit
    const offer=printExtra(s,'offering',{amount:19.8,shares:25})
    printExtra(s,'offering',{amount:25,shares:51})
    printExtra(s,'research',{tech:1})
    printExtra(s,'research',{tech:1})
    printExtra(s,'research',{tech:0})
    const after=deserialize(serialize(s)).editions.pages
    if(after[1].debut!==0||after[4].months.length!==1||after[4].benefit.nextRate!==1.15||
      !frontEdition(offer,0)||after[5].amount!==19.8) throw Error('Changed evidence')
    after.map(p=>[p.kind,p.qty||0,printedMonth(p)].join('/'))
  `)
  assert.deepEqual([...results],['product/1/0','product/100/0','product/1000/0','product/1/0','upgrade/0/0',
    'offering/0/0','research/0/0','research/0/0'])
})

test('an older article scheduled for the next morning keeps its printed date',()=>{
  assert.equal(model(`
    const s=startShift()
    editionOutput(s,0,null,undefined,100)
    s.editions.pages[1].release=1
    const page=deserialize(serialize(s)).editions.pages[1]
    !frontEdition(page,0)&&printedMonth(page)===1
  `),true)
})

test('a later plant takeover, a new product or a director change cannot rewrite a closed quarter',()=>{
  const results=model(`
    const s=startShift()
    s.month=3
    const plant=plantAt(s,4)
    plant.owned=true
    const site=careerSite(plant)
    const opening={key:'secondSite',month:3,...site}
    printCareerFeature(s,opening)
    printCareerFeature(s,opening)
    const months=[0,1,2].map(month=>({month,net:6}))
    const pair=[{...site,director:'Otto',amount:18,months},
      {site:5,works:'Lange Bank',director:'Leni',amount:18,months}]
    printCareerFeature(s,{key:'managedPair',month:3,pair})
    printCareerFeature(s,{key:'siteProfit',month:3,...site,months,amount:18})
    const shipment={lot:17,stage:'consumed',product:9,target:10,from:4,to:0,material:9,consumed:1}
    printCareerFeature(s,{key:'chain',month:3,...site,shipment})
    shipment.target=12
    pair[0].director='Ruth'
    months[1].net=-10
    plant.owned=false
    const pages=s.editions.pages
    validateEditions(s,()=>{throw Error('Rejected frozen records')})
    ;[pages.length,pages[0].eventId===opening.eventId,pages[1].pair[0].director,pages[2].months[1].net,
      pages[3].target,pages[3].targetName,pages[3].sourceName]
  `)
  assert.deepEqual([...results],[4,true,'Otto',6,10,'Stammwerk','Sägewerk Ast & Rein'])
})

test('an operational branch has one opening even when the ordinary inauguration hook follows',()=>{
  const result=model(`
    const s=startShift()
    const p={id:100,product:9,builtMonth:0,owned:true,shares:100}
    s.network.branches=[p]
    printCareerFeature(s,{key:'secondSite',month:0,...careerSite(p)})
    printExtra(s,'branch',{site:100,product:9})
    printCareerFeature(s,{key:'secondSite',month:0,...careerSite(plantAt(s,4))})
    ;[s.editions.pages.length,s.editions.pages[0].kind,s.editions.pages[0].town]
  `)
  assert.deepEqual([...result],[1,'opening','Lindenau'])
})

test('a settlement is not a return to work, and financing cannot erase a loss',()=>{
  const result=model(`
    let s=startShift()
    s.strike=1
    printStrikeSettlement(s,'Eva',unionOffer(s,'meal'))
    s.strike=0
    s=deserialize(serialize(s))
    if(s.editions.pages.length||s.editions.settlement.name!=='Eva') throw Error('Premature return')
    editionOutput(s,9,plantAt(s,4))
    editionOutput(s,0)
    editionOutput(s,0)
    s.month=6
    s.history=[2,2,2,-1,-1,-1].map((profit,i)=>({month:5-i,profit,operating:i===1?0:profit}))
    const close=()=>printCompanyFeatures(s,s.history[0])
    close()
    if(s.editions.pages.some(e=>e.kind==='recovery')) throw Error('Finance counted')
    s.history[1].operating=2
    close()
    close()
    s.milestones.push('chef-stein','chef-kupfer','chef-gold')
    printCompanyFeatures(s,null,tributes.at(-1))
    s.month=900
    s.milestones.push('Jubiläum')
    printCompanyFeatures(s)
    printCompanyFeatures(s)
    validateEditions(s,()=>{throw Error('Invalid records')})
    s.editions.pages.map(p=>p.kind)
  `)
  assert.deepEqual([...result],['resumption','product','recovery','statue','jubilee'])
})

test('the decisive buyer needed to close the gap belongs to the winning month and product',()=>{
  const results=model(`
    const s=startShift()
    s.month=3
    const races=[0,1,2].map(month=>({month,qty:52,rival:'Lange Bank',units:50,gap:2}))
    const win={key:'marketLead',product:10,from:0,through:2,...races.at(-1),races}
    s.lastBill={month:1,product:10,qty:20,name:'Wrong month'}
    const history=[{month:2,product:9,qty:4},{month:2,product:10,qty:1}]
    s.network.clients.Erna={history}
    if(decisiveDelivery(s,win)) throw Error('Speculation')
    history.push({month:2,product:10,qty:6,lotId:7})
    printCareerFeature(s,win)
    history.at(-1).qty=18
    printCareerFeature(s,{...win,product:11})
    validateEditions(s,()=>{throw Error('Missing race evidence')})
    const {name,qty,lotId}=s.editions.pages[0].decisiveDelivery
    ;[name,qty,lotId,s.editions.pages.length]
  `)
  assert.deepEqual([...results],['Erna',6,7,1])
})
