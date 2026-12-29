'use strict'

// Keep the official widget in a document that disappears with the newspaper slot.
const crossIndieOrigin='https://api.crossindie.com'
const crossIndieIntegrity='sha384-6/p+Seez6Cu9LrnKip3wnZ7zKsyajbxUaZgtsnbOsc8ZS6yJjKew3+iugcEiP9Zl'
function loadCrossIndie(frame,width,language,eligible,signal) {
  const widget=new Promise(resolve=>{
    const finish=value=>{
      frame.onload=null
      signal.removeEventListener('abort',cancel)
      resolve(value)
    }
    const cancel=()=>finish(null)
    if(signal.aborted) return cancel()
    signal.addEventListener('abort',cancel,{once:true})
    frame.onload=()=>finish(frame.contentWindow.CrossIndie)
    frame.srcdoc=`<!doctype html><meta charset="utf-8"><meta name="referrer" content="origin">
      <style>body{margin:0}</style><div id="crossindie-banner"></div>
      <script src="${crossIndieOrigin}/embed.js" crossorigin="anonymous" integrity="${crossIndieIntegrity}"></script>`
  })
  return widget.then(async sdk=>{
    if(!eligible()) return 'Anfrage abgebrochen'
    if(!sdk?.createBanner) return 'SDK konnte nicht geladen werden'

    // Keep only the outcome. Provider errors can contain private request details.
    let failed=false
    const shown=await sdk.createBanner({el:'crossindie-banner',appId:crossIndie.appId,apiBase:crossIndieOrigin,
      category:'game',format:width===320?'mobile':'rectangle',lang:language,video:false,onError:()=>{failed=true}})
    return shown||(failed?'Verbindungsfehler':'Keine Empfehlung verfügbar')
  })
}
