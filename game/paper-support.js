'use strict'

// Only the public site can contact Playgama. The explicit preview always uses local artwork.
;(()=>{
  const preview=new URLSearchParams(location.search).get('paper')==='preview'
  if(window!==window.top||(!preview&&location.origin!=='https://playftd.com')||
    !window.customElements||!window.IntersectionObserver) return
  const preference='factory-playgama-v1'
  const requested=new WeakSet()
  let allowed=false,nextRequest=0
  try { allowed=localStorage.getItem(preference)==='yes' } catch { /* Default off. */ }

  // This choice belongs to the browser, never to the company or its saved newspaper history.
  function applyChoice(value) {
    allowed=value
    const win=document.getElementById('win-paper')
    if(!win) return
    const focused=document.activeElement.id==='paperSupportChoice'
    if(!allowed) win.querySelectorAll('ftd-banner').forEach(slot=>slot.collapse())
    refreshPanel(win)
    if(focused) win.querySelector('#paperSupportChoice')?.focus({preventScroll:true})
  }
  if(!preview) {
    document.addEventListener('change',event=>{
      if(event.target.id!=='paperSupportChoice') return
      const value=event.target.checked
      try { localStorage.setItem(preference,value?'yes':'no') } catch { /* Session only. */ }
      applyChoice(value)
    })
    window.addEventListener('storage',event=>{
      if(event.key===preference||event.key===null) applyChoice(event.newValue==='yes')
    })
  }

  function options() {
    return '<details class="paper-support" data-fold="paper-support"><summary>'+
      (allowed?'Externe Werbung an':'Externe Werbung aus')+'</summary>'+
      paragraph('Playgama erhält beim Laden deine IP-Adresse und Browserdaten und kann Cookies verwenden. Du kannst deine Wahl hier jederzeit ändern. Das Spiel bleibt kostenlos.')+
      '<a href="https://playgama.com/confidential" target="_blank" rel="noopener noreferrer">Datenschutz bei Playgama</a>'+
      '<label><input id="paperSupportChoice" type="checkbox"'+(allowed?' checked':'')+'><span>Playgama-Banner in der Zeitung erlauben</span></label></details>'
  }

  // CSS exposes only the placement that fits. No space is sold in the archive or an automatic edition.
  globalThis.paperSupport=(win,issue,ordinary)=>{
    const settings=preview?'':options()
    if(!ordinary||win.classList.contains('automatic-window')) return {settings}
    if(!preview&&(!allowed||win.sponsorIssue!==issue&&unavailable(issue))) return {settings}
    win.sponsorIssue=issue
    const slot=position=>'<ftd-banner class="'+position+'" data-issue="'+issue.month+'"></ftd-banner>'
    return {settings,inline:slot('paper-inline'),column:slot('paper-column')}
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

    show() {
      if(!this.visible||!this.isConnected||this.firstChild||this.hidden||document.hidden) return
      const win=this.closest('#win-paper')
      if(!win||win.matches('.automatic-window,.stowed,:not(:last-child)')) return
      const mobile=this.classList.contains('paper-inline')
      const width=mobile?320:300,height=mobile?100:250
      if(this.clientWidth<width) return
      if(!preview) {
        if(!allowed||unavailable(win.sponsorIssue)) return this.collapse()
        requested.add(win.sponsorIssue)
        nextRequest=performance.now()+90000
      }

      // The isolated frame has no access to the game DOM, storage or the player's save data.
      const frame=document.createElement('iframe')
      frame.width=width
      frame.height=height
      frame.sandbox=preview?'':'allow-scripts allow-popups allow-popups-to-escape-sandbox'
      frame.referrerPolicy='origin'
      if(!preview) {
        this.receive=event=>{
          if(event.source!==frame.contentWindow) return
          if(event.data==='press-ready') frame.contentWindow.postMessage(mobile?'banner_2':'banner_1','*')
          if(event.data==='press-rendered') clearTimeout(this.timeout)
          if(event.data==='press-empty') this.collapse()
        }
        window.addEventListener('message',this.receive)
        this.timeout=setTimeout(()=>this.collapse(),10000)
      }
      frame.src=preview?'press-preview.html':'press.html'
      this.append(document.createElement('small'),frame)
      this.refreshLabel()
    }

    // The label belongs to the newspaper. Never rewrite a provider's document during translation.
    refreshLabel() {
      if(!this.firstChild) return
      this.firstChild.textContent=this.lastChild.title=tr(preview?'Musteranzeige':'Werbung')
    }

    // Reparenting a window destroys the iframe's browsing context too.
    disconnectedCallback() {
      this.collapse(this.hasChildNodes())
    }

    collapse(hide=true) {
      if(hide) this.hidden=true
      this.replaceChildren()
      clearTimeout(this.timeout)
      this.observer?.disconnect()
      document.removeEventListener('visibilitychange',this.resume)
      if(this.receive) window.removeEventListener('message',this.receive)
    }
  })
})()
