'use strict'

// Recognition follows the evidence, even when the owner is reading a different chapter.
const chapters=[
  {title:'Die erste Werkstatt',needs:['profit','paidStreak','choice'],
    goals:['layout','choice','paidStreak','product','pallet','premium','invoice','receipt','profit','regular','relief']},
  {title:'Auf eigenen Beinen',needs:['paidCash','reserve'],
    goals:['quarter','reserve','buying','loyal','punctual','employer','gain','invention','retrofit','car']},
  {title:'Der wachsende Betrieb',needs:['paidDuo','stable','capital'],
    goals:['series','parallel','duo','paidDuo','stable','capital','brand','automatic','lead','estate','third']},
  {title:'Der Fabrikbesitzer',needs:['operated'],goals:['branch','stake','control','director','link']},
  {title:'Der Industriemagnat',needs:['magnate'],goals:['magnate']}
]
const chapterTitles={
  paidProfit:'Zurück im Plus',paidStreak:'Kein Zufallstreffer',paidCash:'Die Werkstatt trägt sich',
  paidDuo:'Zusammen rentabel',choice:'Eine eigene Entscheidung mit Wirkung',course:'Lehrgang abgeschlossen',
  delegated:'Einkauf in guten Händen',operated:'Das zweite Werk arbeitet',selfFunded:'Aus eigener Kraft',
  noOverdraft:'Liebling der Hausbank',resilient:'Krisenfest'
}
chapters.forEach((c,i)=>{
  c.key='chapter'+(i+1)
  chapterTitles[c.key]=c.title
})
for(const key of Object.keys(chapterTitles)) achievementKeys.add(key)

function activeChapter(s) {
  const i=chapters.findIndex(c=>!careerDone(s,c.key))
  return i<0?chapters.length-1:i
}

function noteCareerChoice(s,key,facts) {
  if(s.trial||s.design||s.lost) return
  const proof={...facts,key,time:s.time,month:s.month}
  const choices=s.careerChoices??={}
  choices[key]=proof
  if(!s.careerChoice) {
    s.careerChoice=proof
    careerFirst(s,'choice',{...facts,decision:key})
  }
}

// Freeze a compact payment trail. The rolling book will eventually drop even the winning receipts.
function careerPayments(rows) {
  return rows.map(({lotId,paid,product,customer,margin,line})=>({lotId,paid,product,customer,margin,line}))
}
function onCareerSettlement(s,row) {
  const {lotId,product,customer,line,margin}=row
  const subject={product:product??s.product,customer:customer??''}
  if(!line&&s.guideTarget?.key==='series'&&s.guideTarget.product===product)
    careerFirst(s,'series',{product,customer,lotId})
  if(margin>0) {
    careerFirst(s,'paidProfit',{...subject,lotId,line,amount:margin/100})
    if(!careerDone(s,'paidStreak')&&positiveStreak(s)>=3)
      careerFirst(s,'paidStreak',{...subject,qty:3,payments:careerPayments(s.settlements.rows.slice(0,3))})
    const pair=!careerDone(s,'paidDuo')&&paidPair(s)
    if(pair) careerFirst(s,'paidDuo',{product,payments:careerPayments(pair)})
  }
  const net=paidWindow(s)
  if(net>0&&!careerDone(s,'paidCash'))
    careerFirst(s,'paidCash',{...subject,amount:net/100,payments:careerPayments(s.settlements.rows.slice(0,3))})
}

function operatingSite(s,p,action,qty) {
  if(!p?.owned||holding(p)<51||!qty||s.trial||s.design||s.lost) return
  const facts={action,qty,directed:!!p.director}
  p.firstOperation??={...facts,month:s.month}
  careerFirst(s,'operated',{...careerSite(p),...facts})
}

// Only the fully posted balance may certify the cash chapter. The other chapters refer to lasting firsts.
function checkChapters(s) {
  if(s.trial||s.design||s.lost) return
  for(const c of chapters) {
    if(careerDone(s,c.key)||!c.needs.every(key=>careerDone(s,key))) continue
    if(c.key==='chapter2') {
      const net=paidWindow(s)
      if(!(net>0)) continue
      const required=operatingReserve(s)
      if(s.money<required) continue
      careerFirst(s,c.key,{amount:net/100,required,cash:s.money,payments:careerPayments(s.settlements.rows.slice(0,3))})
    } else careerFirst(s,c.key)
  }
  if(typeof syncCareerGoal==='function') syncCareerGoal(s)
}

function validateChapters(s,fail) {
  if(s.lessonSerial!==undefined&&(!Number.isSafeInteger(s.lessonSerial)||s.lessonSerial<1)) fail()
  if(s.autoSupply!==undefined&&(!Number.isSafeInteger(s.autoSupply)||!products[s.autoSupply])) fail()
  const validLesson=id=>Number.isSafeInteger(id)&&id>0&&id<=s.lessonSerial
  if(s.purchase?.lesson!==undefined) {
    const lesson=s.purchase.lesson
    if(s.purchase.practice!==true||!lesson||lesson.auto!==true&&!validLesson(lesson.id)) fail()
  }
  for(const order of [s.job,...s.orderQueue,...s.lines,...s.proposals||[]]) {
    if(order?.lessonId!==undefined&&!validLesson(order.lessonId)) fail()
  }
  const validDay=t=>Number.isFinite(t)&&t>=0&&t<=s.time
  const validChoice=(v,key)=>v?.key===key&&validDay(v.time)&&Number.isSafeInteger(v.month)&&v.month>=0&&
    v.month<=s.month&&Number.isSafeInteger(v.product)&&!!products[v.product]&&(
    key==='order'?Number.isSafeInteger(v.lotId)&&v.lotId>0&&v.amount>0:
    key==='supply'?Number.isSafeInteger(v.qty)&&v.qty>0:
    key==='layout'&&Number.isFinite(v.before)&&v.before>=0&&Number.isFinite(v.after)&&v.after>v.before)
  if(s.careerChoices!==undefined) {
    if(!s.careerChoices||Array.isArray(s.careerChoices)||typeof s.careerChoices!=='object') fail()
    for(const [key,v] of Object.entries(s.careerChoices)) if(!validChoice(v,key)) fail()
  }
  if(s.careerChoice!==undefined&&(!validChoice(s.careerChoice,s.careerChoice?.key)||
     !s.careerChoices?.[s.careerChoice.key])) fail()
  for(const e of Object.values(s.achievements||{})) {
    if(e.payments===undefined) continue
    if(!Array.isArray(e.payments)||e.payments.length!==(e.key==='paidDuo'?2:3)) fail()
    const seen=new Set()
    for(const r of e.payments) {
      if(!Number.isSafeInteger(r?.lotId)||r.lotId<=0||seen.has(r.lotId)||!validDay(r.paid)||r.paid>e.time||
        r.product!==null&&(!Number.isSafeInteger(r.product)||!products[r.product])||
        r.customer!==null&&typeof r.customer!=='string'||
        !(Number.isSafeInteger(r.margin)||r.margin===null)) fail()
      seen.add(r.lotId)
    }
  }
}
