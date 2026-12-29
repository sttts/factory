'use strict'

// Only the public game loads Zaraz. The explicit preview always uses local artwork.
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
        <p>Webstatistik, Spielstatistik und Anzeigen in der Zeitung kannst du einzeln ein- oder ausschalten.</p>
        <button type="button" id="privacySettings" data-intent="view" aria-haspopup="dialog" hidden>Datenschutzeinstellungen</button>
      </section>`)
    document.getElementById('showImprint').addEventListener('click',()=>{
      document.getElementById('privacyLink').hash=language
    })
    installNotice()
    window.addEventListener('popstate',()=>steps.pop()?.finish())

    // Escape and the red key only navigate. Neither submits a choice.
    window.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||!steps.length) return
      event.preventDefault()
      event.stopPropagation()
      if(!event.repeat) steps.at(-1).exit()
    },true)
  }
  const adResults=new WeakMap()
  const archiveAdLimit=5,archiveAdLifetime=120000
  let allowed=false,prebid,auctionBanner,bidRequest,viewSerial=0
  let pendingStart,loadTimer,closeConsent,dismiss,keepConsent,consentLayout,managing=false

  // Back, Escape and the red key all remove just the top sheet, including a notice above consent.
  function backStep(dialog,finish,cancel) {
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
    step.exit=()=>cancel?.()||step.back()
    dialog.oncancel=event=>{
      event.preventDefault()
      step.exit()
    }
    return step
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
      const note=privacyNote('proud')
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
      }).exit

      // Keep the direct page independent. Only the game displays the front-office aside.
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
          note.querySelector('b + span').textContent=article.dataset.hilde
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
    note.querySelector('b + span').setAttribute('aria-live','polite')
    return note
  }

  function speak(step,index) {
    const note=dialog.querySelector('.privacy-note')
    if(!note) return
    const details=step==='details'
    dialog.querySelector('strong').textContent=tr(details?'Einzeln auswählen':'Datenschutz')
    const close=dialog.querySelector('button')
    close.hidden=!!step&&!details&&!pendingStart&&!managing&&!keepConsent
    close.title=tr(details?'Einzelauswahl abbrechen':keepConsent?'Bisherige Auswahl behalten':pendingStart?'Zurück zum Spielmenü':'Schließen')
    close.setAttribute('aria-label',close.title)
    note.querySelector('.hilde-portrait').outerHTML=hildePortrait(details?'brow':'listen')
    let line=privacyIntro
    if(details) line=privacyReplies[index]||privacyOptions
    else if(dialog.querySelector('iframe').hasAttribute('data-omitted')) line=privacyOmitted
    else if(managing) line=privacyManage
    else if(!pendingStart) line=privacyReload
    else if(pendingStart.button.dataset.game) line=privacyResume
    note.querySelector('b + span').textContent=tr(line)
  }

  const {services:servicesUrl,consent:consentUrl}=document.currentScript.dataset
  const dialog=document.createElement('dialog')
  let services
  if(hosted&&!preview) {
    dialog.id='privacyDialog'
    dialog.innerHTML='<section><div class="title"><strong></strong>'+
      '<a href="https://playftd.com/privacy.html" target="_blank" rel="noopener"></a>'+
      '<button type="button" id="privacyBack">×</button></div></section>'
    document.body.append(dialog)
  }

  // Waiting for the service is bounded. An open decision is never timed out.
  function continuePlay() {
    if(!pendingStart||dialog.open) return
    const {start}=pendingStart
    pendingStart=null
    delete globalThis.beforePlay
    clearTimeout(loadTimer)
    games.inert=false
    games.removeAttribute('aria-busy')
    start()
  }

  function showConsent(keep) {
    keepConsent=keep
    if(dialog.open) return speak(dialog.querySelector('iframe').dataset.step)
    clearTimeout(loadTimer)
    const note=privacyNote('listen')
    note.querySelector('b').textContent=tr('Hilde Band')+' · '+tr('Vorzimmer')
    dialog.prepend(note)
    speak(dialog.querySelector('iframe').dataset.step)
    dialog.setAttribute('aria-label',tr('Datenschutzeinstellungen'))
    dialog.querySelector('a').textContent=tr('Datenschutzerklärung')

    // Complete the temporary Back step before changing saves. Closing alone never submits consent.
    let answered=false
    const step=backStep(dialog,()=>{
      dialog.close()

      // On touch, closing a focused frame can restore focus without a top-level focus event.
      if(document.hasFocus()&&!document.hidden&&!focused) {
        focused=true
        requestGame()
      }
      note.remove()
      closeConsent=null
      managing=false
      const keep=keepConsent
      keepConsent=null
      if(answered) return continuePlay()
      if(keep) {
        keep()
        return continuePlay()
      }
      if(!pendingStart) return dismiss?.()
      const {button}=pendingStart
      history.replaceState({factoryMenu:{game:button.dataset.game,splash:games.classList.contains('splash')}},'')
      location.reload()
    },()=>consentLayout?.cancel())
    dialog.querySelector('button').onclick=step.exit
    closeConsent=()=>{
      answered=true
      step.back()
    }
    dialog.showModal()
  }

  function allowAds(paid,recommendations) {
    const changed=allowed!==(paid||recommendations)
    allowed=paid||recommendations
    const win=document.getElementById('win-paper')
    if(!win) return

    // A withdrawn grant invalidates only its own active frame and cached creatives.
    if(!paid) for(const ad of win.sponsorCache?.values()||[]) removeArchivedAd(win,ad)
    for(const slot of win.querySelectorAll('ftd-banner')) {
      if(!allowed) slot.collapse()
      else if(slot.crossIndie?!recommendations:!paid) slot.fallback('Anfrage abgebrochen')
    }
    if(changed) refreshPanel(win)
  }

  async function loadConsent() {
    try {
      const request=pendingStart
      services=await import(new URL(servicesUrl,document.baseURI))
      if(request!==pendingStart) return
      const frame=document.createElement('iframe')
      frame.title=tr('Datenschutzeinstellungen')
      frame.src=consentUrl
      frame.referrerPolicy='no-referrer'
      frame.onload=()=>{
        frame.onload=null
        if(!frame.isConnected) return
        const child=frame.contentWindow
        if(!child.document.head||child.location.pathname!=='/consent.html') return continuePlay()
        child.document.documentElement.lang=document.documentElement.lang
        consentLayout=services.connectConsent(frame,{
          locale:()=>({de:'de-DE',en:'en-US',fr:'fr-FR',it:'it-IT',es:'es-ES',ja:'ja-JP',zh:'zh-CN'})[language],
          show:keep=>{if(request===pendingStart) showConsent(keep)},
          finish:()=>closeConsent?closeConsent():continuePlay(),
          back:()=>steps.at(-1)?.exit(),
          settings(open,close) {
            dismiss=close
            const settings=document.getElementById('privacySettings')
            settings.hidden=false
            settings.onclick=()=>{
              managing=true
              showConsent()
              open()
            }
          },
          ads:allowAds,tr,speak,requests:privacyRequests
        })
      }
      dialog.querySelector('section').append(frame)
    } catch { continuePlay() }
  }
  if(hosted&&!preview) queueMicrotask(()=>{
    // Same-tab resumes have already selected a company. Re-read consent without delaying restoration.
    if(gameId) return loadConsent()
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
      loadTimer=setTimeout(()=>{
        // A late provider must not re-enable a blocked request after startup continued without it.
        dialog.querySelector('iframe')?.remove()
        continuePlay()
      },3500)
      loadConsent()
    }
  })
  if(!window.customElements||!window.IntersectionObserver) return

  // CSS exposes one placement per reading, including when a reader returns to the same issue.
  globalThis.paperSupport=(win,issue,special)=>{
    if(!preview&&!allowed) return
    const edition=special||issue
    if(win.sponsorView?.edition!==edition) {
      for(const slot of win.querySelectorAll?.('ftd-banner')||[]) slot.archiveAd(win)
      const view=win.sponsorView={edition,issue,extra:special?win.extraPage:-1,key:++viewSerial}
      trimAdArchive(win,view)
    }
    const slot=position=>'<ftd-banner class="'+position+'" data-view="'+win.sponsorView.key+'"></ftd-banner>'
    return {inline:slot('paper-inline'),column:slot('paper-column')}
  }

  function removeArchivedAd(win,ad) {
    win.sponsorCache.delete(ad.view.edition)
    clearTimeout(ad.expiry)
    ad.element.remove()
  }

  function compareAdViews(a,b) {
    return a.issue.month-b.issue.month||a.extra-b.extra
  }

  // Keep the closest five previously shown editions on either side of the current issue.
  function trimAdArchive(win,view) {
    if(!win.sponsorCache?.size) return
    const now=performance.now()
    const older=[],newer=[]
    for(const ad of win.sponsorCache.values()) {
      if(ad.until<=now) removeArchivedAd(win,ad)
      else if(compareAdViews(ad.view,view)<0) older.push(ad)
      else if(compareAdViews(ad.view,view)>0) newer.push(ad)
    }
    older.sort((a,b)=>compareAdViews(b.view,a.view))
    newer.sort((a,b)=>compareAdViews(a.view,b.view))
    for(const ad of older.slice(archiveAdLimit).concat(newer.slice(archiveAdLimit))) removeArchivedAd(win,ad)
  }

  // Keep one short result per issue in this tab. Never copy bid payloads, identifiers or consent strings.
  globalThis.paperAdReport=s=>{
    const issue=s.news.find(n=>adResults.has(n))
    return issue?'Zeitungswerbung · '+dateAt(issue.month)+' · '+adResults.get(issue):''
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

  // Older saves can lack a separate ad for this space.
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
      return this.visible&&this.isConnected&&!this.hidden&&!document.hidden&&
        this.clientWidth>=this.width&&!document.querySelector('dialog[open]')&&
        this.closest('#win-paper:last-child:not(.stowed)')?.sponsorView===this.view
    }

    show() {
      if(this.firstChild) return
      const mobile=this.classList.contains('paper-inline')
      this.width=mobile?320:300
      this.height=mobile?100:250
      const view=this.closest('#win-paper')?.sponsorView
      if(!view||String(view.key)!==this.dataset.view) return
      this.view=view
      this.issue=view.issue
      if(!this.readable()||!preview&&(!allowed||!consentLayout)) return
      if(!preview&&view.requested) return this.collapse()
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
      view.requested=true
      if(consentLayout.current()&&this.restoreArchivedAd()) return
      this.refreshLabel()
      if(!consentLayout.current()) return this.exchange()
      this.record('Anfrage läuft')
      this.timeout=setTimeout(()=>this.exchange('Ladezeit überschritten'),10000)
      this.auction().catch(()=>{
        if(this.timeout) this.exchange('Gebotsanfrage fehlgeschlagen')
      })
    }

    async auction() {
      const provider=services.newspaperAd
      // The auction instance may outlive this element. Its guard reads the currently visible attempt.
      const loading=prebid??=services.loadAuction(()=>!!auctionBanner?.timeout&&consentLayout.current()&&auctionBanner.readable())
      const pb=await loading.catch(()=>{
        if(prebid===loading) prebid=null
        return null
      })

      // The bidding guard belongs to one auction at a time, even while the reader turns pages.
      while(bidRequest&&this.timeout) await bidRequest.catch(()=>{})
      if(!this.timeout) return
      if(!pb) return this.exchange('Prebid konnte nicht geladen werden')
      if(!consentLayout.current()||!this.readable()) return this.fallback('Anfrage abgebrochen')
      const element=document.createElement('div')
      const code=element.id='newspaper'
      this.append(element)
      const unit={code,element,mediaTypes:{banner:{sizes:[[this.width,this.height]]}},
        bids:[{bidder:provider.bidder,params:provider.params}]}
      let result
      try {
        auctionBanner=this
        bidRequest=pb.requestBids({adUnits:[unit],timeout:2200})
        result=await bidRequest
      } finally {
        auctionBanner=bidRequest=null
      }
      if(!this.timeout) return
      const bids=result.bids[code]?.bids
      if(!bids?.length) return this.exchange(missingBid(pb,result))
      const bid=bids.find(b=>b.bidderCode===provider.bidder&&b.width===this.width&&b.height===this.height)
      if(!bid) return this.exchange('Kein Gebot im passenden Format')
      if(!consentLayout.current()||!this.readable()) return this.fallback('Anfrage abgebrochen')

      // Safe rendering keeps the creative in a separate, opaque-origin iframe.
      const remaining=bid.ttl && Number.isFinite(bid.responseTimestamp)?
        bid.responseTimestamp+bid.ttl*1000-Date.now():archiveAdLifetime
      const ad={view:this.view,element,width:this.width,height:this.height,
        until:performance.now()+Math.min(archiveAdLifetime,remaining)}
      const failed=event=>{
        if((event.adId||event.bid?.adId)===bid.adId) this.exchange('Darstellung fehlgeschlagen')
      }
      const succeeded=event=>{
        if((event.adId||event.bid?.adId)===bid.adId) ad.ready=true
      }
      pb.onEvent('adRenderFailed',failed)
      pb.onEvent('adRenderSucceeded',succeeded)
      this.detach=()=>{
        pb.offEvent('adRenderFailed',failed)
        pb.offEvent('adRenderSucceeded',succeeded)
      }
      try { pb.renderBid(bid) }
      catch { return this.exchange('Darstellung fehlgeschlagen') }
      const frame=element.querySelector('iframe')
      if(!this.timeout) return
      if(!frame) return this.exchange('Darstellung fehlgeschlagen')
      frame.width=this.width
      frame.height=this.height
      this.querySelector('.house-ad').remove()
      this.renderedAd=ad
      this.refreshLabel()
      clearTimeout(this.timeout)
      this.timeout=null
      this.record('Banner eingeblendet')
    }

    async exchange(reason='') {
      if(this.crossIndie) return
      if(!consentLayout.exchange()||!this.readable()) return this.fallback(reason||'Anfrage abgebrochen')

      // Retire the paid attempt first. A late bid must never replace a recommendation.
      clearTimeout(this.timeout)
      this.timeout=null
      this.detach?.()
      this.detach=null
      this.renderedAd=null
      this.querySelector('#newspaper')?.remove()
      this.refreshLabel()

      // Leave the house ad visible until the official widget fills the slot.
      const frame=document.createElement('iframe')
      frame.sandbox='allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'
      frame.width=this.width
      frame.height=this.width===320?50:this.height
      frame.hidden=true
      frame.style.display='none'
      const controller=new AbortController()
      const timer=setTimeout(()=>this.fallback('Ladezeit überschritten'),4000)
      this.crossIndie={frame,controller,reason,timer}
      this.record('Anfrage läuft')
      const eligible=()=>this.crossIndie?.frame===frame&&this.readable()&&consentLayout.exchange()
      this.append(frame)
      let result
      try { result=await services.loadCrossIndie(frame,this.width,language,eligible,controller.signal) }
      catch { result='Verbindungsfehler' }
      if(this.crossIndie?.frame!==frame) return
      if(!eligible()) return this.fallback('Anfrage abgebrochen')
      if(result!==true) return this.fallback(result)
      clearTimeout(timer)
      this.querySelector('.house-ad').remove()
      frame.hidden=false
      frame.style.removeProperty('display')
      this.refreshLabel()
      this.record('Banner eingeblendet')
    }

    archiveAd(win) {
      const ad=this.renderedAd
      if(!ad?.ready||ad.until<=performance.now()||typeof win.moveBefore!=='function') return

      // Move the existing iframe while it is connected so its creative is never rendered again.
      if(!win.sponsorParking) {
        const parking=document.createElement('div')
        parking.hidden=parking.inert=true
        document.body.append(parking)
        win.sponsorParking=parking
        win.sponsorCache=new Map()
        const closed=new MutationObserver(()=>{
          if(win.isConnected) return
          for(const cached of win.sponsorCache.values()) removeArchivedAd(win,cached)
          parking.remove()
          closed.disconnect()
        })
        closed.observe(win.parentNode,{childList:true})
      }
      const earlier=win.sponsorCache.get(ad.view.edition)
      if(earlier) removeArchivedAd(win,earlier)
      ad.element.removeAttribute('id')
      win.sponsorParking.moveBefore(ad.element,null)
      this.renderedAd=null
      win.sponsorCache.set(ad.view.edition,ad)
      ad.expiry=setTimeout(()=>removeArchivedAd(win,ad),Math.max(0,ad.until-performance.now()))
    }

    restoreArchivedAd() {
      const win=this.closest('#win-paper')
      const ad=win.sponsorCache?.get(this.view.edition)
      if(!ad) return false
      if(ad.until<=performance.now()||ad.width!==this.width||ad.height!==this.height) {
        removeArchivedAd(win,ad)
        return false
      }
      win.sponsorCache.delete(this.view.edition)
      clearTimeout(ad.expiry)
      ad.element.id='newspaper'
      this.moveBefore(ad.element,null)
      this.renderedAd=ad
      this.refreshLabel()
      this.record('Banner aus Archiv')
      return true
    }

    record(result) {
      const paid=services.newspaperAd.name+' · '+this.width+' × '+this.height+' · '
      const exchange=this.crossIndie
      const previous=exchange?.reason?paid+exchange.reason+' · ':''
      const provider=exchange?previous+'CrossIndie · '+this.width+' × '+exchange.frame.height+' · ':paid
      adResults.set(this.issue,provider+result)
    }

    fallback(reason) {
      if(!this.timeout&&!this.detach&&!this.crossIndie&&!this.renderedAd) return
      this.record(reason+' · Eigenanzeige')
      this.stop()
      this.renderedAd=null
      this.querySelector('#newspaper')?.remove()
      this.refreshLabel()
    }

    // The label belongs to the newspaper. Never rewrite a provider's document during translation.
    refreshLabel() {
      if(!this.firstChild) return
      const frame=this.querySelector('iframe:not([hidden])')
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
      this.renderedAd=null
      this.replaceChildren()
    }

    stop() {
      clearTimeout(this.timeout)
      this.timeout=null
      this.detach?.()
      this.detach=null
      if(this.crossIndie) {
        clearTimeout(this.crossIndie.timer)
        this.crossIndie.controller.abort()
        this.crossIndie.frame.remove()
        this.crossIndie=null
      }
      this.observer?.disconnect()
      document.removeEventListener('visibilitychange',this.resume)
    }
  })
})()
