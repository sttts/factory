const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const inspect=code=>model(code,['guide','machine-flow','blueprint','shortcuts'])

test('the guide, map and press trace a blocked transfer to the same downstream stage',()=>{
  const results=inspect(`
    const s=startShift(),p=s.presses[0]
    p.state='Ausgabe voll'
    const sample=target=>{
      const d=stationData(s,p)
      const n=machineFlow(s,p).nodes.find(n=>n.level==='selected')
      return [d.cause===target,d.reason,workProblem(s)?.title===d.reason,n.source.includes(d.reason)]
    }
    s.cart.stopped=true
    const jam=[...sample(s.cart),stationData(s,s.cart).status]
    s.cart.stopped=false
    s.waiting=bufferLimit(s,'pack')
    const table=sample(s.fittings[1])
    s.packed=18
    const pickup=sample('dispatch')
    ;[...jam,...table,...pickup,reserveAdvice(s,'pack').includes('Kapital')]
  `)
  assert.deepEqual([...results],[true,'Durchgang blockiert',true,true,'Durchgang blockiert',true,'Packtisch voll',true,true,true,'Abholung fehlt',true,true,true])
})

test('receiving does not propose a second purchase, confuse products or conceal an embargo',()=>{
  const results=inspect(`
    const s=startShift(),p=s.presses[0]
    p.state='Material fehlt'
    const sample=()=>stationData(s,p)
    const paid=sample()
    const other=nextSupply(s,1)
    s.purchase=null
    const empty=sample()
    s.embargo=s.vendor
    const locked=sample()
    s.embargo=-1
    s.money=0
    const cash=sample()
    s.product=1
    s.network.buyParts=false
    processReady(s,p,true,1,0)
    const missing=sample()
    ;[paid.wait,paid.paid,paid.cause,other,empty.reason,locked.reason,cash.reason,missing.reason,missing.cause]
  `)
  assert.deepEqual([...results],[4,true,undefined,null,'Rohmaterial fehlt','Lieferant gesperrt','Zu wenig Geld','Teilezukauf aus','parts'])
})

test('short repairs, attendance and blocked workplaces are not treated as permanent vacancies',()=>{
  const results=inspect(`
    const s=startShift(),p=s.presses[0],w=employee(s,0)
    const sample=()=>stationData(s,p)
    service(s,p)
    const repair=sample()
    p.service=0
    p.state='Wartet auf Personal'
    w.agent={activity:'smoke'}
    w.breakEnd=s.time+4
    const pause=sample()
    train(s,w)
    roster(s,mapOf(s))
    const training=sample(),alert=workProblem(s)
    s.workers.shift()
    const vacant=sample()
    const [x,y]=vacant.crew.spot
    s.objects.push(footprint('wall',x,y,0))
    s.revision++
    const blocked=sample()
    const pin=machineFlow(s,p).nodes.find(n=>n.level==='selected').breakAt
    ;[repair.status,repair.wait,repair.cause,pause.status,pause.wait,training.status,training.date===dateAt(1),
      alert,vacant.cause,blocked.cause,pin[0]===x+.5&&pin[1]===y+.5]
  `)
  assert.deepEqual([...results],['Wartung läuft',12,undefined,'Pause',8,'Im Lehrgang',true,undefined,'staff','access',true])
})

test('a saved plant, menu and machine remain distinct and a replacement cannot inherit a star',()=>{
  const results=inspect(`
    const s=startShift(),p=s.presses[0]
    toggleFavorite(s,allPlants(s)[0])
    toggleFavorite(s,p)
    toggleFavorite(s,'order')
    const copy=deserialize(serialize(s))
    const saved=[isFavorite(copy,allPlants(copy)[0]),isFavorite(copy,copy.presses[0]),isFavorite(copy,'order')]
    tradePress(copy,copy.presses[0])
    tradePress(copy,copy.presses[0])
    ;[...saved,isFavorite(copy,copy.presses[0]),copy.presses[0].removed]
  `)
  assert.deepEqual([...results],[true,true,true,false,false])
})
