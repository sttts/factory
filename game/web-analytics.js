'use strict'

// The public game calls this once. Choice is the only source of permission, independent of newspaper ads.
function webAnalyticsConsent() {
  const purposes=[1,8]
  let generation=0,script,channel

  // Match the exact, consent-only entry configured for this site, not a position in the vendor list.
  function vendorId(config) {
    const list=config?.nonIabVendorsInfo?.nonIabVendorList
    if(!Array.isArray(list)) return
    const matches=list.filter(v=>v?.name==='Cloudflare Web Analytics')
    if(matches.length!==1) return
    const vendor=matches[0]
    const ids=vendor.nonIabPurposeConsentIds
    if(!Array.isArray(ids)||ids.length!==purposes.length||!purposes.every(id=>ids.includes(id))) return
    if(vendor.nonIabPurposeLegitimateInterestIds?.length||!/^[1-9]\d*$/.test(vendor.vendorId)) return
    return vendor.vendorId
  }

  // The pinned beacon checks __cfBeacon both at load and before reporting final vitals on hide.
  function stop() {
    generation++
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

  // Other tabs may stop a measurement, but only a local consent callback can start one.
  try {
    channel=new BroadcastChannel('factory-web-analytics')
    channel.onmessage=stop
  } catch { /* Cross-tab messaging may be unavailable in private browsing. */ }

  return (tc,decided)=>{
    const request=++generation
    if(tc?.eventStatus==='cmpuishown') return
    if(tc?.eventStatus==='useractioncomplete') channel?.postMessage('stop')
    if(!decided||!tc.tcString||!purposes.every(id=>
      tc.purpose?.consents?.[id]===true&&tc.publisher?.consents?.[id]===true)) return stop()

    // Suspend an existing observer while Choice reads the new vendor decision asynchronously.
    const previous=script&&window.__cfBeacon
    if(previous) delete window.__cfBeacon
    else if(script) return stop()
    try {
      window.__tcfapi('getConfig',2,(config,ok)=>{
        if(request!==generation) return
        const id=ok&&vendorId(config)
        if(!id) return stop()
        window.__tcfapi('getNonIABVendorConsents',2,(choice,success)=>{
          if(request!==generation) return
          if(!success||choice?.gdprApplies!==true||choice.nonIabVendorConsents?.[id]!==true) return stop()
          if(previous) window.__cfBeacon=previous
          else start()
        })
      })
    } catch { stop() }
  }
}
