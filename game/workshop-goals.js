'use strict'

// The picture belongs to the workshop, even when the last lesson is about money.
function workshopBanner() {
  return '<div class="workshop-banner"><b>Die erste Werkstatt</b></div>'
}

function workshopProgress(s) {
  return '<section class="workshop-progress">'+workshopBanner()+workshopReceipts(s)+'</section>'
}

// A different next action never changes the picture of a pinned goal.
function workshopPicture(s,goal,quote) {
  if(goal.missing) return ''
  const lesson=goal.step||goal.key
  let picture
  switch(lesson) {
    case 'flow':picture=workshopFlow(s);break
    case 'layout':picture=workshopPassage(s,quote,goalCaption(goal));break
    case 'order':picture=workshopOffer(s);break
    case 'supply':picture=workshopSupplies(s);break
    case 'care':picture=workshopService(s);break
    case 'paidStreak':picture=workshopProgress(s)+workshopReview(s);break
    case 'profit':picture=workshopProfit(s);break
    case 'buying':picture=workshopPurchases(s);break
  }
  return picture?'<section class="workshop-picture" data-step="'+lesson+'">'+picture+'</section>':''
}

function workshopTruck(s) {
  return motorPicture(s,'truck',ownedMotor(s,'truck'))
}

// Material is already paid for while the lorry is still outside. Finished and loaded are distinct counts.
function workshopFlow(s) {
  const product=products[s.product],press=activeMachines(s).find(o=>!o.removed)
  const station=press?'<canvas data-goal-machine="'+machineKey(press)+'"></canvas>':toolMark('machines')
  const packed=packedOnLine(s,s.job)
  const stop=(art,label,value)=>'<div>'+art+'<b>'+label+'</b><small>'+value+'</small></div>'
  return '<b>'+s.job.qty+' × '+product.name+'</b><div class="workshop-path">'+
    stop(sampleImage(s.product,true),product.material,blankTruck(s,s.product)?'Unterwegs':'Vorrat')+
    stop(station,'Fertigung',press?.name||buildables[press?.type]?.[0]||'—')+
    stop(sampleImage(s.product,false),'Verpackt',packed+' / '+s.job.qty)+
    stop(workshopTruck(s),'Verladen',s.delivered+' / '+s.job.qty)+'</div>'
}

// The two ticks describe the physical crossing and the shift plan, regardless of the trial result.
function workshopPassage(s,quote,caption) {
  if(!openingCrossing(s)) return ''
  const door='<span data-plan="door"><canvas aria-hidden="true"></canvas></span>'
  const pair=[employee(s,5),employee(s,6)].filter(Boolean)
  const team=pair.length?pair.map(w=>personnelFace(w,s)).join(''):toolMark('safe')
  const built=openDoorCount(s)>1
  const tick='<i>✓</i>'
  const cost=quote?(quote.issue||mark(quote.cost)):''
  const time=quote&&!quote.issue?'<small>Bauzeit · '+countdown(quote.duration)+' s</small>':''
  const pending=s.doorWork?.length?countdown(s.doorWork[0].buildUntil-s.time)+' s':cost
  return '<b>'+caption+'</b><div class="workshop-choices">'+
    '<div>'+door+'<b>Zweite Tür</b><strong>'+(built?tick:pending)+'</strong>'+time+'</div>'+
    '<div><span>'+team+'</span><b>Pausen versetzen</b><strong>'+(s.talks?'0 M':tick)+'</strong>'+
    (s.talks?'<small>Stimmung kann sinken</small>':'')+'</div></div>'
}

// A live control has observed the same days. A cached forecast is for the full month only.
function workshopComparison(s) {
  const check=s.passageCheck
  if(!check) return ''
  const days=Math.min(MONTH,Math.floor(s.time-check.time))
  const after=Math.max(0,s.delivered-check.loaded)
  const name=check.action==='door'?'Zweite Tür':'Pausen versetzt'
  const counts=check.control?workshopBars('Abwarten',check.control.delivered-check.loaded,name,after,n=>n+' Stück'):
    row(name,after+' Stück')
  return panelFold('passage-trial','Probelauf','<div class="workshop-count">'+row('Verladen',days+' / '+MONTH+' Tage')+
    meter(100*days/MONTH)+counts+'</div>')
}

function workshopQuote(cost,margin) {
  return row('Kosten · Schätzung',bankMark(cost))+row('Marge · Schätzung',profitLabel(margin))
}

function workshopOffer(s) {
  const id=s.product,order=automaticOrder(s,id)
  const {income,net,minimum,issue}=openingBudget(s,id,order)
  const due=order.spot?'Der Käufer zahlt bei Abholung.':'Lieferfrist · '+dateAt(order.due)
  const quote=workshopQuote(bankAmount(income-net),net)+
    (issue?'<small class="loss">'+issue+'</small>':minimum<0?row('Fehlbetrag',unitMark(-minimum)):'')
  return '<div class="workshop-offer">'+sampleImage(id,false)+'<div><b>'+order.name+'</b>'+
    '<div>'+order.qty+' × '+products[id].name+'</div><small>'+due+'</small></div></div>'+quote
}

// The parts buyer and mechanic can check the current job without seeing a second goal.
function workshopEstimate(s) {
  const order=workshopOrder(s)
  if(!order) return ''
  const {qty,cost,margin}=receiptFigures(order)
  const totals=cost==null?'':workshopQuote(cost/100,margin/100)
  return panelFold('own-payments','Abrechnung zeigen',row(order.name,qty+' × '+products[order.product].name)+totals)
}

function workshopReview(s) {
  const entry=orderEntries(s).find(e=>followUpOrder(e.order))
  if(!entry||workshopInvoice(s)) return ''
  const {order}=entry
  const label=entry.stage==='queued'?'Warteliste':entry.stage==='pickup'?'Wartet auf Abholung':'Noch zu verladen'
  const qty=entry.stage==='pickup'?order.qty:order.qty-entry.done
  return row(label,qty+' × '+products[order.product].name)+meter(100*entry.done/order.qty)
}

// The purchasing challenge measures received loads, independently of today's supplier quote.
function workshopPurchases(s) {
  const received=s.purchasesLearned||0
  return '<div class="workshop-stock">'+workshopTruck(s)+'<div><b>Wareneingang</b>'+meter(100*received/3)+'</div></div>'
}

// Compare the same affordable basket at each supplier. The notch is the point at which stock runs out.
function workshopSupplies(s) {
  const id=s.product,stock=stockForecast(s,id)
  const {missing,planned}=purchaseWindow(s,stock)
  const next=stockLocations(s,stock).inbound
  const values=[['Vorrat',stock.qty],['Unterwegs',next],['Fehlt',missing]]
  const short=Math.max(0,stock.needed-stock.qty-next)
  const status=n=>n?tr('Fehlt')+' · '+n:'✓ '+tr('Bedarf gedeckt')
  const orders=planned?row('Laufende Aufträge',status(short))+row('Folgeauftrag',status(missing-short)):''
  const material='<div class="workshop-stock">'+sampleImage(id,true)+'<div><b>'+products[id].material+'</b>'+
    '<div>'+values.map(([label,n])=>'<span>'+label+' <b>'+n+'</b></span>').join('')+'</div></div></div>'+orders
  const quotes=materialQuotes(s,id)
  if(!quotes) return material
  const {rows,cover,qty}=quotes
  const longest=Math.max(cover,...rows.map(q=>motionSeconds(q.days)))
  const scale=seconds=>100*seconds/longest+'%'
  const vendors=rows.map(({name,cost,days,late,usable,vendor})=>{
    const text=vendor===s.embargo?'Lieferant gesperrt':!usable?'Zu wenig Geld':late?'Lieferlücke':''
    const clock='<span class="workshop-track" aria-hidden="true" style="--limit:'+scale(cover)+'">'+
      '<i style="width:'+scale(motionSeconds(days))+'"></i></span>'
    return '<div class="workshop-vendor'+(text?' delayed':'')+'"><b>'+name+'</b>'+clock+
      '<span>'+days+' Tage</span><strong>'+mark(cost)+'</strong>'+(text?'<small>'+text+'</small>':'')+'</div>'
  }).join('')
  const lead=deskDays(Math.round(cover*10/secondsPerDay)*secondsPerDay/10)
  const amount=qty<missing?'Jetzt bestellbar · '+qty:qty+' × '+products[id].material
  return material+row(amount,'Vorratsdauer · '+lead)+vendors
}

function workshopService(s) {
  const o=workshopDrive(s)
  return '<div class="workshop-service"><canvas data-goal-machine="'+machineKey(o)+'"></canvas>'+
    '<div><b>'+(o.name||buildables[o.type][0])+'</b>'+row('Zustand',Math.ceil(o.health)+' %')+meter(o.health)+
    row('Wartung',mark(SERVICE_COST)+' · '+serviceTimeLabel(s,o))+'</div></div>'
}

// Compare like units at the same scale. The chosen goal's score already shows the difference.
function workshopBars(a,left,b,right,format) {
  const max=Math.max(1,left,right)
  const bar=(label,value)=>'<div><span>'+label+'</span><i style="width:'+100*value/max+'%"></i><b>'+format(value)+'</b></div>'
  return '<div class="workshop-bars">'+bar(a,left)+bar(b,right)+'</div>'
}

function workshopProfit(s) {
  const {income,expenses}=s.runningMonth||{income:0,expenses:0}
  return '<b>Gewinn vor Steuern · '+dateAt(s.month)+'</b>'+workshopBars('Einnahmen',income,'Ausgaben',expenses,bankMark)
}

// The active goal and its preview both lead to the ordinary decision window.
function independenceAdvice(s,goal) {
  const render={routines:routineAdvice,reserve:reserveGoalAdvice,invention:projectAdvice,modernize:modernizationAdvice,
    cover:coverAdvice}[goal.key]
  if(!render) return
  const {picture,tip,actions,remark,machine,face,extra}=render(s,goal.project)
  const voice=workshopVoice(s,remark,machine,face)
  return {picture:'<section class="workshop-picture independence" data-step="'+goal.key+'">'+picture+'</section>',
    tip,actions,voice,extra}
}

function workshopVoice(s,remark,machine,face='proud') {
  if(!remark||machine?.worksId) return ''
  let portrait=hildePortrait(face),name='Hilde Band · Vorzimmer'
  if(machine) {
    const line=machine.lineId&&s.lines.find(l=>l.id===machine.lineId)
    const {worker,job}=operatorSlot(s,machine,line)
    if(!worker) return ''
    portrait=personnelFace(worker)
    name=properName(worker.name)+' · '+job
  }
  return '<aside class="goal-voice'+(machine?' shop':'')+'">'+portrait+'<div><b>'+name+
    '</b><p>„'+remark+'“</p></div></aside>'
}

// Both lessons use the ordinary inbox, including unsolicited letters and pending adverts.
function workshopRecruitment(s,job) {
  const staffing=button('Personaleinsatz','staffFor:'+job)
  const staffed=tip=>({tip,actions:[staffing],team:true})
  const transport=job==='Transport'
  if(s.workers.length>=staffLimit(s)) return staffed('Alle Plätze belegt')
  const team=s.workers.filter(w=>shiftTrade(w)===job&&!w.plantId)

  // A second handler may be on leave or assigned elsewhere. Check the roster before adding another wage.
  if((transport&&team.length>=2)||team.some(w=>!s.posts.includes(w.serial)&&withoutStation(s,w)))
    return staffed('Prüfe zuerst, wer im Team für die Hauptlinie verfügbar ist.')

  const {candidate,posted,wage,gap}=workshopHireQuote(s,job)
  const rate='<span class="hire-rate">'+(candidate?'':'≈ ')+unitMark(wage)+' / '+tr('Monat')+'</span>'
  if(gap>0) return {tip:rate+' · '+tr('Mit dem neuen Lohn fehlen der Rücklage {0}.').replace('{0}',bankMark(gap)),
    actions:[link('Zahlungskalender','cash'),staffing],team:true,shortfall:gap}
  const open=button('Bewerbungen öffnen',candidate?'showApplicant:'+candidate.serial:'followGoal:recruit-'+job)
  let tip
  if(candidate) {
    const unsolicited=unsolicitedApplication(candidate,hiringNeeds(s))
    tip=tr('Prüfe die Bewerbung von {0} für {1}.').replace('{0}',properName(candidate.name)).replace('{1}',tr(job))+
      ' '+tr(unsolicited?'Initiativbewerbungen':'Bewerbungen')
  } else if(posted) {
    tip=tr('Für {0} läuft schon eine Ausschreibung. Antworten ab {1}.').replace('{0}',tr(job)).replace('{1}',dateAt(advertMonth(s,job)))
  } else {
    tip=tr('Keine passende Bewerbung. Wähle bei den Ausschreibungen + und dann „{0}“.').replace('{0}',tr(job))
  }
  return {tip:tip+'<small class="hire-budget">'+rate+' · '+tr('Rücklage gedeckt')+'</small>',
    actions:[open,transport?staffing:'']}
}

function coverAdvice(s) {
  const {operators,spare}=workshopCover(s)
  const person=(w,name,art='')=>'<div class="cover-post'+(w?'':' vacant')+'">'+art+
    '<span>'+personnelFace(w||{look:0,serial:0})+conditionMark(!!w)+'</span><b>'+name+'</b>'+
    '<small>'+(w?properName(w.name):'Unbesetzt')+'</small></div>'
  const machine=i=>person(operators[i],s.presses[i].name,
    '<canvas aria-hidden="true" data-goal-machine="'+machineKey(s.presses[i])+'"></canvas>')
  const picture='<div class="cover-crew">'+machine(0)+person(spare,'Springer')+machine(1)+'</div>'+
    '<span>'+goalStories.cover[1]+'</span>'
  const missing=s.presses.some(p=>p.removed||p.buildUntil>s.time)
  const advice=missing?{tip:'Richte zuerst eine Fertigung ein.',actions:[link('Produktion','production')]}:
    workshopRecruitment(s,'Fertigung')
  const extra=panelFold('cover-tips','Wer kann vertreten?',
    paragraph('Nur eine Fertigungskraft kann beide Maschinen vertreten. Eine Transportkraft kann das nicht.')+
    (advice.team?'':group(button('Personaleinsatz','staffFor:Fertigung'))))
  return {...advice,picture,extra,machine:s.presses[operators[0]?0:1],
    remark:'Ich kann die Pause gern mit der Maschine abstimmen. Bisher macht sie einfach mit.'}
}

// The founding machines can also run other recipes. Only this product earns the output lesson.
function makingWorkshopProduct(s) {
  return s.job?.product===s.product&&s.product===(s.foundingProduct??0)
}

// Use the diagnosis for this line only. A manually chosen pace setter is not proof of a bottleneck.
function workshopLimit(s,graph) {
  if(!makingWorkshopProduct(s)) return {}
  const root=productionDiagnosis(s).ranked.find(r=>actionableFault(r)&&r.lines.has(0))
  if(root) return {stage:root.stage,root}

  // A measured loss supersedes the older stock-only fallback used for investment quotes.
  const g=graph||measuredLine(s,null)
  const stageObserved=constraintStage(g)
  if(!g.estimated&&stageKeys.includes(stageObserved)) return {stage:stageObserved}
  const stage=monthlyPace(s)
  if(stage||s.runout||!workshopCartDelay(s)) return {stage}

  // The buffer history can still describe a smaller team. Check the current line before hiring.
  const {cart,feed,pack,lift}=stageCapacity(s,s.product)
  return cart<Math.min(feed,pack,lift)?{stage:'cart'}:{}
}

// Compare the walks on an empty floor. A passing worker or a conversation is not a permanent detour.
function workshopWays(s) {
  const floor={...s,chatting:false}
  const stops=cartStops(floor),drop=deliveryPoint(floor)
  const supply=flow(mapOf(floor),cell(...feederPoint(floor)))[cell(...stockPoint(floor))]
  const between=stops.length>1?route(floor,stops[0],stops[1]).length:0
  return {out:route(floor,stops.at(-1),drop).length,back:route(floor,drop,stops[0]).length,between,supply}
}

// A busy cart may have no fault to report. Match full outputs with an empty packing table at the same time.
function workshopCartDelay(s) {
  if(s.floorLog?.at!==problemSecond(s.time)) return false
  const ready=observedStock(s,'cart',s.product)?.samples
  const waiting=observedStock(s,'pack',s.product)?.samples
  if(!ready||!waiting) return false
  const limit=bufferLimit(s,'cart')
  let blocked=0
  for(let i=1;i<=Math.min(ready.length,waiting.length);i++) {
    if(ready.at(-i)>=limit&&!waiting.at(-i)&&++blocked>=secondsPerDay) return true
  }
  return false
}

// The same east-gate draft must shorten the routes for the actual pickup points of this recipe.
function workshopRoutePlan(s,{root}=workshopLimit(s),recent=outputMonth(s)) {
  if(!s.eastGate||!makingWorkshopProduct(s)||s.lines.length||s.remodel||s.doorWork?.length||
    careerDone(s,'doubleOutput')||s.lost||s.incident||s.strike||s.runout||recent.onPace||
    root&&!['busy','overload'].includes(root.kind)) return

  // A shorter route can help a measured backlog even if a different station lost more time overall.
  if(monthlyPace(s)!=='cart'&&!workshopCartDelay(s)) return
  if(!lineDrivers(s).length) return
  const table=s.fittings[1],inbound=stockArea(s)
  if(table.x!==7||table.y!==6||table.rot||changedPlace(inbound,eastStockArea)||
    [table,inbound].some(o=>o.buildUntil>s.time||o.fitting)) return
  const plan=newRemodel(s)
  const tile=plan.draft.objects.find(o=>o.type==='path'&&o.x===6&&o.y===5)
  if(tile&&editRemodel(plan,{kind:'remove',target:tile})) return
  if(editRemodel(plan,{kind:'move',target:plan.draft.fittings[1],x:6,y:5})||
    editRemodel(plan,{kind:'move',target:stockArea(plan.draft),x:8,y:3})) return

  // Keep each connected belt in reach, including one still being installed.
  if(s.objects.some(o=>o.type==='conveyor'&&servesProcess(s,o)&&!servesProcess(plan.draft,o))) return
  const quote=reviewRemodel(plan)
  if(quote.issue||bankAmount(s.money-quote.cost)<investmentReserve(s)) return

  // The planner shares unchanged fixtures with its undo history. Bind access points on a copy.
  const d=plan.draft
  const floor={...d,presses:d.presses.map(o=>({...o})),fittings:d.fittings.map(o=>({...o}))}
  assignWorkplaces(floor,quote)
  const before=workshopWays(s),after=workshopWays(floor)
  if(!after.out||!after.back||after.out>=before.out||after.back>=before.back||
    after.between>before.between||before.between&&!after.between||
    before.supply===65535||after.supply>=before.supply) return
  return {plan,quote,before,after}
}

// Quote the actual packing-table site. A belt must not lengthen either leg of the parts run.
function workshopBeltPlan(s) {
  const site=remedySite(s,'conveyor','pack',[shipmentFeed[0]-1,shipmentFeed[1]-1])
  if(!site) return
  const plan=newRemodel(s)
  if(editRemodel(plan,site)) return
  const quote=reviewRemodel(plan)
  if(quote.issue||!servesProcess(plan.draft,site.cells[0])) return
  const before=rackTrips(s),after=rackTrips(plan.draft,quote)
  if(!after||!before||after.some((n,i)=>n>before[i])) return
  return {plan,price:quote.cost,point:[site.x+.5,site.y+.5,.4]}
}

// Only suggest a study if this one design unlocks a profitable improvement on the current order.
function outputStudy(s,budget) {
  const tools=[...s.presses,...mainTables(s),...s.objects.filter(o=>departments[o.type]&&!o.lineId)]
  let best
  for(const machine of tools) {
    if(!workshopUses(s,machine)) continue
    const q=retrofitQuote(s,machine,true)
    if(q?.status!=='research'||q.missing.length!==1||q.reason||techIssue(s,q.tech)) continue
    const cost=researchQuote(s,q.tech).cost+q.price
    if(cost>budget) continue
    Object.assign(q,retrofitForecast(s,machine,q))
    if(q.gain>0&&q.payback>0&&(!best||q.gain>best.q.gain||q.gain===best.q.gain&&cost<best.cost))
      best={machine,q,cost,tech:q.tech}
  }
  return best
}

// Compare a standalone belt with the same capacity increase shown in the bottleneck window.
function mainConveyorOwned(s) {
  return s.objects.some(o=>o.type==='conveyor'&&!o.beltBench)
}
function outputConveyor(s,budget) {
  if(mainConveyorOwned(s)||blockedTransfer(s)||!employee(s,3)||!employee(s,4)) return
  const capacity=mainCapacity(s)
  if(capacity.cart>=capacity.pack) return
  const gain=conveyorGain(s,capacity)
  if(!gain) return
  const belt=workshopBeltPlan(s)
  if(belt&&belt.price<=budget) return {...belt,gain}
}

// Compare the matching inlets, feed rollers and belt as a set. No individual gain is implied.
function outputCombination(s,budget) {
  const tech=devices.conveyor[2]
  const steps=[],tables=[]
  for(const machine of [...s.presses,...mainTables(s)]) {
    if(!workshopUses(s,machine)||retrofitIssue(s,machine)||machine.fitting) return
    const path=retrofitPath(s,machine)
    const target=path.findIndex(part=>part.requirements.includes(tech))
    if(target<0) return
    if((machine.retrofit?.stage||1)>target) continue
    const q=retrofitQuote(s,machine)
    if(q.stage!==target||q.status!=='ready'||!(q.localAfter>q.local&&q.before>0)) return
    const group=machine.fixture?tables:steps
    group.push({machine,q,price:q.price})
  }
  if(!activeConveyor(s)) {
    if(mainConveyorOwned(s)) return
    const belt=workshopBeltPlan(s)
    if(!belt) return
    steps.push(belt)
  }
  steps.push(...tables)
  const cost=steps.reduce((n,p)=>n+p.price,0)
  if(steps.length&&cost<=budget) return {...steps[0],steps,cost}
}

// Compare the most recent month with the long-run target before suggesting optional spending.
function outputMonth(s) {
  const packed=s.workshopPacks?.filter(t=>s.time-t<MONTH-1e-7).length||0
  return {packed,onPace:packed*workshopDays>=workshopTarget*MONTH}
}

function outputInvestment(s,limit,recent=outputMonth(s)) {
  if(!makingWorkshopProduct(s)||s.job.internal||
    s.runout||s.lost||s.incident||s.strike||s.remodel||s.research||s.fittingKeys?.length||
    recent.onPace||s.cart.stopped||s.lift.blocked||s.fumes>90||overheatedPress(s)||careerDone(s,'doubleOutput')) return
  limit??=workshopLimit(s)
  if(limit.stage&&limit.stage!=='cart'||limit.root&&limit.root.kind!=='busy') return
  const budget=bankAmount(s.money-investmentReserve(s))
  if(budget<=0) return
  if(!limit.stage) {
    const study=outputStudy(s,budget)
    if(study||!recent.packed) return study
  }

  // Both belt options need a profitable signed order and an established transport team.
  const estimate=s.job.estimate
  if(!hasTech(s,devices.conveyor[2])||s.lines.length||s.finishRun||lineDrivers(s).length<2||!estimate||estimate.income<=estimate.cost) return
  return limit.stage==='cart'?outputConveyor(s,budget):outputCombination(s,budget)
}

// Recheck the same decision when opening a draft. Capacity advice never takes priority over a live fault.
function outputDecision(s,graph) {
  const limit=workshopLimit(s,graph)
  const {root}=limit
  if(!makingWorkshopProduct(s)||root&&!['busy','overload'].includes(root.kind)) return limit
  const recent=outputMonth(s)
  if(recent.onPace) return {onPace:true}
  if(s.runout||s.remodel) return {}
  const proposal=workshopRoutePlan(s,limit,recent)
  if(proposal) return {...limit,proposal}
  const upgrade=bottleneckUpgrade(s,limit.stage,root)
  if(upgrade&&limit.stage!=='cart') return {...limit,upgrade}
  const next=outputInvestment(s,limit,recent)
  if(upgrade&&(!next||upgrade.q.gain>=next.gain)) return {...limit,upgrade}
  return {...limit,next}
}

// The same topic supplies the illustration, Hilde's question and the destination.
function workshopIdeas(s,line) {
  const belt=hasTech(s,devices.conveyor[2])
  const rope=releaseMode(s,line)==='rope'
  return [
    ['loads','Abholung','<canvas aria-hidden="true" data-goal-machine="cart"></canvas>','Volle Wagen sehen im Jahresbericht prima aus. Leere Packtische weniger. Welche Ladungsgröße passt zur ganzen Linie?', 'Abholung der Linie'],
    ['plan','Wege',toolMark('ways'),'Der Wagen kennt inzwischen jede Fliese persönlich. Könnte der Packtisch ihm ein Stück entgegenkommen?', 'Bauplan öffnen'],
    ['staff','Personal',deskIcon('hire'),'Wenn alle beim Pressen helfen, darf der Chef einpacken. Wer könnte am Packtisch einspringen?', 'Personaleinsatz'],
    ['buffer','Puffer',deskIcon('shift'),rope?'Der Taktgeber hat einen Kalender. Die Teile haben ihn nicht gelesen. Wie viel Vorlauf braucht die Linie?':'Auf Vorrat lässt sich prima arbeiten. Nur der Platz lässt sich schlecht stapeln. Was würde der Engpasstakt ändern?',rope?'Schutzpuffer ansehen':'Fertigung der Linie'],
    ['upgrade','Maschinen',toolMark('machines'),'Eine schnellere Presse verdoppelt womöglich nur die Schlange. Welche Maschine würde wirklich mehr fertige Ware bringen?', 'Maschinen aufrüsten'],
    ['belt','Förderband',toolMark('cargo'),'Ein Förderband spart Zeit beim Abladen und Verpacken. Für den Umweg um die halbe Halle ist es leider zu kurz.',belt?'Lager & Logistik':'Förderband im Labor'],
    ['care','Wartung',toolMark('plan'),'Den Wartungstermin bestimmen Sie. Den Ausfalltermin bestimmt die Maschine. Wessen Kalender prüfen wir zuerst?', 'Maschine in der Linie wählen'],
    ['shift','Schicht',deskIcon('canteen'),'Die Mittagspause ist verdient. Muss der Engpass gleich mit zu Tisch, oder kann jemand übernehmen?', 'Schicht & Pausen']
  ]
}

// The score always follows the founding product. Only the observations follow the line selector.
function outputCard(s,win,goal) {
  const {count,target}=workshopOutput(s)
  const founder=s.foundingProduct??0
  const head='<div class="guide-head" '+goalAttributes(goal)+'>'+skillStar+'<b>'+goal.title+'</b></div>'
  const total='<div class="output-total">'+sampleImage(founder,false)+'<div>'+products[founder].name+
    '<strong>'+count+' / '+target+'</strong>'+meter(100*count/target)+'</div></div>'+
    '<small>In den letzten 90 Tagen auf der Hauptlinie verpackt</small>'
  const picture=body=>'<section class="workshop-picture independence" data-step="doubleOutput">'+total+body+'</section>'
  if(win.proposal) return head+goalPreview(s,goal,picture(''),'','')

  const line=deskLine(s,win)
  win.scope=line?.id||0
  const product=line?.product??s.product
  const key=meterLine({id:win.scope,product})
  if(win.outputKey!==key) {
    win.outputKey=key
    delete win.historyIndex
    delete win.outputIdea
  }
  const eligible=!line&&product===founder
  const g=measuredLine(s,line)
  win.outputPace=g.pace
  const title=eligible?tr('Zieltempo')+' '+Math.ceil(target*MONTH/workshopDays):tr('Zählt nicht zum Ziel')
  const gauge='<div class="output-scope">'+lineChoice(s,win)+'</div>'+
    '<div class="output-heading">'+tr('Verpackt')+' · '+tr('Stück / Monat')+'<b>'+title+'</b></div>'+
    lineInstruments(win,analysisHistory(s,line,false),tr('Verpackt'))
  const reason=g.estimated?'':tr(meterReason(g.pace))+' · '+meterDelay(g.pace.impact)
  const pace='<div class="output-pace"><canvas></canvas><div><b class="diamond">'+tr('Engpass')+' · '+
    (g.estimated?'≈ ':'')+meterTitle(g.pace)+'</b>'+(reason?'<small>'+reason+'</small>':'')+'</div></div>'
  const info=outputReading(s,eligible)
  const actions=button(tr('Durchsatzanalyse')+' ↗','outputVisit:analysis')+button(tr('Produktionssteuerung')+' ↗','outputVisit:production')
  return head+'<div class="output-goal">'+picture(gauge+pace+info.proof+outputComparison(s,line))+
    '<div class="output-links">'+actions+'</div>'+outputIdeas(s,win,line,info,g)+
    panelFold('output-help','Was zählt zum Ziel?',paragraph('Nur auf der Hauptlinie verpackte Stücke des Gründungsprodukts zählen. Der Lkw darf später abfahren.'))+
    '</div>'+guidePages(s,win,goal)
}

function outputComparison(s,line) {
  const report=controlComparison(s,line)
  if(!report) return ''
  const {change,before,after,span}=report
  const title='<small>'+controlChangeTitle(change)+'</small>'
  const period=meterNumber(span)+' / 30 '+tr('Tage')
  if(!span||before.days!==span||after.days!==span) return title+row('Regel geändert',span?tr('Lücken im Vergleich'):period)
  const diff=after.packed-before.packed
  const delta=before.packed+' → '+after.packed+' ('+(diff>0?'+':'')+diff+')'
  const times=(label,key)=>row(label,meterNumber(before[key])+' → '+meterDelay(after[key]*secondsPerDay))
  const details=change.field==='buffer'&&before.tableWork!=null&&after.tableWork!=null?
    times('Warten auf Teile am Packtisch','tableWait')+times('In Betrieb','tableWork'):''
  return title+row(tr('Verpackt')+' · '+period,delta)+details+
    (diff<=0?'<small>'+tr('Keine Steigerung. Prüfe den Engpass erneut.')+'</small>':'')
}

function packingSignal(s) {
  const offer=packingOpportunity(s)
  if(!offer) return
  if(offer.wait) {
    const ready=productionRecipe(s.product).paired?'{0} Paar bereit':'{0} Stück bereit'
    return {proof:row(tr(ready).replace('{0}',offer.load.ready),tr('Abholung ab {0}').replace('{0}',offer.load.minimum))+
      row('Abholregel',meterDelay(offer.wait)),
      text:'Der Wagen wartet auf die volle Zahl. Der Packtisch wartet auf den Wagen. Prüfen Sie die Ladungsgröße.'}
  }
  const {drum,protection,due,ready}=offer
  const day=n=>tr('Tag')+' '+meterNumber(n)
  return {proof:row(tr('Taktgeber')+' · '+tr(stages[drum].name),protection+' → '+(protection+1)+' '+tr('Tage'))+
    row('Geplant',day(due))+row('Teile bereit',day(ready))+row('Schätzung',day(ready-1)),
    text:'Ein Tag mehr Vorlauf könnte reichen. Früher freigeben bindet aber Geld im Vorrat.'}
}

function outputReading(s,eligible) {
  const founder=tr(products[s.foundingProduct??0].name)
  if(!eligible) return {proof:'',text:tr('Zum Ziel zählen nur {0} von der Hauptlinie.').replace('{0}',founder)}
  const fault=productionDiagnosis(s).ranked.find(r=>actionableFault(r)&&r.lines.has(0)&&!['busy','overload'].includes(r.kind))
  if(fault) return {proof:row('Jetzt',fault.reason),text:remedyFor(s,fault.reason)?.tip||fault.reason}
  if(outputMonth(s).onPace) return {proof:'<small>'+tr('Das Tempo der letzten 30 Tage reicht aus. Halte es über 90 Tage.')+'</small>'}
  const signal=packingSignal(s)
  if(signal) return signal
  return {proof:'',options:true}
}

// Keep quotes in the topic the player chose. Reuse the normal financial and feasibility checks.
function outputOffer(s,id,graph) {
  if(!['staff','plan','upgrade','belt'].includes(id)) return
  const {stage,root,proposal,upgrade,next}=outputDecision(s,graph)
  if(root&&!['busy','overload'].includes(root.kind)) return
  if(id==='staff'&&stage==='cart'&&lineDrivers(s).length<2) {
    const advice=workshopRecruitment(s,'Transport')
    return {text:advice.tip,action:advice.actions[0]}
  }
  if(id==='plan'&&proposal) {
    const {before,after,quote}=proposal
    const distance=tr('Zum Packtisch')+' · '+before.out+' → '+tr('{0} Felder').replace('{0}',after.out)
    const removal=quote.sales.length?'<small>'+tr('Ein Wegstück wird verkauft.')+'</small>':''
    return {proof:row('Transportwege verkürzen',mark(quote.cost))+'<small>'+distance+' · '+tr('Umbau')+' '+countdown(quote.duration)+' s</small>'+removal,
      text:'Versetze Packtisch 1 und Materialanlieferung. Während des Umbaus steht der Tisch still.',
      action:button('Umbau ansehen','followGoal:shorterRoute')}
  }
  if(id==='upgrade'&&upgrade) {
    const {q}=upgrade
    return {proof:row(q.next,mark(q.price)),text:outputEstimate(q),action:upgradeLink(q)}
  }
  if(!next) return
  const {q,tech,cost,steps}=next
  if(id==='upgrade'&&tech!=null) return {proof:row(techniques[tech][0],mark(cost-q.price))+row(q.name+' · '+q.next,mark(q.price)),
    text:tr('Erst forschen, dann einbauen.')+' '+outputEstimate(q),action:button('Forschung öffnen','readTech:'+tech+'/'+q.key)}
  if(id==='belt'&&next.gain) return {proof:row(devices.conveyor[0],mark(next.price)),
    text:tr('Das Förderband beschleunigt das Abladen und Verpacken.')+' '+outputEstimate(next),
    action:button('Umbau ansehen','followGoal:packingBelt')}
  if(steps&&id===(q?'upgrade':'belt')) return {
    proof:row('Gemeinsamer Ausbau',mark(cost))+steps.map(p=>row(p.q?p.q.name+' · '+p.q.next:devices.conveyor[0],mark(p.price))).join(''),
    text:'Stimme Zuführung, Förderband und Packtische aufeinander ab. Prüfe danach den Durchsatz.',
    action:q?upgradeLink(q):button('Umbau ansehen','followGoal:packingBelt')}
}

function outputIdeas(s,win,line,info,g) {
  const topics=workshopIdeas(s,line)
  const pick=topics.find(a=>a[0]===win.outputIdea)
  const buttons=topics.map(([id,text,art])=>'<button data-action="outputIdea:'+id+'" aria-pressed="'+(pick?.[0]===id)+'">'+
    art+'<span>'+tr(text)+'</span></button>').join('')
  const offer=pick&&info.options&&outputOffer(s,pick[0],g)
  const text=offer?.text||(pick?pick[3]:info.text||'Eine Idee nach der anderen, Chef. Sonst wissen wir hinterher nur, dass irgendwas war.')
  const action=offer?.action||(pick?button(tr(pick[4])+' ↗','outputVisit:'+pick[0]):'')
  const voice='<div class="output-voice">'+hildePortrait('proud')+'<div aria-live="polite"><b>Hilde Band'+
    (pick?' · '+tr(pick[1]):'')+'</b><p>„'+tr(text)+'“</p>'+(offer?.proof||'')+action+'</div></div>'
  return panelFold('output-ideas','Ideen zur Verdopplung','<div class="output-ideas">'+buttons+'</div>'+voice,true)
}

function outputAction(s,win,command,key) {
  if(!win.querySelector('.output-goal')) return
  if(command==='outputIdea') {
    win.outputIdea=key
    requestAnimationFrame(()=>win.querySelector('.output-voice')?.scrollIntoView({block:'nearest'}))
    return
  }
  if(key==='plan'||key==='belt'&&hasTech(s,devices.conveyor[2])) {
    const scroll=win.querySelector('.content').scrollTop
    openTool(key==='plan'?'plan':'cargo')
    if(floorPlan) floorPlan.returnDesk={win,scroll}
    return
  }
  if(key==='belt') return readTechnology(devices.conveyor[2])
  const target={staff:'staffing',shift:'shift',upgrade:'labMachines'}[key]
  if(target) return openPanel(target)

  // Both entry points keep the standard desk. Maintenance lets the player choose a live machine.
  const analysis=key==='analysis'||key==='care'
  if(analysis) openPanel('constraints',key==='care'?'service':undefined)
  else openPanel('production')
  const desk=panels.lastElementChild
  if(!productionDesk(desk)) return

  // Bring an unfinished route or delegation decision back to the front unchanged.
  if(!analysis&&(desk.controlPopup||desk.grantDraft)) return
  if(!analysis) desk.controlTab=key==='loads'?'loads':'release'
  turnDesk(s,desk,win.scope,90)
  if(key==='analysis') deskCommand(s,desk,'meterPick','cause')
  if(innerWidth<760||key==='care') {
    desk.meterHidden=true
    updateUI(true)
    const selector=key==='care'?'.meter-station[data-action^="deskMachine:"]':'.line-pace'
    if(analysis) desk.querySelector(selector)?.scrollIntoView({block:'center'})
  }
}

// Every row opens its own switch. The large button goes to the first gap, even with partial service coverage.
function routineAdvice(s) {
  const {buy,orders,care,maintained,total,machine,tools:motors}=routineStatus(s)
  const product=products[s.product]
  const name=o=>o.name||buildables[o.type][0]
  const target=machine||motors[0]
  const asset=target&&serviceMachine(s,target)
  const maintenance=asset?'followGoal:care-'+machineKey(asset):'panel:production'
  const destination=asset?name(asset)+' öffnen':'Fertigung'
  const modes=[supervision(s,0,'buying'),supervision(s,0,'sales'),target?careAuthority(s,target):0]
  const tasks=[
    [buy,'Einkauf',product.material,sampleImage(s.product,true),'guideAuto:buying','Einkauf öffnen'],
    [orders,'Folgeaufträge',product.name,routineOrders,'guideAuto:sales','Kundenanfragen öffnen'],
    [care,'Wartung',motors.map(o=>name(serviceMachine(s,o))).join(' · ')||'Fertigung',routineTools,maintenance,destination]
  ]
  const next=tasks.findIndex(([enabled])=>!enabled)
  const picture=tasks.map(([enabled,label,detail,icon,cmd],i)=>{
    const pending=modes[i]===1?'Nur Vorschläge':i===2&&maintained?maintained+' von '+total:'Manuell'
    const state=enabled?'<strong><i>✓</i>'+tr(modes[i]===2?'Delegiert':'Automatik')+'</strong>':'<b>'+pending+'</b>'
    return button(icon+'<span>'+label+'<small>'+detail+'</small></span>'+state,cmd)
  }).join('')
  const tip=[
    'Lass den Einkauf rechtzeitig Material nachbestellen.',
    'Lass Hilde den nächsten passenden Auftrag auswählen.',
    target?'Schalte die automatische Wartung für jede Maschine ein.':'Richte zuerst eine Fertigung ein.'
  ][next]||'Alle drei Routinen laufen. Jetzt kannst du eine Rücklage bilden.'
  const remark=[
    'Beim letzten Mal habe ich bestellt, als die Halle plötzlich so still war.',
    'Den Auftrag mit Gewinn nehme ich gern. Den mit Verlust lege ich Ihnen zur Unterschrift vor.',
    'Sollen wir die Lager ölen, wenn sie quietschen, oder erst, wenn man den Chef nicht mehr hört?'
  ][next]||'Drei Unterschriften am Tag gespart. Ich vermisse schon die dritte.'
  const actions=next<0?[]:[button(tasks[next][5],tasks[next][4])]
  return {picture,tip,actions,remark,machine:next===2?asset:null}
}

// A dashed threshold follows the actual bills. Gaps in the book stay blank, even when both ends are covered.
function reservePlot(s,status) {
  const {since,history,limit,cash,days}=status
  const active=since!=null
  const start=active?Math.max(since,s.time-reserveDays):s.time-reserveDays
  const entries=history.filter(h=>h.time>=start&&h.time<s.time)
  entries.push({time:s.time,cash,limit})
  const values=entries.flatMap(h=>[h.cash,h.limit])
  const low=Math.min(...values),high=Math.max(...values),range=Math.max(1,high-low)
  const x=h=>(4+292*(h.time-start)/reserveDays).toFixed(1)
  const y=n=>(34+50*((high+low)/2-n)/range).toFixed(1)
  const runs=[]
  for(const [i,sample] of entries.entries()) {
    if(!i||Math.floor(sample.time)-Math.floor(entries[i-1].time)>1) runs.push([])
    runs.at(-1).push(sample)
  }
  const line=(run,key)=>run.map(h=>x(h)+' '+y(h[key])).join('L')
  const band=runs.map(run=>'M'+line(run,'cash')+'L'+line([...run].reverse(),'limit')+'Z').join('')
  const now=x(entries.at(-1))
  const graph='<svg aria-hidden="true" viewBox="0 0 300 68" preserveAspectRatio="none">'+
    '<path d="M101 0V68M199 0V68" stroke="#cfb88e" stroke-dasharray="3 3"/>'+
    '<path d="'+band+'" fill="currentColor" opacity=".14"/>'+
    '<path d="'+runs.map(r=>'M'+line(r,'limit')).join('')+'H296" fill="none" stroke="#a96223" stroke-width="2" stroke-dasharray="5 3"/>'+
    '<path d="'+runs.map(r=>'M'+line(r,'cash')).join('')+'" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>'+
    '<circle cx="'+now+'" cy="'+y(cash)+'" r="4" fill="currentColor"/></svg>'
  const labels=active?[1,2,3].map(n=>{
    const checked=days>=n*MONTH
    return '<span class="'+(checked?'gain':'')+'"><i>'+(checked?'✓':'○')+'</i> Monat '+n+'</span>'
  }).join(''):'<span>Letzte 90 Tage</span>'
  const stamp=active?row('Beginn',shipmentStamp(Math.floor(since))):''
  const gap=status.interrupted
  const reason=gap&&s.time-gap.time<reserveDays?row(gap.reason==='bills'?'Unterbrochen · Höhere Kosten':'Unterbrochen · Kasse gesunken',
    shipmentStamp(Math.floor(gap.time))):''
  return '<div class="reserve-plot '+(cash>=limit?'gain':'loss')+'">'+graph+
    (active&&days<=2*MONTH?'<b style="top:'+y(limit)+'px">'+bankMark(limit)+'</b>':'')+
    '</div><div class="reserve-months">'+labels+'</div>'+stamp+reason
}

function reserveGoalAdvice(s) {
  const reserve=reserveStatus(s)
  const {cash,limit,bills,days}=reserve
  const short=bankAmount(limit-cash)
  const picture='<div class="reserve-balance">'+reserveSafe+'<div><b>Eigene Kasse</b><div class="'+
    (short>0?'loss':'gain')+'">'+bankMark(cash)+'</div><small><span>'+(bills>reserveMinimum?'Für drei Monate':'Mindestrücklage')+
    '</span> · <b>'+bankMark(limit)+'</b></small></div></div>'+reservePlot(s,reserve)
  const tip=short>0?'Es fehlen '+bankMark(short)+'. Sobald die Rücklage reicht, beginnen die drei Monate.':
    days>=reserveDays?'Drei Monate geschafft. Der Überschuss steht für Forschung bereit.':
      'Halte die Rücklage drei Monate ohne Unterbrechung.'
  const remark=short>0?'Die Bank leiht uns gern Geld. Eigenes Geld leider nicht.':
    'Ich habe die Löhne schon beiseitegelegt. Auf Ihrem Schreibtisch stand da noch »Ledersessel«.'
  return {picture,tip,actions:[link('Zahlungskalender','cash')],remark,face:short>0?'brow':'proud'}
}

// Mount the same part as the floor renderer. Centre its socket on a transparent swatch for the lab and workshop.
function partSample(s,machine,part) {
  const {id}=part,era=shopEra(s),path=retrofitPath(s,machine)
  const integrated=machineEra(portraitMachine(s,machine))===3
  const key=['part',path[1].id,id,era,integrated].join('-')
  return businessPicture(key,()=>{
    const [x,y,scale]=({
      drive:[90,112,5],ram:[157,155,4],robot:[108,166,2.85],guide:[128,55,4.5],tension:[143,122,2.4],
      roller:[111,36,4],rollers:[111,36,4],scale:[131,75,3.3],sensor:[105,121,2.05]
    })[id]||[104,105,2.5]
    ctx.translate(x-125,y-130)
    ctx.scale(scale,scale)
    const mounts={[fittingSockets[id]]:[0,0,0]}
    mountPart({path,mounts,integrated},id,era,1,false,true)
  })
}

// The reserve and the investment share one scale. A negative balance increases the gap without drawing negative widths.
function projectFunding({cash,limit},cost) {
  const required=bankAmount(limit+cost),gap=bankAmount(required-cash)
  const scale=Math.max(required,cash),free=Math.max(0,bankAmount(cash-limit))
  const locked=Math.max(0,Math.min(cash,limit))
  const legend='<div class="reserve-key"><b>Rücklage <span>'+bankMark(limit)+'</span></b>'+
    '<b>Verfügbar <span>'+bankMark(free)+'</span></b></div>'
  const bar='<div class="reserve-fund" aria-hidden="true"><i style="width:'+100*locked/scale+'%"></i>'+
    '<i style="width:'+100*free/scale+'%"></i></div>'
  const caption=gap>0?'<span class="loss">Es fehlen '+bankMark(gap)+'</span>':'<strong>✓ Finanzierung gesichert</strong>'
  return legend+bar+row(bankMark(cash)+' von '+bankMark(required),caption)
}

function projectAdvice(s,plan) {
  const {phase,tech,part,quote,machine,price,research,cost}=plan
  if(tech==null) return {picture:chapterArt(1),tip:'Alle verfügbaren Projekte sind bereits bekannt.',
    actions:[link('Forschung öffnen','lab')]}
  const actions=[button('Forschung öffnen','readTech:'+tech)]
  const sample=researchSample(tech),title=techniques[tech][0]
  if(phase==='running') {
    const progress=researchProgress(s)
    const picture='<div class="project-running">'+sample+'<div><b>'+title+'</b>'+
      '<span>'+Math.floor(100*progress)+' %</span></div></div>'+meter(100*progress)+
      (part?row(part.part,bankMark(price)):'')
    const tip=part?'Die Forschung ist bezahlt. Prüfe die Rücklage vor dem Einbau erneut.':
      'Die Forschung ist bezahlt. Der Abschluss zählt.'
    return {picture,tip,actions,remark:'Das Muster hält. Jetzt prüfen sie noch, ob das auch für den Zeitplan gilt.'}
  }

  // The next payable project can be a prerequisite. Name the combined outlay when more steps follow.
  const reserve=reserveStatus(s)
  const saving=bankAmount(reserve.limit+cost)>reserve.cash
  const item=(icon,name,cost)=>'<div>'+icon+'<b>'+name+'</b><span>'+bankMark(cost)+'</span></div>'
  const studies=research>researchQuote(s,tech).cost?title+'<small>Mit weiterer Forschung</small>':title
  const pair=part?'<i aria-hidden="true">→</i>'+item(partSample(s,machine,part),part.part,price):''
  const picture='<div class="project-pair">'+item(sample,studies,research)+pair+'</div>'+
    (part?'<b class="project-machine">'+quote.name+'</b>':'')+projectFunding(reserve,cost)
  const tip=phase==='future'?techIssue(s,tech)+' · Prüfe im Labor, welche Forschung zuerst möglich ist.':
    part?saving?'Spare für Forschung und Einbau an dieser Maschine.':'Forschung und Einbau sind mit Rücklage bezahlbar.':
      saving?'Spare für die Forschung. Die Rücklage bleibt für den Betrieb.':'Die Forschung ist mit Rücklage bezahlbar.'
  const remark=phase==='future'?'Wenn alle es schon wissen, ist es für unsere Patentabteilung ein bisschen spät.':
    saving?'Die Forscher hätten das Geld gern heute. Die Belegschaft hätte am Freitag gern ihr Gehalt.':
      'Ich habe es zweimal nachgerechnet. Diesmal bleibt sogar Geld für die Löhne.'
  actions.push(link('Zahlungskalender','cash'))
  return {picture,tip,actions,remark,face:saving?'brow':'proud'}
}

// Translate the numbered station first so that “open” applies to the whole name.
function upgradeLink(q,short=false) {
  return button(short?q.name:tr('{0} öffnen').replace('{0}',tr(q.name)),'inspectRetrofit:'+q.key)
}

// Show the line's shipment estimate, not the speed of the motor on its own.
function modernizationChoice(s,plan,{product,current,alternative,funds}) {
  const preferred=alternative||plan
  const gap=bankAmount(preferred.cost-funds)
  const study=plan.research||preferred.research
  const ship='<div class="upgrade-ship">'+workshopTruck(s)+'<div><b>Versand pro Monat</b><small>'+
    products[product].name+' · geschätzt</small></div><div><small>Bisher</small><b>'+retrofitUnits(current.before)+'</b></div></div>'
  const choice=({machine,part,quote:q,research},label)=>{
    const partArt='<div class="upgrade-parts"><canvas aria-hidden="true" data-goal-machine="'+q.key+'"></canvas>'+
      partSample(s,machine,part)+'</div>'
    const cost=(research?'<span>Forschung · '+bankMark(research)+'</span>':'')+
      '<span>'+(study?'Einbau · ':'')+bankMark(q.price)+'</span>'
    const change=q.gain?'+'+retrofitUnits(q.gain)+' pro Monat':'kein Zuwachs'
    return '<div>'+(label?'<small>'+label+'</small>':'')+'<b>'+q.name+'</b>'+partArt+'<span>'+q.next+'</span>'+
      '<b>'+cost+'</b><strong class="'+(q.gain?'gain':'flat')+'">'+retrofitUnits(q.after)+'<small>'+change+'</small></strong></div>'
  }
  const options=choice({...plan,quote:current},alternative?'Vorgemerkt':'')+(alternative?choice(alternative,'Alternative'):'')
  const controls=upgradeLink(current,!!alternative)+(alternative?upgradeLink(alternative.quote,true):'')+
    (gap>0?link('Zahlungskalender','cash'):'')
  const picture=ship+'<div class="upgrade-options">'+options+'</div><div class="group upgrade-links">'+controls+'</div>'

  // The target stays pinned even when another installation is more useful.
  const name=preferred.quote.name
  const lids=plan.machine.type==='bench'&&alternative?.machine.kind==='dieLid'
  const remark=gap>0?'Für den Ausbau von »'+name+'« fehlen mit Rücklage noch '+bankMark(gap)+'. Prüfen Sie die nächste Zahlung.':
    preferred.research?'Öffnen Sie unter »'+name+'« den Forschungsweg für »'+techniques[preferred.tech][0]+'«.':
    lids?'Der Packtisch wartet auf Deckel. Ein schnellerer Tisch hilft da wenig. Schauen Sie sich die Deckelpresse an.':
    alternative?'Mehr Ware auf dem Lkw? Dann prüfen Sie zuerst den Ausbau von '+name+'.':
    !current.gain?'Der Motor dreht schneller. Der Lkw fährt mit derselben Ladung. Prüfen Sie den Engpass »'+current.nextBottleneck+'«.':
    plan.machine.type==='bench'&&current.improved.cart>current.capacity.cart?'Der Wagen kann die Teile schneller abladen. Dann schafft es auch mehr Ware zum Lkw.':
      'Jetzt kommt das zusätzliche Tempo auch am Lkw an.'
  return {picture,actions:[],tip:'Jede modernisierte Maschine zählt ab dem ersten guten Stück.',remark,
    face:gap>0?'worry':alternative||!current.gain?'brow':'proud'}
}

function modernizationAdvice(s,plan) {
  const {machine,part,quote,phase,tech,cost}=plan
  if(!machine||!part) return {picture:chapterArt(1),actions:[link('Maschinen aufrüsten','labMachines')],
    tip:phase==='done'?'Das erste gute Teil ist fertig.':'Prüfe, welche Maschine du als Nächstes ausbauen kannst.'}
  const forecast=modernizationForecast(s,plan)
  if(forecast) return modernizationChoice(s,plan,forecast)
  const actions=[upgradeLink(quote)]
  const installed=phase==='trial'||phase==='done',building=phase==='building'
  const machineView='<canvas aria-hidden="true" data-goal-machine="'+quote.key+'"></canvas>'
  const newPart=installed||building?'':'<span>'+partSample(s,machine,part)+'</span>'
  const stage=(installed?'':stageNumbers[quote.stage]+' → ')+stageNumbers[part.stage]
  const steps=retrofitPath(s,machine),previous=steps[part.stage-2]
  const benefits=retrofitBenefit({rate:previous.rate,wear:previous.wear,nextRate:part.rate,nextWear:part.wear}).split(' · ')
  const effects=benefits.map((effect,i)=>i?'<span>'+effect+'</span>':'<strong>'+effect+'</strong>').join('')
  let status='<b>'+part.part+'</b>'+effects
  let detail=row('Umbau · '+part.seconds+' s · 1×',mark(part.price))
  let tip='Baue das Teil ein. Das erste gute Stück aus dieser Maschine zählt.'
  if(installed) {
    status=(phase==='done'?'<strong>✓ Erstes Teil fertig</strong>':'<b>Probelauf</b>')+'<span>'+part.part+'</span>'
    detail=row('Stufe '+stageNumbers[part.stage]+' von '+stageNumbers[steps.length],'<strong>'+benefits[0]+'</strong>')
    tip=phase==='done'?'Das erste gute Teil ist fertig.':'Der Einbau ist fertig. Lass diese Maschine ein gutes Stück herstellen.'
  } else if(building) {
    status='<b>'+part.part+'</b>'+meter(100*retrofitProgress(machine))
    detail=row('Umbau läuft',Math.ceil(quote.remaining)+' s · 1×')
    tip='Die Maschine steht still, bis das neue Teil eingebaut ist.'
  } else if(tech!=null) {
    actions.unshift(button('Forschung öffnen','readTech:'+tech))
    const state=phase==='running'?'In Arbeit':phase==='future'?techIssue(s,tech):'Forschung fehlt'
    tip=state+' · '+techniques[tech][0]
  } else if(quote.reason) tip=quote.reason+' · Prüfe die Maschine vor dem Umbau.'
  else {
    const {cash,limit}=reserveStatus(s)
    const gap=bankAmount(limit+cost-cash)
    if(gap>0) {
      tip='Mit Rücklage fehlen für den Umbau noch '+bankMark(gap)+'.'
      actions.push(link('Zahlungskalender','cash'))
    }
  }
  const picture='<div class="goal-retrofit"><div>'+machineView+newPart+'</div><div><b>'+quote.name+
    '</b><span class="installed-stage">Stufe '+stage+'</span>'+status+'</div></div>'+detail
  const remark=phase==='done'?'Das erste Stück passt. Das alte Teil behalten wir. Es kannte unsere Pausenzeiten.':
    building?'Der Mechaniker hat alles im Griff. Bis auf die eine Schraube unter dem Schrank.':
      'Die Maschine wird schneller. Wenn ich mithalten soll, reden wir noch mal über meinen Stundenlohn.'
  return {picture,tip,actions,remark,machine}
}

// The preview can sit above the active goal. Each illustration keeps its own paint and coin references.
function goalIllustration(svg) {
  return '<img alt="" src="data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" '+svg+'</svg>')+'">'
}
const goalSteel=`<linearGradient id="ftsteel" x2=".4" y2="1"><stop stop-color="#f6fffe"/><stop offset=".31" stop-color="#aac8d5"/><stop offset=".55" stop-color="#fcfaf0"/><stop offset=".88" stop-color="#84a0b1"/><stop offset="1" stop-color="#51697a"/></linearGradient>`
const routineOrders=goalIllustration(`viewBox="0 0 48 48">
  ${goalSteel}
  <g stroke="#17324a" stroke-linejoin="round" stroke-width="1.8">
   <path d="M11 4h27a3 3 0 0 1 3 3v34a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3" fill="#ae582f"/>
   <path d="M12 9h25v30H12Z" fill="#fffcdd"/><path d="M17 7V4h3q1-6 8 0h4v5H17Z" fill="url(#ftsteel)"/>
   <path d="M16 15h15m-15 5h11m-11 5h15m-15 5h8" stroke="#98684a" stroke-width="1.4"/>
   <circle cx="34" cy="33" r="10" fill="#d6583d"/><circle cx="34" cy="33" r="7" stroke="#fff1ba" fill="none" stroke-width="1.3"/>
   <path d="m30 33 3 3 5-6" stroke="#fff1ba" fill="none" stroke-width="2"/>
  </g>`)
const routineTools=goalIllustration(`viewBox="0 0 48 48">
  ${goalSteel}
  <g stroke="#162d3e" stroke-width="1.8" stroke-linejoin="round"><path d="m8 6 9 2 3 8 20 20q4 6-4 7L15 21l-8-2-4-9 7 5 4-4Z" fill="#edb146"/><path d="M35 3q-12-2-12 11l-2 4L5 34c-6 8 4 14 10 8l15-18q17 1 15-14l-8 7-6-2-2-6Z" fill="url(#ftsteel)"/>
   <path d="M12 35 26 20" fill="none" stroke="#587187" stroke-width="3"/><circle cx="10" cy="38" r="2" fill="#fff5da"/>
  </g>`)
const reserveSafe=goalIllustration(`viewBox="0 0 124 90">
  <defs>
  <linearGradient id="ftbrass" x2=".3" y2="1"><stop stop-color="#fff5a4"/><stop offset=".44" stop-color="#ffce41"/><stop offset=".99" stop-color="#ce720f"/></linearGradient>
 ${goalSteel}
 <linearGradient id="ftcase" x2=".3" y2="1"><stop stop-color="#b6e0d1"/><stop offset=".53" stop-color="#509691"/><stop offset="1" stop-color="#326067"/></linearGradient>
 <g id="ftcoins" stroke="#704323" stroke-width="1" stroke-linejoin="round">
  <path d="M0 4v13c0 5 22 5 22 0V4" fill="url(#ftbrass)"/><path d="M1 7q9 6 20 0M1 10q9 6 20 0M1 13q9 6 20 0M1 16q9 6 20 0" fill="none"/>
  <ellipse cx="11" cy="4" rx="11" ry="3.7" fill="#ffd745"/><ellipse cx="11" cy="4" rx="8" ry="2.2" fill="#fff2a1" stroke-width=".7"/><path d="M4 8v9m2-8v10" stroke="#fff3a2"/>
 </g>
  </defs>
  <ellipse cx="59" cy="78" rx="57" ry="8" fill="#8b623b" opacity=".16"/>
  <g stroke="#192e3d" stroke-linejoin="round" stroke-width="2">
   <path d="M9 67v9h12v-8m40 0v9h12V65" fill="#384951"/>
   <path d="M5 13 22 4h54q6 0 6 7v50l-9 9L7 65Z" fill="#799996"/><path d="M8 13 23 5h53l-9 8Z" fill="#badaae"/>
   <rect x="4" y="12" width="68" height="60" rx="6" fill="url(#ftcase)"/>
   <rect x="11" y="18" width="54" height="48" rx="4" fill="#c1ccaf"/><rect x="15" y="22" width="47" height="40" rx="2" fill="#263849"/>
   <path d="M15 43h47v4H15Z" fill="#aac1b6" stroke-width="1"/>
   <path d="m18 41 2-6h14l2 6Zm17 0 2-6h15l3 6Zm-10-7 2-6h16l2 6" fill="url(#ftbrass)" stroke="#ae6a29" stroke-width="1"/>
   <path d="M19 54h35v6H19Zm5-5h33v5H24Z" fill="#92ce99" stroke="#296654" stroke-width="1"/><path d="M34 49v10h6V49Z" fill="#fff2be" stroke-width="1"/>
   <path d="m69 17 8-2 35 14v51l-7 3-36-16Z" fill="#39636b"/>
   <path d="m69 17 36 15v51L69 67Z" fill="url(#ftcase)"/><path d="m74 24 26 11v40L74 64Z" fill="#578384" stroke="#c1dbb6" stroke-width="1.5"/>
   <path d="M64 22h7v10h-7Zm0 31h7v10h-7Z" fill="url(#ftsteel)"/>
   <g transform="translate(87 47) skewY(21)"><circle r="10" fill="#1e3749"/><circle r="7.5" fill="url(#ftbrass)"/><circle r="3" fill="#495661" stroke-width="1.2"/><path d="M0-3v-6m0 12v6M3 0h6M-3 0h-6" stroke-width="1.1"/></g>
  </g>
  <use href="#ftcoins" x="48" y="58"/><use href="#ftcoins" x="48" y="48"/><use href="#ftcoins" x="65" y="66"/><use href="#ftcoins" x="29" y="67"/>
  <path d="m51 37 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#fffbe0" stroke="#f8b02c"/>`)
