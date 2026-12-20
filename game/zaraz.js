'use strict'

// Decorate only the three known requests. Never replace a provider input, disclosure or decision.
function consentLayout(frame,{tr,requests,speak,locale}) {
  const doc=frame.contentDocument
  const adPurpose=newspaperAd?.purpose||'ftdAds2'
  const partners={ftdWeb1:'nonTcf-Cloudflare',ftdGame1:'nonTcf-Factory Tycoon Deluxe',
    [adPurpose]:'nonTcf-'+(newspaperAd?.name||'Playgama')}
  const purposes=Object.keys(partners)
  const art=doc.getElementById('houseMail').content
  let details=false,root

  // The provider can render in the browser language before it receives the player's override.
  // Localise only exact matches from our own configuration, leaving all vendor disclosures alone.
  function translate(node,translations) {
    if(!node||node.childElementCount||!translations) return
    const text=translations[locale()],current=node.textContent.trim()
    if(text&&text!==current&&Object.values(translations).includes(current)) node.textContent=text
  }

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
    const artwork=index===2?'newspaper':purposes[index]
    item.prepend(art.querySelector('#'+artwork+'Art').cloneNode(true))
    item.append(body)
  }

  function render() {
    const modal=root?.querySelector('.cf_modal')
    const row=modal?.querySelector('.cf_consent-buttons')
    const key=name=>row?.querySelector(':scope > button.cf_button--'+name)
    const accept=key('accept'),reject=key('reject'),save=key('save')
    const body=modal?.querySelector('#cf_modal_body')
    const items=Array.from(body?.querySelectorAll('.cf_consent-element')||[])
    const list=items[0]?.parentElement
    const known=items.length===purposes.length&&items.every((item,i)=>{
      const field=item.querySelector('input[type=checkbox]')
      return item.parentElement===list&&item.querySelectorAll('input').length===1&&
        item.querySelector('label > details > summary')&&field?.dataset.purposeId===purposes[i]
    })
    if(!known||!accept||!reject||!save) {
      if(modal) delete modal.dataset.step
      delete frame.dataset.step
      return
    }

    // Attach the illustrations to the original purpose rows and preserve all provider links.
    if(!list.parentElement.querySelector(':scope > .memo')) {
      // Cloudflare renders a new shadow tree on each opening. Keep its vendor controls intact.
      const sheet=doc.getElementById('houseStyle').content.cloneNode(true)
      root.append(sheet)
      const memo=art.querySelector('.memo').cloneNode(true)
      memo.querySelector('strong').textContent=tr('An die Direktion')
      memo.querySelector('span').textContent=tr('Hauspost')
      list.before(memo)
      for(const [key,label] of [['on','Ein'],['off','Aus']]) modal.style.setProperty('--'+key,JSON.stringify(tr(label)))
    }
    const buttons=consentCopy.buttonTextTranslations
    translate(accept,buttons.accept_all)
    translate(reject,buttons.reject_all)
    translate(save,buttons.confirm_my_choices)
    translate(body.querySelector('.cf_consent-intro'),consentCopy.consentModalIntroHTMLWithTranslations)
    items.forEach((item,i)=>{
      const copy=consentCopy.purposesWithTranslations[purposes[i]]
      translate(item.querySelector('summary'),copy.name)
      translate(item.querySelector('details p'),copy.description)
      decorate(item,i)
      item.querySelector('label > details').open=details
    })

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
        body.scrollTop=0
        if(details) items[0].querySelector('input').focus({preventScroll:true})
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

  // The modal opens after the consent API is ready. Observe only its own purpose list.
  const observer=new MutationObserver(render)
  function opened() {
    observer.disconnect()
    root=doc.querySelector('.cf_modal_container')?.shadowRoot
    if(!root) return

    // Zaraz exposes a second checkbox per partner. A veto on either side must survive Save.
    root.addEventListener('change',({target})=>{
      const index=purposes.indexOf(target.dataset.purposeId)
      if(!target.checked&&frame.dataset.step) {
        const partner=partners[target.dataset.purposeId]
        const purpose=purposes.find(id=>partners[id]===target.dataset.vendorId)
        const other=partner?root.querySelector('input[data-vendor-id="'+partner+'"]'):
          purpose&&root.querySelector('input[data-purpose-id="'+purpose+'"]')
        if(other) other.checked=false
      }
      if(index>=0&&details) speak('details',index)
    })
    render()
    const list=root.querySelector('#cf_modal_body')
    if(list) observer.observe(list,{childList:true,subtree:true})
  }
  doc.addEventListener('zarazConsentModalOpened',opened)
  doc.addEventListener('zarazConsentModalClosed',()=>{
    observer.disconnect()
    delete frame.dataset.step
    root=null
  })
  return expanded=>{details=expanded}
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
  function granted(id) {
    return api?.getAll()?.[id]===true&&api.get(id)===true
  }

  function currentAdConsent() {
    try {
      return !!(newspaperAd&&frame.isConnected&&decided&&!stale&&banner&&granted(newspaperAd.purpose))
    } catch { return false }
  }

  function applyChoices() {
    if(!frame.isConnected||!decided||stale) return
    try {
      web(granted('ftdWeb1'))
      ads(currentAdConsent())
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
    const required=['1','2','7']
    const limited=values=>required.every(id=>values?.[id]===true)&&
      Object.keys(values).every(id=>!values[id]||required.includes(id))
    banner=newspaperAd?.bidder==='playgama'||(newspaperAd?.bidder==='inmobi'&&
      tc.vendor?.disclosedVendors?.[333]===true&&tc.vendor?.consents?.[333]===true&&
      limited(tc.purpose?.consents)&&limited(tc.publisher?.consents)&&!Object.values(tc.specialFeatureOptins||{}).some(Boolean))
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
      },()=>{if(api.modal) api.modal=false})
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

  // Zaraz exposes __tcfapi after its first ready event, including for previously stored choices.
  doc.addEventListener('zarazConsentAPIReady',()=>queueMicrotask(ready))
  doc.addEventListener('zarazConsentModalOpened',()=>{
    ready()
    show()
  })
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
  return currentAdConsent
}
