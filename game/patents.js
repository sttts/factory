'use strict'

// The office has its own random sequence. Opening a case cannot alter market quotes or applicants.
const patentReview=12,patentTerm=120,patentWindow=12
const lawyerFee=10,lawyerWage=3,lawyers=['Dr. Klara Klammer','Otto Siegel','Dr. Rita Register']
function patentOffice(s) {
  return s.patents??={ahead:false,lawyers:0,cases:{},seed:34758,next:s.month+6}
}
function patentPayroll(s) {return (s.patents?.lawyers||0)*lawyerWage}

// A small experimental series can start two years early. Retained researchers extend that lead.
function researchLead(s) {
  const team=s.workers.filter(w=>w.job==='Forschung'&&!w.lineId&&!w.sick&&!w.training)
  return 2+Math.min(3,team.reduce((sum,w)=>sum+(w.ability>=4?2:1),0))
}
function researchYear(s,id,ahead=s.patents?.ahead) {
  return Math.max(1950,techniques[id][1]-(ahead?researchLead(s):0))
}
function researchBreakthrough(s,scientists) {
  const work=s.research
  if(!work||work.remaining<=0||s.patents?.discovery||!scientists.length||s.strike) return
  const chance=Math.min(.35,.07+scientists.reduce((n,w)=>n+w.ability*.03,0))
  const office=patentOffice(s)
  if(random(office)>=chance) return
  const inventor=scientists[Math.floor(random(office)*scientists.length)]
  work.remaining-=2
  announce(s,'Forschungsdurchbruch · '+inventor.name+' · '+techniques[work.id][0],'success','lab')

  // Remember the inventor when the accounting code clears the completed research slot.
  office.discovery={id:work.id,author:patentAuthor(inventor)}
}

// Product, machine and process numbers have distinct namespaces in the register.
function patentKey(tech) {
  const id=techProduct(tech)
  return id===null?'t'+tech:'p'+id
}
function patentTitle(key) {
  const id=key.slice(1)
  if(key[0]==='p') return products[id].name
  if(key[0]==='t') return techniques[id][0]
  if(key==='mpress') return 'Pressen'
  return buildables[id][0]
}
function patentCost(key) {
  const id=key.slice(1)
  const base=key[0]==='m'?buildables[id][1]:key[0]==='p'?research[id][2]:techniques[id][2]
  return Math.max(20,Math.round(base*.25))
}
function patentState(s,c) {
  if(c.filed===undefined) return s.month<c.created+patentWindow?'idea':'missed'
  if(s.month<c.filed+patentReview) return 'pending'
  return s.month<c.filed+patentReview+patentTerm?'active':'expired'
}
function patentActive(s,key) {
  const c=s.patents?.cases[key]
  return !!c&&patentState(s,c)==='active'
}
function patentWorkload(s) {
  return Object.values(s.patents?.cases||{}).filter(c=>patentState(s,c)==='pending').length
}
function changeLawyers(s,delta) {
  const office=patentOffice(s)
  if(s.lost) return false
  if(delta===1&&office.lawyers<lawyers.length&&s.money>=lawyerFee) {
    book(s,-lawyerFee,'Patentanwalt · '+lawyers[office.lawyers])
    office.lawyers++
  } else if(delta===-1&&office.lawyers>patentWorkload(s)) office.lawyers--
  else return false
  return true
}
function filePatent(s,key) {
  const office=s.patents,c=office?.cases[key]
  if(!c||s.lost||patentState(s,c)!=='idea'||patentWorkload(s)>=office.lawyers) return false
  const fee=patentCost(key)
  if(s.money<fee) return false
  c.filed=s.month
  if(office.popup===key) delete office.popup
  book(s,-fee,'Patentanmeldung · '+patentTitle(key))
  announce(s,'Antrag eingereicht · '+patentTitle(key)+' · '+dateAt(s.month+patentReview),'info','patents')
  return true
}

// Competitors cannot offer the same product. With a protected machine they must use older tooling.
function excludesRivals(s,id) {
  return s.skills.includes(id)&&year(s)<research[id][1]||patentActive(s,'p'+id)
}
function patentPremium(s,id) {
  if(patentActive(s,'p'+id)) return 1.12
  return excludesRivals(s,id)?1.08:1
}
function rivalEfficiency(s,id) {
  if(excludesRivals(s,id)) return 0
  if(!s.patents) return 1
  const protectedTool=patentActive(s,'mpress')||patentActive(s,'mbench')||toolChains[id].some(type=>patentActive(s,'m'+type))
  const protectedProcess=improvements.some((t,k)=>patentActive(s,'t'+(classicCount+k)))
  return protectedTool||protectedProcess ? .85 : 1
}

// Variants for the same stage do not stack. The original process remains usable after expiry.
const patentStages={pack:[9,16],lift:[10,18],press:[11,13],travel:[12,14,17],parts:[15]}
function patentSpeed(s,stage,type) {
  if(!s.patents) return 1
  if(type&&patentActive(s,'m'+type)||patentStages[stage].some(id=>patentActive(s,'t'+id))) return 1.15
  return 1
}
function applyPatentSpeeds(s) {
  if(!s.patents) return
  s.output*=patentSpeed(s,'press','press')
  s.packSpeed*=patentSpeed(s,'pack','bench')
  s.liftSpeed*=patentSpeed(s,'lift')
  s.travel*=patentSpeed(s,'travel')
}

function patentAuthor(w) {
  return {serial:w.serial,name:w.name,look:w.look}
}
function patentSuggestion(s) {
  const office=patentOffice(s)
  const pick=list=>list[Math.floor(random(office)*list.length)]
  const staff=s.workers.filter(w=>!w.sick&&!w.training)
  if(!staff.length||s.strike) return

  // Suggest a design that workers can actually encounter on this factory floor.
  const tools=new Set(['bench',...s.objects.filter(o=>Object.hasOwn(departments,o.type)).map(o=>o.type)])
  if(s.presses.some(p=>!p.removed)) tools.add('press')
  const fresh=key=>{
    const c=office.cases[key]
    return !c||patentState(s,c)==='expired'&&s.month>=c.filed+patentReview+patentTerm+36
  }
  const machines=[...tools].map(type=>'m'+type).filter(fresh)
  const goods=s.skills.filter(id=>!standardTechnology(s,productTech(id))).map(id=>'p'+id).filter(fresh)
  const options=machines.length&&(!goods.length||!office.machine)?machines:goods
  if(!options.length) return
  const key=pick(options),author=patentAuthor(pick(staff))
  office.machine=key[0]==='m'
  office.cases[key]={created:s.month,author}
  announce(s,'Patentvorschlag · '+author.name+' · '+patentTitle(key),'info','patents')
}

function patentMonth(s,completed) {
  const office=patentOffice(s)
  const pay=patentPayroll(s)
  if(pay) book(s,-pay,'Patentanwälte')
  for(const [key,c] of Object.entries(office.cases)) {
    if(patentState(s,c)==='missed') {
      delete office.cases[key]
      if(office.popup===key) delete office.popup
    } else if(c.filed!==undefined) {
      if(s.month===c.filed+patentReview) announce(s,'Patent erteilt · '+patentTitle(key),'success','patents')
      if(s.month===c.filed+patentReview+patentTerm) announce(s,'Patentschutz abgelaufen · '+patentTitle(key),'warning','patents')
    }
  }
  if(completed!=null) {
    const key=patentKey(completed)
    const c=office.cases[key]={created:s.month,research:true}
    if(office.discovery?.id===completed) c.author=office.discovery.author
    delete office.discovery
    office.popup=key
    office.next=Math.max(office.next,s.month+2)
  }
  if(s.month>=office.next) {
    patentSuggestion(s)
    office.next=s.month+7+Math.floor(random(office)*5)
  }
}

function validatePatents(s,fail) {
  const office=s.patents
  if(office===undefined) return
  const integer=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
  const author=a=>a&&typeof a.name==='string'&&a.name.length<=100&&integer(a.serial,s.serial)&&integer(a.look,crew.length-1)
  if(!office||typeof office.ahead!=='boolean'||!integer(office.seed,4294967295)||
     !integer(office.lawyers,lawyers.length)||!integer(office.next,s.month+11)||
     !office.cases||typeof office.cases!=='object'||Array.isArray(office.cases)) fail()
  if(office.discovery&&(!s.research||office.discovery.id!==s.research.id||!author(office.discovery.author))) fail()
  const valid=new Set([...s.skills.map(i=>'p'+i),...s.network.upgrades.map(i=>'t'+i),'mpress','mbench',
    ...Object.keys(departments).map(type=>'m'+type)])
  for(const [key,c] of Object.entries(office.cases)) {
    if(!valid.has(key)||!c||!integer(c.created,s.month)||c.author&&!author(c.author)) fail()
    if(c.filed!==undefined&&(!integer(c.filed,s.month)||c.filed<c.created||c.filed>=c.created+patentWindow)) fail()
    if(patentState(s,c)==='missed') fail()
  }
  if(patentWorkload(s)>office.lawyers) fail()
  if(office.popup!==undefined&&(!valid.has(office.popup)||!office.cases[office.popup]?.research||
      patentState(s,office.cases[office.popup])!=='idea')) fail()
}
