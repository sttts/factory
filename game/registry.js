'use strict'

// This form stays outside the live windows, which can redraw while a player is typing.
const registry=document.getElementById('registry')
const registryForm=registry.querySelector('form')
const nameInputs=[...registryForm.querySelectorAll('.deed>label input')]
for(const input of nameInputs) input.maxLength=nameLimits[input.name]

function updateCompanyTitle() {
  document.title='Factory · '+(state.identity?.companyName??tr('Blechstadt'))
}

// Show the first invoice and the shop that comes with the company before committing.
function showFirstOrder() {
  const id=+registryForm.elements.industryProduct.value
  const {qty}=startingIndustries[id]
  const {name,material,price}=products[id]
  const tools=toolChains[id].map(type=>tr(buildables[type][0]))
  const order=$('#firstOrder')
  order.innerHTML='<strong>'+tr('Erstauftrag')+' · '+qty+' × '+tr(name)+' · '+tr(mark(price*qty))+'</strong>'+
    '<span>'+[tr(material),...tools,tr('Pressen')].join(' → ')+'</span>'
}

function labelIndustries() {
  $('#industry').hidden=!registry.founding
  if(!registry.founding) return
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
  $('#registrySecondary').hidden=registry.mode==='first'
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
  registry.founding=mode==='first'||mode==='restart'||mode==='create'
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
  if(registry.mode!=='first') closeRegistry()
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
  if(registry.founding) foundCompany(identity,+registryForm.elements.industryProduct.value)
  else {
    closeRegistry()
    state.identity=identity
    updateCompanyTitle()
    saveLocal('resume')
  }
  updateUI(true)
}
