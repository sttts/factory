'use strict'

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
