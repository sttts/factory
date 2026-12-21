'use strict'

const model=require('./model.cjs')

// Run at 1× for two years with signed follow-ups, in each of the twelve starting workshops.
// Report days after the last stroke, days with reservations, days of overlap, new strokes and actual sales.
const summaries=model(`
  const seed=112350,found=company
  company=(...args)=>({...found(...args),seed})
  const rows=[],dt=step/secondsPerDay
  for(const id of [0,1,9,16]) for(let layout=0;layout<3;layout++) {
    const s=automatedShift(null,id,seed)
    arrangeWorkshop(s,layout)
    sharedBreaks(s,false)
    buildDoor(s,6)
    let idle=0,overlap=0,wait=0,work=0
    for(let i=0;i<Math.round(24*MONTH/dt)&&!s.lost;i++) {
      if(s.vendor===s.embargo) chooseVendor(s,s.vendor?0:1)
      if(s.job&&activeStations(s).every(p=>p.made===s.job.qty)) {
        idle++
        if(s.orderQueue.length) wait++
      }
      const before=s.runout&&activeStations(s)[0].made
      const old=s.job?.lotId
      tick(s,dt,true)
      if(s.runout) {
        overlap++
        if(old===s.job.lotId&&activeStations(s)[0].made>before) work++
      }
    }
    const days=[idle,wait,overlap].map(n=>+(n*dt).toFixed(2))
    rows.push([id,layout,Math.round(s.time),...days,work,s.totalSales,s.deliveries])
  }
  rows
`)
console.log('product,layout,days,finished,queued,overlap,strokes,sold,orders')
for(const row of summaries) console.log(row.join(','))
