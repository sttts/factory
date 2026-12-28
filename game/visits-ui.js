'use strict'

const visitTitle='Geschäftsbesuch'
const visitOutcomes={
  caught:'Bestechung aufgeflogen',refused:'Verhandlung abgebrochen',stake:'Anteilskauf',order:'Auftrag',goods:'Sofortverkauf',
  materials:'Material bestellt',transfer:'Unterwegs',run:'Anfahren',pause:'Stilllegen',stock:'Auf Vorrat',market:'Monatsverkauf'
}

// Open once per leg, including a resumed trip. Dragging the map always releases the camera.
let lastVisit,visitStage
function centerVisit(s) {
  const pos=visitWhere(s)
  const [u,v]=iso(pos.x,pos.y,pos.z+.7)
  focusMap(u,v+(camera.width<=760?66:0),camera.zoom)
}
function updateVisitDesk(s,tour) {
  const trip=s.visit
  if(s.lost||trip===lastVisit&&trip?.stage===visitStage) return
  const returning=lastVisit?.stage==='back'&&following===lastVisit
  lastVisit=trip
  visitStage=trip?.stage
  if(!trip) {
    $('#win-visit')?.remove()
    if(returning) showSite(0)
    return
  }

  // Stay at the invited plant while the car returns home.
  if(tour) {
    closeDecision()
    showSite(tour)
    if(camera.width>760) visitSite(tour)
    return
  }

  // A meeting can still request a decision without taking the map away from the active tool.
  if(building||toolView) return
  if(trip.stage!=='meeting'||following===trip) {
    following=trip
    camera.zoom=1.48
    centerVisit(s)
  }
  if(trip.stage!=='meeting') openPanel('visit')
}

function worksAccessPanel(s,p) {
  if(p.owned) return ''
  if(canSeeWorks(s,p)) {
    return '<div class="visitor-pass">'+row('Zutritt bis '+dateAt(worksAccessUntil(s,p)),button('Werk zeigen','locate:'+p.id))+'</div>'
  }
  if(!p.open) return row('Kein Zutritt','Ruht')
  const host=plantAt(s,tourHost(p)),site=siteFor(p)
  return (site.product===undefined?row('Lieferant',siteOutput(site)):
      group(button('Marktübersicht','boardOpen:'+site.product),button('Produktkatalog','catalog:'+site.product)))+
    (p.founder?row(button('Direktion · '+siteFor(host).name,'visit:'+host.id),'Vertrauen · '+(host.rival?.trust||0)+' / 10'):'')+
    '<aside class="visitor-pass locked"><b>Kein Zutritt zur Halle</b><small>'+
    (offersTour(s,p,host.id)?'Bitte die Direktion um eine Werksführung.':
      'Die Direktion zeigt dir die Halle ab Vertrauen '+tourTrust+'. Am Tor zählt manchmal auch Bargeld.')+'</small></aside>'
}

function visitorQuestion(s,question) {
  const who=s.identity?properName(s.identity.directorName):'Direktion'
  return '<div class="visit-question"><b>'+who+'</b> <span>„'+question+'“</span></div>'
}

function visitLinks(s,id) {
  const p=plantAt(s,id)
  if(s.visit) return group(link(visitTitle+' · '+siteAt(s,s.visit.id).name,'visit'))
  const a=visitAccess(s,p)
  if(a.banned) return paragraph('Hausverbot bis '+dateAt(a.banned))
  const contact=(kind,detail)=>button((kind==='boss'?'Direktion':visitRoles[kind])+'<small>'+detail+'</small>','appointment:'+kind+':'+id)
  const role=p.owned?'Weisung erteilen':offersTour(s,p,id)?'Werksführung':'Chefgespräch'
  const refusal=!a.accepted&&visitRecord(s,p,'refusals')!==undefined&&
    rivalLines.get(rivalContact(s,p)?.door||rivalTurn(s,p,'snub'))
  const reply=refusal?visitorQuestion(s,refusal[0])+'<div class="visit-answer"><b>Am Empfang</b> <span>„'+refusal[1]+'“</span></div>':''
  const info=a.accepted?(a.carpet?'Empfang auf dem roten Teppich':'Chefgespräch möglich'):declinedAppointment(id,s)
  return '<section class="visit-links"><b>'+visitTitle+'</b><div class="visit-contacts">'+
    contact('buy',p.owned?'Anlieferung':'Wir liefern')+contact('sell',p.owned?'Abholung':'Wir kaufen')+
    contact('boss',role)+'</div><small>'+info+'</small>'+
    reply+(!a.accepted?row('Firmenwert ab',mark(a.required))+'<small>Anteile und gute Gebote öffnen Türen.</small>':'')+'</section>'
}

function visitPortrait(s,v) {
  const site=siteAt(s,v.id)
  if(v.kind==='boss') return ['<img class="manager" src="'+portrait(site.look,site.look)+'" alt="">',site.owner]
  const look=(site.look+(v.kind==='buy'?2:5))%crew.length
  const names=['Ute Pfennig','Hugo Heller','Max Groschen','Alma Zoll','Else Kasse','Franz Beleg','Erich Ware','Rosa Rabatt','Fritz Fracht']
  return ['<img class="manager" src="'+portrait(look,10+v.id)+'" alt="">',names[look]]
}

function visitSpeech(s,v) {
  if(v.result?.type==='caught') return speech(official('audit',false),'Betriebsprüfung','Der Umschlag war zu dick für den Briefschlitz. Jetzt liegt er bei uns.')
  const [image,person]=visitPortrait(s,v)
  const who=person+' · '+visitRoles[v.kind]
  const exchange=rivalLines.get(liveMeetingLine(s,v))
  if(exchange) return visitorQuestion(s,exchange[0])+speech(image,who,exchange[1])
  if(v.bribe&&!v.result) return speech(image,who,'Was für ein hübscher Umschlag. Wo waren wir beim Preis?')

  // A completed instruction needs a receipt line, not another negotiation.
  return speech(image,who,visitReplies[v.result?.type])
}

function visitReceipt(s,v) {
  const r=v.result
  const failed=r.type==='caught'||r.type==='refused'
  const item=r.type==='materials'||r.type==='transfer'?'material':'name'
  return '<section class="visit-sheet '+(failed?'denied':'')+'"><strong>'+visitOutcomes[r.type]+'</strong>'+
    (r.product!==undefined?row(products[r.product][item],r.qty+' Stück'):'')+
    (r.type==='stake'?row('Beteiligung',holding(plantAt(s,v.id))+' %'):'')+
    (r.amount!==undefined?row(r.type==='caught'?'Geldstrafe':r.type==='order'?'Auftragswert':'Betrag',unitMark(r.amount)):'')+
    (r.type==='caught'?row('Firmenruf',s.network.reputation+' / 100')+paragraph('Hausverbot bis '+dateAt(s.visits.bans[v.id])):'')+
    (r.type==='order'?paragraph('Zahlung nach Auslieferung.'):'')+'</section>'
}

function visitControl(s,v,terms) {
  const p=plantAt(s,v.id)
  const card=rivalContact(s,p)
  const memory=v.kind==='boss'&&card?.insult!==undefined&&card.apology===undefined?row('Kränkendes Gebot',dateAt(card.insult)):
    v.kind==='buy'&&card?.rescue!==undefined?row('Hilfe in der Krise',dateAt(card.rescue)):''
  if(terms.type==='control') return memory+row('Beteiligung',holding(p)+' %')+
    group(button('Auf Vorrat','appointment:stock',p.open&&!p.wholesale),
      button('Monatsverkauf','appointment:market',p.open&&p.wholesale),
      button(p.open?'Stilllegen':'Anfahren',p.open?'appointment:pause':'appointment:run'))
  return memory+row(siteAt(s,terms.from).name+' → '+siteAt(s,terms.to).name,terms.fee==null?'':unitMark(terms.fee))+
    row(products[terms.product].material,terms.qty+' Stück')+
    button(terms.issue||'Jetzt losschicken','appointment:transfer',!!terms.issue)
}

function visitOffer(s,v,terms) {
  const stake=terms.type==='stake',order=terms.type==='order'
  const {cost,risk,fine}=bribeTerms(s,terms)
  const {sale,unit}=visitPrice(terms,0)
  const warning=terms.issue||(!sale&&s.money<visitPrice(terms,15).total?'Geld fehlt':'')
  const option=k=>stake?'→ '+(holding(plantAt(s,v.id))+k)+' %':products[k].name
  const offer=rate=>{
    const {total}=visitPrice(terms,rate)
    const label=rate?(sale?'+':'−')+rate+' %':'Annehmen'
    return button(label+'<small>'+unitMark(total)+'</small>','appointment:sign:'+rate,!!terms.issue||!sale&&s.money<total)
  }
  const rates=v.counter?[v.counter,15]:visitRates
  const difference=visitLimit(s,v)-visitLimit(s,v,false)
  const cause=stake?'Kränkendes Gebot':difference>0?'Hilfe in der Krise':'Verspätete Lieferung'
  return '<section class="visit-sheet"><b>'+visitOutcomes[terms.type]+'</b>'+
    (!v.bribe&&plantAt(s,v.id).rival?.insight>s.month?row('Verhandlungslimit · 1 %','Interna'):'')+
    (terms.options?.length>1?group(...terms.options.map(k=>button(option(k),'appointment:pick:'+k,
      k===(stake?terms.qty:terms.product)||!!v.counter||!!v.bribe))):'')+
    (stake?row('Beteiligung',holding(plantAt(s,v.id))+' % '+option(terms.qty)):
      row(products[terms.product][sale?'name':'material'],terms.qty+' × '+unitMark(unit)))+
    (order?row('Liefertermin',dateAt(terms.due))+'<small>Zahlung nach Auslieferung.</small>':'')+
    (difference?row(cause+' · Spielraum beim Preis',(difference>0?'+':'−')+Math.abs(difference)+' %'):'')+
    (warning?paragraph(warning):'')+
    (v.counter?row('Gegenangebot',(sale?'+':'−')+v.counter+' %'):'')+
    '<div class="visit-contacts">'+rates.map(offer).join('')+'</div>'+
    '<small>Bei Zusage ist das Angebot verbindlich.</small></section>'+
    (v.bribe?row('Bestechung',unitMark(v.bribe)):
      '<aside class="visit-risk">'+button('Bestechen · '+mark(cost)+'<small>15 % bei Erfolg</small>','appointment:bribe',!!terms.issue||s.money<cost)+
      '<small>Risiko '+risk+' % · Geldstrafe · '+mark(fine)+' · Firmenruf −16 · 6 Monate Hausverbot</small></aside>')
}

function tourChoices(s,v) {
  if(v.kind!=='boss'||v.result) return ''
  const plants=allPlants(s).filter(p=>canRequestTour(s,p))
  if(!plants.length) return ''
  return '<section class="visitor-pass"><small>„Für Sie bleibt das Tor drei Monate offen. Den Helm hätte ich gern zurück.“</small>'+
    group(...plants.map(p=>button('Werksführung · '+siteFor(p).name,'appointment:tour:'+p.id)))+'</section>'
}

function visitPanel(s) {
  const v=s.visit
  if(!v) return paragraph('Der Chef ist zurück im Büro.')+link('Werkskarte','region')
  const site=siteAt(s,v.id)
  if(v.stage!=='meeting') {
    const back=v.stage==='back'
    const {total,toDoor,toCar,road}=v.trip
    const start=back?toDoor:toCar
    const step=v.elapsed<start?'Zum Wagen':v.elapsed<start+road?directorBadge(directorCars[v.car],directorEra(s,v)).name:back?'Zum Büro':'Zum Empfang'
    return row('<span>'+(back?'Rückfahrt':'Hinfahrt')+'</span> · <span>'+step+'</span>',
      v.waiting?'Wartet auf freien Weg':dealClock(total-v.elapsed))+visitRoute(s,v)+
      '<div class="visit-appointment"><span>Termin</span> · <b>'+visitRoles[v.kind]+'</b></div>'+
      group(speed?'':button('Normaltempo','appointment:resume'),following===v?'':button('Mitfahren','appointment:follow'))
  }
  const terms=visitTerms(s)
  if(terms.type==='cancelled') return paragraph(terms.issue)+button('Rückfahrt','appointment:return')
  return '<div class="visit-banner" style="--plant:'+site.color+'">'+site.name+'</div>'+
    visitSpeech(s,v)+tourChoices(s,v)+(v.result?visitReceipt(s,v):terms.price?visitOffer(s,v,terms):visitControl(s,v,terms))+
    group(button('Rückfahrt','appointment:return'))
}

// All state-changing checks are repeated by the model after the click.
function visitAction(s,action) {
  const [prefix,cmd,arg]=action.split(':')
  if(prefix!=='appointment') return false
  if(Object.hasOwn(visitRoles,cmd)) beginVisit(s,+arg,cmd)
  else if(['meet','decline','agree'].includes(cmd)) {
    if(answerOwner(s,cmd,arg)) saveLocal('resume')
  } else if(cmd==='resume') setSpeed(1)
  else if(cmd==='follow'&&s.visit) {
    following=s.visit
    centerVisit(s)
  } else if(cmd==='return') returnFromVisit(s)
  else if(cmd==='tour') {
    if(requestTour(s,+arg)) updateVisitDesk(s,+arg)
  } else if(cmd==='bribe') bribeContact(s)
  else if(cmd==='sign') signVisit(s,+arg)
  else if(cmd==='pick') {
    const v=s.visit
    if(v?.stage==='meeting'&&!v.result&&!v.counter&&!v.bribe&&visitTerms(s).options?.includes(+arg)) v.choice=+arg
  } else directVisit(s,cmd)
  return true
}

// Keep the note in reading order. Float it only where there is room beside the current window.
function placeGateNote() {
  const hint=document.querySelector('#win-plant .visitor-pass.locked')
  if(!hint) return
  const win=hint.closest('.window'),content=hint.closest('.content')
  const box=content.getBoundingClientRect()
  const aside=win===panels.lastElementChild&&box.left>312&&innerWidth>760&&innerHeight>500
  hint.classList.toggle('beside',aside)
  if(!aside) return
  const contact=content.querySelector('[data-action^="meetHand:"],[data-action="diplomacy"]')
  const target=contact?.getBoundingClientRect()||box
  const y=target.top+target.height/2
  hint.classList.toggle('away',y<box.top||y>box.bottom)
  hint.style.top=Math.min(innerHeight-hint.offsetHeight-12,Math.max(8,y-hint.offsetHeight/2))+'px'
  hint.style.left=box.left-hint.offsetWidth-18+'px'
}
document.addEventListener('scroll',event=>{
  if(event.target.matches?.('#win-plant .content')) placeGateNote()
},true)
window.addEventListener('resize',placeGateNote)
