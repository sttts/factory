'use strict'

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
  if(r?.influence>s.month) return 'Bestechung'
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

function insiderOffer(s,p,slot,kind,product) {
  const status=insiderStatus(s,p,slot)
  if(status==='away'||status==='loyal') return
  const r=p.rival
  const risk=Math.min(75,12+(s.visits?.scandals||0)*6)
  if(r?.quietUntil>s.month) return
  if(kind==='tip'&&!(r?.intelUntil>s.month)) return {cost:12,risk:0}
  if(kind==='recruit'&&!(r?.source?.until>s.month)) return {cost:30,risk}
  const locked=status!=='paid'
  if(kind==='stop') return {cost:Math.ceil(siteFor(p).base*.06)+24,risk:risk+20,locked}
  if(kind==='copy'&&insiderPlans(s,p).includes(product)) {
    return {cost:Math.max(15,Math.ceil(research[product][2]*.18)),risk:risk+10,locked}
  }
}

// Recheck the quote at payment time. A takeover, a new month or completed research can void it.
function payInsider(s,p,slot,kind,product,point) {
  const offer=insiderOffer(s,p,slot,kind,product)
  if(!offer||offer.locked||offer.cost>s.money) return false
  const r=rivalAccount(p),site=siteFor(p)
  const label={tip:'Interna',recruit:'Bestechung',copy:'Industriespionage',stop:'Sabotage'}[kind]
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
