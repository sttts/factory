'use strict'

// Compare the same twelve months at 1×. Training is a separate, paired absence in month two.
const model=require('./model.cjs')
const rows=model(`
  const rows=[],seed=112350,found=company
  company=(...args)=>({...found(...args),seed})
  for(const id of [0,1,9,16]) for(const course of [false,true]) for(const hireExtra of [false,true]) {
    const s=automatedShift(null,id,seed)
    arrangeWorkshop(s,0)
    Object.assign(s.applicants[0],{job:'Fertigung',name:'Helga Dorn',ability:2,wage:startingWage(2),trait:3})
    const extra=s.applicants[0]
    if(hireExtra&&!hire(s,0)) throw Error('hire')
    const dt=step/secondsPerDay
    let profit=0,wages=0,stopped=0,cover=0,help=0,loaded=0,trained=false
    while(s.month<12&&!s.lost) {
      if(s.vendor===s.embargo) chooseVendor(s,s.vendor?0:1)
      if(course&&s.month===1&&!trained) {
        train(s,s.workers[0])
        trained=!!s.workers[0].training
        if(!trained) throw Error('training')
      }
      const month=s.month,shipments=s.deliveries
      tick(s,dt,true)
      if(shipments!==s.deliveries) loaded+=s.lastBill.qty
      if(month!==s.month) {
        wages+=payroll(s)
        profit+=s.history[0].profit
      }
      for(const [i,p] of activeStations(s).entries()) {
        if(p.state==='Wartet auf Personal') stopped+=dt
        const w=employee(s,i)
        if(w?.serial>=9&&atWork(w,'press')&&p.state==='Läuft') cover+=dt
      }
      if(hireExtra&&s.waiting&&canPack(s)&&!s.incident&&!s.strike&&atWork(extra,'assist')) help+=dt
    }

    // Include the postings on the boundary and verify the result independently against the journal.
    const {receipts,costs,operating}=cashTotals(s,{from:0,end:cashDay(s)+1})
    const amounts=Object.fromEntries([...receipts,...costs].map(a=>[a.kind,a.sum/100]))
    if(bankAmount(operating/100)!==bankAmount(profit+openProfit(s))) throw Error('unreconciled result')
    rows.push({product:products[id].name,course,hireExtra,days:Math.round(s.time),loaded:loaded+(s.job?loadedMain(s):0),
      paid:s.settlements.rows.length,stopped:bankAmount(stopped),cover:bankAmount(cover),help:bankAmount(help),
      wages:bankAmount(wages),profit:bankAmount(profit+openProfit(s)),cash:bankAmount(s.money),amounts})
  }
  rows
`)
console.log(JSON.stringify(rows,null,2))
