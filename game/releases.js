'use strict'

// Only the hosted build includes a history. Read commit titles as text, never as translated markup.
const releaseDialog=document.getElementById('releaseNotes')
const releaseDetails=releaseDialog.querySelector('details')
const buildHistory=JSON.parse(document.getElementById('buildHistory')?.textContent||'[]')
let releaseHistory=buildHistory
let pendingRelease=false
const releaseHour=3600000
let shownRelease,lastReleaseOffer=0,nextReleaseOffer=0,releaseOfferTimer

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

// Start the cooldown when a player sees an offer, even if it was fetched much earlier.
function claimRelease(manual=false) {
  const now=Date.now()
  if(!manual&&now<nextReleaseOffer) return false
  const key='factory-release-shown',timeKey='factory-release-offered-at',id=releaseHistory[0].id
  let seen=shownRelease,offeredAt=lastReleaseOffer
  try {
    seen=localStorage.getItem(key)||seen
    const saved=Number(localStorage.getItem(timeKey))
    if(Number.isFinite(saved)) offeredAt=Math.max(offeredAt,saved)
  } catch { /* Tab only. */ }

  clearTimeout(releaseOfferTimer)
  if(!manual&&seen!==id&&now<offeredAt+releaseHour) {
    nextReleaseOffer=offeredAt+releaseHour
    releaseOfferTimer=setTimeout(()=>{
      nextReleaseOffer=0
      sceneDirty=true
    },Math.min(releaseHour,nextReleaseOffer-now))
    return false
  }
  pendingRelease=false
  nextReleaseOffer=0
  if(seen===id) return false
  shownRelease=id
  lastReleaseOffer=now
  try {
    localStorage.setItem(key,id)
    localStorage.setItem(timeKey,now)
  } catch { /* Tab only. */ }
  return true
}

// Keep the full subject for reading and copying, even when the row ends in an ellipsis.
function appendCommit(row,entry) {
  const title=releaseText(entry.title)
  const area=title.match(/^[\w./-]+:(?=\s)/)
  const subject=document.createElement('span')
  subject.className='release-subject'
  if(area) {
    const label=document.createElement('strong')
    label.textContent=area[0]
    subject.append(label,title.slice(area[0].length))
  } else subject.textContent=title

  const id=document.createElement('code')
  id.textContent=entry.id.slice(0,7)
  row.append(subject,id)
}

function showReleaseNotes(event) {
  const current=buildHistory[0].id
  const stop=releaseHistory.findIndex(entry=>entry.id===current)
  const newer=stop!==0
  const list=releaseDialog.querySelector('ol')
  const date=new Intl.DateTimeFormat(languageTags[language],{dateStyle:'long'})
  translateTree(releaseDialog,true)
  $('#releaseTitle').textContent=tr(newer?'Neue Version verfügbar':'Versionsverlauf')
  $('#releaseStory').hidden=!newer
  if(newer) showReleaseStory()

  // All three “What's new?” buttons send a click, including keyboard and touch activation.
  releaseDetails.open=event?.type==='click'
  const status=$('#releaseStatus')
  const versions=document.createElement('span')
  versions.textContent=current.slice(0,7)+(newer?' → '+releaseHistory[0].id.slice(0,7):'')
  status.replaceChildren(tr(stop<0?'Letzte Änderungen':newer?'Neu seit deiner Version':'Installierte Version'),versions)
  if(newer) {
    const link=document.createElement('a')
    link.id='releaseCompare'
    link.href='https://github.com/sttts/factory/compare/'+current+'...'+releaseHistory[0].id
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.setAttribute('aria-label',tr('Versionen auf GitHub vergleichen'))
    link.append($('#reportLink svg').cloneNode(true))
    status.append(link)
  }
  list.replaceChildren()
  let day
  for(const entry of stop>0?releaseHistory.slice(0,stop):releaseHistory) {
    const row=document.createElement('li'),stamp=date.format(entry.time*1000)
    if(stamp!==day) {
      const heading=document.createElement('time')
      heading.textContent=day=stamp
      row.append(heading)
    }
    appendCommit(row,entry)
    list.append(row)
  }
  $('#releaseActions').hidden=!newer
  $('#releaseMessage').classList.remove('error')
  $('#releaseMessage').textContent=gameId?tr('Deine Firma wird gespeichert und nach dem Laden fortgesetzt.'):''
  if(newer) claimRelease(true)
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
  const button=$('#showReleases'),view=$('#viewRelease'),refresh=$('#checkRelease')
  const available=$('#availableVersion'),status=$('#checkStatus')
  button.hidden=refresh.hidden=available.hidden=$('#availableLabel').hidden=false
  button.onclick=view.onclick=showReleaseNotes
  const key='factory-release-check'
  let timer,last

  // A stale tab or edge cache must never offer a downgrade. Trust ancestry before commit dates.
  function accept(entries) {
    if(!Array.isArray(entries)||!entries.length||entries.length>40||
       !entries.every(e=>/^[0-9a-f]{40}$/.test(e?.id)&&Number.isFinite(new Date(e.time*1000).getTime())&&typeof e.title==='string')) return false
    const latest=entries[0],known=releaseHistory[0]
    if(latest.id===known.id) return true
    if(releaseHistory.some(e=>e.id===latest.id)||
       latest.time<known.time&&!entries.some(e=>e.id===known.id)) return false
    releaseHistory=entries

    // Delay the one invitation until a player can read it.
    pendingRelease=true
    sceneDirty=true
    return true
  }

  function display(message='') {
    const newer=releaseHistory[0].id!==buildHistory[0].id
    available.textContent=newer||!message?releaseHistory[0].id.slice(0,7):'—'
    available.classList.toggle('new',newer)
    view.hidden=!newer
    status.classList.toggle('error',message==='Prüfung fehlgeschlagen')
    status.textContent=message?tr(message):''
  }

  function remember(record) {
    last=record
    try { localStorage.setItem(key,JSON.stringify(record)) } catch { /* Tab only. */ }
  }

  async function check(reason) {
    if(document.hidden||!document.hasFocus()) return
    const now=Date.now()
    let saved
    try { saved=JSON.parse(localStorage.getItem(key)) } catch { /* Optional storage. */ }
    if(Number.isFinite(saved?.checked)&&(!last||saved.checked>=last.checked)) last=saved

    // Start the first hour once across short sessions, even before the first network request.
    if(!last||last.checked>now) remember({checked:now})
    if(last.entries) accept(last.entries)
    if(pendingRelease) sceneDirty=true
    const remaining=last.checked+releaseHour-now
    const due=remaining<=0||reason==='manual'
    clearTimeout(timer)
    timer=setTimeout(wake,due?releaseHour:remaining)
    if(!due) {
      if(!reportMenu.hidden) display(last.failed?'Prüfung fehlgeschlagen':'')
      return
    }

    // Keep the menu and game open while the check is running.
    refresh.disabled=true
    display('Suche nach Updates …')
    try {
      const response=await fetch('changes.json?t='+now,{
        cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)
      })
      const entries=response.ok&&await response.json()
      if(!accept(entries)) throw Error('Invalid release history')
      remember({checked:now,entries})
      display()
    } catch {
      remember({checked:now,failed:true,entries:last.entries})
      display('Prüfung fehlgeschlagen')
    } finally {
      refresh.disabled=false
    }
  }

  // A suspended tab may miss its timer. Multiple windows share the same check under a Web Lock.
  function wake(reason) {
    if(refresh.disabled) return
    const task=navigator.locks?navigator.locks.request(key,()=>check(reason)):check(reason)
    task.catch(()=>display('Prüfung fehlgeschlagen'))
  }
  // Opening the report menu requests the same fresh result as the refresh button.
  refresh.onclick=()=>wake('manual')
  reportToggle.addEventListener('click',()=>{ if(!reportMenu.hidden) wake('manual') })
  window.addEventListener('focus',wake)
  window.addEventListener('pageshow',wake)
  document.addEventListener('visibilitychange',wake)
  wake()
}

if(buildHistory.length) {
  document.getElementById('runningVersion').textContent=buildHistory[0].id.slice(0,7)
  if(window===window.top&&location.protocol==='https:') document.addEventListener('DOMContentLoaded',installReleaseCheck)
}
