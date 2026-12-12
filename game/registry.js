'use strict'

// This form stays outside the live windows, which can redraw while a player is typing.
const registry=document.getElementById('registry')
const registryForm=registry.querySelector('form')
const nameInputs=[...registryForm.querySelectorAll('input')]
for(const input of nameInputs) input.maxLength=nameLimits[input.name]

function updateCompanyTitle() {
  document.title='Factory · '+(state.identity?.companyName??tr('Blechstadt'))
}

function labelRegistry() {
  const picker=$('#registryLanguage'),selector=$('#language')
  picker.replaceChildren(...Array.from(selector.options,o=>o.cloneNode(true)))
  picker.value=selector.value
  picker.setAttribute('aria-label',tr('Sprache'))
  $('#registryTitle').textContent=tr('Firmenregister')
  $('#registryHeading').textContent=tr(registry.founding?'Firmengründung':state.identity?'Namen ändern':'Namen eintragen')
  $('#registryDate').textContent=tr('Blechstadt · '+dateAt(registry.founding?0:state.month))
  $('#directorLabel').textContent=tr('Dein Name')
  $('#companyLabel').textContent=tr('Firmenname')
  $('#registryHint').textContent=tr(registry.founding||!state.identity?'Beide Namen kannst du später in der Direktion ändern.':
    'Die bisherigen Zeitungsausgaben behalten die alten Namen.')
  $('#register').textContent=tr(registry.founding?'Firma gründen':'Speichern')
  $('#registrySecondary').textContent=tr(registry.mode==='first'?'Import':registry.mode==='legacy'?'Später':'Abbrechen')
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
  registry.founding=mode==='first'||mode==='restart'
  registry.tempo=speed
  setSpeed(0)
  keys.clear()
  pointer.x=pointer.y=-1
  for(const input of nameInputs) {
    input.value=registry.founding?'':state.identity?.[input.name]??''
    input.removeAttribute('aria-invalid')
  }
  $('#registryCar').innerHTML=carPortrait(directorCar(registry.founding?0:wealth(state)))
  registry.message=''
  labelRegistry()
  registry.showModal()
}

function closeRegistry() {
  registry.close()
  last=performance.now()
  setSpeed(saveWarning===otherTab?0:registry.tempo)
}

function offerRegistration() {
  if(!state.identity&&!state.lost&&!protectedSlot) openRegistry('legacy')
}

registry.oncancel=e=>{
  e.preventDefault()
  if(registry.mode!=='first') closeRegistry()
}
registryForm.querySelector('#registrySecondary').onclick=()=>{
  if(registry.mode==='first') manageSave('import')
  else closeRegistry()
}
registryForm.querySelector('select').onchange=e=>{
  const selector=$('#language')
  selector.value=e.target.value
  selector.dispatchEvent(new Event('change'))
}
registryForm.oninput=e=>{
  e.target.removeAttribute('aria-invalid')
  registryError()
}
registryForm.onsubmit=e=>{
  e.preventDefault()
  if(saveWarning===otherTab) return registryError(otherTab)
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
  closeRegistry()
  if(registry.founding) replaceGame(startShift(identity),null,1)
  else {
    state.identity=identity
    updateCompanyTitle()
    saveLocal('resume')
  }
  updateUI(true)
}
