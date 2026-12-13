// Create a portable copy of the exact offline game, including each individually addressable PNG.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'

const root=new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')

// Match the on-screen size of each prop, allowing for zoom and multiple views per vehicle sheet.
// Keep the full set below seven million decoded pixels on phones (tests/touch.py).
const widths={
  werklaster:864,kleinlaster:656,abbiegen:512,spedition:896,strassenverkehr:784,radfahrer:256,eroller:240,
  jahrgaenge:640,frontlenker:672,verkehrstechnik:824,
  laster:680,pritsche:568,limousine:388,werkswagen:400,motorrad:304,
  kuestenfrachter:728,rangierlok:512,sportflugzeug:488,schlepper:360,
  rettungsdienst:472,schuppen:868,busch:208,holzstuhl:184,werkbank:328,linde:448,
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

// Move scripts to the end of the document so all UI nodes exist when the application starts.
const scripts=[]
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+read(file)+'</style>')
  .replace('url(title.webp)','url(data:image/webp;base64,'+readFileSync(new URL('game/title.webp',root)).toString('base64')+')')
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    scripts.push(read(file))
    return ''
  })
const source=scripts.join('\n;\n').replace("img.src = 'game/sprites/'+name+'.png'","img.src = images['game/sprites/'+name+'.png']")
const program='<script>\nconst images='+JSON.stringify(art)+'\n</script>\n<script>\n'+source+'\n</script>\n'
mkdirSync(new URL('dist/',root),{recursive:true})
writeFileSync(new URL('dist/Factory.html',root),html.replace('</body>',()=>program+'</body>'))
