'use strict'

// Only the public game loads Choice. The explicit preview always uses local artwork.
;(()=>{
  const preview=new URLSearchParams(location.search).get('paper')==='preview'
  const hosted=location.origin==='https://playftd.com'
  if(window!==window.top||(!hosted&&!preview)) return
  const steps=[]
  if(hosted) {
    document.getElementById('imprintTitle').textContent='Impressum & Datenschutz'
    document.querySelector('#imprint .deed').insertAdjacentHTML('beforeend',`
      <section id="privacy">
        <a id="privacyLink" href="/privacy.html" target="_blank" rel="noopener" referrerpolicy="origin">Datenschutzerklärung</a>
        <p>Webstatistik von Cloudflare und Zeitungswerbung von InMobi brauchen jeweils deine Zustimmung. Du kannst ohne beides spielen.</p>
        <button type="button" id="privacySettings" data-intent="view" aria-haspopup="dialog" hidden>Datenschutzeinstellungen</button>
      </section>`)
    document.getElementById('showImprint').addEventListener('click',()=>{
      document.getElementById('privacyLink').hash=language
    })
    installNotice()
    window.addEventListener('popstate',()=>steps.pop()?.finish())

    // InMobi treats Escape as a submitted choice. Our two window keys only navigate.
    window.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||!steps.length) return
      event.preventDefault()
      event.stopPropagation()
      if(!event.repeat) steps.at(-1).back()
    },true)
  }
  const requested=new WeakMap()
  let allowed=false,nextRequest=0,prebid
  let pendingStart,loadTimer,returnToMenu

  // Back, Escape and the red key all remove just the top sheet, including a notice above Choice.
  function backStep(dialog,finish) {
    const step={finish}
    try {
      if(history.state?.factoryDialog!==dialog.id) history.pushState({...history.state,factoryDialog:dialog.id},'')
      step.recorded=true
    } catch { /* The red key still works if browser history is unavailable. */ }
    steps.push(step)
    step.back=()=>{
      if(steps.at(-1)!==step||step.leaving) return
      if(!step.recorded) return steps.pop().finish()
      step.leaving=true
      history.back()
    }
    dialog.oncancel=event=>{
      event.preventDefault()
      step.back()
    }
    return step.back
  }

  // Register with the game's other draggable dialogs before the desk starts. Only fetch the notice on demand.
  function installNotice() {
    const dialog=document.createElement('dialog')
    dialog.id='privacyNotice'
    dialog.innerHTML='<section><div class="title"><strong tabindex="-1" autofocus>Factory Tycoon Deluxe</strong><select></select><button type="button">×</button></div></section>'
    const sheet=dialog.querySelector('section')
    const picker=dialog.querySelector('select'),close=dialog.querySelector('button')
    document.body.append(dialog)
    document.addEventListener('click',event=>{
      if(event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey) return
      const link=event.target.closest('#privacyLink,#privacyDialog a[href]')
      if(!link||link.origin!==location.origin||link.pathname!=='/privacy.html') return
      event.preventDefault()
      if(dialog.open) return

      // Keep the new window in the active focus trap, even when it is on the browser's modal layer.
      const owner=link.closest('[role=dialog]')||document.body
      owner.append(dialog)
      const note=privacyNote('listen')
      dialog.prepend(note)
      const frame=document.createElement('iframe')
      frame.title=tr('Datenschutzerklärung')
      dialog.setAttribute('aria-label',frame.title)
      close.setAttribute('aria-label',tr('Schließen'))
      picker.setAttribute('aria-label',tr('Sprache'))
      picker.replaceChildren(...Array.from($('#language').options).slice(1).map(o=>o.cloneNode(true)))
      picker.value=language
      picker.onchange=()=>frame.contentWindow.location.replace('/privacy.html#'+picker.value)
      close.onclick=backStep(dialog,()=>{
        dialog.close()
        fit.disconnect()
        note.remove()
        frame.remove()
        document.body.append(dialog)
        link.focus({preventScroll:true})
      })

      // Reuse the published summary in the selected language. Only move it out of the text on wide screens.
      const fit=new ResizeObserver(()=>frame.contentDocument?.body?.classList.toggle('beside',!!note.offsetWidth))
      frame.onload=()=>{
        const doc=frame.contentDocument
        if(!doc?.querySelector('article')) return
        const style=doc.createElement('style')
        style.textContent=':root,body,main{background:#fff3d4;padding:0;border:0;box-shadow:none} header,.home,.beside .summary{display:none}'
        doc.head.append(style)
        const summary=()=>{
          const article=doc.getElementById(picker.value)
          note.lang=article.lang
          note.querySelector('b').textContent=article.querySelector('.summary strong').textContent
          note.querySelector('b + span').textContent=article.querySelector('.summary p').textContent
        }
        summary()
        fit.observe(note)
        frame.contentWindow.addEventListener('hashchange',summary)
        for(const a of doc.querySelectorAll('.links a')) {
          a.target='_blank'
          a.rel='noopener noreferrer'
        }
        doc.addEventListener('keydown',e=>{
          if(e.key==='Escape') {
            e.preventDefault()
            close.click()
          }
        })
      }
      frame.src='/privacy.html#'+language
      sheet.append(frame)
      dialog.showModal()
    },true)
  }

  function privacyNote(face) {
    const note=document.createElement('aside')
    note.className='privacy-note'
    note.innerHTML=hildePortrait(face)+'<div><b></b><span></span></div>'
    return note
  }

  function releaseMenu() {
    clearTimeout(loadTimer)
    const request=pendingStart
    pendingStart=null
    games.inert=false
    games.removeAttribute('aria-busy')
    return request
  }

  // A slow or blocked script must never lock the player out. A visible decision has no time limit.
  function continuePlay() {
    if(!pendingStart||returnToMenu||document.getElementById('privacyDialog')?.open) return
    delete globalThis.beforePlay
    releaseMenu().start()
  }

  // Undo the temporary Back step before selecting a save, which writes history.state.
  function introduceChoice(dialog,ui) {
    clearTimeout(loadTimer)
    const [face,line]=pendingStart?privacyRemarks[Math.floor(Math.random()*privacyRemarks.length)]:['brow',privacyReview]
    const note=privacyNote(face)
    note.querySelector('b').textContent=tr('Hilde Band')+' · '+tr('Vorschriften')
    note.querySelector('b + span').textContent=(pendingStart?tr(privacyIntro)+' ':'')+tr(line)
    dialog.append(note)

    // Reopened settings already have a close key supplied by Choice.
    if(pendingStart) {
      const close=document.createElement('button')
      close.id='privacyBack'
      close.type='button'
      close.textContent='×'
      close.title=tr('Zurück zum Spielmenü')
      close.setAttribute('aria-label',close.title)
      ui.append(close)
      close.onclick=returnToMenu=backStep(dialog,()=>{
        returnToMenu=null
        if(!dialog.open) return continuePlay()

        // The unanswered CMP traps document clicks even when hidden. Unload it without submitting a vote.
        const {button}=releaseMenu()
        history.replaceState({factoryMenu:{game:button.dataset.game,splash:games.classList.contains('splash')}},'')
        location.reload()
      })
    }

    // Drop the aside before it could cover even a single line of the actual choice.
    let offset
    function place() {
      let box=ui.getBoundingClientRect()

      // Leave untouched screens centred by Choice as it switches layouts or finishes a resize.
      if(offset) {
        offset.x+=Math.max(0,Math.min(innerWidth-box.width,box.left))-box.left
        offset.y+=Math.max(0,Math.min(innerHeight-box.height,box.top))-box.top
        ui.style.translate=offset.x+'px '+offset.y+'px'
        box=ui.getBoundingClientRect()
      }
      const beside=box.left>=note.offsetWidth+20
      note.classList.toggle('beside',beside)
      const noteTop=beside?box.top+(box.height-note.offsetHeight)/2:box.top-note.offsetHeight-10
      note.style.left=(beside?box.left-note.offsetWidth-12:(dialog.clientWidth-note.offsetWidth)/2)+'px'
      note.style.top=noteTop+'px'
      note.style.visibility=noteTop>=4&&noteTop+note.offsetHeight<=innerHeight?'visible':'hidden'
    }
    const fit=new ResizeObserver(place)
    for(const element of [dialog,ui,note]) fit.observe(element)
    dialog.addEventListener('close',()=>{
      fit.disconnect()
      note.remove()
    },{once:true})

    // Like the game titles, keep a drag from starting a native fling that absorbs the next tap.
    const handle=target=>!target.closest('button,a,input,select')&&
      target.closest('.qc-cmp2-publisher-logo-container > div:has(.span-heading)')
    dialog.ontouchstart=e=>{
      if(e.cancelable&&handle(e.target)) e.preventDefault()
    }
    dialog.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0) return
      const bar=handle(e.target)
      if(!bar) return
      e.preventDefault()
      const {x,y}=offset||{x:0,y:0}
      trackTitleDrag(bar,e,(dx,dy)=>{
        offset={x:x+dx,y:y+dy}
        ui.style.translate=offset.x+'px '+offset.y+'px'
        place()
      })
    }
  }

  // Native game dialogs make every ordinary overlay inert. Lift only the visible Choice UI above them.
  function watchChoice() {
    const container=document.getElementById('qc-cmp2-container')
    if(!container) return
    waiting.disconnect()
    const dialog=document.createElement('dialog')
    dialog.id='privacyDialog'
    const sync=()=>{
      const main=container.querySelector('#qc-cmp2-main')
      const ui=main?.querySelector('[role=dialog]')
      if(ui) {
        if(dialog.open) return
        container.append(dialog)
        dialog.append(main)
        dialog.showModal()
        introduceChoice(dialog,ui)
      } else if(dialog.isConnected) {
        dialog.close()
        if(main) container.append(main)
        dialog.remove()
        if(returnToMenu) returnToMenu()
        else if(pendingStart) continuePlay()
        else delete globalThis.beforePlay
      }
    }
    new MutationObserver(sync).observe(container,{childList:true,subtree:true})
    sync()
  }

  // Both integrations use the same dialog, but neither can grant permission for the other.
  const servicesUrl=document.currentScript.dataset.services
  let services,analytics
  function consentChanged(tc,success) {
    const ready=success&&tc?.cmpStatus==='loaded'&&tc.gdprApplies===true
    const settings=document.getElementById('privacySettings')
    settings.hidden=!ready
    settings.onclick=()=>window.__tcfapi('displayConsentUi',2,()=>{})
    const decided=ready&&['tcloaded','useractioncomplete'].includes(tc.eventStatus)
    analytics?.(tc,decided)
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
  async function loadChoice() {
    try {
      // Only a start on the public domain can load the provider code. A slow download may outlive the menu.
      const request=pendingStart
      services=await import(new URL(servicesUrl,document.baseURI))
      if(request!==pendingStart) return
      analytics=services.webAnalyticsConsent()
      waiting.observe(document.body,{childList:true})
      services.installChoice(continuePlay)
      window.__tcfapi('addEventListener',2,consentChanged)
    } catch {
      continuePlay()
    }
  }
  if(hosted&&!preview) queueMicrotask(()=>{
    // Same-tab resumes have already selected a company. Re-read consent without delaying restoration.
    if(gameId) return loadChoice()
    const menu=history.state?.factoryMenu
    if(menu) {
      history.replaceState(null,'')
      const trigger=menu.game?$('#gameList button[data-game="'+CSS.escape(menu.game)+'"]'):$('#newCompany')
      trigger?.focus()
    }
    globalThis.beforePlay=(button,start)=>{
      if(pendingStart) return
      pendingStart={button,start}
      games.inert=true
      games.setAttribute('aria-busy','true')
      loadTimer=setTimeout(continuePlay,3500)
      loadChoice()
    }
  })
  if(!window.customElements||!window.IntersectionObserver) return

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

  // Keep one short result per issue in this tab. Never copy bid payloads, identifiers or consent strings.
  globalThis.paperAdReport=s=>{
    const issue=s.news.find(n=>requested.has(n))
    return issue?'Zeitungswerbung · '+dateAt(issue.month)+' · '+requested.get(issue):''
  }

  // Prebid may also emit noBid after a network error. Prefer the specific event for this auction.
  function missingBid(pb,{auctionId,timedOut}) {
    const events=pb.getEvents().filter(({args})=>auctionId&&(args?.bidderRequest?.auctionId||args?.auctionId)===auctionId)
    const error=events.find(e=>e.eventType==='bidderError')?.args.error
    if(timedOut||error?.timedOut) return 'Zeitlimit für Gebote erreicht'
    if(error) return Number.isInteger(error.status)&&error.status>0?'HTTP '+error.status:'Verbindungsfehler'
    if(events.some(e=>e.eventType==='bidRejected')) return 'Prebid hat das Gebot verworfen'
    if(!events.some(e=>e.eventType==='bidRequested')) return 'Keine Gebotsanfrage gestartet'
    return 'Kein Gebot'
  }

  // Old issues have no reserved banner. Keep a second local advertiser distinct from the printed one.
  function houseAdvert(issue) {
    let copy=issue.houseAd
    if(!copy) {
      const printed=printedAdvert(issue)
      const ads=newspaperAds.filter(text=>text.includes(' • ')&&text!==printed)
      copy=ads[issue.month%ads.length]
    }
    const text=tr(copy)
    return text.includes(' • ')?text.split(' • '):[tr('Kleinanzeigen'),text]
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
      this.record('Anfrage läuft')
      this.refreshLabel()
      nextRequest=performance.now()+90000
      this.timeout=setTimeout(()=>this.fallback('Ladezeit überschritten'),10000)
      this.auction().catch(()=>this.fallback('Gebotsanfrage fehlgeschlagen'))
    }

    async auction() {
      const pb=await (prebid??=services.loadAuction()).catch(()=>null)
      if(!this.timeout) return
      if(!pb) return this.fallback('Prebid konnte nicht geladen werden')
      if(!this.readable()) return this.fallback('Anzeigenplatz nicht mehr sichtbar')
      const element=document.createElement('div')
      const code=element.id='newspaper'
      this.append(element)
      const unit={code,element,mediaTypes:{banner:{sizes:[[this.width,this.height]]}},
        bids:[{bidder:'inmobi',params:{plc:'10000935789'}}]}
      const result=await pb.requestBids({adUnits:[unit],timeout:2200})
      if(!this.timeout) return
      const bids=result.bids[code]?.bids
      if(!bids?.length) return this.fallback(missingBid(pb,result))
      const bid=bids.find(b=>b.bidderCode==='inmobi'&&b.width===this.width&&b.height===this.height)
      if(!bid) return this.fallback('Kein Gebot im passenden Format')
      if(!this.readable()) return this.fallback('Anzeigenplatz nicht mehr sichtbar')

      // Safe rendering keeps the creative in a separate, opaque-origin iframe.
      const failed=event=>{
        if((event.adId||event.bid?.adId)===bid.adId) this.fallback('Darstellung fehlgeschlagen')
      }
      pb.onEvent('adRenderFailed',failed)
      this.detach=()=>pb.offEvent('adRenderFailed',failed)
      try { pb.renderBid(bid) }
      catch { return this.fallback('Darstellung fehlgeschlagen') }
      const frame=element.querySelector('iframe')
      if(!this.timeout||!frame) return this.fallback('Darstellung fehlgeschlagen')
      frame.width=this.width
      frame.height=this.height
      this.querySelector('.house-ad').remove()
      this.refreshLabel()
      clearTimeout(this.timeout)
      this.timeout=null
      this.record('Banner eingeblendet')
    }

    record(result) {
      requested.set(this.issue,'InMobi · '+this.width+' × '+this.height+' · '+result)
    }

    fallback(reason) {
      if(!this.timeout&&!this.detach) return
      this.record(reason+' · Eigenanzeige')
      this.stop()
      this.querySelector('#newspaper')?.remove()
      this.refreshLabel()
    }

    // The label belongs to the newspaper. Never rewrite a provider's document during translation.
    refreshLabel() {
      if(!this.firstChild) return
      const frame=this.querySelector('iframe')
      if(frame) {
        this.firstChild.textContent=frame.title=tr(preview?'Musteranzeige':'Werbung')
        return
      }

      // The local print fills the exact same area while bidding and stays if there is no creative.
      this.firstChild.textContent=tr('ANZEIGE')
      let print=this.querySelector('.house-ad')
      if(!print) {
        print=document.createElement('div')
        print.className='house-ad'
        print.innerHTML='<strong></strong><span></span>'
        this.append(print)
      }
      const [name,copy]=houseAdvert(this.issue)
      print.firstChild.textContent=name
      print.lastChild.textContent=copy
    }

    // Reparenting a window destroys the iframe's browsing context too.
    disconnectedCallback() {
      this.collapse(this.hasChildNodes())
    }

    collapse(hide=true) {
      if(hide) this.hidden=true
      if(this.timeout) this.record('Anfrage abgebrochen')
      this.stop()
      this.replaceChildren()
    }

    stop() {
      clearTimeout(this.timeout)
      this.timeout=null
      this.detach?.()
      this.detach=null
      this.observer?.disconnect()
      document.removeEventListener('visibilitychange',this.resume)
    }
  })
})()
