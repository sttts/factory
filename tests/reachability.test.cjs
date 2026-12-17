const test=require('node:test')
const assert=require('node:assert/strict')
const journey=require('./production-journey.cjs')
const campaign=require('./campaign.cjs')

function shipTarget(s,id) {
  const order=startTarget(s,id)
  const receipts=[]
  const material=products[id].material+' × '
  let raw=0,blanks=0,parts=0,count=0
  onPayment=(state,amount,reason,point,type)=>{
    if(type==='sale'&&reason===order.name) receipts.push(amount)

    // A refill after consumption changes the average price of the remaining stock.
    if(type==='expense'&&reason.startsWith(material)) {
      raw-=amount
      blanks+=Number(reason.slice(material.length))
    }
    if(reason==='Zulieferteile · '+products[id].name) {
      parts-=amount
      count++
    }
  }
  for(let i=0;i<2000&&s.job;i++) {
    // At a fumes stoppage the player can commission extraction at the active cell.
    if(s.fumes>90&&!ventilation(s)&&activeStations(s).some(p=>p.made<order.qty)) ventilate(s)
    advance(s)
  }
  onPayment=undefined
  const bill=s.lastBill
  const route=productionRecipe(id).delivery
  if(s.lost||s.job||s.deliveries!==2||bill.product!==id||bill.delivery!==route||
      !handoverReady(s,route)||s.outbound||s.delivered!==order.qty||
      activeStations(s).some(p=>p.made!==order.qty||p.buffer)||s.stock[id]||!(order.charges?.materials>0)||
      receipts.length!==1||receipts[0]!==bill.income||!(bill.income>0)) {
    throw Error(JSON.stringify({month:s.month,states:activeStations(s).map(o=>[o.state,o.made,o.buffer]),
      ready:s.stock[id],delivered:s.delivered,route,bill:bill.product,receipts,incident:s.incident?.kind}))
  }

  // The can shop starts with no preparation equipment. Its first lot must buy each required set.
  if(!s.foundingProduct) {
    const purchases=productionRecipe(id).inputs.filter(input=>!input.raw)
    if(blanks!==order.qty||!Number.isFinite(raw)||count!==(purchases.length?order.qty:0)||
        Math.abs(raw+parts-order.charges.materials)>.001)
      throw Error('Unbalanced purchases '+JSON.stringify({count,parts,blanks,raw,materials:order.charges.materials}))
  }

  // The added machine must also be removable after shipment without losing the founding line.
  const tool=activeFinisher(s)
  if(tool) {
    // The last pallet can reach the customer while the extraction crew is still on site.
    for(let i=0;i<600&&s.remodel;i++) advance(s)
    const plan=newRemodel(s)

    // Dismantle the dedicated hood with its source so no unsupported intake remains.
    const fan=plan.draft.objects.find(o=>o.type==='fan')
    if(fan) editRemodel(plan,{kind:'remove',target:fan})
    const target=plan.draft.objects.find(o=>o.assetId===tool.assetId)
    const issue=editRemodel(plan,{kind:'remove',target})
    if(issue||!orderRemodel(s,plan)||installedFinish(s,id)||!equipmentRequired(s,id)) throw Error('Cannot retire cell · '+(issue||reviewRemodel(plan).issue))
  }
}

function reach(founder,seeds) {
  let checks=0
  for(const [layout,seed] of seeds.entries()) {
    const opening=openWorks(founder,layout,seed)
    for(const id of products.keys()) {
      try {
        shipTarget(deserialize(opening),id)
        checks++
      } catch(error) {
        throw Error(JSON.stringify({founder,layout,seed,id,product:products[id].name})+' '+error.message,{cause:error})
      }
    }
  }
  return checks
}

// The available neighbours vary. A metal founder always has its nearby metal shop.
const districts={0:[1,21,55],1:[35,35,35],9:[60,1,55],16:[5,8,10]}
for(const [founder,seeds] of Object.entries(districts)) {
  test('founder '+founder+' can fund, place, staff, supply, deliver and collect for every product on every layout',()=>{
    const checks=journey(campaign,shipTarget,reach,'reach('+founder+','+JSON.stringify(seeds)+')')
    assert.equal(checks,3*62)
  })
}
