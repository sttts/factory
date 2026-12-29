'use strict'

// Use the provider's original controls to commit. The individual choices are a draft until then.
function consentLayout(frame,{tr,requests,speak,locale},renewing,keepPurpose) {
  const doc=frame.contentDocument
  const adPurpose=newspaperAd?.purpose||'VakN'
  const providers=[['ftdWeb1','Cloudflare'],['ftdGame1','Factory Tycoon Deluxe'],[adPurpose,newspaperAd?.name||'Playgama']]
  if(crossIndie) providers.push([crossIndie.purpose,'CrossIndie'])
  const art=doc.getElementById('houseMail').content
  const listening=new WeakSet(),labels=new WeakMap()
  let root,form,editing,pending,manage=false,matching=false

  // Localise only exact matches from our own configuration.
  function translate(node,translations) {
    if(!node||node.childElementCount) return
    const text=translations[locale()],current=node.textContent.trim()
    if(text&&text!==current&&Object.values(translations).includes(current)) node.textContent=text
  }

  function el(tag,name,text) {
    const node=doc.createElement(tag)
    node.className=name
    if(text) node.textContent=text
    return node
  }

  function decorate({item,heading,url},index) {
    if(item.querySelector('.request')) return
    const summary=heading.querySelector('summary')
    const copy=el('div','request')
    for(const line of requests.slice(index*2,index*2+2)) copy.append(el('p','',tr(line)))
    const artwork=index>=2?'newspaper':providers[index][0]
    item.prepend(art.querySelector('#'+artwork+'Art').cloneNode(true))
    item.append(copy)
    const title=el('span','ftd-purpose')
    title.append(...summary.childNodes)
    summary.append(title)
    if(index!==1) {
      const name=providers[index][1]
      summary.append(el('span','ftd-provider',name))
      const policy=el('p','ftd-partner-policy')
      const link=el('a','',tr('Datenschutz bei {Anbieter}').replace('{Anbieter}',name)+' ↗')
      link.href=url
      link.target='_blank'
      link.rel='noopener noreferrer'
      policy.append(link)
      if(index>=2) policy.append(' · '+tr('Außerhalb des IAB TCF'))
      heading.lastElementChild.append(policy)
    }
    summary.append(el('span','ftd-excluded',' · '+tr('Ausgelassen')))
  }

  function setStep(modal,step) {
    if(step) modal.dataset.step=frame.dataset.step=step
    else {
      if(modal) delete modal.dataset.step
      delete frame.dataset.step
    }
    frame.toggleAttribute('data-omitted',!!step&&!!pending&&pending!==form.original&&pending.some(([enabled])=>!enabled))
    speak(step)
  }

  function restore() {
    if(!form) return
    delete form.modal.dataset.selection
    form.rows.forEach(({item,heading,field,vendor},i)=>{
      const [enabled,partner]=form.original[i]
      field.checked=enabled
      vendor.checked=partner
      delete item.dataset.excluded
      heading.querySelector('summary').removeAttribute('tabindex')
    })
    for(const button of [form.accept,form.reject,form.save]) button.textContent=labels.get(button)
    form=null
  }

  function render(moveFocus=false) {
    const modal=root?.querySelector('.cf_modal')
    const footer=modal?.querySelector('.cf_consent-buttons')
    const [accept,reject,save]=['accept','reject','save'].map(name=>footer?.querySelector(':scope > button.cf_button--'+name))
    const body=modal?.querySelector('#cf_modal_body')
    const list=body?.querySelector('ul')
    const items=Array.from(list?.children||[])
    const vendors=Array.from(modal?.querySelectorAll('input[data-vendor-id]')||[])

    const rows=providers.map(([id,name],i)=>{
      const item=items[i],heading=item?.querySelector('label > details')
      const field=item?.querySelector('input[type=checkbox]')
      const vendor=vendors.find(input=>input.dataset.vendorId==='nonTcf-'+name)
      const url=vendor?.closest('li')?.querySelector('a[href^="https:"]')?.href
      return {item,heading,field,vendor,url,valid:field?.dataset.purposeId===id&&item.querySelectorAll('input').length===1&&
        item.classList.contains('cf_consent-element')&&heading?.querySelector('summary')&&url}
    })
    matching=items.length===rows.length&&vendors.length===rows.length&&rows.every(r=>r.valid)&&
      [accept,reject,save].every(button=>button&&!button.childElementCount)
    if(!matching) {
      restore()
      editing=pending=null
      if(frame.dataset.step) setStep(modal)
      return
    }

    // Only the known one-to-one purpose and partner pairs can use the illustrated summary.
    if(!form||rows.length!==form.rows.length||rows.some(({field,vendor},i)=>field!==form.rows[i].field||vendor!==form.rows[i].vendor)) {
      restore()
      editing=pending=null
      const original=rows.map(({field,vendor})=>[field.checked,vendor.checked])
      form={original}
      if(manage) pending=renewing()?
        original.map((choice,i)=>keepPurpose(providers[i][0])?choice:[false,false]):original
      manage=false
    }
    Object.assign(form,{modal,rows,accept,reject,save})
    if(!root.querySelector('[data-ftd-consent-style]')) root.append(doc.getElementById('houseStyle').content.cloneNode(true))
    if(!body.querySelector('.memo')) {
      const memo=art.querySelector('.memo').cloneNode(true)
      memo.querySelector('strong').textContent=tr('An die Direktion')
      memo.querySelector('span').textContent=tr('Hauspost')
      list.before(memo)
      body.append(el('p','ftd-scope'))
      modal.style.setProperty('--on',JSON.stringify(tr('Ein')))
      modal.style.setProperty('--off',JSON.stringify(tr('Aus')))
    }

    const draft=editing||pending
    const step=editing?'details':'summary'
    translate(body.querySelector('.cf_consent-intro'),consentCopy.consentModalIntroHTMLWithTranslations)
    rows.forEach(({item,heading,field,vendor},i)=>{
      const copy=consentCopy.purposesWithTranslations[providers[i][0]]
      const summary=heading.querySelector('summary')
      translate(summary.querySelector('.ftd-purpose')||summary,copy.name)
      // The hosted CMP can still serve the old coupled wording during deployment.
      const description=heading.querySelector('p')
      if(description&&!description.childElementCount&&providers[i][0]===crossIndie?.purpose) {
        const text=copy.description[locale()]
        if(description.textContent!==text) description.textContent=text
      } else translate(description,copy.description)
      decorate(rows[i],i)
      summary.tabIndex=-1
      heading.open=!!editing
      item.toggleAttribute('data-excluded',!!pending&&!pending[i][0])
      const [enabled,partner]=(draft||form.original)[i]
      field.checked=enabled
      vendor.checked=partner
    })

    const button=(name,label,action)=>{
      let key=footer.querySelector('.'+name)
      if(!key) {
        key=el('button',name)
        key.type='button'
        key.dataset.intent='view'
      }
      if(key.textContent!==label) key.textContent=label
      key.onclick=action
      return key
    }
    const choose=button('ftd-settings',tr('Einzeln auswählen'),()=>{
      editing=(pending||(renewing()?rows.map(()=>[false,false]):form.original)).slice()
      render(true)
    })
    const stage=button('ftd-stage',tr('Auswahl übernehmen'),()=>{
      pending=editing
      editing=null
      render(true)
    })
    for(const [key,label,primary] of [
      [reject,'Nur notwendige',false],
      [accept,'Alle akzeptieren',true],
      [save,'Auswahl akzeptieren',true],
    ]) {
      if(!labels.has(key)) labels.set(key,key.textContent)
      if(key.textContent!==tr(label)) key.textContent=tr(label)
      key.dataset.intent=primary?'accept':'decline'
      key.classList.toggle('primary-action',primary)
    }
    const keys=[reject,choose,accept,save,stage]
    if(keys.some((key,i)=>footer.children[i]!==key)) footer.prepend(...keys)

    const scope=body.querySelector('.ftd-scope')
    const note=tr(pending?'„Auswahl akzeptieren“ bestätigt deine Auswahl.':'„Alle akzeptieren“ gilt für alle Zwecke.')
    if(scope.textContent!==note) scope.textContent=note
    modal.toggleAttribute('data-selection',!!pending)
    if(frame.dataset.step!==step) setStep(modal,step)
    if(moveFocus===true) {
      body.scrollTop=0
      const first=editing?rows[0].field:choose
      first.focus({preventScroll:true})
    }
  }

  function cancel() {
    if(!editing) return false
    editing=null
    render(true)
    return true
  }

  // The provider may replace its list or a row while the modal stays open.
  const observer=new MutationObserver(render)
  function opened() {
    observer.disconnect()
    matching=false
    root=doc.querySelector('.cf_modal_container')?.shadowRoot
    if(!root) return
    if(!listening.has(root)) {
      listening.add(root)
      root.addEventListener('change',({target})=>{
        const i=form?.rows.findIndex(({field})=>field===target)
        if(!editing||i==null||i<0) return
        editing[i]=[target.checked,target.checked]
        form.rows[i].vendor.checked=target.checked
        speak('details',i)
      })
    }
    render()
    const modal=root.querySelector('.cf_modal')
    if(modal) observer.observe(modal,{childList:true,subtree:true})
  }
  doc.addEventListener('zarazConsentModalOpened',opened)
  doc.addEventListener('zarazConsentModalClosed',()=>{
    observer.disconnect()
    delete frame.dataset.step
    delete frame.dataset.omitted
    form=editing=pending=root=null
    manage=false
  })
  return {cancel,restore,matches:()=>matching,manage:()=>{manage=true}}
}

// The CMP keeps its own document so its native controls work above every modal game window.
function connectConsent(frame,options) {
  const {locale,show,finish,back,settings,ads}=options
  const child=frame.contentWindow,doc=child.document
  const web=webAnalyticsConsent()
  const scopeKey='factory-consent-scope'
  const reviewKey='factory-consent-review'
  const purposes=Object.keys(consentCopy.purposesWithTranslations).sort().join(',')
  let api,configured=false,listening=false,channel,stale=false,decided=false,banner=false,reviewed=false,asked=false
  let review={},deferred=false,cachedChoice
  try {
    const savedScope=localStorage.getItem(scopeKey)
    review=JSON.parse(localStorage.getItem(reviewKey)||'{}')||{}
    reviewed=savedScope===consentScope
    deferred=review.deferred===consentScope
    if(!review.purposes&&(!savedScope||savedScope==='c6151dcdd0c6687f')) {
      review.purposes=legacyPurposes
    }
  }
  catch { /* Without browser storage the decision applies to this page only. */ }
  const layout=consentLayout(frame,options,()=>!reviewed,keepPurpose)

  function showRequest() {
    asked=true
    show(!reviewed&&!deferred&&cachedChoice?keepPreviousChoices:undefined)
  }

  function rememberReview() {
    try { localStorage.setItem(reviewKey,JSON.stringify(review)) }
    catch { /* Without browser storage this review applies to this page only. */ }
  }

  function keepPreviousChoices() {
    deferred=true
    review.deferred=consentScope
    rememberReview()
    layout.restore()
    if(api.modal) api.modal=false
    consent(cachedChoice,true)
  }

  // Withdrawals in another tab invalidate cached signals. A message can never grant permission.
  function stop() {
    decided=banner=false
    web(false)
    ads(false,false)
  }
  try {
    channel=new BroadcastChannel('factory-zaraz-v1')
    channel.onmessage=()=>{
      stale=true
      stop()
    }
  } catch { /* Some private contexts do not support BroadcastChannel. */ }

  // The CMP stores ftdGame1 for a future release. No gameplay data is collected here.
  function keepPurpose(id) {
    return !!(deferred&&consentPurposes[id]&&review.purposes?.[id]===consentPurposes[id])
  }

  function granted(id) {
    return !!((reviewed||keepPurpose(id))&&api?.getAll()?.[id]===true&&api.get(id)===true)
  }

  function current(provider) {
    try { return !!(provider&&frame.isConnected&&decided&&!stale&&granted(provider.purpose)) }
    catch { return false }
  }

  const currentAdConsent=()=>banner&&current(newspaperAd)
  const currentExchangeConsent=()=>current(crossIndie)

  function applyChoices() {
    if(!frame.isConnected||!decided||stale) return
    try {
      web(granted('ftdWeb1'))
      ads(currentAdConsent(),currentExchangeConsent())
    } catch { stop() }
  }

  // The InMobi bidder additionally needs a disclosed vendor and explicit publisher and vendor purposes.
  function consent(tc,ok) {
    if(!frame.isConnected||!configured) return
    if(ok&&tc?.eventStatus==='cmpuishown') return showRequest()
    const saved=ok&&tc?.cmpStatus==='loaded'&&tc.cmpId===433&&tc.gdprApplies===true&&
      ['tcloaded','useractioncomplete'].includes(tc.eventStatus)&&typeof tc.tcString==='string'&&tc.tcString.length>0
    if(!saved) return stop()
    const changed=tc.eventStatus==='useractioncomplete'
    if(changed) {
      if(!asked&&!reviewed) return
      if(!reviewed&&!layout.matches()) {
        stop()
        return finish()
      }
      reviewed=true
      deferred=false
      review={purposes:consentPurposes}
      rememberReview()
      try { localStorage.setItem(scopeKey,consentScope) }
      catch { /* The CMP still controls the current page. */ }
      stale=false
      channel?.postMessage('changed')
    }
    if(!reviewed&&!deferred) {
      cachedChoice=tc
      if(!api.modal) api.modal=true
      showRequest()
      return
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
      // Do not show the old list or apply its choices while the provider deploys a new configuration.
      configured=Object.keys(api.purposes||{}).sort().join(',')===purposes
      if(!configured) {
        if(api.modal) api.modal=false
        finish()
        return
      }
      child.zaraz.set?.('__zarazConsentLanguage',locale())
      settings(()=>{
        child.zaraz.set?.('__zarazConsentLanguage',locale())
        layout.manage()
        api.modal=true
        show()
      },()=>{
        if(!api.modal) return
        layout.restore()
        api.modal=false
      })
      if(api.modal) showRequest()
    }

    // Forward Prebid's TCF calls to the actual CMP, without constructing or storing a TC string.
    if(!configured||listening||typeof child.__tcfapi!=='function'||window.__tcfapi) return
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
    if(configured) showRequest()
  })
  doc.addEventListener('zarazConsentChoicesUpdated',()=>{
    ready()
    applyChoices()
    if(decided&&!api?.modal) finish()
  })

  // No automatic Cloudflare injection. The frame and the privacy notice do nothing when visited directly.
  const script=doc.createElement('script')
  script.src='/cdn-cgi/zaraz/i.js'
  script.referrerPolicy='origin'
  script.onload=ready
  script.onerror=finish
  doc.head.append(script)
  return {current:currentAdConsent,exchange:currentExchangeConsent,cancel:layout.cancel}
}
