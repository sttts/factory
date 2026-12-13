'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const inventory=require('./staff-inventory.cjs')

test('each person has three lines and each independent exchange has at least two turns per speaker in every locale',()=>{
  const rows=inventory()
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  assert.equal(rows.filter(r=>r.category==='application').length,100)
  const talks=rows.filter(r=>r.category==='conversation')
  for(const row of rows) {
    if(row.category==='application') assert.equal(row.lines.length,3)
    else assert.ok(row.lines.length>=4&&row.lines.length%2===0,row.id)
    for(const text of row.lines) assert.ok(text.length===7&&text.every(line=>line.trim()),row.id)
  }
  for(let i=0;i<7;i++) assert.equal(new Set(talks.map(r=>r.lines.map(text=>text[i]).join('|'))).size,talks.length)
})

test('the same people recognise a repair after a reload and the original witness answers direct questions',()=>{
  const checks=model(`
    let s=startShift()
    s.presses[0].health=80
    s.presses[1].health=20
    const a=employee(s,5),b=employee(s,6)
    const chat=recordTalk(s,a,b,12,'door')
    const reply=askWorker(s,a,'work')
    b.goodwill=-28
    const shy=askWorker(s,b,'work')
    s=deserialize(serialize(s))
    s.presses[1].health=98
    const other=recordTalk(s,employee(s,3),employee(s,4),12,'pack')
    const thanks=recordTalk(s,employee(s,6),employee(s,5),12,'door')
    const again=recordTalk(s,employee(s,6),employee(s,5),12,'door')
    ;[chat.topic,reply.panel,shy.panel,other.topic!=='steadyBeat',thanks.topic,
      thanks.people[thanks.voice].serial===chat.people[chat.voice].serial,again.topic!=='steadyBeat']
  `)
  assert.deepEqual([...checks],['press','press1','overlays',true,'steadyBeat',true,true])
})

test('all production scenes are playable and observations stay tied to the current job',()=>{
  const missing=model(`
    const seen=new Set()
    function talk(s,a=5,b=6,place='door') {
      for(let i=0;i<180;i++) {
        const c=recordTalk(s,employee(s,a),employee(s,b),s.time+12,place)
        if((s.product!==0||s.presses.some(p=>p.removed))&&['lidStamp','tinSong','cans'].includes(c.topic)) throw Error(c.topic)
        if(s.product!==9&&['knots','grain'].includes(c.topic)) throw Error(c.topic)
        seen.add(c.topic)
      }
    }
    const s=startShift()
    s.cart.stopped=true
    s.waiting=8
    s.purchase=null
    s.objects.push(footprint('buffer',3,4,0))
    talk(s)
    talk(s,3,4,'pack')
    s.presses[0].service=4
    talk(s)
    for(const product of [1,9,16]) talk(startShift(null,product))
    const fix=(before,after)=>{
      const s=startShift()
      before(s)
      talk(s)
      after(s)
      talk(s)
    }
    fix(()=>{},s=>{s.presses[0].health=90;s.deliveries=2})
    fix(s=>{s.cart.stopped=true;s.chatting=true},s=>{buildDoor(s,6,0);s.cart.stopped=false;s.chatting=false})
    fix(s=>s.purchase=null,s=>s.stock[0]=10)
    fix(s=>s.waiting=6,s=>{s.waiting=0;s.deliveries=2})
    ;[...scriptRules].filter(([key,rule])=>rule.section==='production'&&!seen.has(key)).map(([key])=>key)
  `)
  assert.deepEqual([...missing],[])
})

test('the save remembers previously heard scripts for longer than the transcript list',()=>{
  const count=model(`
    let s=startShift()
    const keys=new Set()
    for(let i=0;i<25;i++) {
      if(i===14) s=deserialize(serialize(s))
      keys.add(recordTalk(s,employee(s,3),employee(s,4),12,'pack').topic)
    }
    if(s.conversations.filter(c=>c.history).length!==1) throw Error('repeated history')
    keys.size
  `)
  assert.equal(count,25)
})
