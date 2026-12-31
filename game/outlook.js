'use strict'

// Pin the destination, never the estimate. A new recruit or a takeover may change the route.
function setResearchGoal(s,id) {
  if(s.lost) return
  if(id===undefined) delete s.researchGoal
  else if(Number.isInteger(id)&&techniques[id]) s.researchGoal=id
}

// Compare plans on the same calendar. Each settlement can advance only the occupied laboratory.
function researchGoalPlan(s,id=s.researchGoal,ahead=s.patents?.ahead) {
  if(!Number.isInteger(id)||!techniques[id]) return
  return {id,...researchSchedule(s,[id],ahead)}
}

// A retrofit can need several discoveries. Their shared prerequisites run only once in the same lab.
function researchSchedule(s,goals,ahead=s.patents?.ahead) {
  const path=[...new Set(goals.flatMap(id=>researchPath(s,id).steps))]
  const opening=k=>releaseMonth(researchYear(s,k,ahead))
  const standard=k=>releaseMonth(standardYear(k))
  const known=new Set()
  const pending=new Set(path)
  for(const k of path) for(const parent of requirements(k)) if(hasTech(s,parent)) known.add(parent)

  // A prerequisite that will be public before its first use never needs a paid experiment.
  const needed=new Set(goals)
  for(const k of [...path].reverse()) if(needed.has(k)) {
    for(const parent of requirements(k)) if(opening(k)<standard(parent)) needed.add(parent)
  }
  const steps=[]
  let cost=0,work=0,clock=s.month
  if(pending.size&&s.research) {
    const current=s.research.id
    const end=Math.min(clock+labDuration(s,current),Math.max(...goals.map(standard)))
    steps.push({id:current,start:clock,end,cost:0,work:end-clock,wait:0,running:true,required:pending.has(current)})
    pending.delete(current)
    work+=end-clock
    clock=end
  }

  // Free releases on other branches may overlap paid work. Only idle months count as waiting.
  while(pending.size) {
    let pick,at=Infinity,free=false
    for(const k of pending) {
      const start=!needed.has(k)||requirements(k).some(parent=>pending.has(parent))?Infinity:Math.max(clock,opening(k))
      const release=standard(k)
      if(release<=start&&release<at) {pick=k;at=release;free=true}
      if(start<release&&start<at) {pick=k;at=start;free=false}
    }
    const now=Object.assign(Object.create(s),{month:at})
    const duration=free?0:labDuration(now,pick)
    const end=at+duration
    if(!free&&end>=standard(pick)) {
      needed.delete(pick)
      continue
    }
    const quote=free?null:researchQuote(now,pick)
    steps.push({id:pick,start:at,end,cost:quote?.cost||0,work:duration,wait:Math.max(0,at-clock),public:free,quote})
    pending.delete(pick)
    cost+=quote?.cost||0
    work+=duration
    clock=Math.max(clock,end)
  }
  const total=clock-s.month
  const next=steps.find(step=>!step.public&&!step.running)?.id
  return {next,cost,wait:total-work,work,total,steps,known:[...known],end:clock}
}

function launchTiming(s,id) {
  const {site}=productionRecipe(id)
  const tools=usesFoundingLine(s,id)?s.presses:[installedFinish(s,id)]
  const added=tools[0]?[]:[footprint(finishType(id),0,0,0)]
  const facility=site==='dock'?!hasDock(s):site==='rail'&&!s.rail
  const cost=finishBudget(s,id)
  const build=cost?remodelDuration(added,tools.filter(o=>o?.removed),facility):0
  const yard=site==='dock'?s.water:site==='rail'?s.rail:null
  const pending=Math.max(0,...tools.concat(yard).map(o=>(o?.buildUntil||0)-s.time))
  return {cost,build,pending}
}

// Use today's price and real queues. Never project a protected market or count an expired offer.
function launchOutlook(s,id,early,normal) {
  const {cost,build,pending}=launchTiming(s,id)
  const queue=scheduleOrders(s)
  const last=[...queue.values()].at(-1)
  const ready=plan=>Math.max((last?.load??s.time)/MONTH,(s.time+pending)/MONTH,
    Math.max(s.time/MONTH,plan.end)+build/MONTH)
  const start=ready(early)
  const headStart=Math.max(0,ready(normal)-start)
  const buyer=automaticOrder(s,id)
  const order=buyer.due>=Math.floor(start)?buyer:marketLot(s,id)
  const estimate=orderCost(s,order)
  const capacity=estimate.plan.rate
  const demand=demandFor(s,id)
  const rivals=allPlants(s).filter(p=>p.open&&!p.owned&&siteFor(p).product===id).length
  const lots=Math.floor(headStart*Math.min(capacity,demand/(1+rivals),order.qty)/order.qty)
  const units=lots*order.qty
  const benefit=lots*estimate.net-(early.cost-normal.cost)
  return {start,cost,build,pending,order,capacity,demand,rivals,headStart,units,benefit,
    issue:last?.issue||estimate.plan.inputs.issue}
}

// Show the cost of the available filing route without ever opening the patent office on a preview.
function patentOutlook(s,id,end) {
  const key=patentKey(id)
  const record=s.patents?.cases[key]
  const free=(s.patents?.lawyers||0)-patentWorkload(s)
  if(!record&&(hasTech(s,id)||end>=releaseMonth(standardYear(id)))&&s.research?.id!==id) return
  const review=(record?.filed??end)+patentReview
  return {cost:patentCost(key),key,free,review,expiry:review+patentTerm,state:record&&patentState(s,record)}
}

// Compare the same staffed shift with and without one upgrade. An unused lathe cannot speed up assembly.
function processOutput(s,id,type,enabled) {
  const upgrade=s.network.upgrades.filter(k=>k!==id)
  const objects=type?s.objects.filter(o=>o.type!==type):s.objects
  if(enabled) {
    upgrade.push(id)
    if(type==='crane') {
      const dock=activeDock(s,'Versand')
      if(dock) {
        const crane=craneSite(dock)
        const site={...s,objects,money:Infinity,network:{...s.network,upgrades:upgrade}}
        if(!buildingIssue(site,crane)) objects.push(crane)
      }
    } else if(type) objects.push({...mainTables(s)[0],type})
  }
  const plan={...s,network:{...s.network,upgrades:upgrade},objects,packSpeed:1,liftSpeed:1,travel:1,output:1}
  const current={...s,packSpeed:1,liftSpeed:1,travel:1,output:1}
  applyUpgrades(plan)
  applyUpgrades(current)
  for(const key of ['travel','liftSpeed','output','packSpeed']) {
    plan[key]*=(s[key]??current[key])/current[key]
  }
  const capacity=mainCapacity(plan)
  const limit=stageKeys.reduce((a,b)=>capacity[b]<capacity[a]?b:a)
  let rate=capacity[limit],label=stages[limit].name
  for(const stage of worksRecipes[s.product].stages) {
    if(s.network.buyParts&&!substitutesRaw(s.product,stage.type)) continue
    const producers=objects.filter(o=>o.type===stage.type)
    if(!producers.length&&substitutesRaw(s.product,stage.type)) continue
    let speed=0
    for(const o of producers) {
      const w=s.workers.find(w=>w.serial===o.operator)
      if(w&&!o.stopped&&o.health>0&&!(o.buildUntil>s.time)) speed+=departmentRate(plan,o,w)*MONTH/stage.count
    }
    if(speed<rate) {rate=speed;label=departments[stage.type][0]}
  }
  return {capacity,rate,label}
}

// Released stock means fewer future purchases, not a liquidation or immediate cash income.
function jitOutlook(s) {
  const id=s.product
  const price=s.stockPrices?.[id]??products[id].cost
  const level=purchaseTrigger(s)
  const released=Math.max(0,availableBlanks(s,id)-level-jitRefill)
  const forecast=stockForecast(s,id)
  const loads=incomingSupplies(s,id),comparison=supplyComparison(forecast,loads)
  const eta=comparison?.incoming??suppliesInUseOrder(loads)[0]
  const lead=supplierLeadDays(s,id)
  const delivery=eta?supplyReadyIn(eta)/secondsPerDay:lead+purchaseSlotWait(s)
  const cover=forecast.cover===null?null:forecast.cover/secondsPerDay
  const short=comparison?.late??(cover!==null&&cover<delivery&&forecast.qty<forecast.needed)
  const risk=s.embargo===s.vendor&&!eta||short||productionPace(s,id).rate*lead/MONTH>level
  return {id,tied:s.stock[id]*price,released,value:released*price,level,delivery,risk,cover}
}

function processOutlook(s,id) {
  const type=Object.keys(devices).find(key=>devices[key][2]===id)
  const cost=type&&!s.objects.some(o=>o.type===type)?devices[type][1]:id===railTech&&!s.rail?railCost:0
  const active=type?deviceActive(s,type):id===railTech?!!s.rail:id===jitTech?useJit(s):hasTech(s,id)
  const q={type,cost,active}
  if(id===jitTech) return {...q,stock:jitOutlook(s)}
  if(id===11) return {...q,label:'Wartung',before:serviceDuration(false),after:serviceDuration(true)}
  if(id===12) {
    const bare={...s,network:{...s.network,upgrades:s.network.upgrades.filter(k=>k!==id)}}
    const before=tripPrice(bare,1)
    return {...q,label:vehicles[1].name,before,after:tripPrice({...bare,network:{...bare.network,upgrades:[...bare.network.upgrades,id]}},1)}
  }
  if(id===13) {
    const first=activeStations(s)[0]
    return {...q,label:'Ausschuss',before:first.speed>1?scrapRisk(first.health)*100:0,after:0}
  }
  if(id===railTech) return {...q,label:'Güterzug',before:0,after:railLoad*(s.rail?.cars||2)}
  const base=processOutput(s,id,type,false),withUpgrade=processOutput(s,id,type,true)
  const key=cartStages.some(t=>t.id===id)?'cart':{9:'pack',10:'lift',14:'cart',16:'pack'}[id]
  return {...q,base,withUpgrade,key}
}
