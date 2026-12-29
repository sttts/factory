import de from './de.mjs'
import en from './en.mjs'
import fr from './fr.mjs'
import it from './it.mjs'
import es from './es.mjs'
import ja from './ja.mjs'
import zh from './zh.mjs'

const notices={de,en,fr,it,es,ja,zh}
const updated='2026-12-29'
const labels={de:'Sprache',en:'Language',fr:'Langue',it:'Lingua',es:'Idioma',ja:'言語',zh:'语言'}

// A script-free reader must get the same contact as the game, including on older release branches.
function imprint(read) {
  const match=read('game/games.js').match(/const \[address,email\]=atob\('([^']+)'\)/)
  if(!match) throw Error('Cannot find the game imprint for privacy.html')
  const [address,mail]=Buffer.from(match[1],'base64').toString('utf8').trim().split('\n\n')

  // Discourage plain-text address harvesting without requiring a script or an external decoder.
  const entities=s=>Array.from(s,c=>'&#'+c.codePointAt(0)+';').join('')
  return '<address>'+address.split('\n').map(entities).join('<br>')+
    '<br><!--email_off--><a href="mailto:'+entities(mail)+'">'+entities(mail)+'</a><!--/email_off--></address>'
}

const sources={
  network:[
    ['GitHub Pages','https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection'],
    ['GitHub','https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement'],
    ['Fastly','https://www.fastly.com/privacy'],
    ['Cloudflare','https://www.cloudflare.com/privacypolicy/'],
    ['Cloudflare NEL','https://developers.cloudflare.com/network-error-logging/']
  ],
  choice:[
    ['Cloudflare Zaraz','https://developers.cloudflare.com/zaraz/consent-management/'],
    ['IAB TCF','https://developers.cloudflare.com/zaraz/consent-management/iab-tcf-compliance/']
  ],
  analytics:[
    ['Cloudflare Web Analytics','https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/'],
    ['Cloudflare · RUM','https://developers.cloudflare.com/web-analytics/data-metrics/data-origin-and-collection/']
  ],
  ads:[
    ['jsDelivr','https://www.jsdelivr.com/terms/privacy-policy']
  ],
  crossIndie:[['CrossIndie','https://crossindie.com/privacy']],
  transfers:[['IAB Europe · Global Vendor List','https://iabeurope.eu/vendor-list-tcf/']],
  rights:[
    ['EU 2016/679','https://eur-lex.europa.eu/eli/reg/2016/679/oj'],
    ['§ 25 TDDDG','https://www.gesetze-im-internet.de/ttdsg/__25.html'],
    ['Hessen · HBDI','https://datenschutz.hessen.de/datenschutz/it-und-datenschutz/beschwerden-und-hinweise']
  ]
}
function section(key,[heading,...paragraphs],advertiser) {
  const refs=sources[key]
  if(key==='ads'&&!advertiser) return ''
  const entries=key==='ads'?[[advertiser.name,advertiser.privacy],
    ['Prebid.js','https://docs.prebid.org/dev-docs/bidders/'+advertiser.module.replace('BidAdapter','').toLowerCase()+'.html'],...refs]:refs
  const links=entries?.map(([label,url])=>'<a href="'+url+'">'+label+' ↗</a>').join(' ')
  return '<section><h2>'+heading+'</h2>'+paragraphs.map(p=>'<p>'+p+'</p>').join('\n')+
    (links?'<p class="links">'+links+'</p>':'')+'</section>'
}

export function privacyPage(read) {
  const address=imprint(read)

  // Keep the game statistics scope identical to the separate choice in Zaraz.
  const purposes=JSON.parse(read('tools/zaraz-consent.json')).consent.purposesWithTranslations
  const game=purposes.ftdGame1
  const {active,providers,crossIndie}=JSON.parse(read('tools/newspaper-ads.json'))
  const advertiser=providers[active]
  const codes=Object.keys(notices)
  const language=id=>id==='zh'?'zh-Hans':id
  const nav=codes.map(id=>`<a href="#${id}" lang="${language(id)}" data-label="${labels[id]}">${notices[id].language}</a>`).join('\n')
  const pages=codes.map(id=>{
    const t=notices[id]
    const date=new Intl.DateTimeFormat(language(id),{dateStyle:'long',timeZone:'UTC'}).format(new Date(updated))
    const locale=Object.keys(game.name).find(code=>code.startsWith(id+'-'))
    if(!game.description[locale]) throw Error('Missing game statistics translation for '+id)
    const analytics=[...t.analytics.slice(0,-1),'<b>'+game.name[locale]+'</b> · '+game.description[locale],t.analytics.at(-1)]
    const ads=t.ads.map(p=>p.replaceAll('{advertiser}',advertiser?.name||''))
    const details={...t,analytics,ads}
    if(crossIndie) {
      const exchange=purposes[crossIndie.purpose]
      details.crossIndie=[exchange.name[locale],exchange.description[locale]]
    }
    const sections=['local','network','choice','analytics','ads','crossIndie','contact','transfers','rights']
      .filter(key=>details[key]).map(key=>section(key,details[key],advertiser)).join('\n')
    return `<article data-hilde="${t.hilde}" id="${id}" lang="${language(id)}"${id==='en'?' class="initial"':''}>
  <h1>${t.title}</h1>
  <div class="summary"><div><strong>Hilde Band</strong><p>${t.summary}</p></div></div>
  <aside><h2>${t.controller}</h2>${address}<time datetime="${updated}">${t.updated} ${date}</time></aside>
  <div class="copy">${sections}</div>
  <footer><a class="home" href="./">${t.home}</a><a href="#${id}">${t.top} ↑</a></footer>
</article>`
  }).join('\n')
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <meta name="theme-color" content="#103748">
  <link rel="canonical" href="https://playftd.com/privacy.html">
  <link rel="icon" href="icons/favicon-32.png">
  <title>${notices.en.title} · Factory Tycoon Deluxe</title>
  <style>${read('tools/privacy/page.css')}</style>
</head>
<body>
<main>
  <header>
    <img src="icons/android-192.png" width="28" height="28" alt="">
    <span>Factory Tycoon Deluxe</span>
    <nav>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#6dd3c3"/>
        <ellipse cx="12" cy="12" rx="4.6" ry="10"/>
        <path d="M2 12h20M4 6.5Q12 10 20 6.5M4 17.5Q12 14 20 17.5"/>
      </svg>
      <details><summary>Language</summary>${nav}</details>
    </nav>
    <a class="home" href="./" title="${notices.en.home}" aria-label="${notices.en.home}">×</a>
  </header>
  ${pages}
</main>
<script>
  // Upgrade the script-free links to a native picker. Keep language changes in the URL only.
  const picker=document.createElement('select')
  for(const link of document.querySelectorAll('nav a')) {
    const option=new Option(link.textContent,link.hash.slice(1))
    option.lang=link.lang
    option.dataset.label=link.dataset.label
    picker.add(option)
  }
  document.querySelector('nav details').replaceWith(picker)
  picker.onchange=()=>location.replace('#'+picker.value)

  // The imprint opens a separate tab and sends only the site's origin. Keep a real
  // link to the game for direct visits, script-free readers and blocked closes.
  const closeKey=document.querySelector('header .home')
  if(document.referrer===location.origin+'/' && window===window.top) {
    for(const link of document.querySelectorAll('.home')) link.onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return
      window.close()
      if(window.closed) event.preventDefault()
    }
  }

  const pages=[...document.querySelectorAll('article')]
  const preferred=navigator.languages.map(tag=>tag.split('-')[0]).find(id=>pages.some(p=>p.id===id))
  const initial=document.getElementById(preferred||'en')
  for(const page of pages) page.classList.toggle('initial',page===initial)
  function selectLanguage() {
    const current=pages.find(p=>p.id===location.hash.slice(1))||initial
    picker.value=current.id
    picker.setAttribute('aria-label',picker.selectedOptions[0].dataset.label)
    closeKey.title=current.querySelector('.home').textContent
    closeKey.setAttribute('aria-label',closeKey.title)
    document.documentElement.lang=current.lang
    document.title=current.querySelector('h1').textContent+' · Factory Tycoon Deluxe'
  }
  selectLanguage()
  addEventListener('hashchange',selectLanguage)
</script>
</body>
</html>
`
}
