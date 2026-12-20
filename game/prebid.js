'use strict'

// Load a pinned build only for a visible, consented placement. Prebid verifies the individual chunks.
function loadAuction(mayBid) {
  if(!newspaperAd) return Promise.reject(Error('No newspaper ad provider'))
  return new Promise((resolve,reject)=>{
    const pb=window.pbjs={que:[]}
    const script=document.createElement('script')
    script.src='https://cdn.jsdelivr.net/npm/prebid.js@11.60.0/dist/bundle.js?modules='+
      newspaperAd.module+',consentManagementTcf,tcfControl,safeRendering'
    script.integrity='sha384-7x9WqU8JbJ0MvzpUFNGxrHJCmeK8UItUQfYMjzxWIL7kzEC5J9GZrmPwsckhuU7Z'
    script.crossOrigin='anonymous'
    script.referrerPolicy='origin'
    script.onerror=reject
    pb.que.push(()=>{
      const gdpr={cmpApi:'iab',timeout:1500,defaultGdprScope:true,strictStorageEnforcement:true}
      // Playgama has no GVL ID. Its dedicated CMP choice controls this single bidder on every auction.
      // Keep TCF enforcement for other purposes and never grant storage or user synchronization.
      if(newspaperAd.bidder==='playgama') gdpr.rules=[
        {purpose:'basicAds',enforcePurpose:true,enforceVendor:true,vendorExceptions:['playgama']}
      ]
      const privateActivities=['accessDevice','syncUser','transmitEids','transmitPreciseGeo','transmitTid','transmitUfpd']
      const allowActivities=Object.fromEntries(privateActivities.map(name=>[name,{default:false}]))
      allowActivities.fetchBids={rules:[{
        condition:({componentName})=>componentName!==newspaperAd.bidder||!mayBid(),allow:false
      }]}
      pb.setConfig({
        deviceAccess:false,enableTIDs:false,userSync:{syncEnabled:false},pageUrl:location.origin+'/',
        minBidCacheTTL:0,eventHistoryTTL:60,
        disableFingerprintingApis:['devicepixelratio'],allowActivities,consentManagement:{gdpr},
        safeRendering:{exclusive:true}
      })
      resolve(pb)
    })
    document.head.append(script)
  })
}
