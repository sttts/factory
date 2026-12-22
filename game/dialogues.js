'use strict'

// Count booked income and expenses separately from capital movements, even after the journal rolls over.
function plantMonth(s) {
  return s.runningMonth??={income:0,expenses:0,down:0,staffTime:0,elapsed:0}
}
function openProfit(s) {
  const m=s.runningMonth
  return m?bankAmount(m.income-m.expenses):0
}
function recordPosting(s,amount,type) {
  const m=plantMonth(s)
  if(type==='expense') m.expenses=bankAmount(m.expenses-amount)
  if(type==='sale') m.income=bankAmount(m.income+amount)
}
function samplePlant(s,dt) {
  const m=plantMonth(s)
  m.elapsed+=dt
  m.staffTime+=s.workers.length*dt

  // Count wall time only once while either required press holds up the main order.
  if(s.job&&(s.incident||s.strike||s.presses.some(p=>p.removed||p.service||p.made<s.job.qty&&p.state!=='Läuft'&&p.state!=='Ausschuss'))) m.down+=dt
}
function packedLifetime(s) {
  const main=s.packed+s.lift.load+(s.job?loadedMain(s):0)
  const pending=(s.freight||[]).reduce((sum,f)=>sum+f.qty,0)
  return s.totalSales+main+pending+s.lines.reduce((sum,l)=>sum+(l.remaining?l.qty-l.remaining:0),0)
}
function closePlantMonth(s,billsPending=false) {
  if(s.history?.[0]?.month===s.month-1) return s.history[0]
  const m=plantMonth(s)
  const packed=packedLifetime(s)
  const units=Math.max(0,packed-(s.lastPacked??0))
  s.history??=[]
  if(s.month>0) {
    const staff=m.elapsed?m.staffTime/m.elapsed:s.workers.length

    // The payroll and invoices posted today already belong to the next 30-day window.
    const trend=cashTrend(s,true)
    const end=s.month*MONTH
    const days=Math.min(MONTH,end-(s.cashflow?.since??end))
    const dailyCash=days>0&&Math.floor(s.time)===end?trend.series.slice(MONTH-days,-1):undefined
    const cash=trend.partial?undefined:trend.series.at(-2)
    s.history.unshift({month:s.month-1,cash,dailyCash,units,profit:openProfit(s),down:m.down,
      unitCost:units?m.expenses/units:null,productivity:units/staff})
    closeCreditMonth(s)
    careerProfit(s,s.history[0],m)
    if(!billsPending) checkReserve(s)
    s.history.length=Math.min(statementMonths,s.history.length)
  }
  s.lastPacked=packed
  delete s.runningMonth
  return s.history[0]
}

// Only an open tray shows the withdrawal slip. It never travels in a save.
const readingPost=new WeakSet()
const withdrawnPost=new WeakMap()

// Archive order is part of the save format. A former trade need not be the job applied for.
const previousTrades=[
  0,0,5,6,2,3,0,6,5,7, 3,7,6,4,5,0,0,5,7,7,
  4,7,0,6,2,1,1,2,3,0, 3,0,6,2,7,5,1,6,7,2,
  3,6,0,5,7,1,4,0,7,1, 0,4,5,0,7,1,0,3,4,2,
  4,4,6,6,5,3,3,6,4,7, 0,7,6,6,1,0,0,5,6,2,
  0,6,4,4,2,3,7,6,4,1, 1,0,5,6,1,0,6,5,4,7
].map(i=>jobs[i])
const interviewCount=previousTrades.length

// Unopened letters rotate too. Reserve each story for one person before the tray is displayed.
function signApplications(s) {
  const history=s.letterHistory??=[]
  const heard=s.interviews||[]
  const occupied=new Set(s.applicants.map(w=>w.application?.story??w.interview?.story))
  for(const w of s.applicants) {
    if(w.application||w.interview) continue

    // Skipping every interview for months must still yield fresh letters.
    const recent=new Set(history.slice(-24))
    let story,best=Infinity
    for(let i=0;i<interviewCount;i++) {
      if(occupied.has(i)||recent.has(i)) continue
      const priority=heard.indexOf(i)*interviewCount+history.indexOf(i)
      const score=priority*4+(previousTrades[i]!==w.job?2:0)+(i%traits.length!==w.trait?1:0)
      if(score<best) {story=i;best=score}
    }
    if(story===undefined) continue
    w.application={story,job:w.job}
    occupied.add(story)
    rememberLetter(history,story)
  }
}

function rememberLetter(list,story) {
  const index=list.indexOf(story)
  if(index!==-1) list.splice(index,1)
  list.push(story)
  if(list.length===interviewCount) list.shift()
}

function askApplicant(s,serial,question) {
  const w=s.applicants.find(candidate=>candidate.serial===serial)
  if(!w||s.lost||!['how','why'].includes(question)) return
  if(!w.interview) {
    // Older games may still have unsigned mail.
    if(!w.application) signApplications(s)
    if(!w.application) return
    const {story}=w.application
    rememberLetter(s.interviews??=[],story)
    w.interview={story,asked:[]}
  }
  const {asked}=w.interview
  if(!asked.includes(question)) asked.push(question)
}
function application(w) {
  if(w.application&&typeof asides!=='undefined') return asides['letter'+w.application.story]

  // Preserve the signed wording of applications in old games.
  const starters=[
    ['Am Band arbeite ich beidhändig.','Ich falte Kartons nach Gehör.','Mein Wagen quietscht in Fis.','Eine Mutter fehlt mir nie.','Versuche wiederhole ich grundsätzlich.'],
    ['Ich kenne jede Stimme in der Presserei.','Ich schreibe auf jedes Paket einen Gruß.','Ich kenne alle Schleichwege.','Auch mit Maschinen rede ich.','Ich habe eine Entdeckung gemacht.'],
    ['Die Presse raucht gelegentlich.','Ich verpacke selbst die Pausenbrote.','Ich fahre gern über den Hof.','Rauch erkenne ich am Geruch.','Ich untersuche Windrichtungen.'],
    ['Den Hub der Presse habe ich nachgezählt.','Im letzten Betrieb habe ich alle Kartons nummeriert.','Ich führe ein Fahrtenbuch für den Handwagen.','Den Verschleiß der Stechuhr habe ich dokumentiert.','Ich protokolliere auch Fehlversuche.'],
    ['Ich bin schneller als der Takt.','Ich klebe jedes Paket in zehn Sekunden zu.','Meine Lieferungen sind überpünktlich.','Ich bin da, bevor es klappert.','Morgen habe ich schon gestern erfunden.']
  ]
  const endings=[
    ['Für die dritte Schicht bräuchte ich noch eine Hand.','Die leeren klingen am schönsten.','Ein Tropfen Öl und er schweigt.','Ich hebe jede einzelne auf.','Sonst glaubt mir doch keiner.'],
    ['Der Meister ruft am häufigsten.','Die Post kennt mich schon.','Und an jedem einen Bekannten.','Die alte Presse hört mir wenigstens zu. Darf ich ausholen?','Erzählen Sie mir Ihre, dann verrate ich Ihnen meine.'],
    ['Wir könnten uns abwechseln.','Nur meine Zigaretten bleiben griffbereit.','Da steht der Aschenbecher.','Eigenen bringe ich nur in die Pause mit.','Ein Aschenbecher am Fenster genügt mir als Labor.'],
    ['Es fehlt einer.','Beim Umzug fand ich sogar die Nummer eins.','Die Rückwege stehen im zweiten Band.','Alle 42 Seiten lege ich gerne nach.','Für Erfolge habe ich ein eigenes, recht handliches Heft.'],
    ['Ich warte dann auf ihn.','Auf Wunsch lege ich vorher Ware hinein.','Manchmal muss ich noch auf den Empfänger warten.','Zur Sicherheit klopfe ich vorher an.','Die Patentanmeldung kommt übermorgen.']
  ]
  const j=({Lager:1,Anlieferung:2,Versand:2})[w.job]??Math.max(0,jobs.indexOf(w.job))
  return starters[w.trait][j]+' '+endings[w.trait][j]
}
function negotiatePay(s,index) {
  const w=s.applicants[index]
  if(!w||w.negotiated) return
  counterOffer(s,index)
  s.mailReply={name:w.name,look:w.look,serial:w.serial,text:s.applicants.includes(w)?
    'Für '+unitMark(w.wage)+' fange ich an. Den ersten Kaffee geben Sie aus.':
    'Für fünfzig Pfennig weniger muss sich die Presse schon selbst bewerben.'}
}
function activePact(s) { return s.pact?.until>s.month?s.pact:null }

// A staff dinner is a one-off treat. The union's daily lunch remains a separate benefit.
const staffDinners=[
  {name:'Sparmenü',cost:.25,mood:2,topic:'thinSoup',letter:'sausage'},
  {name:'Hausmannskost',cost:.6,mood:5,topic:'eggs',letter:'yolk'},
  {name:'Direktionsmenü',cost:1.5,mood:9,topic:'linen',letter:'laundry'}
]
const staffLetters=[...staffDinners.map(meal=>meal.letter),'overhead','gateLetter']
function dinnerPrice(s,tier) {
  return Math.ceil(staffDinners[tier].cost*s.workers.length)
}
function serveDinner(s,tier) {
  if(s.lost||!s.workers.length||s.dinner?.month===s.month||!Number.isInteger(tier)||!staffDinners[tier]) return false
  const meal=staffDinners[tier],price=dinnerPrice(s,tier)
  if(s.money<price||s.mood>=100) return false
  book(s,-price,'Werksessen · '+meal.name,'payroll')
  const serving=s.dinner?.tier===tier?((s.dinner.serving||0)+1)%4:0
  const seats=s.workers.length,gain=Math.min(100-s.mood,meal.mood)
  s.dinner={month:s.month,tier,serving,seats,gain}

  // The receiving shift plans lunch around this particular truck's promised arrival.
  if(s.talks&&s.purchase?.arrives>s.time) s.purchase.lunchDue=s.purchase.arrives
  s.mood=Math.min(100,s.mood+meal.mood)
  return true
}

// Keep a dated point of comparison, never a reference to a live machine or a mutable order.
function diagnosisRecord(s,report) {
  const {stage,product,reason}=report.primary
  const lot=report.line||s.job
  const gap=constraintImpact(s,report)?.gap??0
  return {stage,product,reason,gap,started:lot?.started??lot?.since??null,order:lot?.name??null}
}

// A retainer buys the current month's advice. A second click or a reload never bills twice.
const advisoryFee=18
function hireAdvisor(s) {
  if(s.lost||s.advisorMonth===s.month||s.money<advisoryFee) return false
  const report=productionDiagnosis(s)
  if(!report.primary) return false
  s.advice=diagnosisRecord(s,report)
  book(s,-advisoryFee,'Betriebsberatung')
  s.advisorMonth=s.month
  return true
}

// Keep the same delegate through a roster sort, new hires and a change of trade.
function unionRepresentative(s) {
  let first=null,speaker=null
  for(const w of s.workers) {
    if(w.notice) continue
    if(w.serial===s.unionSerial) return w
    if(!first||w.serial<first.serial) first=w
    if(w.trait===1&&(!speaker||w.serial<speaker.serial)) speaker=w
  }
  return speaker||first
}

function electRepresentative(s) {
  const w=unionRepresentative(s)
  if(w) s.unionSerial=w.serial
  else delete s.unionSerial
  return w
}

function unionDemand(s) {
  if(!s.union||!s.workers.length||activePact(s)) return false
  return !!s.strike||s.delayUntil>=s.month||s.refusal?.due>s.month||s.mood<46||
    !s.pact&&!s.refusal&&(s.unionSince===undefined||s.month===s.unionSince)
}

// Name the strongest local pressure and take the player straight to its remedy.
function unionGrievance(s) {
  const causes=[
    [(s.hours-8)*9,'Zu lange Schichten','shift'],
    [s.fumes*.4,'Abgase in der Halle','exhaust'],
    [s.money<0?25:0,'Angst um den Zahltag','bank'],
    [(100-s.wage)*.7,'Lohn unter Marktniveau','pay'],
    [s.talks?0:8,'Getrennte Pausen','shift'],
    [s.smoking==='Verbot'?36*s.workers.filter(w=>w.trait===2).length/Math.max(1,s.workers.length):0,'Rauchverbot','shift'],
    [1,'Unzufriedene Belegschaft','crew']
  ]
  const [,reason,panel]=causes.reduce((a,b)=>a[0]>=b[0]?a:b)
  return {reason,panel}
}

function unionMonth(s) {
  if(s.strike) {
    s.strike--
    s.revision++
    s.unionQuietUntil=s.month+3
    return
  }
  if(!s.workers.length||activePact(s)) return

  // One early warning per downturn. Even a sudden crisis leaves a payday to intervene.
  if(!s.union) {
    if(s.mood>=62) delete s.unionWarned
    if(s.mood<58&&!s.unionWarned) {
      const {reason,panel}=unionGrievance(s)
      s.unionWarned=true
      announce(s,'Gewerkschaft im Gespräch · '+reason,'warning',panel,'union')
    } else if(s.mood<46) {
      s.union=true
      s.unionSince=s.month
      electRepresentative(s)
      announce(s,'Die Belegschaft hat eine Gewerkschaft gegründet. Sie fordert höhere Löhne.','warning','union','union')
    }
    return
  }

  // A deferred legacy ultimatum and a recorded ballot both take precedence over a fresh strike.
  const walkout=s.refusal?.due===s.month?s.refusal.walkout:s.mood<36&&!(s.unionQuietUntil>s.month)
  if(s.delayUntil!==s.month&&!walkout) return
  s.strike=1
  s.strikeSince=s.month
  s.revision++
  announce(s,'Warnstreik am Werkstor. Die Gewerkschaft erwartet ein Angebot.','critical',null)
}

function strikeRisk(s) {
  const repeat=s.refusal&&s.refusal.month>=s.month-12?18:0
  const overwork=Math.max(0,s.hours-8)*4
  return Math.max(10,Math.min(90,Math.round(35+(46-s.mood)*1.5+overwork+s.fumes*.15+repeat)))
}

// The kitchen quotes a flat rate per person for the term. The cash bonus is two thirds of a payroll.
function unionOffer(s,kind) {
  const bonus=kind==='bonus',meal=kind==='meal'
  const wage=bonus?0:bankAmount(s.wage*(meal?1.04:1.08))
  const monthly=payroll({...s,wage:wage||s.wage})
  const cost=meal?s.workers.length*1.5:bonus?bankAmount(monthly*2/3):0
  return {kind,wage,cost,monthly,meal,started:s.month,until:s.month+(bonus?12:24)}
}

function canRefusePact(s) {
  return !s.strike&&!(s.unionQuietUntil>s.month)&&!(s.refusal?.due>=s.month)
}

// A pointer held across a payday must not sign a replacement quote. Never persist a UI preview.
function unionQuote(s,w) {
  return {owner:s,month:s.month,serial:w.serial,wage:s.wage,hours:s.hours,cash:s.money,
    staff:s.workers.length,payroll:payroll(s),risk:strikeRisk(s),strike:s.strike}
}

function bargain(s,choice,quote) {
  if(s.lost||!unionDemand(s)||s.delayUntil>s.month) return false
  const w=unionRepresentative(s)
  if(!w) return false
  if(quote) {
    const current=unionQuote(s,w)
    if(Object.keys(current).some(key=>quote[key]!==current[key])) return false
  }
  const {name,serial}=w
  if(choice==='refuse') {
    if(!canRefusePact(s)) return false
    const risk=strikeRisk(s),due=s.month+1
    s.refusal={month:s.month,serial,risk,due,walkout:random(s)*100<risk}
    s.unionQuietUntil=due+3
    s.mood=Math.max(0,s.mood-8)
    announce(s,'Abstimmung über Streik · '+dateAt(due)+' · '+risk+' %','warning','union','union')
    return true
  }
  if(!['meal','raise','bonus'].includes(choice)) return false
  const offer=unionOffer(s,choice)
  if(offer.cost&&s.money<offer.cost) return false
  if(offer.cost) book(s,-offer.cost,offer.meal?'Tarifessen für 24 Monate':'Tarifliche Einmalzahlung','payroll',staffPoint(s,w))
  s.unionSerial=serial
  s.pact={...offer,serial}
  if(offer.wage) s.wage=offer.wage
  if(s.strike) printStrikeSettlement(s,name,offer)
  s.strike=0
  s.mood=Math.min(100,s.mood+(offer.meal?22:14))
  s.revision++
  delete s.delayUntil
  announce(s,name+' unterschreibt · Arbeitsfrieden bis '+dateAt(offer.until-1),'success','union','union')
  return true
}

// The ballot belongs to the delegate who received the refusal. Later strikes have their own causes.
function ballotStory(s,w) {
  const vote=s.refusal
  return vote&&vote.serial===w.serial&&recentPayEvent(s,vote.month,1)&&!activePact(s)&&
    (s.strike?vote.walkout&&s.strikeSince===vote.due:s.month<vote.due)
}

// Archived newspaper bylines use the same delegate as the negotiation.
const spokesperson=unionRepresentative

// Centre the live alert and the payment at the very same location.
function incidentPoint(s) {
  const {kind}=s.incident
  return kind==='Sabotage'?officeDesk(s):kind==='Feuer'?equipmentPoint(s.presses[0]):kind==='Wasserschaden'?[4,7,.2]:
    s.incident.victim!==undefined?[s.incident.x,s.incident.y,1]:powerPoint(s)
}

function respondToIncident(s) {
  if(!s.incident||s.money<s.incident.cost) return
  const {kind,cost}=s.incident
  book(s,-cost,'Soforthilfe · '+kind,'expense',incidentPoint(s))
  if(s.incident.victim!==undefined) announce(s,'Die Störung ist behoben. Die Produktion läuft wieder an.','success','safety')
  else announce(s,s.incident.kind+' behoben. Die Produktion läuft wieder an.','success')
  s.incident=null
  s.revision++
}

// The canteen, the paper and the next shift share an anecdote. Only its key goes into a save.
function staffPostcard(s) {
  const recent=s.news.slice(0,12)
  const candidates=[]
  if(s.missedMeal?.reported===s.month-1&&s.missedMeal.resolved===undefined) candidates.push('gateLetter')
  if(s.dinner?.month===s.month-1&&s.missedMeal?.month!==s.month-1) candidates.push(staffDinners[s.dinner.tier].letter)
  if(s.advisorMonth===s.month-1) candidates.push('overhead')
  return candidates.find(key=>!recent.some(n=>n.postcard===key))
}

// Keep each supplier's sales pitch tied to its delivery time.
const worksAds=[
  'Gute Dosen sucht die Keksfabrik. Inhalt besorgen wir selbst.',
  'Meyer & Söhne • Vater macht die Preise. Wir erklären die Lieferzeit.',
  'Kroll & Söhne • Seit zwei Generationen in Familienhand. Ihre Frieda Kroll.',
  'Fa. Mittelmaß • Wir liefern zum halben Aufpreis unserer schnellsten Konkurrenz.',
  'Eil & Teuer • Ihre Ware ist schon da, wenn Sie den Preis mit dem Einkauf klären.',
  'Schön & Färber • Wir treffen jeden Farbton. Bringen Sie bitte die ganze Tür mit.',
  'Kaufhaus Soll & Haben • Ratenzahlung im dritten Stock. Reklamationen bitte im Erdgeschoss.',
  'Friseur am Werkstor • Wir kürzen alles außer der Pause.',
  'Versandhaus Eil & Weile • Bitte bestellen Sie Ihre Weihnachtsgeschenke vor dem ersten Schnee. Im Vorjahr.',
  'Großmarkt Winzig • Das kostenlose Muster holen Sie bitte mit einem Lastwagen ab.',
  'Handel Klein & Menge • Einzelstücke ab hundert Stück.'
]

const localQuips=[
  'war beim Probelauf der Stechuhr als einziger Mensch im Werk pünktlich. Die Uhr ging nach.',
  'spart Papier. Der entsprechende Erlass umfasst vierzehn Seiten.',
  'vertagte die Eilversammlung im Pausenraum einstimmig. Die Pause ging vor.',
  'weist auf die zwei Werksuhren hin. Eine gilt für den Arbeitsbeginn, die andere für den Feierabend.',
  'hat den Ersatzschlüssel gefunden. Er hing am selben Ring wie das Original.',
  'sucht einen Zeitnehmer. Bewerbungen bitte bis gestern.',
  'bittet um einen zweiten Stift am Tor. Die Fahrer stehen inzwischen zu zweit an.',
  'möchte den Dienstplan für Freitag gern am Donnerstag lesen. Die Direktion prüft den Vorschlag bis Montag.',
  'schlägt vor, Ausschuss nach Gewicht zu erfassen. Der Einkauf bezahlt ihn schließlich auch so.',
  'hat die Inventur beendet. Nur die geliehene Leiter fehlt. Sie steht noch beim Verleiher im Buch.',
  'hat beim Pförtner einen Wecker abgegeben. Der Besitzer kann ihn täglich um fünf Uhr hören.',
  'beantragt eine längere Mittagspause. Die bisherige reiche genau bis zum Anfang der Schlange.',
  'hat ein zweites schwarzes Brett beantragt. Auf dem ersten hängen nur noch Anweisungen zur Benutzung.',
  'bekam für einen Verbesserungsvorschlag eine Urkunde. Den Rahmen steuert die Schicht bei.',
  'fand die Ursache für den kurzen Weg im neuen Hallenplan. Der Zeichner hatte die Wand vergessen.',
  'braucht für den Weg zur Stechuhr jetzt zwei Minuten weniger. Sie hängt inzwischen am Werkstor. Auf der Außenseite.',
  'hat die gesuchte Schraube gefunden. Sie gehörte zum Suchscheinwerfer.',
  'hat den dritten Füller verlegt. Die Polizei vermutet eine Serie.',
  'gründete einen Ausschuss gegen Ausschuss und bestand die Eingangskontrolle nicht.',
  'hat den Pausenpfiff verlängert. Erst beim Ausatmen fiel es auf.',
  'liefert den neuen Musterkoffer leer. „Damit man sich etwas vorstellen kann.“',
  'bemängelt die Qualität der Suppe. Der Löffel sei schon wieder zu kurz.'
]

// Draw separately for each founding trade and issue without advancing the simulation.
function paperStream(s,round=s.month) {
  const editor=districtStream(s.network.district?.seed??0,s.foundingProduct??0)
  return districtStream(editor.seed,round)
}
const paperPick=(stream,options)=>options[Math.floor(random(stream)*options.length)]

// Keep the original sixteen-month interval for eyewitnesses, even as the pool of ordinary jokes grows.
function localStory(s) {
  const incident=s.strike?'strike':s.incident?.kind==='Feuer'?'fire':s.cart.stopped?'jam':''
  const recent=new Set(s.news.slice(0,15).filter(n=>n.month<s.month).map(n=>n.local))
  if(incident&&!recent.has(incident)) return incident

  // Shuffle once per rotation and skip recent stories across the boundary, including those from older saves.
  const deck=[...localQuips.keys()]
  const stream=paperStream(s,Math.floor(s.month/deck.length))
  for(let i=deck.length-1;i>0;i--) {
    const j=Math.floor(random(stream)*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  let slot=s.month%deck.length
  while(recent.has(deck[slot])) slot=(slot+1)%deck.length
  return deck[slot]
}

// Front pages are frozen when printed. Later market swings cannot rewrite back issues.
function localColumn(s,w,story=localStory(s)) {
  const name=w.name
  if(story==='strike'&&ballotStory(s,w)) return name+' meldet nach dem Nein der Direktion einen Rekord. Maschinenverschleiß am ersten Streiktag gleich null.'
  if(story==='strike') return name+' dementiert den Vorwurf des Nichtstuns. „Wir halten hier seit sechs Uhr ein Schild hoch.“'
  if(story==='fire') return name+' brachte das Kassenbuch ins Freie. Die Direktion hatte dafür schon einen anderen Plan.'
  if(story==='jam') return (employee(s,2)?.name||name)+' meldet den kürzesten Stau der Stadt. Er reicht von einem Türpfosten zum anderen.'
  return name+' '+localQuips[story]
}

// Manual reading and automatic delivery share the same quiet period in game months.
const paperInterval=6

// Major premieres get a feature. The release years themselves always come from the research tree.
const exhibition={
  'Mehrfarblack':['Die Dose lernt Farbe','Drei Keksfabrikanten wollten das Muster sofort bestellen. Der vierte wollte erst wissen, wo die Kekse sind.'],
  'Autos':['Das Werk auf vier Rädern','Der erste Wagen hat die Werkshalle verlassen. Die zweite Schicht sucht noch den Rückwärtsgang.'],
  'Gleisanschluss':['Ein Güterzug vor dem Werkstor','Der Pförtner verlangt für jeden Waggon einen Besucherausweis. Die Bahn bittet um Geduld.'],
  'Elektronik':['Die Werkstatt wird kleiner','Die neue Schaltung passt in eine Streichholzschachtel. Die Anleitung kommt auf zwei Paletten.'],
  'Just-in-Time':['Das Lager macht Platz','Teile kommen erst, wenn die Montage sie braucht. Der Lagermeister hat vorsichtshalber seine Uhr vorgestellt.'],
  '3D-Drucker':['Ersatzteile aus dem Drucker','Das erste gedruckte Ersatzteil war ein Griff für den Drucker. Jetzt lässt er sich öffnen.'],
  'Elektroflugzeuge':['Leise über Blechstadt','Der Probeflug war so leise, dass die Blaskapelle am Flugplatz den Einsatz verpasst hat.']
}

// Freeze the exhibition list and the lab estimate at publication, including discounts for existing tools.
function scienceDesk(s,completed) {
  const inventions=[],candidates=[]
  const january=(10+s.month)%12===0
  for(const [id,[name,when]] of techniques.entries()) {
    if(january&&when===year(s)) {
      if(Object.hasOwn(exhibition,name)) inventions.unshift(id)
      else inventions.push(id)
    }
    if(!s.research&&researchYear(s,id)<=year(s)&&!hasTech(s,id)&&!waitForStandard(s,id)&&requirements(id).every(k=>hasTech(s,k))) candidates.push(id)
  }

  // Prefer a new process or a follow-up that the latest discovery made possible.
  const recent=s.news.slice(0,3).map(n=>n.project)
  const start=candidates.indexOf(recent[0])+1
  const rotation=candidates.slice(start).concat(candidates.slice(0,start))
  const project=inventions.find(id=>candidates.includes(id))??
    candidates.find(id=>requirements(id).includes(completed))??
    rotation.find(id=>!recent.includes(id))??rotation[0]
  const {cost,months}=project===undefined?{}:researchQuote(s,project)
  const idea=project===undefined?-1:techProduct(project)??-1
  const bid=s.contracts[idea]
  const buyer=bid?bid.name+' sucht '+bid.qty+' Stück für '+unitMark(bid.price)+' pro Stück.':''
  const progress=s.research?techniques[s.research.id][0]+' im Versuch. Noch rund '+Math.ceil(s.research.remaining)+' Monate ohne Verstärkung.':''
  return {inventions,completed,project,idea,buyer,ideaCost:cost,ideaMonths:months,progress}
}

// Keep the event identity separate from the headline, which might change from one issue to the next.
function frontPageAlert(s) {
  if(s.strike) return ['Streik','Direktor lobt beispiellose Ruhe im Werk']
  if(s.incident) return [s.incident.kind,s.incident.kind+' in der Fabrik']
  if(s.money<0) return ['Defizit','Der Betrieb schreibt rote Zahlen']
  if(s.lastAudit?.fault&&s.time-s.lastAudit.time<MONTH) {
    const name=s.lastAudit.authority
    if(name==='Finanzamt') return [name,'Finanzamt findet Loch in der Keksdose']
    const check=s.checks.find(c=>c.authority===name&&(s.lastAudit.due==null||c.due===s.lastAudit.due))
    if(check&&problems(s)[name]) return [name,name+' verlangt Abhilfe bis '+dateAt(check.due)+'.']
  }
  if(s.crisis) return ['Wirtschaftskrise','Handel hält die Luft an']
  if(s.shortage) return ['Lieferengpass','Rohstoffe knapp']
  if(s.embargo>=0) return ['Lieferantenpleite',vendors[s.embargo]+' schließt seine Tore']
  return ['','']
}

// Keep the familiar clockmaker alongside the rotating local classifieds.
const localAdverts=[
  'Bei uns steht die Zeit still! Uhren-Reparatur Kurz, Bahnhofstraße.',
  'Schlüssel verloren? Schlüsseldienst Dietrich. Wir sind schon drin.',
  'Bäckerei Krume • Brot von gestern zum halben Preis. Heute ausverkauft. Versuchen Sie’s morgen mit dem von heute.',
  'Druckerei Patzer • Fehlerfreie Prospeckte seit 1928.',
  'Musikschule Takt • Ihr Kind möchte Schlagzeug lernen? Wir üben beim Nachbarn.',
  'Pension Zur Schraube • Betten mit Linksgewinde.',
  'Detektei Spür • Sie brauchen uns Ihre Anschrift nicht zu nennen. Der Prospekt ist schon unterwegs.',
  'Gasthaus Zur Post • Für Eilige empfehlen wir das Tagesgericht von gestern.',
  'Fahrschule Rückert • Wir holen Sie zu Hause ab. Zurück bitte mit der Bahn.',
  'Schneiderei Knopf • Der Anzug sitzt wie angegossen. Bitte stehen Sie nicht auf.',
  'Gebrauchter Bumerang abzugeben. Habe jetzt drei. Bitte keine Rücksendung.',
  'Reisebüro Fernweh • Urlaub ohne Kollegen. Wir gleichen die Buchungslisten ab.',
  'Foto Blitz • Passbilder in fünf Minuten. Ähnlichkeit nur auf ausdrücklichen Wunsch.',
  'Verkaufe Wecker. Geht tadellos. Grund des Verkaufs siehe vorigen Satz.',
  'Bürobedarf Locher • Ab sofort auch Blattgold. Für die Gehaltsabrechnung der Direktion.',
  'Tausche dünne Trennwand gegen leisen Trompeter. Ach, Herr Brömmel, Sie lesen das auch?',
  'Schirmhandlung Trocken • Lebenslange Garantie. Erlischt bei Regen.',
  'Wäscherei Weiß • Wir haben die zweite Socke. Gegen genaue Beschreibung abzuholen.',
  'Optik Scharf • Können Sie das Kleingedruckte lesen? Dann haben wir die Anzeige zu groß bestellt.',
  'Klavier zu verschenken. Vierter Stock. Der Herr im Erdgeschoss zahlt den Transport.',
  'Ausreden aller Art. Auch für Montagmorgen. Bitte bis Freitag bestellen.',
  'Fundsache am Werkstor • Ein Gebiss. Der Eigentümer wird gebeten, sich schriftlich zu melden.',
  'Tanzschule Schritt • Wir führen auch Direktoren. Diskreter Hintereingang.',
  'Bettenhaus Feder • Probeliegen täglich von eins bis drei. Bitte wecken Sie den Verkäufer.',
  'Stenograf sucht Stelle. Schreibe schneller, als der Chef denkt. Zeugnis vom letzten Chef leider keines.',
  'Gesucht • Der Herr, der mir im Mai seine Leiter geliehen hat. Ich möchte endlich vom Dach.'
]

// The original rotation remains the fallback for editions saved before the paper kept its copy.
const newspaperAds=[...worksAds,...localAdverts]
const printedAdvert=issue=>issue.ad||newspaperAds[issue.month%newspaperAds.length]
const advertiser=copy=>copy.split(' • ')[0]

// Use the signs in this district, even if a neighbour has changed hands.
function availableAdverts(s) {
  const ads=newspaperAds.slice()
  if(plantAt(s,1).charter?.variant) ads[2]='Walzwerk Glatt • Bei uns ist nur das Blech dünn. Fragen Sie unsere Buchhaltung.'
  if(plantAt(s,2).charter?.variant) ads[5]='Lacke Matt & Glanz • Der erste Anstrich ist im Preis. Den zweiten empfiehlt der Gutachter.'

  // Later campaigns replace earlier ones from the same advertiser. Archives keep their original wording.
  const active=new Map(),now=year(s)
  for(const ad of classifiedCampaigns) {
    if(ad.since>now) break
    active.set(advertiser(ad.text),ad.text)
  }
  return ads.concat([...active.values()])
}

// Reserve both placements at print time. Consent, language changes and rereading never draw simulation randomness.
function issueAdverts(s) {
  const pool=availableAdverts(s)
  const stream=districtStream(s.network.district?.seed??0,s.month)
  const recent=new Set()
  for(const issue of s.news.slice(0,6)) {
    recent.add(advertiser(printedAdvert(issue)))
    if(issue.houseAd) recent.add(advertiser(issue.houseAd))
  }

  // Prefer unseen copy, then the oldest eligible advert for this slot. Keep six months clear across slots.
  function choose(key,options) {
    const choices=new Set(options.filter(text=>!recent.has(advertiser(text))))
    for(const n of s.news.slice(0,options.length)) {
      if(choices.size===1) break
      choices.delete(n[key])
    }
    return [...choices][Math.floor(random(stream)*choices.size)]
  }
  const ad=choose('ad',pool)
  recent.add(advertiser(ad))
  const houseAd=choose('houseAd',pool.filter(text=>text.includes(' • ')))
  return {ad,houseAd}
}

const openingHeadlines={
  0:['Zwei Pressen für eine Keksdose','Der Keks bekommt ein Blechdach','Erste Schicht in der Dosenfabrik'],
  1:['Ein Kasten für den Hammer','Vom Stahlblech zum Werkzeugkasten','Erster Auftrag für die Nietbank'],
  9:['Erster Schnitt im Sägewerk','Vom Stamm zum Bretterstapel','Blechstadt macht jetzt in Holz'],
  16:['Der Webstuhl gibt den Takt an','Vom Faden zum Stoffballen','Erste Schicht in der Weberei']
}
const stockHeadline='Ein Blick ins Lager von Blechstadt'

// Compare the German originals in the archive. A new customer, quantity or interviewee alone is not a new story.
function headlineTopic(title,author) {
  const text=String(title)
  return text.includes(' sucht ')?'Kaufgesuch':text.replace(author?.name,'…').replace(/\d+/g,'#')
}

// Give the shortcut story to a real witness. Hold the warehouse headline if an incident needs the lead paragraph.
function ordinaryHeadline(s,w,local) {
  const stream=paperStream(s)
  if(!s.month) return paperPick(stream,openingHeadlines[s.foundingProduct??0])
  if(local==='jam'&&employee(s,2)===w) return w.name+' und die Kunst der kurzen Wege'
  const bid=s.contracts[s.product]
  const goods=products[s.product]
  const titles=[
    bid.name+' sucht '+bid.qty+' × '+goods.name,
    goods.material+' im Preisvergleich',s.demand>1?'Zusatzschichten im Gespräch':'Handel bestellt auf Sicht',
    'Die Kasse von Blechstadt',s.baseRate>5?'Teure Zeiten für Bauherren':'Bank wirbt um den Mittelstand',
    'Was verdient '+w.name+'?','Im Werk mit '+w.name,'Werk meldet '+s.workers.length+' Beschäftigte',
    s.research?'Neues aus dem Versuchslabor':'Das Geschäft mit dem nächsten Auftrag',
    'Was kostet ein Kredit?','Was bleibt pro Stück?','Ein Blick auf die Börsentafel','Wie viel zahlt der Handel?'
  ]
  if(!s.strike&&!s.incident&&s.money>=0&&!s.cart.stopped) titles.push(stockHeadline)
  const recent=new Set(s.news.slice(0,12).map(n=>headlineTopic(n.headline,n.author)))
  return paperPick(stream,titles.filter(title=>!recent.has(headlineTopic(title,w))))
}

function frontPage(s,completed=null) {
  const witness=s.strike?spokesperson(s):s.incident?.kind==='Feuer'?employee(s,0):s.cart.stopped?employee(s,2):null
  const local=localStory(s)
  const w=typeof local==='string'&&witness||freshSource(s.workers,()=>true,a=>'worker/'+a.serial,recentSubjects(s),s.month*7)
  const people=witness?.name||w.name
  const special=anniversary(s)
  const acquisition=s.network.plants.find(p=>p.bought===s.month-1&&!reportedDeal(s,p))
  const opening=(s.month+10)%12===0&&s.network.plants.find(p=>p.id>foundingWorks&&openingYear(siteFor(p))===year(s))
  const project=upcomingWorks(s)
  const construction=project?.left===constructionMonths?
    'Baubeginn · '+project.site.name+' · '+products[project.site.product].name+' · Eröffnung · '+dateAt(project.opening):''
  const regionStory=acquisition?(holding(acquisition)<100?'Mehrheit · '+siteFor(acquisition).name+' · '+holding(acquisition)+' %':
    siteFor(acquisition).name+' wechselt für '+mark(acquisition.paid)+' den Besitzer'):
    opening?siteFor(opening).name+' eröffnet ein Werk in '+siteFor(opening).town+'.':construction
  const science=scienceDesk(s,completed)
  const debut=science.inventions[0]
  const feature=debut===undefined?null:exhibition[techniques[debut][0]]
  const breakthrough=completed===null||!headlineResearch(s,completed)?'':'Serienreif · '+techniques[completed][0]

  // Mark the onset of a story. A crisis may last eight issues without making eight special editions.
  const [alert,report]=frontPageAlert(s)
  const urgent=alert&&alert!==s.news[0]?.alert
  const extra=!!(urgent||special||regionStory||breakthrough||feature)
  const headline=(urgent&&report)||special||regionStory||breakthrough||feature?.[0]||ordinaryHeadline(s,w,local)
  const lead=headline===feature?.[0]?feature[1]:s.strike?people+' führt die Verhandlungen. Der Betrieb ruht, bis die Schichtfrage geklärt ist.':
    s.incident?.victim!==undefined?injuries[s.incident.kind].story:
    s.incident?people+' meldet Stillstand. Die Löhne laufen weiter.':
    alert==='Defizit'?'Firmenkasse · '+unitMark(s.money)+' · Frist bis '+dateAt((s.unpaidSince??s.month)+3):
    s.cart.stopped?people+' wartet im Durchgang. Eine zweite Tür oder versetzte Pausen könnten helfen.':
    s.month===0&&finishingLine(s)?.intro?finishingLine(s).intro:
    s.month===0?'Die erste Schicht hat begonnen. '+people+' nimmt heute die Bodenpresse in Betrieb.':
    headline===stockHeadline?'Im Lager liegen '+s.stock[s.product]+' Einheiten '+products[s.product].material+'. Noch '+storage(s).free+' Plätze sind frei.':''
  const forecast=s.baseRate>=5?'Die Wirtschaftsweisen warnen vor hohen Zinsen. Vor einem Kredit lohne ein Blick auf die nächste Rate.':
    s.demand<1?'Die Händler bauen Vorräte ab. Kleine Lose binden weniger Kapital.':'Die Hausbank erwartet günstige Investitionsbedingungen.'
  const postcard=staffPostcard(s)
  return {month:s.month,headline,lead,forecast,alert,extra,milestone:special,...science,local,humor:localColumn(s,w,local),...issueAdverts(s),
    ...(postcard?{postcard}:{}),
    author:{name:w.name,look:w.look,serial:w.serial,job:w.job,wage:w.wage},ticker:marketStory(s),
    demand:Math.round(s.demand*100),rate:s.baseRate}
}

// Previous experience stays with a person after a transfer. Reply only to a live condition.
function tradeMemory(s,w) {
  if(!w.application||w.onDuty===false) return
  const {story}=w.application
  const trade=previousTrades[story]
  if(trade==='Instandhaltung'&&s.presses.some(p=>!p.removed&&p.health<40)) {
    if(story===5) return 'Zwei Pumpen habe ich zu einer gemacht. Hier würde ich vorher warten.'
    if(story===65) return 'Die Bahnhofsuhr kannte diesen unrunden Takt auch. Zeit für Wartung.'
    return 'Das Rattern kenne ich aus der Instandhaltung. Bitte den Zustand prüfen.'
  }
  if(trade==='Transport'&&s.cart.stopped) return 'Eine gute Route endet nicht vor einer Menschentraube. Ist eine zweite Tür drin?'
  if(trade==='Lager'&&s.job&&!s.stock[s.product]) return 'Beim Zählen war ich immer gut. Für den Auftrag zähle ich jetzt genau null im Lager.'
  if(story===52&&count(s,'seat')) return 'Die Bank steht diesmal richtig. Versprechen Sie mir, dass hier kein Haus hinkommt?'
  if(story===31&&s.wage>100) return 'Ich habe den Zuschlag nachgerechnet. Diesmal bleibt er wirklich bei uns.'
  if(story===22&&s.smoking==='Verbot') return 'Mit Ablösungen kenne ich mich aus. Das Rauchverbot erspart mir den Plan.'
  if(story===21&&s.deliveries>0) return 'Ich frage beim Kunden lieber gleich nach. Auf die Reklamation habe ich früher schon gewartet.'
}

// Only an unchanged counteroffer can still be described as starting pay.
function trialPayRemark(s,w) {
  if(w.negotiated&&!w.notice&&!w.lastRaise&&!w.qualification&&!w.advancement&&s.wage>=100&&
     w.wage===counterWage(startingWage(w.ability))&&payMoodLoss(s,w))
    return 'Die Probezeit ist vorbei. Gilt das auch für meinen Probelohn?'
}

// A remark in a dossier should tell the player something about this person, on this shift.
function workerRemark(s,w) {
  if(w.sick) return 'Den Krankenschein habe ich abgegeben. Den Husten behalte ich wohl noch ein paar Tage.'
  if(w.training) return 'Im ersten Kapitel geht es um Fehler, die ich schon alle kenne.'
  if(s.strike) return 'Wenn Sie die Pressen wieder hören wollen, müssen Sie jetzt mal uns zuhören.'
  if(!w.notice&&recentPayEvent(s,w.lastRaise?.month,1)&&!(w.payRefused>=w.lastRaise.month))
    return w.lastRaise.voluntary?'Diesmal stand die Erhöhung auf der Abrechnung, bevor ich auf der Treppe stand.':
      'Die Treppe zum Chef ist genauso lang wie vorher. Runter ging’s leichter.'
  if(w.pastime) return idleTasks[w.pastime][1]
  const memory=tradeMemory(s,w)
  if(memory) return memory
  if(w.post===2&&s.cart.stopped) return 'Ich kenne die ganze Geschichte schon. Darf ich wenigstens mit dem Wagen durch?'
  if(w.post===2&&s.doors.size>1) return 'Der neue Durchgang ist Gold wert. Ich komme noch vor der Pointe am Packtisch an.'
  if(w.post===5&&count(s,'seat')) return 'Die Bank ist prima. Wir haben lange darüber gesprochen, wie viel Zeit wir damit sparen.'
  if(w.post<2&&w.post>=0&&s.presses[w.post].health<40) return 'Seit Dienstag klappert die Presse. Seit Donnerstag auch, wenn sie ausgeschaltet ist.'
  if(w.post===7&&s.closeCalls) return 'Einmal klingeln heißt Platz machen. Zweimal heißt, ich habe schon gebremst.'
  if(w.agent?.activity==='talk') return 'Wir klären gerade, wer das Gespräch angefangen hat.'
  if(w.trait===2&&s.smoking==='Verbot') return 'Ich gehe nur kurz an die frische Luft. Rein dienstlich.'
  if(s.fumes>35) return 'Wenn ich die Uhr am anderen Ende der Halle wieder erkennen kann, sage ich Ihnen, wie spät es ist.'
  if(w.department) return 'Meine Abteilung liefert '+departments[w.department.type][3]+'. Ich habe jede einzelne Kiste im Blick.'
  if(w.onDuty===false) return 'Wenn es um die nächste Schicht geht, hinterlassen Sie bitte eine Nachricht beim Pförtner.'
  return trialPayRemark(s,w)||['Das Werkzeug lege ich immer an dieselbe Stelle. Leider weiß das Werkzeug das nicht.',
    'Ich kenne jetzt '+Math.max(0,s.workers.length-1)+' Leute hier. Die meisten sogar beim Vornamen.',
    'Die Stechuhr geht vor. Meine Pause übrigens auch.',
    'Die letzte Inventur hat genau einen Bleistift gekostet. Der fehlt jetzt in der Inventur.',
    'Keine Eile. Ich warte schon mal am Ziel.'][w.trait]
}
