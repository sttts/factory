'use strict'

// Colleagues remember one concrete request. A second question cannot reset the response deadline.
const concerns={
  hours:{open:s=>s.hours>8,panel:'shift',
    text:'Nach acht Stunden sehe ich jede Dose doppelt. Verkaufen können wir sie trotzdem nur einmal.',
    advice:'Nach acht Stunden ist Feierabend. Dann kriegen Sie morgen wieder zwei wache Augen von mir.'},
  wage:{open:(s,w)=>s.wage<100&&!(w?.lastRaise?.month>s.month-12),panel:'pay',
    text:'Die Miete steigt. Mein Lohn übt noch den Aufstieg.',
    advice:'Heben Sie den Lohn wieder auf den vollen Satz. Mein Vermieter nimmt auch keine 90 Prozent.'},
  smoke:{open:(s,w)=>w.trait===2&&s.smoking==='Verbot',panel:'shift',
    text:'Die Presse darf qualmen. Ich werde dafür ermahnt.',
    advice:'Erlauben Sie das Rauchen im Hof. Dann bleibt der Qualm wenigstens draußen.'},
  air:{open:s=>s.fumes>15||uncovered(s).length>0||airPeak(s,0).peak>=coughLevel,panel:'overlays',view:'Abluft',
    text:'An der Uhr erkenne ich die Schicht. Wenn ich sie sehe.',
    advice:'Wir brauchen eine Absaugung.'},
  heat:{open:s=>airPeak(s,1).peak>=sweatLevel,panel:'overlays',view:'Hitze',
    text:'Heute gibt’s Spiegelei auf der Presse.',
    advice:'Können wir das Tempo drosseln oder die heiße Luft absaugen?'},
  crossing:{open:s=>protection(s)<3,panel:'blueprint',plan:'fence',label:'Zaun planen',
    text:'Gestern hat der Stapler meine Stiefel geputzt. Ich stand noch drin.',
    advice:'Drei Zaunfelder am Stück neben der Staplerspur. Dann behalte ich alle zehn Zehen.'},
  traffic:{open:s=>s.doors.size===1&&!s.gaps?.length&&s.talks,panel:'blueprint',plan:'door',label:'Durchgang planen',
    text:'Am Durchgang höre ich jede Pointe zweimal.',
    advice:'Eine zweite Tür oder versetzte Pausen würden helfen.'},
  first:{open:s=>!s.presses[0].removed&&s.presses[0].health<40,panel:'press0',
    text:'Die Bodenpresse klappert im Takt. Noch.',
    advice:'Warten Sie die Bodenpresse heute noch. Sonst bestimmt sie morgen selbst, wann Pause ist.'},
  second:{open:s=>!s.presses[1].removed&&s.presses[1].health<40,panel:'press1',
    text:'Die Deckelpresse macht ein Geräusch, für das es im Handbuch kein Wort gibt.',
    advice:'Lassen Sie die Deckelpresse jetzt warten. Noch hört man, wo es klappert.'},
  stock:{open:s=>!!s.job&&!s.stock[s.product]&&!supplierQuantity(s,s.product)&&!railInbound(s,s.product),panel:'market',
    text:'Im Lager kann ich jetzt bis zur Rückwand sehen. Das Material ist alle.',
    advice:'Bestellen Sie das Material für den laufenden Auftrag. Ich würde zuerst auf den Liefertermin schauen.'},
  rest:{open:s=>!count(s,'seat'),panel:'blueprint',plan:'seat',label:'Pausenbank planen',
    text:'Meine Sitzgelegenheit hat gerade den Hof verlassen. Auf dem Lkw.',
    advice:'Eine Pausenbank, bitte. Auf die nächste Kiste setzen wir uns erst nach dem Versandtermin.'},
  bench:{open:s=>s.objects.some(o=>o.type==='press'&&!o.lineId&&!(o.buildUntil>s.time))&&!s.objects.some(o=>o.type==='bench'&&!o.lineId),panel:'blueprint',plan:'bench',label:'Packtisch planen',
    text:'Die Zusatzpresse steht bereit. Zum Einpacken fehlt uns der Tisch.',
    advice:'Stellen Sie einen Packtisch neben die Zusatzpresse. Dann können wir die neue Linie einrichten.'},
  meal:{open:(s,w)=>lunchWitness(s,w)&&s.missedMeal.resolved===undefined,panel:'shift',
    text:'Der Lkw kam nach Küchenschluss.',
    advice:'Versetzen Sie die Pausen, dann kann das Lager die Rampe ablösen.'}
}

// Conversations, the personnel file and the moving crew all use the same individual score.
function moodTone(mood) {
  return mood<42?'bad':mood<70?'mixed':'good'
}
function moodExpression(mood) {
  return mood<25?3:mood<42?2:mood<60?1:0
}
const staffScore=n=>Math.max(0,Math.min(100,Math.round(n)))
function workerMood(s,w,[smog,heat]=workerAir(s,w)) {
  const exposure=(smog>=coughLevel?8:0)+(heat>=sweatLevel?6:0)
  const burden=teamBurden(s,w)
  const strain=burden?.kind==='relief'?20:burden?12:0
  const underpaid=payMoodLoss(s,w)
  const notice=w.notice?(w.notice.voluntary?10:25):0
  const response=w.payRefused>s.month-3?-3:w.lastRaise?.month>s.month-3?3:0
  return staffScore(s.mood+response-exposure-strain-underpaid-notice+(s.wage-100)*.3-Math.max(0,s.hours-8)*6-
    (concerns.smoke.open(s,w)?22:0)-(w.sick?12:0)-(w.transferLoss||0))
}
function rapport(s,w) {
  const mood=workerMood(s,w)
  const trust=staffScore(38+Math.min(22,(s.month-w.joined)*2)+(w.trait===1?10:0)+(w.goodwill||0)+(mood-50)*.5)
  return {mood,trust}
}
function followUp(s,w) {
  const r=w.request
  if(!r) return
  const solved=!concerns[r.key].open(s,w)
  if(!solved&&s.month<r.month+3) return
  w.goodwill=Math.max(-28,Math.min(40,(w.goodwill||0)+(solved?12:-6)))
  w.answerMonth=s.month
  w.answerKey=r.key
  w.heard=solved
  delete w.request
}

const workerReviewDays=2*MONTH

// An operator doing a supply run is missing from their machine even if there is stock in the building.
function workerPickup(s,w) {
  const a=w.agent
  if(w.plantId||w.onDuty===false||w.sick||w.training||shiftTrade(w)!=='Fertigung'||
    s.strike||s.incident||!['getParts','moveParts','blockedParts'].includes(a?.activity)) return
  const {partTo:to,partSlot:slot}=a
  const route=partDestinations(s,{roster:[w]}).find(r=>r.to===to&&r.helper===w.serial&&r.types.includes(slot))
  if(!route) return

  const product=route.material??route.lines[0].product
  const load=inputLoad(s,to,slot)||{type:slot,product}
  const facts=[partLabel(load),loadDestination(s,to)]
  const blocked=a.activity==='blockedParts'
  const covered=route.lines.some(l=>lineDrivers(s,l.id,l.product).some(driver=>coversPartRoute(s,driver,to,l,slot,route.asset)))
  const text=blocked?'Ich hole {0} für „{1}“ selbst, komme aber auf dem Weg nicht durch.':
    'Ich hole {0} für „{1}“ selbst. Solange ich unterwegs bin, fehlt meine Zeit an der Maschine.'
  const advice=blocked?'Prüfen Sie den Weg vom Abholort zur Maschine. Erst wenn der Weg frei ist, kann der Nachschub ankommen.':
    covered?'Ein Transportmitarbeiter ist schon zugeteilt. Prüfen Sie seine laufenden Fahrten, bevor Sie die Besetzung ändern.':
    'Teilen Sie für diesen Nachschub jemanden aus dem Transport ein. Dann kann ich an der Maschine bleiben.'
  const action=blocked?['Engpässe','panel:constraints']:['Personaleinsatz','staffFor:Transport']
  return {pickup:to+'/'+slot,text,facts,advice,action}
}

function workerStaffAction(job) {
  return [...lineJobs,'Instandhaltung'].includes(job)?['Personaleinsatz','staffFor:'+job]:['Belegschaft','panel:crew']
}

function workerSickCover(s,w) {
  const scope=workerFloorScope(s,w)
  for(const former of s.workers) {
    if(!former.sick||former.plantId||former!==w&&!scope) continue
    const side=former.absentLine&&s.lines.find(l=>l.id===former.absentLine)
    const post=former.absentPost??s.posts.indexOf(former.serial)
    const job=department(former)
    const machine=post<0&&!side&&s.objects.find(o=>former.lastStation===cell(o.x,o.y))
    if(!side&&post<0&&!machine) continue
    const sharedDispatch=(post===6||post===7)&&sideDispatchLots(s).some(l=>sideTableStock(s,l)>0)
    if(side&&!side.remaining||post>=0&&post<8&&!s.job&&!sharedDispatch||post===8&&!s.purchase&&!s.receipt) continue
    if(former!==w&&(side?scope.line!==side.id:machine?!scope.keys.has(floorKey(s,machine)):scope.line!==0)) continue

    const seat=side?side.crew[lineJobs.indexOf(job)]:machine?machine.operator:s.posts[post]
    const replacement=seat!=null&&seat!==former.serial&&s.workers.find(a=>a.serial===seat&&fitForDuty(a))
    const point=side?side.points?.[lineJobs.indexOf(job)]:machine?replacement?.department?.spot:stationPoint(s,post)
    const a=replacement?.agent
    const busyOnOtherLine=replacement?.lineId!=null&&replacement.lineId!==(side?.id||0)
    const atPost=replacement&&!busyOnOtherLine&&(a&&point?atStation(a)&&a.x===point[0]&&a.y===point[1]:!a&&[2,7].includes(post))
    if(atPost) continue
    const place=side?[loadDestination(s,side.id),job]:machine?lineToolName(machine.type):
      [activeStations(s)[0]?.name,activeStations(s)[1]?.name,'Teilewagen','Packtisch 1','Packtisch 2','Lager','Versand','Stapler','Anlieferung'][post]||job
    const arriving=a&&point&&a.targetX===point[0]&&a.targetY===point[1]
    const text=arriving?'Bei „{0}“ fällt jemand krankheitsbedingt aus. Die Vertretung ist unterwegs.':
      busyOnOtherLine?'Bei „{0}“ fällt jemand krankheitsbedingt aus. Die Vertretung arbeitet gerade an einer anderen Linie.':
      replacement?'Bei „{0}“ fällt jemand krankheitsbedingt aus. Eine Vertretung ist eingeteilt und noch nicht am Platz.':
      'Bei „{0}“ fällt jemand krankheitsbedingt aus. Für den Platz ist gerade keine Vertretung eingeteilt.'
    return {text,facts:[place],action:workerStaffAction(job)}
  }
}

function workerTraffic(s,w) {
  if(shiftTrade(w)!=='Transport'&&w.job!=='Versand') return
  const a=w.agent
  const driver=w.post===2&&cartLine(w)===0&&a?.partTo==null
  const blocked=driver?s.cart.stopped:a?.activity==='blockedParts'||motionSeconds(a?.wait||0)>=2
  if(!blocked) return
  const line=cartLine(w)
  const task=a?.partTo!=null?loadDestination(s,a.partTo):driver?'Teilewagen':line>0?loadDestination(s,line):w.job
  return {text:'Auf meiner Fahrt für „{0}“ komme ich gerade nicht durch.',facts:[task],
    action:driver?['Engpässe','problem:'+floorKey(s,s.cart)]:['Standort zeigen','focusWorker']}
}

function workerReceiving(s,w) {
  if(workerFloorScope(s,w)?.post!==8) return
  const load=s.receipt||s.purchase
  if(!load||!load.qty&&!load.parts?.length||!s.receipt&&load.arrives>s.time) return
  const text=s.receipt?'„{0}“ liegt an der Rampe. Erst muss ich die Lieferung einlagern.':
    'Die Lieferung mit „{0}“ ist fällig. Sie kann an der Rampe noch nicht angenommen werden.'
  return {text,facts:[deliveryCargo(load).split(' · ')],action:['Einkauf',(load.qty?'supplyFor:':'supplyParts:')+load.product]}
}

function workerPartsSupplyAdvice(s,w) {
  if(shiftTrade(w)!=='Fertigung') return
  const {line,post}=workerFloorScope(s,w)||{}
  const l=line>0&&s.lines.find(l=>l.id===line)
  const product=l?.product??s.product
  const status=l?l.state:activeStations(s)[post]?.state
  if(!['Wartet auf Lieferung','Material einlagern'].includes(status)) return
  const part=missingParts(s,product,line||0).find(type=>pendingPart(s,type)||unloadingPart(s,type))
  if(!part) return
  const text=unloadingPart(s,part)?'„{0}“ ist schon an der Rampe. An der Maschine warten wir noch aufs Einlagern.':
    s.purchase?.arrives<=s.time?'Der Lkw mit „{0}“ ist fällig, konnte aber an der Rampe noch nicht angenommen werden.':
    '„{0}“ ist bestellt. Bis zur Lieferung fehlt uns der Nachschub.'
  return {text,facts:[recipeInputName(product,part)],action:['Einkauf','supplyParts:'+product]}
}

function workerDispatchAdvice(s,w) {
  const {post,line}=workerFloorScope(s,w)||{}
  if(post!==6&&post!==7&&(shiftTrade(w)!=='Verpackung'||!line)) return
  for(const lot of sideDispatchLots(s)) {
    const id=lot.line??lot.id
    if(line&&line!==id) continue
    const ready=sideTableStock(s,lot)
    if(!ready||lot.remaining&&ready<palletUnits) continue
    const {issue}=sideDispatchTiming(s,lot,ready,{live:true})
    if(!issue&&ready<2*palletUnits) continue
    return {text:'Die Ware von „{0}“ ist verpackt. {1} Stück warten auf Abholung.',
      facts:[loadDestination(s,id),ready],advice:issue,action:['Versand','panel:shipping']}
  }
}

function workerOverload(s,w) {
  const job=shiftTrade(w),map=maps.get(s)
  if(job!=='Transport') {
    if(teamBurden(s,w)?.kind!=='relief') return
    return {text:'Ich halte bei „{0}“ zwei Plätze im Blick. Wenn einer liegen bleibt, wartet der nächste gleich mit.',
      facts:[job||department(w)],action:workerStaffAction(job)}
  }
  const {days,work,walk,wait}=shiftHistory(s,w)
  if(days<3||(work+walk)<(work+walk+wait)*.8||workerTraffic(s,w)) return

  // The dispatcher's waiting calls are actual pickup requests. Exclude blocked paths and short queues.
  const duty=cartLine(w)
  if(duty==null) return
  const waiting=s.lines.find(l=>l.id!==duty&&l.crew[2]===w.serial&&l.calls?.[2]!=null&&s.time-l.calls[2]>=3&&sideDemand(s,l,2))
  const main=duty!==0&&w.mainCall!=null&&s.time-w.mainCall>=3&&mainDemand(s,w)
  const waitingSlots=r=>r.types.filter(slot=>map.partQueue.get(r.to+':'+slot)==='Wartet auf Teilewagen')
  const canSupply=(driver,r,line)=>waitingSlots(r).some(slot=>coversPartRoute(s,driver,r.to,line,slot,r.asset))
  const pending=map?.partQueue&&partDestinations(s,map).find(r=>r.to!==w.agent?.partTo&&r.lines.some(l=>canSupply(w,r,l)))
  // A single route can also need help when it is demonstrably the limiting step.
  const mainHaulers=lineHaulers(s,0,s.product)
  const solo=!waiting&&!main&&!pending&&duty===0&&mainHaulers.length===1&&
    problemCauses(s,mainCapacity(s)).get('cart')?.kind==='busy'
  if(!waiting&&!main&&!pending&&!solo) return
  const another=waiting?lineHaulers(s,waiting.id,waiting.product):main||solo?mainHaulers:
    pending.lines.flatMap(l=>lineDrivers(s,l.id,l.product).filter(driver=>canSupply(driver,pending,l)))
  const candidate=staffProposal(s,[],'Transport',false)
  const hire=another.every(a=>a===w)&&candidate.key!=='assign'&&!candidate.blocked&&!workshopHireQuote(s,job).gap
  const now=w.agent?.partTo!=null?[loadDestination(s,w.agent.partTo),'Nachschub']:duty?loadDestination(s,duty):'Hauptlinie'
  const next=waiting?loadDestination(s,waiting.id):main?'Hauptlinie':pending&&[loadDestination(s,pending.to),'Nachschub']
  return {text:solo?'Ich fahre den Teilewagen fast die ganze Schicht. An der Hauptlinie bleibt trotzdem Ware liegen.':
    'Ich bin für „{0}“ unterwegs. Bei „{1}“ wartet schon der nächste Abholauftrag.',
    facts:solo?undefined:[now,next],action:workerStaffAction(job),
    advice:hire?'Wenn im Personaleinsatz niemand frei ist, prüfen Sie eine zusätzliche Transportkraft.':undefined,
    extra:hire?['Bewerbungen','panel:hire']:undefined}
}

function workerClimateAdvice(s,w) {
  const [smog,heat]=workerAir(s,w)
  if(smog<coughLevel&&heat<sweatLevel) return
  const air=smog>=coughLevel
  const where=w.agent&&atStation(w.agent)&&workerFloorScope(s,w)?.keys.values().next().value
  const label=where?reviewStation(s,where):'Arbeitsplatz'
  return {text:air?'Bei „{0}“ hustet man bei {1} Smog schon vor dem ersten Kaffee.':
    'Bei „{0}“ hat es {1}. Ich komme auch ohne Maschine ins Schwitzen.',
    facts:[label,air?smogPercent(smog)+' %':degrees(heat)+' °C'],
    action:[air?'Abluft':'Hitze','overlay:'+(air?'Abluft':'Hitze')],extra:air&&heat>=sweatLevel?['Hitze','overlay:Hitze']:undefined}
}

function workerPackingNoise(s,w) {
  if(shiftTrade(w)!=='Verpackung'||!['pack','assist'].includes(w.agent?.activity)||!atStation(w.agent)||
    s.floorLog?.at!==problemSecond(s.time)) return
  const map=mapOf(s),[x,y]=staffPoint(s,w)
  const tools=[...activeMachines(s),...s.objects.filter(o=>o.lineId&&o.type!=='bench'||departments[o.type])]
  const noisy=tools.find(o=>{
    if(o.removed||!s.floorLog?.machines[shiftKey(s,o)]?.endsWith('wwww')) return false
    const [a,b]=nearGoal(map,equipmentPoint(o).slice(0,2).map(Math.floor))
    return (a-x)**2+(b-y)**2<=9&&flow(map,cell(a,b))[cell(Math.floor(x),Math.floor(y))]<=30
  })
  if(noisy) return {text:'Am Packtisch müssen wir uns zurufen, wenn „{0}“ nebenan läuft.',
    facts:[noisy.name||lineToolName(noisy.type)],action:['Maschine ansehen','deskMachine:'+shiftKey(s,noisy)]}
}

function workerBreakWalk(s,w) {
  const meeting=s.meeting
  if(!w.agent||!fitForDuty(w)) return
  const smoking=w.agent.activity==='smoke'&&w.breakEnd>s.time
  const talking=meeting&&[5,6].includes(w.post)&&regular(s,w.post)===w&&!(meeting.until&&s.time>=meeting.until)
  if(!smoking&&!talking) return
  const line=w.lineId&&s.lines.find(l=>l.id===w.lineId)
  const from=w.department?.spot||line?.points[w.station]||stationPoint(s,w.post)
  if(!from) return
  const spot=smoking?smokeSpot(s,w.post===8):meeting.spots[w.post-5]
  const map=mapOf(s),pace=walkingPace(w)
  const trip=coverWalk(map,from,spot,pace)+coverWalk(map,spot,from,pace)
  const duration=smoking?w.post===8?5:2.1:meeting.duration
  if(!Number.isFinite(trip)||trip<=duration) return
  return {text:'Für die Pause gehe ich hin und zurück länger, als ich am Platz sitzen kann.',
    action:['Schicht & Pausen','panel:shift'],advice:smoking?undefined:'Eine erreichbare Pausenbank näher an Lager und Versand spart den Umweg.'}
}

function workerSafetyAdvice(s,w) {
  if(s.month<3||!w.agent||!atStation(w.agent)||!s.job&&!s.lines.some(l=>l.remaining)||s.incident) return
  const [x,y]=accidentSite(s,w)
  const aid=s.workers.some(a=>a!==w&&!a.plantId&&a.firstAid&&fitForDuty(a))
  const kit=gearInReach(s,'kit',x,y)
  const first=activeMachines(s)[0]
  const nearPress=first&&workerFloorScope(s,w)?.keys.has(floorKey(s,first))
  const fire=nearPress&&!gearInReach(s,'extinguisher',...stationPoints(s)[0])
  if(aid&&kit&&!fire) return
  const gaps=[fire&&'Bei meiner Maschine ist kein Feuerlöscher in Reichweite.',
    !aid&&'Wenn hier etwas passiert, ist in meiner Schicht kein anderer Ersthelfer verfügbar.',
    !kit&&'An meinem Arbeitsplatz ist kein Verbandskasten in Reichweite.'].filter(Boolean)
  return {text:gaps[0],advice:gaps.slice(1).join(' '),action:['Arbeitsschutz','panel:safety']}
}

function workerPayAdvice(s,w) {
  const concern=payComplaint(s,w,recentRecruits(s))
  if(!concern?.gap) return
  const comparison=concern.cause==='newcomer'?'Neue Kollegen mit derselben Qualifikation bekommen mehr. Ich liege bei {0} im Monat, sie bei {1}.':
    'Ich liege bei {0} im Monat. Für diese Qualifikation sind {1} üblich.'
  return {text:comparison,facts:[unitMark(monthlyWage(s,w)),unitMark(concern.peer?monthlyWage(s,concern.peer):usualWage(s,w))],
    action:['Löhne & Gehälter','panel:pay']}
}

function workerUpgradeAdvice(s,w) {
  const scope=workerFloorScope(s,w)
  if(!scope||s.incident||s.strike) return
  for(const o of machineAssets(s)) {
    if(!scope.keys.has(floorKey(s,o))||o.health<40||o.fitting||!workshopUses(s,o)) continue
    const q=retrofitQuote(s,o,true)
    if(!q?.next||q.reason||q.status!=='ready'&&(q.status!=='research'||q.missing.length!==1||techIssue(s,q.tech))) continue
    const {gain}=retrofitForecast(s,o,q)
    if(!(gain>=1)) continue
    const facts=[q.name,q.status==='research'?techniques[q.tech][0]:q.next,gain]
    return {text:q.status==='research'?'Ich habe von „{1}“ gehört. Wenn wir „{0}“ damit ausbauen, wären laut Prognose {2} Stück mehr im Monat drin.':
      'Bei „{0}“ liegt unser Takt. Mit „{1}“ wären laut Prognose {2} Stück mehr im Monat drin.',facts,
      action:q.status==='research'?['Forschung öffnen','readTech:'+q.tech+'/'+q.key]:['Maschine ansehen','deskMachine:'+shiftKey(s,o)]}
  }
}

const workerObservations={pickup:workerPickup,absence:workerSickCover,traffic:workerTraffic,receiving:workerReceiving,
  parts:workerPartsSupplyAdvice,dispatch:workerDispatchAdvice,overload:workerOverload,
  climate:workerClimateAdvice,noise:workerPackingNoise,pause:workerBreakWalk,safety:workerSafetyAdvice,
  pay:workerPayAdvice,upgrade:workerUpgradeAdvice}
const workerImmediate=['pickup','absence','traffic','receiving','parts','dispatch','overload','climate']
const workerOptions={work:['noise','upgrade','safety'],mood:['pay','pause','climate','safety']}

function workerObservation(s,w,topic,keys,last) {
  if(w.plantId||s.incident||s.strike||topic==='work'&&!fitForDuty(w)&&!w.sick) return
  const again=last?.serial===w.serial&&last.topic===topic?keys.indexOf(last.observation):-1
  for(const key of [...keys.slice(again+1),...keys.slice(0,again+1)]) {
    if(topic==='work'&&w.sick&&key!=='absence') continue
    const note=workerObservations[key](s,w)
    if(note) return {...note,topic,observation:key}
  }
}

function workerFloorScope(s,w) {
  if(w.plantId) return
  const duty=maps.get(s)?.duties?.get(w.serial)
  const owner=duty?.owner||w
  const post=owner.post>=0?owner.post:s.posts.indexOf(owner.serial)
  const trade=department(owner)
  const route=shiftTrade(w)==='Transport'?cartLine(w):null
  const line=duty?.bench?duty.bench.lineId??0:route??owner.lineId??(post>=0?0:null)
  const assigned=owner.department&&s.objects.find(o=>-cell(o.x,o.y)===owner.department.receiver&&o.type===owner.department.type)
  const member=line>0&&s.lines.find(l=>l.id===line)
  const press=member?lineMachine(s,line):s.finishRun?activeFinisher(s):s.presses[post]
  const table=member?lineBench(s,line):s.fittings[post-2]
  let stations=[]
  if(duty?.bench||assigned) stations=[duty?.bench||assigned]
  else if(member) stations=trade==='Transport'?[press,table]:[trade==='Verpackung'?table:press]
  else if(line===0) {
    if(route===0||post===2) stations=['cart']
    else if(post<2&&post>=0) stations=[press]
    else if(post===3||post===4) stations=[table,'pack']
    else if(post===5||post===8) stations=['warehouse','feed']
    else if(post===6||post===7) stations=['lift']
  }
  const keys=new Set(stations.filter(Boolean).map(o=>floorKey(s,o)))
  if(keys.size) return {line,keys,post}
}

function workerSupplyScope(scope,id) {
  return id.startsWith('stock:')&&(scope.keys.has('warehouse')||scope.keys.has('feed'))
}
function workerFloorPlace(scope) {
  return [scope.line??-1,...scope.keys].join('/')
}
function workerFloorHistory(s,w,scope,match=()=>true) {
  const here=id=>scope.keys.has(id)||workerSupplyScope(scope,id)
  const includes=e=>match(e)&&(here(e.id)||e.places.some(p=>here(p[0]))||scope.line!=null&&e.witness===w.serial)
  return floorReview(s,null,false,workerReviewDays,scope.line??-1,{includes,calendar:true})
    .filter(row=>row.time>=secondsPerDay)
}
function workerFloorReport(s,w,previous) {
  const scope=workerFloorScope(s,w)
  if(!scope) return
  const place=workerFloorPlace(scope)
  if(previous&&previous.place!==place) return
  const same=(a,b)=>a.id===b.id&&a.product===b.product
  const sameFault=(r,e)=>same(r,e)&&(r.kind===e.cause||
    e.cause==='door'&&['road','traffic'].includes(r.kind)||
    r.id.startsWith('stock:')&&['delivery','material'].includes(e.cause))
  const here=id=>scope.keys.has(id)||workerSupplyScope(scope,id)
  const {ranked}=productionDiagnosis(s)
  const live=ranked.filter(r=>r.level!=='opportunity'&&(scope.line==null||r.lines.has(scope.line))&&
    (r.workers.has(w.serial)||here(floorKey(s,r.target))||[...r.effects.keys()].some(o=>here(floorKey(s,o)))))
  const remembered=workerFloorHistory(s,w,scope)
  const urgent=live.find(r=>r.level==='fault'&&['stop','repair'].includes(r.kind))
  const repeated=remembered.find(row=>live.some(r=>r.level==='fault'&&sameFault(r,row.scene)))
  const prior=previous&&{id:previous.ref,product:previous.product,cause:previous.cause}
  const active=prior?live.find(r=>sameFault(r,prior)):
    urgent||(repeated&&live.find(r=>sameFault(r,repeated.scene)))||live[0]
  const past=active?remembered.find(row=>sameFault(active,row.scene)):
    prior?remembered.find(row=>same(row.scene,prior)&&row.scene.cause===prior.cause):remembered[0]
  const scene=past?.scene
  if(!active&&!scene) return previous&&{...previous,scene:undefined,time:0}
  const source=active||scene
  const id=active?floorKey(s,active.target):scene.places[0][0]
  const role=scene?.places.find(p=>here(p[0]))?.[1]||'cause'
  return {active,scene,role,id,ref:source.id,product:source.product,time:past?.time||0,scope:scope.line??-1,place}
}

function workerFloorFact(s,r) {
  if(r.id.startsWith('stock:')) {
    const facts=[products[r.product].material]
    const text=s.receipt?.product===r.product&&s.receipt.qty?'„{0}“ ist schon an der Rampe. An der Maschine warten wir noch aufs Einlagern.':
      s.purchase?.product===r.product&&s.purchase.qty&&s.purchase.arrives<=s.time?'Der Lkw mit „{0}“ ist fällig, konnte aber an der Rampe noch nicht angenommen werden.':
      r.incoming&&r.level==='risk'?'„{0}“ kommt erst, wenn unser Vorrat schon ausgeht.':
      r.incoming?'„{0}“ ist bestellt. Bis zur Lieferung fehlt uns der Nachschub.':
      '„{0}“ fehlt am Arbeitsplatz. Für den laufenden Auftrag ist keine Lieferung unterwegs.'
    return {text,facts}
  }
  if(['road','traffic'].includes(r.kind)) return {text:'Bei „{0}“ stehen wir auf dem Weg. Der Nachschub wartet mit.',
    facts:[reviewStation(s,floorKey(s,r.target))]}
  if(!['busy','overload','out'].includes(r.kind)) return null
  if(r.stage==='cart') return {text:'Bei „{0}“ bleibt die Ausgabe voll, weil der Teilewagen mit dem Abholen nicht hinterherkommt.',
    facts:[r.line?loadDestination(s,r.line.id):'Fertigung']}
  if(r.stage==='pack') return {text:'Bei „{0}“ wartet unverpackte Ware. Am Packtisch kommen wir mit dem Einpacken nicht hinterher.',
    facts:[r.line?loadDestination(s,r.line.id):'Verpackung']}
  if(r.stage==='lift') return {text:'Die Ware ist verpackt. Die nächste Palette wartet im Versand auf die Abholung.',facts:[]}
}

function workerFloorTip(s,report) {
  const {active:r,id,scene,product,ref,scope}=report
  // Follow-up links only open the existing place to inspect or decide.
  const machine=(o,label='Maschine ansehen')=>[label,'deskMachine:'+shiftKey(s,o)]
  if(!r) {
    const o=s.presses.find(p=>floorKey(s,p)===id)||s.objects.find(p=>floorKey(s,p)===id)
    if(o&&(o.service||s.lines.find(l=>l.id===o.lineId)?.service))
      return {text:'Die Wartung läuft schon. Danach schauen wir noch einmal.',action:machine(o)}
    if(ref.startsWith('stock:')&&nextSupply(s,product))
      return {text:'Die Lieferung ist schon unterwegs. Im Einkauf steht, wann sie ankommt.',action:['Einkauf','supplyFor:'+product]}
    return {text:scene?'Im Moment hält uns das nicht mehr auf. Im Rückblick steht, wann es passiert ist.':'Das hat sich inzwischen erledigt.',
      action:scene?['Rückblick öffnen','deskCause:'+scope+'/'+scene.id+'/quarter/'+scene.cause+'/'+scene.product]:undefined}
  }
  if(r.id.startsWith('stock:')) {
    const stock=stockForecast(s,product),loads=incomingSupplies(s,product)
    const incoming=r.incoming||loads[0]
    const {missing,margin}=purchaseWindow(s,stock,loads)
    const atBay=s.purchase?.product===product&&s.purchase.qty&&s.purchase.arrives<=s.time
    const received=s.receipt?.product===product&&s.receipt.qty
    const text=received?'Die Lieferung ist da. Erst einlagern, dann weiterproduzieren.':
      atBay?'Prüfen Sie im Einkauf, ob Rampe und Anlieferung frei sind.':
      incoming?deliveryNote(stock,loads,missing):missing&&margin!=null&&margin<=0?
      'Der letzte Bestellzeitpunkt ist erreicht. Prüfen Sie Bestand, Lieferzeit und fehlende Menge im Einkauf.':
      'Prüfen Sie im Einkauf den fehlenden Vorrat und den nächsten Liefertermin.'
    return {text,action:['Einkauf','supplyFor:'+product],arrival:received||atBay?undefined:incoming?.left}
  }
  if(['road','traffic'].includes(r.kind)) {
    const text=r.stage==='cart'&&s.chatting&&s.cart.stopped?'Versetzte Pausen halten den Durchgang frei.':
      'Schauen Sie sich die blockierte Stelle an. Wenn der Weg wieder frei ist, kann ich weiterarbeiten.'
    return {text,action:['Engpässe','problem:'+r.id]}
  }
  const target=typeof r.target==='object'&&r.target
  if(target&&['repair','wear'].includes(r.kind)) return {text:target.service||r.line?.service?
    'Die Wartung läuft schon. Danach schauen wir noch einmal.':'Prüfen Sie an der Maschine, wann wir sie warten können.',action:machine(target)}
  if(r.kind==='staff'||r.kind==='overload') return {text:'Im Personaleinsatz sehen Sie, wer hier aushelfen kann und welche Stelle frei ist.',
    action:[s.lines.length?'Personaleinsatz':'Belegschaft','panel:'+(s.lines.length?'staffing':'crew')]}
  if(r.part) return {text:'Prüfen Sie in der Vorfertigung zuerst den Zulauf für dieses Teil.',action:['Vorfertigung','component:'+r.part]}
  // Use the ordinary remedy's sustained pressure, available rack and reachable construction site.
  if(['cart','pack','lift'].includes(r.stage)&&['busy','out','overload'].includes(r.kind)) {
    const offers=remedyOffers(s,r)
    const study=offers.find(o=>o.key==='conveyor'&&o.tech!=null&&o.gain>0&&!o.blocked&&!techIssue(s,o.tech))
    if(study) return {text:'Ich habe von „{0}“ gehört. Mit dem Einbau könnten wir hier laut Prognose {1} Stück im Monat zusätzlich verpacken.',
      facts:[techniques[study.tech][0],study.gain],action:['Forschung öffnen','readTech:'+study.tech]}
    const buffer=offers.find(o=>['buffer','reuse'].includes(o.key)&&!o.blocked)
    if(buffer) return {text:'Ein Zwischenlager kann zwölf Teile puffern. Dann muss die Station bei einer kurzen Abholpause nicht gleich stehen.',
      action:['Engpässe','problem:'+r.id]}
  }
  if(r.stage==='lift') return {text:'Im Versand sehen Sie, welche Ladung festhängt und was noch abgeholt werden muss.',action:['Versand','panel:shipping']}
  if(r.kind==='busy'&&r.stage==='cart') return {
    text:'Der Wagen kommt mit dem Abholen nicht hinterher. Prüfen Sie Auslastung und Strecke, bevor wir schneller fertigen.',
    action:r.line?['Engpässe','problem:'+r.id]:['Teilewagen','panel:cart']}
  if(r.kind==='busy'&&r.stage==='pack') {
    const choice=remedyOffers(s,r).find(o=>!o.blocked&&o.gain>0&&o.tech===undefined)
    return {text:choice?.note||'Erst den Packtisch entlasten. Eine schnellere Fertigung würde hier nur den Stapel vergrößern.',
      action:target?machine(target,'Packtisch'):['Packtisch','panel:table0']}
  }
  return {text:'Schauen Sie zuerst nach, was an dieser Stelle fehlt.',action:['Engpässe','problem:'+r.id]}
}

function askWorker(s,w,topic,last) {
  const answer=workerAnswer(s,w,topic,last)
  if(!answer||!answer.observation&&topic!=='work'&&!(topic==='idea'&&last?.topic==='work')) return answer
  const variant=topic==='idea'?last.variant:last?.serial===w.serial&&last.variant!=null?(last.variant+1)%10:w.serial%10
  return {...answer,serial:w.serial,variant,contextVoice:topic==='idea'?last.voice:undefined,
    voice:topic==='idea'?'tip':answer.voice||'report'}
}

function workerAnswer(s,w,topic,last) {
  followUp(s,w)
  const {trust,mood}=rapport(s,w)
  const reply=(text,panel)=>({text,panel,topic})
  const observation=key=>{
    const {text,panel,view}=concerns[key]
    const press=key==='first'?s.presses[0]:key==='second'?s.presses[1]:null
    const problem=press?.operation?press.name+' · Das klingt gar nicht gut.':text
    return {...reply(problem,panel),key,view,press,serial:w.serial,product:s.product}
  }

  // Follow the same observation even if a different problem became more urgent in the meantime.
  if(topic==='idea') {
    if(last?.floor&&last.serial===w.serial&&last.topic==='work') {
      const report=workerFloorReport(s,w,last.floor)
      const tip=report?workerFloorTip(s,report):{text:'Das hat sich inzwischen erledigt.'}
      const floor=report?.scene&&!report.active?{...last.floor,cause:report.scene.cause}:last.floor
      return {...last,topic,floor,problem:last.text,contextFacts:last.facts,facts:undefined,
        liveIssue:!!report?.active&&last.liveIssue,
        stale:!report?.active&&!report?.scene,...tip}
    }
    if(!last?.key||last.serial!==w.serial||last.topic==='idea') return
    const issue=concerns[last.key]
    if(!issue.open(s,w)||last.key==='stock'&&s.product!==last.product) return reply('Das hat sich inzwischen erledigt.')
    const advice=last.press?.service?'Wartung läuft':last.press?.operation?'Zeit für eine Wartung.':issue.advice
    return {...last,topic,problem:last.text,text:advice}
  }
  if(topic==='company') {
    const ideas=staffViews(s,w,{trust,mood})
    const previous=ideas.indexOf(last?.idea)
    const idea=ideas[(previous+1)%ideas.length]
    return {topic,idea}
  }
  if(topic==='work'&&last?.observation) {
    const repeated=workerObservation(s,w,topic,[...workerImmediate,...workerOptions.work],last)
    if(repeated) return repeated
  }
  const direct=topic==='work'&&workerObservation(s,w,topic,workerImmediate,last)
  if(direct) return direct
  if(topic==='work'&&lunchWitness(s,w)&&trust>=40) {
    if(s.missedMeal.resolved!==undefined) return reply('Seit die Pausen versetzt sind, löst das Lager die Rampe ab. Der Teller kommt warm an.')
    return observation('meal')
  }
  if(trust<30) return reply('Kommt das in meine Akte? Dann läuft alles prima. Ganz prima.')
  if(topic==='work'&&w.plantId) return reply('Ich arbeite in einem anderen Werk. Hier kann ich das nicht beurteilen.')
  if(topic==='mood'||topic==='work'&&last?.floor) {
    const extra=workerObservation(s,w,topic,workerOptions[topic],last)
    if(extra) return extra
  }
  if(topic==='work'&&trust>=40&&mood>=35) {
    const report=workerFloorReport(s,w)
    if(report) {
      const {active,scene,role,id,ref,product,time,scope,place}=report
      const text=!active?'Das hat uns zuletzt am längsten aufgehalten. Im Moment läuft es an der Stelle wieder.':
        active.level==='risk'?'Hier zeichnet sich ein Problem ab.':'Das bremst uns bei der Arbeit.'
      const reason=active?.reason||({door:'Durchgang blockiert',road:'Wartet auf freien Weg',traffic:'Wartet auf freien Weg',
        repair:'Defekt',staff:'Personal fehlt',overload:'Personal am Limit',material:'Material fehlt',
        delivery:'Wartet auf Lieferung'}[scene.cause]||'Engpass')
      const voice=!active?'past':active.level==='risk'?'risk':'active'
      const observed=active&&workerFloorFact(s,active)
      return {topic,serial:w.serial,text,voice,...observed,liveIssue:!!observed,
        floor:{id,ref,product,time,reason,scene,role,scope,place,cause:active?.kind||scene.cause}}
    }
  }
  if(w.answerMonth===s.month&&w.heard) return reply('Sie haben sich wirklich darum gekümmert. Das erzähle ich in der Pause.')
  const privateLife=['hours','wage','smoke','air','rest']
  const scope=workerFloorScope(s,w),post=scope?.post
  const topics=topic==='mood'?privateLife:scope?.line===0?
    (scope.keys.has('press:0')?['first']:scope.keys.has('press:1')?['second']:post===3||post===4?['bench']:post===5||post===8?['stock']:[]):[]
  const [smog,heat]=workerAir(s,w)
  if(heat>=sweatLevel) topics.unshift('heat')
  if(smog>=coughLevel) topics.unshift('air')
  const key=topics.find(k=>concerns[k].open(s,w))
  if(!key) {
    const extra=topic==='work'&&workerObservation(s,w,topic,workerOptions.work,last)
    return extra||(topic==='mood'?reply(workerRemark(s,w)):
      {...reply('In meinem Bereich ist mir gerade kein Engpass aufgefallen.'),voice:'quiet'})
  }
  if(trust<40||mood<35) return reply(topic==='mood'?'Fragen Sie mich nach Feierabend. Falls der heute noch kommt.':'Gehen Sie mal eine Runde durch die Halle. Am besten zu Fuß.',topic==='mood'?'shift':'overlays')
  if(!w.request&&w.answerMonth!==s.month) w.request={key,month:s.month}
  return observation(key)
}

function workerFloorEvidence(s,r) {
  if(!r.floor||r.stale&&r.arrival==null) return ''
  const {id,reason,time}=r.floor
  const where=id==='plant'?'Werk':reviewStation(s,id)
  const label=tr(where),cause=tr(reason)
  const measured=time===secondsPerDay?tr('1 Tag'):deskDays(time)
  const duration=time?'<br>'+tr('Letzte 60 Spieltage')+' · '+tr('{0} gebremst').replace('{0}',measured):''
  const status=r.voice==='past'?'<br>'+tr('Zurzeit kein Stillstand'):''
  const arrival=r.arrival!=null?'<br>'+tr('Unterwegs')+' · '+dealClock(r.arrival):''
  return '<p class="worker-evidence" translate="no"><b>'+label+'</b>'+(cause===label?'':' · '+cause)+duration+status+arrival+'</p>'
}

// A reply can outlive its evidence while the window stays open.
function currentWorkerReply(s,w,r) {
  if(r?.observation) {
    const live=w&&workerObservation(s,w,r.topic,[r.observation])
    if(live&&live.pickup===r.pickup) return {...r,advice:undefined,extra:undefined,...live}
    return {...r,voice:'tip',text:'Das hat sich inzwischen erledigt.',stale:true,action:undefined,advice:undefined,extra:undefined}
  }
  if(r?.liveIssue) {
    const report=w&&workerFloorReport(s,w,r.floor)
    if(report?.active) {
      const {active}=report
      const note=r.topic==='idea'?workerFloorTip(s,report):workerFloorFact(s,active)
      return {...r,facts:undefined,arrival:undefined,...note,floor:{...r.floor,reason:active.reason}}
    }
    return {...r,voice:'tip',text:'Das hat sich inzwischen erledigt.',stale:true,action:undefined,arrival:undefined}
  }
  if(!(r?.voice==='past'||r?.action?.[1].startsWith('deskCause:'))) return r
  const scope=w&&workerFloorScope(s,w)
  const {place,ref,cause,product}=r.floor
  if(scope&&workerFloorPlace(scope)===place&&
      workerFloorHistory(s,w,scope,e=>e.id===ref&&e.cause===cause&&e.product===product).length) return r
  return {...r,voice:'tip',text:'Das hat sich inzwischen erledigt.',stale:true,action:undefined}
}

function feedbackPanel(s,w,r,showMood) {
  r=currentWorkerReply(s,w,r)
  const {trust,mood}=rapport(s,w)
  const questions=[['work','Wo hakt es?'],['mood','Wie geht’s dir?'],['company',r?.idea?'Und sonst?':'Wie findest du die Firma?']]
  const controls=questions.map(([key,label])=>button(label,'interview:'+key))
  const answer=r?.idea?shopScenes.get(r.idea)[0]:r?.text
  const issue=concerns[r?.key]
  const follow='Was schlägst du vor?'
  const where=r?.floor?r.floor.id==='plant'?'Werk':reviewStation(s,r.floor.id):
    r?.press?.name||(issue?.plan?buildables[issue.plan]?.[0]:r?.panel&&titles[r.panel])
  const reason=r?.floor?.reason||({first:'Wartung nötig',second:'Wartung nötig',stock:'Material fehlt',
    bench:'Packtisch fehlt',air:'Abgase',heat:'Hitze'}[r?.key])
  const quote=(text,voice,destination,facts=r.facts)=>{
    const resolved=voice==='tip'&&r.stale&&!destination
    const placed=r.variant!=null&&(voice==='quiet'||resolved||destination||where&&reason&&voice&&!facts)
    const line=placed?workerCoreSpeech(resolved?'resolved':voice,r.variant,destination||where,reason):
      tr('„{0}“').replace('{0}',()=>workerSpeech(text,voice,r.variant,facts,r.observation||facts))
    return '<blockquote translate="no">'+line+'</blockquote>'
  }
  const context=r?.problem?quote(r.problem,r.contextVoice,undefined,r.contextFacts||null):''
  let action='',destination=''
  if((issue||r?.floor)&&r.topic!=='idea'&&!r.stale) action=button(follow,'interview:idea')
  else {
    const next=r?.action||(r?.view?[r.view,'overlay:'+r.view]:issue?.plan?[issue.label,'blueprint:'+issue.plan,!!s.remodel]:
      r?.key==='stock'?['Einkauf','supplyFor:'+r.product]:r?.panel?[(r.press?'Wartung · ':'')+titles[r.panel],'panel:'+r.panel]:null)
    if(next&&!(showMood&&r?.observation==='pay')) {
      action=r.extra?group(button(...next),button(...r.extra)):button(...next)
      if(r.variant!=null&&r.topic==='idea') destination=issue?.plan?'Bauen':next[1].startsWith('deskCause:')?'Rückblick':next[0]
    }
  }
  const detail=r?.advice?'<p translate="no">'+tr(r.advice)+'</p>':
    destination?(r.facts?'<p translate="no">'+workerSpeech(answer,null,null,r.facts)+'</p>':'<p>'+answer+'</p>'):''
  const response=r?context+'<div class="worker-answer">'+(r.problem?'<b>'+follow+'</b>':'')+
    quote(answer,r.voice,destination)+detail+workerFloorEvidence(s,r)+action+'</div>':''
  const air=workerAir(s,w),signs=airSymptoms(air)
  return '<section class="feedback">'+row('Vertrauen',trust+' %')+(showMood?row('Stimmung',mood+' %'):'')+
    (signs?row(signs,airReading(air)):'')+group(...controls)+response+'</section>'
}
