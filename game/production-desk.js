'use strict'

// Existing menu, alert and bookmark routes open the same desk. The outer window still owns
// its camera and back stack. Its period, scope and tabs never change the selected product.
function productionDesk(win) {
  return ['constraints','production'].includes(win?.dataset.kind)
}
function deskDays(seconds) {
  return tr((seconds/secondsPerDay).toLocaleString('de-DE')+' Tage')
}
function delaySummary(observed,lost) {
  const period=observed===secondsPerDay?'einem Tag':(observed/secondsPerDay).toLocaleString('de-DE')+' Tagen'
  if(language==='de') return 'In '+period+' insgesamt '+deskDays(lost)+' gebremst'
  return tr('In {0} insgesamt {1} gebremst').replace('{0}',deskDays(observed)).replace('{1}',deskDays(lost))
}

function bufferLocation(stage) {
  return tr(({feed:'Vor der Fertigung',cart:'Vor dem Teilewagen',pack:'Vor dem Verpacken',lift:'Vor dem Stapler'})[stage]||'Vor dem Verpacken')
}

const boardLabels={summary:'Überblick',issues:'Durchsatz',flow:'Durchlaufzeit',control:'Steuerung'}
function lineLabel(id) {
  return id<0?tr('Alle Linien'):id?tr('Linie')+' '+id:tr('Hauptlinie')
}
function deskLine(s,win) {
  return s.lines.find(l=>l.id===win.scope)
}
function boardSwitch(action,label,active) {
  return '<button data-intent="filter" data-action="'+action+'" aria-pressed="'+active+'">'+tr(label)+'</button>'
}
function boardScope(s,win) {
  const values=win.deskTab==='summary'?[-1,0]:[0]
  values.push(...s.lines.map(l=>l.id))
  const options=values.map(id=>{
    const product=id===0?s.product:s.lines.find(l=>l.id===id)?.product
    return '<option value="'+id+'"'+(id===win.scope?' selected':'')+'>'+lineLabel(id)+
      (product!=null?' · '+tr(products[product].name):'')+'</option>'
  })
  const select=s.lines.length?'<select class="desk-lines" aria-label="'+tr('Fertigung')+'">'+options.join('')+'</select>':
    '<b>'+(win.deskTab==='summary'?sampleImage(s.product,false):'')+tr('Hauptlinie')+' · '+tr(products[s.product].name)+'</b>'
  return '<div class="desk-scope">'+button('Stammwerk','panel:groupDesk')+(s.lines.length&&win.scope>=0?laneBadge(win.scope):'')+select+'</div>'
}

function setDeskPage(s,win,tab,scope=win.scope,period) {
  if(!Object.hasOwn(boardLabels,tab)) return
  const content=win.querySelector('.content')
  const old=win.review
  if(win.deskTab) {
    if(old?.rows?.length) win.lossFocus=old.rows[old.index]?.key
    win.offsets??={}
    win.offsets[win.deskTab]=content.scrollTop
    if(old?.network) win.flowFocus={id:old.node.id,all:old.all,scope:win.scope}
  }
  if(scope>0&&!s.lines.some(l=>l.id===scope)) scope=-1
  if(!s.lines.length) scope=0
  if(tab!=='summary'&&!(scope>=0)) scope=0
  if(win.scope!==scope||win.days!==period||win.deskTab!==tab) {
    delete win.meterPick
    delete win.meterHidden
    delete win.flowDetail
  }
  win.scope=scope??-1
  win.deskTab=tab
  if(tab==='issues'||tab==='flow') win.days=period??win.days??90
  delete win.review
  delete win.readingPage
  if(tab==='issues') {
    if(win.days) {
      const rows=floorReview(s,null,false,win.days,win.scope,{background:true})
      const index=Math.max(0,rows.findIndex(r=>r.key===win.lossFocus))
      win.review={rows,index,days:win.days,prior:0,stamp:problemSecond(s.time)}
    }
  } else if(tab==='flow'&&!win.days||tab==='control'&&!win.scope) {
    const network=tab==='flow'
    const v=win.review=drumView(s,0,network,win.scope)
    if(network&&win.flowFocus?.scope===win.scope) {
      const {id,machine}=win.flowFocus
      v.node=v.graph.nodes.get(id)||(machine&&[...v.graph.nodes.values()].find(n=>n.machine===machine))||v.node
      v.all=win.flowFocus.all
    }
  }
  win.classList.toggle('flow-view',tab!=='summary')
  win.classList.add('production-desk')
  panels.layoutKey=null
}

function turnDesk(s,win,tab,scope,days) {
  if(!productionDesk(win)) return
  const focus=win.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')
  setDeskPage(s,win,tab,scope,days)
  updateUI(true)
  win.querySelector('.content').scrollTop=win.offsets?.[tab]||0
  if(focus) win.querySelector('[data-action="floorTab:'+tab+'"]')?.focus({preventScroll:true})
  frameMachine(s,true)
  projectCamera()
  sceneDirty=true
}

function deskCommand(s,win,command,arg) {
  if(command==='meterPick') {
    if(win.deskTab==='flow') {
      const n=win.meterGraph?.nodes[+arg]
      if(!n) return
      win.flowDetail=win.flowDetail===n.key?null:n.key
      updateUI(true)
      const target=win.querySelector('[data-index="'+n.at+'"]')
      target?.scrollIntoView({block:'nearest',behavior:'instant'})
      return
    }
    if(arg==='hide') {
      win.meterHidden=true
      win.querySelector('.meter-note').hidden=true
      focusMeterPath(win)
      placeMeterNote(win)
      return
    }
    inspectMeter(win,win.meterGraph.pace)
    const content=win.querySelector('.content'),head=win.querySelector('.meter-head')
    const tile=win.querySelector('.line-pace').getBoundingClientRect()
    const pinned=getComputedStyle(head).position==='sticky'?head.offsetHeight:0
    const center=content.getBoundingClientRect().top+(content.clientHeight+pinned)/2
    const delta=tile.top+tile.height/2-center

    // A redraw can interrupt a smooth scroll when Hilde switches to a taller explanation.
    content.scrollBy({top:delta,behavior:'instant'})
    return
  }
  if(command==='floorTab') return turnDesk(s,win,arg,win.scope,arg==='flow'?win.days||90:undefined)
  if(command==='investigate') {
    const live=productionDiagnosis(s).ranked.some(r=>r.level==='fault'&&r.lines.has(+arg))
    return turnDesk(s,win,'issues',+arg,live?0:MONTH)
  }
  if(command==='focusLine') {
    const [id,post]=arg.split('/')
    const o=lineMachine(s,+id)
    if(!o) return
    openStation(s,o)
    if(post==='cart') {
      const panel=panels.lastElementChild
      Object.assign(panel,{stationTab:'staff',crewTrade:'Transport'})
      refreshPanel(panel)
    }
    return
  }
  if(command==='deskMachine') {
    const o=s.objects.find(o=>shiftKey(s,o)===arg)||s.presses.find(o=>shiftKey(s,o)===arg)
    if(o) openStation(s,o)
    return
  }
  if(command==='deskCause') {
    if(arg==='control') return openPackingControl(s)
    if(win?.reply?.action?.[1]==='deskCause:'+arg) {
      const w=s.workers[windowWorkerIndex(s,win)]
      if(!currentWorkerReply(s,w,win.reply).action) return updateUI(true)
    }
    openPanel('constraints')
    const board=panels.lastElementChild
    if(!productionDesk(board)) return
    const [scope,id,period,cause,product]=arg.split('/')
    setDeskPage(s,board,'issues',+scope,period==='quarter'?3*MONTH:MONTH)
    const index=board.review.rows.findIndex(row=>cause?row.key===id+'/'+cause+'/'+product:row.scene.id===id)
    if(index<0&&cause) setDeskPage(s,board,'issues',+scope,0)
    else if(index>=0) {
      delete board.meterPick
      delete board.meterHidden
      board.review.index=index
      board.review.linked=board.review.rows[index].key
    }
    updateUI(true)
    return frameMachine(s,true)
  }
  const line=deskLine(s,win)
  if(win.scope>0&&!line) return updateUI(true)
  if(command==='lineMode'&&line&&['push','rope'].includes(arg)) line.releaseMode=arg
  if(command==='reserveSize') setProductionReserve(s,line,arg)
  updateUI(true)
}

function registerProductionDesk() {
  const windows=document.getElementById('windows')
  function point(e) {
    const track=e.target.closest('.stock-track')
    if(!track) return
    const bars=track.firstElementChild
    const left=bars.getBoundingClientRect().left
    const edge=bars.lastElementChild.getBoundingClientRect().left
    const count=bars.childElementCount-1
    inspectStock(track,e.clientX>=edge||!count?count:Math.floor((e.clientX-left)/(edge-left)*count))
  }
  windows.addEventListener('pointermove',point)
  windows.addEventListener('pointerdown',point)
  windows.addEventListener('focusin',e=>{
    if(e.target.matches('.stock-track')) inspectStock(e.target,+e.target.getAttribute('aria-valuenow'))
  })
  windows.addEventListener('keydown',e=>{
    const track=e.target
    if(!track.matches('.stock-track')) return
    const i=+track.getAttribute('aria-valuenow')
    const index={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:+track.getAttribute('aria-valuemax')}[e.key]
    if(index===undefined) return
    e.preventDefault()
    e.stopPropagation()
    inspectStock(track,index)
  })
  windows.addEventListener('change',e=>{
    if(!e.target.matches('.desk-lines')) return
    const win=e.target.closest('.window')
    delete win.offsets
    turnDesk(state,win,win.deskTab,+e.target.value)
    win.querySelector('.content').scrollTop=0
  })
}

function boardMeter(label,value,max,amount,color='') {
  const pct=max?Math.min(100,Math.max(0,100*value/max)):0
  return '<div class="desk-meter '+color+'"><span>'+tr(label)+'</span><i><em style="width:'+pct+'%"></em></i><strong>'+amount+'</strong></div>'
}

function packedTrend(s,id,product) {
  const row=s.floorLog?.rates[id]
  if(!row||row.product!==product||row.points.length<6) return ''
  const values=[]

  // Align complete three-day buckets to today. A partial interval would look like a sudden slump.
  for(let i=row.points.length;i>=6;i-=6) values.unshift(row.points.slice(i-6,i).reduce((a,b)=>a+b,0))
  const high=Math.max(1,...values)
  const bars=values.map(n=>'<i style="height:'+n*100/high+'%" title="'+n+'"></i>').join('')
  return '<div class="desk-trend"><span>'+tr('Verpackt')+'<small>'+deskDays(values.length*6)+'</small></span>'+
    '<div role="img" aria-label="'+tr('Stück je 3 Tage')+' · '+values.join(', ')+'">'+bars+'</div><small>'+tr('Stück je 3 Tage')+'</small></div>'
}

// The same calendar marks today, the forecast last load and the last on-time day.
// All game months have thirty days, so a calendar date must never roll into the next month.
function shipmentStamp(day) {
  return language==='de'?(day%MONTH+1)+'. '+dateAt(Math.floor(day/MONTH)):tr(cashDate(day,0))
}

function deliveryFlag() {
  return '<svg aria-hidden="true" viewBox="0 0 24 30"><path d="M2 28V2h20v14H2" fill="#fffbed" stroke="currentColor" stroke-width="2.5"/>'+
    '<path d="M2 2h7v7H2zM15 2h7v7h-7zM9 9h6v7H9z" fill="currentColor"/></svg>'
}

// A step is one handling unit, independent of how many lots share a truck.
// Keep the two fractional ends when a pallet straddles the current truck's capacity.
function loadSegments(from,to,units) {
  const count=Math.ceil(to/units)-Math.floor(from/units)
  if(to<=from||count>120) return ''
  let marks=''
  for(let n=from;n<to;) {
    const next=Math.min(to,n+units-n%units)
    marks+='<i style="flex-grow:'+(next-n)+'"></i>'
    n=next
  }
  return marks
}

// Read the completed quantity at the same scale as the remaining work on this line.
// Today's final load has half a day of drawing space, even with no later calendar day.
function handledSpan({load,now,start,resume},qty,done) {
  if(load==null||!done||done>=qty) return 0
  return Math.max(.5,load-Math.max(now,resume??start??now))*done/(qty-done)
}

// Include completed work and expired deadlines on the left of the shared calendar.
function loadingAxis(lots) {
  if(!lots.length) return
  const now=lots[0].race.now
  let end=now+1,past=0
  for(const {race,entry} of lots) {
    end=Math.max(end,race.start,race.resume??now,race.due,race.load)
    past=Math.max(past,now-(race.due??now),handledSpan(race,entry.order.qty,entry.done))
  }
  return {end,today:Math.max(30,100*past/(past+end-now))}
}

// Keep a visible interval for a load due today.
function loadOffset(day,now) {
  return day===now?0.5:day-now
}

function loadingTrack(order,race,progress,axis,compact=false) {
  const {due,now,start,resume,load}=race
  const {percent,steps,label,loads}=progress
  const {ready,units,complete,total}=steps
  const today=axis?.today??(percent===100?92:percent)
  const end=axis?.end??Math.max(now+1,due,load,start)
  const scale=(100-today)/(end-now)
  const at=d=>Math.max(0,today+scale*loadOffset(d,now))
  const span=(kind,left,right,content='')=>'<i class="race-'+kind+'" style="left:'+left+'%;width:'+Math.max(0,right-left)+'%">'+content+'</i>'
  const width=load==null||ready===order.qty?today*percent/100:scale*handledSpan(race,order.qty,ready)
  const left=Math.max(0,today-width)
  const finished=ready?span('complete',left,today,loadSegments(0,ready,units)):''
  const expired=due!=null&&due<now
  const missed=expired&&ready&&load!=null?span('late-done',Math.max(left,at(due)),today):''
  const workFrom=resume??start
  const begin=workFrom>now?at(workFrom)-(workFrom===load?scale/2:0):today
  const wait=begin>today?span('wait',today,begin):''
  let work='',buffer='',pin=''
  if(load!=null) {
    // A missed deadline must not colour the wait before a machine is free as production.
    const last=at(load)
    work=span('work',begin,last,loadSegments(ready,order.qty,units))
    if(due>load) buffer=span('gap',last,at(due))
    else if(due!=null&&due<load) buffer=span('late-work',Math.max(begin,at(due)),last)
    pin='<i class="race-load" style="left:'+last+'%"></i>'
  }
  const flag=due==null?'':'<i class="race-flag'+(expired?' missed':'')+'" style="left:'+at(due)+'%">'+deliveryFlag()+'</i>'
  const description=[label,loads,tr('Heute')+' '+shipmentStamp(now)]
  if(resume>now) description.push(tr('Weiterfertigung erwartet')+' '+shipmentStamp(resume))
  else if(start>now) description.push(tr('Produktionsbeginn')+' '+shipmentStamp(start))
  description.push(load==null?tr('Prognose offen'):tr('Letzte Verladung erwartet')+' '+shipmentStamp(load))
  if(due!=null) description.push(tr('Lieferfrist')+' '+shipmentStamp(due))
  return '<div class="race-track'+(compact?' compact':'')+'" role="img" aria-label="'+
    description.join(' · ')+'" data-steps="'+total+'" data-complete="'+complete+'" style="--done:'+percent+'%;--today:'+today+'%">'+
    finished+missed+wait+work+buffer+flag+pin+'<i class="race-today"></i></div>'
}

function lotFraction(order,done) {
  return order.qty?Math.max(0,Math.min(1,done/order.qty)):0
}

// A stack illustrates the share already handled. Other products fan out instead of stacking like cans.
function lotProgress(o,done,packed,compact=false) {
  const steps=handlingSteps(o,done)
  const label=tr(packed?'{0} verpackt':'{0} verladen').replace('{0}',done+' / '+o.qty)
  const loads=tr(steps.units===1?'{0} Stück':'{0} Ladungen').replace('{0}',steps.complete+' / '+steps.total)
  const percent=100*lotFraction(o,done)
  const progress={percent,steps,label,loads}
  if(compact) return progress

  // The detailed card also has a product pile and the explicit pallet count.
  const count=Math.ceil(percent*(o.product===0?12:3)/100)
  const art=count?sampleImage(o.product,false):''
  const pile=Array.from({length:count},(_,i)=>
    '<i style="left:'+i%3*15+'px;bottom:'+Math.floor(i/3)*7+'px;z-index:'+(12-i)+'">'+art+'</i>').join('')
  const hint=tr('Paletten zu je {0} Stück, letzte ggf. kleiner').replace('{0}',steps.units)
  const countText=steps.units===1?'':'<small title="'+hint+'">'+loads+'</small>'
  const head='<div class="race-count"><span aria-hidden="true">'+pile+'</span><b>'+label+'</b>'+countText+'</div>'
  return {...progress,head,countText,plain:head+'<div class="lot-progress" style="--done:'+percent+'%" aria-hidden="true"></div>'}
}

function raceHeading(race,progress,startLabel='Produktionsbeginn') {
  return race.start>race.now?'<div class="race-start">'+tr(startLabel)+' <b>'+shipmentStamp(race.start)+'</b>'+progress.countText+'</div>':progress.head
}

function raceOutcome(gap) {
  const daysText=Math.abs(gap)+(Math.abs(gap)===1?' Tag':' Tage')
  return tr(gap===0?'Am letzten Tag · kein Puffer':daysText+(gap>0?' Puffer':' zu spät'))
}

function loadingRace(s,entry,plan) {
  const clock=orderClock(s,entry,plan)
  return clock.race.due==null?'':orderTrack(s,{...clock,plan,entry})
}

function orderForecastNote(s,{entry,track,supply,buy,incoming}) {
  const {order,stage}=entry
  const parts=[]
  if(supply) {
    const id=supply.id??order.product,qty=supply.qty??(supply.missing?buy:incoming)
    const material=(qty?qty+' × ':'')+tr(products[id].material)
    const status=tr(supply.missing?'{0} fehlt.':'{0} unterwegs.').replace('{0}',material)
    const arrival=supply.missing?tr('Bitte nachbestellen.'):
      tr(supply.source==='Lieferant'?'Lkw erwartet am {0}':'Ankunft erwartet am {0}').replace('{0}',lotDate(Math.floor(supply.arrival+1e-8)))
    parts.push('<div class="forecast-supply'+(supply.missing?' loss':'')+'"><span><b>'+status+'</b> '+arrival+'</span>'+
      button(tr('Lieferanten')+' ↗','supplyFor:'+id)+'</div>')
  }

  // Report the observed count over complete game days, even if the forecast uses a shorter sample.
  const log=s.floorLog?.rates[track??entry.line??0]
  if(stage==='active'&&order!==s.runout&&log?.product===order.product) {
    const days=Math.floor(log.points.length/secondsPerDay)
    if(days) {
      const packed=log.points.slice(-motionSeconds(days)).reduce((sum,n)=>sum+n,0)
      const label=days===1?'Zuletzt {0} Stück in einem Tag verpackt':'Zuletzt {0} Stück in {1} Tagen verpackt'
      parts.push('<small>'+tr(label).replace('{0}',packed).replace('{1}',days)+'</small>')
    }
  }
  return parts.length?'<div class="forecast-context">'+parts.join('')+'</div>':''
}

function orderTrack(s,lot,axis,compact=false) {
  const {entry,plan,race,holiday,supply,issue,forecastDetails}=lot
  const {order,done,line}=entry
  const {due,load,gap,risk}=race
  const progress=lotProgress(order,done,!!line,compact)

  // Keep the shared calendar even when a blocked line can show only its stock and deadline.
  const shipping=axis??(order===s.runout?loadingAxis([{race,entry}]):null)
  const track=axis||load!==null?loadingTrack(order,race,progress,shipping,compact):''
  if(compact) return track
  const row=(caption,value,estimate=false)=>'<div class="race-caption"><span>'+tr(caption)+(estimate?' ≈':'')+'</span><strong>'+value+'</strong></div>'
  const deadline=order.spot&&!order.internal&&!holiday?row('Marktpreis',tr('Zahlung bei Abholung.')):
    due===null?row('Lieferfrist',tr('Offen')):row(holiday?'Eilauftrag':'Lieferfrist',shipmentStamp(due))
  const note=forecastDetails?orderForecastNote(s,lot):''
  if(load===null&&forecastDetails&&supply?.missing) return '<section class="load-race unknown supply-blocked">'+
    (track?progress.head+track:progress.plain)+row(order.internal?'Fertig':'Versand',tr('Termin offen'))+deadline+note+'</section>'
  if(load===null) return '<section class="load-race unknown">'+(track?progress.head+track:progress.plain)+deadline+
    '<b class="race-margin">'+tr('Prognose offen')+'</b><small>'+tr(issue||plan.issue||'Noch keine Messung')+'</small>'+note+'</section>'

  // A named purchase with a quantity already explains the forecast assumption.
  const purchase=forecastDetails&&(lot.buy||lot.parts?.some(p=>p.left&&!p.make))
  const chart=raceHeading(race,progress,forecastDetails?'Beginn':undefined)+track+
    row(forecastDetails?(order.internal?'Fertig':'Versand'):'Letzte Verladung erwartet',shipmentStamp(load),forecastDetails)+deadline+
    (plan.assumesSupply&&!purchase?'<small class="lot-assumption">⚠ '+tr('Nur bei rechtzeitiger Nachbestellung')+'</small>':'')+note
  if(due===null) return '<section class="load-race">'+chart+'</section>'
  const caution=risk==='tight'&&gap>0?' · '+tr('Frist gefährdet'):''
  const sign=risk==='early'?'✓ ':risk==='late'?'! ':'⚠ '
  return '<section class="load-race '+risk+'">'+chart+
    '<b class="race-margin">'+sign+raceOutcome(gap)+caution+'</b></section>'
}

function deskEstimate(s,job,plan) {
  if(!plan||plan.issue||job.internal) return ''
  const e=orderCost(s,job,plan)
  const stage=monthlyPace(s)||s.constraint
  const pace=mainCapacity(s)[stage]
  const perHour=e.net*pace/(job.qty*MONTH*s.hours)
  const yieldAtPace=Number.isFinite(perHour)&&pace>0?row(tr('Erwarteter Gewinn je Engpassstunde')+' · '+tr(stages[stage].name),flowAmount(perHour,true)):''
  return panelFold('desk-estimate','Kalkulation',row('Geschätzter Gewinn',flowAmount(e.net,true))+yieldAtPace+
    (plan.payment==null?'':row('Zahlungseingang',dateAt(plan.payment)))+
    group(link('Kalkulation','estimate'),link('Forschung','lab')))
}

function deskSummary(s,win) {
  const entries=orderEntries(s)
  const outgoing=entries.find(e=>e.order===s.runout)
  const orders=new Map(entries.filter(e=>e.stage!=='queued'&&e!==outgoing).map(e=>[e.line||0,e]))
  const outlook=orderOutlook(s)
  const title=(p,label)=>'<div class="desk-product">'+sampleImage(p,false)+'<div><small>'+label+'</small><b>'+
    tr(products[p].name)+'</b></div></div>'
  const timing=e=>loadingRace(s,e,outlook.get(e.order))||lotProgress(e.order,e.done,!!e.line).plain
  const report=productionDiagnosis(s)
  const main=report.line?mainCapacity(s):report.capacity
  const cards=[null,...s.lines].filter(line=>win.scope<0||win.scope===(line?.id||0)).map(line=>{
    const id=line?.id||0,p=line?.product??s.product
    const entry=orders.get(id)
    const job=entry?.order
    const waiting=entry?.stage==='pickup'
    const root=report.ranked.find(r=>r.level!=='opportunity'&&r.lines.has(id))
    const live=root?.level==='fault'?root:null
    const recent=floorReview(s,null,false,MONTH,id).find(row=>row.scene.product===p)
    const issue=live?problemName(s,live):recent?tr(reviewSubject(s,recent.scene)):''

    // Keep each lot's stations and service warnings in sync with its preview, even in the all-lines view.
    let throughput=''
    if(job&&!waiting) {
      const {steps,capacity}=problemRates(s,line,main)
      const {rates}=problemReport(s,live,capacity,steps,line)
      const flow={steps,rates,line,stage:root?.stage}
      const tone=live&&!['busy','overload'].includes(live.kind)?'late':'soon'
      throughput='<div class="desk-throughput">'+productionDiagram(s,{flow,id:root?.id,tone},true)+'</div>'
    }
    const plan=outlook.get(job)
    const time=job?timing(entry):''

    // Keep the real purchasing obstacle actionable even when the timeline assumes a timely reorder.
    const obstacle=!line&&job&&(plan.assumesSupply?orderPlan(s,job).issue:plan.issue)
    const remedy=obstacle&&remedyFor(s,obstacle)
    const action=remedy?problemCard(s,remedy):issue?button((live?'! '+tr('Jetzt'):'◷ '+tr('Letzte 30 Tage'))+' · '+issue+' ›','investigate:'+id):
      line?button(line.state,'focusLine:'+id):job?link('Auftragsbuch','order'):link('Kundenanfragen','product')

    // The machines already serve the next order. The loading ramp is still handling its predecessor.
    const overlap=!line&&outgoing
    const header=overlap?title(p,lineLabel(id)+' · '+tr('Fertigung')):win.scope<0?title(p,lineLabel(id)):''
    const shipping=overlap?title(s.runout.product,lineLabel(id)+' · '+tr(outgoing.phase))+timing(outgoing):''
    const staffing=s.lines.length?deskStaffing(s,line,plan,win.scope<0):''
    const drivers=lineDrivers(s,id)
    return '<section class="desk-card">'+header+throughput+(drivers.length!==1?row('Transport',driverCount(s,id,drivers)):'')+staffing+time+shipping+packedTrend(s,id,overlap?s.runout.product:p)+
      (waiting?paragraph('Wartet auf Abholung'):'')+action+(line?'':deskEstimate(s,job,plan))+'</section>'
  })
  return cards.join('')+comparisonSummary(s)+deskServices(s,win)+routineOffer(s,'production')
}

// The two policies are mutually exclusive. Just-in-time joins them after research.
function productionSwitch(s,advanced=false,line) {
  const mode=line?line.releaseMode||(useJit(s)?'rope':'push'):s.productionMode||'push'
  const jit=hasTech(s,jitTech)
  const buttons=Object.entries(productionModes).map(([id,name])=>{
    if(id==='jit'&&(line||!jit&&!advanced)) return ''
    return '<button data-action="'+(line?'lineMode:':'productionMode:')+id+'" aria-pressed="'+(mode===id)+'"'+
      (id==='jit'&&!jit?' disabled':'')+'>'+(mode===id?'✓ ':'')+tr(name)+'</button>'
  })
  return '<div class="drum-choice release-switch"><b>Produktionsweise</b>'+buttons.join('')+'</div>'
}

function releaseHint(mode) {
  return mode==='push'?'Jede Station arbeitet, bis der nächste Platz voll ist.':
    mode==='jit'?'Kleine Lose nach Verbrauch.':'Nur nachlegen, wenn am Taktgeber Platz frei wird.'
}

// The chart ends with a live reading. Statistics cover only recorded half-days.
function stockHistory(s,id,line,goal) {
  const b=observedStock(s,id,line?.product??s.product)
  const capacity=bufferLimit(s,id)
  const now=line?line.packed:id==='cart'?cartStock(s):queueStock(s,id)
  return stockChart(b,tr('Puffer')+' · '+bufferLocation(id),now,capacity,goal)
}

// Share the live point, warning thresholds, history and accessible readings across both views.
function stockChart(b,title,now,capacity,goal,controls='') {
  const scale=Math.max(capacity||0,goal||0,now,b?.max||0,1)
  const limit=(goal??capacity??scale)/3
  const samples=b?.samples||[]
  const bars=samples.concat(now).map(n=>
    '<i class="'+(n===0?'empty':n<limit?'low':'')+'" data-qty="'+n+'" style="height:'+100*n/scale+'%"></i>').join('')
  const detail=b?tr('Tiefster Stand')+' '+b.min+' · '+tr('Durchschnitt')+' '+b.mean.toLocaleString(languageTags[language],{maximumFractionDigits:1})+
    ' · '+tr('Höchster Stand')+' '+b.max+' '+tr('Stück'):tr('Noch keine Messung')
  const current=tr('Jetzt')+' '+now+(capacity?' / '+capacity:'')
  const target=goal==null?'':'<span class="stock-target" style="bottom:'+100*goal/scale+'%"></span>'
  const range=b?stockAge(samples.length):tr('Noch keine Messung')
  const legend='<span class="empty">'+tr('Leer')+'</span><span class="low">'+tr('Wenig Vorrat')+'</span>'
  const key=goal==null?'':'<span class="stock-key">'+tr('Pufferziel')+' '+goal+'</span>'
  const heading=controls||'<b>'+title+'</b>'
  return '<div class="stock-history"><div class="stock-head">'+heading+'<strong>'+current+'</strong></div>'+
    '<div class="stock-track" tabindex="0" role="slider" aria-readonly="true" aria-label="'+tr('Pufferverlauf')+' · '+title+
    '" aria-valuemin="0" aria-valuemax="'+samples.length+'" aria-valuenow="'+samples.length+'" aria-valuetext="'+current+' · '+detail+'">'+
    '<div class="stock-bars">'+bars+'</div>'+target+'<output><b></b><small>'+detail+'</small></output></div>'+
    '<div class="stock-keyline"><span>'+range+'</span>'+legend+key+'</div></div>'
}

function stockAge(steps) {
  if(!steps) return tr('Jetzt')
  if(steps===secondsPerDay) return tr('Vor einem Tag')
  return tr('Vor {0} Tagen').replace('{0}',(steps/secondsPerDay).toLocaleString(languageTags[language]))
}

// Point at a sample or use the arrow keys to inspect it without changing stock or the release target.
function inspectStock(track,index) {
  const bars=track.firstElementChild.children
  const last=bars.length-1
  const i=Math.max(0,Math.min(last,index))
  if(bars[i].classList.contains('reading')) return
  const value=stockAge(last-i)+' · '+bars[i].dataset.qty+' '+tr('Stück')
  track.querySelector('.reading')?.classList.remove('reading')
  bars[i].classList.add('reading')
  track.querySelector('output b').textContent=value
  track.setAttribute('aria-valuenow',i)
  track.setAttribute('aria-valuetext',value+' · '+track.querySelector('small').textContent)
}

function reserveChoice(s,line) {
  const {stage,goal,options}=reserveOptions(s,line)
  const labels={small:'Klein',normal:'Normal',large:'Groß','':'Automatik'}
  const buttons=options.map(([qty,id])=>boardSwitch('reserveSize:'+(id||'auto'),tr(labels[id])+' · '+qty,goal===qty))
  return '<div class="drum-choice"><b>Pufferziel</b>'+buttons.join('')+'</div>'+stockHistory(s,stage,line,goal)+
    (line?'':packingControlResult(s))
}

function sideDeskControl(s,line) {
  const paced=line.releaseMode?line.releaseMode==='rope':useJit(s)
  const drivers=lineDrivers(s,line.id)
  return '<section class="floor-report drum-sheet"><div class="drum-head"><strong>Packtisch</strong>'+
    button('Maschine zeigen','focusLine:'+line.id)+'</div>'+productionSwitch(s,false,line)+
    '<div class="rope-note">'+tr(releaseHint(paced?'rope':'push'))+'</div>'+
    (paced?reserveChoice(s,line):stockHistory(s,'line-'+line.id,line))+(drivers.length===1?row('Transport',properName(drivers[0].name)):driverRows(s,line.id,null,drivers))+
    row('Teile unterwegs',line.transit||0)+'</section>'
}

// Keep observation and operation separate. An active interruption remains one tap away.
function deskPageBody(s,win) {
  if(!win.deskTab||win.scope>0&&!deskLine(s,win)) {
    // Building a buffer requires the live main-line controls, even in a factory with no history.
    const building=floorPlan?.visit&&win.dataset.kind==='production'
    const tab=win.deskTab||(building?'control':'issues')
    const urgent=win.dataset.kind==='constraints'&&productionDiagnosis(s).ranked.find(r=>r.level==='fault')
    setDeskPage(s,win,tab,urgent?[...urgent.lines][0]:win.scope,urgent||building?0:90)
  }
  const tab=win.deskTab
  const nav='<nav class="desk-tabs">'+Object.entries(boardLabels).map(([id,name])=>
    boardSwitch('floorTab:'+id,name,id===tab)).join('')+'</nav>'
  const scope=boardScope(s,win)
  let body
  if(tab==='summary') body=deskSummary(s,win)
  if(tab==='flow'&&win.days) {
    const periods=boardSwitch('floorPeriod:month','Letzte 30 Tage',win.days===30)+boardSwitch('floorPeriod:quarter','Letzte 90 Tage',win.days===90)
    return nav+scope+'<div class="desk-interval"><nav class="floor-period flow-period">'+periods+'</nav></div>'+
      lineSheet(s,win)
  }
  if(tab==='issues'||tab==='flow') {
    const current=win.review&&!win.review.graph
    const issue=tab==='issues'

    // Keep the cause and the meters on the same calendar while the window stays open.
    if(current&&win.review.stamp!==problemSecond(s.time)) {
      const review=win.review,selected=review.linked||review.index&&review.rows[review.index]?.key
      review.rows=floorReview(s,null,false,win.days,win.scope,{background:true})
      review.index=Math.max(0,review.rows.findIndex(r=>r.key===selected))
      review.stamp=problemSecond(s.time)
    }
    const live=issue&&current&&productionDiagnosis(s).ranked.some(r=>r.level==='fault'&&(win.scope<0||r.lines.has(win.scope)))
    const head='<div class="desk-interval'+(live?' fault':'')+'">'+floorPeriod(current?win.review:null)+'</div>'

    // A direct link from a conversation or a machine identifies one specific observation.
    const linked=win.review?.linked&&win.review.rows.find(r=>r.key===win.review.linked)
    const source=linked?'<div class="review-title"><b>'+tr(reviewSubject(s,linked.scene))+'</b><small>'+
      tr(reviewLine(linked))+'</small></div>':''
    body=head+source+(current?lineSheet(s,win,linked):issue?constraintPanel(s,win):drumSheet(s,win))
  }
  if(tab==='control') {
    const l=deskLine(s,win)
    body=l?sideDeskControl(s,l):drumSheet(s,win)
    if(!win.review?.picking&&!win.review?.lesson) body+=deskSupply(s,l)+(l?'':productionSettings(s))
  }
  return nav+scope+body
}

function deskSupply(s,line) {
  const id=line?.product??s.product
  const stock=stockForecast(s,id)
  const loads=incomingSupplies(s,id)
  const next=loads[0]
  const comparison=supplyComparison(stock,loads)
  const missing=stock.qty<stock.needed
  const cover=stock.cover!=null&&missing?dealClock(stock.cover):'—'
  const warning=missing&&(comparison?.late||!next||!stock.qty)
  const quantity=row(products[id].material,stock.qty+' '+tr('Stück'))
  const delivery=row('Lieferung',next?dealClock(next.left):'—')
  const usable=comparison?.incoming
  const atMachine=usable&&supplyReadyIn(usable)>usable.left?row('An den Maschinen',dealClock(supplyReadyIn(usable))):''
  const supply='<div class="stock-compare'+(warning?' late':'')+'">'+quantity+row('Leer in',cover)+delivery+atMachine+'</div>'
  const links=group(button('Einkauf','supplyFor:'+id),link('Lager','storage'),
    button('Zwischenlager · '+mark(buildables.buffer[1]),'construct:buffer',s.money<buildables.buffer[1]))
  return panelFold('stock-compare','Vorrat'+(warning?' !':'')+' · '+tr(products[id].material),supply+links)
}

function timeStrip(codes,title) {
  if(!codes) return '<small>'+tr('Noch keine Messung')+'</small>'
  const names={w:'Läuft',b:'Rückstau',s:'Wartet auf Teile',h:'Wartet auf Freigabe',m:'Wartung',p:'Pause',a:'Abwesend',t:'Unterwegs',i:'Bereit'}
  const counts={}
  for(const code of codes) counts[code]=(counts[code]||0)+1
  const sorted=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])
  const share=code=>Math.round(counts[code]/codes.length*100)+' %'
  const text=code=>tr(names[code])+' · '+share(code)
  const slices=sorted.map(k=>'<i class="slice-'+k+'" style="flex:'+counts[k]+'"></i>').join('')
  const keys=sorted.map(k=>'<span><i class="slice-'+k+'"></i>'+tr(names[k])+' <b>'+share(k)+'</b></span>').join('')
  const titleText=title==='Betrieb'&&sorted[0]==='b'?tr('Rückstau dieser Maschine')+' · '+share('b'):
    tr(title==='Betrieb'?'Rückblick':title)+' · '+text(sorted[0])
  return '<details class="work-slices" data-fold="work-'+title+'"><summary class="hover-summary">'+titleText+' · '+deskDays(codes.length)+
    '<span class="time-bar" role="img" aria-label="'+sorted.map(text).join(', ')+'">'+slices+'</span></summary>'+
    '<div class="time-legend"><small>'+tr('Beobachtet')+' · '+deskDays(codes.length)+'</small>'+keys+'</div></details>'
}

function deskServices(s,win) {
  const id=win.scope
  const tools=[...activeMachines(s),...s.objects.filter(o=>departments[o.type]||o.lineId&&o.type!=='bench')]
  const worn=tools.filter(o=>o.health!=null&&(id<0||(o.lineId||0)===id)).sort((a,b)=>a.health-b.health)
  const maintenance=worn.slice(0,8).map(o=>button(tr(o.name||buildables[o.type][0])+' · '+Math.ceil(o.health)+' %',
    'deskMachine:'+shiftKey(s,o))).join('')
  const roster=s.workers
  const active=roster.filter(w=>!w.training&&!w.sick&&w.onDuty!==false)
  const pauses=active.filter(w=>['smoke','talk'].includes(w.agent?.activity))
  const work=boardMeter('Im Dienst',active.length,roster.length,active.length+' / '+roster.length)+
    boardMeter('Pause',pauses.length,active.length,pauses.length,'deadline')
  const links=group(link('Schicht & Pausen','shift'),link('Belegschaft','crew'),link('Versand','shipping'),
    link('Versorgung','overlays'),link('Forschung','lab'),link('Betriebsstatistik','stats'))
  return panelFold('desk-work','Wartung · '+tr('Schicht & Pausen'),group(maintenance)+work+links)
}

function stationBreakdown(s,d,tab) {
  const log=s.floorLog
  const worker=tab==='staff'&&d.crew.worker
  const codes=worker?log?.staff[worker.serial]:log?.machines[shiftKey(s,d.o)]
  if(tab==='staff') return worker?timeStrip(codes,'Arbeitszeit'):''
  const root=floorReview(s,d.o).find(r=>r.role!=='cause'&&r.scene.product===(d.product??s.product))
  const back=root?button(tr('Zeitverlust der Linie')+' · '+tr(reviewSubject(s,root.scene))+' · '+deskDays(root.time),
    'deskCause:'+(d.line?.id||0)+'/'+root.scene.id):''
  if(tab==='improve') return root?'<div class="desk-warning">'+paragraph('Ein Ausbau hier behebt diesen Engpass nicht.')+back+'</div>':''
  return timeStrip(codes,'Betrieb')+back
}

registerLocale(`
Produktionssteuerung|Production control|Pilotage de la production|Controllo produzione|Control de producción|生産管理|生产管理
Produktionsweise|Production mode|Mode de production|Modalità produttiva|Modo de producción|生産方式|生产方式
Nur nachlegen, wenn am Taktgeber Platz frei wird.|Start more work only when the pacemaker frees up space.|Ne relancer la production que quand le poste pilote libère de la place.|Riprendi solo quando la fase guida libera spazio.|Reponer solo cuando la etapa que marca el ritmo deja sitio.|基準工程に空きができたら補充します。|节拍工序腾出空间后才补料。
Kleine Lose nach Verbrauch.|Replenish in small batches as stock is used.|Réapprovisionner par petits lots selon la consommation.|Rifornire in piccoli lotti in base al consumo.|Reponer en lotes pequeños según el consumo.|消費に応じて小ロットで補充します。|按消耗量小批补充。
Alle Linien|All lines|Toutes les lignes|Tutte le linee|Todas las líneas|全ライン|所有生产线
Je Engpass zählt nur die Ursache. Sieh nach, wo am meisten Zeit verloren geht.|Each bottleneck is counted at its source. See where the most time is lost.|Chaque goulot est compté à sa source. Voyez où vous perdez le plus de temps.|Ogni collo di bottiglia conta solo alla fonte. Guarda dove perdi più tempo.|Cada cuello de botella cuenta solo en su origen. Mira dónde pierdes más tiempo.|原因ごとに集計します。時間を最も失った場所を確認しましょう。|每个瓶颈按源头统计。看看哪里损失的时间最多。
Zeigt, woher die Teile kommen und wer sie abnimmt.|See where parts come from and who uses them.|Voir l’origine et la destination des pièces.|Mostra da dove arrivano i pezzi e chi li usa.|Muestra de dónde vienen las piezas y quién las recibe.|部品の供給元と送り先を表示します。|查看零件的来源和去向。
Jede Station arbeitet, bis der nächste Platz voll ist.|Each station works until the next buffer fills.|Chaque poste travaille jusqu’à remplir le stock suivant.|Ogni stazione lavora finché lo spazio a valle è pieno.|Cada estación trabaja hasta llenar el siguiente almacén.|次の置き場が満杯になるまで作業します。|各工位持续生产，直到下游缓冲区装满。
Überblick|Overview|Vue générale|Riepilogo|Resumen|概要|概览
Zeigt Fortschritt und Liefertermine deiner Aufträge.|See order progress and delivery deadlines.|Voir l’avancement des commandes et les délais de livraison.|Mostra l’avanzamento degli ordini e le scadenze di consegna.|Consulta el avance de los pedidos y sus fechas de entrega.|受注した注文の進み具合と納期を確認します。|查看订单进度和交货期限。
Steuerung|Control|Pilotage|Controllo|Control|制御|调度
Linie|Line|Ligne|Linea|Línea|ライン|生产线
Pufferziel|Buffer target|Stock cible|Scorta obiettivo|Reserva deseada|目標在庫|目标缓冲量
Klein|Small|Petit|Piccola|Pequeña|小|小
Groß|Large|Grand|Grande|Grande|大|大
Stück|units|pièces|pezzi|ud.|個|件
Lieferung|Delivery|Livraison|Consegna|Entrega|納入|交货
Abwesend|Absent|Absent|Assente|Ausente|不在|离岗
Im Dienst|On duty|En service|In servizio|De turno|勤務中|当班
Arbeitszeit|Working time|Temps de travail|Ore di lavoro|Tiempo de trabajo|勤務時間|工作时间
Beobachtet|Observed|Observé|Osservato|Observado|観測済み|已观测
Noch keine Messung|No samples yet|Aucun relevé|Nessun dato|Sin datos aún|計測前|暂无数据
Gebremst durch|Held up by|Freiné par|In attesa di|Frenado por|遅れの原因|受阻于
Ein Ausbau hier behebt diesen Engpass nicht.|An upgrade here will not fix this bottleneck.|Une amélioration ici ne résoudra pas ce goulot.|Potenziare qui non risolve il collo di bottiglia.|Una mejora aquí no resolverá este cuello de botella.|ここを強化しても、このボトルネックは解消しません。|升级此处无法解决这个瓶颈。
Vor einem Tag|One day ago|Il y a un jour|Un giorno fa|Hace un día|1日前|1天前
Vor {0} Tagen|{0} days ago|Il y a {0} jours|{0} giorni fa|Hace {0} días|{0}日前|{0}天前
Wenig Vorrat|Low stock|Stock bas|Scorta bassa|Poco stock|残りわずか|库存偏低
Pufferverlauf|Buffer history|Historique du stock tampon|Storico scorta|Historial de reserva|バッファーの推移|缓冲量走势
Tiefster Stand|Low|Mini|Minimo|Mínimo|最低|最低
Durchschnitt|Mean|Moyenne|Media|Media|平均|平均
Höchster Stand|High|Maxi|Massimo|Máximo|最高|最高
Meiste Bremszeit|Longest delay|Retard cumulé le plus long|Ritardo più lungo|Mayor demora total|累積遅延が最大|累计延误最长
Prognose offen|No forecast yet|Prévision en attente|Previsione in sospeso|Sin previsión aún|予測未定|暂无预测
Am letzten Tag|On the last day|Le dernier jour|L’ultimo giorno|El último día|最終日|最后一天
{0} Tage zu spät|{0} days late|{0} jours de retard|{0} giorni di ritardo|{0} días de retraso|{0}日遅れ|延迟{0}天
1 Tag zu spät|1 day late|1 jour de retard|1 giorno di ritardo|1 día de retraso|1日遅れ|延迟1天
Frist gefährdet|Deadline at risk|Délai menacé|Scadenza a rischio|Plazo en riesgo|納期遅延の恐れ|可能逾期
Erwarteter Gewinn je Engpassstunde|Expected profit per bottleneck hour|Bénéfice estimé par heure de goulot|Utile previsto per ora del collo di bottiglia|Beneficio previsto por hora del cuello de botella|制約工程１時間あたりの予想利益|瓶颈工序每小时预期利润
Ein Feld pro Tag. Orange zeigt, wie lange es hier stockte.|One square per day. Orange shows how long work stalled here.|Une case par jour. L’orange indique la durée du blocage.|Un riquadro al giorno. L’arancione mostra quanto è durato il blocco.|Una casilla por día. El naranja indica cuánto duró el atasco.|1マスは1日。橙色の高さは滞った時間です。|每格一天，橙色高度代表受阻时间。
Mit einer Tür hier wär ich schon zurück. Jetzt kenne ich jede Tapete.|A door here and I’d be back already. I know every inch of wallpaper.|Avec une porte ici, je serais déjà revenu. Je connais le papier peint par cœur.|Con una porta qui sarei già tornato. Ormai conosco la carta da parati a memoria.|Con una puerta aquí ya habría vuelto. Me sé el papel pintado de memoria.|ここに扉があればもう戻ってますよ。壁紙は全部覚えました。|这儿有扇门我早就回来了。墙纸上的花纹我都能背了。
Auf dem Weg zum Packtisch hab ich mehr von der Halle gesehen als bei der Werksführung.|I saw more of the shop on the way to packing than on the factory tour.|En allant à l’emballage, j’ai vu plus de l’atelier que pendant la visite guidée.|Andando all’imballo ho visto più reparto che durante la visita guidata.|De camino a embalaje vi más planta que en la visita guiada.|梱包台への道のりは工場見学より見どころが多いですよ。|去包装台的路上我看到的车间比参观时还多。
Bremste die Linie|Held up the line|Freinait la ligne|Rallentava la linea|Frenó la línea|ラインを遅らせた工程|曾拖慢产线
Hatte Rückstau|Backed up|Était saturé|Era in coda|Tuvo atasco|滞留していた|曾有积压
Wartete|Waited|Attendait|In attesa|Esperó|待機していた|曾等待
Alle Packtische|All packing benches|Tous les postes d’emballage|Tutti i banchi di imballo|Todas las mesas de embalaje|すべての梱包台|所有包装台
Gemessener Engpass|Measured bottleneck|Goulot observé|Collo di bottiglia misurato|Cuello de botella medido|実測の制約工程|实测瓶颈
Sie haben den Takt vorgegeben, Chef. Ob sich die Engpässe daran halten, steht im nächsten Kapitel.|You set the pace, boss. Whether the bottlenecks obey is in the next chapter.|Vous avez fixé le rythme, chef. On saura au chapitre suivant si les goulots obéissent.|Ha dato il ritmo, capo. Se i colli di bottiglia obbediscono lo vedremo nel prossimo capitolo.|Usted marcó el ritmo, jefe. En el próximo capítulo veremos si los cuellos de botella obedecen.|社長が拍子を決めました。制約工程が従うかは次の章です。|老板，您定了节拍。瓶颈听不听话，咱们下章再说。
Einfache Strecke|One way|Aller simple|Solo andata|Solo ida|片道|单程
Felder je Monat|Tiles per month|Cases par mois|Caselle al mese|Casillas por mes|月間の移動マス|每月移动格数
Stück je 3 Tage|Units per 3 days|Pièces par 3 jours|Pezzi ogni 3 giorni|Unidades cada 3 días|3日ごとの個数|每3天件数
Auslastung geglättet|Smoothed usage|Utilisation lissée|Utilizzo medio|Uso suavizado|平滑稼働率|平滑利用率
Schraffur zeigt fehlende Messwerte.|Hatching marks missing data.|Hachures sans mesure.|Tratteggio senza dati.|Rayado sin datos.|斜線は未計測です。|斜线表示没有记录。
In {0} insgesamt {1} gebremst|Held up the line for {1} in {0}|Ligne freinée pendant {1} sur {0}|Linea rallentata per {1} in {0}|Línea frenada durante {1} de {0}|{0}で計{1}ラインが停滞|{0}内累计受阻{1}
Vor dem Teilewagen|Before the cart|Avant le chariot|Prima del carrello|Antes del carro|台車の手前|零件车前
Vor der Fertigung|Before production|Avant la production|Prima della lavorazione|Antes de fabricar|加工前|生产前
Vor dem Verpacken|Before packing|Avant emballage|Prima dell’imballaggio|Antes de embalar|梱包前|包装前
Vor dem Stapler|Before the forklift|Avant le chariot élévateur|Prima del muletto|Antes de la carretilla|フォークリフトの手前|叉车前
Prämie für keine Option erreichbar.|No option earns the bonus.|Prime inaccessible dans tous les cas.|Premio irraggiungibile in ogni caso.|Ninguna opción logra el premio.|どの案でも賞与に届きません。|所有方案均无法获得奖金。
Tisch {0} wartete|Bench {0} waited|Poste {0} en attente|Banco {0} in attesa|Mesa {0} en espera|梱包台{0}は待機|包装台{0}曾等待
Nächste 30 Tage|Next 30 days|30 prochains jours|Prossimi 30 giorni|Próximos 30 días|今後30日間|未来30天
Vor dem gewählten Taktgeber halten wir Teile bereit. Der echte Engpass hält sich womöglich woanders auf. Der hat ja keine Stechuhr.|We keep parts ready for your chosen pacemaker. The actual bottleneck may be elsewhere. It doesn’t clock in.|On garde des pièces devant le poste choisi. Le vrai goulot peut être ailleurs. Il ne pointe pas, lui.|Teniamo pezzi pronti davanti al banco scelto. Il vero collo di bottiglia può essere altrove. Mica timbra il cartellino.|Guardamos piezas antes del puesto elegido. El cuello de botella real quizá esté en otro lado. Ese no ficha.|選んだ工程の前に部品を置きます。本当の制約工程は別かも。あれは出勤簿に署名しませんから。|选定的节拍工序前要备好零件。实际瓶颈或许在别处，它可不用打卡。
Wenn der gewählte Taktgeber Teile abnimmt, darf vorne nachgelegt werden. Das Seil existiert nur auf dem Papier. Genau wie mein freier Freitag.|When your chosen pacemaker takes parts, we can release more. The rope exists only on paper. Like my Friday off.|Quand le poste choisi prend des pièces, on relance en amont. La corde existe sur le papier. Comme mon vendredi de congé.|Quando il banco scelto preleva i pezzi possiamo rifornirlo. La corda è solo sulla carta. Come il mio venerdì libero.|Cuando el puesto elegido toma piezas, reponemos. La cuerda solo existe en el papel. Como mi viernes libre.|選んだ工程が部品を使ったら補充します。ロープは書類上だけ。私の金曜休みと同じです。|选定的节拍工序取件后，前面就能补料。绳子只存在于纸上，跟我周五的假一样。
{0} von {1} Tagen erfasst, davon {2} gebremst|{0} of {1} days observed, held up for {2}|{0} jours observés sur {1}, dont {2} de retard|{0} giorni osservati su {1}, di cui {2} di ritardo|{0} de {1} días observados, con {2} de demora|{1}日中{0}日を計測、停滞は{2}|{1}天内已记录{0}天，其中受阻{2}
Rückstau dieser Maschine|Backlog at this machine|Blocage de cette machine|Blocco della macchina|Atasco en esta máquina|この機械の滞留|本机积压
Zeitverlust der Linie|Line delay|Temps perdu sur la ligne|Ritardo della linea|Demora de la línea|ラインの遅れ|产线延误
Noch {0} zu verladen|{0} still to load|{0} pièces à charger|{0} da caricare|Faltan {0} por cargar|残り{0}個を積み込み|还需装货{0}件
Letzte Verladung erwartet|Last load expected|Dernier chargement prévu|Ultimo carico previsto|Última carga prevista|最終積込予定日|预计最后装货日
{0} verpackt|{0} packed|{0} emballés|{0} imballati|{0} embalados|{0}個梱包済み|已包装 {0} 件
{0} Tage Puffer|{0} days to spare|{0} jours de marge|{0} giorni di margine|{0} días de margen|余裕{0}日|余量 {0} 天
1 Tag Puffer|1 day to spare|1 jour de marge|1 giorno di margine|1 día de margen|余裕1日|余量 1 天
Am letzten Tag · kein Puffer|Last day · no time to spare|Dernier jour · aucune marge|Ultimo giorno · nessun margine|Último día · sin margen|最終日 · 余裕なし|最后一天 · 无余量
{0} Tage vor der Frist|{0} days before deadline|{0} jours avant l’échéance|{0} giorni prima della scadenza|{0} días antes del plazo|納期の{0}日前|提前{0}天
1 Tag vor der Frist|1 day before deadline|1 jour avant l’échéance|1 giorno prima della scadenza|1 día antes del plazo|納期の1日前|提前1天
Voraussichtlich {0}|Expected {0}|Prévision : {0}|Previsione {0}|Previsión de {0}|予測では{0}|预计{0}
90 Tage|90 days|90 jours|90 giorni|90 días|90日|90天
Vor 90 Tagen|90 days ago|Il y a 90 jours|90 giorni fa|Hace 90 días|90日前|90天前
Tage|days|jours|giorni|días|日間|天
`)

registerProductionDesk()
