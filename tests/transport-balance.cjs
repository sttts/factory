'use strict'

// Run with node tests/transport-balance.cjs. The same 1× clock, orders and pay scales on every founding floor.
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const results=model(`
  const results=[]
  for(const [layout,{name}] of foundingLayouts.entries()) for(const drivers of [1,2,3]) {
    const s=startShift(null,0,112350)
    arrangeWorkshop(s,layout)
    s.talks=false
    s.money=1000
    s.autoOrder=false
    s.autoBuy=true
    for(const p of s.presses) Object.assign(p,{speed:1.6,auto:true,health:100})
    for(let i=1;i<drivers;i++) {
      Object.assign(s.applicants[0],{job:'Transport',trait:0,wage:2,ability:2})
      if(!hire(s,0)) throw Error('hire')
    }

    // Stop taking orders after the third dispatch. Charge payroll until the last customer actually pays.
    const shipments=[]
    let profit=0,pay=0
    while(s.settlements.rows.length<3&&s.month<48&&!s.lost) {
      const month=s.month,wages=payroll(s)
      tick(s,step/secondsPerDay,true)
      if(s.deliveries>shipments.length) shipments.push(Math.round(s.time))
      if(!s.job&&!s.orderQueue.length&&s.deliveries<3)
        selectOrder(s,{...marketLot(s,0),qty:120,price:2.5,due:s.month+9})
      if(s.month!==month) {
        profit+=s.history[0].profit
        pay+=wages
      }

      // Month-end reports close before the next payroll. A spot sale can settle on any day.
      const paid=s.settlements.rows.length
      if(paid===3||s.month!==month&&[12,14].includes(s.month)) {
        const earned=profit+(paid===3?openProfit(s):0)
        results.push({name,drivers,day:Math.round(s.time),shipped:s.deliveries*120+(s.job?s.delivered:0),
          paid,pay,profit:bankAmount(earned),cash:bankAmount(s.money-1000),shipments:shipments.join('/')})
      }
    }
    if(s.settlements.rows.length!==3||s.settlements.rows.some(r=>r.qty!==120)) throw Error(name+' incomplete')
  }
  results
`)
console.table(results)
assert.equal(results.filter(r=>r.paid===3).length,9)
