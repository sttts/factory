'use strict'

registerLocale(`
Die ersten 24 von {0} zählen für den Eilauftrag.|The first 24 of {0} count toward the rush order.|Les 24 premières unités sur {0} comptent pour la prime.|I primi 24 pezzi su {0} contano per il premio.|Las primeras 24 de {0} unidades cuentan para la prima.|全{0}個のうち最初の24個がボーナスの対象です。|订单共{0}件，前24件计入奖金目标。
Die erste Lieferung ist bezahlt. Du musst nichts bestellen.|The first delivery is paid for. No need to order anything.|La première livraison est payée. Rien à commander.|La prima consegna è pagata. Non devi ordinare nulla.|La primera entrega está pagada. No tienes que pedir nada.|最初の納品分は支払い済みです。発注は不要です。|首批货款已付，无需下单。
Der Weg zum Versand|The route to dispatch|Le trajet vers l’expédition|Il percorso verso la spedizione|El camino hasta el envío|出荷までの流れ|发货流程
Auftrag zeigen|Show order|Voir la commande|Mostra ordine|Ver pedido|受注を見る|查看订单
Lieferung verfolgen|Track delivery|Suivre la livraison|Segui consegna|Seguir envío|配送を追跡|跟踪配送
Startkapital|Starting capital|Capital initial|Capitale iniziale|Capital inicial|創業資金|启动资金
Offene Kundenbeträge|Still owed to us|Reste à encaisser|Da incassare|Por cobrar|未収金|应收余款
Löhne im Rückstand|Unpaid wages|Salaires impayés|Salari arretrati|Salarios pendientes|未払い賃金|拖欠工资
Zusage verpasst|Promise missed|Promesse non tenue|Promessa mancata|Promesa incumplida|約束の期限切れ|承诺逾期
Voraussichtlicher Abzug|Possible deduction|Retenue possible|Possibile penale|Posible descuento|遅延時の減額|可能扣款
Bei diesem Tempo sind wir {0}.|At this pace we'll be {0}.|À ce rythme, nous aurons {0}.|Di questo passo avremo {0}.|A este ritmo llevaremos {0}.|このペースでは{0}です。|按这个速度，我们会{0}。
Drei Monate Aufschub kosten 8 % vom Preis. Damit blieben uns {0} mehr.|Three more months cost 8% of the price. We'd still keep {0} more.|Trois mois de plus coûtent 8 % du prix. On gagnerait quand même {0} de plus.|Tre mesi in più costano l’8% del prezzo. Ci resterebbero {0} in più.|Tres meses más cuestan el 8 % del precio. Nos quedarían {0} más.|3か月の延長には8%の値引きが必要です。それでも{0}多く残ります。|延期三个月需降价8%，但我们仍能多赚{0}。
Mit {0} kommt das Material zu spät.|With {0}, supplies will arrive too late.|Avec {0}, les matières arriveront trop tard.|Con {0} il materiale arriverà troppo tardi.|Con {0} el material llegará tarde.|{0}の納品では間に合いません。|等{0}送来原料就太晚了。
{0} liefert in {1} Tagen. So könnten wir am {2} verladen.|{0} delivers in {1} days. We could load on {2}.|{0} livre en {1} jours. On pourrait charger le {2}.|{0} consegna in {1} giorni. Potremmo caricare il {2}.|{0} entrega en {1} días. Podríamos cargar el {2}.|{0}なら{1}日で届き、{2}に積み込めそうです。|{0}可在{1}天内送达，我们有望在{2}装车。
{0} statt {1}|{0} instead of {1}|{0} au lieu de {1}|{0} anziché {1}|{0} en vez de {1}|{1}から{0}に変更|原价{1}，现需{0}
Bei Verzug drohen {0} Abzug.|Late delivery could cost us {0}.|Un retard risque de coûter {0}.|Il ritardo potrebbe costarci {0}.|El retraso puede costarnos {0}.|遅れると{0}の減額です。|逾期可能扣款{0}。
Kasse nach Fälligkeiten|Cash after bills|Solde après échéances|Saldo dopo le scadenze|Caja tras vencimientos|支払後の残高|到期结算后余额
Kalkulation zeigen|Show estimate|Voir les calculs|Vedi calcolo|Ver cálculo|試算を見る|查看成本估算
Forschung prüfen|Review research|Étudier le projet|Esamina ricerca|Revisar investigación|研究を検討|查看研发计划
Frei nach Forschung und Rücklagen|Free after research and reserves|Disponible après recherche et réserves|Disponibile dopo ricerca e riserve|Disponible tras investigación y reservas|研究費と予備費を除いた残高|扣除研发费和预留款后可用
Je Linie drei Beschäftigte und ein eigener Packtisch.|Three people and a dedicated packing table per line.|Trois personnes et une table d’emballage par ligne.|Tre persone e un banco di imballaggio per linea.|Tres personas y una mesa de embalaje por línea.|各ラインには作業員3人と専用の梱包台が必要です。|每条产线需要三名员工和一张专用包装台。
`)

function salesExplanation(s) {
  if(supervision(s,0,'sales')) return 'Die Vertriebsleitung prüft die Anfragen nach deinen Vorgaben.'
  return s.autoOrder?'Ich übernehme rentable Folgeaufträge für dieses Produkt, wenn der Termin passt. Unter „Kundenanfragen“ können Sie selbst wählen.':
    'Die Automatik ist aus. Unter „Kundenanfragen“ wählen Sie den nächsten Auftrag.'
}

// Keep the amount and its currency together on narrow call cards.
const callAmount=n=>tr(mark(n)).replace(' ',' ')

function deadlineLine({race,current,rescue,gain}) {
  const cause=current?tr('Mit {0} kommt das Material zu spät.').replace('{0}',tr(current.name)):
    tr('Bei diesem Tempo sind wir {0}.').replace('{0}',raceOutcome(race.gap))
  if(rescue) return cause+' '+tr('{0} liefert in {1} Tagen. So könnten wir am {2} verladen.')
    .replace('{0}',tr(rescue.name)).replace('{1}',rescue.days).replace('{2}',lotDate(rescue.load).replace(' ',' '))
  return gain?cause+' '+tr('Drei Monate Aufschub kosten 8 % vom Preis. Damit blieben uns {0} mehr.')
    .replace('{0}',callAmount(gain)):cause
}

// All figures come from the same live offer as the controls. Escape names before inserting HTML.
function businessFacts(s,item) {
  const {job,order,id,estimate,urgent,stock,next,truck,cash,invoice,receipt,board,tech,cost,upgrade,role,plant}=item
  const lines=[]
  const line=(...fields)=>lines.push(fields.map(x=>properName(tr(x))).join(' · '))
  const lot=o=>line(o.name||o.customer,o.qty+' × '+products[o.product].name)
  const balance=()=>line('Firmenkasse',unitMark(s.money))
  const after=()=>line('Kasse nach Fälligkeiten',dateAt(s.month+1),unitMark(cash.next))
  const timetable=supply=>line(supply.source,'+'+supply.incoming,dealClock(supply.left))
  if(item.topic==='first') {
    lines.push('<strong class="call-status">Auftrag angenommen. Dein Team übernimmt.</strong>')
    lot(job)
    line('Lieferfrist',dateAt(job.due),'Startkapital',mark(s.startingCash??200))
    if(s.network.holiday==='offen') {
      lines.push('<div class="call-bonus"><b>Die ersten 24 von '+job.qty+' zählen für den Eilauftrag.</b>'+
        row('Bis Ende Dezember · +32 M',s.delivered+' / 24')+meter(100*s.delivered/24)+'</div>')
    }
    if(s.purchase?.product===job.product) timetable(nextSupply(s,job.product))
    else line('Vorrat',s.stock[job.product]+' × '+products[job.product].material)
    if(s.lastReceipt<0&&s.purchase?.product===job.product) line(s.autoBuy?'Die erste Lieferung ist bezahlt. Du musst nichts bestellen.':
      'Die erste Lieferung ist bezahlt. Danach kaufen Sie selbst ein.')
    line(salesExplanation(s))
    return lines.map(text=>'<div>'+text+'</div>').join('')+panelFold('first-route',crew[0][0]+' · Der Weg zum Versand',machineRoute(s))
  } else if(item.topic==='premium') {
    line('Weihnachts-Eilauftrag','+32 M',dealClock(motionSeconds(item.left)))
    line('Verpackt',s.packed,'Verladen',s.delivered+' / 24')
  } else if(urgent) {
    const {race,rescue,current,penalty}=item
    const deduction=tr('Bei Verzug drohen {0} Abzug.').replace('{0}',callAmount(penalty))
    if(rescue) {
      line(rescue.qty+' × '+products[id].material,tr('{0} statt {1}')
        .replace('{0}',callAmount(rescue.cost)).replace('{1}',callAmount(current.cost)))
      line(deduction)
    } else {
      lot(urgent.order)
      line('≈ '+lotDate(race.load),deduction)
    }
  } else if(item.change) {
    lot(order)
    line(priceReason(s,id,item.change)||'Preise und Nachfrage')
    line('Geschätzter Verlust',flowAmount(estimate.net,true))
  } else if(order) {
    if(item.hold) line('Automatik wartet',item.hold)
    for(const fields of fundingLines(item)) line(...fields)
    lot(order)
    const p=estimate.plan
    line('Produktionskosten',unitMark(estimate.income-estimate.net),'Geschätzter Gewinn',unitMark(estimate.net))
    line('Kapazität',Math.round(p.rate)+' '+tr('Stück / Monat'),'Verladung',dateAt(Math.floor(p.load/MONTH)))
    if(!order.spot) line('Lieferfrist',dateAt(order.due),'Marge',Math.round(100*estimate.net/p.gross)+' %')
    if(p.risk) line('Liefervertrag',p.risk.name)
  } else if(stock) {
    line('Vorrat',stock.qty+' × '+products[id].material,'Bedarf',item.pending||stock.needed)
    if(stock.cover!==null) line('Vorratsdauer','≈ '+dealClock(stock.cover))
    if(next) timetable(next)
    if(truck) line(vendors[truck.vendor]||'Einkauf',truck.qty+' × '+products[id].material,mark(truck.cost))
    if(item.qty) line(vendors[item.vendor],'Lieferzeit',dealClock(item.lead),mark(cost))
    else if(item.lead) line(vendors[item.vendor],'Lieferzeit',dealClock(item.lead))
    if(item.follow) line('Für den Folgeauftrag')
    if(item.margin!=null) line(item.margin<0?'Lieferlücke':'Bestellen binnen',supplyDifference(item.lead+item.margin,item.lead))
    if(item.faster!=null) line('Schneller lieferbar',vendors[item.faster],
      dealClock(motionSeconds(deliveryDays(item.faster,activeDock(s,'Eingang')))))
    if(item.gap) line('Lieferlücke',dealClock(item.gap.incoming.left-item.gap.cover))
  } else if(invoice||receipt) {
    const bill=invoice||receipt
    lot(bill)
    line(invoice?'Rechnung gestellt':'Zahlung erhalten',mark(bill.amount),dateAt(bill.month))
    if(invoice) line('Zahlungseingang',dateAt(invoice.due))
    line('Offene Kundenbeträge',unitMark(s.accounts.reduce((n,a)=>n+a.amount,0)))
    if(receipt) {
      balance()
      const m=s.history?.[0]
      if(m) line('Gewinn',dateAt(m.month),unitMark(m.profit))
    }
  } else if(board) {
    line('Letzte Warnung des Aufsichtsrats','Vertrauen',board.trust+' %')
  } else if(cash) {
    if(item.risk==='broken') line('Zusage verpasst')
    if(s.hilde?.arrears) line('Löhne im Rückstand',unitMark(s.hilde.arrears))
    balance()
    after()
  } else if(tech!==undefined) {
    line(techniques[tech][0],mark(cost),dateAt(s.month+labDuration(s,tech)))
    line(standardLabel(s,tech),'0 M')
    balance()
    line('Frei nach Forschung und Rücklagen',unitMark(item.remaining))
  } else if(upgrade) {
    line(upgrade.name,upgrade.next,mark(upgrade.price),upgrade.seconds+' s')
    balance()
  } else if(item.parallel) {
    line('Fertigungslinie planen',products[item.parallel.lot.product].name,lineToolName(item.parallel.type,item.parallel.lot.product),mark(cost))
    line('Je Linie drei Beschäftigte und ein eigener Packtisch.')
    line('Finanzbedarf',mark(item.parallel.required))
    line('Nach Ausbau ohne Einnahmen bis '+dateAt(item.parallel.due),unitMark(item.parallel.minimum))
  } else if(role) {
    if(role==='director') line('Werksleitung',siteAt(s,item.site).name,mark(directorSalary(plantAt(s,item.site)))+' / Monat')
    else if(item.automation) {
      line('Einkaufsautomatik',vendors[s.vendor])
      if(executive(s,role)) line('Das Gehalt läuft bis zur Abberufung weiter.')
    } else if(item.quote) {
      const q=item.quote
      line(q.qty+' × '+products[q.product].material,vendors[s.vendor]+' → '+vendors[q.vendor])
      line('Preisvorteil zum gewählten Lieferanten',unitMark(q.difference))
      line(q.name,mark(q.salary)+' / Monat')
    } else line('Geschäftsführung',executiveNames[role][0])
  } else if(plant) {
    line(siteFor(plant).name,'Beteiligung',item.points+' %',unitMark(cost))
    balance()
  }
  return lines.join('<br>')
}

// Direct actions carry the terms the player actually saw, not the current selection in another window.
function businessChoices(s,item) {
  const {job,order,id,urgent,stock,next,qty,tech,role,plant,upgrade}=item
  const choices=[]
  const add=(label,id,intent='view')=>choices.push({label,id,intent,primary:!choices.length})
  const calendar=()=>add('Zahlungskalender','cash')
  const bank=()=>add('Hausbank','bank')
  const orders=()=>add('Auftrag zeigen','order')
  const track=id=>add('Lieferung verfolgen','track-'+id)
  if(item.topic==='first') {
    orders()
    if(nextSupply(s,job.product)) track(job.product)
    else add('Kalkulation zeigen','estimate')
    add('Kundenanfragen','alternatives')
  } else if(item.topic==='premium') {
    if(openingChoice(s)&&canAddDoor(s)) add('Durchgang planen','compare')
    orders()
  } else if(urgent) {
    if(item.current) add('Lieferanten vergleichen','suppliers')
    orders()
    if(!item.current&&urgent.order===s.job) add('Engpässe','constraints')
  } else if(item.change) {
    add('Angebote vergleichen','alternatives')
    add('Preisentwicklung','quote')
  } else if(item.hold) {
    add('Kalkulation zeigen','quote')
    if(item.shortfall) calendar()
    else add('Engpässe','constraints')
  } else if(order) {
    if(currentTerms(s,id)) {
      const terms=[s.month,id,customers.indexOf(order.name),order.qty,order.price,order.due]
      add(s.job?'In Warteliste aufnehmen':'Auftrag annehmen','accept-'+terms.join('-'),'accept')
    }
    add('Kalkulation zeigen','quote')
    add('Angebote vergleichen','alternatives')
  } else if(stock) {
    if(item.faster!=null) add('Lieferanten vergleichen','suppliers')
    if(qty) add('Bestellen · '+qty+' × '+products[id].material+' · '+mark(item.cost),
      ['buy',id,item.vendor,qty,item.cost,blankRate(s,id)].join('-'),'accept')
    if(next) track(id)
    if(item.faster==null) add('Lieferanten vergleichen','suppliers')
    if(!next&&!qty&&item.faster==null&&!item.follow) bank()
  } else if(item.invoice||item.receipt) {
    calendar()
    add('Firmenkasse','account')
    if(item.receipt) add('Angebote vergleichen','alternatives')
  } else if(item.board) {
    add('Börse','exchange')
    add('Firmenkasse','account')
  } else if(item.cash) {
    calendar()
    bank()
    if(s.money<0) add('Vorzimmer','reception')
  } else if(tech!==undefined) {
    add('Forschung prüfen','research')
    calendar()
  } else if(upgrade) {
    add('Maschine zeigen','upgrade')
    if(s.money<upgrade.price) bank()
    else calendar()
  } else if(item.parallel) {
    add('Fertigungslinie planen','parallel')
    add('Angebote vergleichen','alternatives')
  } else if(role) {
    if(item.automation) add('Einkaufsautomatik','automation')
    else add(role==='director'?'Werksleitung':role==='buying'?'Einkaufsleitung':'Geschäftsführung','manage')
    calendar()
  } else if(plant) {
    add('Beteiligung','stake')
    calendar()
  }
  return choices
}

function performBusinessChoice(s,item,id,win) {
  if(s!==state||!hasControl||s.lost) return false
  const live=businessAdvice(s).find(t=>t.key===item.key)
  if(!live||!businessChoices(s,live).some(c=>c.id===id)) return false
  if(id.startsWith('buy-')) return orderMaterials(s,live.qty,live.id)
  if(id.startsWith('accept-')) {
    if(item.order!==live.order) return false
    selectOrder(s,live.order)
    return quoteTaken(s,live.order)
  }
  if(id.startsWith('track-')) openSupply(live.id??live.job.product)
  else if(id==='quote') showOffer(live.id)
  else if(id==='alternatives') showOffer()
  else if(id==='compare') return planDoor()
  else if(id==='suppliers') {
    openSupplySection(live.id,'vendors')
    if(live.rescue) $('#win-market [data-action="vendor:'+live.rescue.vendor+'"]')?.scrollIntoView({block:'center'})
  } else if(id==='order'&&live.urgent) showGoalOrder(live.urgent.order.lotId)
  else if(id==='order') openPanel('order','all')
  else if(id==='research') openPanel('lab',live.tech)
  else if(id==='upgrade') inspectRetrofit(s,machineByKey(s,live.upgrade.key))
  else if(id==='stake') visitSite(live.plant.id)
  else if(id==='automation') openAutomation(s,'buying')
  else if(id==='manage') {
    if(live.role==='director') {
      visitSite(live.site)
      $('#win-plant .plant-director')?.scrollIntoView({block:'nearest'})
    } else {
      managementAction(s,'routineDesk',live.role,win)
      if(!executive(s,live.role)) $('#win-management .manager')?.closest('.siteLine')?.scrollIntoView({block:'nearest'})
    }
  } else if(id==='parallel') {
    proposeParallel(s,live.parallel.lot.product)
    return !!floorPlan
  } else openPanel(id)
  return true
}

// Reviewing a suggestion must never sign a contract or spend money.
function decisionLink(s,item) {
  return businessChoices(s,item).find(c=>c.intent==='view')
}

function decisionView(s,item) {
  const {role,site,plant,stock,tech,urgent,order,upgrade}=item
  const next=decisionLink(s,item)
  let title=next.label,label=next.label,details='',quip=''
  if(role) {
    title=site?'Werksleitung':executiveNames[role][0]
    const current=executive(s,role)
    if(site) {
      const p=plantAt(s,site)
      title=tr(title)+' · '+siteFor(p).name
      details=mark(directorSalary(p))+' / Monat'
      quip='Das Werk gehört uns. Die Frühschicht hätte gern gewusst, wer jetzt aufschließt.'
      label='Werksleitung ansehen'
    } else if(item.automation||item.quote) {
      title=item.automation?'Einkaufsautomatik':'Einkaufsleitung'
      if(item.quote) label='Bewerbungen ansehen'
      details=businessFacts(s,item)
    } else if(current) {
      details=properName(current[0])
      label='Vollmacht prüfen'
    } else {
      const pay=executiveNames[role].slice(1).map(person=>person[3]).sort((a,b)=>a-b)
      details=pay.map(n=>mark(n)).join(' – ')+' / Monat'
      if(role!=='buying') quip='Beide wollen Ihnen Arbeit abnehmen. Das Gehalt würden sie Ihnen ebenfalls abnehmen.'
      label='Bewerbungen ansehen'
    }
  } else {
    if(tech!==undefined) title=techniques[tech][0]
    if(plant) title=siteFor(plant).name
    if(stock) title=products[item.id].material
    if(urgent||order) title=(urgent?.order||order).name||urgent?.order.customer||'Auftrag'
    if(upgrade) title=upgrade.name
    if(item.topic==='premium') title='Weihnachts-Eilauftrag'
    details=businessFacts(s,item)
  }
  const g=s.guidance
  const note=g?.call?.key===item.key?g.call:g?.history.find(n=>n.key===item.key)
  quip||=officeLine(s,item.topic,note?.line||0,item)
  return {title:properName(tr(title)),label,details,quip,next}
}

function decisionTray(s,win) {
  const items=pendingDecisions(s)
  if(!items.length) return ''
  const cards=items.map((item,index)=>{
    const {key}=item
    const {title,label,details,quip,next}=decisionView(s,item)
    const timer=s.guidance?.reminders?.[key]
    const later=timer>0
    const choosing=win?.chooseReminder===key
    const heading=title+(later?'<small><span>Erneut erinnern in</span> '+clockText(Math.ceil(timer))+'</small>':'')
    const buttons=guidanceButton('do-'+next.id,label,'view')+
      '<button data-call="decide-later" data-intent="snooze" aria-expanded="'+choosing+'"><span>Später</span></button>'+
      guidanceButton('decide-decline','Ablehnen','decline')
    const times=choosing?'<div class="decision-times"><b>Erneut erinnern in</b>'+
      reminderMinutes.map(m=>guidanceButton('remind-'+m,m+' Min.','')).join('')+'</div>':''
    return '<details data-decision="'+key+'" data-fold="decision-'+key+'"'+(!index&&!later?' open':'')+'>'+
      '<summary>'+heading+'</summary>'+(quip?paragraph('„'+quip+'“'):'')+
      '<div class="decision-facts">'+details+'</div><div class="decision-actions">'+buttons+'</div>'+times+'</details>'
  })
  return '<section class="hilde-decisions"><h4><span>Noch zu entscheiden</span> <b>'+items.length+'</b></h4>'+cards.join('')+'</section>'
}

// Read the proposal key from the actual row, even if a different call is waiting behind this window.
function handleDecision(s,btn,card) {
  const win=card.closest('#win-reception'),key=card.dataset.decision,code=btn.dataset.call
  if(!win||win!==panels.lastElementChild) return
  const item=pendingDecisions(s).find(t=>t.key===key)
  let valid=false
  const keyboard=btn.matches(':focus-visible')
  if(item&&code==='decide-later') {
    win.chooseReminder=win.chooseReminder===key?null:key
    valid=true
  } else if(item) {
    if(code==='decide-decline') valid=respondToDecision(s,key,null)
    else if(code.startsWith('remind-')&&win.chooseReminder===key) valid=respondToDecision(s,key,Number(code.slice(7)))
    else if(code==='do-'+decisionLink(s,item).id) valid=performBusinessChoice(s,item,code.slice(3),win)
    win.chooseReminder=null
  }
  if(!valid) announce(s,'Die Zahlen haben sich geändert. Bitte erneut prüfen.','info')
  officeCard.check=-1
  updateUI(true)
  if(code==='decide-later'&&win.chooseReminder===key) {
    const times=win.querySelector('.decision-times')
    times?.scrollIntoView({block:'nearest'})
    if(keyboard) times?.querySelector('button').focus({preventScroll:true})
  }
}
