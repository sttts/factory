'use strict'

// Only the hosted build includes a history. Read commit titles as text, never as translated markup.
const releaseDialog=document.getElementById('releaseNotes')
const releaseDetails=releaseDialog.querySelector('details')
const buildHistory=JSON.parse(document.getElementById('buildHistory')?.textContent||'[]')
let releaseHistory=buildHistory
let pendingRelease=false

// The disclosure is a browser preference, independent of the company and the installed build.
const releasePreference='factory-release-expanded'
let expandedRelease=false
releaseDetails.ontoggle=()=>{
  if(expandedRelease===releaseDetails.open) return
  expandedRelease=releaseDetails.open
  try { localStorage.setItem(releasePreference,expandedRelease?'on':'off') } catch { /* Tab only. */ }
}

// Keep Hilde's call stable across reloads. Pick without replacement across new releases.
const releaseReadings=new Map()
function releaseLine(medium,id) {
  const key='factory-release-line-'+medium,lines=releaseQuips[medium]
  let reading=releaseReadings.get(medium)
  try { reading=JSON.parse(localStorage.getItem(key))||reading } catch { /* Tab only. */ }
  const seen=Array.isArray(reading?.seen)?reading.seen:[]
  const last=seen.at(-1)
  if(reading?.id===id&&lines[last]) return lines[last]
  const all=lines.map((_,i)=>i)
  let available=all.filter(i=>!seen.includes(i))
  if(!available.length) {
    available=all.filter(i=>i!==last)
    seen.length=0
  }
  const pick=last===undefined?0:available[Math.floor(Math.random()*available.length)]
  seen.push(pick)
  const next={id,seen}
  releaseReadings.set(medium,next)
  try { localStorage.setItem(key,JSON.stringify(next)) } catch { /* Tab only. */ }
  return lines[pick]
}

// Hilde calls from the workshop's year. Commit dates below are real publication dates.
function showReleaseStory() {
  // The first eight-inch disks only arrived in 1971.
  const y=year(state)
  const medium=y===1970?1:Math.min(7,Math.floor((y-1950)/10))
  const photo=$('#releasePhoto')
  photo.className='extra-photo '+photoSetting({kind:'research',month:state.month})
  photo.firstElementChild.style.backgroundPosition=(medium%4)*100/3+'% '+(medium>>2)*100+'%'
  const quote=$('#releaseStory .release-quote')
  if(!quote.querySelector('.hilde-portrait')) quote.insertAdjacentHTML('afterbegin',hildePortrait('phone'))
  quote.querySelector('time').textContent=tr(dateAt(state.month))
  quote.querySelector('p').textContent=tr('„'+releaseLine(medium,releaseHistory[0].id)+'“')
}

// Parse formatting and entities in an inert template. Only plain text ever reaches the list.
function releaseText(title) {
  const template=document.createElement('template')
  template.innerHTML=title
  for(const node of template.content.querySelectorAll('script,style,noscript,iframe,svg')) node.remove()
  for(const br of template.content.querySelectorAll('br')) br.replaceWith(' ')
  return template.content.textContent.trim()
}

// A manual visit also counts as seeing this version. Never add releases to the company save.
function claimRelease() {
  pendingRelease=false
  const key='factory-release-shown',id=releaseHistory[0].id
  try {
    if(localStorage.getItem(key)===id) return false
    localStorage.setItem(key,id)
  } catch { /* The in-memory history still prevents a repeat in this tab. */ }
  return true
}

function showReleaseNotes() {
  const current=buildHistory[0].id
  const stop=releaseHistory.findIndex(entry=>entry.id===current)
  const newer=stop!==0
  const list=releaseDialog.querySelector('ol')
  const date=new Intl.DateTimeFormat(languageTags[language],{dateStyle:'long'})
  translateTree(releaseDialog,true)
  $('#releaseTitle').textContent=tr(newer?'Neue Version verfügbar':'Versionsverlauf')
  $('#releaseStory').hidden=!newer
  if(newer) showReleaseStory()
  try {
    const preference=localStorage.getItem(releasePreference)
    expandedRelease=preference===null?!newer:preference==='on'
  } catch { /* Tab only. */ }
  releaseDetails.open=expandedRelease
  const versions=document.createElement('span')
  versions.textContent=current.slice(0,7)+(newer?' → '+releaseHistory[0].id.slice(0,7):'')
  $('#releaseStatus').replaceChildren(tr(stop<0?'Letzte Änderungen':newer?'Neu seit deiner Version':'Installierte Version'),versions)
  list.replaceChildren()
  let day
  for(const entry of stop>0?releaseHistory.slice(0,stop):releaseHistory) {
    const row=document.createElement('li'),stamp=date.format(entry.time*1000)
    if(stamp!==day) {
      const heading=document.createElement('time')
      heading.textContent=day=stamp
      row.append(heading)
    }
    const title=releaseText(entry.title)
    const area=title.match(/^([\w./-]+):\s+/)
    const meta=document.createElement('small'),id=document.createElement('code')
    id.textContent=entry.id.slice(0,7)
    if(area) meta.append(area[1])
    meta.append(id)
    row.append(meta,area?title.slice(area[0].length):title)
    list.append(row)
  }
  $('#releaseActions').hidden=!newer
  $('#releaseMessage').classList.remove('error')
  $('#releaseMessage').textContent=gameId?tr('Deine Firma wird gespeichert und nach dem Laden fortgesetzt.'):''
  if(newer) claimRelease()
  releaseDialog.showModal()
  releaseDialog.querySelector('article').scrollTop=0
}

// Treat closing the list as "later". The same list remains available from About.
releaseDialog.onclose=()=>{
  if(inbox(state).notes.delete('release')) updateUI(true)
}
document.getElementById('closeReleases').onclick=document.getElementById('laterRelease').onclick=()=>releaseDialog.close()
document.getElementById('applyRelease').onclick=()=>{
  // A stale tab, a full browser profile or an unconfirmed plan must never lose work to a reload.
  if(gameId&&(floorPlan||building||!saveLocal('resume'))) {
    const message=$('#releaseMessage')
    message.classList.add('error')
    message.textContent=tr(saveWarning||'Spielstand nicht gesichert. Das Spiel bleibt geöffnet.')
    return
  }
  location.reload()
}

function installReleaseCheck() {
  const button=document.getElementById('showReleases')
  button.hidden=false
  button.onclick=showReleaseNotes
  const hour=3600000,started=Date.now()
  const key='factory-release-check'
  let timer,checked=0

  function accept(entries) {
    if(!Array.isArray(entries)||!entries.length||entries.length>40||
       !entries.every(e=>/^[0-9a-f]{40}$/.test(e?.id)&&Number.isFinite(new Date(e.time*1000).getTime())&&typeof e.title==='string')) return
    const latest=entries[0],current=buildHistory[0]
    if(latest.id===releaseHistory[0].id||latest.id===current.id||latest.time<releaseHistory[0].time) return
    releaseHistory=entries

    // Delay the one invitation until a player can read it.
    pendingRelease=true
    sceneDirty=true
  }

  // Reserve the hour before starting a request, including when a connection fails.
  async function check() {
    if(document.hidden||!document.hasFocus()) return
    let saved
    try { saved=JSON.parse(localStorage.getItem(key)) } catch { /* Optional storage. */ }
    const now=Date.now()
    const previous=Math.max(checked,Number.isFinite(saved?.checked)?saved.checked:started)
    const remaining=Math.max(0,hour-Math.max(0,now-previous))
    clearTimeout(timer)
    timer=setTimeout(wake,remaining||hour)
    if(remaining) return accept(saved?.entries)
    checked=now
    try { localStorage.setItem(key,JSON.stringify({checked})) } catch { /* Use the local clock instead. */ }
    const response=await fetch('changes.json?h='+Math.floor(now/hour),{
      cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)
    })
    if(!response.ok) return
    const entries=await response.json()
    accept(entries)
    localStorage.setItem(key,JSON.stringify({checked,entries}))
  }

  // A suspended tab may miss its timer. Multiple windows share the same check under a Web Lock.
  function wake() {
    const task=navigator.locks?navigator.locks.request(key,check):check()
    task.catch(()=>{}) // A missing feed, network error or disabled storage must never interrupt play.
  }
  window.addEventListener('focus',wake)
  window.addEventListener('pageshow',wake)
  document.addEventListener('visibilitychange',wake)
}

if(buildHistory.length&&window===window.top&&location.protocol==='https:') installReleaseCheck()
