// Create a portable copy of the exact offline game, including each individually addressable PNG.
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {cpSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {privacyPage} from './privacy/page.mjs'

const root=new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')

// Match the on-screen size of each prop, allowing for zoom and multiple views per vehicle sheet.
// Keep the full set below seven million decoded pixels on phones (tests/touch.py).
const widths={
  werklaster:864,kleinlaster:656,abbiegen:512,spedition:896,strassenverkehr:784,radfahrer:256,'radfahrer-ruecken':256,eroller:240,
  jahrgaenge:640,frontlenker:672,verkehrstechnik:824,
  laster:680,pritsche:568,limousine:388,werkswagen:400,motorrad:304,
  kuestenfrachter:728,rangierlok:512,sportflugzeug:488,schlepper:360,
  rettungsdienst:472,schuppen:784,busch:208,holzstuhl:184,werkbank:328,linde:448,
  'chef-stein':168,'chef-kupfer':220,'chef-gold':300
}
const art={}
for(const file of readdirSync(new URL('game/sprites/',root))) {
  if(!file.endsWith('.png')) continue
  const path='game/sprites/'+file
  // Embed a smaller WebP copy when the native encoder is available. Preserve the full alpha channel.
  const source=new URL(path,root)
  const width=widths[file.slice(0,-4)]??512
  const encoded=spawnSync('cwebp',['-quiet','-q','92','-alpha_q','100','-resize',String(width),'0',fileURLToPath(source),'-o','-'],{maxBuffer:8000000})
  if(encoded.error&&encoded.error.code!=='ENOENT') throw encoded.error
  if(encoded.status>0) throw Error(encoded.stderr.toString())
  const webp=encoded.status===0
  art[path]='data:image/'+(webp?'webp':'png')+';base64,'+(webp?encoded.stdout:readFileSync(source)).toString('base64')
}

// Collect the styles and scripts in document order for both editions.
function embedArt(_,name) {
  const image=readFileSync(new URL('game/'+name,root)).toString('base64')
  return 'url(data:image/webp;base64,'+image+')'
}
const styles=[],scripts=[]
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>{
    styles.push(read(file).replace(/url\(([\w-]+\.webp)\)/g,embedArt))
    return ''
  })
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    scripts.push(read(file))
    return ''
  })
const sprites='const images='+JSON.stringify(art)
const source=scripts.join('\n;\n').replace("img.src = 'game/sprites/'+name+'.png'","img.src = images['game/sprites/'+name+'.png']")

// Keep the manifest and launcher icons beside the game on GitHub Pages, even under a project subpath.
const site=new URL('dist/site/',root)
mkdirSync(site,{recursive:true})
for(const path of ['favicon.ico','icons','site.webmanifest','ads.txt','press-preview.html']) {
  cpSync(new URL(path,root),new URL(path,site),{recursive:true})
}

// Keep the public HTML small enough for link previews and crawlers, including the fallback text.
function bundle(name,content) {
  const version=createHash('sha256').update(content).digest('hex').slice(0,16)
  writeFileSync(new URL(name,site),content)
  return name+'?v='+version
}
// The release illustration is fetched only when Hilde actually announces an update.
cpSync(new URL('game/release-media.webp',root),new URL('release-media.webp',site))
const stylesheet=bundle('factory.css',[...styles,read('game/paper-consent.css'),read('game/releases.css')].join('\n'))

// Only the hosted edition can offer third-party banners. The portable game stays self-contained.
const script=bundle('factory.js',["'use strict'",sprites,read('tools/inmobi-choice.js'),read('game/paper-support.js'),source].join('\n;\n'))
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
  <script defer src="${script}"></script>`
writeFileSync(new URL('index.html',site),html.replace('</head>',()=>head+'\n</head>'))

// The notice is readable without loading the game, its storage or any advertising code.
cpSync(new URL('game/hilde.webp',root),new URL('hilde.webp',site))
writeFileSync(new URL('privacy.html',site),privacyPage(read))
writeFileSync(new URL('robots.txt',site),'User-agent: *\nAllow: /\n\nSitemap: '+url+'sitemap.xml\n')
writeFileSync(new URL('sitemap.xml',site),
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
  ['','privacy.html'].map(path=>'<url><loc>'+url+path+'</loc></url>').join('')+'</urlset>\n')

// Embed both the tab and menu icons in the standalone file.
const png=file=>'data:image/png;base64,'+readFileSync(new URL(file,root)).toString('base64')
const offline=html.replace(/<link rel="(icon|apple-touch-icon|manifest)" href="([^"]+)"[^>]*>/g,(tag,rel,file)=>{
  if(rel!=='icon'||!file.endsWith('.png')) return ''
  return tag.replace(file,png(file))
}).replace(/src="(icons\/[^"]+\.png)"/g,(_,file)=>'src="'+png(file)+'"')

// Keep the portable edition's style blocks separate and parse the sprite table before the game.
const inlineStyles=styles.map(css=>'<style>'+css+'</style>').join('\n')
const inlineScripts=[sprites,source].map(js=>'<script>\n'+js+'\n</script>').join('\n')
writeFileSync(new URL('dist/Factory.html',root),offline.replace('</head>',()=>inlineStyles+'\n</head>')
  .replace('</body>',()=>inlineScripts+'\n</body>'))
