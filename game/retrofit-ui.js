'use strict'

// Always name the installed assembly first. A purchased part still belongs to the mechanic until handover.
const stageNumbers=['','I','II','III','IV','V','VI']
function retrofitHeading(q) {
  return tr(q.name+' · Stufe '+stageNumbers[q.stage]+' von '+stageNumbers[q.max]+' · '+q.part)
}
function retrofitChange(before,after) {
  const n=Number(((after/before-1)*100).toFixed(2))
  return n?(n>0?'+':'')+retrofitUnits(n)+' %':''
}
function retrofitBenefit(q) {
  const speed=retrofitChange(q.rate,q.nextRate),wear=retrofitChange(q.wear,q.nextWear)
  return [speed&&speed+' Maschinentakt',wear&&wear+' Verschleiß'].filter(Boolean).join(' · ')
}
function retrofitTerms(q) {
  if(q.status==='max') return 'Voll ausgebaut'
  if(q.status==='working') return 'Umbau · '+q.next+' · noch '+Math.ceil(q.remaining)+' s · 1×'
  return 'Nächste Stufe · '+q.next
}
function retrofitNotice(s,q) {
  if(q.status==='funds') return 'Es fehlen '+unitMark(q.price-s.money)
  if(q.status==='research'||q.status==='locked') {
    const issue=techIssue(s,q.tech)
    return ['Forschung fehlt',...q.missing.map(id=>techniques[id][0]),issue].filter(Boolean).join(' · ')
  }
  return q.status==='blocked'?q.reason:''
}
function retrofitTime(q) {
  return 'Stillstand · '+q.seconds+' s · 1×'
}
function retrofitDelivery(q,compact=false) {
  if(!q.before&&!q.after&&q.nextBottleneck) return 'Engpass · '+q.nextBottleneck
  const cause=!q.gain&&q.nextBottleneck?' · '+q.nextBottleneck:''
  const change=compact&&q.gain?'+'+retrofitUnits(q.gain):retrofitUnits(q.before)+' → '+retrofitUnits(q.after)
  return 'geschätzt · '+change+cause
}
function retrofitTip(s,q) {
  const lines=[retrofitHeading(q),tr(retrofitTerms(q))]
  if(q.status!=='max'&&q.status!=='working') {
    lines.push(tr([retrofitBenefit(q),mark(q.price),retrofitTime(q)].filter(Boolean).join(' · ')))
    lines.push(tr(retrofitNotice(s,q)))
  }
  return lines.filter(Boolean).join('\n')
}

// Every purchase is local. Shared equipment still opens the existing editable construction plan.
function retrofitOffer(s,q,win) {
  if(!q) return ''
  let action='',detail=''
  if(q.status==='working') {
    detail=meter(100*(1-q.remaining/q.seconds))
    if(q.cancelToken) action=button('Einbau stornieren · +'+mark(q.price),'cancelRetrofit:'+q.cancelToken)
  } else if(q.status!=='max') {
    const ready=q.status==='ready'
    const issue=retrofitNotice(s,q)
    const terms=[retrofitBenefit(q),ready?'':mark(q.price),retrofitTime(q)].filter(Boolean)
    detail='<small>'+terms.join(' · ')+'</small>'
    if(issue) detail+='<small class="retrofit-issue">'+issue+'</small>'
    if(ready) {
      action=button('Upgrade · '+mark(q.price),'orderRetrofit:'+q.token)
      detail+='<small>Versand pro Monat · '+retrofitDelivery(q)+'</small>'
      const reserve=retrofitReserve(s,q)
      detail+=investmentWarning(s,q.price)
      if(reserve<0) detail+='<small class="retrofit-issue">Tiefstand bis Zahlung · '+unitMark(reserve)+'</small>'
    } else if(q.status==='funds') {
      action=link('Zahlungskalender','cash')
      const next=s.accounts.filter(a=>a.amount>0).sort((a,b)=>a.month-b.month)[0]
      const order=s.job&&!s.job.internal&&scheduleOrders(s,[]).get(s.job)
      if(order&&order.payment!=null&&(!next||order.payment<next.month)) {
        detail+='<small>Zahlungseingang · geschätzt · '+dateAt(order.payment)+' · '+mark(order.payable)+'</small>'
      } else if(next) detail+='<small>Zahlungseingang · '+dateAt(next.month)+' · '+mark(next.amount)+'</small>'
    } else if(q.status==='research'||q.status==='locked') action=button('Forschungsweg','upgradePath:'+q.tech)
  }
  const alert=win?.changedRetrofit===q.key?'<small role="alert">Angebot geändert. Bitte erneut prüfen.</small>':''
  return '<section class="retrofit-offer" data-status="'+q.status+'"><b>'+retrofitTerms(q)+'</b>'+detail+alert+action+'</section>'
}

// Compare total installed rates. Only the difference to the current stage counts as a new gain.
function retrofitComparison(s,o,q) {
  if(!q) return ''
  const percent=n=>Math.round(n*100)+' %'
  const compare=(a,b)=>q.status==='max'?a:a+' → '+b
  let rows=row('Maschinentakt',compare(percent(q.rate),percent(q.nextRate)))
  if(o.type==='bench'&&o.fixture) {
    const now=priceFormat.format(cartUnloadDays(s))
    const next=q.nextRate&&priceFormat.format(cartUnloadDays(s,{bench:o,rate:q.nextRate}))
    rows+=row('Abladen · Tage je Stück',compare(now,next))
  }
  if(q.wear!=null&&o.type!=='bench') rows+=row('Verschleiß je Stück',compare(percent(q.wear),percent(q.nextWear)))
  if(q.status!=='max'&&q.status!=='working'&&q.before!=null&&q.after!=null) {
    if(q.status!=='ready') rows+=row('Versand pro Monat',retrofitDelivery(q))
    if(q.gain>0&&q.payback>0) rows+=row('Amortisation · geschätzt',Math.ceil(q.payback)+' Mon.')
    if(q.nextBottleneck) rows+=row('Nächster Engpass',q.nextBottleneck)
    if(q.pairPrice>0) rows+=row('Beide Maschinen · '+mark(q.pairPrice),'+'+retrofitUnits(q.pairGain)+' · Stück pro Monat')
  }
  const path=retrofitPath(s,o).map(step=>{
    const installed=step.stage===q.stage
    const terms=step.stage>1?' · '+mark(step.price)+' · '+step.seconds+' s':''
    const projects=step.requirements.map(id=>button((hasTech(s,id)?'✓ ':'')+techniques[id][0],'readTech:'+id))
    return '<div class="retrofit-stage'+(installed?' installed':'')+'">'+
      '<canvas aria-hidden="true" data-stage="'+step.stage+'"></canvas><div><b>'+
      (installed?'✓ ':'')+stageNumbers[step.stage]+' · '+step.part+'</b>'+
      '<small>'+percent(step.rate)+terms+'</small>'+group(...projects)+'</div></div>'
  }).join('')
  return '<section class="retrofit-comparison"><h4>Nur diese Maschine</h4>'+rows+path+retrofitReadings(s,o,q)+'</section>'
}

function inspectRetrofit(s,o) {
  if(!o||o.removed) return
  const source=panels.lastElementChild
  if(inspectedMachine(s,source)===o&&source.stationTab==='improve') return
  if(source) source.preserve=true
  if(o.worksId) visitSite(o.worksId,o.slot)
  else openStation(s,o)
  if(source) delete source.preserve
  const win=panels.lastElementChild
  if(!o.worksId) {
    if(inspectedMachine(s,win)!==o) return
    win.stationTab='improve'
    win.querySelector('.content').scrollTop=0
  }
  if(source&&source!==win&&source.dataset.kind!=='guide') win.returnTo=source
  refreshPanel(win)
}

// Resolve the actual owned asset, including a fixed table or a two-position finishing cell.
function floorMachine(s,h) {
  if(!h||h.flow||building||floorPlan||briefingFocus) return
  const id=h.id
  if(id==='press0'||id==='press1') return s.presses[+id[5]]
  if(id==='table0'||id==='table1') return s.fittings[1+Number(id[5])]
  if(id?.startsWith('site:')) {
    const [,site,slot]=id.split(':')
    if(slot!==undefined) return branchTool(plantAt(s,+site),+slot)
  }
  if(id?.startsWith('obj:')) {
    const o=s.objects[+id.slice(4)]
    if(o&&registeredTool(o)) return o
  }
}

// The line-level stop and this station's own vacancy are different. Only identify a cause we can verify.
function floorStatus(s,d,role,bin) {
  const {line,o,crew,status}=d
  const bench=d.type==='bench'
  if(['Umbau','Defekt','Streik','Ausgeschaltet','Zugang fehlt','Wartung läuft','Anschluss fehlt'].includes(status)||s.incident)
    return {status}
  if(role.vacant) return {status:role.stop}
  if(crew.status) return {status:crew.status}
  if(bench&&packerTravelling(s,o,crew,line)) return {status:'Packkraft unterwegs'}
  if(bench&&d.main&&status!=='Kein Auftrag'&&dispatchLot(s)&&!s.outbound) {
    if(!s.waiting) return {status:'Wartet auf Teile',inputStop:true}
    if(!canPack(s)) return {status:status==='Versand unbesetzt'?status:'Abholung fehlt',outputStop:true}
  }
  const blocked=!bench&&(status==='Ausgabe voll'||status==='Personal fehlt'&&line?.remaining&&bin?.qty>=bin?.limit)
  const job=line&&line.remaining&&missingLineJob(line)
  if(blocked||job) {
    const missing=job&&!lineCover(s,line,job)?job:null
    const packing=missing==='Verpackung'||d.reason==='Verpackung unbesetzt'&&
      mainTables(s).every(t=>stationRole(s,t).vacant)
    const reason=packing?'Am Packtisch fehlt eine Kraft':missing==='Transport'?'Am Teilewagen fehlt eine Kraft':
      missing==='Fertigung'?'In der Fertigung fehlt eine Kraft':line&&blocked?
        (line.packed>=bufferLimit(s,'line-'+line.id)?'Packtisch voll':'Teilewagen'):d.reason
    return {status:blocked?'Wartet auf Abtransport':status,reason,staff:!!missing||packing,
      outputStop:blocked&&status==='Ausgabe voll'}
  }
  const component=floorBlockedComponent(s,d)
  const inputStop=!!component||workCode(status)==='s'||status==='Material einlagern'||status==='Wartet auf Lieferung'
  const outputStop=status==='Fach voll'
  if(status==='Material fehlt'&&d.product!=null)
    return {status:tr('Wartet auf')+' '+tr(products[d.product].material),inputStop}
  return {status,inputStop,outputStop,component}
}

// Prefer the input that holds up the stroke, including a part still on its way.
function floorBlockedComponent(s,{o,line,type,product,part,cart,status}) {
  if(part||cart||type==='bench'||!partLists[product]?.length||
    workCode(status)!=='s'&&!['Material einlagern','Wartet auf Lieferung',
      'Wartet auf Abholung','Wartet auf freien Weg'].includes(status)) return
  if(line&&(!line.remaining||line.formed||sideRawIssue(s,line))) return
  const presses=activeStations(s),i=presses.indexOf(o)
  const needsStock=!!line||i===-1||pressNeedsStock(o,i===0,presses[1-i])
  const block=processBlock(s,line||o,needsStock,product,line?.id||0)
  if(block?.status===status) return block.type
}

// Reuse the same red head and upgrade symbols on the floor and in the explanation.
function floorSymbol(symbol) {
  const src=portraitSource('floor-'+symbol,()=>{
    ctx.translate(73,80)
    ctx.scale(6.5,6.5)
    if(symbol==='vacant') vacancyHead()
    else paintRetrofitBadge(symbol)
  })
  return '<img class="floor-symbol" src="'+src+'" alt="">'
}

function floorHint(s,q,role,crew,issue,badge) {
  const hint=(type,title,detail='',icon='')=>'<section class="floor-hint '+type+'">'+icon+'<div><b>'+title+'</b>'+
    (detail?'<small>'+detail+'</small>':'')+'</div></section>'
  if(role.vacant&&!badge) {
    const person=s.applicants.find(w=>w.job===crew.job)
    if(person) return hint('letter-ready',tr('Bewerbung von')+' '+properName(person.name),tr('Unter „Personal“ ansehen'),deskIcon('hire'))
    return s.jobAds?.includes(crew.job)?hint('',tr('Stelle ausgeschrieben'),tr(dateAt(advertMonth(s,crew.job)))):
      hint('vacant',tr('Stelle ausschreiben'),tr('Unter „Personal“ ansehen'))
  }
  if(!badge&&issue.reason) return hint('vacant',tr(issue.reason),issue.staff?tr('Dort unter „Personal“ nachbesetzen'):'',
    issue.staff?floorSymbol('vacant'):'')
  if(q.status==='max') return hint('',tr('Voll ausgebaut'))
  if(q.status==='working') return hint('',tr('Umbau · '+q.next),tr('noch '+Math.ceil(q.remaining)+' s'))
  if(!badge&&['Zugang fehlt','Wartung läuft','Krankgeschrieben','Schichtfrei','Im Lehrgang','Packkraft unterwegs','Defekt'].includes(issue.status)) return ''
  const title=tr('Nächste Stufe · '+q.next)
  if(q.missing.length) return hint('',title,tr('Forschung fehlt · '+q.missing.map(id=>techniques[id][0]).join(' · ')),floorSymbol('research'))
  return hint('floor-upgrade',title,tr(q.reason||mark(q.price)+' · '+q.seconds+' s Stillstand'),floorSymbol('ready'))
}

// Use the same game artwork for a material in the hopper and its packed or unpacked output.
function floorStockArt({art,artId:id}) {
  if(art==='material'||art==='goods') {
    const sample=goodsSample(id,art==='material')
    return sample.src??=sample.canvas.toDataURL()
  }
  return portraitSource('floor-stock:'+art+':'+id,()=>{
    ctx.translate(73,94)
    ctx.scale(3,3)
    if(art==='carton') printedCarton(id,4)
    else if(art==='lid') {
      if(id===2) enamelTin(true)
      else tin(0,0,0,false)
    } else blankPair(id,0,0,0,14)
  })
}

// The compact marker and the hover card share the same local shelves and the same reason for stopping.
function floorReadings(s,o) {
  const d=stationData(s,o),role=stationRole(s,o,d.crew)
  const bins=d.line||d.main||d.part?stationBins(s,o,d.line):null
  const issue=floorStatus(s,d,role,bins?.[1])
  if(!bins) return {d,role,issue,bins}
  const [feed,exit]=bins
  if(d.part) {
    // Both the shelf and the reserved transfers count toward the shared stop limit.
    exit.qty=s.network.parts[d.o.type]||0
  }
  if(d.line&&d.type==='bench') {
    // Side lines have a lot limit, not a second output shelf. Show only stock awaiting collection.
    const lot=sidePackingLot(s,d.line)
    Object.assign(exit,{qty:lot?sideTableStock(s,lot):0,limit:lot?.qty||0,artId:lot?.product??d.line.product})
  }
  if(issue.component) {
    const type=issue.component,load=inputLoad(s,d.line?.id||0,type)
    Object.assign(feed,{qty:readyQty(load),name:load?partLabel(load):recipeInputName(d.product,type),limit:undefined,
      art:load?.type===null?'goods':'material',artId:load?.product??type})
  }

  // Resolve the connected rack before deciding whether a full shelf is blocking this station.
  for(const [out,port] of bins.entries()) {
    const limit=typeof port.limit==='string'?bufferLimit(s,port.limit):port.limit??cartStage(s).units+refillAt
    port.limit=limit
    port.stop=out?issue.outputStop&&limit>0&&port.qty>=limit:issue.inputStop&&!port.qty
    port.ratio=limit?Math.min(1,port.qty/limit):0
  }
  return {d,role,issue,bins}
}

function floorStock(bins) {
  if(!bins) return ''
  const rows=bins.map((port,out)=>{
    const state=port.stop?' data-blocker="'+(out?'out':'in')+'"':''
    return '<div class="floor-bin"'+state+'><img src="'+floorStockArt(port)+'" alt="'+tr(port.name)+'">'+
      '<span>'+tr(out?'Ausgabe':'Eingang')+'</span> <b>'+port.qty+' / '+port.limit+'</b>'+
      '<i aria-hidden="true" style="--level:'+port.ratio*100+'%"></i></div>'
  }).join('')
  return '<div class="floor-bins">'+rows+'</div>'
}

function stationHover(s,o,q,badge) {
  const {d,role,issue,bins}=floorReadings(s,o),crew=d.crew
  const tone=role.vacant?'vacant':issue.status==='Läuft'?'active':'waiting'
  const face=crew.worker?personnelFace(crew.worker):role.vacant?floorSymbol('vacant'):''
  const trade=tr(role.trade)
  const who=crew.worker?'<b>'+properName(crew.worker.name)+'</b>'+trade:role.vacant?
    '<b>'+trade+'</b>'+lineLabel(d.line?.id||0):trade
  const stage=tr('Stufe '+stageNumbers[q.stage]+' von '+stageNumbers[q.max]+' · '+q.part)
  const title=role.vacant&&d.line?stationJobName(s,o,d.line):q.name
  return '<section class="floor-card '+tone+'"><div class="floor-title"><strong>'+properName(tr(title))+
    '</strong> · <small>'+stage+'</small>\n<span class="floor-status">'+tr(issue.status)+'</span></div>\n'+
    '<div class="floor-person"><div class="floor-trade" role="group" aria-label="'+tr(role.text)+'">'+
    face+'<div>'+who+'</div></div>'+floorStock(bins)+'</div>'+
    stationDuty(s,o,crew.worker)+floorHint(s,q,role,crew,issue,badge)+'</section>'
}

// Reuse the normal tooltip layout with the machine and other floor warnings as obstacles.
function showRetrofitTip(s,tip,hit) {
  const o=floorMachine(s,hit)
  const q=o&&retrofitQuote(s,o,true)
  tip.classList.toggle('retrofit-tip',!!q)
  if(!q) return false
  if(o.worksId) setLabel(tip,retrofitTip(s,q)+'\n'+tr(stationRole(s,o).text)+'\n'+tr(hit.detail))
  else {
    const html=stationHover(s,o,q,hit.retrofit)
    if(tip.floorCard!==html||!tip.querySelector('.floor-card')) {
      tip.innerHTML=html
      tip.floorCard=html
    }
  }
  const bounds=world.getBoundingClientRect()
  const {x,y,scale}=camera
  const box=h=>new DOMRect(bounds.left+x+h.u*scale,bounds.top+y+h.v*scale,h.w*scale,h.h*scale)
  const target=box(hits.findLast(h=>h.marker&&h.id===hit.id)||hit)
  const warnings=hits.filter(h=>h.marker&&h.id!==hit.id).map(box)
  const anchor=hit.marker?new DOMRect(target.right+180,target.bottom,0,0):target
  if(!placeByPanel(tip,world,anchor,target,warnings)) placeTooltip(tip,target,world,true)
  return true
}

// One canvas tab stop walks the visible machines without putting an invisible button over the map.
let keyboardStation
const stationKeysHelp='Pfeiltasten wechseln die Maschine. Eingabe öffnet das Fenster.'
function selectFloorStation(direction=1) {
  const {x,y,scale,width,height}=camera
  const visible=hits.filter(h=>!h.marker&&retrofitFamily(state,floorMachine(state,h))&&
    x+(h.u+h.w/2)*scale>0&&x+(h.u+h.w/2)*scale<width&&
    y+(h.v+h.h/2)*scale>0&&y+(h.v+h.h/2)*scale<height)
  const i=visible.findIndex(h=>h.id===keyboardStation)
  keyboardStation=visible[i<0?0:(i+direction+visible.length)%visible.length]?.id
  sceneDirty=true
}
function floorStationKey(e) {
  if(e.target!==world||!keyboardStation) return false
  if(e.key.startsWith('Arrow')) selectFloorStation(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)
  else if(e.key==='Enter'||e.code==='Space') {
    if(!e.repeat) {
      if(pickDrumObject(state,panels.lastElementChild,{id:keyboardStation})) return true
      const o=floorMachine(state,{id:keyboardStation})
      inspectRetrofit(state,o)
      if(o) panels.lastElementChild?.querySelector('.station-tabs [aria-pressed=true]')?.focus({preventScroll:true})
    }
  } else return false
  e.preventDefault()
  return true
}
