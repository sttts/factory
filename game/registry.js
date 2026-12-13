'use strict'

// This form stays outside the live windows, which can redraw while a player is typing.
const registry=document.getElementById('registry')
const registryForm=registry.querySelector('form')
const nameInputs=[...registryForm.querySelectorAll('.deed>label input')]
for(const input of nameInputs) input.maxLength=nameLimits[input.name]

function updateCompanyTitle() {
  document.title=gameId?gameTitle+' · '+(state.identity?.companyName??tr('Blechstadt')):gameTitle
}

// Examples for empty fields only. Changing trades never overwrites a name.
const foundingExamples={
  0:['Willi Falz','Falz & Fertig'],
  1:['Vera Niet','Niet & Nagel'],
  9:['Erwin Kern','Kern & Kante'],
  16:['Grete Saum','Saum & Seide']
}

// Show the first invoice and the shop that comes with the company before committing.
function showFirstOrder() {
  const id=+registryForm.elements.industryProduct.value
  const [director,company]=foundingExamples[id]
  $('#directorName').placeholder=tr(director)
  $('#companyName').placeholder=tr(company)
  const {qty}=startingIndustries[id]
  const {name,material,price}=products[id]
  const tools=toolChains[id].map(type=>tr(buildables[type][0]))
  const stations=finishing[id]?.names||['Pressen']
  const order=$('#firstOrder')
  showLayouts(id)
  order.innerHTML='<strong>'+tr('Erstauftrag')+' · '+qty+' × '+tr(name)+' · '+tr(mark(price*qty))+'</strong>'+
    '<span>'+[tr(material),...tools,...stations.map(name=>tr(name))].join(' → ')+'</span>'
}

// Draw the actual machines, packing tables, stock and office without touching the live shift.
function layoutPreview(canvas,s) {
  const prior=ctx
  try {
    setup(canvas.getContext('2d'))
    ctx.translate(264,54)
    ctx.scale(.608,.608)
    for(let x=0;x<13;x++) for(let y=0;y<10;y++) {
      tile(x,y,0,1,1,(x+y)%2?'#f8e9ca':'#f1dfbf','#b6a384',1.8)
    }
    for(const [x,y,w,d] of [[0,0,13,.22],[0,0,.22,10],[5,0,.22,5],[5,6,.22,3]]) {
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
    '<canvas aria-hidden="true" width="600" height="392"></canvas><span>'+tr(name)+'</span></label>').join('')
  const initial=startShift(null,product)
  row.querySelectorAll('canvas').forEach((canvas,i)=>{
    const preview=structuredClone(initial)
    arrangeWorkshop(preview,i)
    layoutPreview(canvas,preview)
  })
}

function labelIndustries() {
  $('#industry').hidden=!registry.founding
  if(!registry.founding) {
    for(const input of nameInputs) input.removeAttribute('placeholder')
    return
  }
  const selected=registry.open?registryForm.elements.industryProduct.value:'0'
  $('#industry legend').textContent=tr('Branche')
  $('#industries').innerHTML=Object.entries(startingIndustries).map(([id,branch])=>
    '<label><input type="radio" name="industryProduct" value="'+id+'"'+(id===selected?' checked':'')+'>'+
    researchSample(productTech(+id))+'<span>'+tr(branch.name)+'<small>'+tr(products[id].name)+'</small></span></label>'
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
  $('#registryHeading').textContent=tr(registry.founding?'Firmengründung':state.identity?'Namen ändern':'Namen eintragen')
  $('#registryDate').textContent=tr('Blechstadt · '+dateAt(registry.founding?0:state.month))
  $('#directorLabel').textContent=tr('Dein Name')
  $('#companyLabel').textContent=tr('Firmenname')
  labelIndustries()
  $('#registryHint').textContent=tr(registry.mode==='restart'?'Die bisherige Firma bleibt unter Spielstände erhalten.':registry.founding||!state.identity?'Beide Namen kannst du später in der Direktion ändern.':
    'Die bisherigen Zeitungsausgaben behalten die alten Namen.')
  $('#register').textContent=tr(registry.founding?'Firma gründen':'Speichern')
  $('#registrySecondary').textContent=tr(registry.mode==='legacy'?'Später':'Abbrechen')
  $('#registrySecondary').dataset.intent=registry.mode==='legacy'?'':'decline'
  registryError(registry.message)
}

function registryError(message='') {
  registry.message=message
  $('#registryError').textContent=tr(message)
}

function openRegistry(mode) {
  if(registry.open) return

  // A reload during an edit resumes the intact firm at its previous speed.
  if(mode==='edit'||mode==='restart') saveLocal('resume')
  registry.mode=mode
  registry.founding=mode==='restart'||mode==='create'
  registry.tempo=speed
  setSpeed(0)
  keys.clear()
  pointer.x=pointer.y=-1
  for(const input of nameInputs) {
    input.value=registry.founding?'':state.identity?.[input.name]??''
    input.removeAttribute('aria-invalid')
  }
  $('#registryCar').innerHTML=carPortrait(directorCar(registry.founding?0:wealth(state)),registry.founding?0:directorEra(state))
  registry.message=''
  labelRegistry()
  registry.showModal()
}

function closeRegistry() {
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
  if(e.target.name==='industryProduct') showFirstOrder()
  registryError()
}
registryForm.onsubmit=e=>{
  e.preventDefault()
  if(gameId&&!hasControl) return
  const identity={}
  for(const input of nameInputs) {
    const value=input.value.trim()
    if(!validName(input.name,value)) {
      input.setAttribute('aria-invalid','true')
      input.focus()
      return registryError('Bitte beide Namen ausfüllen. Spitze Klammern sind nicht erlaubt.')
    }
    identity[input.name]=value
  }

  // Commit a new company only after confirmation. A rename never replaces the simulation.
  if(registry.founding) foundCompany(identity,+registryForm.elements.industryProduct.value,+registryForm.elements.hallPlan.value)
  else {
    closeRegistry()
    state.identity=identity
    updateCompanyTitle()
    saveLocal('resume')
  }
  updateUI(true)
}
