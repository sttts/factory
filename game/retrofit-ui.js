'use strict'

// Always name the installed assembly first. A purchased part still belongs to the mechanic until handover.
const stageNumbers=['','I','II','III','IV','V','VI']
function retrofitHeading(q) {
  return tr(q.name+' · Stufe '+stageNumbers[q.stage]+' von '+stageNumbers[q.max]+' · '+q.part)
}
function retrofitBenefit(q) {
  const change=(a,b)=>Number(((b/a-1)*100).toFixed(2))
  const signed=n=>(n>0?'+':'')+retrofitUnits(n)
  const speed=change(q.rate,q.nextRate),wear=change(q.wear,q.nextWear)
  const parts=[]
  if(speed) parts.push(signed(speed)+' % Maschinentakt')
  if(wear) parts.push(signed(wear)+' % Verschleiß')
  return parts.join(' · ')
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

// Reuse the normal tooltip layout with the machine and other floor warnings as obstacles.
function showRetrofitTip(s,tip,hit) {
  const o=floorMachine(s,hit)
  const q=o&&retrofitQuote(s,o,true)
  tip.classList.toggle('retrofit-tip',!!q)
  if(!q) return false
  const details=o.type==='bench'?'Auslastung '+utilization(o)+' % · '+airReading(machineAir(s,o)):hit.detail
  const keys=keyboardStation?'\n'+tr(stationKeysHelp):''
  setLabel(tip,retrofitTip(s,q)+'\n'+tr(stationRole(s,o).text)+'\n'+tr(details)+keys)
  const bounds=world.getBoundingClientRect()
  const {x,y,scale}=camera
  const box=h=>new DOMRect(bounds.left+x+h.u*scale,bounds.top+y+h.v*scale,h.w*scale,h.h*scale)
  const target=box(hits.findLast(h=>h.marker&&h.id===hit.id)||hit)
  const warnings=hits.filter(h=>h.marker&&h.id!==hit.id).map(box)
  const anchor=hit.marker?new DOMRect(target.right+180,target.bottom,0,0):target
  if(!placeByPanel(tip,world,anchor,target,warnings)) placeTooltip(tip,target)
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
