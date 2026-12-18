'use strict'

// The harbour, factory wells and the authority all read the same physical balance.
const dockCost=950, dockPoint=[-5,24,1]
const riverOutlet=[-1.52,24.53,.86]
const monthlyCapacity={well:45,treatment:60,filter:40}
const waterMeter={well:'pumped',treatment:'treated',filter:'filtered'}
const ecoAssets={
  well:['Werksbrunnen',110,0,'Bis zu 45 m³ Grundwasser im Monat.'],
  treatment:['Kläranlage',270,0,'Reinigt bis zu 60 m³ im Monat.'],
  filter:['Rauchfilter',195,0,'Filtert bis zu 40 Einheiten Rauch im Monat.']
}
const waterCounts=()=>({city:0,pumped:0,volume:0,treated:0,dirt:0,smoke:0,filtered:0})
function waterState() {
  return {well:false,dock:false,level:100,pollution:0,current:waterCounts(),last:waterCounts(),bill:0}
}
function hasDock(s) {return s.water.dock||siteOwned(s,9)}
function buildDock(s,seconds=16) {
  if(hasDock(s)||s.lost||s.money<dockCost||!s.skills.includes(14)) return false
  s.water.dock=true
  startAssembly(s,s.water,seconds)
  s.assetValue+=dockCost
  book(s,-dockCost,'Baudock','investment',dockPoint)
  return true
}
function waterProfile(id,type) {
  const product=products[id]
  const dirty=['dye','steel','glass','pulp','coat','board','rubber','cell','mirror','mould','recover'].includes(type)
  const wet=dirty||!type&&[2,14,15,19,20,25,29,30,40,44,52,59,61].includes(id)
  const volume=type?(dirty?2:.25):wet?3:id===0?.25:1
  const smoke=type?Number(dirty):product.exhaust?1:0
  return {volume,smoke,load:wet?1:id===0?.08:.32}
}

// Paid refits enter service at handover. The preview always shows the completed installation.
function availableUnits(s,type) {
  if(!s.remodel||s.design) return count(s,type)
  return s.objects.filter(o=>o.type===type&&!(o.buildUntil>s.time)).length
}
function waterReserve(s,type) {
  const left=Math.max(0,monthlyCapacity[type]*availableUnits(s,type)-s.water.current[waterMeter[type]])
  if(type==='well') return s.water.well?Math.min(left,s.water.level*2):0
  return left
}

// Apply treatment at production time. A plant installed later cannot clean last week's discharge.
function recordWaste(s,id,qty,type) {
  const w=s.water,m=w.current,profile=waterProfile(id,type)
  const volume=qty*profile.volume,smoke=qty*profile.smoke
  const pumped=Math.min(volume,waterReserve(s,'well'))
  const treated=Math.min(volume,waterReserve(s,'treatment'))
  const filtered=Math.min(smoke,waterReserve(s,'filter'))
  w.level-=pumped/2
  m.city+=volume-pumped
  m.pumped+=pumped
  m.volume+=volume
  m.treated+=treated
  m.dirt+=profile.load*(volume-treated*.96)
  m.smoke+=smoke
  m.filtered+=filtered
}
function waterFees(m,y) {
  const green=y>=1980,rate=y>=2000?1.6:1
  return {
    'Leitungswasser':m.city*.06,
    'Grundwasser':green?m.pumped*.035*rate:0,
    'Abwasser':green?(m.volume*.02+m.dirt*.36)*rate:0,
    'Schornsteinabgabe':green?(m.smoke-m.filtered)*.42*rate:0
  }
}
function waterCost(m,y) {
  return Object.values(waterFees(m,y)).reduce((a,b)=>a+Math.round(b*100),0)/100
}
function waterLimits(y) {
  return {dirt:y>=2000?10:24,level:y>=2000?45:y>=1980?25:0}
}
function waterProblem(s) {
  const y=year(s),w=s.water,limit=waterLimits(y)
  if(y<1970) return ''
  if(w.last.dirt>limit.dirt) return 'Zu viel Schmutzfracht. Abwasser reinigen.'
  if(w.level<limit.level&&w.last.pumped>0) return 'Grundwasser zu niedrig. Brunnen abstellen.'
  return ''
}
const waterNews={
  1970:'Die Wasserbehörde nimmt jetzt unangemeldet Proben am Kai.',
  1980:'Die Grünen ziehen ins Rathaus ein. Abgaben auf Grundwasser, Abwasser und Rauch beschlossen.',
  2000:'Strengere Grenzwerte und höhere Umweltabgaben ab Januar.'
}
function waterMonth(s) {
  const w=s.water,m=w.current,y=year(s),period=year({month:s.month-1})
  w.last=m
  w.bill=waterCost(m,period)
  for(const [label,cost] of Object.entries(waterFees(m,period))) {
    const fee=Math.round(cost*100)/100
    if(fee) book(s,-fee,label,'water',dockPoint)
  }
  w.level=Math.min(100,w.level+7)
  const old=w.pollution
  w.pollution=Math.max(0,Math.min(100,w.pollution+m.dirt*.56-6))
  w.current=waterCounts()
  if(old>=45&&w.pollution<45) fileBrief(s,'water',{before:old,after:w.pollution})
  if(old<45&&w.pollution>=45) announce(s,'Fischsterben am Kai! Die Möwen bestellen jetzt auswärts.','warning','water')
  if(y!==period&&waterNews[y]) announce(s,waterNews[y],'info','water')

  // Unannounced sampling also happens between the general factory inspections.
  if(y>=1970&&!s.checks.some(c=>c.authority==='Wasserbehörde')&&random(s)<.12) audit(s,'Wasserbehörde')
}
function validateWater(s,fail) {
  const w=s.water
  if(!w||typeof w.well!=='boolean'||typeof w.dock!=='boolean'||w.dock&&!s.skills.includes(14)||
     ![w.level,w.pollution].every(n=>Number.isFinite(n)&&n>=0&&n<=100)||!Number.isFinite(w.bill)) fail()
  for(const m of [w.current,w.last]) {
    if(!m||!Object.keys(waterCounts()).every(k=>Number.isFinite(m[k])&&m[k]>=0)||
       m.pumped+m.city!==m.volume||m.treated>m.volume||m.filtered>m.smoke||m.dirt>m.volume) fail()
  }
}
