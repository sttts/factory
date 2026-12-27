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
  for(const section of ['production','pay','breaks','conditions','customers','district']) {
    assert.ok(talks.filter(r=>r.section===section).length>=50,section)
  }
  for(const row of rows) {
    if(row.category==='application') assert.equal(row.lines.length,3)
    else assert.ok(row.lines.length>=4&&row.lines.length%2===0,row.id)
    for(const text of row.lines) assert.ok(text.length===7&&text.every(line=>line.trim()),row.id)
  }
  for(let i=0;i<7;i++) {
    for(const line of [0,-1]) assert.equal(new Set(talks.map(r=>r.lines.at(line)[i])).size,talks.length)
    assert.equal(new Set(talks.map(r=>r.lines.map(text=>text[i]).join('|'))).size,talks.length)
  }
})

test('the original witness recognises the repair after reload while direct reports stay local',()=>{
  const checks=model(`
    let s=startShift()
    s.presses[0].health=80
    s.presses[1].health=20
    const a=employee(s,5),b=employee(s,6)
    const chat=recordTalk(s,a,b,12,'door')
    const local=askWorker(s,a,'work')
    const operator=employee(s,1)
    const risk=askWorker(s,operator,'work')
    const action=askWorker(s,operator,'idea',risk).action[1]
    const press=action==='deskMachine:'+shiftKey(s,s.presses[1])
    s=deserialize(serialize(s))
    s.presses[1].health=98
    const other=recordTalk(s,employee(s,3),employee(s,4),12,'pack')
    const thanks=recordTalk(s,employee(s,6),employee(s,5),12,'door')
    const again=recordTalk(s,employee(s,6),employee(s,5),12,'door')
    ;[chat.topic,local.voice,risk.floor.id,press,other.topic!=='steadyBeat',thanks.topic,
      thanks.people[thanks.voice].serial===chat.people[chat.voice].serial,again.topic!=='steadyBeat']
  `)
  assert.deepEqual([...checks],['press','quiet','press:1',true,true,'steadyBeat',true,true])
})

test('the press operator names the worn machine or recommends a walk when wary',()=>{
  const answers=model(`
    const s=startShift(),operator=employee(s,1)
    s.presses[0].health=80
    s.presses[1].health=30
    const reply=askWorker(s,operator,'work')
    operator.goodwill=-18
    const shy=askWorker(s,operator,'work')
    ;[reply.panel,shy.panel]
  `)
  assert.deepEqual([...answers],['press1','overlays'])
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

test('all work conditions have observable triggers. Symptoms, certificates and complaints stay with the right person',()=>{
  const results=model(`
    const seen=new Set()
    const base=()=>{
      const s=startShift()
      for(const post of [5,6]) Object.assign(employee(s,post),{onDuty:true,agent:{x:post,y:5,dx:0,dy:0,frac:0}})
      return s
    }
    const speak=(s,place='door')=>{
      const c=recordTalk(s,employee(s,5),employee(s,6),s.time+12,place)
      const script=scriptRules.get(c.topic)
      if(script?.roles&&c.people[c.voice].serial!==6) throw Error(c.topic+' '+script.roles)
      seen.add(c.topic)
      return c.topic
    }
    const s=base()
    Object.assign(s,{hours:12,closeCalls:1,endangered:6,smoking:'Verbot',time:30,
      air:{[cell(6,5)]:[coughLevel,sweatLevel]}})
    Object.assign(employee(s,6),{trait:2,firstAid:true,fireSafety:true})
    const extra=candidate(s)
    s.workers.push({...extra,onDuty:false})
    for(let i=0;i<200;i++) speak(s)
    s.smoking='Halle'
    for(let i=0;i<150;i++) speak(s)
    s.smoking='Hof'
    for(let i=0;i<150;i++) speak(s)
    for(const pastime of ['wipe','care','read','doze','cot']) {
      const idle=employee(s,1)
      Object.assign(idle,{agent:{x:4,y:4},onDuty:true,pastime})
      for(let i=0;i<150;i++) speak(s)
    }
    const fix=(before,after,source,target,place)=>{
      const s=base()
      before(s)
      for(let i=0;i<180;i++) {
        if(speak(s)!==source) continue
        after(s)
        if(speak(s,place)!==target) throw Error(target)
        return
      }
      throw Error(source)
    }
    fix(s=>s.hours=10,s=>s.hours=8,'overtime','earlyHome')
    fix(s=>s.air={[cell(6,5)]:[coughLevel,0]},s=>delete s.air,'fumes','freshShirt')
    fix(s=>s.air={[cell(6,5)]:[0,sweatLevel]},s=>delete s.air,'heat','coolRoom')
    fix(s=>{s.closeCalls=1;s.endangered=6},s=>s.objects.push(...[5,6,7].map(x=>({type:'fence',x,y:9}))), 'safety','safeWalk')
    fix(s=>{s.smoking='Verbot';employee(s,6).trait=2},s=>s.smoking='Hof','spareMinute','courtyard')
    fix(()=>{},s=>s.objects.push({type:'seat'}),'stool','firstSeat','bench')
    const missing=[...scriptRules].filter(([key,rule])=>rule.section==='conditions'&&!seen.has(key)).map(([key])=>key)
    const clean=base()
    clean.air={[cell(1,1)]:[coughLevel,sweatLevel]}
    clean.workers.push({...extra,onDuty:false})
    const unrelated=new Set()
    for(let i=0;i<180;i++) {
      const key=speak(clean)
      if(['heat','fumes'].includes(key)||scriptRules.get(key)?.section==='conditions') unrelated.add(key)
    }
    ;[missing,Array.from(unrelated)]
  `)
  assert.deepEqual([...results[0]],[])
  assert.deepEqual([...results[1]],[])
})

test('newcomers speak first about joining, friends recognise each other, and wary employees can confide in private',()=>{
  const results=model(`
    let s=startShift()
    s.month=2
    s.time=MONTH*2
    s.objects.push(footprint('seat',3,4,0))
    hire(s,0)
    const newcomer=s.workers.at(-1),veteran=employee(s,5)
    newcomer.goodwill=-22
    const seen=new Set()
    for(const mood of [30,90]) {
      s.mood=mood
      if(mood>50) newcomer.goodwill=28
      for(let i=0;i<200;i++) {
        const c=recordTalk(s,veteran,newcomer,s.time+15,'bench')
        const rule=scriptRules.get(c.topic)
        if(rule?.section!=='breaks') continue
        if(rule.speaker===newestHire&&c.people[c.voice].serial!==newcomer.serial) throw Error(c.topic)
        if(c.topic==='braveFace'&&c.people[c.voice].trust>=40) throw Error('wrong speaker')
        seen.add(c.topic)
      }
    }
    const missing=[...scriptRules].filter(([key,rule])=>rule.section==='breaks'&&!seen.has(key))
    s.month+=4
    s.time+=4*MONTH
    const eligible=eligibleScripts(s,{pair:[veteran,newcomer],people:[rapport(s,veteran),rapport(s,newcomer)],
      place:'floor',air:[[0,0],[0,0]],heard:-1},s.conversations)
    ;[missing.map(([key])=>key),eligible.includes('firstDay'),eligible.includes('benchSlat'),eligible.includes('braveFace')]
  `)
  assert.deepEqual([...results[0]],[])
  assert.deepEqual([...results].slice(1),[false,false,false])
})

test('only the person who earned the first promotion claims it. Resolved requests replace old grievances',()=>{
  const results=model(`
    let s=startShift()
    hire(s,0)
    train(s,s.workers.at(-1))
    s.time=MONTH
    monthEnd(s)
    s=deserialize(serialize(s))
    const worker=s.workers.at(-1),veteran=employee(s,5)
    const seen=new Set()
    const meet=()=>{
      const c=recordTalk(s,veteran,worker,s.time+15,'floor')
      const script=scriptRules.get(c.topic)
      if(script?.section==='pay') {
        if(script.speaker&&!script.followUp&&c.people[c.voice].serial!==worker.serial) throw Error(c.topic)
        seen.add(c.topic)
      }
      return c.topic
    }
    worker.goodwill=40
    veteran.goodwill=-28
    s.money=-2
    s.union=true
    s.listing={}
    s.network.plants[0].owned=true
    for(let i=0;i<200;i++) meet()
    s.wage=80
    for(let i=0;i<200;i++) {
      if(meet()!=='wages') continue
      s.wage=100
      if(meet()!=='fairRaise') throw Error('missed raise')
      break
    }
    s.wage=80
    worker.request={key:'wage',month:s.month}
    s.month+=3
    followUp(s,worker)
    for(let i=0;i<200;i++) meet()
    s.wage=120
    if(recentReview(worker,s,false)) throw Error('stale complaint')
    worker.request={key:'wage',month:s.month}
    followUp(s,worker)
    for(let i=0;i<200;i++) meet()
    const missing=[...scriptRules].filter(([key,rule])=>rule.section==='pay'&&!seen.has(key))
    ;[missing.map(([key])=>key),worker.advancement.month,worker.advancement.level===worker.ability]
  `)
  assert.deepEqual([...results[0]],[])
  assert.deepEqual([...results].slice(1),[1,true])
})

test('specific repairs outlive the notebook and corrupted personal memories never load',()=>{
  const results=model(`
    let s=startShift()
    const chat=recordTalk(s,employee(s,5),employee(s,6),12,'door')
    s.presses[0].health=100
    for(let i=0;i<20;i++) recordTalk(s,employee(s,3),employee(s,4),12,'pack')
    s=deserialize(serialize(s))
    const other=recordTalk(s,employee(s,3),employee(s,4),12,'pack')
    const reply=recordTalk(s,employee(s,5),employee(s,6),12,'door')
    ;[chat.topic,s.conversations.some(c=>c.id===chat.id),other.topic!=='steadyBeat',reply.topic]
  `)
  assert.deepEqual([...results],['press',false,true,'steadyBeat'])
  for(const damage of ["c.history.push('invented')","c.notes[0].speakers=[5,5]",
      "c.notes[0].key='missing'","s.workers[4].advancement={month:0,level:6}","s.workers[6].answerKey='lost'"]) {
    assert.throws(()=>model(`
      const s=startShift(),c=recordTalk(s,employee(s,5),employee(s,6),12,'door')
      ${damage}
      deserialize(serialize(s))
    `),/Dateiformat/)
  }
})

test('customers remember repeated orders, penalty deductions differ from receivables, and only the right job speaks for dispatch',()=>{
  const results=model(`
    const seen=new Set(),s=startShift()
    const meet=(a=employee(s,5),b=employee(s,6))=>{
      const c=recordTalk(s,a,b,s.time+15,'door')
      const script=scriptRules.get(c.topic)
      if(script?.section==='customers') {
        if(script.speaker&&!script.followUp&&c.people[c.voice].serial!==b.serial) throw Error(c.topic)
        seen.add(c.topic)
      }
      return c.topic
    }
    const clean=new Set()
    for(let i=0;i<200;i++) clean.add(meet())
    s.shortage=1
    s.purchase.vendor=2
    s.orderQueue.push({...s.contracts[1],due:1},{...s.contracts[0],due:0,standing:true})
    s.network.clients[s.job.name]={orders:3,late:1}
    s.lastBill={month:0,due:1,penalty:5,name:s.job.name}
    s.accounts.push({month:1,name:s.job.name})
    for(let i=0;i<220;i++) meet()
    s.purchase.vendor=null
    s.purchase.source=1
    s.shortage=0
    s.lastReceipt=0
    s.lastBill={month:0,due:1,penalty:0,name:s.job.name}
    const fixed=[meet(),meet()]
    for(let i=0;i<220;i++) meet()
    const driver={...candidate(s),job:'Transport'},packer={...candidate(s),job:'Verpackung'}
    for(let i=0;i<220;i++) meet(packer,driver)
    s.month=2
    const late=lateInvoice(s)||currentInvoice(s)
    const missing=[...scriptRules].filter(([key,rule])=>rule.section==='customers'&&!seen.has(key))
    ;[missing.map(([key])=>key),fixed.sort(),!!late,
      ['fourLots','repeatLabel','lateStamp','fastParcel','calendarDebt','dateStamp','fullPrice'].some(k=>clean.has(k))]
  `)
  assert.deepEqual([...results[0]],[])
  assert.deepEqual([...results[1]],['fullLot','paidInFull'])
  assert.deepEqual([...results].slice(2),[false,false])
})

test('the changing district uses the actual calendar, research lead, patent office and installed machinery',()=>{
  const results=model(`
    const seen=new Set(),s=startShift()
    const meet=()=>{
      const c=recordTalk(s,employee(s,5),employee(s,6),s.time+15,'door')
      const script=scriptRules.get(c.topic)
      if(script?.section==='district') {
        if(script.era) {
          const [first,end]=script.era.split('–').map(n=>parseInt(n))
          if(year(s)<first||year(s)>end) throw Error(c.topic+' in '+year(s))
        }
        seen.add(c.topic)
      }
    }
    const run=()=>{for(let i=0;i<200;i++) meet()}
    const january=y=>{
      s.month=releaseMonth(y)
      s.time=s.month*MONTH
      adoptStandards(s)
      publish(s)
    }
    run()
    const tooSoon=['phoneLens','scooterPark','craneHook','robotName','railWatch','rollerSong','stampFee','exclusiveDoor'].some(k=>seen.has(k))
    s.money=10000
    patentOffice(s).ahead=true
    learn(s,9)
    run()
    s.research.remaining=0
    s.time=MONTH
    monthEnd(s)
    run()
    patentOffice(s).cases.t9={filed:s.month,created:s.month}
    run()
    january(1955)
    run()
    for(const y of [1960,1970,1980,1990,2000,2010,2020,2050]) {
      january(y)
      run()
    }
    const table=mainTables(s)[0]
    s.objects.push({type:'conveyor',x:table.x,y:table.y-1},{type:'spares'})
    const dock={...footprint('dock',9,10,0),mode:'Versand'}
    s.objects.push(dock,...layout(s,'road',[9,11],[9,14]).cells,craneSite(dock))
    updateSpeed(s)
    s.presses[0].service=4
    s.productionMode='jit'
    s.available[s.product]=120
    s.purchase=null
    if(!buildRail(s,0)||!orderRail(s)) throw Error('rail')
    run()
    ;[tooSoon,[...scriptRules].filter(([key,rule])=>rule.section==='district'&&!seen.has(key)).map(([key])=>key)]
  `)
  assert.equal(results[0],false)
  assert.deepEqual([...results[1]],[])
})

test('equally near conversations rotate by actual people, without changing who met on the shop floor',()=>{
  const results=model(`
    const s=startShift()
    const m=mapOf(s)
    assignPosts(s)
    const here=(x,y,activity)=>({x,y,targetX:x,targetY:y,dx:0,dy:0,frac:0,activity})
    for(const [id,x,y,task] of [[0,2,2,'press'],[1,2,3,'press'],[3,8,7,'pack'],[4,9,7,'pack']]) {
      employee(s,id).agent=here(x,y,task)
    }
    const lastPair=()=>s.conversations[0].people.map(w=>w.serial).sort((a,b)=>a-b).join(',')
    const checks=[]
    for(const time of [30,60,90]) {
      s.time=time
      benchTalk(s,m)
      checks.push(lastPair())
    }
    const crew=[...s.workers]
    for(const [x,y] of [[3,3],[3,4],[8,3],[8,4]]) {
      crew.push({...candidate(s),job:'Lager',post:-1,trait:1,agent:here(x,y,'idle')})
    }
    const ids=crew.slice(-4).map(w=>w.serial)
    for(const time of [120,165]) {
      s.time=time
      encounters(s,crew)
      if(!crew.slice(-4).every(w=>w.chatUntil>s.time)) throw Error('missed actual encounter')
      checks.push(lastPair())
    }
    ;[...checks.slice(0,3),checks[3]===ids.slice(0,2).join(','),checks[4]===ids.slice(2).join(',')]
  `)
  assert.deepEqual([...results],['3,4','0,1','3,4',true,true])
})

test('sample two conversations every six months for 75 years across the four starting industries',t=>{
  const runs=model(`
    [0,1,9,16].map((product,index)=>{
      let s=startShift(null,product,701+index)
      const seen=new Map(),distances=[]
      s.purchase=null
      s.stock[product]=60
      for(let month=0;month<900;month+=6) {
        s.month=month
        s.time=month*MONTH
        s.wage=[100,120,95][Math.floor(month/24)%3]
        s.hours=[8,10,8,6][Math.floor(month/36)%4]
        holidayDelivery(s)
        adoptStandards(s)
        labourMonth(s)
        assignPosts(s)
        for(const [a,b,place] of [[5,6,'door'],[3,4,'pack']]) {
          const left=employee(s,a),right=employee(s,b)
          if(!left||!right) throw Error('missing speaker')
          const seed=s.seed,interruptions=s.messages.length
          const c=recordTalk(s,left,right,s.time+15,place)
          if(s.seed!==seed||s.messages.length!==interruptions) throw Error('unexpected interruption')
          if(seen.has(c.topic)) distances.push(c.id-seen.get(c.topic))
          seen.set(c.topic,c.id)
          if(s.hours<=8&&['overtime','lastTram','tiredHands'].includes(c.topic)) throw Error('stale overtime')
          if(c.topic==='deadline'&&month>1) throw Error('expired deadline')
        }
        if(month%120===0) s=deserialize(serialize(s))
      }
      return [product,seen.size,Math.min(...distances),s.conversations[0].id]
    })
  `)
  for(const [product,distinct,minimum,total] of runs) {
    t.diagnostic('Industry '+product+' · '+total+' conversations · '+distinct+' scripts · shortest repeat distance '+minimum)
    assert.equal(total,300)
    assert.ok(distinct>=60)
    assert.ok(minimum>=12)
  }
})
