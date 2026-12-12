// Create a portable copy of the exact offline game, including each individually addressable PNG.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'

const root=new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')

// Match the on-screen size of each prop, allowing for zoom and multiple views per vehicle sheet.
// Keep the full set below seven million decoded pixels on phones (tests/touch.py).
const widths={
  werklaster:984,kleinlaster:736,abbiegen:576,spedition:1128,strassenverkehr:928,
  laster:736,pritsche:608,limousine:448,werkswagen:480,motorrad:320,
  kuestenfrachter:896,rangierlok:624,sportflugzeug:608,schlepper:448,
  rettungsdienst:504,schuppen:992,busch:224,holzstuhl:208,werkbank:384,
  'chef-stein':192,'chef-kupfer':256,'chef-gold':352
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
  .replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    scripts.push(read(file))
    return ''
  })
const source=scripts.join('\n;\n').replace("img.src = 'game/sprites/'+name+'.png'","img.src = images['game/sprites/'+name+'.png']")
const program='<script>\nconst images='+JSON.stringify(art)+'\n</script>\n<script>\n'+source+'\n</script>\n'
mkdirSync(new URL('dist/',root),{recursive:true})
writeFileSync(new URL('dist/Factory.html',root),html.replace('</body>',()=>program+'</body>'))
