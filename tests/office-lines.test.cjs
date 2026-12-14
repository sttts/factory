const assert=require('node:assert/strict')
const test=require('node:test')
const {readFileSync}=require('node:fs')
const model=require('./model.cjs')

// Load the same diary translations as reception and provide an empty call catalogue.
function readDesk(code) {
  const script=readFileSync(require.resolve('../game/office-lines.js'),'utf8')
  return model('const officeLines={}\n'+script+'\n'+code,['i18n','lang-action-help','lang-satire','lang-hilde'])
}

test('Hilde speaks about the actual decision, with repeat protection in each language',()=>{
  const counts=readDesk(`
    const situations={
      order:{},supply:{},payment:{},cash:{risk:'forecast'},research:{},invoice:{},board:{},expansion:{},recovery:{},
      due:{topic:'order',urgent:{left:1}},late:{topic:'order',urgent:{left:0}},
      incoming:{topic:'supply',next:{}},gap:{topic:'supply',next:{},gap:{}},
      broken:{topic:'cash',risk:'broken'},arrears:{topic:'cash',risk:'arrears'},
      paid:{topic:'recovery'},kept:{topic:'recovery'},
      upgrade:{topic:'expansion',upgrade:{}},delegate:{topic:'expansion',role:'director'},stake:{topic:'expansion',plant:{}}
    }
    const stats={}
    for(const [key,details] of Object.entries(situations)) {
      const item={topic:key,...details}
      const s={network:{district:{seed:135}},month:9,hilde:['kept','paid'].includes(key)?{[key]:9}:{}}
      if(officeSubject(s,item)!==key) throw Error(key)
      const n=officeLines[key].length,original=JSON.stringify(s)
      for(const lang of Object.keys(languageNames)) {
        setLanguage(lang)
        const lead=new Set(),proposals=new Set()
        for(let i=0;i<n;i++) {
          const quote=officeQuip(s,item,i)
          if(quote!==officeQuip(structuredClone(s),item,i)) throw Error('unstable '+key)
          for(const sentence of quote.split('\\n')) {
            if(!messages.get(sentence)?.[lang]) throw Error(key+' '+lang+' '+sentence)
          }
          const [text,move]=tr('„'+quote+'“').slice(1,-1).trim().split('\\n')
          if(!text||/[{}@]/.test(text)) throw Error('incomplete '+key)
          lead.add(text)
          if(move) proposals.add(move)
        }
        if(lead.size!==n||officeQuip(s,item,n)!=='') throw Error('repeated '+key+' '+lang)
        if(stats[key]&&stats[key][1]!==proposals.size) throw Error('missing proposal '+key+' '+lang)
        stats[key]=[n,proposals.size]
      }
      if(JSON.stringify(s)!==original) throw Error('changed simulation '+key)
    }
    stats
  `)
  for(const [key,[count,moves]] of Object.entries(counts)) {
    assert.ok(count>=2,key)
    if(['order','supply','payment','cash','research'].includes(key)) {
      assert.ok(count>=8,key)
      assert.equal(moves,4,key)
    }
  }
})
