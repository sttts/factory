const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

const readDesk=code=>model(code,['i18n','lang-action-help','lang-satire','lang-hilde','lang-guidance','office-lines'])

test('Hilde speaks about the actual decision, with repeat protection in each language',()=>{
  const counts=readDesk(`
    const situations={
      firstAuto:{topic:'first'},unprofitable:{topic:'order',hold:'Voraussichtlich unrentabel'},
      deliveryRisk:{topic:'order',hold:'Liefertermin gefährdet'},fundingGap:{topic:'order',shortfall:10},
      first:{},premium:{},order:{},supply:{},payment:{},cash:{risk:'forecast'},research:{},invoice:{},board:{},expansion:{},recovery:{},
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
      s.autoOrder=key==='firstAuto'
      if(officeSubject(s,item)!==key) throw Error(key)
      const n=officeLines[key].length,original=JSON.stringify(s)
      for(const lang of Object.keys(languageNames)) {
        setLanguage(lang)
        const lead=new Set(),proposals=new Set(),rounds=new Set()
        let last
        for(let i=0;i<4*n;i++) {
          const quote=officeLine(s,item.topic,i,item)
          if(quote!==officeLine(structuredClone(s),item.topic,i,item)) throw Error('unstable '+key)
          for(const sentence of quote.split('\\n')) {
            if(!messages.get(sentence)?.[lang]) throw Error(key+' '+lang+' '+sentence)
          }
          const [text,move]=tr('„'+quote+'“').slice(1,-1).trim().split('\\n')
          if(!text||/[{}@]/.test(text)) throw Error('incomplete '+key)
          if(text===last||lead.has(text)) throw Error('repeated '+key+' '+lang+' '+i)
          last=text
          lead.add(text)
          if(lead.size===n) {
            rounds.add([...lead].join('|'))
            lead.clear()
          }
          if(move) proposals.add(move)
        }
        if(n>2&&rounds.size<2) throw Error('unshuffled '+key+' '+lang)
        if(!messages.get(officeLine(s,'unlisted',0))?.[lang]) throw Error('missing fallback '+lang)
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
      assert.ok(count>=(key==='cash'?32:8),key)
      assert.equal(moves,key==='cash'?8:4,key)
    }
  }
})
