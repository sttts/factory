'use strict'

// Match the scope of the simulation. The main and auxiliary lines have different bottlenecks.
const upgradeEffects={
  spares:'Wartung in '+motionSeconds(serviceDuration(true))+' statt '+motionSeconds(serviceDuration(false))+' Sekunden bei 1×',
  control:'Kein Ausschuss im Schnelllauf',
  conveyor:'30 % schneller abladen und verpacken',
  crane:'Direktverladung ohne Stapler',
  gen:'Überbrückt Stromausfälle'
}
const processOptions={
  mainPress:['spares','control',jitTech],
  press:['spares',jitTech],
  table:['conveyor',16,jitTech],
  bench:['conveyor',jitTech],
  cart:[14,jitTech],
  buffer:[jitTech],
  dock:['crane',14],
  store:[jitTech,railTech],
  conveyor:[16,jitTech],
  crane:[14,jitTech],
  spares:['control'],
  control:['spares'],
  fan:['filter'],duct:['filter'],stack:['filter'],
  well:['treatment'],treatment:['well'],filter:['treatment'],
  transformer:['gen'],gen:['transformer']
}

// Prefer a recipe the lab can start now, then the earliest one that uses this machine.
function nextRecipe(s,type) {
  const unknown=machineProducts[type].map(productTech).filter(tech=>!hasTech(s,tech))
  if(unknown.includes(s.research?.id)) return s.research.id
  unknown.sort((a,b)=>techniques[a][1]-techniques[b][1])
  return unknown.find(tech=>!techIssue(s,tech))??unknown[0]
}
function machineOptions(s,o) {
  if(s.presses.includes(o)||isFinisher(o.type)) return o.lineId?processOptions.press:processOptions.mainPress
  if(o.type==='bench') return o.fixture!==undefined?processOptions.table:o.lineId?processOptions.bench:[jitTech]
  if(departments[o.type]) {
    const options=[15,jitTech]

    // The first recipe already has a direct research link beside the output bin.
    if(machineProducts[o.type].some(id=>s.skills.includes(id))) {
      const recipe=nextRecipe(s,o.type)
      if(recipe!==undefined) options.unshift(recipe)
    }
    if(waterProfile(techProduct(departments[o.type][2]),o.type).smoke) options.push('filter')
    return options
  }
  return processOptions[o.type]||[]
}

function researchStatus(s,tech) {
  if(s.research?.id===tech) return researchTerms(s,tech)
  const when=researchYear(s,tech)
  if(when>year(s)) return 'Ab '+when
  if(requirements(tech).some(id=>!hasTech(s,id))) return 'Vorstufen fehlen'
  return techIssue(s,tech)||'Bereit'
}

function upgradeRow(s,option,owner) {
  const device=typeof option==='string'?option:null
  const tech=device?buildTech(device)??0:option
  const product=device?null:techProduct(tech)
  const name=device?buildables[device][0]:product!==null?products[product].name:techniques[tech][0]
  let effect
  if(device) effect=upgradeEffects[device]||devices[device][3]
  else if(product===null) effect=techniques[tech][5]
  else {
    const {saving}=researchQuote(s,tech)
    effect=hasTech(s,tech)?'✓ Serienreif':saving?'Maschinenbonus · '+mark(saving):'Neues Produkt'
  }
  if(device==='conveyor'&&owner?.lineId) effect=lineLabel(owner.lineId)+' · '+tr('Verpacken')+' +30 %'
  else if(device==='conveyor'||device==='control'||tech===16||tech===jitTech) effect='Hauptlinie · '+effect
  else if(device==='crane') effect=tr('Versand')+' · '+tr(effect)
  else if(product===null||device) effect='Werkweit · '+effect
  const icon=device?'<span data-plan="'+device+'"><canvas aria-hidden="true"></canvas></span>':researchSample(tech)
  const action=upgradeAction(s,device,tech,name,owner)
  const missing=requirements(tech).filter(id=>!hasTech(s,id))
  const terms=[]
  if(missing.length) terms.push('Braucht '+missing.map(id=>techniques[id][0]).join(' und '))
  if(!hasTech(s,tech)) {
    terms.push(researchTerms(s,tech))
    if(!waitForStandard(s,tech)) terms.push(standardLabel(s,tech))
  }
  if(device) terms.push('Einbau · '+mark(buildables[device][1])+' · '+motionSeconds(buildSeconds({type:device}))+' s · 1×')
  return '<div class="upgrade">'+icon+'<div><b>'+name+'</b><small>'+effect+'</small>'+
    terms.map(text=>'<small>'+text+'</small>').join('')+'</div><div>'+action+'</div></div>'
}

function upgradeAction(s,device,tech,name,owner) {
  if(!hasTech(s,tech)) {
    const label=techniques[tech][0]===name?'Zum Labor':techniques[tech][0]
    return button('<b>'+label+'</b><small>'+researchStatus(s,tech)+'</small>','upgradePath:'+tech)
  }
  const atDock=device==='crane'&&owner?.type==='dock'
  if(atDock) {
    const crane=s.objects.find(rollerCrane)||dockCrane(s,owner)
    if(crane) return '<small>'+(crane.buildUntil>s.time?workDetails(s,crane):craneStatus(s,crane))+'</small>'
  }
  const id=owner?.lineId||0
  const active=device==='conveyor'?conveyorRate(s,id)>1:device&&deviceActive(s,device)
  if(device&&(atDock||!active)) {
    const pending=!atDock&&s.objects.find(o=>o.type===device&&o.buildUntil>s.time&&
      (device==='conveyor'?conveyorLine(s,o)===id:servesProcess(s,o)))
    const price=buildables[device][1]
    return pending?'<small>'+workDetails(s,pending)+'</small>':
      button('<b>Platzieren</b><small>'+mark(price)+'</small>','construct:'+device,s.money<price)
  }
  if(!device&&techProduct(tech)!==null) return button('Produktkatalog','catalog:'+techProduct(tech))
  if(tech===hydraulicTech) return link('Maschinen aufrüsten','labMachines')
  if(tech===jitTech&&!useJit(s)) return link('Materialfluss','production')
  if(tech===railTech&&(!s.rail||s.rail.buildUntil>s.time)) return link(s.rail?'Im Bau':'Güterbahnhof','rail')
  return '<strong>✓ Aktiv</strong>'
}

function machinePatents(s,type) {
  const stage=departments[type]?'parts':({press:'press',bench:'pack',cart:'travel',crane:'lift'})[type]
  if(!stage||!s.patents) return ''
  const links=[]
  for(const key of ['m'+type,...patentStages[stage].map(id=>'t'+id)]) {
    const file=s.patents.cases[key]
    if(!file) continue
    const status=patentState(s,file)
    if(!['idea','pending','active'].includes(status)) continue
    const term=status==='idea'?mark(patentCost(key))+' · '+patentReview+' Mon.':
      dateAt(file.filed+patentReview+(status==='active'?patentTerm:0))
    links.push(button(patentTitle(key)+' · '+patentLabels[status]+' · '+term,'patentCase:'+key))
  }
  if(!links.length) return ''
  return '<div class="upgrade-patent">'+row('Patentbüro',patentSpeed(s,stage,type)>1?'✓ +15 %':'+15 %')+
    row('Patentanwalt',s.patents.lawyers>patentWorkload(s)?'Bereit':'Fehlt')+group(...links)+'</div>'
}

function machineUpgrades(s,o) {
  const options=machineOptions(s,o)
  if(!options.length) return ''
  const family=s.presses.includes(o)?productionRecipe(s.foundingProduct??0).family:isFinisher(o.type)?o.type.slice(7):null
  const uses=family?finishFamilies[family].products:machineProducts[o.type]
  const links=uses?.map(id=>button(products[id].name,(s.skills.includes(id)?'catalog:'+id:'readTech:'+productTech(id))))
  return '<section class="upgrades"><h4>Werk und Produkte</h4>'+
    (links?.length?panelFold('compatible','Verwendet für · '+links.length,group(...links)):'')+
    options.map(option=>upgradeRow(s,option,o)).join('')+machinePatents(s,o.type||'press')+'</section>'
}

// The path only selects a project. The pinned project sheet owns the sole purchase button.
function upgradePath(s,goal) {
  const {steps,next}=researchPath(s,goal)
  const title='<h4>Forschungsweg · '+techniques[goal][0]+'</h4>'
  if(next===undefined) {
    const device=Object.keys(devices).find(key=>buildTech(key)===goal)
    return '<section class="upgrade-route">'+title+upgradeRow(s,device??goal)+'</section>'
  }
  const issue=techIssue(s,next)
  const route=steps.map(id=>'<button data-action="labPick:'+id+'" class="'+(id===next?'next':'')+'">'+
    '<b>'+techniques[id][0]+'</b><small>'+researchTerms(s,id)+'</small>'+standardHint(s,id)+'</button>').join('')
  return '<section class="upgrade-route">'+title+'<div class="upgrade-steps'+(issue?'':' ready')+'">'+route+'</div>'+
    row('Nächster Schritt · '+techniques[next][0],issue||researchTerms(s,next))+'</section>'
}
