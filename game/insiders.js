'use strict'

// Both sides pay the same fees for inside information, introductions and blueprints.
const tipPrice=12,contactPrice=30,retentionBonus=18
const leakLabels={tip:'Interna',copy:'Industriespionage',stop:'Sabotage'}

// Each workstation keeps its own employee between visits, even when the map is off screen.
function insiderMood(s,p,slot) {
  const r=p.rival
  const base=25+(p.id*13+slot*37+Math.floor(s.month/3)*17)%65
  const loss=Math.min(24,(r?.losses||0)*6)
  const pressure=(r?.cash<0?15:0)+(r?.violation>s.month?14:0)+(p.buildUntil>s.time?7:0)
  return Math.max(5,base-loss-pressure)
}

function insiderStatus(s,p,slot) {
  if(!p||p.owned||!p.open||s.lost||!Number.isInteger(slot)||slot<0||slot>=50) return 'away'
  const r=p.rival
  if(r?.source?.until>s.month&&r.source.slot===slot) return 'paid'
  return insiderMood(s,p,slot)<45?'willing':'loyal'
}

function rivalViolation(s,p) {
  const r=p.rival
  if(r?.influence>s.month||r?.bribery>s.month) return 'Bestechung'
  if(r?.ally?.until>s.month) return 'Kartell'
  if(r?.violation>s.month) return 'Arbeitsschutz'
  return ''
}

// Only completed projects and products physically made here can supply usable drawings.
function insiderPlans(s,p) {
  const ids=new Set([siteFor(p).product,...(p.rival?.known||[])])
  return [...ids].filter(id=>id!=null&&year(s)>=research[id][1]&&!s.skills.includes(id)&&
    !s.network.dossiers?.includes(id)&&(s.research?.id!==productTech(id)||s.research.remaining>1))
}

function planPrice(product) {
  return Math.max(15,Math.ceil(research[product][2]*.18))
}

function insiderOffer(s,p,slot,kind,product) {
  const status=insiderStatus(s,p,slot)
  if(status==='away'||status==='loyal') return
  const r=p.rival
  const risk=Math.min(75,12+(s.visits?.scandals||0)*6)
  if(r?.quietUntil>s.month) return
  if(kind==='tip'&&!(r?.intelUntil>s.month)) return {cost:tipPrice,risk:0}
  if(kind==='recruit'&&!(r?.source?.until>s.month)) return {cost:contactPrice,risk}
  const locked=status!=='paid'
  if(kind==='stop') return {cost:Math.ceil(siteFor(p).base*.06)+24,risk:risk+20,locked}
  if(kind==='copy'&&insiderPlans(s,p).includes(product)) {
    return {cost:planPrice(product),risk:risk+10,locked}
  }
}

// Recheck the quote at payment time. A takeover, a new month or completed research can void it.
function payInsider(s,p,slot,kind,product,point) {
  const offer=insiderOffer(s,p,slot,kind,product)
  if(!offer||offer.locked||offer.cost>s.money) return false
  const r=rivalAccount(p),site=siteFor(p)
  const label=kind==='recruit'?'Bestechung':leakLabels[kind]
  const location=point||plantPoint(p.id)
  book(s,-offer.cost,label+' · '+site.name,'capital',location)
  if(kind==='tip') {
    r.intelUntil=s.month+3
    if(rivalViolation(s,p)) r.rumor=r.intelUntil
    return 'tip'
  }

  // One assignment per contact, with a cooling-off period across the entire works.
  const caught=random(rivalStream(s))*100<offer.risk
  if(kind==='recruit'&&!caught) {
    r.source={slot,until:s.month+6}
    return 'recruited'
  }
  delete r.source
  r.quietUntil=s.month+6
  if(caught) {
    book(s,-150,'Geldstrafe · '+site.name,'expense',location)
    recordScandal(s,10)
    changeFavor(s,-12)
    changeTrust(p,-4)
    rivalNews(s,p,'spy',0,150)
    return 'caught'
  }
  if(kind==='stop') {
    rivalIncident(s,p,'sabotage')
    return 'stopped'
  }

  // The laboratory must still satisfy the technology tree. An active project only saves time.
  const dossiers=s.network.dossiers??=[]
  dossiers.push(product)
  if(s.research?.id===productTech(product)) s.research.remaining=Math.ceil(s.research.remaining/4)
  return 'copied'
}

// A rival can buy one favour at a time. Only the named employee can accept or refuse it.
function openToOffer(s,w) {
  if(!w||w.training||w.sick||w.heard&&w.answerMonth>=s.month-2) return false
  if(w.request&&!concerns[w.request.key].open(s,w)) return false
  const {mood,trust}=rapport(s,w)
  return mood<45&&trust<50
}

function approachedWorker(s) {
  const a=s.network.approach
  return a&&s.workers.find(w=>w.serial===a.serial)
}

function hostileBuyer(s,p) {
  return p?.open&&!p.owned&&!p.parent&&sites[p.id]&&!p.rival?.deal&&
    !activeAccord(s,p)&&(p.rival?.trust||0)<2&&directorProfile(p).guile>=3
}

// A copy can shorten an existing project. It cannot displace another one or bypass a patent.
function wantedPlans(s,p,id) {
  const r=p.rival
  return id>0&&s.skills.includes(id)&&!standardTechnology(s,productTech(id))&&!excludesRivals(s,id)&&products[id].sector!=='sea'&&
    siteFor(p).product!==id&&!r.known.includes(id)&&(!r.study||r.study.product===id&&r.study.until>s.month+1)
}

function approachPrice(kind,product) {
  return kind==='tip'?tipPrice:kind==='stop'?60:planPrice(product)
}

function startApproach(s,p,w,kind,product=null) {
  const n=s.network
  if(s.lost||n.approach||n.nextApproach>s.month||!hostileBuyer(s,p)||p.offer||!openToOffer(s,w)||
    !s.workers.includes(w)||!Object.hasOwn(leakLabels,kind)) return false
  const r=rivalAccount(p)
  if(kind==='copy' ? !wantedPlans(s,p,product) : product!==null) return false
  if(kind==='stop'&&(s.incident||s.strike)) return false
  const fee=approachPrice(kind,product)
  const retainer=kind==='tip'?0:contactPrice
  if(r.cash<fee+retainer) return false
  r.cash-=retainer
  n.approach={buyer:p.id,serial:w.serial,kind,product,due:s.month+2}
  n.nextApproach=s.month+14
  announce(s,w.name+' · Fragwürdiges Angebot · '+siteFor(p).name,'warning',null)
  return true
}

function keepEmployee(s,serial,pay=true) {
  const a=s.network.approach,w=approachedWorker(s)
  if(s.lost||!w||a.serial!==serial||s.month>=a.due) return false
  if(openToOffer(s,w)) {
    if(!pay||s.money<retentionBonus) return false
    book(s,-retentionBonus,'Treueprämie · '+w.name,'expense',staffPoint(s,w))
    w.goodwill=Math.min(40,(w.goodwill||0)+12)
  }
  refuseApproach(s,w)
  return true
}

function refuseApproach(s,w) {
  const {buyer}=s.network.approach
  delete s.network.approach
  const r=rivalAccount(plantAt(s,buyer))
  r.rumor=r.bribery=s.month+4
  announce(s,w.name+' · Angebot ausgeschlagen · '+siteAt(s,buyer).name,'success','mayor','refused-offer')
}

function resolveApproach(s) {
  const a=s.network.approach
  const w=approachedWorker(s),p=plantAt(s,a.buyer)
  if(!w||!hostileBuyer(s,p)) {
    delete s.network.approach
    return
  }
  if(!openToOffer(s,w)) return refuseApproach(s,w)
  if(s.month<a.due) return
  delete s.network.approach
  const {kind,product}=a,r=p.rival
  if(kind==='copy'&&!wantedPlans(s,p,product)||kind==='stop'&&(s.incident||s.strike)) return
  const fee=approachPrice(kind,product)
  if(r.cash<fee) return
  r.cash-=fee
  r.rumor=r.bribery=s.month+4
  const risk=kind==='tip'?0:kind==='copy' ? .22 : .32
  if(random(rivalStream(s))<risk) {
    r.cash-=150
    rivalNews(s,p,'foiled',0,150)
    announce(s,siteFor(p).name+' · Bestechung aufgeflogen','success','mayor','counterspy')
    return
  }

  // Existing incident, research and negotiation rules also govern an attack against the player.
  if(kind==='tip') {
    r.insight=s.month+3
    const faults=problems(s)
    if(localOffices.some(office=>faults[office])) smear(s,p,'charge')
  } else if(kind==='copy') {
    const months=r.study?r.study.until-s.month:research[product][3]
    r.study={product,until:s.month+Math.ceil(months/4),copied:true}
  } else {
    s.incident={kind:'Sabotage',until:(s.month+2)*MONTH,cost:48}
    s.revision++
  }
  rivalNews(s,p,{tip:'leaked',copy:'stolen',stop:'missing'}[kind],0,fee,product)
  announce(s,w.name+' · '+leakLabels[kind]+' · '+siteFor(p).name,'warning','paper','counterspy')
}

// Do not consume any random numbers in a contented factory.
function approachMonth(s,peers) {
  const n=s.network
  if(n.approach) return resolveApproach(s)
  if(s.lost||s.month<6||s.month%2||s.month<n.nextApproach||s.strike||s.incident) return
  const willing=s.workers.filter(w=>openToOffer(s,w))
  if(!willing.length) return
  const buyers=peers.filter(p=>hostileBuyer(s,p)&&!p.offer&&p.rival.cash>=tipPrice)
  const rng=rivalStream(s)
  if(!buyers.length||random(rng)>.32) return
  const pick=list=>list[Math.floor(random(rng)*list.length)]
  const p=pick(buyers),w=pick(willing)
  const product=s.skills.findLast(id=>wantedPlans(s,p,id))
  if(product!==undefined&&(w.job==='Forschung'||random(rng)<.55)&&startApproach(s,p,w,'copy',product)) return
  if(s.job&&random(rng)<.45&&startApproach(s,p,w,'stop')) return
  startApproach(s,p,w,'tip')
}
