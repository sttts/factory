const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('each catalogue product runs from empty stock through both operations to a paid shipment',()=>{
  const failures=model(`
    const failures=[]
    if(products.length<62) throw Error('Incomplete catalogue')
    for(const [id,p] of products.entries()) {
      // Bypass the decades of research and financing only. Buy the real machinery and all inputs.
      const s=automatedShift()
      arrangeWorkshop(s,0)
      s.autoOrder=false
      s.job=s.purchase=null
      s.money=100000
      s.skills=[...products.keys()]
      grantTechnology(s,railTech)
      try {
        const q=finishPlan(s,id)
        if(q.issue) throw Error(q.issue)
        if(finishBudget(s,id)&&!orderRemodel(s,q.plan)) throw Error('construction rejected')

        // A twelve-unit order exercises both operators and the complete outbound route.
        const lot={...marketLot(s,id),qty:12}
        selectOrder(s,lot)
        if(s.job?.product!==id) throw Error('order rejected')

        // Use coarser clock steps for a quick check. Staff, deliveries and all transfers still run.
        const pair=activeStations(s),cell=activeFinisher(s)
        let supplied=false,moved=false,packed=false,loaded=false,exit
        for(let i=0;i<1000&&s.job;i++) {
          tick(s,.25,false)
          supplied||=s.stock[id]>0
          moved||=s.cart.load>0
          packed||=s.packed>0
          loaded||=s.lift.load>0
          exit??=s.outbound?.delivery
        }
        if(!supplied) throw Error('no raw material')
        if(!moved||!packed||!loaded) throw Error(!moved?'cart stalled':!packed?'packing stalled':'forklift stalled')
        const route=productionRecipe(id)
        if(cell?cell.type!==finishType(id)||cell.tooling!==id:!usesFoundingLine(s,id)) throw Error('wrong machinery')
        if(pair.length!==2||!pair.every(op=>op.made===lot.qty&&!op.buffer)) throw Error('incomplete operations')
        const bill=s.lastBill
        if(s.job||s.deliveries!==1||s.totalSales!==lot.qty||bill?.product!==id||
          bill.delivery!==route.delivery||(exit||'truck')!==route.delivery) throw Error('incorrect dispatch')
        const receipts=s.ledger.filter(row=>row.reason===lot.name&&row.amount===bill.income)
        if(!(bill.income>0)||receipts.length!==1) throw Error('expected exactly one payment')
      } catch(error) {
        failures.push([id,p.name,error.message,activeStations(s).map(op=>[op.state,op.made]),s.delivered].join(' · '))
      }
    }
    failures
  `)
  assert.deepEqual([...failures],[])
})
