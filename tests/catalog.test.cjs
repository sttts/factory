const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('all product, component and research graphs are acyclic and dated consistently',()=>{
  const issues=model(`
    const errors=[]
    function graph(name,ids,edges,date) {
      const active=new Set(),done=new Set()
      function visit(id) {
        if(done.has(id)) return
        if(active.has(id)) return errors.push(name+' cycle at '+id)
        active.add(id)
        for(const dependency of edges(id)) {
          if(!ids.includes(dependency)) errors.push(name+' missing '+id+' -> '+dependency)
          else {
            if(date(dependency)>date(id)) errors.push(name+' unavailable '+id+' -> '+dependency)
            visit(dependency)
          }
        }
        active.delete(id)
        done.add(id)
      }
      ids.forEach(visit)
    }
    graph('research',[...techniques.keys()],requirements,i=>techniques[i][1])
    graph('components',[...products.keys()],i=>ingredients[i],i=>research[i][1])
    graph('machines',Object.keys(departments),type=>departments[type].slice(5),type=>techniques[departments[type][2]][1])
    for(const [id,p] of products.entries()) {
      if(p.skill!==id||techniques[productTech(id)]!==research[id]) errors.push('wrong recipe '+id)
      if(new Set(ingredients[id]).size!==ingredients[id].length) errors.push('one component claimed twice by '+p.name)
      for(const type of toolChains[id]) {
        const tech=departments[type][2]
        if(!buildables[type]||techniques[tech][1]>research[id][1]) errors.push(p.name+' needs '+type)
      }
      for(const source of ingredients[id]) {
        if(!downstream[source].includes(id)) errors.push('missing downstream '+source+' -> '+id)
      }
    }
    errors
  `)
  assert.deepEqual([...issues],[])
})

test('the permanent process and product IDs round-trip in distinct namespaces',()=>{
  const values=model(`
    const goods=startShift(),processes=startShift()
    const ids=products.map((p,id)=>productTech(id))
    const upgrades=techniques.map((t,id)=>id).filter(id=>techProduct(id)===null)
    goods.skills=[...products.keys()]
    processes.network.upgrades=upgrades
    const g=deserialize(serialize(goods)),p=deserialize(serialize(processes))
    ;[products.length,new Set([...ids,...upgrades]).size,techniques.length,upgrades.join(','),
      ids.every((id,i)=>id===(i<9?i:i+10)&&techProduct(id)===i&&hasTech(g,id)&&hasTech(p,id)===(i===0)),
      upgrades.every(id=>!hasTech(g,id)&&hasTech(p,id)),requirements(productTech(35)).includes(railTech)]
  `)
  assert.deepEqual([...values],[62,80,80,'9,10,11,12,13,14,15,16,17,18,72,73,74,75,76,77,78,79',true,true,true])
})

test('every ship requires a dock at the assembly line, even with ample materials and cash',()=>{
  const blocked=model(`
    const tests=[]
    for(const [id,p] of products.entries()) {
      if(p.sector!=='sea') continue
      const s=startShift()
      s.money=100000
      s.skills.push(...new Set([14,id]))
      s.job=s.purchase=null
      s.stock[id]=24
      selectOrder(s,marketLot(s,id))
      for(let i=0;i<60*20;i++) tick(s)
      const waiting=s.stock[id]===24&&activeStations(s).every(p=>p.made===0&&p.state==='Baudock fehlt')
      if(!waiting||!buildDock(s)||!processReady(s,activeStations(s)[0],true)) continue
      for(let i=0;i<60*20;i++) tick(s)
      if(s.stock[id]!==24||!equipmentRequired(s)) throw Error('A dock alone built a ship')
      if(!orderRemodel(s,finishPlan(s,id).plan)) throw Error('No shipyard for '+id)
      for(let i=0;i<60*360&&s.job;i++) tick(s)
      if(s.job) throw Error(JSON.stringify([id,s.delivered,s.fumes,s.money,s.cart,activeStations(s).map(p=>p.state)]))
      if(s.lastBill?.product===id&&s.lastBill.delivery==='launch'&&s.totalSales===24) tests.push(id)
    }
    tests
  `)
  assert.deepEqual([...blocked],[14,32,44,59])
})

test('one company can fund research, manufacture and sell all 62 products from the initial 200 M',()=>{
  const values=model(`
    ${require('./campaign.cjs')}
    const s=automatedShift(),sold=new Set()

    // Keep the original campaign budget even after the opening grant increased.
    s.money=s.startingCash=200

    // The campaign selects every next contract itself. A reserved repeat would take its place.
    s.autoOrder=false
    arrangeWorkshop(s,0)
    buildDoor(s,6)
    const reports=new Map(),unpaid=[]
    const audit=(ok,what)=>{
      if(!ok) throw Error(JSON.stringify({what,month:s.month,product:s.product,job:s.job?.name,stock:s.stock[s.product],
        cash:s.money,stages:activeStations(s).map(p=>[p.made,p.state,p.buffer]),cart:s.cart.load,delivered:s.delivered}))
    }

    // Observe real sales and correlate the ledger entry with the customer's unpaid invoice.
    onPayment=(state,amount,reason,point,type)=>{
      if(type!=='sale'||state!==s||reason.startsWith('Weihnachts-Eilauftrag · ')) return
      const i=unpaid.findIndex(item=>item.customer===reason&&item.income===amount&&item.due===s.month)
      audit(i>=0&&s.ledger[0].amount===amount&&s.ledger[0].reason===reason,'duplicate or unrecognised receipt')
      const [paid]=unpaid.splice(i,1)
      paid.receipt=s.month
      if(!paid.instalment) reports.set(paid.id,reports.get(paid.id)||paid)
    }

    // Track both invoices independently. Only the balance completes a product in the campaign.
    const rush=invoiceFirstDrop
    invoiceFirstDrop=(state,qty)=>{
      const {price,name}=state.job
      rush(state,qty)
      const bill=state.accounts.at(-1)
      audit(qty===24&&bill.amount===Math.round(price*qty)&&bill.name===name&&bill.month===state.month+1,'rush bill')
      unpaid.push({instalment:true,customer:name,income:bill.amount,due:bill.month})
    }
    const send=dispatch
    dispatch=state=>{
      const id=s.product,j=s.job,route=productionRecipe(id),steps=activeStations(s)
      const machine=activeFinisher(s)
      const assets=machine?[machine.assetId]:s.presses.map(p=>p.assetId)
      audit(!j.internal&&!j.spot&&!j.legacyFinish&&j.qty===s.delivered&&steps.every(p=>p.made===j.qty&&!p.buffer),'partial order')
      audit(!s.waiting&&!s.packed&&!s.cart.load&&!s.lift.load&&assets.every(Boolean),'stock still in transit')
      audit(machine?machine.type===finishType(id)&&machine.tooling===id&&steps.every((p,i)=>p.operation===route.operations[i].key):
        usesFoundingLine(s,id)&&route.paired,'wrong equipment')
      audit(handoverReady(s,route.delivery),'wrong exit')
      const before=s.totalSales,charges=s.costs
      send(state)
      const b=s.lastBill,invoice=s.accounts.at(-1)
      const rest=j.qty-(j.firstDrop?.qty||0),early=j.firstDrop?.amount||0
      audit(b.product===id&&b.qty===j.qty&&b.name===j.name&&b.costs===charges+3&&b.income>0&&
        b.income===early+Math.round(j.price*rest*(s.month>j.due?.8:1))&&s.totalSales===before+rest,'incorrect sale')
      audit(invoice.product===id&&invoice.amount+early===b.income&&invoice.qty===rest&&invoice.name===b.name&&invoice.month===b.due,'wrong invoice')
      unpaid.push({id,name:products[id].name,month:s.month,assets,stages:steps.map(p=>p.made),
        delivery:b.delivery,qty:j.qty,customer:b.name,costs:b.costs,income:invoice.amount,early,due:b.due})
    }
    let month=-1,firstBlock

    // Keep an operating reserve and invest only actual cash earned in this campaign.
    function invest() {
      if(s.embargo===s.vendor) s.vendor=(s.vendor+1)%3
      ventilate(s)
      if(s.money>350&&!protection(s)) {
        for(const o of layout(s,'fence',[5,9],[7,9]).cells) addBuilding(s,o)
      }
      if(s.money>3000&&!hasDock(s)) buildDock(s)
      if(s.research) return
      const tech=techniques.findIndex(([,,cost],id)=>s.money>cost*2+450&&!techIssue(s,id))
      if(tech>0) learn(s,tech)
    }

    // Try each new product once. Between launches, take the best affordable contract.
    function nextContract() {
      let best=s.contracts[0],score=-Infinity,launch=false
      for(const id of s.skills) {
        if(products[id].sector==='sea'&&!hasDock(s)) continue
        const fresh=!sold.has(id)
        if(launch&&!fresh) continue
        const order=s.contracts[id],c=orderCost(s,order)
        if(c.materials+finishBudget(s,id)>s.money-230||quoteTaken(s,order)) continue
        const value=c.net/c.months
        if(fresh&&!launch||value>score) {best=order;score=value;launch=fresh}
      }
      if(finishBudget(s,best.product)) {
        const q=finishPlan(s,best.product)
        if(q.issue||!orderRemodel(s,q.plan)) {
          firstBlock??={month:s.month,id:best.product,issue:q.issue,cash:s.money}
          best=s.contracts[0]
        }
      }
      selectOrder(s,best)
    }

    // A company can finish selling every product while the final transport project is still in the lab.
    while(!s.lost&&s.month<930&&(sold.size<products.length||s.network.upgrades.length<processTechIds.length)) {
      const deliveries=s.deliveries
      tick(s)
      if(s.deliveries>deliveries&&s.lastBill?.income>0) sold.add(s.product)
      if(month!==s.month) {
        month=s.month
        if(s.job&&s.time-s.job.started>18*MONTH) audit(false,'lot stalled for 18 months')
        invest()
      }
      if(!s.job&&sold.size<products.length) nextContract()
    }

    audit(sold.size===products.length,{firstBlock,missing:products.flatMap((p,id)=>sold.has(id)?[]:[p.name])})

    // Keep the same deadline for sales and research, then wait only for the agreed payment dates.
    s.autoOrder=false
    const deadline=Math.max(s.month,...unpaid.map(item=>item.due))
    while(!s.lost&&s.month<deadline) tick(s)
    audit(!unpaid.length&&!s.accounts.length&&reports.size===products.length,'missing payments')
    for(const item of [...reports.values()].sort((a,b)=>a.id-b.id)) console.log('verified',JSON.stringify(item))
    const copy=deserialize(serialize(s))
    ;[s.lost,s.money>200,copy.skills.length,copy.network.upgrades.length,hasDock(copy),
      products.filter((p,id)=>!sold.has(id)).map(p=>p.name).join(', ')]
  `)
  assert.deepEqual([...values],[false,true,62,18,true,''])
})
