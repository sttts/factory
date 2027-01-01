'use strict'

// Line 0 is the founding workshop. The colour belongs to the physical line, even after retooling.
const lanePaint=['#125364','#05736e','#1765ba','#ac325e','#65771d','#7540b5','#885438','#ba4d05','#036e8b','#ad3833','#424b96','#866107','#187044']
function laneColour(id) { return lanePaint[id?1+(id-1)%(lanePaint.length-1):0] }
function laneNumber(id) { return id||tr('Hauptlinie').slice(0,1).toUpperCase() }
function laneBadge(id) {
  return '<span class="lane-tag" style="--lane:'+laneColour(id)+'" data-lane="'+id+'" title="'+lineLabel(id)+'">'+laneNumber(id)+'</span>'
}
function laneTags(ids) {
  if(!ids.length) return tr('Linien wählen')
  return ids.length<=4?ids.map(laneBadge).join(''):ids.slice(0,3).map(laneBadge).join('')+'<b>+'+(ids.length-3)+'</b>'
}
function shiftLines(s) { return [{id:0,product:s.product},...s.lines] }
function staffSite(s,id) { return id?properName(siteFor(plantAt(s,id)).name):tr('Stammwerk') }
function scopeLabel(scope) {
  return scope?.lines?laneTags(scope.lines):scope?tr(products[scope.product].name):tr('Springer')
}
function staffPlacement(s,w) {
  const movable=shiftTrade(w)
  const transfer=movable&&managementSites(s).length>1?button('Wechseln ›','staffTransfer:'+w.serial):''
  const plant=row('Werk',staffSite(s,w.plantId)+' '+transfer)
  if(!movable) return plant
  const edit=w.plantId?'':button('Ändern ›','staffScope:'+w.serial)
  return plant+row('Einsatz',scopeLabel(w.assignment)+' '+edit)+
    (w.pendingScope!==undefined?row('Nach der Fahrt',w.pendingPlant?staffSite(s,w.pendingPlant):scopeLabel(w.pendingScope)):'')
}

// Keep the permitted routes separate from the single trip the handler is making now.
function shiftBadges(s,ids,limit=2,more='…') {
  const tag=(list,label)=>{
    const hint=list.map(id=>lineLabel(id)+' · '+tr(products[id?s.lines.find(l=>l.id===id)?.product:s.product]?.name||'–')).join('\n')
    return '<span tabindex="0" data-lanes="'+list.join(',')+'" data-route-tip="'+hint+'" aria-label="'+hint+'">'+label+'</span>'
  }
  const visible=ids.length<=limit+1?ids.length:limit
  const rest=ids.slice(visible)
  return '<span class="route-tags">'+ids.slice(0,visible).map(id=>tag([id],laneBadge(id))).join('')+
    (rest.length?tag(rest,'<b class="lane-more">'+(more==='+'?'+'+rest.length:more)+'</b>'):'')+'</span>'
}
function staffPathName(path) {
  return tr(path.from)+(path.source?' / '+tr(path.source):'')+' → '+tr(path.to)+(path.number?' '+path.number:'')
}

// Count only paths still present on the line. A fixed list never picks up new machines automatically.
function staffPathSummary(s,line,chosen,editing) {
  if(chosen==null) return tr('Alle Wege')
  const paths=transportPaths(s,line)
  const selected=paths.filter(p=>chosen.includes(p.key))
  const count=selected.length
  const label=count===1?tr('Nur 1 von {0} Wegen').replace('{0}',paths.length):
    tr('{0} von {1} Wegen').replace('{0}',count).replace('{1}',paths.length)
  const names=editing?[]:selected.map(p=>staffPathName(p)+(p.material?' · '+tr(p.material):''))
  const tip=names.length>1?' tabindex="0" data-route-tip="'+names.join('\n')+'" aria-description="'+names.join(', ')+'"':''
  return '<span class="staff-fixed"'+tip+'>'+label+(count===paths.length?' · '+tr('Fest'):'')+'</span>'+
    (names.length===1?'<br><span class="staff-path">'+names[0]+'</span>':'')
}
function staffRouteSummary(s,scope,lines,editing,showLine=false) {
  if(!scope?.lines) return scopeLabel(scope)
  const paths=staffRoutePaths(s,scope)
  return lines.map(l=>(showLine||lines.length>1?lineLabel(l.id)+' · ':'')+staffPathSummary(s,l,paths[l.id],editing)).join('<br>')
}
function staffTransportSummary(s,w,lines,assigned,editing=false,showLine=false) {
  const label=staffRouteSummary(s,w.assignment,assigned,editing,showLine)

  // The current assignment still applies until the load has been handed over.
  if(editing||w.pendingScope===undefined) return label
  const next=w.pendingScope
  const after=w.pendingPlant?staffSite(s,w.pendingPlant):
    staffRouteSummary(s,next,lines.filter(l=>next?.lines?.includes(l.id)),false,true)
  return label+'<br>'+tr('Nach der Fahrt')+' · '+after
}
function staffingHead(s,w,editing=false,lines=shiftLines(s),talk=false) {
  const trade=shiftTrade(w),scope=w.assignment
  const assigned=lines.filter(l=>coversLine(w,l.id,l.product))
  const ids=editing?[]:assigned.map(l=>l.id)
  const label=trade==='Transport'?staffTransportSummary(s,w,lines,assigned,editing):
    scope?.lines?tr('Feste Linien'):scopeLabel(scope)
  const face=talk?personnelTalkButton(s,w):personnelFace(w,s)
  return '<div class="shift-head">'+face+'<div><div class="route-name"><b tabindex="0" data-route-tip="">'+properName(w.name)+'</b>'+(ids.length?shiftBadges(s,ids,2,'+'):'')+'</div>'+tr(trade)+' · '+
    staffSite(s,w.plantId)+'<small>'+(editing?tr('Bisher')+' · ':'')+label+'</small></div></div>'
}
function driverTask(s,w) {
  if(w.onDuty===false) return staffAbsence(w)
  if(w.agent?.partTo!=null) return tr(w.agent.task)
  if(!w.lineId&&w.post===2&&s.cart.stopped) return tr('Wartet am Durchgang')
  if(w.agent&&!personalCart(w)) return tr(w.agent.task)
  if(!driverLoad(s,w)) return tr('Teile abholen')
  return tr((w.post===2&&!w.lineId?s.cart:w).handoff?'Lädt ab':'Zum Packtisch')
}
function driverNow(s,w) {
  const id=cartLine(w)
  const badge=id!=null&&w.onDuty!==false?shiftBadges(s,[id]):''
  const load=driverLoad(s,w)
  return badge+driverTask(s,w)+(load?' · '+load+' '+tr('Paar'):'')
}

// The same person, task and reason appear on the map, in the file and at the machine.
function reliefRole(s,w) {
  if(!w) return
  const m=maps.get(s)
  const duty=m?.duties?.get(w.serial)
  if(duty?.bench) return {worker:w,bench:duty.bench}
  let owner=duty?.owner,worker=w
  if(m?.covers?.has(w.serial)) {
    owner=w
    worker=m.covers.get(w.serial)
  }
  if(!owner) for(const former of m?.absent||[]) {
    const id=former.absentPost>=0?s.posts[former.absentPost]:former.absentLine?
      s.lines.find(l=>l.id===former.absentLine)?.crew[lineJobs.indexOf(department(former))]:
      former.lastStation!=null?s.objects.find(o=>cell(o.x,o.y)===former.lastStation)?.operator:null
    if(id==null||former!==w&&id!==w.serial) continue
    owner=former
    worker=s.workers.find(a=>a.serial===id)
    break
  }
  if(!owner||!worker) return
  const accident=s.lastAccident
  const hurt=accident?.victim===owner.serial&&Math.floor(accident.start/MONTH)+accident.absence>s.month
  const reason=owner.training?'Lehrgang':owner.sick?(hurt?'Verletzung':'Krankheit'):
    owner.agent?.activity==='smoke'?'Raucherpause':owner.agent?.activity==='talk'?'Pause':'Auf dem Rückweg'
  return {owner,worker,reason}
}
function dutyLabel(label,reason='',stack=false) {
  return '<span class="relief-note" translate="no">'+label+(reason?'<span class="relief-reason">'+
    (stack?'':' · ')+reason+'</span>':'')+'</span>'
}
function staffTask(s,w) {
  const a=w.agent
  if(!a||w.sick||w.training) return ''
  if(!atStation(a)) return tr(a.wait?'Wartet auf freien Weg':'Unterwegs')+' · '+tr(a.task)
  if(a.activity==='assist') return tr('Hilft beim Verpacken')
  if(a.activity==='press'&&!w.pastime) {
    const i=maps.get(s)?.duties?.get(w.serial)?.owner?.post??w.post
    const p=activeStations(s)[i]
    if(p?.state==='Läuft') return tr('Bedient die {0}').replace('{0}',tr(p.name))
    if(p) return tr(p.name)+' · '+tr(p.state)
  }
  return tr(activityName(w))
}
function dutyNote(s,w,view) {
  const role=reliefRole(s,w)
  const file=view==='file',list=view==='list',tip=view==='tip'
  if(!role) return file&&w.agent?dutyLabel(staffTask(s,w)):''
  const {bench,owner,worker,reason}=role
  if(bench) {
    const table=tr('Packtisch '+bench.fixture)
    return tip?dutyLabel(table):dutyLabel(atWork(w,'assist')?tr('Hilft beim Verpacken'):tr('Unterwegs'),table,file)
  }
  if(w===owner) {
    const off=reason==='Krankheit'&&w.sick===1?'Krank bis Monatsende':reason
    const by=tr('Vertretung durch {0}').replace('{0}',properName(worker.name))
    return file?dutyLabel(tr(off),by,true):dutyLabel(by)
  }
  const who=tr('Vertritt {0}').replace('{0}',properName(owner.name))
  if(list) return dutyLabel(who)
  let detail=tr(reason)
  if(file) {
    const name=properName(owner.name.split(' ')[0])
    if(reason==='Raucherpause') detail=tr('{0} macht Raucherpause.').replace('{0}',name)
    if(reason==='Krankheit'&&owner.sick===1) detail=tr('{0} ist bis Monatsende krankgeschrieben.').replace('{0}',name)
    if(worker.agent&&!atStation(worker.agent)) detail=tr('Unterwegs')+' · '+detail
  }
  return dutyLabel(who,detail,file)
}
function stationDuty(s,o,w,short=false) {
  const role=reliefRole(s,w)
  if(role?.owner&&w===role.worker) {
    if(!short) return dutyNote(s,w,'station')
    return dutyLabel(tr('{0} vertritt {1}').replace('{0}',properName(w.name.split(' ')[0]))
      .replace('{1}',properName(role.owner.name.split(' ')[0])),tr(role.reason))
  }
  if(o.type!=='bench') return ''
  for(const [id,duty] of maps.get(s)?.duties||[]) if(duty.bench===o) {
    const helper=s.workers.find(p=>p.serial===id)
    if(atWork(helper,'assist')&&s.waiting&&atWork(w,'pack'))
      return dutyLabel(tr('{0} hilft beim Verpacken').replace('{0}',properName(short?helper.name.split(' ')[0]:helper.name)))
  }
  return ''
}

function shiftMeter(s,w) {
  const {days,work,walk,wait}=shiftHistory(s,w)
  if(!days) return '<small>'+tr('Noch keine abgeschlossenen Tage erfasst')+'</small>'
  const total=work+walk+wait
  const items=[['Arbeit',work],['Weg',walk],['Wartezeit',wait]]
  const coverage=days===shiftHistoryDays?'':tr(days===1?'1 Tag erfasst':'{0} Tage erfasst').replace('{0}',days)+' · '
  return '<small>'+coverage+items.map(([name,count])=>tr(name)+' '+Math.round(count*100/total)+' %').join(' · ')+
    '</small><div class="shift-meter">'+items.map(([,v])=>'<i style="flex:'+v+'"></i>').join('')+'</div>'
}
function shiftRoster(s,win={}) {
  const jobs=[...lineJobs,'Instandhaltung']
  const trade=win.trade||jobs[2]
  const workers=s.workers.filter(w=>shiftTrade(w)===trade&&!w.plantId)
  const lanes=shiftLines(s)
  const page=Math.min(win.staffPage||0,Math.max(0,Math.ceil(workers.length/8)-1))
  const list=workers.slice(page*8,page*8+8).map(w=>{
    const role=reliefRole(s,w)
    const task=trade==='Transport'?driverNow(s,w):w.onDuty===false?staffAbsence(w):w.lineId?lineLabel(w.lineId):staffTask(s,w)||lineLabel(0)
    const here=role?.bench?dutyNote(s,w,'shift'):task+dutyNote(s,w,'shift')
    return '<section>'+staffingHead(s,w,false,lanes)+
      '<div class="shift-now">'+tr('Jetzt')+'<strong>'+here+'</strong></div>'+shiftMeter(s,w)+group(button('Einsatz ändern','staffScope:'+w.serial))+'</section>'
  }).join('')
  const gaps=lanes.filter(l=>!workers.some(w=>w.onDuty!==false&&coversCrewSlot(s,w,l,trade)))
  return '<div class="shift-modes">'+jobs.map((j,i)=>boardSwitch('staffTrade:'+i,j,trade===j)).join('')+'</div>'+
    (gaps.length?'<p class="shift-warning">⚠ '+tr('Unbesetzt')+' '+gaps.map(l=>laneBadge(l.id)).join(' ')+'</p>':'')+
    (list?'<small>'+tr('Letzte 30 abgeschlossene Spieltage')+'</small>'+list:button('Bewerbungen','panel:hire'))+
    (workers.length>8?group(button('‹','staffPage:'+(page-1),!page),button('›','staffPage:'+(page+1),8*(page+1)>=workers.length)):'')
}
function selectedScope(draft) {
  if(draft.mode==='product') return {product:draft.product}
  if(draft.mode!=='lines') return null
  const scope={lines:draft.ids}
  if(draft.paths) scope.paths=Object.fromEntries(draft.ids.map(id=>[id,draft.paths[id]??null]))
  return scope
}
function rosterGaps(s,w,scope,plant) {
  const pool=lineStaff(s).filter(a=>a!==w&&shiftTrade(a)===shiftTrade(w))
  const job=shiftTrade(w)
  return shiftLines(s).filter(l=>!coversCrewSlot(s,{assignment:scope,plantId:plant},l,job)&&
    !pool.some(a=>coversCrewSlot(s,a,l,job)))
}
function placementStatus(s,w,gaps) {
  if(!lineJobs.includes(shiftTrade(w))) return ''
  if(!gaps.length) return '<p class="shift-good">✓ '+tr('Alle Linien besetzt')+'</p>'
  return '<p class="shift-warning">⚠ '+tr(shiftTrade(w))+' · '+tr('Unbesetzt')+' '+gaps.map(laneBadge).join(' ')+'</p>'
}
function staffRoutePaths(s,scope) {
  if(!scope?.routes) return scope?.paths||{}
  const paths={}
  for(const line of shiftLines(s)) {
    if(!scope.routes[line.id]) continue
    const worker={assignment:scope}
    paths[line.id]=transportPaths(s,line).filter(path=>{
      if(path.shop) return false
      return path.key==='output'?coversTransport(s,worker,line.id,line.product,'after'):
        coversPartRoute(s,worker,line.id,line,path.slot)
    }).map(path=>path.key)
  }
  return paths
}

function selectRoutes(s,line,draft) {
  const chosen=draft.paths[line.id]
  const all=chosen==null
  const label=(field,key,checked,name,detail)=>'<label class="staff-way'+(field==='all'?' staff-way-all':'')+'">'+
    '<input type="checkbox" data-staff-'+field+'="'+line.id+'" value="'+key+'"'+(checked?' checked':'')+'>'+
    '<span><strong>'+name+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</span></label>'
  const row=path=>label('path',path.key,chosen.includes(path.key),staffPathName(path),path.material&&tr(path.material))
  let details=''
  if(!all) {
    const paths=transportPaths(s,line)
    details='<div class="staff-ways">'+paths.filter(p=>!p.shop).map(row).join('')+'</div>'
    const shops=paths.filter(p=>p.shop)
    if(shops.length) details+='<div class="staff-way-section">'+tr('Vorfertigung')+'</div>'+
      '<div class="staff-ways">'+shops.map(row).join('')+'</div>'
  }
  return '<fieldset class="staff-route"><legend>'+lineLabel(line.id)+' · '+tr(products[line.product].name)+'</legend>'+
    label('all','all',all,tr('Alle Wege'),tr('Neue Wege automatisch übernehmen'))+details+'</fieldset>'
}

function staffPathsReady(s,draft) {
  return !draft.paths||draft.mode!=='lines'||shiftLines(s).every(line=>{
    const chosen=draft.paths[line.id]
    return !draft.ids.includes(line.id)||chosen==null||transportPaths(s,line).some(path=>chosen.includes(path.key))
  })
}
function selectLanes(s,draft,transport) {
  const lines=shiftLines(s)
  const choices=lines.map(({id})=>'<label data-lane="'+id+'" style="--lane:'+laneColour(id)+'"><input type="checkbox" '+
    'aria-label="'+lineLabel(id)+'" value="'+id+'"'+(draft.ids.includes(id)?' checked':'')+'><span>'+laneNumber(id)+'</span></label>')
  return '<div class="lane-grid staff-lanes">'+choices.join('')+'</div>'+
    (transport?lines.filter(l=>draft.ids.includes(l.id)).map(l=>selectRoutes(s,l,draft)).join(''):'')
}
function selectShiftProduct(s,d) {
  const item=id=>sampleImage(id,false)+'<strong>'+tr(products[id].name)+'</strong>'
  const field='<button class="lane-select" aria-expanded="'+d.open+'" data-action="lanePopup">'+item(d.product)+
    '<em>'+(d.open?'▴':'▾')+'</em></button>'
  if(!d.open) return field
  const lanes=shiftLines(s)
  return field+'<div class="lane-popup"><div class="shift-products">'+s.skills.map(id=>{
    const ids=lanes.filter(l=>l.product===id).map(l=>l.id)
    return '<button data-action="staffProduct:'+id+'" aria-pressed="'+(d.product===id)+'">'+item(id)+(d.product===id?' ✓':'')+
      '<span>'+ids.slice(0,3).map(laneBadge).join('')+(ids.length>3?' …':'')+'</span></button>'
  }).join('')+'</div></div>'
}
function staffEditor(s,win) {
  const d=win?.draft,w=d&&s.workers.find(a=>a.serial===d.serial)
  if(!w||!shiftTrade(w)) return paragraph('Akte geschlossen. Diese Person hat den Betrieb verlassen.')
  const scope=selectedScope(d),transfer=win.dataset.kind==='staffTransfer'
  const gaps=rosterGaps(s,w,scope,d.plant).map(l=>l.id)
  const pathsReady=staffPathsReady(s,d)
  let body
  if(transfer) {
    const sites=managementSites(s)
    const options=sites.filter(id=>id!==(w.plantId||0)).map(id=>'<option value="'+id+'"'+(d.plant===id?' selected':'')+'>'+staffSite(s,id)+'</option>')
    const role=shiftTrade(w),at=plantTrades(s,d.plant).has(role)
    const loss=w.plantId&&!s.workers.some(a=>a!==w&&a.plantId===w.plantId&&shiftTrade(a)===role)
    body='<label>'+tr('Neues Werk')+'<select data-roster="plant">'+options.join('')+'</select></label>'+
      paragraph('Beruf und Erfahrung bleiben. Der Einsatz beginnt als Springer.')+
      (w.plantId?(loss?row(staffSite(s,w.plantId),'−5 %'):''):placementStatus(s,w,gaps))+
      (d.plant?row('Kapazität',at?'±0 %':'+5 %'):row('Einsatz',tr('Springer')))
  } else {
    const modes=[['all','Springer'],['product','Produkt'],['lines','Linien']]
    body='<div class="shift-modes">'+modes.map(([key,label])=>boardSwitch('staffMode:'+key,(d.mode===key?'✓ ':'')+tr(label),d.mode===key)).join('')+'</div>'
    if(d.mode==='all') body+='<div class="shift-every">'+shiftBadges(s,shiftLines(s).map(l=>l.id),innerWidth<350?6:7)+'</div>'
    if(d.mode==='product') body+=selectShiftProduct(s,d)
    if(d.mode==='lines') body+=selectLanes(s,d,shiftTrade(w)==='Transport')
    if(!d.open) body+=pathsReady?placementStatus(s,w,gaps):
      '<p class="shift-warning">'+tr('Je Linie mindestens einen Weg auswählen')+'</p>'
  }
  const disabled=!validScope(s,scope)||!pathsReady||transfer&&(!managementSites(s).includes(d.plant)||d.plant===(w.plantId||0))
  return staffingHead(s,w,true,undefined,!transfer)+body+(d.open?'':(onLineTrip(s,w)?paragraph('Nach der Fahrt'):'')+
    group(button('Abbrechen','cancelStaff'),button('Übernehmen','applyStaff',disabled)))
}
function openStaffDraft(s,command,w,source) {
  if(!w) return
  const current=document.getElementById('win-'+command)?.draft
  const scope=w.pendingScope!==undefined?w.pendingScope:w.assignment
  const draft=current?.serial===w.serial?current:
    {serial:w.serial,mode:scope?.lines?'lines':scope?'product':'all',ids:scope?.lines?.slice()||[],
      product:scope?.product??s.product,open:false,paths:shiftTrade(w)==='Transport'?structuredClone(staffRoutePaths(s,scope)):null}
  if(command==='staffTransfer'&&draft!==current) {
    draft.mode='all'
    draft.plant=managementSites(s).find(id=>id!==(w.plantId||0))
  }
  openPanel(command,draft)
  const editor=document.getElementById('win-'+command)
  if(editor?.draft!==draft) return
  editor.staffSource=source
  const initial=command==='staffScope'?'[data-action="staffMode:'+draft.mode+'"]':'[data-roster=plant]'
  editor.querySelector(initial)?.focus({preventScroll:true})
}
function shiftEditorAction(s,command,arg,win) {
  const d=win.draft
  switch(command) {
    case 'staffFor': openPanel('staffing',arg);break
    case 'staffTransfer':
    case 'staffScope': openStaffDraft(s,command,s.workers.find(w=>w.serial===+arg),win);break
    case 'staffTrade': win.trade=[...lineJobs,'Instandhaltung'][+arg];win.staffPage=0;break
    case 'staffPage': win.staffPage=+arg;break
    case 'staffMode': d.open=false;d.mode=arg;break
    case 'staffProduct': if(s.skills.includes(+arg)) {d.product=+arg;d.open=false} break
    case 'lanePopup': d.open=!d.open;break
    case 'cancelStaff': act(win,'close');break
    case 'applyStaff': {
      const w=s.workers.find(a=>a.serial===d.serial)
      if(staffPathsReady(s,d)&&assignScope(s,w,selectedScope(d),d.plant)) {
        // Refresh the originating station even when the game is paused.
        roster(s,mapOf(s))
        act(win,'close')
      }
      break
    }
    default:return false
  }
  return true
}

function laneStatus(s,lot) {
  const {entry:{stage,order},track,plan}=lot
  if(stage==='queued') {
    const choose=plan.choices.length>1?button(tr('Linie wechseln')+' ›','chooseLane:'+orderKey(order)):''
    const note=plan.capability&&plan.capability!==lot.issue?tr(plan.capability):''
    const status=order.routeLine===track&&track!=null?tr('Fest zugewiesen'):''
    const detail=[status,note].filter(Boolean).join(' · ')
    return (detail?'<span class="'+lot.race.risk+'">'+detail+'</span>':'')+choose
  }
  if(order===s.runout||stage==='pickup'||!s.lines.length) return ''
  const line=s.lines.find(l=>l.id===track)
  if(lot.supply&&line?.state==='Material fehlt') return ''
  const {reason,waiting,trade}=laneCrew(s,line,plan)
  if(!waiting&&trade) return button('⚠ '+reason+' ›','orderLine:'+track)

  // A qualified worker on another job needs time, not a second hire.
  const obstacle=plan.issue!==line?.state&&
    ['Ausgabe voll','Wartung','Defekt','Stillstand','Umbau','Material fehlt','Wartet auf freien Weg'].includes(line?.state)
  if(waiting||obstacle) return '<span>'+(waiting&&obstacle?tr(line.state)+' · ':'')+reason+'</span>'
  return ''
}

// Keep the order status and the trade opened from production tied to the same worker.
function laneCrew(s,l,plan) {
  const vacancy=l?missingLineJob(l):!s.job?null:!employee(s,2)?'Transport':!employee(s,3)&&!employee(s,4)?'Verpackung':
    !employee(s,0)||!employee(s,1)?'Fertigung':null
  if(vacancy) return {reason:tr('Personal fehlt')+' · '+tr(vacancy),trade:vacancy}
  const needed=l?l.crew.find((serial,i)=>serial!=null&&sideDemand(s,l,i)&&
    !s.workers.some(w=>w.lineId===l.id&&(i===2?w.station===2:w.serial===serial)&&atStation(w.agent))):
    [0,1,2,3,4].map(i=>employee(s,i)).find(w=>w?.lineId&&mainDemand(s,w)&&(w.post!==2||!s.cart.transit))?.serial
  const waiting=s.workers.find(w=>w.serial===needed)
  const reason=waiting?tr('Wartet auf')+' '+properName(waiting.name):tr(l?.state||plan?.issue||(s.job?'In Produktion':'Kein Auftrag'))
  return {reason,trade:waiting&&shiftTrade(waiting),waiting}
}

function deskStaffing(s,line,plan) {
  const {reason,trade}=laneCrew(s,line,plan)
  return '<div class="row desk-staff">'+'<span>'+reason+'</span>'+
    button('Personaleinsatz',trade?'staffFor:'+trade:'panel:staffing')+'</div>'
}

// Preview the same orders, material commitments and deadlines as the book, including later reservations.
function lineReservation(s,win) {
  const {order,id}=win?.draft||{}
  if(!s.orderQueue.includes(order)) return paragraph('Auftrag nicht mehr auf der Warteliste.')
  const choices=lineChoices(s,order)
  const available=id==null||choices.some(q=>q.id===id)
  const changing=available&&id!==order.routeLine
  const entries=orderEntries(s)
  const base=orderSummary(s,entries).lots
  const proposed=changing?orderSummary(s,entries,orderOutlook(s,null,{order,line:id})).lots:base
  const original=new Map(base.map(lot=>[lot.entry.order,lot]))
  const before=original.get(order),after=proposed.find(lot=>lot.entry.order===order)
  const cards=shiftLines(s).map(l=>{
    const option=choices.find(q=>q.id===l.id)
    const reason=!option?'Maschine fehlt':option.issue||(option.free?'Bereit':'Belegt')
    return '<button data-action="laneChoice:'+l.id+'" aria-pressed="'+(l.id===id)+'"'+(!option?' disabled':'')+'>'+
      laneBadge(l.id)+lineLabel(l.id)+' · '+tr(reason)+'</button>'
  })
  const title='<div class="series-item">'+sampleImage(order.product,false)+'<b>'+order.qty+' × '+tr(products[order.product].name)+
    '<br>'+properName(tr(order.name||order.customer||'Eigenfertigung'))+'</b></div>'
  const actions=group(button('Abbrechen','cancelStaff'),button(id==null?'Automatisch':tr('{0} zuweisen').replace('{0}',lineLabel(id)),
    'reserveLane',!changing))
  const controls='<div class="shift-modes">'+boardSwitch('laneChoice:auto','Automatisch',id==null)+cards.join('')+'</div>'
  if(!available) return title+paragraph('Linie nicht verfügbar')+controls+actions

  const affected=[]
  if(changing) for(const lot of proposed) {
    const o=lot.entry.order
    if(o===order) continue
    const old=original.get(o)
    const delayed=old.race.load!=null&&(lot.race.load==null||lot.race.load>old.race.load)
    const risk=lot.race.risk!=='early'&&lot.race.due!=null
    if(!delayed&&lot.track===old.track&&lot.race.risk===old.race.risk) continue
    const customer=properName(tr(o.name||o.customer||products[o.product].name))
    const was=old.race.load==null?'':lotDate(old.race.load)+' → '
    const expected=lot.race.load==null?tr(lot.issue||'Termin offen'):lotDate(lot.race.load)
    const effect=lot.race.gap==null?'':' · '+raceOutcome(lot.race.gap)
    affected.push('<p class="'+(risk?'shift-warning':'')+'">'+(risk?'⚠ ':'')+customer+' · '+lotLine(lot.track)+
      ' · '+was+expected+effect+'</p>')
  }
  const compare=(label,lot)=>'<div class="plan-result '+lot.race.risk+'"><b>'+tr(label)+' · '+lotLine(lot.track)+'</b>'+
    '<span>'+plannedDates(lot)+'</span></div>'
  const gain=before.race.load!=null&&after.race.load!=null?before.race.load-after.race.load:0
  const delta=gain?tr((Math.abs(gain)===1?'1 Tag':'{0} Tage')+(gain>0?' früher':' später')).replace('{0}',Math.abs(gain)):''
  const dates=compare('Bisher',before)+(changing?compare('Vorschau',after):'')+(delta?'<b>'+delta+'</b>':'')
  const diagram='<div class="order-plan"><b>'+tr('Vorschau')+'<span>'+planCalendar(s,proposed)+'</span></b>'+
    loadingPlan(s,proposed,orderKey(order))+lotSupplies(proposed)+'</div>'
  return title+controls+diagram+dates+affected.join('')+actions
}

function lineOrderAction(s,command,arg,win) {
  if(command==='orderLine') {
    if(+arg&&!s.lines.some(l=>l.id===+arg)) return true
    openPanel('production')
    turnDesk(s,panels.lastElementChild,+arg)
  } else if(command==='chooseLane') {
    const [key,target]=arg.split(',')
    const order=s.orderQueue.find(o=>orderKey(o)===key)
    if(order&&lineChoices(s,order).length>1) openPanel('lineOrder',{order,id:target==null?order.routeLine:+target})
  } else if(command==='laneChoice') win.draft.id=arg==='auto'?undefined:+arg
  else if(command==='reserveLane') {
    const {order,id}=win.draft
    if(assignOrderLine(s,order,id)) act(win,'close')
  } else return false
  return true
}

// Keep the draft and keyboard focus when a check mark changes. Outside clicks only fold the list.
document.addEventListener('change',e=>{
  const win=e.target.closest('.staffScope,.staffTransfer')
  if(!win) return
  const d=win.draft
  const id=+e.target.value
  if(e.target.matches('.lane-grid input')) {
    d.ids=e.target.checked?[...d.ids,id].sort((a,b)=>a-b):d.ids.filter(n=>n!==id)
    refreshPanel(win)
    const input=win.querySelector('.lane-grid input[value="'+id+'"]')
    input.focus({preventScroll:true})
    showLane(input)
  } else if(e.target.matches('[data-staff-all],[data-staff-path]')) {
    const {staffAll,staffPath}=e.target.dataset
    const line=shiftLines(state).find(l=>l.id===+(staffAll??staffPath))
    if(!line||!d.paths||!d.ids.includes(line.id)) return
    const key=e.target.value
    if(staffAll!==undefined) d.paths[line.id]=e.target.checked?null:transportPaths(state,line).map(p=>p.key)
    else if(d.paths[line.id]) {
      const chosen=new Set(d.paths[line.id])
      if(e.target.checked) chosen.add(key)
      else chosen.delete(key)
      d.paths[line.id]=[...chosen]
    }
    refreshPanel(win)
  } else if(e.target.dataset.roster) {
    d[e.target.dataset.roster]=id
    refreshPanel(win)
  }
})
function foldLanes(e) {
  const win=document.getElementById('win-staffScope')
  if(!win?.draft?.open||e.target.closest('.lane-popup,.lane-select')&&e.type!=='keydown') return
  if(e.type==='keydown') {
    if(e.key!=='Escape') return
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  win.draft.open=false
  refreshPanel(win)
  if(e.type==='keydown') win.querySelector('.lane-select')?.focus()
}
document.addEventListener('pointerdown',foldLanes,true)
window.addEventListener('keydown',foldLanes,true)

// Only borrow the camera for the preview. Use the same access points and routing as the simulation.
let lanePreview=null
function clearLane(keepTip=false) {
  if(!keepTip) document.getElementById('route-tip')?.remove()
  if(!lanePreview) return
  const {original,follow,owner}=lanePreview
  lanePreview=null
  if(owner===state) {
    Object.assign(camera,original)
    following=follow
  }
  sceneDirty=true
}
function showLane(el) {
  const tip=el?.closest?.('[data-route-tip]')
  document.getElementById('route-tip')?.remove()
  if(tip) {
    const box=document.createElement('span')
    box.id='route-tip'
    if(tip.classList.contains('staff-fixed')) box.routeTarget=tip
    box.textContent=tip.dataset.routeTip||tip.textContent
    document.body.append(box)
    const r=tip.getBoundingClientRect()

    // The preview cannot scroll. Leave complete paths and point to the full list in the editor.
    if(box.routeTarget) {
      const room=Math.max(r.top,innerHeight-r.bottom)-9
      const names=box.textContent.split('\n')
      let shown=names.length
      while(shown&&(box.scrollHeight>box.clientHeight||box.offsetHeight>room)) {
        shown--
        box.textContent=names.slice(0,shown).concat('… +'+(names.length-shown)+' · '+tr('Einsatz ändern')).join('\n')
      }
    }
    box.style.left=Math.max(4,Math.min(innerWidth-box.offsetWidth-5,r.left))+'px'
    box.style.top=(r.top>=box.offsetHeight+6?r.top-box.offsetHeight-5:r.bottom+5)+'px'
    if(!tip.dataset.lanes) return clearLane(true)
  }
  const target=tip||el?.closest?.('[data-lane],[data-lanes]')
  if(!target) return clearLane()
  const win=target.closest('.window')
  if(!win||lanePreview?.target===target) return
  const ids=(target.dataset.lane??target.dataset.lanes).split(',').filter(Boolean).map(Number)
  const markers=[]
  for(const id of ids) {
    const l=state.lines.find(l=>l.id===id)
    if(id&&!l) continue
    const machine=l?lineMachine(state,id):activeFinisher(state)||state.presses[0]
    const bench=l?lineBench(state,id):state.fittings[1]
    if(!machine||!bench) continue
    const point=o=>iso(o.x+(o.w||2)/2,o.y+(o.d||2)/2,.65)
    const a=point(machine),b=point(bench)
    const start=l?l.points?.[2]:cartStops(state)[0]
    const end=l?l.points?.[3]:deliveryPoint(state)
    const path=start&&end?route(state,start,end):[]
    const way=path.length?[start,...path].flatMap(([x,y])=>iso(x+.5,y+.5,.1)):[]
    markers.push({id,a,b,way})
  }

  // Text remains useful even for a line that has no visible station yet.
  if(!markers.length) return clearLane(!!tip)
  const original=lanePreview?.original||cameraPosition(),follow=lanePreview?lanePreview.follow:following
  lanePreview={original,follow,target,markers,owner:state}
  const all=markers.flatMap(m=>[m.a,m.b])
  const xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
  const room=flowRoom(win)
  const scale=Math.max(.31,Math.min(1.5,(room.right-room.left)/(right-left+220)/baseScale(),(room.bottom-room.top)/(bottom-top+175)/baseScale()))
  focusInRoom(room,(left+right)/2,(top+bottom)/2-22,scale)
  sceneDirty=true
}
function liveLanePreview(s) {
  return lanePreview?.owner===s&&lanePreview.target.isConnected&&lanePreview.target.closest('.window')===panels.lastElementChild
}
function drawLanePreview(s) {
  if(!liveLanePreview(s)) return clearLane()
  const {markers}=lanePreview
  ctx.save()
  const c=camera,k=c.scale
  ctx.fillStyle='#122e4559'
  ctx.fillRect(-c.x/k,-c.y/k,c.width/k,c.height/k)
  for(const {a,b,id,way} of markers) {
    const colour=laneColour(id)
    ctx.shadowColor=colour
    ctx.shadowBlur=9
    if(way.length) {
      line(way,'#fffada',6/k)
      line(way,colour,3.2/k)
    }
    for(const [x,y] of [a,b]) {
      ctx.lineWidth=2/k
      ctx.strokeStyle='#fff'
      ctx.fillStyle=colour
      ctx.beginPath()
      ctx.roundRect(x-12/k,y-24/k,24/k,24/k,5/k)
      ctx.fill()
      ctx.stroke()
      ctx.font='bold '+14/k+'px sans-serif'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.fillStyle='#fff'
      ctx.fillText(laneNumber(id),x,y-12/k,21/k)
    }
  }
  ctx.restore()
}
function showPointerLane(el) {
  // A tap can move the picker while WebKit is still dispatching mouse events at the old position.
  const target=el?.closest?.('[data-route-tip],[data-lane],[data-lanes]')
  const focused=document.activeElement
  showLane(target||(focused?.matches('.lane-grid input')?focused:null))
}
document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse') showPointerLane(e.target)})
document.addEventListener('inspectover',e=>showLane(e.target))
document.addEventListener('inspectout',()=>showLane(null))
document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&(lanePreview||document.getElementById('route-tip'))) showPointerLane(e.relatedTarget)})
document.addEventListener('focusin',e=>showLane(e.target))
document.addEventListener('focusout',e=>{if(lanePreview||document.getElementById('route-tip')) showLane(e.relatedTarget)})
