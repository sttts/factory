// Create a portable copy of the exact offline game, including each individually addressable PNG.
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {cpSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {privacyPage} from './privacy/page.mjs'

const root=new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')
const site=new URL('dist/site/',root)
mkdirSync(new URL('sprites/',site),{recursive:true})

// Googlebot stops at 2 MB per uncompressed resource, including JS and CSS.
function publish(name,content) {
  const bytes=Buffer.byteLength(content)
  if(typeof content==='string'&&bytes>=2_000_000) throw Error(name+' exceeds the crawl budget ('+bytes+' bytes)')
  const version=createHash('sha256').update(content).digest('hex').slice(0,16)
  writeFileSync(new URL(name,site),content)
  return name+'?v='+version
}

// Match the on-screen size of each prop, allowing for zoom and multiple views per vehicle sheet.
// Keep the full set below seven million decoded pixels on phones (tests/touch.py).
const widths={
  'kombi-1950':416,'kombi-1980':416,'kombi-2010':416,
  werkflotte:384,fernverkehr:384,staplerteile:200,staplermodelle:284,bordwaende:152,'pritsche-pickup':448,
  werklaster:544,kleinlaster:448,abbiegen:344,spedition:624,strassenverkehr:662,radfahrer:256,'radfahrer-ruecken':256,eroller:240,
  'transportwagen-vorne':224,'transportwagen-hinten':224,
  jahrgaenge:640,frontlenker:424,verkehrstechnik:704,
  laster:408,pritsche:390,limousine:388,werkswagen:400,motorrad:304,
  kuestenfrachter:524,rangierlok:512,sportflugzeug:488,schlepper:360,
  rettungsdienst:472,schuppen:586,busch:208,holzstuhl:184,werkbank:328,linde:448,
  'chef-stein':168,'chef-kupfer':220,'chef-gold':300
}
const art={},hostedArt={}
for(const file of readdirSync(new URL('game/sprites/',root))) {
  if(!file.endsWith('.png')) continue
  const path='game/sprites/'+file
  // Embed a smaller WebP copy when the native encoder is available. Preserve the full alpha channel.
  const source=new URL(path,root)
  const width=widths[file.slice(0,-4)]??(file.startsWith('pritsche-')?392:512)
  const encoded=spawnSync('cwebp',['-quiet','-q','92','-alpha_q','100','-resize',String(width),'0',fileURLToPath(source),'-o','-'],{maxBuffer:8000000})
  if(encoded.error&&encoded.error.code!=='ENOENT') throw encoded.error
  if(encoded.status>0) throw Error(encoded.stderr.toString())
  const [format,data]=encoded.status===0?['webp',encoded.stdout]:['png',readFileSync(source)]
  art[path]='data:image/'+format+';base64,'+data.toString('base64')
  hostedArt[path]=publish('sprites/'+file.slice(0,-4)+'.'+format,data)
}

// Collect the styles and scripts in document order for both editions.
function styleArt(css,inline) {
  return css.replace(/url\(([\w-]+\.webp)\)/g,(_,name)=>{
    const data=readFileSync(new URL('game/'+name,root))
    const src=inline?'data:image/webp;base64,'+data.toString('base64'):publish(name,data)
    return 'url('+src+')'
  })
}
const styles=[],scripts=[]
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
    styles.push(read(file))
    return ''
  })
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    const code=read(file).replace("img.src = 'game/sprites/'+name+'.png'","img.src = images['game/sprites/'+name+'.png']")
    scripts.push({file,code})
    return ''
  })
const sprites=table=>'const images='+JSON.stringify(table)

// Keep the manifest and launcher icons beside the game on GitHub Pages, even under a project subpath.
for(const path of ['favicon.ico','icons','site.webmanifest','ads.txt','press-preview.html']) {
  cpSync(new URL(path,root),new URL(path,site),{recursive:true})
}

const siteStyles=[...styles,read('game/paper-consent.css'),read('game/releases.css')]
const stylesheet=publish('factory.css',styleArt(siteStyles.join('\n'),false))

// The isolated consent frame shares the game keys and their intent colours.
const keys=read('game/buttons.css')+read('game/dialog-actions.css')
const consentFrame=publish('consent.html',read('tools/consent.html').replace('/* game keys */',()=>keys))

// Split only between classic scripts. Deferred tags retain document order and shared globals.
function hostedScripts() {
  const entry=scripts.findIndex(s=>s.file==='game/games.js')
  if(entry<0) throw Error('Missing game startup scripts')
  const parts=[]
  const bundle=(name,blocks)=>publish(name,["'use strict'",...blocks].join('\n;\n'))
  const chunk=blocks=>parts.push(bundle('factory-'+parts.length+'.js',blocks))
  let batch=[sprites(hostedArt)],size=Buffer.byteLength(batch[0])
  for(const {code} of scripts.slice(0,entry)) {
    const bytes=Buffer.byteLength(code)
    if(size+bytes>1_600_000) {
      chunk(batch)
      batch=[]
      size=0
    }
    batch.push(code)
    size+=bytes
  }
  if(batch.length) chunk(batch)

  // Only the public domain imports this optional module, after starting or resuming a company.
  const {consent,scopeRevision,purposeRevisions}=JSON.parse(read('tools/zaraz-consent.json'))
  const {active,providers,crossIndie}=JSON.parse(read('tools/newspaper-ads.json'))
  if(crossIndie&&(active!=='playgama'||!/^[a-f0-9-]{36}$/.test(crossIndie.appId)||
    !Object.hasOwn(consent.purposesWithTranslations,crossIndie.purpose)||
    Object.values(providers).some(provider=>provider.purpose===crossIndie.purpose)||
    ['ftdWeb1','ftdGame1'].includes(crossIndie.purpose))) throw Error('CrossIndie requires a public app ID and separate consent')
  if(active!=='off'&&!Object.hasOwn(providers,active)) throw Error('Unknown newspaper advertiser: '+active)
  const newspaperAd=active==='off'?null:{...providers[active],bidder:active}
  if(!Number.isSafeInteger(scopeRevision)||scopeRevision<1) throw Error('Missing consent scope revision')
  const purposeIds=Object.keys(consent.purposesWithTranslations).sort()
  for(const [id,revision] of Object.entries(purposeRevisions)) {
    if(!purposeIds.includes(id)||!Number.isSafeInteger(revision)||revision<2) throw Error('Invalid consent revision for '+id)
  }
  const scopeId=values=>createHash('sha256').update(JSON.stringify(values)).digest('hex').slice(0,16)
  const purposeScope=(revision,purposeRevision,id,provider)=>scopeId([revision,purposeRevision,id,provider])
  const providersByPurpose={ftdWeb1:'Cloudflare',ftdGame1:'Factory Tycoon Deluxe'}
  if(newspaperAd) providersByPurpose[newspaperAd.purpose]=newspaperAd.name
  if(crossIndie) providersByPurpose[crossIndie.purpose]='CrossIndie'
  if(purposeIds.some(id=>!providersByPurpose[id])) throw Error('Missing consent provider')
  const consentPurposes=Object.fromEntries(purposeIds.map(id=>[
    id,purposeScope(scopeRevision,purposeRevisions[id]??1,id,providersByPurpose[id])
  ]))
  const consentScope=scopeId([
    scopeRevision,active,newspaperAd?.name??null,newspaperAd?.purpose??null,crossIndie?.purpose??null,
    purposeIds,...purposeIds.filter(id=>purposeRevisions[id]).map(id=>[id,purposeRevisions[id]])
  ])
  // The releases before per-purpose records had three purposes, then added CrossIndie.
  const legacyPurposes=Object.fromEntries(Object.entries({ftdWeb1:'Cloudflare',ftdGame1:'Factory Tycoon Deluxe',
    VakN:'Playgama',oBmD:'CrossIndie'}).map(([id,name])=>[id,purposeScope(1,1,id,name)]))
  const services=bundle('factory-services.js',['const consentScope='+JSON.stringify(consentScope),'const consentCopy='+JSON.stringify(consent),
    'const consentPurposes='+JSON.stringify(consentPurposes),'const legacyPurposes='+JSON.stringify(legacyPurposes),
    'const newspaperAd='+JSON.stringify(newspaperAd),'const crossIndie='+JSON.stringify(crossIndie||null),
    read('game/zaraz.js'),read('game/web-analytics.js'),read('game/cross-indie.js'),
    read('game/prebid.js'),'export {connectConsent,loadAuction,loadCrossIndie,newspaperAd,crossIndie}'])

  // Keep the consent hook, gameId and startup together. Its microtask needs the restored game.
  const main=bundle('factory.js',[read('game/lang-consent.js'),read('game/paper-support.js'),...scripts.slice(entry).map(s=>s.code)])
  const tags=parts.map(src=>'<script defer src="'+src+'"></script>')
  tags.push('<script defer src="'+main+'" data-services="'+services+'" data-consent="'+consentFrame+'"></script>')
  return tags.join('\n  ')
}
const url='https://playftd.com/'

// Ship the same short log in the page and the hourly check. Archives without Git remain playable.
const log=spawnSync('git',['log','--topo-order','-40','--format=%H%x09%ct%x09%s'],{cwd:root,encoding:'utf8'})
if(log.status!==0&&process.env.GITHUB_ACTIONS) throw Error('Cannot read the release history')
const changes=log.status===0?log.stdout.trimEnd().split('\n').map(line=>{
  const [id,time,...title]=line.split('\t')
  return {id,time:Number(time),title:title.join(' ')}
}):[]
const historyJson=JSON.stringify(changes)
writeFileSync(new URL('changes.json',site),historyJson)

const cover='factory-tycoon-deluxe.jpg'
cpSync(new URL('art/'+cover,root),new URL(cover,site))

// Use the public title even when an active game puts a company name in the browser tab.
const name=html.match(/<title>([^<]+)<\/title>/)[1]
const description=html.match(/<meta name="description" content="([^"]+)">/)[1]
const image=url+cover
const imageAlt='Titelbild von '+name+' mit dem Chef, einer Blechdose und der Fabrik in Blechstadt'
const listing={
  '@context':'https://schema.org',
  '@graph':[
    {'@type':'WebSite',name,alternateName:'FTD',url},
    {'@type':'VideoGame',name,url,image,description,genre:'Wirtschaftssimulation',
      gamePlatform:'Web browser',playMode:'https://schema.org/SinglePlayer',
      inLanguage:['de','en','fr','it','es','ja','zh-Hans']}
  ]
}
const head=`  <link rel="canonical" href="${url}">
  <meta name="robots" content="max-image-preview:large">
  <meta name="crossindie-verification" content="6172bdfee009ed3144d6e8c5771a7365">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${name}">
  <meta property="og:locale" content="de_DE">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${name}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1672">
  <meta property="og:image:height" content="941">
  <meta property="og:image:alt" content="${imageAlt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${name}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${imageAlt}">
  <script type="application/ld+json">${JSON.stringify(listing)}</script>
  <script type="application/json" id="buildHistory">${historyJson.replaceAll('<','\\u003c')}</script>
  <link rel="stylesheet" href="${stylesheet}">
  ${hostedScripts()}`
publish('index.html',html.replace('</head>',()=>head+'\n</head>'))

// The notice is readable without loading the game, its storage or any advertising code.
publish('privacy.html',privacyPage(read))

writeFileSync(new URL('robots.txt',site),'User-agent: *\nAllow: /\n\nSitemap: '+url+'sitemap.xml\n')
writeFileSync(new URL('sitemap.xml',site),
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  ['','privacy.html'].map(path=>'<url><loc>'+url+path+'</loc></url>').join('')+'</urlset>\n')

// Embed both the tab and menu icons in the standalone file.
const png=file=>'data:image/png;base64,'+readFileSync(new URL(file,root)).toString('base64')
const offline=html.replace('<!-- running version -->',changes[0]?.id.slice(0,7)||'')
  .replace(/<link rel="(icon|apple-touch-icon|manifest)" href="([^"]+)"[^>]*>/g,(tag,rel,file)=>{
    if(rel!=='icon'||!file.endsWith('.png')) return ''
    return tag.replace(file,png(file))
  }).replace(/src="(icons\/[^"]+\.png)"/g,(_,file)=>'src="'+png(file)+'"')

// Keep the portable edition's style blocks separate and parse the sprite table before the game.
const inlineStyles=styles.map(css=>'<style>'+styleArt(css,true)+'</style>').join('\n')
const source=scripts.map(s=>s.code).join('\n;\n')
const inlineScripts=[sprites(art),source].map(js=>'<script>\n'+js+'\n</script>').join('\n')
writeFileSync(new URL('dist/Factory.html',root),offline.replace('</head>',()=>inlineStyles+'\n</head>')
  .replace('</body>',()=>inlineScripts+'\n</body>'))
