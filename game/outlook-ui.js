'use strict'

// One visible decision. Keep the estimates open across refreshes while the game runs.
function researchOutlook(s,id) {
  const pinned=s.researchGoal===id,known=hasTech(s,id)
  const plan=researchGoalPlan(s,id)
  const pin=pinned?button('Ziel entfernen','clearResearchGoal'):known?'':button(
    s.researchGoal===undefined?'Als Forschungsziel merken':'Forschungsziel wechseln','researchGoal:'+id)
  const amount=plan.total+' Mon. · '+mark(plan.cost)
  const status=known?'✓ Ziel erreicht':amount
  const product=techProduct(id)
  const title=product===null?'Was ändert sich im Werk?':'Forschen oder warten?'
  const main=(known?'':launchComparison(s,id,product,plan))+(product===null?processComparison(s,id):'')
  const path=known?'':goalCalendar(s,plan)
  const patent=patentBreakdown(s,id,plan.end)
  const details=main||path||patent?'<details data-fold="lab-outlook"><summary>'+title+'</summary>'+
    path+main+patent+'</details>':''
  return (pin?group(pin):'')+(pinned?row('Ziel',status):'')+details
}

function goalCalendar(s,plan) {
  const cost=plan.cost>s.money?row('Finanzbedarf',mark(plan.cost-s.money)):''
  const next=plan.steps.find(step=>step.id===plan.next)
  const dates=plan.steps.map(step=>{
    const price=step.running?'In Arbeit':mark(step.cost)
    return row(techniques[step.id][0],dateAt(step.end)+' · '+price)
  }).join('')
  return row('Fertigstellung',dateAt(plan.end)+' · '+mark(plan.cost))+
    row('Forschung',plan.work+' Mon.')+row('Wartezeit',plan.wait+' Mon.')+cost+
    (next?row('Nächster Schritt',techniques[next.id][0]+' · '+dateAt(next.start)):'')+
    '<details data-fold="lab-timeline"><summary>Laborbelegung</summary>'+
    plan.known.map(id=>row(techniques[id][0],'✓ Serienreif')).join('')+dates+
    '<small>Aktuelle Besetzung und gesicherte Finanzierung vorausgesetzt.</small></details>'
}

function launchComparison(s,id,product,plan) {
  const early=s.patents?.ahead?plan:researchGoalPlan(s,id,true)
  const normal=s.patents?.ahead?researchGoalPlan(s,id,false):plan
  const quote=early.steps.find(step=>step.id===id)?.quote
  const price=quote?.early?row('Vorlaufforschung','+'+quote.early*advanceSurcharge+' %'):''
  const saving=quote?.saving?row('Maschinenbonus',mark(quote.saving)+' · '+quote.machineMonths+' Mon.'):''
  const plans=s.network.dossiers?.includes(product)?row('Fremde Pläne','−75 %'):''
  const dates=row('Mit Vorlauf',dateAt(early.end)+' · '+mark(early.cost))+
    row('Ohne Vorlauf',dateAt(normal.end)+' · '+mark(normal.cost))+
    row('Ohne Labor',dateAt(releaseMonth(standardYear(id)))+' · '+mark(0))+
    price+saving+plans
  if(product===null) return dates
  const q=launchOutlook(s,product,early,normal)
  const horizon=Math.round(q.headStart)+' Mon.'
  const benefit=q.issue?row('Engpass',q.issue):q.headStart?row('Vorsprung nach Mehrkosten',horizon+' · '+mark(q.benefit)):''
  return dates+row('Pflichtanschaffungen',mark(q.cost))+
    row('Bauzeit',Math.ceil(Math.max(q.build,q.pending))+' Tage')+
    row('Früheste Fertigung',dateAt(Math.floor(q.start)))+benefit+
    '<details data-fold="lab-market"><summary>Marktannahmen</summary>'+
    row('Nachfrage',q.demand+' Stück')+row('Konkurrenz',q.rivals)+
    row('Stück pro Monat',Math.floor(q.capacity))+row(q.order.name,unitMark(q.order.price))+
    row('Absatz im Vorsprung',q.units+' Stück')+
    '<small>Schätzung mit heutigen Preisen, Platz und Material. Neue Aufträge sind ungewiss.</small></details>'
}

function researchChange(a,b) {
  const number=n=>numberFormat.format(Math.round(n*10)/10)
  return number(a)+' → '+number(b)
}

function processComparison(s,id) {
  if(id===hydraulicTech) return paragraph('Der Umbau wird für jede Maschine einzeln bestellt.')
  const q=processOutlook(s,id)
  let result=''
  if(q.stock) {
    const {tied,value,level,delivery,risk,cover}=q.stock
    result=row('Vorrat',mark(tied))+row('Weniger Kapital im Lager',mark(value))+
      row('Nachkauf bei',level+' Stück')+row('Lieferzeit',Math.ceil(delivery)+' Tage')+
      (cover!==null?row('Vorrat',Math.floor(cover)+' Tage'):'')+
      (risk?'<small>⚠ <span>Die nächste Lieferung könnte zu spät kommen.</span></small>':'')+group(link('Materialfluss','production'))
  } else if(q.base) {
    const a=q.base,b=q.withUpgrade
    if(q.key) result+=row(stages[q.key].name,researchChange(a.capacity[q.key],b.capacity[q.key]))
    result+=row('Stück pro Monat',researchChange(a.rate,b.rate))+row('Engpass',b.label)
  } else {
    const unit=id===11?' s':id===12?' M':id===13?' %':''
    result=row(q.label,researchChange(q.before,q.after)+unit)
  }

  // The conveyor and the roller feed have separate prices and different effects on shipping.
  if(q.type) {
    const name=devices[q.type][0]+(q.type==='conveyor'&&q.cost?' · separate Anschaffung':'')
    result=row(name,q.active?'✓ Aktiv':mark(q.cost))+paragraph(devices[q.type][3])+result
  }
  if(id===railTech) result+=row('Gleisanschluss',q.active?'✓ Aktiv':mark(q.cost))+group(link('Güterbahnhof','rail'))
  if(!q.type&&id!==railTech) result+=row(techniques[id][0],q.active?'✓ Aktiv':id===jitTech?'Im Materialfluss einschalten':'Nach Forschung aktiv')
  return result
}

function patentBreakdown(s,id,end) {
  const p=patentOutlook(s,id,end)
  if(!p) return ''
  const planned=!p.state||p.state==='idea'
  return '<details data-fold="lab-patent"><summary>Patentbüro</summary>'+
    (planned?row('Anmeldegebühr',mark(p.cost))+row('Patentanwälte',p.free||'Kein Anwalt frei')+
      row('Prüfdauer',patentReview+' Monate'):'')+
    row('Schutz bei Erteilung',dateAt(p.review)+' → '+dateAt(p.expiry))+
    group(button('Patentbüro',p.state?'patentCase:'+p.key:'patentOffice'))+'</details>'
}
