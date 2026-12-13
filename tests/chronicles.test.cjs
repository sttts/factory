'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const inventory=require('./chronicle-inventory.cjs')

test('each of the fifty stories has a real trigger and two distinct paths in all seven editions',()=>{
  const results=model(`
    function setup(id) {
      const s=startShift(),w=s.workers[0],p=plantAt(s,1)
      const i={month:69,qty:36,product:0,late:false},c={orders:1,history:[i],late:0}
      s.month=70
      s.network.clients[customers[0]]=c
      const next=()=>{c.orders++}
      const object=type=>()=>s.objects.push({type})
      const refusal=()=>s.visits={refusals:{1:s.month}}
      const control=()=>{p.owned=true;p.shares=51}
      switch(id) {
        case 'evening': s.hours=10; return [s,()=>s.hours=8]
        case 'envelope': s.wage=85; return [s,()=>s.wage=100]
        case 'course': w.joined=69; return [s,()=>w.ability++]
        case 'coat': s.smoking='Verbot'; return [s,()=>s.smoking='Hof']
        case 'bench': return [s,object('seat')]
        case 'lunch': s.mood=60; return [s,()=>s.dinner={month:s.month}]
        case 'veteran': return [s,()=>w.ability++]
        case 'union': s.union=true; return [s,()=>s.pact={until:82}]
        case 'listening': w.request={key:'hours',month:69}; return [s,()=>{w.heard=true;w.answerMonth=70}]
        case 'apprentice': w.interview={asked:['how','why']}; w.joined=69; return [s,()=>w.goodwill=2]
        case 'knock': return [s,()=>s.presses[0].health=100]
        case 'gauge': s.presses[1].auto=false; return [s,()=>s.presses[1].auto=true]
        case 'delay': s.cart.waits=1; return [s,()=>s.doors.add(6)]
        case 'empty': s.purchase=null;s.presses[0].state='Material fehlt';return [s,()=>s.stock[0]++]
        case 'cushion': s.waiting=3;return [s,object('buffer')]
        case 'night': s.incident={kind:'Stromausfall'};return [s,object('gen')]
        case 'red': s.money=-3;return [s,()=>s.money=20]
        case 'ink': s.debt=100;return [s,()=>s.debt--]
        case 'drawing': s.research={id:1};return [s,()=>s.skills.push(1)]
        case 'lawyer': s.completedResearch=1;return [s,()=>s.patents={lawyers:1}]
        case 'sample': return [s,next]
        case 'second': c.orders=2;return [s,()=>c.contract={start:71}]
        case 'watch': i.late=true;c.late=1;return [s,next]
        case 'crate': return [s,()=>{next();i.qty=120}]
        case 'returns': i.qty=120;return [s,next]
        case 'colour': return [s,()=>s.skills.push(2)]
        case 'catalogue': s.skills.push(1,2);return [s,()=>{next();i.product=2}]
        case 'season': c.contract={start:68,end:72,interval:2};return [s,()=>c.contract.renewal={}]
        case 'depot': c.orders=3;s.network.upgrades.push(railTech);return [s,()=>s.rail={received:24}]
        case 'yearbook': i.month=50;return [s,next]
        case 'chair': refusal();return [s,control]
        case 'bid': p.offer={amount:500};return [s,control]
        case 'vote': p.shares=10;return [s,control]
        case 'keys': control();return [s,()=>p.director=true]
        case 'roof': control();return [s,()=>p.level=2]
        case 'handshake': p.rival={trust:2};return [s,()=>p.rival.trust=tourTrust]
        case 'tour': p.rival={trust:tourTrust};return [s,()=>p.rival.tourUntil=73]
        case 'rescue': refusal();p.rival={cash:-3};return [s,()=>p.rival.cash=2]
        case 'nameplate': return [s,()=>p.shares=10]
        case 'sister': control();return [s,()=>p.shares=100]
        case 'fence': return [s,()=>[4,5,6].forEach(x=>s.objects.push({type:'fence',x,y:9}))]
        case 'wind': s.fumes=30;return [s,()=>s.fumes=0]
        case 'river': s.water.pollution=40;return [s,()=>s.water.pollution=20]
        case 'well': s.water.well=true;s.water.level=50;return [s,()=>s.water.well=false]
        case 'filter': s.month=260;s.water.last.smoke=20;return [s,object('filter')]
        case 'return': s.declaration=90;return [s,()=>s.declaration=100]
        case 'fire': s.incident={kind:'Feuer'};return [s,()=>s.mayor={met:70,action:'donate'}]
        case 'paws': s.mayor={met:69,action:'shelter'};return [s,()=>{s.month++;s.mayor.met=71}]
        case 'balcony': s.mayor={remaining:6,met:69};return [s,()=>s.mayor={met:70,action:'donate'}]
        case 'launch': s.skills.push(14);return [s,()=>s.water.dock=true]
      }
    }
    const covered=[]
    for(const [id,r] of factoryTales) {
      const [s,act]=setup(id),data=r.open(s)
      if(!data) throw Error(id+' missing opener')
      const e={id,month:s.month,...data}
      s.chronicle=[e]
      if(taleOutcome(s,e)) throw Error(id+' opened resolved')
      const missed=structuredClone(s)
      missed.month+=r.months
      closeTales(missed)
      if(missed.chronicle[0].result!=='no') throw Error(id+' negative')
      act()
      closeTales(s)
      if(e.result!=='yes') throw Error(id+' positive')
      validateChronicle(s,()=>{throw Error(id+' invalid')})
      covered.push(id)
    }
    covered
  `)
  assert.equal(results.length,50)
  const pages=inventory()
  assert.equal(pages.length,50)
  for(const entry of pages) {
    for(let i=0;i<7;i++) assert.equal(new Set(entry.lines.map(v=>v[i])).size,3)
  }
})

test('old saves keep a blank journal, active stories round trip and arbitrary redraws cannot change the choice',()=>{
  assert.equal(model(`
    const s=deserialize(serialize(startShift({directorName:"O'Neil",companyName:'Druck & Falz'})))
    if(s.chronicle) throw Error('invented a past')
    const seed=s.seed
    advanceChronicle(s)
    const snapshot=serialize(s)
    for(let i=0;i<10;i++) advanceChronicle(s)
    const restored=deserialize(snapshot),e=restored.chronicle[0]
    restored.identity.companyName='New'
    s.seed===seed&&snapshot===serialize(s)&&e.identity.companyName==='Druck & Falz'&&!startShift().chronicle
  `),true)
})

test('retired speakers, different companies and failed bids cannot inherit a pending outcome',()=>{
  model(`
    const s=startShift()
    s.hours=10
    advanceChronicle(s)
    const e=s.chronicle[0]
    s.workers.shift()
    closeTales(s)
    if(e.result!=='gone') throw Error('ghost employee')
    const p=plantAt(s,1)
    p.offer={amount:500}
    s.month++
    advanceChronicle(s,true)
    p.offer=null
    closeTales(s)
    if(s.chronicle[0].result!=='no') throw Error('bid')
    p.shares=10
    const vote={id:'vote',month:s.month,...factoryTales.get('vote').open(s)}
    p.charter={kind:1,variant:1,opens:1970}
    if(taleOutcome(s,vote)!=='gone') throw Error('new company')
    for(const bad of [{id:'missing'},e,{id:'apprentice',month:0}]) {
      const state={...s,chronicle:[...s.chronicle,bad]}
      let caught=false
      try {validateChronicle(state,()=>{throw Error()})} catch {caught=true}
      if(!caught) throw Error('invalid history')
    }
  `)
})
