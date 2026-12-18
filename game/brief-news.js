'use strict'

// Once per subject and company. The issue owns the facts after printing, never an alert or a new edition.
const townBeats={
  expiry:'patents',standard:'lab',competition:'volumes',interest:'bank',shortage:'market',majority:'exchange',
  paidStreak:'account',regular:'clients',reserve:'cash',paidDuo:'account',buffer:'production',capital:'account',
  water:'water',launch:'water',rail:'rail',restart:'safety',recheck:'audit',auction:'land',course:'crew',
  service:'crew',car:'office',slump:'cash',closed:'market',market:'catalog',tax:'audit',bribe:'mayor',
  trust:'exchange',premium:'account',door:'cart',stagger:'shift'
}
function localPress(s) {
  if(s.localPress) return s.localPress
  const desk=s.localPress={seen:[],pending:[]}

  // An old company can disprove a first cargo without knowing its date. Never backfill a story.
  if(s.news?.length) {
    const known=s.editions&&!s.editions.legacy
    desk.earlierFreight=['rail','launch'].filter(mode=>mode==='rail'&&s.rail?.received||
      s.lastBill?.delivery===mode||s.deliveries&&(!known||products.some((_,i)=>
        s.editions.made[i]&&productionRecipe(i).delivery===mode)))
  }
  return desk
}
function fileBrief(s,kind,facts) {
  if(s.trial||s.design||s.lost) return
  const desk=localPress(s)
  if(desk.seen.includes(kind)||desk.earlierFreight?.includes(kind)) return
  desk.seen.push(kind)
  desk.pending.push({kind,month:s.month,time:s.time,companyName:s.identity?.companyName??'FACTORY AG',...facts})
}

// Use the same signed lots, full observation periods and completed courses as the album.
function reportCertificate(s,e) {
  const {key,customer,product,amount,qty,serial,name,level}=e
  switch(key) {
    case 'paidStreak':
      if(e.source==='manual'&&e.net>0&&e.payments?.length===3)
        fileBrief(s,key,{product,amount:e.net/100,lots:e.payments.map(p=>p.lotId)})
      break
    case 'regular':
      if(qty===2) fileBrief(s,key,{customer,product,qty})
      break
    case 'reserve':
      if(e.time-e.since>=reserveDays&&amount>=e.required) fileBrief(s,key,{amount,since:e.since,required:e.required})
      break
    case 'paidDuo': {
      const pair=e.payments
      if(pair?.length===2&&pair.every(p=>p.margin>0)&&pair[0].line!==pair[1].line&&pair[0].product!==pair[1].product)
        fileBrief(s,key,{product:pair[0].product,other:pair[1].product,lots:pair.map(p=>p.lotId)})
      break
    }
    case 'buffer':
      if(e.afterWait<e.beforeWait) fileBrief(s,key,{product,lotId:e.lotId,before:e.beforeWait,after:e.afterWait})
      break
    case 'capital':
      if(amount>=1000) fileBrief(s,key,{amount})
      break
    case 'course':
      fileBrief(s,key,{serial,name,level})
      break
    case 'premium':
      fileBrief(s,key,{customer,product,qty,amount})
  }
}

// A rival must bring a real batch to the local market. Potential demand and an expired patent alone prove nothing.
function reportCompetition(s,p,output) {
  if(!(output>0)||!p.open||s.trial||s.design) return
  const product=siteFor(p).product
  const protectedMonth=s.localPress?.exclusive?.[product]
  if(protectedMonth==null||protectedMonth>=s.month||excludesRivals(s,product)) return
  fileBrief(s,'competition',{product,site:p.id,name:siteFor(p).name,qty:output,protectedMonth})
}

// A boom needs a named inquiry for a product new to this company's works.
function reportMarket(s,desk) {
  if(!desk.seen.includes('competition')) {
    for(const id of s.skills) if(excludesRivals(s,id)) (desk.exclusive??={})[id]=s.month
  }
  if(desk.seen.includes('market')||!s.editions||s.editions.legacy) return
  const previous=desk.demand
  desk.demand=s.demand
  if(!(s.demand>1&&previous<=1)) return
  for(const product of s.skills) {
    if(product===(s.foundingProduct??0)||s.editions.made[product]||dockMissing(s,product)) continue
    const order=s.contracts[product]
    if(!order||order.declined||quoteTaken(s,order)||!order.name||!order.qty) continue
    fileBrief(s,'market',{customer:order.name,product,qty:order.qty,demand:s.demand})
    break
  }
}

// Compare a purchasable replacement load, not a supplier who is closed, over budget or out of stock.
function reportShortage(s) {
  if(s.trial||s.design||s.lost) return
  const ids=[s.job?.product,...s.lines.filter(l=>l.remaining).map(l=>l.product)]
  const id=ids.find(i=>i!=null&&stockForecast(s,i).needed>0)
  if(id==null) return
  const quote=materialQuotes(s,id)
  const offer=quote?.rows.find(r=>r.usable&&r.vendor!==s.vendor)
  fileBrief(s,'shortage',{product:id,limit:s.available[id],...(offer?{vendor:offer.vendor,qty:quote.qty,amount:offer.cost}:{})})
}

// Cover a setback only when the very same board has returned to its pre-loss confidence.
function reportTrust(s,b,prior) {
  if(s.trial||s.design||s.lost||s.localPress?.seen.includes('trust')) return
  if(b.trust<prior) b.pressLow={month:s.month,prior:b.pressLow?.prior??prior,low:b.trust}
  else if(b.pressLow&&b.trust>=b.pressLow.prior) {
    fileBrief(s,'trust',{since:b.pressLow.month,before:b.pressLow.low,after:b.trust})
    delete b.pressLow
  }
}

// Compare the actual loaded trip with the same route closed at the new opening. Ignore an impassable old route.
function startDoorTrip(s,c) {
  const desk=s.localPress,y=desk?.door
  if(y==null||s.trial||s.design||s.remodel||s.doorWork?.length) return
  const to=deliveryPoint(s)
  const before=route(s,[c.x,c.y],to,y).length
  if(!before) return

  // A shortest possible trip cannot improve. Stop sampling until another door is built.
  if(before===Math.abs(to[0]-c.x)+Math.abs(to[1]-c.y)) delete desk.door
  else desk.trip={distance:c.distance,before,revision:s.revision}
}
function finishDoorTrip(s,c) {
  const desk=s.localPress,t=desk?.trip
  if(!t||s.trial||s.design) return
  delete desk.trip
  const after=Math.round(c.distance-t.distance)
  if(!t.crossed||t.revision!==s.revision||after<=0||after>=t.before) return
  fileBrief(s,'door',{product:s.product,y:desk.door,before:t.before,after})
  delete desk.door
}

function printBriefs(s,issue) {
  if(s.trial||s.design||s.lost) return
  const desk=localPress(s)
  reportMarket(s,desk)
  if(!s.visit&&!desk.seen.includes('car')) {
    const car=directorCars.indexOf(directorCar(wealth(s)))
    if(desk.car!=null&&car!==desk.car) fileBrief(s,'car',{before:desk.car,after:car})
    desk.car=car
  }
  if(desk.pending.length) issue.briefs=desk.pending.splice(0)
}

// Reject malformed catalogue references before an archived story can reach the renderer.
function validateBriefs(s,fail) {
  const desk=s.localPress
  const seen=new Set()
  const whole=n=>Number.isSafeInteger(n)&&n>=0
  const valid=(events,month)=>{
    if(!Array.isArray(events)) fail()
    for(const e of events) {
      if(!e||typeof e.kind!=='string'||!Object.hasOwn(townBeats,e.kind)||seen.has(e.kind)||!whole(e.month)||e.month>month||
        !Number.isFinite(e.time)||e.time<0||e.time>s.time||!validName('companyName',e.companyName)) fail()
      seen.add(e.kind)
      for(const field of ['product','other','tech','vendor']) {
        const id=e[field]
        if(id===undefined) continue
        const list=field==='tech'?techniques:field==='vendor'?vendors:products
        if(!whole(id)||!list[id]) fail()
      }
      if(e.kind==='car'&&![e.before,e.after].every(id=>whole(id)&&directorCars[id])) fail()
      if(e.kind==='expiry'&&!(typeof e.key==='string'&&(
        /^p\d+$/.test(e.key)?products[e.key.slice(1)]:/^t\d+$/.test(e.key)?techniques[e.key.slice(1)]:
        e.key[0]==='m'&&Object.hasOwn(buildables,e.key.slice(1))))) fail()
      if(e.kind==='course'&&!(e.course===undefined?whole(e.level)&&e.level<=5:Object.hasOwn(courses,e.course))) fail()
      if(e.kind==='auction'&&(!whole(e.lot)||!addresses[e.lot]?.price)) fail()
      if(e.kind==='standard'&&(!whole(e.tech)||typeof e.part!=='string')) fail()
      if(['competition','shortage','paidDuo','launch','rail','restart','market'].includes(e.kind)&&!whole(e.product)) fail()
      if(e.kind==='paidDuo'&&!whole(e.other)||e.kind==='closed'&&!whole(e.vendor)) fail()
    }
  }
  for(const issue of s.news) if(issue.briefs!==undefined) valid(issue.briefs,issue.month)
  if(desk===undefined&&!seen.size) return
  if(!desk||desk.door!=null&&!doors.includes(desk.door)||desk.car!=null&&(!whole(desk.car)||!directorCars[desk.car])) fail()
  if(desk.trip&&!(Number.isFinite(desk.trip.distance)&&whole(desk.trip.before)&&whole(desk.trip.revision))) fail()
  if(desk.exclusive!==undefined&&(!desk.exclusive||typeof desk.exclusive!=='object'||Array.isArray(desk.exclusive)||
    Object.entries(desk.exclusive).some(([id,m])=>!whole(+id)||!products[id]||!whole(m)||m>s.month))) fail()
  if(desk.earlierFreight!==undefined&&(!Array.isArray(desk.earlierFreight)||
    desk.earlierFreight.some(mode=>mode!=='launch'&&mode!=='rail'))) fail()
  valid(desk.pending,s.month)
  if(!Array.isArray(desk.seen)||desk.seen.length!==seen.size||[...seen].some(id=>!desk.seen.includes(id))) fail()
}
