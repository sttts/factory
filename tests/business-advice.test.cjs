const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

const run=code=>model(code,['business-advice'])

test('each real founding has a prepaid load and one customer, with the premium still in reach',()=>{
  const results=run(`
    const rows=[]
    for(const id of Object.keys(startingIndustries).map(Number)) for(let layout=0;layout<3;layout++) {
      const s=startShift(null,id)
      arrangeWorkshop(s,layout)
      const before=serialize(s)
      const [first]=businessAdvice(s)
      if(first.topic!=='first'||first.job!==s.job||s.purchase.product!==id||s.money!==foundingCash) throw Error(id)
      if(serialize(s)!==before) throw Error('A preview changed the save')
      s.time=11
      handleMarket(s)
      const call=businessAdvice(s).find(t=>t.topic==='premium')
      if(!call||call.left!==49||businessAdvice(s).some(t=>t.topic==='supply')) throw Error('Shipment '+id)
      s.delivered=24
      holidayDelivery(s)
      rows.push(!businessAdvice(s).some(t=>t.topic==='premium'))
    }
    rows
  `)
  assert.equal(results.length,12)
  assert.ok(results.every(Boolean))
})

test('an accepted order and an inbound load consume their opportunities exactly once',()=>{
  const result=run(`
    const s=startShift()
    s.autoBuy=false
    s.purchase=null
    const pick=topic=>businessAdvice(s).find(t=>t.topic===topic)
    const supply=pick('supply')
    const before=s.money
    if(!orderMaterials(s,supply.qty,supply.id)) throw Error('Missing quote')
    const duplicate=pick('supply')?.qty
    const paid=before-s.money
    s.time=s.purchase.arrives
    handleMarket(s)
    s.autoOrder=false
    s.autoBuy=true
    s.job=null
    s.money=1000
    const offer=pick('order')

    // Free stock can cover all materials while a long wait for payment still breaks the company.
    const {plan,transport,upkeep}=offer.estimate
    s.money=Math.ceil(investmentReserve(s)+openingInputs(s,offer.id,plan)+transport+upkeep)
    if(cashNeededUntil(s,plan.payment,transport+upkeep)<=s.money||pick('order')) throw Error('Payroll before collection')
    s.money=1000
    selectOrder(s,offer.order)
    ;[paid===supply.cost,!duplicate,offer.estimate.net>0,s.job.qty===offer.order.qty,!pick('order')]
  `)
  assert.deepEqual([...result],[true,true,true,true,true])
})

test('only the matched payment triggers Hilde, including instant spot receipts',()=>{
  const result=run(`
    const s=startShift()
    const active=()=>businessAdvice(s).filter(c=>['invoice','payment'].includes(c.topic)).map(c=>c.topic).join()
    dispatch(s)
    const charge=active()
    receiptForInvoice(s,{...s.accounts[0],name:'Another buyer'})
    const wrong=active()
    monthEnd(s)
    const paid=active()
    const other=startShift()
    other.job=marketLot(other,0)
    dispatch(other)
    ;[charge,wrong,paid,businessAdvice(other).some(t=>t.topic==='payment')]
  `)
  assert.deepEqual([...result],['invoice','invoice','payment',true])
})

test('only an actual debt call creates a bank callback, with board danger taking precedence',()=>{
  const result=run(`
    const s=startShift()
    book(s,-220,'Löhne','payroll')
    const first=businessAdvice(s)[0]
    const before=!!s.hilde.call
    recordBusinessCall(s,first)
    const copy=deserialize(serialize(s))
    book(copy,100,'Kunde','sale')
    const recovery=businessAdvice(copy).find(t=>t.topic==='recovery')
    tradeEquity(copy,51)
    copy.listing.trust=30
    ;[first.risk,first.rank>=90,before,!!recovery,businessAdvice(copy)[0].topic]
  `)
  assert.deepEqual([...result],['arrears',true,false,true,'board'])
})

test('the signed supplier, price and tab owner must still match when the card is clicked',()=>{
  const flags=model(`
    var state=startShift(),hasControl=true
    const s=state
    s.autoBuy=false
    s.purchase=null
    const item=businessAdvice(s).find(t=>t.topic==='supply')
    const action=businessChoices(s,item)[0].id
    const buy=()=>performBusinessChoice(s,item,action)
    const price=s.materials[0]
    s.materials[0]=price+.01
    const changed=buy()
    s.materials[0]=price
    chooseVendor(s,1)
    const other=buy()
    chooseVendor(s,0)
    hasControl=false
    const inactive=buy()
    hasControl=true
    ;[changed,other,inactive,buy(),buy(),s.money===foundingCash-item.cost]
  `,['business-advice','i18n','business-advice-ui'])
  assert.deepEqual([...flags],[false,false,false,true,false,true])
})

test('Hilde keeps bills and one payroll in cash before suggesting research in every founding industry',()=>{
  const results=run(`
    Object.keys(startingIndustries).map(id=>{
      const s=startShift(null,+id)
      dispatch(s)
      const advice=()=>businessAdvice(s)
      const project=()=>advice().find(c=>c.topic==='research')
      s.money=100
      const constrained=advice()
      if(!constrained.some(c=>c.topic==='invoice')||forecastCash(s).next<200) throw Error('Expected outstanding payment')
      if(constrained.some(c=>c.topic==='research'||c.parallel||c.upgrade||c.plant)) throw Error('Premature investment '+id)
      s.money=500
      const {cost,tech}=project()
      s.researchGoal=tech
      const wages=payroll(s)
      s.money=cost+forecastCash(s).payments+wages
      const ready=project()
      s.liabilities=1
      if(project()) throw Error('Overcommitted '+id)
      s.money++
      return ready.tech===tech&&ready.remaining===0&&project().tech===tech
    })
  `)
  assert.equal(results.length,4)
  assert.ok(results.every(Boolean))
})

test('old research calls lose their action when the balance can no longer cover the project',()=>{
  const flags=run(`
    const s=startShift()
    dispatch(s)
    s.money=500
    s.guidance=newGuidance()
    const research=businessAdvice(s).filter(c=>c.topic==='research')
    const offer=chooseCall(s,research,0)
    const copy=deserialize(serialize(s))
    copy.money=100
    const next=chooseCall(copy,businessAdvice(copy),0)
    ;[offer.topic,next?.topic!=='research',!copy.guidance.call,!copy.research,copy.money]
  `)
  assert.deepEqual([...flags],['research',true,true,true,100])
})

test('investment advice respects the chosen ambition and free knowledge is not own research',()=>{
  const flags=run(`
    const s=startShift()
    dispatch(s)
    grantTechnology(s,1)
    s.month=releaseMonth(standardYear(1))
    s.time=s.month*MONTH
    const offers=()=>businessAdvice(s)
    const before=offers().some(item=>item.plant)
    chooseAmbition(s,'retrofit')
    const next=offers().find(item=>item.upgrade)
    chooseAmbition(s,'parallel')
    if(offers().some(item=>item.parallel)) throw Error('A pinned goal does not prove a profitable first line')
    s.mainMargins=[12,15]
    s.money=1000
    for(let i=0;i<3;i++) hire(s,0)
    const parallel=offers().find(item=>item.parallel)
    ;[before,researchEvidence(s),next.upgrade.key===machineKey(s.presses[0]),parallel.cost>0]
  `)
  assert.deepEqual([...flags],[false,undefined,true,true])
})
