'use strict'

// Read the same milestones as the simulation, including on an old save. Nothing here gates play.
function guideGoal(s,count=controlledPlants(s)) {
  if(count>=magnateGoal) return 'Industriemagnat'
  if(!s.job&&!s.nextOrder&&!s.autoOrder) return 'Aufträge'
  if(s.job&&!s.purchase&&s.presses.some(p=>!p.removed&&p.state==='Material fehlt')) return 'Material fehlt'
  if(count) return 'Nächste Mehrheit'
  if(!s.deliveries&&s.job) return s.network.holiday==='offen'?'Weihnachtsprämie':'Erste Lieferung'
  if(s.skills.length<2) return 'Zweites Produkt'
  return 'Erste Mehrheit'
}

function updateGuide(s) {
  const el=$('#guide')
  if(!el.firstElementChild) {
    el.innerHTML='<svg viewBox="0 0 28 28" aria-hidden="true" stroke="#14283b" stroke-linejoin="round" stroke-width="1.7">'+
      '<path fill="#edac41" d="M3 25V5H6V25ZM1 25H9V27H1Z"/><circle fill="#ffda50" cx="4.5" cy="4" r="2.7"/>'+
      '<path fill="#e35232" d="M6 5Q12 1 17 5T27 5L24 11L27 17Q21 21 16 17T6 17Z"/>'+
      '<path fill="#ffe664" stroke="none" d="M12 5L13 8L17 9L14 11L15 14L12 12L9 14L10 11L7 9L11 8Z"/></svg><span></span>'
  }
  const count=controlledPlants(s),goal=guideGoal(s,count)
  const score=goal==='Weihnachtsprämie'?s.delivered+' / 24':
    goal==='Erste Mehrheit'||goal==='Nächste Mehrheit'?count+' / '+magnateGoal:''
  const label=tr(goal)+(score?' · '+score:'')
  if(el.lastElementChild.textContent===label) return
  setLabel(el.lastElementChild,label)
  el.setAttribute('aria-label',tr('Nächstes Ziel')+' · '+label)
}

// Quote only the missing shares. A pending bid blocks trading at that plant.
function guidePlant(s) {
  let best
  for(const p of s.network.plants) {
    if(p.owned||p.offer) continue
    const price=stakeValue(p,51-holding(p))
    if(!best||price<best.price) best={p,price}
  }
  return best
}

function guidePanel(s) {
  const goal=guideGoal(s)
  const orders=link('Angebote','product')
  const map=link('Werkskarte','region')
  const card=(icon,headline,tip,actions,details='')=>
    '<div class="guide-head">'+toolMark(icon)+'<b>'+headline+'</b></div>'+
    details+paragraph(tip)+group(...actions)+magnateProgress(s)

  // A stopped line takes precedence over suggesting an investment.
  if(goal==='Industriemagnat') {
    return card('hall',companyLabel(s.identity),'Dein Imperium steht. Wie viel vom Markt gehört dir?',
      [button('Marktanteile','volumes:'+s.product),button('Anwesen zeigen','focusEstate')])
  }
  if(goal==='Aufträge') {
    return card('cargo',goal,'Die Halle wartet. Such dir einen Auftrag aus oder verkaufe 24 Stück zum Tagespreis.',[orders])
  }
  if(goal==='Material fehlt') {
    return card('cargo',goal,'Bestelle Nachschub für die laufende Serie.',
      [button('Zum Einkauf','followGoal:market'),link('Hausbank','bank')],row(products[s.product].material,s.stock[s.product]))
  }

  if(goal==='Weihnachtsprämie') {
    const door=s.doors.size===1&&s.doors.has(5)&&s.money>=DOOR_COST
    const tip=door?'24 Dosen bis Ende Dezember bringen 32 M extra. Mit einer zweiten Tür kommt der Wagen am Kaffeeklatsch vorbei.':
      '24 Dosen bis Ende Dezember bringen 32 M extra. Folge dem Wagen von den Pressen zum Packtisch.'
    const actions=[button('Wagen zeigen','find')]
    if(door) actions.unshift(button('Zweiten Durchgang bauen · '+mark(DOOR_COST),'followGoal:door'))
    return card('fleet',goal,tip,actions,
      row('Keksfabrik Krümel',s.delivered+' / 24')+meter(100*s.delivered/24))
  }
  if(goal==='Erste Lieferung') {
    const bonus=s.network.holiday==='geliefert'?row('✓ Weihnachtsprämie','+32 M'):''
    return card('fleet',goal,'Mit der letzten Dose geht die Rechnung raus. Plane schon den nächsten Auftrag.',
      [orders,link('Materialfluss & Engpässe','production')],bonus+row(s.job.name,s.delivered+' / '+s.job.qty)+meter(100*s.delivered/s.job.qty))
  }
  if(goal==='Zweites Produkt') {
    const tech=s.research?.id??1
    const tip=s.research?'Während das Labor arbeitet, kannst du den nächsten Auftrag sichern.':
      'Mit Biegen und Fügen kannst du auch Werkzeugkästen anbieten. Das Labor zeigt dir Kosten und Dauer.'
    const lab=button('Zum Labor','followGoal:lab')
    const bill=s.accounts[0]
    const receipt=bill?row('Eingang '+dateAt(bill.month),'+'+mark(bill.amount)):''
    return card('machines',goal,tip,techIssue(s,tech)?[orders,lab]:[lab,orders],
      receipt+row(techniques[tech][0],s.research?dateAt(s.month+Math.ceil(s.research.remaining)):mark(researchQuote(s,tech).cost)))
  }

  // Offer a comparison, never a one-click takeover. Profitability is visible before a purchase.
  const offer=guidePlant(s)
  if(!offer) return card('region',goal,'Besuche deine Werke und halte Ausschau nach neuen Nachbarn.',[map,orders])
  const {p,price}=offer
  const visit=button('Werk ansehen','followGoal:site-'+p.id)
  const tip=price>s.money?'Hier kostet die Mehrheit am wenigsten. Mit neuen Aufträgen füllst du die Kasse.':
    'Hier kostet die Mehrheit am wenigsten. Prüfe die Rendite und behalte Geld für die Löhne.'
  return card('region',goal,tip,price>s.money?[orders,visit]:[visit,map],
    row(siteFor(p).name,holding(p)+' % → 51 %')+row('Anteilskauf',unitMark(price))+row('Verfügbar',unitMark(s.money)))
}

function guideAction(s,command,arg,win) {
  if(command!=='followGoal') return false
  if(arg==='door') {
    if(guideGoal(s)==='Weihnachtsprämie'&&s.doors.size===1&&s.doors.has(5)&&buildDoor(s,6)) showSite(0)
    return true
  }
  win.remove()
  if(arg==='lab') readTechnology(s.research?.id??1)
  if(arg==='market') {
    marketIndex=s.product
    openPanel('market')
  }
  if(arg.startsWith('site-')) {
    const id=Number(arg.slice(5))
    showSite(id)
    visitSite(id)
    $('#win-plant .share-sheet')?.scrollIntoView({block:'start'})
  }
  return true
}

function goalHelp(arg='') {
  if(arg==='door') return tr('Baut sofort für 25 M eine zweite Tür neben der ersten. Der Wagen kann ausweichen.')
  if(arg==='lab') return tr('Zeigt das Projekt im Labor. Du entscheidest dort, ob du es finanzierst.')
  if(arg==='market') return tr('Zeigt die Lieferangebote für das fehlende Material.')
  if(arg.startsWith('site-')) return tr('Zeigt Rendite und Kaufpreise dieses Werks. Du kaufst noch keine Anteile.')
  return tr('Zeigt dein nächstes Ziel und wie du es erreichst. Du kannst jederzeit anders weiterspielen.')
}
