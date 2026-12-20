'use strict'

// Decorate only the three known requests. Never replace a provider input, disclosure or decision.
function consentLayout(frame,{tr,requests,speak}) {
  const doc=frame.contentDocument
  const purposes=['ftdWeb1','ftdGame1','ftdAds1']
  const art=doc.getElementById('houseMail').content
  let details=false

  // The provider may replace individual rows or buttons while the modal stays open.
  function decorate(item,index) {
    if(item.querySelector('.request')) return
    const body=doc.createElement('div')
    body.className='request'
    for(const line of requests.slice(index*2,index*2+2)) {
      const p=doc.createElement('p')
      p.textContent=tr(line)
      body.append(p)
    }
    item.prepend(art.querySelector('#'+purposes[index]+'Art').cloneNode(true))
    item.append(body)
  }

  function render() {
    const modal=doc.querySelector('.cf_modal')
    const row=modal?.querySelector('.cf_consent-buttons')
    const key=name=>row?.querySelector(':scope > button.cf_button--'+name)
    const accept=key('accept'),reject=key('reject'),save=key('save')
    const items=Array.from(modal?.querySelectorAll('.cf_consent-element')||[])
    const list=items[0]?.parentElement
    const known=items.length===purposes.length&&items.every((item,i)=>{
      const field=item.querySelector('label > input[type=checkbox]')
      return item.parentElement===list&&item.querySelectorAll('input').length===1&&
        item.querySelectorAll(':scope > p').length===1&&!item.querySelector('p :is(a,button)')&&
        field&&[field.id,field.name,field.value].includes(purposes[i])
    })
    if(!known||!accept||!reject||!save) {
      if(modal) delete modal.dataset.step
      delete frame.dataset.step
      return
    }

    // Attach the illustrations to the original purpose rows and preserve all provider links.
    if(!list.parentElement.querySelector(':scope > .memo')) {
      const memo=art.querySelector('.memo').cloneNode(true)
      memo.querySelector('strong').textContent=tr('An die Direktion')
      memo.querySelector('span').textContent=tr('Hauspost')
      list.before(memo)
      for(const [key,label] of [['on','Ein'],['off','Aus']]) modal.style.setProperty('--'+key,JSON.stringify(tr(label)))
    }
    items.forEach(decorate)

    // Only the provider's original buttons can submit. Back keeps the draft switches in place.
    let toggle=row.querySelector('.ftd-settings')
    if(!toggle) {
      toggle=doc.createElement('button')
      toggle.type='button'
      toggle.className='ftd-settings'
      toggle.dataset.intent='view'
      toggle.onclick=()=>{
        details=!details
        render()
        const first=modal.querySelector('.cf_consent-element')
        modal.querySelector('.memo').parentElement.scrollTop=0
        if(details) first.querySelector('input').focus({preventScroll:true})
      }
    }
    reject.dataset.intent='decline'
    for(const button of [accept,save]) {
      button.dataset.intent='accept'
      button.classList.add('primary-action')
    }
    const keys=[reject,toggle,accept,save]
    if(keys.some((key,i)=>row.children[i]!==key)) row.prepend(...keys)
    const label=tr(details?'Zurück':'Einstellungen')
    if(toggle.textContent!==label) toggle.textContent=label
    toggle.setAttribute('aria-expanded',String(details))
    const step=details?'details':'summary'
    if(frame.dataset.step!==step) speak(step)
    modal.dataset.step=frame.dataset.step=step
  }

  doc.addEventListener('change',event=>{
    const item=event.target.closest('.cf_consent-element')
    if(!item||frame.dataset.step!=='details') return
    const index=Array.from(item.parentElement.querySelectorAll('.cf_consent-element')).indexOf(item)
    speak('details',index)
  })
  new MutationObserver(render).observe(doc.body,{childList:true,subtree:true})
  return expanded=>{
    details=expanded
    render()
  }
}

// The CMP keeps its own document so its native controls work above every modal game window.
function connectConsent(frame,options) {
  const {locale,show,finish,back,settings,ads}=options
  const child=frame.contentWindow,doc=child.document
  const layout=consentLayout(frame,options)
  const web=webAnalyticsConsent()
  let api,listening=false,channel,stale=false,decided=false,banner=false

  // Withdrawals in another tab invalidate cached signals. A message can never grant permission.
  function stop() {
    decided=banner=false
    web(false)
    ads(false)
  }
  try {
    channel=new BroadcastChannel('factory-zaraz-v1')
    channel.onmessage=()=>{
      stale=true
      stop()
    }
  } catch { /* Some private contexts do not support BroadcastChannel. */ }

  // The CMP stores ftdGame1 for a future release. No gameplay data is collected here.
  function applyChoices() {
    if(!frame.isConnected||!decided||stale) return
    try {
      const choices=api.getAll()
      const granted=id=>choices?.[id]===true&&api.get(id)===true
      web(granted('ftdWeb1'))
      ads(banner&&granted('ftdAds1'))
    } catch { stop() }
  }

  // The InMobi bidder additionally needs a disclosed vendor and explicit publisher and vendor purposes.
  function consent(tc,ok) {
    if(!frame.isConnected) return
    if(ok&&tc?.eventStatus==='cmpuishown') return show()
    const saved=ok&&tc?.cmpStatus==='loaded'&&tc.cmpId===433&&tc.gdprApplies===true&&
      ['tcloaded','useractioncomplete'].includes(tc.eventStatus)&&typeof tc.tcString==='string'&&tc.tcString.length>0
    if(!saved) return stop()
    const changed=tc.eventStatus==='useractioncomplete'
    if(changed) {
      stale=false
      channel?.postMessage('changed')
    }
    if(stale||(!changed&&api.modal)) return
    decided=true
    banner=tc.vendor?.disclosedVendors?.[333]===true&&tc.vendor?.consents?.[333]===true&&
      [1,2,7].every(id=>tc.purpose?.consents?.[id]===true&&tc.publisher?.consents?.[id]===true)
    applyChoices()
    finish()
  }

  function ready() {
    if(!frame.isConnected||!child.zaraz?.consent?.APIReady) return
    if(!api) {
      api=child.zaraz.consent
      child.zaraz.set?.('__zarazConsentLanguage',locale())
      settings(()=>{
        child.zaraz.set?.('__zarazConsentLanguage',locale())
        layout(true)
        api.modal=true
        show()
      },()=>{api.modal=false})
      if(api.modal) show()
    }

    // Forward Prebid's TCF calls to the actual CMP, without constructing or storing a TC string.
    if(listening||typeof child.__tcfapi!=='function'||window.__tcfapi) return
    listening=true
    window.__tcfapi=(...args)=>child.__tcfapi(...args)
    window.__tcfapi('addEventListener',2,consent)
  }
  doc.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return
    e.preventDefault()
    e.stopPropagation()
    if(!e.repeat) back()
  },true)
  doc.addEventListener('zarazConsentAPIReady',ready)
  doc.addEventListener('zarazConsentChoicesUpdated',()=>{
    ready()
    applyChoices()
    if(!api?.modal) finish()
  })

  // No automatic Cloudflare injection. The frame and the privacy notice do nothing when visited directly.
  const script=doc.createElement('script')
  script.src='/cdn-cgi/zaraz/i.js'
  script.referrerPolicy='origin'
  script.onload=ready
  script.onerror=finish
  doc.head.append(script)
}
