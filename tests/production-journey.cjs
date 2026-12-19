const model=require('./model.cjs')

// A repeatable strategy from the legacy 200 M opening. Finance idle time with a controlling stake
// in a small shirt factory. No acquisitions of target suppliers, free stock or technical grants.
function openWorks(founder,index,seed) {
  const s=automatedShift(null,founder,seed)
  s.money=s.startingCash=200
  arrangeWorkshop(s,index)
  buildDoor(s,6)
  const shirts=s.network.plants.find(p=>siteFor(p).product===17)
  if(!borrow(s,800,true)||!tradeShares(s,shirts,51)) throw Error('Could not finance the branch')
  s.autoOrder=false

  // Keep the calendar, payroll, markets, hazards and outside production running in coarse steps
  // only while the main floor has no order. The full campaign uses the normal frame interval.
  const end=releaseMonth(Math.max(...techniques.map((_,i)=>standardYear(i))),11)
  while(!s.lost&&s.month<end) {
    if(s.money>2000&&shirts.level===1) enlargePlant(s,shirts)
    tick(s,s.job ? .25 : 10,false)
  }
  if(s.lost||s.deliveries!==1||!shirts.sold||s.debt||s.skills.length!==products.length)
    throw Error(JSON.stringify({month:s.month,cash:s.money,first:s.delivered,sold:shirts.sold,debt:s.debt}))
  return serialize(s)
}

function startTarget(s,id,internal=false,routeLine) {
  const cost=finishBudget(s,id,routeLine===0)
  const quote=finishPlan(s,id)
  if(quote.issue) throw Error('Plan rejected · '+quote.issue)
  const cash=s.money
  if(cost&&(!orderRemodel(s,quote.plan)||Math.abs(cash-s.money-cost)>.001)) throw Error('Incorrect installation cost')
  if(internal) companyOrder(s,id)
  else selectOrder(s,{...marketLot(s,id),routeLine})
  if(s.job?.product!==id||equipmentRequired(s,id)||s.job.legacyFinish) throw Error('No matching equipment')
  const tool=activeFinisher(s)
  if(tool&&(tool.type!==finishType(id)||!tool.assetId||finishSpots(s,tool).length<3)) throw Error('Inaccessible cell')
  return s.job
}

// Delivery interruptions require another supplier. Keep the same signed lot and price.
function advance(s,dt=.25) {
  if(s.vendor===s.embargo) chooseVendor(s,(s.vendor+1)%3)
  tick(s,dt,false)
}

module.exports=function journey(...steps) {
  return model([openWorks,startTarget,advance,...steps].join('\n'))
}
