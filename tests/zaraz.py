"""Local double for the documented Zaraz and TCF callbacks, never included in the site."""

import json
from pathlib import Path

config = json.loads((Path(__file__).resolve().parents[1] / 'tools/zaraz-consent.json').read_text())['consent']
script_url = 'https://playftd.com/cdn-cgi/zaraz/i.js'
cmp_script = """
let listener,visible=false,choices={}
const consent={
    APIReady:true,
    get modal(){return visible},
    set modal(active){
        visible=active
        document.body.hidden=!active
        if(visible&&listener) report('cmpuishown')
    },
    get:id=>choices[id],
    getAll:()=>({...choices})
}
window.zaraz={consent,set:(key,value)=>{if(key==='__zarazConsentLanguage') window.locale=value}}
const config=FTD_CONFIG
const lang=document.documentElement.lang.split('-')[0]
const locale=Object.keys(config.consentModalIntroHTMLWithTranslations).find(key=>key.startsWith(lang+'-'))
const text=config.buttonTextTranslations
const purposes=Object.entries(config.purposesWithTranslations).map(([id,p])=>
    `<li class="cf_consent-element"><label>${p.name[locale]}<input type="checkbox" id="${id}"></label>
     <p>${p.description[locale]}</p></li>`).join('')
document.body.innerHTML=`
    <style>
      * {box-sizing:border-box}
      .cf_modal {height:100dvh;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:8px 18px 12px}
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
    <div class="cf_modal">
      <div class="copy">
        <p class="cf_consent-intro">${config.consentModalIntroHTMLWithTranslations[locale]}</p>
        <ul>${purposes}</ul>
        <button id="vendors">Anbieter und Zwecke</button>
        <button id="return" hidden>Zurück</button>
      </div>
      <div class="cf_consent-buttons">
        <button class="cf_button cf_button--accept" id="accept">${text.accept_all[locale]}</button>
        <button class="cf_button cf_button--save" id="save">${text.confirm_my_choices[locale]}</button>
        <button class="cf_button cf_button--reject" id="reject">${text.reject_all[locale]}</button>
      </div>
    </div>`
const fields=Array.from(document.querySelectorAll('input'))
fields.forEach(field=>field.checked=localStorage.fixture==='yes')
document.onclick=e=>{
    const id=e.target.id
    if(id==='vendors') return document.querySelector('#return').hidden=false
    if(id==='return') return e.target.hidden=true
    if(!['save','reject','accept'].includes(id)) return
    if(id!=='save') fields.forEach(field=>field.checked=id==='accept')
    localStorage.fixture=document.getElementById('ftdAds1').checked?'yes':'no'
    consent.modal=false
    report('useractioncomplete',{},Object.fromEntries(fields.map(field=>[field.id,field.checked])))
    document.dispatchEvent(new Event('zarazConsentChoicesUpdated'))
}
window.report=(eventStatus,patch={},values={},ok=true)=>{
    const yes=localStorage.fixture==='yes'
    choices={ftdAds1:yes,...values}
    const purposes={1:yes,2:yes,7:yes}
    listener({cmpId:433,cmpStatus:'loaded',gdprApplies:true,eventStatus,tcString:'test',
        vendor:{consents:{333:yes},disclosedVendors:{333:true}},purpose:{consents:purposes},
        publisher:{consents:purposes},...patch},ok)
}
window.__tcfapi=(command,version,cb)=>{
    if(version!==2) throw Error('Wrong TCF version')
    if(command==='addEventListener'){
        listener=cb
        if(localStorage.fixture) report('tcloaded')
        else consent.modal=true
    }
}
document.dispatchEvent(new Event('zarazConsentAPIReady'))
""".replace('FTD_CONFIG', json.dumps(config))
