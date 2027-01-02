'use strict'

// A release only bumps the schema when the persisted data changes. Keep old readers as migration steps.
const saveVersion=8
const saveTextLimit=16000000
const factoryLogLimit=120
const playModes=['focus','visible','always']
const playbackRates=[1,2,4]
const quoteFields=['stock','prices','materials','available','contracts']

// Preserve the original single-layer IDs. Abluft measured the air in the hall, exhaust traces the pipe.
const airFilters=['Hitze','Abluft','Gefahren']
const utilityModes=['power','water','drain','exhaust']
const mapModes=['Keine','Verkehr','Wartung',...airFilters,...utilityModes]
function validLayer(mode) {
  if(mapModes.includes(mode)) return true
  if(typeof mode!=='string'||!mode||mode.length>airFilters.join('+').length) return false
  const filters=mode.split('+')
  return airFilters.filter(id=>filters.includes(id)).join('+')===mode
}

// Names are plain text. Keep punctuation like O'Neill and Müller & Söhne intact.
const nameLimits={directorName:36,companyName:48}
function validName(key,value) {
  return typeof value==='string'&&value.length<=nameLimits[key]&&value===value.trim()&&
    /[\p{L}\p{N}\p{S}]/u.test(value)&&!/[<>\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(value)
}
function validateIdentity(identity,fail) {
  if(identity===undefined) return
  if(!identity||!Object.keys(nameLimits).every(key=>validName(key,identity[key]))) fail()
}

function snapshotState(s) {
  // Original fixtures were implicit in the first two editions.
  const snapshot={...s,doors:Array.from(s.doors)}
  recordEarlierFirsts(snapshot)
  if(JSON.stringify(s.fittings)===JSON.stringify(originalFurniture(s.eastGate))) delete snapshot.fittings
  if(s.lineMeters) snapshot.lineMeters=snapshotLineMeters(s.lineMeters)
  return snapshot
}

function serialize(s,session) {
  // The comparison workshop needs the same door, furniture and career conversions as the live one.
  const snapshot=snapshotState(s),p=s.passageCheck
  if(p?.control) snapshot.passageCheck={...p,control:snapshotState(p.control)}
  return JSON.stringify({format:'factory',version:saveVersion,state:snapshot,session})
}

function anonymizeSave(text) {
  const fields=new Map([
    ['directorName',{prefix:'Director ',aliases:new Map()}],
    ['companyName',{prefix:'Factory ',aliases:new Map()}],
    ['company',{prefix:'diagnostic-company-',aliases:new Map()}]
  ])
  const save=JSON.parse(text,(key,value)=>{
    const field=fields.get(key)
    if(field&&typeof value==='string'&&value) field.aliases.set(value,value)
    return value
  })

  // The press cooldown uses the real clock. Only the game calendar belongs in a shared save.
  delete save.session?.nextPaperTime

  // Preserve references across the live workshop, its comparison and the historical records.
  for(const [key,{prefix,aliases}] of fields) {
    let number=0
    for(const value of aliases.keys()) {
      // Old companies without a registered name compare against this built-in brand.
      if(key==='companyName'&&value==='FACTORY AG') continue
      let alias
      do { alias=prefix+(++number) } while(aliases.has(alias))
      aliases.set(value,alias)
    }
  }
  return JSON.stringify(save,(key,value)=>fields.get(key)?.aliases.get(value)??value)
}

function migrateFirstEdition(s,fail) {
  if(quoteFields.every(k=>Array.isArray(s[k])&&s[k].length===classicCount)) {
    // Preserve the actual prices, contracts and random sequence in first-edition saves.
    const extra={...s,sales:[],stock:products.map(()=>0),prices:[],materials:[],available:[]}
    refreshMarket(extra)
    for(const key of quoteFields) s[key].push(...extra[key].slice(classicCount))
    if(s.network) {
      if(!Array.isArray(s.network.plants)||s.network.plants.length!==3) fail()
      for(const plant of s.network.plants) {
        if(!Array.isArray(plant.stock)||plant.stock.length!==classicCount) fail()
        plant.stock.push(...extra.stock.slice(classicCount))
      }
      s.network.plants.push(...newNetwork().plants.slice(3))
    }
  }
  if(!s.network) {
    s.network=newNetwork()
    s.network.lastMonth=s.month
    if(s.month>=2) s.network.holiday='verpasst'
  }
  s.water??=waterState()
  s.posts??=Array.from({length:9},(_,i)=>i)
  s.replacement??=true
}
function migrateSecondEdition(s) {
  // The old nextProduct field only mirrored the signed offer. Keep its original terms.
  s.orderQueue=s.nextOrder==null?[]:[s.nextOrder]
  delete s.nextOrder
  delete s.nextProduct
}
function migrateThirdEdition(s,fail) {
  // Preserve the agreed payment and interest, including the final smaller instalment.
  if(!!s.debt!==!!s.credit) fail()
  s.loans=s.credit?[{...s.credit,id:1,balance:s.debt}]:[]
  s.lastLoan=s.loans.length
  s.overdraft={limit:0,used:0}
  delete s.credit
}

// Before this schema the active job could overwrite both machine names.
// Only the founding contract is reliable. Early games without one all began with can presses.
// Original assets lacking a recorded age date back to the founding month, even if now sold.
function migrateFourthEdition(s,fail) {
  if(!Array.isArray(s.presses)||s.presses.length!==2||!Array.isArray(s.objects)) fail()
  s.assetSerial=0
  for(const [i,p] of s.presses.entries()) {
    p.kind=founderEquipment(s,i).kind
    p.age??=0
    commissionAsset(s,p)
  }
  for(const o of s.objects) if(registeredTool(o)) {
    o.age??=0
    commissionAsset(s,o)
  }
  // A long queue could exceed the old reader's limit. Keep the leaders, all freight and all business trips.
  const cars=s.network?.traffic?.cars
  if(Array.isArray(cars)&&cars.length>streetCarLimit) cars.splice(0,cars.length-streetCarLimit)
  migrateObligations(s,fail)
  restoreOldWorkshopRoutes(s,fail)
}

// Old contracts may have been signed before a matching machine could be bought.
// Honor only those exact lots with temporary tooling. Renewals signed later require a real asset.
function migrateObligations(s,fail) {
  function preserve(order) {
    if(!order) return
    if(!productionRecipe(order.product)) fail()
    if(!usesFoundingLine(s,order.product)) order.legacyFinish=true
  }
  preserve(s.job)
  for(const order of s.orderQueue||[]) preserve(order)
  for(const client of Object.values(s.network?.clients||{})) {
    preserve(client?.contract)
    preserve(client?.contract?.renewal)
  }
  if(!Array.isArray(s.lines)) fail()
  for(const l of s.lines) {
    const source=lineMachine(s,l.id)
    if(!source) fail()
    if(l.remaining&&!lineSupports(source,l.product)) l.legacyFinish=true
  }
  if(!s.job?.legacyFinish) return
  const run=s.finishRun=finishingRun(s,true)
  for(const [i,p] of s.presses.entries()) {
    const {x,y,access,made,phase,buffer,state}=p
    Object.assign(run.steps[i],{x,y,access,made,phase,buffer,state})
    p.made=p.phase=p.buffer=0
    if(!p.removed&&!p.service) p.state='Kein Auftrag'
  }
  if(run.steps[0].operation&&!s.presses[0].operation) restoreSerial(...run.steps)
  run.pickup=run.steps[1].access||home
  if(s.cart?.pickup) s.cart.pickup=0
}

function validateFinishing(s,fail) {
  const {finishRun:run,setup}=s
  const recipe=productionRecipe(s.product)
  if(!recipe) fail()
  if(s.outbound!==undefined) {
    const exit=s.outbound,lot=dispatchLot(s)
    if(!exit||!lot||loadedMain(s)!==lot.qty||exit.product!==lot.product||exit.delivery!==productionRecipe(lot.product)?.delivery||
       exit.duration!==handoverSeconds[exit.delivery]||!Number.isFinite(exit.remaining)||
       !(exit.remaining>0&&exit.remaining<=exit.duration)) fail()
  }
  if(setup!==undefined&&(!setup||!s.job||setup.product!==s.product||
    setup.duration!==recipe.setup||!Number.isFinite(setup.remaining)||
    !(setup.remaining>0&&setup.remaining<=setup.duration))) fail()
  if(run===undefined) {
    if(s.job&&!usesFoundingLine(s)) fail()
    return
  }
  if(!run||run.product!==s.product||usesFoundingLine(s)||!Array.isArray(run.steps)||run.steps.length!==2||
    typeof run.legacy!=='boolean'||run.legacy!==!!s.job?.legacyFinish) fail()
  const machine=activeFinisher(s)
  if(run.assetId!==undefined&&(run.legacy||machine?.type!==finishType(s.product))) fail()

  // A purchase or sale may be saved before the simulation has rebound its access points.
  if(!run.legacy&&!machine&&(setup||run.revision===s.revision&&installedFinish(s))) fail()
  if(run.legacy&&setup) fail()
  const {paired,operations}=recipe
  const point=pos=>Array.isArray(pos)&&pos.length===2&&pos.every(n=>Number.isSafeInteger(n)&&n>=-14&&n<=16)
  if(run.pickup!==undefined&&!point(run.pickup)) fail()

  // Rebind a former yard handover on the first tick. Preserve the pallet and any work in progress.
  if(!run.legacy&&run.pickup&&!hallTile(s,...run.pickup)) delete run.revision
  for(const [i,p] of run.steps.entries()) {
    if(!p||p.operation!==(paired?undefined:operations[i].key)||!Number.isSafeInteger(p.buffer)||p.buffer<0||
       !validPressBuffer(s,run.steps,i)||!Number.isSafeInteger(p.made)||p.made<p.buffer||
       !Number.isFinite(p.health)||p.health<0||p.health>100||!Number.isFinite(p.phase)||p.phase<0||p.phase>=1||
       p.access!==undefined&&!point(p.access)) fail()
  }
}

function validateAssetRegister(s,fail) {
  const ids=new Set()
  const check=o=>{
    if(!Number.isSafeInteger(o.assetId)||o.assetId<1||o.assetId>s.assetSerial||ids.has(o.assetId)||
       !Number.isSafeInteger(o.age)||o.age<0||o.age>s.month) fail()
    ids.add(o.assetId)
    if(o.tooling!==undefined) {
      const recipe=productionRecipe(o.tooling)
      if(!recipe) fail()
      if(o.type==='press'?!recipe.paired:o.type?o.type!==finishType(o.tooling):!usesFoundingLine(s,o.tooling)) fail()
    }
    if(o.lastService!==undefined&&(!Number.isFinite(o.lastService)||o.lastService<0||o.lastService>s.time)) fail()
  }
  if(!Number.isSafeInteger(s.assetSerial)||s.assetSerial<2) fail()
  for(const [i,p] of s.presses.entries()) {
    check(p)
    if(p.kind!==founderEquipment(s,i).kind) fail()
  }
  for(const o of s.objects) {
    if(registeredTool(o)) check(o)
    else if(o.assetId!==undefined) fail()
  }
  if(s.retiredEquipment!==undefined) {
    if(!Array.isArray(s.retiredEquipment)||s.retiredEquipment.length>64) fail()
    for(const o of s.retiredEquipment) {
      if(!Number.isSafeInteger(o.month)||o.month<o.age||o.month>s.month||!Number.isFinite(o.proceeds)||o.proceeds<0) fail()
      if(s.presses.some(p=>p.removed&&p.assetId===o.assetId)) continue
      check(o)
    }
  }
}

// Old pending lessons are trustworthy only for an identified order. Never infer settlements from margins.
function migrateFifthEdition(s) {
  const next=s.manualFollowOn
  delete s.manualFollowOn
  const p=s.purchase
  if(p?.practice!==true||p.lesson) return

  // Version five stamped the intended lot with its start time. A product alone can match a replacement.
  const lots=[s.job,...s.orderQueue,...s.lines].filter(l=>l?.product===p.product&&
    Number.isFinite(l.since)&&l.manualSupply===l.since)
  if(lots.length===1&&next!==p.product) p.lesson=reserveLesson(s,lots[0])
  else delete p.practice
}

// Earlier editions counted every profitable payment. Keep awarded chapters and archive other company runs.
function restoreWorkshopStreak(s) {
  const prior=s.achievements?.paidStreak
  if(s.trial||s.design||s.achievements?.chapter1) return

  // Backfill the earliest documented run. Never infer missing lots from an old manual-only archive.
  const rows=workshopPayments(s,Infinity)
  const index=rows.findLastIndex((r,i)=>paidWindow(s,rows.slice(i,i+3))>0)
  const wins=index<0?[]:rows.slice(index,index+3)
  if(prior&&!prior.payments?.every((p,i)=>p.lotId===wins[i]?.lotId)) {
    s.achievements.businessStreak={...prior,key:'businessStreak'}
    delete s.achievements.paidStreak
  }
  if(!wins.length) return

  // Restore dated proof without firing the live celebration or inventing a profitable month.
  const events=s.achievements??={}
  const time=wins[0].paid
  const facts={time,month:Math.floor(time/MONTH),site:0,companyName:events.paidStreak?.companyName||s.identity?.companyName||'FACTORY AG'}
  const proof=workshopCashFacts(s,wins)
  events.paidStreak={...facts,...events.paidStreak,...proof,key:'paidStreak'}
  events.chapter1={...facts,product:proof.product,customer:proof.customer,key:'chapter1'}
  if(s.guideTarget?.key==='paidStreak') chooseAmbition(s,'auto')
}

// Version seven can carry two invoices on one serial. A bonus from an older game never creates a new receivable.
function migrateSixthEdition(s) {
  if(s.network?.holiday==='offen'&&s.achievements?.premium) s.network.holiday='geliefert'
}

// Before version eight one main order owned the entire line from start to pickup.
function migrateSeventhEdition(s,fail) {
  if(s.runout!==undefined) fail()
}
const migrations={1:migrateFirstEdition,2:migrateSecondEdition,3:migrateThirdEdition,4:migrateFourthEdition,
  5:migrateFifthEdition,6:migrateSixthEdition,7:migrateSeventhEdition}

function deserialize(text) {
  return decodeSave(text).state
}

// A bookmark can refer to a monthly special or an illustrated company insert in that issue.
function hasPaperExtra(s,month) {
  return month!=null&&(s.news.some(n=>n.month===month&&n.extra)||s.editions?.pages.some(e=>frontEdition(e,month)))
}

// Vehicle keys are private to a handler. Validate their geometry before using them on the map.
function validateRobots(s,fail) {
  const robots=s.cart.robots??[],limit=cartStage(s).count
  const keys=new Map()
  if(!Array.isArray(robots)) fail()
  for(const r of robots) {
    if(!r||!Number.isSafeInteger(r.operatorId)||r.operatorId<0||!Number.isSafeInteger(r.serial)||
      keys.has(r.serial)||r.job!=='Transport'||r.post!==-1) fail()
    const slot=robotKey(r.operatorId,0)-r.serial
    if(slot<1||slot>=limit||r.lineId!=null&&(r.station!==2||r.lineId!==0&&!s.lines.some(l=>l.id===r.lineId))) fail()
    const a=r.agent
    if(a&&(![a.x,a.y,a.targetX,a.targetY].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<32)||
      !Number.isInteger(a.dx)||!Number.isInteger(a.dy)||Math.abs(a.dx)+Math.abs(a.dy)>1||
      !(a.frac>=0&&a.frac<1)||!Number.isFinite(a.distance)||!Number.isFinite(a.wait))) fail()
    keys.set(r.serial,r)
  }
  return keys
}

// The state and optional viewport must both pass validation before replacing a live game.
function decodeSave(text) {
  const fail=()=>{throw Error('Dateiformat')}
  if(typeof text!=='string'||text.length>saveTextLimit) fail()
  const data=JSON.parse(text,(key,v)=>{
    if(key==='__proto__'||key==='constructor') fail()
    if(typeof v==='string'&&/[<>"']/.test(v)&&!(Object.hasOwn(nameLimits,key)&&validName(key,v))) fail()
    if(typeof v==='number'&&!Number.isFinite(v)) fail()
    return v
  })
  const version=data?.format==='factory-1'?1:data?.format==='factory'?data.version:null
  if(!Number.isSafeInteger(version)||version<1||!data.state||typeof data.state!=='object') fail()
  if(version>saveVersion) throw Error('Neueres Speicherformat')
  for(let i=version;i<saveVersion;i++) migrations[i](data.state,fail)
  validateState(data.state,fail)

  // A paused import must show the same waiting loads as the next market check.
  poolWaitingLoads(data.state)

  // Older handlers carried the exact same in-transit parts by hand. Keep that lot and its route intact.
  for(const w of data.state.workers) if(personalCart(w)&&w.agent.cargo!=='trolley') {
    const a=w.agent
    a.cargo='trolley'
    a.cartBack=a.dx+a.dy<0
  }

  // Older saves could keep a reply indefinitely while the hiring window was open.
  withdrawApplications(data.state)

  // An incomplete diagnostic trail must never cost the player their company.
  const log=data.state.diagnosticLog
  if(log!==undefined&&(!Array.isArray(log)||log.length>factoryLogLimit||log.some(row=>
    !Array.isArray(row)||row.length!==4||!Number.isFinite(row[0])||row[0]<0||row[0]>data.state.time||
    row.slice(1).some(value=>typeof value!=='string'||value.length>240)))) delete data.state.diagnosticLog

  restoreShelter(data.state)
  startAeration(data.state)
  restoreHilde(data.state)
  restoreRivalOffices(data.state)
  restoreStations(data.state)
  if(data.state.rackReturns) reconcileRackReturns(data.state)
  const incoming=data.state.feeder?.incoming
  if(incoming!=null&&(!data.state.restock||!Number.isInteger(incoming)||incoming<0||incoming>24)) delete data.state.feeder.incoming
  restoreStreetLanes(data.state)
  if(typeof updateVisitPace==='function') updateVisitPace(data.state)
  validateFloorLog(data.state)
  restoreLineMeters(data.state)

  // A paused save can be inspected before the first tick rebuilds the shift.
  const staff=data.state.workers
  for(const w of staff) if(!Object.hasOwn(visitRules,w.visitRule)) delete w.visitRule
  if(staff.some(w=>w.training||w.sick||w.agent&&w.post<0&&!w.department&&w.lineId==null)) {
    const m=mapOf(data.state)
    m.absent=staff.filter(w=>w.training||w.sick)
    prepareRelief(data.state,m,staff.filter(w=>w.onDuty))
  }
  for(const line of [data.state,...data.state.lines]) {
    if(!['small','normal','large'].includes(line.reserveSize)) delete line.reserveSize
    if(line!==data.state&&!['push','rope','half','pull'].includes(line.releaseMode)) delete line.releaseMode
    restoreControl(line,data.state.time)
  }
  const history=restoreProblemHistory(data.state.problemHistory,data.state.time)
  if(history) data.state.problemHistory=history
  else delete data.state.problemHistory
  restoreFloorAdvice(data.state)
  restoreIntervention(data.state)
  restoreAchievements(data.state)
  restoreWealthGoals(data.state)
  validateRetrofits(data.state,fail)
  restoreSettlements(data.state,fail)
  restoreFinance(data.state,fail,version)
  restorePassageCheck(data.state)
  restoreSiteLedger(data.state,fail)
  restoreMarketLead(data.state,fail)
  restoreCareer(data.state,fail)

  // The retired buffer lesson keeps its certificate, never an unfinished experiment.
  delete data.state.packingTrial
  if(data.state.floorLog) delete data.state.floorLog.release
  validateChapters(data.state,fail)
  restoreWorkshopStreak(data.state)
  adoptStandards(data.state)
  if(automaticStepOver(data.state,data.state.guideTarget)) chooseAmbition(data.state,'auto')

  // Saves made before the car had a retained level start at the current upgrade threshold.
  const level=data.state.directorCarLevel
  if(!Number.isInteger(level)||!directorCars[level]) data.state.directorCarLevel=directorCarRank(wealth(data.state))

  // Before public records, only the last audience and an open collection carried evidence of a gift.
  const m=data.state.mayor
  if(civicActions[m?.action]?.donation) rememberContribution(data.state,m.action,m.met)
  if(m?.appeal?.answer>0&&m.giving?.[m.appeal.kind]===undefined) rememberContribution(data.state,m.appeal.kind,m.appeal.opened)

  // Restore paid work before a paused neighbour can be inspected or acquired.
  for(const p of data.state.network.plants) {
    if(siteFor(p).product!==undefined&&p.started&&!p.shop) plantShop(p)
  }

  const session=data.session
  if(session!==undefined) {
    if(!session||session.speed!==0&&!playbackRates.includes(session.speed)||!validLayer(session.overlay)||
       session.playMode!==undefined&&!playModes.includes(session.playMode)||
       session.playRate!==undefined&&!playbackRates.includes(session.playRate)||
       ![session.u,session.v,session.zoom].every(Number.isFinite)||session.zoom<.32||session.zoom>3.2||
       Math.max(Math.abs(session.u),Math.abs(session.v))>10000) fail()

    const {unreadExtra,nextPaperMonth=0,nextPaperTime=0}=session
    if(!Number.isSafeInteger(nextPaperMonth)||nextPaperMonth<0||nextPaperMonth>data.state.month+paperInterval||
       !Number.isSafeInteger(nextPaperTime)||nextPaperTime<0) fail()
    if(unreadExtra!=null&&!hasPaperExtra(data.state,unreadExtra)) fail()

    // Earlier saves have only a bookmark. Never replay old articles as new deliveries.
    const press=session.press
    if(press!==undefined) {
      const current=i=>Number.isSafeInteger(i)&&i>=0&&data.state.editions?.pages[i]?.month!==undefined&&
        data.state.editions.pages[i].release===undefined
      const valid=list=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(current)
      if(!press||!valid(press.pages)||press.open!==undefined&&(!valid(press.open)||!press.open.length)||
        !Number.isSafeInteger(press.delay)||press.delay<0||press.delay>printDelay||
        !Number.isSafeInteger(press.gap)||press.gap<0||press.gap>specialSpacing) fail()
    }
  }
  return {state:data.state,session}
}

// A legacy agreement was already paid. Infer its term, never a signature or a new charge.
function restoreUnion(s,fail) {
  const valid=n=>Number.isSafeInteger(n)&&n>=0
  for(const key of ['unionSerial','unionSince','strikeSince','unionQuietUntil','delayUntil']) {
    if(s[key]!==undefined&&!valid(s[key])) fail()
  }
  if(s.unionSince>s.month||s.strikeSince>s.month||s.delayUntil>s.month+1||
    s.unionWarned!==undefined&&typeof s.unionWarned!=='boolean') fail()
  const r=s.refusal
  if(r!==undefined&&(!valid(r?.month)||r.month>s.month||r.due!==r.month+1||!valid(r.serial)||
    !valid(r.risk)||r.risk>100||typeof r.walkout!=='boolean')) fail()
  const p=s.pact
  if(p!=null) {
    if(!valid(p.until)||!Number.isFinite(p.wage)||p.wage<0||typeof p.meal!=='boolean') fail()
    if(p.kind===undefined) Object.assign(p,{kind:p.meal?'meal':'raise',started:p.until-6,serial:null})
    const length=p.serial===null?6:p.kind==='bonus'?12:24
    if(!valid(p.started)||p.started>s.month||p.started+length!==p.until||
      !['meal','raise','bonus'].includes(p.kind)||p.meal!==(p.kind==='meal')||(p.kind==='bonus')!==(p.wage===0)||
      p.serial!==null&&!valid(p.serial)||p.cost!==undefined&&(!Number.isFinite(p.cost)||p.cost<0)) fail()
  }
  if(s.strike) s.strikeSince??=s.month
  if(s.union||s.strike) electRepresentative(s)
}

// A sold rack can leave a bounded, already produced batch awaiting collection.
function savedOutputLimit(s,id,base) {
  return base+count(s,'buffer')*rackSize+(s.rackReturns?.[id]||0)
}
function validPressBuffer(s,pair,i) {
  const p=pair[i]
  if(p.buffer<=savedOutputLimit(s,'cart',stages.cart.base)) return true

  // The first step of a serial line holds unfinished work, never cart-ready output.
  return i===0&&pair===activeStations(s)&&finishingLine(s)&&Number.isSafeInteger(p.made)&&
    Number.isSafeInteger(pair[1].made)&&pair[1].made>=0&&p.buffer===p.made-pair[1].made&&p.made<=s.job?.qty
}
function validateState(s,fail) {
  validateIdentity(s.identity,fail)
  validateBank(s,fail)
  validateChronicle(s,fail)
  validateInspections(s,fail)
  validateHilde(s,fail)
  if(s.guidance!==undefined) checkGuidance(s,fail)
  const product=i=>Number.isInteger(i)&&i>=0&&i<products.length
  if (!Number.isFinite(s.money)||!Number.isFinite(s.time)||
      !Number.isInteger(s.month)||s.month<0||s.time<0||!product(s.product)||!s.cart||!s.lift) fail()

  // A pre-climate save starts with fresh air. The sparse local field otherwise resumes mid-plume.
  if(s.air!==undefined) {
    if(!s.air||typeof s.air!=='object'||Array.isArray(s.air)) fail()
    for(const [k,pair] of Object.entries(s.air)) {
      if(!Number.isInteger(+k)||String(+k)!==k||+k<0||+k>=4096||!Array.isArray(pair)||pair.length!==2||
          !pair.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)) fail()
    }
  }

  // Older saves lack daily cash records. Keep them intact until the first new payment.
  if(s.cashflow!==undefined) {
    const {since,days}=s.cashflow||{}
    if(!Number.isSafeInteger(since)||since<0||since>s.time||!Array.isArray(days)||days.length>2*MONTH) fail()
    let last=since-1
    for(const entry of days) {
      if(!Number.isSafeInteger(entry?.day)||entry.day<=last||entry.day>s.time||!Number.isSafeInteger(entry.net)) fail()
      if(entry.loan!==undefined&&(!Number.isSafeInteger(entry.loan)||entry.loan<0)) fail()
      last=entry.day
    }
  }

  // Old month-end statements contain only a single reading or just profit.
  if(s.history!==undefined) {
    if(!Array.isArray(s.history)||s.history.length>statementMonths) fail()
    for(const entry of s.history) {
      if(!Number.isSafeInteger(entry?.month)||entry.month<0) fail()
      const daily=entry.dailyCash
      if(daily!==undefined&&(!Array.isArray(daily)||daily.length>MONTH||!daily.every(Number.isSafeInteger))) fail()
    }
  }
  const lists=['presses','doors','workers','applicants','objects','lines','news','messages','ledger','accounts','stock',
    'prices','materials','available','contracts','parcels','skills','checks','taxes','sales']
  if (lists.some(k=>!Array.isArray(s[k]))||s.presses.length!==2||!s.news.length||
      !s.workers.length||s.workers.length>2000||s.objects.length>800||s.lines.length>160) fail()
  if (!s.doors.every(n=>doors.includes(n))||!s.doors.includes(5)||!s.skills.every(product)) fail()
  if(!validLineLog(s)) fail()
  if(s.quickPanels!==undefined&&(!Array.isArray(s.quickPanels)||s.quickPanels.length>64||
      s.quickPanels.some(k=>typeof k!=='string')||new Set(s.quickPanels).size!==s.quickPanels.length)) fail()
  if(!Array.isArray(s.orderQueue)) fail()
  if(s.shipment!==undefined&&(!product(s.shipment?.id)||!Number.isSafeInteger(s.shipment.n)||s.shipment.n<1)) fail()

  // With two live lots, all work past the machines must belong to the older order.
  const signed=[...s.orderQueue]
  if(s.job?.standing) signed.push(s.job)
  if(s.runout!==undefined) {
    const lot=s.runout
    const cargo=[s.cart?.load,s.cart?.transit??0,s.waiting,s.packed,s.lift?.load,lot?.delivered]
    const {atLift=0,toLift=0}=s
    if(!Number.isSafeInteger(atLift)||atLift<0||!Number.isSafeInteger(toLift)||toLift<0||atLift+toLift>s.packed) fail()
    if(!lot||lot.internal||lot.legacyFinish||!s.job||s.job.internal||s.job.legacyFinish||s.job.product!==s.product||
        !lot.lotId||!s.job.lotId||lot.lotId===s.job.lotId||s.delivered!==0||
        cargo.some(n=>!Number.isSafeInteger(n)||n<0)||cargo.reduce((sum,n)=>sum+n,0)!==lot.qty||
        (lot.delivered===lot.qty)!==!!s.outbound) fail()
    signed.push(lot)
  }
  for(const order of signed) {
    if(!order||!s.skills.includes(order.product)||!Number.isSafeInteger(order.qty)||order.qty<1||
       !Number.isFinite(order.price)||order.price<0||!Number.isSafeInteger(order.due)||order.due<0||
       typeof order.name!=='string'||!order.name||order.since!=null&&(!Number.isFinite(order.since)||order.since<0)) fail()
    for(const key of ['internal','spot','tender','standing','complaint']) if(order[key]!==undefined&&typeof order[key]!=='boolean') fail()
    if(order.internal&&(!order.spot||order.price!==0)||order.spot&&bindingOrder(order)) fail()
    if(order.standing&&(order.extended||order.tender||!Number.isSafeInteger(order.release)||order.release<0||
       order.release>s.month||order.release>order.due||!Object.hasOwn(s.network?.clients||{},order.name))) fail()
  }
  if(s.foundingProduct!==undefined&&(!Object.hasOwn(startingIndustries,s.foundingProduct)||!s.skills.includes(s.foundingProduct))) fail()
  if(s.startingCash!==undefined&&(!Number.isSafeInteger(s.startingCash)||s.startingCash<0)) fail()
  // Older deadlines have no acknowledgement. Present them on the next visit.
  for(const c of s.checks) {
    if(!Number.isSafeInteger(c?.due)||!['Gewerbeaufsicht','Umweltamt','Wasserbehörde','Qualitätsaudit'].includes(c.authority)||
      c.answered!==undefined&&typeof c.answered!=='boolean') fail()
  }
  for(const name of quoteFields) if(s[name].length!==products.length) fail()
  if(s.rates!==undefined&&(!s.rates||Object.entries(s.rates).some(([id,values])=>!product(+id)||
    !Array.isArray(values)||values.length>6||!values.every(n=>Number.isFinite(n)&&n>0)))) fail()
  const robots=validateRobots(s,fail)
  for(const c of [s.cart,...s.workers,...robots.values()]) if(c.cartSorted!=null&&(!Number.isInteger(c.cartSorted)||c.cartSorted<1||c.cartSorted>=cartLimit(s).sets)) delete c.cartSorted
  if(s.cart.teams!==undefined&&(!s.cart.teams||typeof s.cart.teams!=='object'||Array.isArray(s.cart.teams)||
    Object.entries(s.cart.teams).some(([id,ids])=>!product(+id)||typeof ids!=='string'||!/^(?:\d+(?:,\d+)*)?$/.test(ids)))) fail()
  if(s.stockPrices!==undefined&&(!s.stockPrices||Object.entries(s.stockPrices).some(([id,value])=>
    !product(+id)||!Number.isFinite(value)||value<0))) fail()
  validateMotors(s,fail)
  validateOrderValues(s,fail)
  validateComponents(s,fail)
  validateTalk(s,fail)
  validateBriefings(s,fail)
  validateLottery(s,fail)
  validateSafety(s,fail)
  const validAds=ads=>ads===undefined||(Array.isArray(ads)&&ads.every(job=>jobs.includes(job))&&new Set(ads).size===ads.length)
  if(!validAds(s.jobAds)) fail()
  if(s.jobSearch!==undefined) {
    if(!s.jobSearch||typeof s.jobSearch!=='object'||Array.isArray(s.jobSearch)) fail()
    for(const [job,request] of Object.entries(s.jobSearch)) {
      if(!s.jobAds?.includes(job)||!validJobLevel(request?.level)||
        !Number.isInteger(request.due)||request.due<=s.month||request.due>s.month+searchMonths(request.level)) fail()
    }
  }
  const validStory=id=>Number.isInteger(id)&&id>=0&&id<interviewCount
  for(const history of [s.interviews,s.letterHistory]) {
    if(history!==undefined&&(!Array.isArray(history)||history.length>=interviewCount||
       !history.every(validStory)||new Set(history).size!==history.length)) fail()
  }
  if(s.workers.every(w=>w.notice)||s.applicants.some(w=>w.notice)) fail()

  // Older retirees sometimes passed on a personal title when they had no assigned station.
  const trades=new Map(crew.map((person,i)=>[person[1],duties[i]]).filter(([title,job])=>title!==job))
  for(const w of [...s.workers,...robots.values()]) {
    const leg=w.haulLeg
    if(leg!==undefined&&(!leg||typeof leg.key!=='string'||!leg.key.startsWith('haul:'+cartOperator(w)+':')||
      !/^[\w:-]{1,112}$/.test(leg.key)||![leg.tiles,leg.moving].every(n=>Number.isFinite(n)&&n>0&&n<=1e9))) delete w.haulLeg
  }
  for(const w of [...s.workers,...s.applicants]) {
    if(w.advertLevel!==undefined&&(!w.advertised||!validJobLevel(w.advertLevel)||w.ability<w.advertLevel)) fail()
    if(!validScope(s,w.assignment)||!validScope(s,w.pendingScope)) fail()
    for(const plant of [w.plantId,w.pendingPlant]) if(plant&&!plantAt(s,plant)) fail()
    // Old monthly totals cannot be assigned to individual days.
    delete w.activityLog
    if(w.cartOrigin!==undefined&&(!Array.isArray(w.cartOrigin)||w.cartOrigin.length!==3||
      !Number.isSafeInteger(w.cartOrigin[0])||w.cartOrigin[0]<0||!w.cartOrigin.slice(1).every(k=>typeof k==='string'&&/^[\w-]{1,28}$/.test(k)))) delete w.cartOrigin
    const history=w.activityDays
    if(history!==undefined) {
      if(!Array.isArray(history)||history.length>shiftHistoryDays+1||
        history.some((row,i)=>!Array.isArray(row)||row.length!==4||
          row.some(n=>!Number.isSafeInteger(n)||n<0)||!(row[1]+row[2]+row[3])||(i>0&&row[0]<=history[i-1][0]))) fail()

      // Keep completed observations and let the next live sample resume chronological recording.
      while(history.at(-1)?.[0]>s.time) history.pop()
    }
    if(w.serial>=crew.length&&trades.has(w.job)) w.job=trades.get(w.job)
    if(w.practice!==undefined) {
      if(!w.practice||typeof w.practice!=='object'||Array.isArray(w.practice)) fail()
      for(const [title,job] of trades) if(Object.hasOwn(w.practice,title)) {
        if(Object.hasOwn(w.practice,job)) fail()
        w.practice[job]=w.practice[title]
        delete w.practice[title]
      }
      const period=monthsPerStar(w)
      for(const [job,record] of Object.entries(w.practice)) {
        if(!jobs.includes(job)||!Number.isSafeInteger(record?.months)||record.months<0||record.months>s.month||
          !Number.isInteger(record.points)||record.points<period||record.points>5*period||
          !Number.isInteger(record.courses)||record.courses<0||record.courses>4) fail()
      }
    }
    if(w.qualification!==undefined&&(!jobs.includes(w.qualification)||!w.practice?.[w.qualification]||
       !w.practice[department(w)])) fail()
    if(w.transferLoss!==undefined&&(!w.qualification||!Number.isSafeInteger(w.transferLoss)||
       w.transferLoss<0||w.transferLoss>20*s.month||w.transferLoss%5)) fail()
    const q=w.interview,letter=w.application,step=w.advancement
    if(step!==undefined&&(!Number.isSafeInteger(step?.month)||step.month<0||step.month>s.month||
       !Number.isInteger(step.level)||step.level<2||step.level>5)) fail()
    if(letter!==undefined&&(!validStory(letter?.story)||!jobs.includes(letter.job)||
       q&&letter.story!==q.story)) fail()
    if(q!==undefined&&(!validStory(q?.story)||!Array.isArray(q.asked)||!q.asked.length||q.asked.length>2||
       new Set(q.asked).size!==q.asked.length||
       !q.asked.every(key=>key==='how'||key==='why'))) fail()
    if(!Number.isInteger(w.serial)||!crew[w.look]||!Number.isInteger(w.look)||typeof w.name!=='string'||!Number.isFinite(w.wage)) fail()
    if(w.notice!==undefined&&(!Number.isSafeInteger(w.notice?.until)||w.notice.until<=s.month||
       w.notice.until>s.month+noticeMonths||typeof w.notice.voluntary!=='boolean')) fail()
    if(w.entryAt!==undefined&&!Number.isFinite(w.entryAt)) fail()
    if(w.leaving&&![w.leaving.start,w.leaving.targetX,w.leaving.targetY,w.leaving.distance,w.leaving.face].every(Number.isFinite)) fail()
    for(const a of [w.agent,w.leaving]) {
      if(a&&![a.x,a.y,a.frac,a.dx,a.dy].every(Number.isFinite)) fail()
    }
    if(w.request&&(!Object.hasOwn(concerns,w.request.key)||!Number.isInteger(w.request.month))) fail()
    if(w.answerKey!==undefined&&!Object.hasOwn(concerns,w.answerKey)) fail()
    if(w.goodwill!==undefined&&!Number.isFinite(w.goodwill)) fail()
    const raise=w.lastRaise
    if(raise!==undefined&&(!Number.isSafeInteger(raise?.month)||raise.month<0||raise.month>s.month||
       !Object.values(payOffers).includes(raise.extra)||typeof raise.voluntary!=='boolean')) fail()
    if(w.payRefused!==undefined&&(!Number.isSafeInteger(w.payRefused)||w.payRefused<0||w.payRefused>s.month)) fail()
    if(w.pastime&&(!Object.hasOwn(idleTasks,w.pastime)||!Number.isFinite(w.idleSince))) fail()
  }
  restoreUnion(s,fail)
  validateAssetRegister(s,fail)
  if(s.rackReturns!==undefined) {
    if(!s.rackReturns||typeof s.rackReturns!=='object'||Array.isArray(s.rackReturns)) fail()
    for(const [id,n] of Object.entries(s.rackReturns)) {
      if(!['cart','pack','lift'].includes(id)&&!/^line-[1-9]\d*$/.test(id)&&
        !(id.startsWith('part-')&&Object.hasOwn(departments,id.slice(5)))) fail()
      if(!Number.isSafeInteger(n)||n<=0||n>800*rackSize) fail()
    }
  }
  validateFinishing(s,fail)
  for(const o of [...s.presses,...s.objects]) {
    if(o.grime!==undefined&&(!Number.isFinite(o.grime)||o.grime<0||o.grime>1)) fail()
    if(o.repairedAt!==undefined&&(!Number.isFinite(o.repairedAt)||o.repairedAt>s.time)) fail()
  }
  for(const drive of serviceDrives(s)) {
    const o=serviceMachine(s,drive),inspection=o?.inspection
    if(inspection!==undefined&&(!Number.isFinite(inspection?.at)||inspection.at<0||inspection.at>s.time||
      !Number.isSafeInteger(inspection.worker)||inspection.worker<0)) fail()
    if(drive.careManual!==undefined&&drive.careManual!==true) fail()
    if(departments[drive.type]&&drive.service!==undefined&&(!Number.isFinite(drive.service)||drive.service<0||drive.service>serviceDuration(false))) fail()
  }
  for(const o of s.objects) {
    if(!Object.hasOwn(buildables,o.type)||!Number.isInteger(o.x)||!Number.isInteger(o.y)||!owned(s,o.x,o.y)) fail()
    if(o.raised!==undefined&&(o.type!=='duct'||o.raised!==true)) fail()
    if(o.beltBench!==undefined&&(o.type!=='conveyor'||!Number.isSafeInteger(o.beltBench)||o.beltBench<1||o.beltBench>s.assetSerial)) fail()
    const expected=footprint(o.type,o.x,o.y,o.rot)
    if(o.type==='crane') {
      if(o.w===(o.rot?1:2)&&o.d===(o.rot?2:1)&&!o.lineId) continue
      if(!rollerCrane(o)) fail()
    }
    if(o.w!==expected.w||o.d!==expected.d||o.lineId&&!s.lines.some(l=>l.id===o.lineId)) fail()
  }
  for(const l of s.lines) {
    const machine=lineMachine(s,l.id)
    if(l.formed!==undefined&&(l.formed!==true||!cellTooling(l.product)||!(l.phase>=.5&&l.phase<1)||!l.remaining||lineRawNeed(l)<0)) fail()
    if(!product(l.product)||!machine||machine.type!=='press'&&!isFinisher(machine.type)||
       !s.objects.some(o=>o.type==='bench'&&o.lineId===l.id)||l.legacyFinish&&!l.remaining||
       l.setup!==undefined&&!(l.setup>0&&l.setup<=productionRecipe(l.product).setup)) fail()
  }
  for(const order of s.orderQueue) if(order.routeLine!=null&&!validScope(s,{lines:[order.routeLine]})) fail()
  if(s.milestones!==undefined&&(!Array.isArray(s.milestones)||s.milestones.some(key=>typeof key!=='string'))) fail()
  const technique=id=>Number.isInteger(id)&&id>=0&&id<techniques.length
  validateBriefs(s,fail)
  for(const n of s.news) {
    if(!validAds(n.jobAds)) fail()
    if(n.postcard!==undefined&&!staffLetters.includes(n.postcard)) fail()
    validateIdentity(n.identity,fail)
    validateColumn(n,fail)
    validateDraw(n.draw,n.month,fail)
    if(n.town!==undefined&&typeof n.town!=='string') fail()
    if(!Array.isArray(n.stories)||!Number.isInteger(n.month)) fail()
    if(n.finance!==undefined) validateReport(n.finance,fail)
    if(n.inventions!==undefined&&(!Array.isArray(n.inventions)||!n.inventions.every(technique))) fail()
    if(n.project!=null&&!technique(n.project)||n.completed!=null&&!technique(n.completed)) fail()
    if(n.idea!=null&&n.idea!==-1&&!product(n.idea)) fail()
  }
  if(s.purchaseQueue!==undefined&&!Array.isArray(s.purchaseQueue)) fail()
  for(const o of [s.job,...supplierPurchases(s),...s.contracts]) if(o&&!product(o.product)) fail()
  for(const p of supplierPurchases(s)) {
    if(!p||!Number.isSafeInteger(p.qty)||p.qty<0||(!p.qty&&!p.parts?.length)||!Number.isFinite(p.arrives)||p.arrives<0||
       p.ordered!==undefined&&(!Number.isFinite(p.ordered)||p.ordered<0||p.ordered>s.time||p.ordered>p.arrives)||
       p.cost!==undefined&&(!Number.isFinite(p.cost)||p.cost<0)||
       p.vendor!=null&&(!Number.isInteger(p.vendor)||!vendors[p.vendor])) fail()

    // Infer a missing booking date once, before traffic can push the arrival into another decade.
    p.ordered??=Math.min(s.time,supplierDeparture(p))
  }
  // Timers and transient items are never saved. A release must refer to an actual product.
  if(s.noticeBoard!==undefined) {
    if(!Array.isArray(s.noticeBoard)) fail()
    const seen=new Set()
    for(const n of s.noticeBoard) {
      if(typeof n?.key!=='string'||seen.has(n.key)||typeof n.text!=='string'||typeof n.panel!=='string'||
        !['success','warning','critical'].includes(n.level)) fail()
      if(n.key.startsWith('launch:')&&!product(Number(n.key.slice(7)))) fail()
      if(n.retrofits!==undefined&&!validMachineOffer(s,n)) fail()

      // Only the original notices can be saved. Rebuild combined cards from their dates.
      if(n.events!==undefined||n.key.startsWith('moment:')) fail()
      if(n.time!==undefined||n.month!==undefined) {
        if(n.level!=='success'||!Number.isFinite(n.time)||n.time<0||n.time>s.time||
          !Number.isSafeInteger(n.month)||n.month<0||n.month>s.month) fail()
      }
      seen.add(n.key)
    }
  }

  // Earlier saves have no proposals. Unaccepted terms are kept apart from signed work.
  if(s.proposals!==undefined) {
    if(!Array.isArray(s.proposals)||s.proposals.length>products.length) fail()
    const seen=new Set()
    for(const o of s.proposals) {
      if(!product(o?.product)||seen.has(o.product)||!s.skills.includes(o.product)||typeof o.name!=='string'||
        !Number.isSafeInteger(o.qty)||o.qty<1||!Number.isSafeInteger(o.due)||!Number.isFinite(o.price)||o.price<0) fail()
      seen.add(o.product)
    }
  }
  for(const o of s.contracts) {
    if(o?.extraDemand!==undefined&&(!Number.isSafeInteger(o.extraDemand)||o.extraDemand<1||o.extraDemand>=o.qty)) fail()
  }
  s.fittings??=originalFurniture(s.eastGate)
  if(Array.isArray(s.fittings)&&[5,7].includes(s.fittings.length)) {
    s.fittings.push(...originalFurniture(s.eastGate).slice(s.fittings.length))
  }
  if(!s.presses.every((p,i)=>Number.isInteger(p.buffer)&&p.buffer>=0&&validPressBuffer(s,s.presses,i))) fail()

  // Legacy side lines stored only the total. New saves must account for every moving or parked load.
  for(const line of [s.cart,...s.lines]) {
    const transit=line.transit??0
    const validLoad=n=>Number.isSafeInteger(n)&&n>=1&&n<=cartLimit(s).sets
    if(!Number.isSafeInteger(transit)||transit<0||!line.loads&&(line===s.cart&&transit||transit>6||line.parked)) fail()
    if(!line.loads) continue
    const loads=Object.entries(line.loads)
    const parked=line.parked??[]
    if(typeof line.loads!=='object'||Array.isArray(line.loads)||!Array.isArray(parked)||
      loads.some(([id,n])=>{
        const robot=robots.get(+id)
        return !validLoad(n)||!(/^\d+$/.test(id)||robot?.agent&&String(robot.serial)===id&&
          robot.lineId===(line===s.cart?0:line.id)&&!partTrip(s,robot))
      })||
      parked.some(c=>!validLoad(c?.qty)||c.cartSorted!=null&&(!validLoad(c.cartSorted)||c.cartSorted+c.qty>cartLimit(s).sets)||!Array.isArray(c.spot)||c.spot.length!==2||
        !c.spot.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<32))||
      loads.reduce((sum,[,n])=>sum+n,0)+parked.reduce((sum,c)=>sum+c.qty,0)!==transit) fail()
  }
  if(!Number.isFinite(s.cart.load)||s.cart.load<0||s.cart.load>cartLimit(s).sets) fail()
  if(s.cart.handoff!==undefined&&(!Number.isFinite(s.cart.handoff)||s.cart.handoff<0||s.cart.handoff>=1)) fail()
  if(!s.network||!Array.isArray(s.posts)||s.posts.length!==9||typeof s.replacement!=='boolean') fail()
  validateDistrict(s,fail)
  validateBrands(s,fail)
  validateMemories(s,fail)
  validateEditions(s,fail)
  validateLoads(s,fail)
  for(const b of s.partLoads||[]) if(b.worker<0&&!robots.get(b.worker)?.agent) fail()
  validateLift(s,fail)
  if(!validRemodel(s)) fail()
  validateVolumes(s,fail)
  validatePatents(s,fail)
  if(!validateVisits(s)) fail()
  const pastMonth=m=>Number.isSafeInteger(m)&&m>=0&&m<=s.month
  if(s.advisorMonth!==undefined&&!pastMonth(s.advisorMonth)) fail()
  if(s.dinner!==undefined&&(!pastMonth(s.dinner?.month)||!Number.isInteger(s.dinner.tier)||!staffDinners[s.dinner.tier])) fail()
  const advice=s.advice
  if(advice!==undefined&&(!advice||s.advisorMonth===undefined||!Object.hasOwn(stages,advice.stage)||
    !Number.isInteger(advice.product)||!products[advice.product]||typeof advice.reason!=='string'||advice.reason.length>160||
    !Number.isSafeInteger(advice.gap)||advice.gap<0||advice.started!==null&&!Number.isFinite(advice.started)||
    advice.order!==null&&(typeof advice.order!=='string'||advice.order.length>160))) fail()
  if(s.dinner?.seats!==undefined&&(!Number.isSafeInteger(s.dinner.seats)||s.dinner.seats<=0||
    !Number.isFinite(s.dinner.gain)||s.dinner.gain<=0||s.dinner.gain>staffDinners[s.dinner.tier].mood)) fail()
  if(s.dinner?.serving!==undefined&&![0,1,2,3].includes(s.dinner.serving)) fail()
  if(supplierPurchases(s).some(p=>p.lunchDue!==undefined&&!Number.isFinite(p.lunchDue))) fail()
  if(s.missedMeal!==undefined) {
    const m=s.missedMeal
    const serial=n=>Number.isSafeInteger(n)&&n>=0&&n<s.serial
    if(!pastMonth(m?.month)||!serial(m.receiver)||
        m.resolved!==undefined&&!pastMonth(m.resolved)||
        m.speakers!==undefined&&(!Array.isArray(m.speakers)||m.speakers.length!==2||
          !m.speakers.every(serial)||m.speakers[0]===m.speakers[1]||!pastMonth(m.reported))||
        m.reported!==undefined&&!m.speakers||
        [m.read,m.thanked].some(flag=>flag!==undefined&&flag!==true)) fail()
  }
  validateBoard(s,fail)
  validateMayor(s,fail)
  validateRail(s,fail)
  validateWater(s,fail)
  const measured=o=>o&&typeof o==='object'&&[o.usage??0,o.observed??0].every(Number.isFinite)&&
    (o.usage??0)>=0&&(o.usage??0)<=1&&(o.observed??0)>=0&&(o.observed??0)<=12
  if(![...s.objects,...s.presses].every(measured)||s.gauge&&!['pack','cart','lift'].every(k=>measured(s.gauge[k]))) fail()
  if(s.productionMode!==undefined&&(!Object.hasOwn(productionModes,s.productionMode)||s.productionMode==='jit'&&!hasTech(s,jitTech))) fail()
  for(const id of [s.paceStation,s.constraint]) if(id&&!stageKeys.includes(id)) fail()
  for(const rack of s.objects) if(rack.type==='buffer'&&rack.port!==undefined&&!['in','out'].includes(rack.port)) fail()
  const rackNumber=n=>Number.isSafeInteger(n)&&n>=0
  const validRackKey=id=>{
    if(typeof id!=='string') return false
    const [queue,serial]=id.split('@')
    if(id!==queue&&(!/^[1-9]\d*$/.test(serial)||Number(serial)>s.assetSerial||id!==queue+'@'+serial||!queue.startsWith('part-'))) return false
    const intake=/^slot-\d+-(blank|[a-z]+)$/.exec(queue)
    return stageKeys.includes(queue)||/^line-\d+$/.test(queue)||
      intake&&(intake[1]==='blank'||Object.hasOwn(departments,intake[1]))||
      queue.startsWith('part-')&&Object.hasOwn(departments,queue.slice(5))||
      /^in-[1-9]\d*$/.test(queue)&&+queue.slice(3)<=s.assetSerial
  }
  const validRackGood=id=>typeof id==='string'&&(/^raw-\d+$/.test(id)?!!products[+id.slice(4)]:validRackKey(id)&&!id.includes('@'))
  for(const rack of s.objects) if(rack.type==='buffer') {
    const d=rack.drain
    if(d!==undefined&&(!d||!['in','out','sell'].includes(d.target)||!Number.isFinite(d.at)||d.at<0||d.at>s.time)) fail()
    if(rack.station!=null&&!validRackKey(rack.station)) fail()
    if(rack.good!=null&&!validRackGood(rack.good)) fail()
    if(rack.movements!==undefined&&(!Array.isArray(rack.movements)||rack.movements.length>20000||
      rack.movements.some(e=>!Array.isArray(e)||e.length!==5||!rackNumber(e[0])||!Number.isSafeInteger(e[1])||
        !validRackGood(e[2])||typeof e[3]!=='string'||!/^[a-z0-9-]{0,40}$/.test(e[3])||!rackNumber(e[4])))) fail()
    if(rack.connections!==undefined&&(!Array.isArray(rack.connections)||rack.connections.length>810||
      rack.connections.some(id=>!validRackKey(id))||new Set(rack.connections).size!==rack.connections.length||
      rack.station!==rack.connections[0]?.split('@')[0])) fail()
  }
  if(s.reorderProduct!=null&&!product(s.reorderProduct)) fail()
  if(s.researchGoal!==undefined&&!technique(s.researchGoal)) fail()
  if(s.research) {
    const {id,remaining,months,started}=s.research
    if(!technique(id)||!Number.isFinite(remaining)||remaining<=0) fail()
    if(months!==undefined&&(!Number.isInteger(months)||months<=0||months<remaining)) fail()
    if(started!==undefined&&(!Number.isFinite(started)||started<0||started>s.time)) fail()
  }
  const done=s.completedResearch
  if(done!=null&&(!technique(done)||!hasTech(s,done))) fail()
  if(s.firstResearch!=null&&(!technique(s.firstResearch)||!hasTech(s,s.firstResearch)||
    !s.firstResearch||techProduct(s.firstResearch)===s.foundingProduct)) fail()
  s.doors=new Set(s.doors)
}

// A kit can be in a machine, in its output bin, or consumed downstream, never in two places.
function validateShop(p,fail,recipe=worksRecipes[siteFor(p).product]) {
  if(!recipe||!p.shop) fail()
  const {tools,assembly}=p.shop
  if(!Array.isArray(tools)||tools.length!==recipe.stages.length||
     !Number.isFinite(assembly)||assembly<0||assembly>=1||!p.started&&assembly) fail()
  const expected=[]
  for(const [i,{type,count,input}] of recipe.stages.entries()) {
    const tool=tools[i]
    if(tool?.type!==type||typeof tool.paused!=='boolean'||!Number.isFinite(tool.progress)||
       tool.progress<0||tool.progress>1||!p.started&&tool.progress) fail()
    expected.push(tool.progress===1?count:0)
    if(tool.progress&&input>=0) expected[input]-=count
  }
  if(assembly) for(const i of recipe.kit) expected[i]--
  if(expected.some((qty,i)=>qty<0||qty!==tools[i].stock)) fail()
}

// Validate route endpoints, remaining cargo and motion before the first frame after import.
function validateDistrict(s,fail) {
  const n=s.network
  const natural=x=>Number.isSafeInteger(x)&&x>=0
  const stock=a=>Array.isArray(a)&&a.length===products.length&&a.every(natural)
  if(!stock(s.stock)||!Array.isArray(n.plants)||n.plants.length<foundingWorks||n.plants.length>=sites.length||!n.parts||!n.clients||
     !Array.isArray(n.routes)||!Array.isArray(n.trips)||!Array.isArray(n.upgrades)||!Number.isFinite(n.reputation)) fail()
  validateCharters(s,fail)
  validateClients(s,n.clients,natural,fail)

  // Older saves only have the printed decision. Never infer a historical bid from today's market.
  if(n.tenderResult!==undefined) {
    const b=n.tenderResult
    if(!b||!natural(b.month)||b.month>s.month||b.round!==tenderRound(b)||b.round!==n.round||
       !natural(b.product)||!products[b.product]||!natural(b.qty)||!b.qty||!natural(b.due)||b.due<b.month||
       !Number.isFinite(b.price)||b.price<0||!tenderDiscounts.includes(b.discount)||!natural(b.threshold)||!b.threshold||
       !natural(b.reputation)||b.reputation>100||!natural(b.orders)||!natural(b.late)||b.late>b.orders||
       typeof b.name!=='string'||!b.name||typeof b.rival!=='string'||!b.rival) fail()
  }
  if(n.traffic!==undefined) {
    const road=n.traffic
    if(!road||!Number.isFinite(road.seconds)||!Array.isArray(road.cars)||road.cars.length>streetCarLimit) fail()
    const waiting=roadWaitActors(s)
    if(waiting.filter(actor=>actor.roadEscape===true).length>1||waiting.some(actor=>
      actor.roadWait!==undefined&&(!Number.isFinite(actor.roadWait)||actor.roadWait<0||actor.roadWait>roadEscapeDelay)||
      actor.roadEscape!==undefined&&(actor.roadEscape!==true||!(actor.roadWait>=roadEscapeDelay-1e-8))||
      actor.roadRecovery!==undefined&&(actor.roadRecovery!==true||!(actor.roadWait>=roadEscapeDelay-1e-8)))) fail()
    if(road.walkers!==undefined) {
      if(!Array.isArray(road.walkers)||road.walkers.length>walkerLimit) fail()
      for(const w of road.walkers) {
        if(!w||!natural(w.lane)||!walkingLanes[w.lane]||!Number.isSafeInteger(w.serial)||
          !Number.isFinite(w.p)||Math.abs(w.p)>streetLimit||typeof w.waiting!=='boolean') fail()
      }
    }
    for(const car of road.cars) {
      if(car?.passenger!==undefined&&!Number.isSafeInteger(car.passenger)) fail()
      if(!car||!natural(car.lane)||!streetLanes[car.lane]||!Number.isFinite(car.p)||Math.abs(car.p)>streetLimit||
         !Number.isFinite(car.speed)||car.speed<0||car.speed>streetLanes[car.lane].speed) fail()

      // Cars saved before the model change pick a contemporary body on their next draw.
      if(car.model!==undefined&&!carReleases.some(([id])=>id===car.model)) fail()
      if(car.scooter!==undefined&&(car.lane!==2||s.month<scooterDebut||![1,2].includes(car.scooter))) fail()
    }
    const dock=road.shipment?.dock
    if(road.shipment?.loading&&road.shipment.event!==truckEvent(s)) fail()
    if(dock!==undefined&&(!natural(dock)||dock<6||dock>13)) fail()
    const retreat=road.shipment?.retreat
    if(retreat!==undefined&&!['back','hold','return','skipped'].includes(retreat)) fail()
    const retreatUntil=road.shipment?.retreatUntil
    if(retreat&&retreat!=='skipped') {
      if(!Number.isFinite(retreatUntil)||retreatUntil>s.time+shippingRetreatLimit/secondsPerDay+1e-8) fail()
    } else if(retreatUntil!==undefined) fail()
    for(const key of ['receipt','shipment','fire']) {
      const hold=road[key]
      if(hold!==undefined&&(!hold||!Number.isFinite(hold.event)||!Number.isFinite(hold.delay)||hold.delay<0)) fail()
    }
  }
  if(s.streetPoll!==undefined) validateStreetPoll(s,fail)
  if(!n.upgrades.every(i=>natural(i)&&techProduct(i)===null&&techniques[i])) fail()
  if(s.eastGate!==undefined&&(s.eastGate!==true||!s.extendedHall)) fail()
  if(s.extendedHall!==undefined&&(s.extendedHall!==true||!deedParcels(s).every(i=>s.parcels.includes(i)))) fail()
  if(!s.parcels.every(i=>natural(i)&&plots[i])||s.plots!==s.parcels.length||new Set(s.parcels).size!==s.plots) fail()
  for(const [key,qty] of Object.entries(n.parts)) {
    if(!Object.hasOwn(departments,key)||!natural(qty)||qty>savedOutputLimit(s,'part-'+key,partCapacity)) fail()
  }
  for(const [type,qty] of Object.entries(n.supplied||{})) {
    if(!Object.hasOwn(departments,type)||!natural(qty)) fail()
  }
  for(const load of [...supplierPurchases(s),s.receipt]) if(load?.parts!==undefined) {
    if(!natural(load.qty)||!natural(load.product)||!products[load.product]||!Array.isArray(load.parts)||!load.parts.length) fail()
    const seen=new Set()
    for(const item of load.parts) {
      if(!item||!partLists[load.product].includes(item.type)||substitutesRaw(load.product,item.type)||seen.has(item.type)||
        !natural(item.qty)||!item.qty) fail()
      seen.add(item.type)
    }
  }
  if(n.worksElapsed!==undefined&&(!Number.isFinite(n.worksElapsed)||n.worksElapsed<0||n.worksElapsed>=.125)) fail()
  if(n.worksDays!==undefined&&(!Number.isFinite(n.worksDays)||n.worksDays<0)) fail()
  validateLand(s,fail)
  validateManagement(s,fail)
  validateSiteBooks(s,fail)
  validateCashBook(s,fail)
  validateCompetition(s,fail)
  for(const [i,p] of allPlants(s).entries()) {
    if(i<n.plants.length&&p.id!==i+1) fail()
    if(p.shop!==undefined) validateShop(p,fail)
    if(p.director!==undefined&&(p.director!==true||!p.owned)) fail()
    if(!stock(p.stock)||![1,2,3].includes(p.level)||!natural(p.ask)||!p.ask||typeof p.owned!=='boolean'||!natural(p.counter)) fail()
    if(sites[p.id]&&p.id>foundingWorks&&year(s)<openingYear(siteFor(p))) fail()
    if(p.shares!==undefined&&(!natural(p.shares)||p.shares>100||p.owned!==(p.shares>=51))) fail()
    if(![p.paid,p.opening,p.earnings,p.transfers,p.profit,p.dividend].every(v=>v===undefined||Number.isFinite(v))) fail()
    if(siteFor(p).product!==undefined&&(![p.finished,p.sold,p.completed,p.nextSales].every(natural)||
       !Number.isFinite(p.work)||p.work<0||p.work>=1||typeof p.sourceLocal!=='boolean'||typeof p.started!=='boolean')) fail()
    if(p.offer&&(p.owned||!natural(p.offer.amount)||!natural(p.offer.limit)||!Number.isFinite(p.offer.reply))) fail()
  }
  for(const list of [n.trips,n.routes]) {
    const seen=new Set()
    for(const t of list) {
      const pair=t.from+'-'+t.to
      if(!natural(t.from)||!natural(t.to)||!siteOwned(s,t.from)||!siteOwned(s,t.to)||t.from===t.to||seen.has(pair)||
         !natural(t.material)||!products[t.material]||!natural(t.type)||!vehicles[t.type]) fail()
      seen.add(pair)
      if(list===n.routes) {
        if(t.waiting!==undefined&&(!Number.isFinite(t.waiting)||t.waiting<0||t.waiting>s.time)||!validService(t)||t.next!==undefined&&(!natural(t.next)||t.next>s.month+(t.interval||1))||
           t.missed!==undefined&&!Object.hasOwn(missedTrips,t.missed)) fail()
      } else {
        if(t.fee!==undefined&&(!natural(t.fee)||t.fee>vehicles[t.type].cost)) fail()
        if(t.departure!==undefined&&!natural(t.departure)) fail()
        const path=t.returning?itinerary(t.to,t.from):itinerary(t.from,t.to)
        if(t.cost!==undefined&&(!Number.isFinite(t.cost)||t.cost<0)) fail()
        if(!natural(t.qty)||t.qty<1||t.qty>tripLimit(t)||!natural(t.leg)||t.leg>=path.length-1||
           !Number.isFinite(t.offset)||t.offset<0||t.offset>tripPose(t).length||!Number.isFinite(t.wait)||
           t.queued!==undefined&&typeof t.queued!=='boolean') fail()
      }
    }
  }

  // Old snapshots could have several trucks on the very same spot. Preserve each load and route.
  if(!n.traffic&&n.trips.length>1) {
    const placed=[]
    for(const t of n.trips) if(!t.queued) {
      const body=fleetBody(t)
      if(placed.some(other=>roadOverlap(body,other,.1))) t.queued=true
      else placed.push(body)
    }
  }
}

// A renewal follows its signed predecessor exactly. Unreleased lots cannot be duplicated by loading.
function validateClients(s,clients,natural,fail) {
  if(typeof clients!=='object'||Array.isArray(clients)) fail()
  const lot=o=>o&&natural(o.product)&&products[o.product]&&natural(o.qty)&&o.qty>0&&Number.isFinite(o.price)&&o.price>=0
  for(const [name,client] of Object.entries(clients)) {
    if(!name||!client||!natural(client.orders)||!natural(client.late)||client.late>client.orders) fail()
    const history=client.history??[]
    if(!Array.isArray(history)||history.length>8||!history.every(h=>lot(h)&&natural(h.month)&&natural(h.income)&&
       natural(h.penalty)&&typeof h.late==='boolean')) fail()
    const c=client.contract
    if(!c) continue
    const valid=o=>lot(o)&&o.name===name&&s.skills.includes(o.product)&&natural(o.start)&&natural(o.end)&&
      natural(o.next)&&natural(o.interval)&&o.interval>0&&o.end===o.start+4*o.interval&&
      o.next>s.month&&o.next<=o.end&&(o.next-o.start)%o.interval===0
    if(!valid(c)||c.start>s.month||c.next>s.month+c.interval) fail()
    const r=c.renewal
    if(r&&(!valid(r)||r.renewal||r.start!==c.end||r.next!==r.start)) fail()
  }
}

// Optional records remain absent in older companies. Never let a malformed price poison later settlements.
function validateOrderValues(s,fail) {
  const money=n=>Number.isFinite(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER
  const whole=n=>money(n)&&Number.isSafeInteger(n)
  const clock=t=>money(t)&&t<=Math.max(s.time,s.month*MONTH)
  const margin=n=>Number.isFinite(n)&&Math.abs(n)<=Number.MAX_SAFE_INTEGER
  if(s.mainMargins!==undefined&&(!Array.isArray(s.mainMargins)||s.mainMargins.length>2||!s.mainMargins.every(margin))) fail()
  if(s.accounts.some(a=>a?.mainMargin!==undefined&&!margin(a.mainMargin))) fail()
  if(s.accounts.some(a=>a?.lineMargin!==undefined&&!margin(a.lineMargin))||
     s.lines.some(l=>l.paidMargin!==undefined&&!margin(l.paidMargin))) fail()
  if(s.onTime!==undefined&&(!Number.isSafeInteger(s.onTime)||s.onTime<0||s.onTime>5)) fail()
  if(s.purchasesLearned!==undefined&&(!Number.isSafeInteger(s.purchasesLearned)||s.purchasesLearned<0||s.purchasesLearned>3)) fail()
  if(s.foundingWealth!==undefined&&!Number.isFinite(s.foundingWealth)) fail()
  const first=s.firstDecorated
  if(first!==undefined&&(!first||!whole(first.qty)||first.qty===0||!whole(first.income)||!whole(first.due)||
     !whole(first.penalty)||!money(first.actual)||first.due>s.month+2)) fail()
  if(s.freight!==undefined&&!Array.isArray(s.freight)) fail()

  // A reserved side pallet belongs to one open lot from the bench to the truck.
  const sideLots=[...s.lines,...(s.freight||[])]
  for(const lot of sideLots) if(lot.truckReady!==undefined) {
    if(!boxedGoods(lot)||!whole(lot.truckReady)||lot.truckReady<hauled(lot)||
      !whole(lot.qty)||lot.truckReady>lot.qty-(lot.remaining||0)) fail()
    if(lot.dispatchPoint!==undefined&&(!Array.isArray(lot.dispatchPoint)||lot.dispatchPoint.length!==2||
      !lot.dispatchPoint.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<64))) fail()
  }
  const pallet=s.sideDispatch
  if(pallet!==undefined) {
    const lot=sideLots.find(o=>o.lotId===pallet?.lotId)
    if(!lot||lot.truckReady===undefined||!whole(pallet.n)||!pallet.n||pallet.n>motorLoad('lift',ownedMotor(s,'lift'))||
      pallet.n+lot.truckReady>lot.qty-(lot.remaining||0)||!['collect','carry','stage','pickup','forks'].includes(pallet.stage)||
      ['pickup','forks'].includes(pallet.stage)&&s.lift?.load||
      pallet.stage==='pickup'&&s.lift?.progress>=.5||
      pallet.stage==='forks'&&s.lift?.progress<.5) fail()
  }
  if(s.sideDispatchNext!==undefined&&s.sideDispatchNext!==true) fail()

  // Old saves only record a dedicated pickup or a single product. Mixed trips retain a bounded, inert receipt.
  const trip=s.shipment
  if(trip?.items!==undefined||trip?.departed!==undefined) {
    const truckCapacity=motorLoad('truck',trip.motor)
    if(!clock(trip.departed)||!Array.isArray(trip.items)||!trip.items.length||trip.items.length>truckCapacity||
        trip.id!==trip.items[0]?.product||trip.total!==truckCapacity||trip.n>truckCapacity) fail()
    let units=0
    for(const item of trip.items) {
      if(!item||!whole(item.product)||!boxedGoods(item)||!whole(item.now)||!item.now||
          !whole(item.done)||!whole(item.qty)||item.now>item.done||item.done>item.qty||
          !whole(item.line)||typeof item.customer!=='string'||item.due!=null&&!whole(item.due)) fail()
      units+=item.now
    }
    if(units!==trip.n) fail()
  }
  for(const lot of [s.runout,s.job,...s.lines,...(s.freight||[])]) {
    if(lot?.volumeSent!==undefined&&(!whole(lot.volumeSent)||lot.volumeSent!==hauled(lot)||lot.volumeSent>=lot.qty)) fail()
    if(lot?.hauled===undefined) continue
    const ready=lot===dispatchLot(s)?loadedMain(s):lot===s.job?0:lot.qty-(lot.remaining||0)
    if(!whole(lot.hauled)||!whole(lot.qty)||!whole(ready)||!boxedGoods(lot)||lot.hauled>=lot.qty||
        lot.hauled>ready||lot.hauled<(lot.firstDrop?.qty||0)) fail()
  }
  for(const order of [s.runout,s.job,...s.orderQueue,...s.lines,...(s.freight||[]),s.lastBill,first]) {
    if(!order) continue
    const {estimate,actual,charges,accounted,sample}=order
    if(estimate!==undefined&&(!estimate||!whole(estimate.income)||!money(estimate.cost))) fail()
    if(actual!==undefined&&!money(actual)||accounted!==undefined&&!clock(accounted)) fail()
    if(sample!==undefined&&(!sample||!clock(sample.time)||!whole(sample.qty)||sample.qty>order.qty)) fail()
    if(charges===undefined) continue
    if(!money(actual)||!charges||typeof charges!=='object'||Array.isArray(charges)||
       Object.entries(charges).some(([key,value])=>!Object.hasOwn(lotCosts,key)||!money(value))) fail()
    const untracked=actual-costTotal(charges)
    if(untracked<-.01||order===first&&untracked>.01) fail()
  }
}
