'use strict'

// This form stays outside the live windows, which can redraw while a player is typing.
const registry=document.getElementById('registry')
const firstDesk=document.getElementById('firstDesk')
const registryForm=registry.querySelector('form')
const nameInputs=[...registryForm.querySelectorAll('.deed>label input')]
for(const input of nameInputs) input.maxLength=nameLimits[input.name]

function updateCompanyTitle() {
  document.title=gameId?gameTitle+' · '+(state.identity?.companyName??tr('Blechstadt')):gameTitle
}

// Only a new company has a pending introduction. A different tab can answer it first.
function syncFirstDesk() {
  const scene=Number.isInteger(state.firstDesk)&&firstConversations[state.firstDesk]
  if(!scene||state.time!==0||protectedSlot) {
    if(firstDesk.open) firstDesk.close()
    return
  }
  if(registry.open||firstDesk.open) return
  const [face,line,own,delegate]=scene
  $('#firstDeskTitle').textContent=tr('Wer führt die Geschäfte?')
  firstDesk.querySelector('.title small').textContent=tr(dateAt(state.month))
  const speaker=firstDesk.querySelector('.first-speaker')
  speaker.querySelector('.hilde-portrait')?.remove()
  speaker.insertAdjacentHTML('afterbegin',hildePortrait(face))
  speaker.querySelector('strong').textContent=tr('Hilde Band')
  speaker.querySelector('strong + span').textContent=tr('Chefsekretärin')
  $('#firstDeskQuote').textContent=tr(line)
  $('#firstDeskHint').textContent=tr('Du kannst jederzeit eingreifen und die Automatik für Einkauf, Folgeaufträge und Wartung einzeln ein- oder ausschalten.')

  // Keep the decision label stable even when the retort and portrait change.
  function answer(id,title,reply,enabled) {
    const key=$(id)
    key.querySelector('span').textContent=tr(title)
    key.querySelector('small').textContent=tr(enabled?'Automatik anfangs an':'Automatik anfangs aus')
    key.querySelector('q').textContent=tr(reply)
    key.onclick=()=>{
      if(!hasControl||!firstDesk.open) return
      startRoutines(state,enabled)
      firstDesk.close()
      last=performance.now()
      saveLocal('resume')
      updateUI(true)
    }
  }
  answer('#runMyself','Ich übernehme selbst',own,false)
  answer('#askHilde','Hilde übernimmt',delegate,true)
  firstDesk.showModal()
}
firstDesk.oncancel=event=>event.preventDefault()

// Difficulty describes the opening cash cushion. It never changes the signed order or the starting balance.
const foundingChoices=new Map([
  [9,{level:'Leicht',lead:'Holz? Leicht.',face:'proud',intro:1,director:'Erwin Kern',company:'Kern & Kante'}],
  [0,{level:'Mittel',lead:'Verpackung? Mittelschwer.',face:'listen',intro:0,director:'Willi Falz',company:'Falz & Fertig'}],
  [16,{level:'Fortgeschritten',lead:'Textilien? Für Fortgeschrittene.',face:'brow',intro:2,director:'Grete Saum',company:'Saum & Seide'}],
  [1,{level:'Schwer',lead:'Metallbau? Schwer.',face:'worry',intro:3,director:'Vera Niet',company:'Niet & Nagel'}]
])
const foundingAdvice=document.createElement('button')
foundingAdvice.type='button'
foundingAdvice.id='foundingAdvice'
foundingAdvice.setAttribute('aria-live','polite')
registryForm.querySelector('#industries').after(foundingAdvice)
const foundingFunds=document.createElement('div')
foundingFunds.id='foundingFunds'
registryForm.querySelector('.letterhead').append(foundingFunds)

// Each trade keeps its own reading position outside the simulation. Translation repeats the current line.
function showFoundingAdvice(advance) {
  const id=+registryForm.elements.industryProduct.value
  const choice=foundingChoices.get(id)
  const lines=foundingLines[id]
  if(advance||!registry.open) choice.turn=((choice.turn??-1)+1)%lines.length
  const face=[choice.face,'brow','listen','proud','phone'][choice.turn]
  const intro=foundingIntroductions[(choice.turn+choice.intro)%foundingIntroductions.length]
  foundingAdvice.innerHTML=hildePortrait(face)+'<span><b>'+tr('Hilde Band')+'</b><small>'+tr('Chefsekretärin')+
    '</small><q>'+tr(intro)+' <span><strong>'+tr(choice.lead)+'</strong> '+tr(lines[choice.turn])+'</span></q></span>'
}
foundingAdvice.onclick=()=>showFoundingAdvice(true)

// Show the first invoice and the shop that comes with the company before committing.
function showFirstOrder(advance=false) {
  const id=+registryForm.elements.industryProduct.value
  const {director,company}=foundingChoices.get(id)
  $('#directorName').placeholder=tr('z. B. '+director)
  $('#companyName').placeholder=tr('z. B. '+company)
  const {qty}=startingIndustries[id]
  const {name,material,price}=products[id]
  const tools=toolChains[id].map(type=>tr(buildables[type][0]))
  const stations=finishing[id]?.names||['Pressen']
  const order=$('#firstOrder')
  showFoundingAdvice(advance)
  showLayouts(id)
  order.innerHTML='<strong>'+tr('Erstauftrag')+' · '+qty+' × '+tr(name)+'</strong><b>'+tr(mark(price*qty))+'</b>'+
    '<span>'+[tr(material),...tools,...stations.map(name=>tr(name))].join(' → ')+'</span>'
}

// Draw the actual machines, packing tables, stock and office without touching the live shift.
function layoutPreview(canvas,s,layout) {
  const prior=ctx
  try {
    setup(canvas.getContext('2d'))
    const back=hallBack(s),east=s.eastGate

    // Show the approach street. The corner view also includes the outgoing freight road.
    const corner=layout.corner
    ctx.translate(east?177:corner?334:357,corner?94:126)
    const scale=corner?.31:.35
    ctx.scale(scale,scale)
    if(!east) {
      tile(-6,15,0,corner?25:16,3,'#737785','#4d5966',3)
      for(let i=-6;i<(corner?16:10);i+=2) tile(i,16.42,.01,1.1,.16,'#fff6bd',null)
    }
    if(east||corner) {
      const start=east?-13:-5,end=east?5:15
      tile(16,start,0,3,end-start,'#737785','#4d5966',3)
      for(let i=start;i<end;i+=2) tile(17.42,i,.01,.16,1.1,'#fff6bd',null)
    }
    receivingApron(s,true)
    const [x,y]=receivingBay(null,s)
    if(!east) supplierTruck(x,y,motorYear(s))
    for(let x=0;x<13;x++) for(let y=back;y<10;y++) {
      tile(x,y,0,1,1,(x+y)%2?'#f8e9ca':'#f1dfbf','#b6a384',1.8)
    }
    for(const [x,y,w,d] of [[0,back,13,.22],[0,back,.22,10-back],[5,0,.22,5],[5,6,.22,3]]) {
      block(x,y,0,w,d,.65,brick)
      block(x,y,.65,w,d,.1,steel)
    }
    const items=[...s.presses,...s.objects,...s.fittings.slice(0,5)]
    items.sort((a,b)=>a.x+a.y-b.x-b.y)
    for(const o of items) {
      if(o.fixture!==undefined) paintFitting(s,o,0)
      else if(o.type) industryStation(o)
      else drawPress(o,0,false,s.product)
    }
    if(east) supplierTruck(x,y,motorYear(s))
    if(corner) freightTruck(...shippingBay(s).slice(0,2),285,year(s),{id:s.product,n:0})
  } finally {
    ctx=prior
  }
}

function showLayouts(product) {
  const selected=registry.open?+registryForm.elements.hallPlan?.value:0
  $('#hallChoice legend').textContent=tr('Hallengrundriss')
  const row=$('#hallLayouts')
  row.innerHTML=foundingLayouts.map(({name},i)=>
    '<label><input type="radio" name="hallPlan" value="'+i+'"'+(i===selected?' checked':'')+'>'+
    '<canvas aria-hidden="true" width="660" height="408"></canvas><span>'+tr(name)+'</span></label>').join('')

  // Let the register paint first. A branch or language change replaces the canvases.
  const canvases=row.querySelectorAll('canvas')
  let initial
  function drawNext(i) {
    const canvas=canvases[i]
    if(!registry.open||!registry.founding||!canvas.isConnected) return
    initial??=startShift(null,product)
    const preview=structuredClone(initial)
    arrangeWorkshop(preview,i)
    layoutPreview(canvas,preview,foundingLayouts[i])
    if(i+1<canvases.length) requestAnimationFrame(()=>drawNext(i+1))
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>drawNext(0)))
}

function labelIndustries() {
  $('#industry').hidden=!registry.founding
  foundingFunds.hidden=!registry.founding
  if(!registry.founding) {
    for(const input of nameInputs) input.removeAttribute('placeholder')
    return
  }
  foundingFunds.innerHTML='<div>'+tr('Startkapital')+'<strong>'+tr(mark(foundingCash))+'</strong></div>'
  const icon=panelIcon('account')
  if(icon) foundingFunds.prepend(icon)
  const selected=registry.open?+registryForm.elements.industryProduct.value:0
  $('#industry legend').textContent=tr('Branche wählen')
  $('#industries').innerHTML=Array.from(foundingChoices,([id,choice],index)=>
    '<label><input type="radio" name="industryProduct" value="'+id+'"'+(id===selected?' checked':'')+'>'+
    researchSample(productTech(id))+'<span>'+tr(startingIndustries[id].name)+'<small>'+tr(products[id].name)+'</small></span>'+
    '<b data-level="'+(index+1)+'"><span aria-hidden="true"><i></i><i></i><i></i><i></i></span>'+tr(choice.level)+'</b></label>'
  ).join('')
  showFirstOrder()
}

function labelRegistry() {
  const picker=$('#registryLanguage'),selector=$('#language')
  picker.replaceChildren(...Array.from(selector.options,o=>o.cloneNode(true)))
  picker.options[0].textContent=tr('Automatik')
  picker.value=selector.value
  picker.setAttribute('aria-label',tr('Sprache'))
  $('#registryTitle').textContent=tr('Firmenregister')
  const company=registry.imported?.state??state
  $('#registryHeading').textContent=tr(registry.imported?'Spielstand öffnen':registry.founding?'Firmengründung':state.identity?'Namen ändern':'Namen eintragen')
  $('#registryDate').textContent=tr('Blechstadt · '+dateAt(registry.founding?0:company.month))
  $('#directorLabel').textContent=tr('Dein Name')
  $('#companyLabel').textContent=tr('Firmenname')
  labelIndustries()
  $('#registryHint').textContent=tr(registry.imported?'Der Spielstand wird als eigene Firma geöffnet.':
    registry.mode==='restart'?'Die bisherige Firma bleibt unter Spielstände erhalten.':registry.founding||!state.identity?'Beide Namen kannst du später in der Direktion ändern.':
    'Die bisherigen Zeitungsausgaben behalten die alten Namen.')
  $('#register').textContent=tr(registry.imported?'Öffnen':registry.founding?'Firma gründen':'Speichern')
  $('#registrySecondary').textContent=tr(registry.mode==='legacy'?'Später':'Abbrechen')
  $('#registrySecondary').dataset.intent=registry.mode==='legacy'?'':'decline'
  registryError(registry.message)
}

function registryError(message='') {
  registry.message=message
  $('#registryError').textContent=tr(message)
}

// On the cover, use the most recent readable company without opening or changing its slot.
function foundingDirector() {
  if(gameId&&state.identity) return state.identity.directorName
  for(const {id} of gameEntries()) {
    const name=readGame(id).game?.state.identity?.directorName
    if(name) return name
  }
}

function openRegistry(mode,imported=null) {
  if(registry.open) return

  // A reload during an edit resumes the intact firm at its previous speed.
  if(mode==='edit'||mode==='restart') saveLocal('resume')
  registry.imported=imported
  registry.mode=mode
  registry.founding=mode==='restart'||mode==='create'
  registry.tempo=speed
  setSpeed(0)
  keys.clear()
  pointer.x=pointer.y=-1

  // Set defaults once. Changing the language or the trade only updates the examples.
  const company=imported?.state??state
  const identity=registry.founding?{directorName:foundingDirector()}:company.identity
  for(const input of nameInputs) {
    input.value=identity?.[input.name]??''
    input.removeAttribute('aria-invalid')
  }
  $('#registryCar').innerHTML=carPortrait(registry.founding?directorCars[0]:companyCar(company),registry.founding?0:directorEra(company))
  registry.message=''
  labelRegistry()
  registry.showModal()
}

function closeRegistry() {
  registry.imported=null
  registry.close()
  last=performance.now()
  setSpeed(registry.tempo)
}

function offerRegistration() {
  if(!state.identity&&!state.lost&&!protectedSlot) openRegistry('legacy')
}

registry.oncancel=e=>{
  e.preventDefault()
  closeRegistry()
}
registryForm.querySelector('#registrySecondary').onclick=closeRegistry
registryForm.querySelector('select').onchange=e=>{
  const selector=$('#language')
  selector.value=e.target.value
  selector.dispatchEvent(new Event('change'))
}
registryForm.oninput=e=>{
  e.target.removeAttribute('aria-invalid')
  if(e.target.name==='industryProduct') showFirstOrder(true)
  registryError()
}
registryForm.onsubmit=e=>{
  e.preventDefault()
  if(gameId&&!hasControl&&!registry.imported) return
  const identity={}
  for(const input of nameInputs) {
    const value=input.value.trim()
    if(!validName(input.name,value)) {
      input.setAttribute('aria-invalid','true')
      input.focus()
      if(!value) return registryError(input.name==='directorName'?'Bitte gib deinen Namen ein.':'Bitte gib einen Firmennamen ein.')
      return registryError('Bitte beide Namen ausfüllen. Spitze Klammern sind nicht erlaubt.')
    }
    identity[input.name]=value
  }

  // Commit a new company only after confirmation. A rename never replaces the simulation.
  if(registry.imported) importCompany(registry.imported,identity)
  else if(registry.founding) foundCompany(identity,+registryForm.elements.industryProduct.value,+registryForm.elements.hallPlan.value)
  else {
    closeRegistry()
    state.identity=identity
    updateCompanyTitle()
    saveLocal('resume')
  }
  updateUI(true)
}
