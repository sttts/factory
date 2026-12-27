'use strict'

let diplomacyId=0
const mishaps={fire:'Feuer',water:'Wasserschaden',accident:'Arbeitsunfall',sabotage:'Sabotage'}
function rivalStatus(s,p) {
  const r=p.rival
  if(r?.incident) return mishaps[r.incident.kind]
  if(p.owned) return ''
  if(!p.open) return 'Zum Verkauf'
  if(rescueWindow(s,p)) return 'Kapital gesucht'
  if(r?.deal?.kind==='pressure'&&!r.deal.declined&&r.deal.until>s.month) {
    return boycottAudit(s,p)<r.deal.until?'Stadtprüfung':'Boykottdrohung'
  }
  return ''
}

// Open the named firm and frame its yard beside the decision, even after visiting a different site.
function showRival(id) {
  if(!plantAt(state,id)) return
  switchWorks(state,id)
  visitSite(id)
  showSite(id,$('#win-plant'))
}

// Bind the demand to the original office. The player might already be inspecting another neighbour.
function boycottAction(s,win,command,arg) {
  const p=pendingBoycott(s)
  if(!hasControl||!p||waitingFor!==p||win.demand!==p.rival.deal) return
  if(command==='aid') helpRival(s,p,arg)
  if(command==='requestAudit'&&+arg===p.id) influenceRival(s,p,'report')
  if(pendingBoycott(s)!==p) saveLocal('resume')
}

function boycottDecision(s) {
  const p=pendingBoycott(s)
  if(!p) return ''
  const site=siteFor(p)
  const art='<img class="manager" src="'+portrait(site.look,site.look)+'" alt="">'
  const voice=boycottLines[(p.charter?.kind??ownerId(p))-1]
  const cash=Number.isInteger(s.money)?mark(s.money):unitMark(s.money)
  return speech(art,site.owner+' · '+site.name,voice.replace('{0}',mark(p.rival.deal.amount)))+
    row('Forderung an',companyLabel(s.identity))+row('Kasse',cash)+boycottPanel(s,p,true)
}

function boycottPanel(s,p,decision=false) {
  const d=boycottAt(s,p)
  if(!d) return ''
  const threat=d.kind==='pressure',ally=p.rival?.ally
  const audit=threat?boycottAudit(s,p):Infinity
  const reviewing=audit<d.until
  const deadline=reviewing?'Stadtprüfung':threat?'Zahlungsfrist':'Letzter Boykottmonat'
  const allyName=threat&&ally?.until>s.month?siteAt(s,ally.id).name:''
  const start=d.until-(threat?2:3),end=Math.min(audit,d.until)

  // A report filed before the threat (or in an older save) had no fee or market restriction.
  let response=paragraph('Du kannst nur ein Viertel der freien Ware kaufen.')
  if(reviewing) response=paragraph(d.withheld===undefined?
    'Das Rathaus prüft vor der Frist. Bei einem Kartell entfällt die Forderung.':boycottWarning(audit))
  else if(threat) response='<div class="boycott-choices">'+
    button('Zahlen · '+mark(d.amount)+'<small>Der Einkauf bleibt frei.</small>','aid:pay',!!p.offer||d.amount>s.money)+
    reportButton(s,p)+
    button('Ablehnen · Boykott beginnt<small>Drei Monate lang nur ¼ der freien Ware.</small>','aid:decline',!!p.offer)+'</div>'
  const stock='Vorrat · '+s.stock[d.product]+' × '+products[d.product].material
  const card=decision?businessCard(sampleImage(d.product,true),'Lieferboykott angedroht',stock,boycottTrade(s,p),'risk'):
    boycottFigure(p,d)+row(stock,boycottTrade(s,p))
  return '<section class="bid boycott-case">'+card+
    (allyName?row('Verbündet mit',allyName):'')+
    row(deadline,dateAt(reviewing?audit:d.until-1))+
    meter((end*MONTH-s.time)*100/(MONTH*(end-start)))+
    '<small>Dein Lager und bestätigte Lieferungen bleiben unangetastet.</small>'+
    (threat&&p.offer?paragraph('Prüft Gebot'):'')+response+'</section>'
}

function rescueDetails(amount,until) {
  return mark(amount)+' · Frist bis '+dateAt(until-1)
}
function rescuePanel(s,p) {
  const until=rescueWindow(s,p)
  if(!until||p.offer) return ''
  const r=p.rival,d=r.deal
  const refusal=visitRecord(s,p,'refusals')
  const remembered=refusal!==undefined
  const choice=(label,key,cost,disabled=false)=>button(label+' · '+mark(cost),'aid:'+key,disabled||cost>s.money)
  const {need,stake,invest,control,buy}=rivalTerms(s,p)
  const options=
    (remembered?row('Aus dem Terminkalender',dateAt(refusal))+paragraph('„Damals hatte ich keine Zeit für Sie. Inzwischen hat die Bank sehr viel Zeit für mich.“'):
      paragraph('„Die Bank will Sicherheiten. Ich hatte auf Ihr gutes Herz gehofft.“'))+
    group(d.counter?row('Nachlass',Math.round((1-d.counter)*100)+' %'):button('Preis drücken','aid:haggle'),
      !r.loan?choice('Kredit · 12 Mon. · 8 %','loan',need):'',
      stake>holding(p)?choice('Auf '+stake+' % erhöhen','invest',invest):'',
      choice('Kontrolle · 51 %','control',control),choice('Übernahme · 100 %','buy',buy))+
    '<small>Der Kredit kann ausfallen. Bei einer Absage können andere Firmen zugreifen.</small>'
  return '<div class="bid">'+row('Kapital gesucht',rescueDetails(need,until))+
    meter((until*MONTH-s.time)*100/(MONTH*rescueMonths))+
    options+group(button(remembered?'Absagen · Der Chef hat leider keine Zeit für Sie.':'Absagen','aid:decline'))+'</div>'
}

function boycottWarning(due) {
  return 'Bis Anfang '+dateAt(due)+' gibt es nur ¼ der freien Ware. Bei einem Kartell entfällt die Forderung.'
}
function reportButton(s,p) {
  const {demand,due,pending,blocked}=rivalReport(s,p)
  if(pending!==Infinity) return row('Prüfung',dateAt(pending))
  const action='requestAudit:'+p.id
  if(!demand) return button('Prüfung beantragen',action,blocked)
  if(s.network.reportAfter>s.month) return row('Nächster Hinweis',dateAt(s.network.reportAfter))
  if(due>=demand.until) return row('Prüfung zu spät',dateAt(due))
  const free=s.available[demand.product]
  const terms=products[demand.product].material+' · '+boycottShare(free)+' statt '+free+' Stück'
  const title='Stadtprüfung · einmalig '+mark(boycottFee)+(blocked?' · Zu wenig Geld':'')
  return '<span class="paid-report">'+button(title+'<small>'+boycottWarning(due)+'</small><small>'+terms+'</small>',action,blocked)+'</span>'
}
function rivalReports(s) {
  const entries=allPlants(s).filter(p=>!p.owned&&(p.rival?.rumor>s.month||p.rival?.audit))
  if(!entries.length) return ''
  return '<div class="siteLine"><b>Hinweise aus der Stadt</b>'+
    paragraph('Ein Treffen allein ist kein Beweis. Ein falscher Verdacht kostet Sympathie.')+
    entries.map(p=>row(siteFor(p).name,reportButton(s,p))).join('')+'</div>'
}
function rivalPanel(s,p) {
  const r=p.rival||{},t=s.network.meeting
  const stop=r.incident?row(mishaps[r.incident.kind],dateAt(r.incident.until)):''
  if(p.owned) return stop
  const groupLinks=allPlants(s).filter(q=>q.parent===p.id)
  const contact=t&&(t.from===p.id||t.to===p.id)?row('Geschäftsbesuch',siteAt(s,t.from).owner+' → '+siteAt(s,t.to).owner):''
  const parent=p.parent?row('Mutterfirma',button(siteAt(s,p.parent).name,'visit:'+p.parent)):''
  const children=groupLinks.length?row('Tochterwerke',group(...groupLinks.map(q=>button(siteFor(q).name,'visit:'+q.id)))):''
  const profile=directorProfile(p)
  const style=profile?.label?row('Verhandlungsstil',profile.label):''

  // The sign is public. A rival's research ledger needs a tour or an insider.
  const inside=canSeeWorks(s,p)||r.intelUntil>s.month
  const product=siteFor(p).product
  const lead=product==null?'':row('Produkt',button(products[product].name,'readTech:'+productTech(product)))
  const header=stop+lead+contact+parent+children+rescuePanel(s,p)+style+worksAccessPanel(s,p)+insiderLink(s,p)+
    (r.insight>s.month?row('Verhandlungslimit · 1 %',dateAt(r.insight)):'')+
    (inside&&r.study?.copied?row('Fremde Pläne',products[r.study.product].name+' · '+dateAt(r.study.until)):'')+
    (r.loan?row('Rückzahlung · '+dateAt(r.loan.due),mark(Math.ceil(r.loan.amount*1.08))):'')+
    group(button('<span>'+(diplomacyId===p.id?'▴':'▾')+'</span> Diplomatie','diplomacy'),row('Vertrauen',(r.trust||0)+' / 10'))
  if(diplomacyId!==p.id) return header
  const shared=rivalProduct(s,p),pact=activeAccord(s,p)
  const blocked=!p.open||!!r.deal||r.trust< -3
  const gift=r.contact>s.month
  const deals=pact?row(pact.product===null?'Lieferpakt':'Preisabsprache · '+products[pact.product].name,dateAt(pact.until))+
    (pact.product!==null?row(pactPrice(s,pact.product)>1.1?'Duopol':'Kartell','+'+Math.round((pactPrice(s,pact.product)-1)*100)+' %'):'')+
    button('Abkommen lösen','accord:break'):
    group(!p.founder?button('Lieferpakt · 15 M','accord:pact',blocked||s.money<15):'',
      shared!==null?button('Preisabsprache · 30 M','accord:ring',blocked||s.money<30||!!priceRing(s,shared)||
        !(r.trust>=1||holding(p)>=10)):'')+
    (!p.founder?'<small>Ein Jahr lang 10 % Rabatt im Vertrieb. Der Partner bietet bei Grundstücken nicht gegen dich.</small>':'')+
    (shared!==null?paragraph('Preisabsprache ab Vertrauen 1 oder 10 % Anteil. Höhere Preise, weniger Nachfrage. Verrat und Geldstrafen drohen.'):'')
  return header+'<div class="siteLine rival-file">'+paragraph(profile.bio)+
    (inside?row('Kasse',mark(r.cash??Math.round(siteFor(p).base*.19)))+row('Kredite',mark(r.debt||0)):'')+
    (inside&&r.study?row('Forschung',button(products[r.study.product].name,'readTech:'+productTech(r.study.product))+' · '+dateAt(r.study.until)):'')+
    (r.ally?.until>s.month?row('Verbündet mit',button(siteAt(s,r.ally.id).name,'visit:'+r.ally.id)):'')+
    (r.bought>s.month?row('Unter vier Augen',dateAt(r.bought)):'')+
    (gift?row('Nächste Einladung',dateAt(r.contact)):'')+
    group(button('Pralinen · 12 M','gesture:gift',gift||s.money<12),button('Bestechung · 50 M','gesture:bribe',gift||s.money<50))+
    row('Entdeckungsrisiko',rivalRisk(s)+' % · '+mark(150))+deals+
    paragraph(r.rumor>s.month?'Es gibt ein Gerücht. Der Bürgermeister könnte eine Prüfung ansetzen.':'Ohne Hinweis kostet ein Fehlalarm fünf Sympathiepunkte.')+
    group(reportButton(s,p),link('Rathaus','mayor'))+
    (s.network.reportAfter>s.month?row('Nächster Hinweis',dateAt(s.network.reportAfter)):'')+'</div>'
}

function rivalColumn(s,n) {
  if(!n.industry?.length) return ''
  return '<h4>Aus den Chefetagen</h4>'+n.industry.map(item=>{
    const site=siteFor(plantAt(s,item.id))
    const target=item.target?siteAt(s,item.target):null
    const product=products[item.product]
    const goods=['squeeze','boycott'].includes(item.kind)?product?.material:product?.name
    const details=item.kind==='help'?['Kapital gesucht',rescueDetails(item.amount,n.month+rescueMonths)]:
      [target?.owner||target?.town,goods,item.amount?unitMark(item.amount):''].filter(Boolean)
    return '<aside><img class="manager" src="'+portrait(site.look,site.look)+'" alt=""><b>'+site.owner+'</b>'+
      paragraph(rivalStories[item.kind])+(details.length?'<small>'+details.join(' · ')+'</small>':'')+
      group(button(site.name,'visit:'+item.id),target?button(target.town,(plantAt(s,item.target)?'visit:':'lot:')+item.target):'')+'</aside>'
  }).join('')
}

function drawRivalEvents(s,enqueue,sky) {
  const t=s.network.meeting
  if(t&&!t.queued&&!t.roadRecovery) {
    const pose=tripPose(t),{x,y}=pose
    if(inDistrictView(x,y,190)) {
      const route=siteAt(s,t.from).owner+(t.returning&&t.wait<=0?' ← ':' → ')+siteAt(s,t.to).owner
      const car={...pose,vy:pose.turn||pose.vy,distance:t.offset}
      if(sky.night&&t.wait<=0) directorBeam(car,t.car,sky.night)
      enqueue(x+y+.03,()=>visitCar(s,{stage:t.wait>0?'meeting':'road',car},sky,t))
      enqueue(205,()=>at(x,y,1.52,()=>{
        ctx.font='bold 14px Trebuchet MS,sans-serif'
        const w=ctx.measureText(route).width+18
        rect(-w/2,-20,w,23,'#fff0b5',ink,2,5)
        ctx.textAlign='center'
        ctx.fillStyle=ink
        ctx.fillText(route,0,-4)
        hitBox('site:'+t.from,x,y,-.64,163,146,route,'Geschäftsbesuch')
      }))
    }
  }
  for(const p of allPlants(s)) {
    const issue=p.rival?.incident
    if(!issue) continue
    const [x,y]=plantPoint(p.id)
    if(!inDistrictView(x,y,340)) continue
    enqueue(x+y+5.1,()=>{
      const time=motionTime(s)
      if(issue.kind==='fire') {
        const fire={x,y,z:1.55,point:iso(x,y,1.55),t:time,heat:.84,steam:.24,front:1,tail:0,localCrew:true}
        drawPressFire(fire)
        plantFirefighters(s,x+1.15,y+1.3,fire)
      } else {
        if(issue.kind==='water') at(x,y+1,0,()=>oval(0,0,67+Math.sin(time*5)*5,24,'#72bde1bb','#ddfdff'))
        person(8,x,y+1,time,1,'notes')
        craftsperson(time,x+1,y+1,0,-1,true)
      }
      hitBox('site:'+p.id,x,y,-.75,130,185,mishaps[issue.kind],siteFor(p).name+' · '+dateAt(issue.until))
    })
  }
}
