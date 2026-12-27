'use strict'

// Keep the simulation and its save format language independent. Translate only at the display boundary.
const languageNames={de:'Deutsch',en:'English',fr:'Français',it:'Italiano',es:'Español',ja:'日本語',zh:'简体中文'}
const languageTags={de:'de-DE',en:'en-US',fr:'fr-FR',it:'it-IT',es:'es-ES',ja:'ja-JP',zh:'zh-Hans'}
const languageKey='factory-language'
const messages=new Map()
const localized=new Map()
const messagePatterns=[]
let language='de'
let languageChoice='auto'
let numberFormat,priceFormat,monthFormat

function browserLanguage(preferences) {
  for(const tag of preferences) {
    const code=tag.toLowerCase().split(/[-_]/)[0]
    if(Object.hasOwn(languageTags,code)) return code
    if(code==='cmn') return 'zh'
  }
  return 'en'
}

// Each row pairs the original German text with the six other languages in this fixed order.
function registerLocale(rows) {
  const keys=Object.keys(languageNames),labels=[]
  for(const line of rows.trim().split('\n')) {
    if(!line.trim()) continue
    const values=line.split('|').map(v=>v.trim())
    if(values.length!==keys.length||values.some(v=>!v)||messages.has(values[0])) throw Error('Invalid language row: '+line)
    messages.set(values[0],Object.fromEntries(keys.map((key,i)=>[key,values[i]])))
    labels.push(values[0])
  }
  return labels
}

// A message can contain numbered slots for a name, item, quantity or another message.
// Match the most specific templates first and substitute into text nodes only.
function compileMessages() {
  messagePatterns.length=0
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  for(const [key,translations] of messages) {
    const fields=[...key.matchAll(/\{(\d+)\}/g)].map(m=>Number(m[1]))
    if(!fields.length) continue
    const fragments=key.split(/\{\d+\}/)
    const anchor=fragments.reduce((a,b)=>a.length>b.length?a:b)
    const pattern=new RegExp('^'+fragments.map(escape).join('(.+?)')+'$')
    messagePatterns.push({pattern,fields,translations,anchor,weight:fragments.join('').length})
  }
  messagePatterns.sort((a,b)=>b.weight-a.weight)
}

function setLanguage(code) {
  language=code
  const tag=languageTags[code]
  numberFormat=new Intl.NumberFormat(tag,{maximumFractionDigits:3})
  priceFormat=new Intl.NumberFormat(tag,{minimumFractionDigits:2,maximumFractionDigits:2})
  monthFormat=new Intl.DateTimeFormat(tag,{month:'short',year:'numeric',timeZone:'UTC'})
  localized.clear()
}

// Amounts and dates also occur in old newspaper issues, receipts and saved announcements.
function formatNumber(n) {
  const format=/,\d{2}$/.test(n)?priceFormat:numberFormat
  return format.format(Number(n.replaceAll('.','').replace(',','.')))
}
function formatValues(text) {
  return text.replace(/\b(Jan|Feb|Mär|Apr|Mai|Jun|Jul|Aug|Sep|Okt|Nov|Dez) (\d{4,6})\b/g,(_,m,y)=>
    monthFormat.format(Date.UTC(+y,dates.indexOf(m),1)))
    .replace(/\b(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(?=\s+M\b|\s*%)/g,formatNumber)
}

function translateMessage(text) {
  const entry=messages.get(text)
  if(entry) return entry[language]
  if(/^-?\d+(?:\.\d{3})*(?:,\d+)?$/.test(text)&&/[.,]/.test(text)) return formatNumber(text)
  if(text.startsWith('„')&&text.endsWith('“')) {
    const [start,end]=({en:['“','”'],fr:['« ',' »'],it:['«','»'],es:['«','»'],ja:['「','」'],zh:['“','”']})[language]
    return start+tr(text.slice(1,-1))+end
  }
  if(!/[a-zA-ZäöüÄÖÜß]/.test(text)||/^[+−-]?[\d.,]+\s+M$/.test(text)) return formatValues(text)
  const badge=text.match(/^[·✓◆★⚠⚙●▶←→+−]\s+/)
  if(badge) return badge[0]+tr(text.slice(badge[0].length))

  // Only split composite labels after looking for an exact match.
  if(/\s+[·→↔]\s+|\n/.test(text)) return text.split(/(\s+[·→↔]\s+|\n)/).map((part,i)=>i%2?part:tr(part)).join('')
  for(const {anchor,pattern,fields,translations} of messagePatterns) {
    if(!text.includes(anchor)) continue
    const match=pattern.exec(text)
    if(!match) continue
    const args=[]
    fields.forEach((field,i)=>args[field]=tr(match[i+1]))
    return translations[language].replace(/\{(\d+)\}/g,(_,n)=>args[n])
  }
  if(/[.!?] [A-ZÄÖÜ„]/.test(text)) return text.split(/(?<=[.!?]) (?=[A-ZÄÖÜ„])/).map(tr).join(' ')
  if(/ [×/] /.test(text)) return text.split(/( [×/] )/).map((part,i)=>i%2?part:tr(part)).join('')
  if(/[,;] /.test(text)) return text.split(/([,;] )/).map((part,i)=>i%2?part:tr(part)).join('')
  if(text.endsWith('.')&&messages.has(text.slice(0,-1))) return tr(text.slice(0,-1))+'.'
  const quantity=text.match(/^([+−-]?[\d.,]+(?:\s*[%M])?) (.+)$/)
  if(quantity) return formatValues(quantity[1])+' '+tr(quantity[2])
  return formatValues(text)
}

function tr(value) {
  const original=String(value)
  if(language==='de'||!original) return original
  const key=original.trim()
  if(!key) return original
  if(!localized.has(key)) {
    if(localized.size>=4096) localized.clear()
    localized.set(key,translateMessage(key))
  }
  return original.replace(key,()=>localized.get(key))
}

// Leave action IDs, input values, element structure and images intact.
function translateTree(root,remember=false) {
  if(language==='de'&&!remember) return
  const nodes=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  while(nodes.nextNode()) {
    const node=nodes.currentNode
    if(!node.data.trim()||node.parentElement?.translate===false) continue
    if(remember) node.originalText??=node.data
    node.data=tr(node.originalText??node.data)
  }
  for(const el of [root,...root.querySelectorAll('[title],[aria-label],[aria-description]')]) {
    for(const attr of ['title','aria-label','aria-description']) if(el.hasAttribute(attr)) {
      if(remember) el.originalLabels??={}
      if(remember) el.originalLabels[attr]??=el.getAttribute(attr)
      el.setAttribute(attr,tr(el.originalLabels?.[attr]??el.getAttribute(attr)))
    }
  }
}

function updateLanguage() {
  const detected=browserLanguage([...(navigator.languages||[]),navigator.language||''])
  setLanguage(languageChoice==='auto'?detected:languageChoice)
  document.documentElement.lang=language==='zh'?'zh-Hans':language
  updateCompanyTitle()
  const selector=$('#language')
  selector.value=languageChoice
  selector.options[0].textContent=tr('Automatische Sprachwahl')+' · '+languageNames[detected]
  selector.title=tr('Sprache')
  selector.setAttribute('aria-label',selector.title)
  $('#languageName').textContent=languageNames[language]
  $('#business').setAttribute('aria-label',tr('Laufende Geschäfte'))
  $('#supplyChoices').setAttribute('aria-label',tr('Material'))
  for(const id of ['earlierDeals','laterDeals']) $('#'+id).setAttribute('aria-label',actionHelp(id))
  homeButtons.get('order').dataset.caption=tr('Auftrag')
  $('#guide').dataset.caption=tr('Karriere')
  if(registry.open) labelRegistry()
  if(games.open) labelGames()

  // Rebuild visible labels in place without pausing, reloading or touching any save slot.
  const labels='header,#playMenu,#volumeMenu,#tools,.zoom,#buildActions,#world,footer [data-panel=help],#supplierMenu .title,[data-material-page],#suppliers strong'
  for(const element of document.querySelectorAll(labels)) translateTree(element,true)
  labelPlayMode()
  labelSound()
  panels.layoutKey=null
  dismissButtonHelp()
  for(const win of document.querySelectorAll('.window')) {
    translateTree(win.querySelector('.title'),true)
    win.lastText=null
  }
  for(const btn of document.querySelectorAll('[data-hint=recall]')) btn.setAttribute('aria-label',tr('Tipp anzeigen'))
  layers.clear()
  updateUI(true)
}

function installLanguages() {
  compileMessages()
  try {
    const preference=localStorage.getItem(languageKey)
    if(Object.hasOwn(languageNames,preference)) languageChoice=preference
  } catch { /* Private windows may block storage. The selector still works for this session. */ }
  const selector=$('#language')
  selector.add(new Option('','auto'))
  for(const [code,name] of Object.entries(languageNames)) {
    const item=new Option(name,code)
    item.lang=languageTags[code]
    selector.add(item)
  }
  selector.onchange=()=>{
    languageChoice=selector.value
    try {
      if(languageChoice==='auto') localStorage.removeItem(languageKey)
      else localStorage.setItem(languageKey,languageChoice)
    } catch { /* Keep the in-memory choice. */ }
    updateLanguage()
    selector.blur()
  }
  window.addEventListener('languagechange',()=>{
    if(languageChoice==='auto') updateLanguage()
  })
  updateLanguage()
}
