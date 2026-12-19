'use strict'

// Only the public game loads Choice. The explicit preview always uses local artwork.
;(()=>{
  const preview=new URLSearchParams(location.search).get('paper')==='preview'
  const hosted=location.origin==='https://playftd.com'&&window===window.top
  if(hosted) {
    document.getElementById('imprintTitle').textContent='Impressum & Datenschutz'
    document.getElementById('privacy').hidden=false
  }
  if(window!==window.top||(!preview&&!hosted)) return
  const requested=new WeakSet()
  let allowed=false,nextRequest=0,prebid
  let pendingStart,loadTimer

  // A slow or blocked script must never lock the player out. A visible decision has no time limit.
  function continuePlay() {
    if(!pendingStart||document.getElementById('privacyDialog')?.open) return
    clearTimeout(loadTimer)
    const start=pendingStart
    pendingStart=null
    delete globalThis.beforePlay
    games.inert=false
    games.removeAttribute('aria-busy')
    start()
  }

  // Keep Hilde outside the consent form. The provider owns every word and control inside it.
  function introduceChoice(dialog,ui) {
    const [face,line]=privacyRemarks[Math.floor(Math.random()*privacyRemarks.length)]
    const note=document.createElement('aside')
    note.className='privacy-note'
    note.innerHTML=hildePortrait(face)+'<div><b></b><span></span></div>'
    note.querySelector('b').textContent=tr('Hilde Band')+' · '+tr('Vorschriften')
    note.querySelector('div span').textContent=tr(privacyIntro)+' '+tr(line)
    dialog.append(note)

    // Drop the aside before it could cover even a single line of the actual choice.
    const fit=new ResizeObserver(()=>{
      const box=ui.getBoundingClientRect()
      const beside=box.left>=note.offsetWidth+20
      note.classList.toggle('beside',beside)
      const top=beside?box.top+(box.height-note.offsetHeight)/2:box.top-note.offsetHeight-10
      note.style.left=(beside?box.left-note.offsetWidth-12:(dialog.clientWidth-note.offsetWidth)/2)+'px'
      note.style.top=top+'px'
      note.style.visibility=top>=4?'visible':'hidden'
    })
    for(const element of [dialog,ui,note]) fit.observe(element)
    dialog.addEventListener('close',()=>{
      fit.disconnect()
      note.remove()
    },{once:true})
  }

  // Native game dialogs make every ordinary overlay inert. Lift only the visible Choice UI above them.
  function watchChoice() {
    const container=document.getElementById('qc-cmp2-container')
    if(!container) return
    waiting.disconnect()
    const dialog=document.createElement('dialog')
    dialog.id='privacyDialog'
    dialog.oncancel=event=>event.preventDefault()
    const sync=()=>{
      const main=container.querySelector('#qc-cmp2-main')
      const ui=main?.querySelector('[role=dialog]')
      if(ui) {
        if(dialog.open) return
        container.append(dialog)
        dialog.append(main)
        dialog.showModal()
        if(pendingStart) introduceChoice(dialog,ui)
      } else if(dialog.open) {
        dialog.close()
        if(main) container.append(main)
        dialog.remove()
        continuePlay()
      }
    }
    new MutationObserver(sync).observe(container,{childList:true,subtree:true})
    sync()
  }

  // Never interpret an old game preference, lack of coverage or a legitimate interest as consent.
  function consentChanged(tc,success) {
    const ready=success&&tc?.cmpStatus==='loaded'&&tc.gdprApplies===true
    const settings=document.getElementById('privacySettings')
    settings.hidden=!ready
    settings.onclick=()=>window.__tcfapi('displayConsentUi',2,()=>{})
    const decided=ready&&['tcloaded','useractioncomplete'].includes(tc.eventStatus)
    const granted=!!(decided&&tc.tcString&&
      tc.vendor?.consents?.[333]===true&&[1,2,7].every(id=>
        tc.purpose?.consents?.[id]===true&&tc.publisher?.consents?.[id]===true))
    if(decided||!success||tc?.cmpStatus==='error'||tc?.gdprApplies===false) continuePlay()
    if(granted===allowed) return
    allowed=granted
    const win=document.getElementById('win-paper')
    if(!win) return
    if(!allowed) win.querySelectorAll('ftd-banner').forEach(slot=>slot.collapse())
    refreshPanel(win)
  }

  // Only install the provider's queues and request its script when a company starts or resumes.
  const waiting=new MutationObserver(watchChoice)
  function loadChoice() {
    waiting.observe(document.body,{childList:true})
    try {
      installChoice(continuePlay)
      window.__tcfapi('addEventListener',2,consentChanged)
    } catch {
      continuePlay()
    }
  }
  if(!preview) queueMicrotask(()=>{
    // Same-tab resumes have already selected a company. Re-read consent without delaying restoration.
    if(gameId) return loadChoice()
    globalThis.beforePlay=start=>{
      if(pendingStart) return
      pendingStart=start
      games.inert=true
      games.setAttribute('aria-busy','true')
      loadTimer=setTimeout(continuePlay,3500)
      loadChoice()
    }
  })
  if(!window.customElements||!window.IntersectionObserver) return

  // Load a pinned build only for a visible, consented placement. Prebid verifies the individual chunks.
  function loadAuction() {
    return new Promise((resolve,reject)=>{
      const pb=window.pbjs={que:[]}
      const script=document.createElement('script')
      script.src='https://cdn.jsdelivr.net/npm/prebid.js@11.60.0/dist/bundle.js?modules=inmobiBidAdapter,consentManagementTcf,tcfControl,safeRendering'
      script.integrity='sha384-7x9WqU8JbJ0MvzpUFNGxrHJCmeK8UItUQfYMjzxWIL7kzEC5J9GZrmPwsckhuU7Z'
      script.crossOrigin='anonymous'
      script.referrerPolicy='origin'
      script.onerror=reject
      pb.que.push(()=>{
        pb.setConfig({
          deviceAccess:false,userSync:{syncEnabled:false},pageUrl:location.origin+'/',
          consentManagement:{gdpr:{cmpApi:'iab',timeout:1500,defaultGdprScope:true}},
          safeRendering:{exclusive:true}
        })
        resolve(pb)
      })
      document.head.append(script)
    })
  }

  // CSS exposes only the placement that fits. No space is sold in the archive or an automatic edition.
  globalThis.paperSupport=(win,issue,ordinary)=>{
    if(!ordinary||win.classList.contains('automatic-window')) return
    if(!preview&&(!allowed||win.sponsorIssue!==issue&&unavailable(issue))) return
    win.sponsorIssue=issue
    const slot=position=>'<ftd-banner class="'+position+'" data-issue="'+issue.month+'"></ftd-banner>'
    return {inline:slot('paper-inline'),column:slot('paper-column')}
  }

  function unavailable(issue) {
    return requested.has(issue)||performance.now()<nextRequest
  }

  // Wait for the reader to reach the placement. Scrolling, redraws and focus changes never refresh it.
  customElements.define('ftd-banner',class extends HTMLElement {
    connectedCallback() {
      if(this.hidden) return
      this.observer=new IntersectionObserver(entries=>{
        this.visible=entries.at(-1).intersectionRatio>=.5
        this.show()
      },{threshold:.5})
      this.observer.observe(this)
      this.resume=()=>this.show()
      document.addEventListener('visibilitychange',this.resume)
    }

    readable() {
      return (preview||allowed)&&this.visible&&this.isConnected&&!this.hidden&&!document.hidden&&
        this.clientWidth>=this.width&&!document.querySelector('dialog[open]')&&
        this.closest('#win-paper:last-child:not(.automatic-window,.stowed)')?.sponsorIssue===this.issue
    }

    show() {
      if(this.firstChild) return
      const mobile=this.classList.contains('paper-inline')
      this.width=mobile?320:300
      this.height=mobile?100:250
      this.issue=this.closest('#win-paper')?.sponsorIssue
      if(!this.issue||!this.readable()) return
      if(!preview&&unavailable(this.issue)) return this.collapse()
      this.append(document.createElement('small'))
      if(preview) {
        const frame=document.createElement('iframe')
        frame.width=this.width
        frame.height=this.height
        frame.sandbox=''
        frame.src='press-preview.html'
        this.append(frame)
        this.refreshLabel()
        return
      }

      // Never reuse a pending response after navigating, changing permission or closing the paper.
      requested.add(this.issue)
      nextRequest=performance.now()+90000
      this.timeout=setTimeout(()=>this.collapse(),10000)
      this.auction().catch(()=>this.collapse())
    }

    async auction() {
      const pb=await (prebid??=loadAuction())
      if(!this.readable()) return this.collapse()
      const element=document.createElement('div')
      const code=element.id='newspaper'
      this.append(element)
      const unit={code,element,mediaTypes:{banner:{sizes:[[this.width,this.height]]}},
        bids:[{bidder:'inmobi',params:{plc:'10000935789'}}]}
      const {bids}=await pb.requestBids({adUnits:[unit],timeout:2200})
      const bid=bids[code]?.bids[0]
      if(!this.readable()||bid?.bidderCode!=='inmobi'||bid.width!==this.width||bid.height!==this.height) return this.collapse()

      // Safe rendering keeps the creative in a separate, opaque-origin iframe.
      const failed=result=>{if(result.adId===bid.adId) this.collapse()}
      pb.onEvent('adRenderFailed',failed)
      this.detach=()=>pb.offEvent('adRenderFailed',failed)
      pb.renderBid(bid)
      const frame=element.querySelector('iframe')
      if(!frame) return this.collapse()
      frame.width=this.width
      frame.height=this.height
      this.refreshLabel()
      clearTimeout(this.timeout)
    }

    // The label belongs to the newspaper. Never rewrite a provider's document during translation.
    refreshLabel() {
      const frame=this.querySelector('iframe')
      if(frame) this.firstChild.textContent=frame.title=tr(preview?'Musteranzeige':'Werbung')
    }

    // Reparenting a window destroys the iframe's browsing context too.
    disconnectedCallback() {
      this.collapse(this.hasChildNodes())
    }

    collapse(hide=true) {
      if(hide) this.hidden=true
      this.replaceChildren()
      clearTimeout(this.timeout)
      this.detach?.()
      this.observer?.disconnect()
      document.removeEventListener('visibilitychange',this.resume)
    }
  })
})()
