'use strict'

// Install the optional beacon once per document, only after an affirmative web choice.
function webAnalyticsConsent() {
  let script

  // The pinned beacon checks __cfBeacon both at load and before reporting final vitals on hide.
  function stop() {
    if(!script) return
    script.removeAttribute('data-cf-beacon')
    script.remove()
    delete window.__cfBeacon
  }

  // Never create a second observer on the same document, even after revocation and re-consent.
  function start() {
    if(script||window.__cfBeacon||document.querySelector('script[data-cf-beacon]')) return
    script=document.createElement('script')
    script.type='module'
    script.src='https://static.cloudflareinsights.com/beacon.min.js'
    script.integrity='sha384-DSBfgE0somecFTMgit0M4sNXN8O0JQ/LGM3DGGPVvgXIPZvW+H1zSYjc6O83LLBv'
    script.crossOrigin='anonymous'
    script.referrerPolicy='origin'
    script.dataset.cfBeacon=JSON.stringify({token:'def2107ac4d04174b1967deea4f563fb',spa:false})
    document.head.append(script)
  }

  return granted=>granted?start():stop()
}
