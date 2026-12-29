"""Local double for the documented Zaraz and TCF callbacks, never included in the site."""

import json
import re
from pathlib import Path

config = json.loads((Path(__file__).resolve().parents[1] / 'tools/zaraz-consent.json').read_text())['consent']
script_url = 'https://playftd.com/cdn-cgi/zaraz/i.js'


def consent_scope():
    bundle = Path(__file__).resolve().parents[1] / 'dist/site/factory-services.js'
    return re.search(r'const consentScope="([0-9a-f]{16})"', bundle.read_text())[1]


def consent_purposes():
    bundle = Path(__file__).resolve().parents[1] / 'dist/site/factory-services.js'
    return json.loads(re.search(r'^const consentPurposes=(\{[^\n]+\})$', bundle.read_text(), re.M)[1])


cmp_script = """
let listener,visible=false,choices={}
const consent={
    APIReady:true,
    get modal(){return visible},
    set modal(active){
        visible=active
        document.body.hidden=!active
        if(visible){
            document.dispatchEvent(new Event('zarazConsentModalOpened'))
            if(listener) report('cmpuishown')
        }else document.dispatchEvent(new Event('zarazConsentModalClosed'))
    },
    get:id=>choices[id],
    getAll:()=>({...choices})
}
window.zaraz={consent,set:(key,value)=>{if(key==='__zarazConsentLanguage') window.locale=value}}
const config=FTD_CONFIG
consent.purposes=config.purposesWithTranslations

// The test browser is German even when the selected game language changes.
const lang=navigator.language.split('-')[0]
const locale=Object.keys(config.consentModalIntroHTMLWithTranslations).find(key=>key.startsWith(lang+'-'))
const text=config.buttonTextTranslations
const purposes=Object.entries(config.purposesWithTranslations).map(([id,p])=>
    `<li class="cf_consent-element"><label for="${id}"><details><summary>${p.name[locale]}</summary>
     <div><p>${p.description[locale]}</p></div></details></label>
     <div><input type="checkbox" id="${id}" data-purpose-id="${id}"></div></li>`).join('')
const partners=['Cloudflare','Factory Tycoon Deluxe','Playgama','CrossIndie']
const policies=['https://www.cloudflare.com/privacypolicy/','https://playftd.com/privacy.html','https://playgama.com/supply-dpa','https://crossindie.com/privacy']
const vendors=partners.map((name,i)=>`<li class="cf_consent-element"><a href="${policies[i]}">${name}</a>
    <input id="partner-${i}" type="checkbox" data-vendor-id="nonTcf-${name}"></li>`).join('')
const host=document.createElement('div')
host.className='cf_modal_container'
document.body.append(host)
const root=host.attachShadow({mode:'open'})
root.innerHTML=`
    <style>
      * {box-sizing:border-box}
      .cf_modal {height:100dvh;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:8px 18px 12px}
      .cf_consent-buttons {margin:0 -25px -25px}
      .copy {min-height:0;overflow:auto}
      .cf_consent-intro {margin:8px 0 0}
      ul {padding:0;margin:0;list-style:none}
      label {display:flex;justify-content:space-between;font-weight:bold;cursor:pointer;align-items:center}
      input {width:20px;height:20px;accent-color:#087762}
      li p {font-size:15px;margin:3px 0 0}
      #vendors,#return {color:#175b69;text-decoration:underline;border:none;background:none;cursor:pointer;font:inherit;font-weight:bold;padding:6px 0}
      @media(max-width:560px){
        .cf_modal{padding:5px 10px 9px;gap:6px;font-size:15px}
        li p {font-size:14px}
      }
    </style>
    <dialog class="cf_modal" open>
      <div id="cf_modal_body" class="copy">
        <p class="cf_consent-intro">${config.consentModalIntroHTMLWithTranslations[locale]}</p>
        <ul>${purposes}</ul>
        <button class="cf_consent-vendorlist-button" id="vendors">Anbieter und Zwecke</button>
      </div>
      <div id="cf_modal_vendors" hidden>
        <button id="return">Zurück</button><ul>${vendors}</ul>
      </div>
      <div class="cf_consent-buttons">
        <button class="cf_button cf_button--accept" id="accept">${text.accept_all[locale]}</button>
        <button class="cf_button cf_button--save" id="save">${text.confirm_my_choices[locale]}</button>
        <button class="cf_button cf_button--reject" id="reject">${text.reject_all[locale]}</button>
      </div>
    </dialog>`
const fields=Array.from(root.querySelectorAll('input[data-purpose-id]'))
const vendorFields=Array.from(root.querySelectorAll('input[data-vendor-id]'))
const saved=()=>localStorage.fixture?JSON.parse(localStorage.fixtureChoices||'{}'):{}
fields.forEach((field,i)=>field.checked=vendorFields[i].checked=saved()[field.id]??(field.id==='VakN'&&localStorage.fixture==='yes'))
window.submissions=[]
const capture=()=>Object.fromEntries(fields.map((field,i)=>[field.id,field.checked&&vendorFields[i].checked]))
root.addEventListener('click',e=>{
    const id=e.target.id
    if(id==='vendors'||id==='return'){
        root.querySelector('#cf_modal_vendors').hidden=id==='return'
        root.querySelector('#cf_modal_body').hidden=id==='vendors'
        return
    }
    if(!['save','reject','accept'].includes(id)) return
    if(id!=='save') fields.forEach((field,i)=>field.checked=vendorFields[i].checked=id==='accept')
    const values=capture()
    window.submissions.push({id,values})
    localStorage.fixture=values.VakN?'yes':'no'
    localStorage.fixtureChoices=JSON.stringify(values)
    consent.modal=false
    report('useractioncomplete',{},values)
    document.dispatchEvent(new Event('zarazConsentChoicesUpdated'))
})
window.report=(eventStatus,patch={},values={},ok=true)=>{
    const yes=localStorage.fixture==='yes'
    choices={VakN:yes,...values}
    const purposes={1:yes,2:yes,7:yes}
    listener({cmpId:433,cmpStatus:'loaded',gdprApplies:true,eventStatus,tcString:'test',
        vendor:{consents:{333:yes},disclosedVendors:{333:true}},purpose:{consents:purposes},
        publisher:{consents:purposes},...patch},ok)
}
document.dispatchEvent(new Event('zarazConsentAPIReady'))
window.__tcfapi=(command,version,cb)=>{
    if(version!==2) throw Error('Wrong TCF version')
    if(command==='addEventListener'){
        listener=cb
        if(localStorage.fixture) report('tcloaded',{},saved())
        else consent.modal=true
    }
}

""".replace('FTD_CONFIG', json.dumps(config))
