const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')

const copy=['i18n','lang-briefing','floor-lines','guide']

test('workers use eight observations and four useful replies per frequent subject in seven languages',()=>{
  const counts=model(`
    let observations=0,proposals=0
    const frequent=['chat','road','material','delivery','staff','busy','repair','wear','air','heat']
    for(const [kind,scene] of Object.entries(floorScenes)) {
      if(scene.observe.length>8||scene.observe.length<(frequent.includes(kind)?8:2)||
        scene.propose.length<(frequent.includes(kind)?4:2)) throw Error('Thin report '+kind)
      for(const lang of Object.keys(languageNames)) {
        const ids=[...scene.observe,...scene.propose,scene.fact]
        const lines=ids.map(id=>messages.get(id)[lang])
        if(lines.some(l=>!l||l.includes('{'))||new Set(lines).size!==ids.length) throw Error(kind+'/'+lang)
      }
      observations+=scene.observe.length
      proposals+=scene.propose.length
    }
    ;[observations,proposals]
  `,copy)
  assert.deepEqual([...counts],[95,52])
})

test('only a new knock chooses a line, keeping it through reload and using fresh proposals across speakers',()=>{
  const result=model(`
    let s=startShift()
    s.briefings={next:3,count:0,bonuses:0,heard:[]}
    for(const [kind,scene] of Object.entries(floorScenes)) {
      const t={kind}
      const heard=new Set(),proposals=new Set()
      for(let i=0;i<3*scene.observe.length;i++) {
        if(i%scene.observe.length===0) {
          heard.clear()
          proposals.clear()
        }
        const w=s.workers[(i+2)%s.workers.length],b=s.briefings
        b.count++
        const v=b.current={key:kind+'-',serial:w.serial,phase:'knock',start:s.time}
        startFloorLine(s,b,v,w)
        const before=serialize(s)
        startFloorLine(s,b,v,w)
        const line=floorLine(s,v,t,'observe'),reply=floorLine(s,v,t,'propose')
        if(serialize(s)!==before) throw Error('State changed on redraw '+kind)
        if(!scene.observe.includes(line)||!scene.propose.includes(reply)) throw Error('Missing spoken line '+kind)
        if(heard.has(line)) throw Error('Repeated observation '+kind)
        heard.add(line)
        if(i%scene.observe.length<scene.propose.length&&proposals.has(reply)) throw Error('Repeated proposal '+kind)
        proposals.add(reply)
        if(i%scene.observe.length===0) {
          s=deserialize(before)
          const next=s.briefings.current
          if(line!==floorLine(s,next,t,'observe')||reply!==floorLine(s,next,t,'propose')) throw Error('Reload '+kind)
        }
      }
      s.briefings.current.voice=8
      s=deserialize(serialize(s))
      if(!scene.observe.includes(floorLine(s,s.briefings.current,t,'observe'))) throw Error('Legacy reminder '+kind)
    }
    ;[s.briefings.voices.heat,s.briefings.voices.chat]
  `,copy)
  assert.deepEqual([...result],[255,255])
})

test('a witness adapts to trust and money, and a second passage is never sold twice',()=>{
  const result=model(`
    const s=startShift(),w=s.workers[0],t={kind:'chat'}
    const hear=goodwill=>{
      const b=s.briefings={count:0},v={serial:w.serial,key:'chat-'}
      startFloorLine(s,b,v,{...w,goodwill})
      return v
    }
    const quiet=hear(-28),blunt=hear(40)
    const door=floorLine(s,quiet,t,'propose')
    s.money=0
    const noCash=floorLine(s,quiet,t,'propose')
    s.money=200
    s.doors.add(6)
    ;[quiet.voice<4,blunt.voice>=4,door.includes('zweite Tür'),noCash.includes('Pausen'),
      noCash===floorLine(s,quiet,t,'propose'),floorLine(s,quiet,{kind:'raise'},'observe')]
  `,copy)
  assert.deepEqual([...result],[true,true,true,true,true,''])
})
