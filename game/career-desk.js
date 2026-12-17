'use strict'

// Reuse the five silhouettes on every visit. The star belongs to a goal, never to a chapter.
function chapterArt(chapter){
  const smoke='<path d="M56 22 Q49 18 55 14 Q53 7 61 8 Q68 1 77 5 Q87 5 87 10 Q79 8 77 13 Q69 11 64 16 Q57 16 60 22" fill="#fffdf3" stroke="#ad9374" stroke-width="1.4"/>'
  const chimney='<path fill="#c65537" d="M50 54L53 20H61L64 54Z"/><path d="M55 23L54 37 M54 41L53 45" stroke="#ffb57d" stroke-width="2.6"/><path fill="#f3a570" d="M51 18H63V23H51Z"/><path d="M53 28H61M52 34H62M52 39H63" stroke="#843429" stroke-width="1.4"/>'
  const works='<path fill="#aa5d39" d="M13 44L28 25L45 36V68L13 50Z"/><path fill="#efa063" d="M45 42L76 24V50L45 68Z"/><path d="M10 40L28 19L62 3L43 25Z" fill="#ccdfdc"/><path fill="#507585" d="M26 19L58 1L80 25L46 45Z"/><path d="M32 19L48 39L72 25M42 13L60 34M50 9L68 29" stroke="#98bec7" stroke-width="2"/><path d="M11 40L26 19L46 45" stroke="#ffe0a6" stroke-width="3"/><path fill="#386e76" d="M20 53V38L33 45V60Z"/><path d="M27 44V56" stroke="#84beb5" stroke-width="2"/><path fill="#ace4ef" d="M51 45L71 33V43L51 55Z"/><path d="M58 42V51M65 37V47" stroke-width="1.7"/><path d="M51 60L71 48" stroke="#a65234" stroke-width="2"/>'
  const hall=(x,y,n)=>'<g transform="translate('+x+' '+y+') scale('+n+')">'+works+'</g>'
  const levels=Array.from({length:5},(_,i)=>'<path d="M41 '+(21+7*i)+'l11 6 13-7" stroke="#19384a" fill="none" stroke-width="3.3"/>').join('')
  const tower='<path fill="#9ad4d3" d="M38 15L53 7L69 16V52L53 61L38 53Z"/><path fill="#4a8ba1" d="M53 23L69 15V52L53 61Z"/><path d="M38 15L53 23L69 16L53 7Z" fill="#ffda91"/>'+levels+'<path d="M53 24V60"/>'
  const crown='<path d="M30 14L41 18L47 7L55 18L66 10L63 27H33Z" fill="#ffc933"/><path d="M35 21L60 21" stroke="#fff4af"/><circle cx="47" cy="5" r="3" fill="#f76139"/>'
  const stack='<g transform="translate(22 -7)">'+chimney+'</g>'
  const art=[hall(7,23,.78),stack+hall(-3,12,.94),stack+hall(25,6,.83)+hall(-4,19,.83),tower+hall(46,27,.56)+hall(-2,24,.76),tower+hall(42,33,.63)+hall(-3,32,.69)+crown]
  return '<svg class="factory" viewBox="0 0 96 81" aria-hidden="true"><ellipse cx="46" cy="62" rx="39" ry="12" fill="#775522" opacity=".18"/><g stroke="#172c3f" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.8">'+(chapter===1||chapter===2?smoke:'')+art[chapter]+'</g></svg>'
}

const chapterLock='<svg viewBox="0 0 20 21" aria-hidden="true"><path d="M5 10V6a5 5 0 1 1 10 0v4" stroke="#253b48" stroke-width="3" fill="none"/><rect x="1" y="8" width="18" height="12" rx="3" fill="#253b48"/><path stroke="#fff9dc" stroke-width="3" d="M10 11v6"/></svg>'
const goalLens='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><circle cx="10" cy="10" r="6.8"/><path d="M15 15L21 21"/><path stroke="#fff" stroke-width="2" d="M6 10Q6 6 10 6"/></svg>'
function chapterHelp(s,index) {
  const hint=index>activeChapter(s)?tr('Zuerst abschließen')+' · '+tr(chapters[index-1].title):
    tr(careerDone(s,chapters[index].key)?'Abgeschlossen':'Aktuelles Kapitel')
  return tr(chapters[index].title)+' · '+hint
}
function careerTabs(s,index) {
  const limit=activeChapter(s)
  const tabs=chapters.map((c,i)=>{
    const locked=i>limit
    const mark=locked?chapterLock:careerDone(s,c.key)?'✓':''
    return '<button role="tab" data-action="careerTab:'+i+'" id="chapter-'+i+'" aria-controls="chapter-sheet" aria-selected="'+
      (index===i)+'" aria-disabled="'+locked+'" aria-label="'+chapterHelp(s,i)+'">'+chapterArt(i)+
      '<b>'+(i+1)+'</b><i>'+mark+'</i></button>'
  })
  return '<nav class="chapter-tabs" role="tablist" aria-label="'+tr('Karriere')+'">'+tabs.join('')+'</nav>'
}

// Point to the live prerequisite. Only an invoice for the relevant run belongs here.
function milestoneRoute(s,key,choices) {
  const pair=key==='paidDuo'?currentLotLinks(s):[]
  const bill=key==='paidCash'&&s.accounts.length&&paymentOutlook(s)
  const profit=a=>(a.line?a.lineMargin:a.mainMargin)>0
  if(bill?.count===3&&bill.net>0) return {action:'panel:cash',date:dateAt(bill.due)}
  if(pair.length) {
    const due=s.accounts.filter(a=>profit(a)&&pair.some(l=>l.ids.includes(a.lotId)))
    if(due.length) return {action:'panel:cash',date:dateAt(Math.min(...due.map(a=>a.month)))}
  }
  const next=key==='paidDuo'&&!choices.has(key)?'parallel':key==='operated'&&!choices.has(key)?'branch':
    key==='magnate'?'control':key
  if(next===currentGoalKey(s)) return {action:'goalOpen'}
  if(choices.has(next)) return {action:'goalPreview:'+next}
  if(next==='modernize') return {action:'panel:labMachines'}
  if(next==='invention') return {action:'panel:lab'}
  if(next==='reserve'||next==='paidCash') return {action:'panel:cash'}
  return {action:next==='parallel'?'panel:production':'panel:groupDesk'}
}

// Keep the final lesson and its certificate on the same chapter page.
function careerMilestones(s,index,choices) {
  const c=chapters[index],closed=careerDone(s,c.key)
  const captions={paidStreak:guideTitles.paidStreak,paidDuo:'Zwei Produkte parallel mit Gewinn verkaufen',stable:'Ein halbes Jahr im Plus',
    capital:'1.000 M selbst erwirtschaften'}
  // An old certificate proved the balance only. Don't award today's other lessons retroactively.
  const legacy=closed&&index===1&&s.achievements?.chapter2?.required!=null
  const steps=(legacy?['reserve']:chapterGoals(c)).map(key=>{
    const done=closed||careerDone(s,key)
    const personal=key==='paidStreak'?personalWindow(s):null
    const net=personal&&paidWindow(s,personal)
    const missed=personal&&net<=0
    let value=requirementValue(s,key)
    if(missed) value=cashStatus(net)
    if(key==='capital') value=mark(earnedWealth(s))
    const part=personal?personal.length/3:key==='paidDuo'?paidDuoProgress(s)/2:
      key==='reserve'?reserveStatus(s).days/(3*MONTH):key==='routines'?routineStatus(s).count/3:
      key==='invention'&&s.research?researchProgress(s):key==='capital'?earnedWealth(s)/1000:0
    const check=done?'<i class="passed">✓</i>':missed?'<i class="missed">✕</i>':
      '<i class="pending" style="--part:'+Math.max(0,Math.min(part,1))*100+'%"></i>'
    const {action,date}=done?{action:s.achievements?.[key]?'goalMemory:'+key:'goalProof:'+c.key}:milestoneRoute(s,key,choices)
    if(date) value=date
    const progress=!done&&key==='capital'?meter(100*part):''
    const score=done||value==='0 / 1'||value==='—'?'':'<b>'+value+'</b>'
    const caption=index===1?guideTitles[key]:captions[key]||albumTitles[key]
    return button(check+'<span>'+caption+'</span>'+progress+score+'<em>›</em>',action)
  })
  const heading=index===0?workshopBanner():'<h3>'+c.title+'</h3>'
  return '<div class="chapter-line"><b>Kapitel</b> '+(index+1)+' / 5 <strong>'+(closed?'Abgeschlossen':'Aktuelles Kapitel')+
    '</strong></div>'+heading+'<div class="chapter-checks">'+steps.join('')+'</div>'
}

// Each card has one purpose and a recognisable part of the illustrated workshop.
const goalStories={
  flow:['delivery','Folge der ersten Lieferung bis zum Teilewagen.'],
  layout:['door','Baue eine zweite Tür und versetze die Pausen.'],
  order:['hand','Wähle selbst, für wen du als Nächstes produzierst.'],
  supply:['stock','Bestelle das fehlende Material, bevor der Vorrat ausgeht.'],
  care:['machine','Plane die Wartung, bevor die Maschine ausfällt.'],
  choice:['hand','Verbessere den Weg, kaufe ein oder sichere den Folgeauftrag.'],
  paidStreak:['cash','Wähle drei Aufträge selbst. Bleibt nach der dritten Zahlung insgesamt Geld übrig?'],
  paidCash:['cash','Bleibt nach drei Zahlungen Geld für den Betrieb?'],
  routines:['hand','Automatisiere Einkauf, Folgeaufträge und Wartung.'],
  reserve:['cash','Halte die Rücklage drei Monate lang ohne Unterbrechung.'],
  modernize:['machine','Baue eine Maschine aus und fertige damit das erste gute Teil.'],
  profit:['cash','Verdiene im ersten Gewinnmonat mehr, als der Betrieb kostet.'],
  gain:['pack','Vergleiche den Durchsatz vor und nach deiner Änderung.'],
  quarter:['cash','Die letzten drei vollen Monate müssen im Betrieb zusammen ein Plus ergeben. Kredite zählen nicht.'],
  stable:['cash','Schließe sechs Monate mit Gewinn in der Summe ab. Vergleiche die Kosten der Aufträge.'],
  capital:['cash','Steigere das Firmenvermögen um 1.000 M über das Gründungsvermögen. Auch die erste Halle hatte schon einen Wert.'],
  buying:['delivery','Bestelle fehlendes Material dreimal selbst.'],
  delegated:['delivery','Lass die Einkaufsleitung innerhalb deiner Vorgaben nachbestellen.'],
  loyal:['stock','Liefere nach dem ersten Auftrag noch dreimal an denselben Kunden.'],
  regular:['stock','Zwei Lieferungen an denselben Kunden öffnen den Weg zum Liefervertrag.'],
  punctual:['delivery','Liefere fünf Kundenaufträge in Folge pünktlich. Sofortverkäufe zählen nicht.'],
  employer:['hand','Erreiche im Schnitt der letzten drei Monatsenden mindestens 80 % Zufriedenheit.'],
  invention:['office','Entwickle selbst ein Produkt oder ein Verfahren. Was alle schon kennen, zählt nicht als eigene Forschung.'],
  retrofit:['machine','Wähle eine Maschine. Erst der fertige Einbau zählt.'],
  car:['car','Der bessere Dienstwagen kommt von selbst, sobald das Firmenvermögen reicht.'],
  series:['stock','Bringe das neue Produkt bis zur ersten Zahlung.'],
  parallel:['line','Plane deine zweite Fertigungslinie kostenlos.'],
  third:['line','Plane eine weitere Linie, wenn Personal und Nachfrage reichen.'],
  duo:['pack','Verpacke zwei verschiedene Produkte auf getrennten Linien, während beide Aufträge laufen.'],
  paidDuo:['pack','Zwei verschiedene Produkte gleichzeitig fertigen und beide mit Gewinn bezahlt bekommen.'],
  brand:['stock','Das Etikett gilt ab dem nächsten Stück. Die erste Lieferung macht die Marke bekannt.'],
  automatic:['pack','Verpacke zwölf Stück in Folge mit Förderband oder Robotik. Das Band spart Zeit am Packtisch.'],
  lead:['office','Nur ein klarer Vorsprung zählt. Auswärtige Anbieter gelten zusammen als ein Konkurrent.'],
  estate:['car','Jeder einbehaltene Gewinn bringt das nächste Anwesen näher.'],
  branch:['land','Prüfe Bauland und laufende Kosten. Das Werk zählt am Tag der Eröffnung.'],
  operated:['yard','Lass das Werk produzieren oder liefern. Du kannst es selbst führen oder eine Werksleitung einsetzen.'],
  stake:['office','Du erhältst Dividenden. Am Werkstor entscheidet weiter die bisherige Leitung.'],
  control:['office','Ab 51 % entscheidest du über Produktion, Personal und Lieferungen.'],
  director:['office','Die Werksleitung plant Einkauf, Produktion und Verkauf. Du bestimmst die Lieferlinien.'],
  link:['delivery','Eine eigene Lieferlinie spart Zukäufe. Der Fahrer stellt trotzdem eine Rechnung.'],
  record:['yard','Alle Etappen im Blick. Wähle dein nächstes Ziel selbst.']
}
function goalScene(key) {
  return '<span class="goal-photo" aria-hidden="true" data-place="'+goalStories[key][0]+'"></span>'
}
function goalCaption(goal) {
  return goal.instruction||goalStories[goal.step||goal.key][1]
}
function careerCard(goal,active,reason) {
  const {key,title}=goal
  const label=active?'Aktuelles Ziel':'Zielvorschau'
  const view=active?'goalOpen':'goalPreview:'+key
  const read='<button class="card-read" data-action="'+view+'" aria-label="'+tr(label)+' · '+tr(title)+'">'+
    goalScene(goal.step||key)+'<strong>'+title+'</strong><span class="card-why">'+(goal.missing||reason||goalCaption(goal))+
    '</span><i>'+goalLens+'</i></button>'
  const action=active?button('Ziel ansehen','goalOpen'):button('Ziel wählen','ambition:'+key)
  return '<article class="goal-card" '+goalAttributes(goal)+(active?' aria-current="true"':'')+'>'+
    read+(active?'<span class="goal-star">'+skillStar+'</span>':'')+action+'</article>'
}

// Freeze the shortlist while browsing. Choosing a different card must not reorder its neighbours.
function careerDeck(s,win,choices,selected) {
  const main=selected.key
  const cards=win.goalCards??=[]
  const suggestions=careerSuggestions(s,choices,main)
  if(!cards.length) cards.push(main,...suggestions.keys())
  const available=k=>k===main||choices.has(k)
  if(!cards.includes(main)&&cards.some(k=>!available(k))) cards[cards.findIndex(k=>!available(k))]=main
  const short=cards.filter(available)
  const remaining=chapters.flatMap(c=>c.goals.filter(k=>choices.has(k)&&!short.includes(k)))
  if(!short.includes(main)&&!remaining.includes(main)) remaining.push(main)
  const render=k=>careerCard(k===main?selected:choices.get(k),k===main,suggestions.get(k))
  const more=remaining.length?panelFold('all-goals','Alle Ziele',remaining.map(render).join(''),remaining.includes(main)):''
  return '<section class="goal-list" aria-label="'+tr('Zielauswahl')+'"><h4>Zielauswahl</h4>'+short.map(render).join('')+more+'</section>'
}

// A preview retains the offered customer, machine, product or plant even as time advances.
function goalCandidate(s,key,choices=careerOptions(s)) {
  const option=choices.get(key)
  if(!option) return
  const target=ambitionSubject(s,key,option.comparison?.race.product,option)
  if(key==='retrofit'&&!target.machine||['regular','loyal'].includes(key)&&!target.customer) return
  return target
}
function proposalGoal(s,target) {
  const {key,product,threshold}=target

  // Keep the original label on an expired lesson while its preview is open.
  if(Object.hasOwn(workshopTitles,key)&&workshopFocus(s)!==key)
    return {key,title:guideTitles[key],score:'',missing:'Dieses Ziel ist hier nicht mehr erreichbar. Wähle ein anderes Ziel.'}
  const preview={...s,guideTarget:target,ambition:key,ambitionAt:key==='lead'?product:threshold}
  return nextGuideGoal(preview)
}

// A stale quote may be inspected but must not silently turn into another project when selected.
function sameProposal(target,now) {
  if(!now) return false
  return Object.keys(target).every(k=>k==='chosen'||JSON.stringify(target[k])===JSON.stringify(now[k]))&&
    Object.keys(now).every(k=>Object.hasOwn(target,k))
}
function careerProgress(s,goal) {
  const {key,score,funding}=goal
  if(goal.missing) return ''
  if(funding&&s.money<funding.required) return meter(100*s.money/funding.required)+
    row('Fehlbetrag',unitMark(funding.required-s.money))
  if(key==='reserve') return meter(100*reserveStatus(s).days/(3*MONTH))
  if(key==='capital') return meter(earnedWealth(s)/10)
  if(key==='car') return meter(100*wealth(s)/directorCars[1].at)
  if(key==='invention'||key==='estate') return meter(parseInt(score,10)||0)
  const fraction=score?.match(/^(\d+) \/ (\d+)/)
  return fraction&&+fraction[2]>1?meter(100*Number(fraction[1])/Number(fraction[2])):''
}
function showGoalHint(current,bubble) {
  const s=state
  const selected=currentGoalKey(s)
  const key=current.closest('.goal-card')?.dataset.goal||selected
  const active=key===selected
  const target=active?s.guideTarget:goalCandidate(s,key)
  if(!target) return false
  const goal=active?nextGuideGoal(s):proposalGoal(s,target)
  const info=guideAdvice(s,goal,(icon,title,tip)=>({icon,title,tip}))
  const why=goalCaption(goal)
  const help=goal.missing||info.tip
  const text='<div class="goal-hint"><div>'+toolMark(info.icon)+'<b>'+info.title+'</b>'+goalScore(goal)+'</div>'+
    paragraph(why)+careerProgress(s,goal)+(help&&why!==help?paragraph(help):'')+'</div>'
  if(text!==hint.card||hint.language!==language) {
    bubble.innerHTML=text
    translateTree(bubble)
    hint.card=text
    hint.language=language
  }
  return true
}

function careerRemark(s,goal,step) {
  if(goal.missing) return ''
  const {key,need}=goal
  const floor={
    flow:['Anlieferung','„Die erste Ladung ist bezahlt. Mal sehen, wie weit sie es bringt.“'],
    care:['Fertigung','„Den Wartungstermin bestimmen wir. Den Ausfalltermin bestimmt die Maschine.“'],
    supply:['Lager','„Ich kann Platz im Regal schaffen. Im Fahrplan leider nicht.“'],
    layout:['Transport',s.doorWork?.length?'„Der Einzige, der noch in der Tür steht, ist der Maurer.“':
      openDoorCount(s)>1?'„Zwei Türen, Chef. Jetzt machen alle gleichzeitig Pause und beide sind frei.“':
      '„Sie wollten die Wege kürzer haben. Ich hätte da eine Wand im Verdacht.“'],
    gain:['Verpackung','„Wenn Sie vor und nach dem Umbau gleich lange zählen, helfe ich sogar beim Zählen.“'],
    automatic:['Verpackung','„Zwölf Stück am Stück. Nach dem elften bitte noch nicht den Stecker ziehen.“'],
    retrofit:['Fertigung','„Ein Motor im Katalog hat hier noch nie eine Schicht übernommen.“'],
    duo:['Verpackung','„Zwei Sorten gleichzeitig? Gut, dass ich die zweite Rolle Etiketten behalten habe.“'],
    employer:['Transport','„Einmal lächeln kann ich. Drei Monate lang hätten wir gern bessere Bedingungen.“']
  }[step||key]
  const lines={
    parallel:'„Eine zweite Linie! Ich habe Ihren Einfall schon mal zu Papier gebracht. Sie waren gerade außer Haus.“',
    third:'„Die dritte Linie hätte Platz im Briefkopf. In der Halle messen wir lieber nach.“',
    buying:'„Beim dritten Wareneingang dürfen Sie sich zum Einkaufsexperten erklären. Ich zähle mit.“',
    delegated:'„Dreimal haben Sie selbst bestellt. Sie wollten sicher nur wissen, worauf es beim Bewerbungsgespräch ankommt.“',
    order:'„Der Kunde schreibt »dringend«. Ich habe nachgesehen, ob er auch »lukrativ« meint.“',
    paidStreak:step==='review'&&workshopInvoice(s)?'„Für »bezahlt« habe ich einen Stempel, Chef. Den Haken gibt’s nur bei positivem Cashflow.“':
      '„Drei Rechnungen, Chef. Wenn nach allen Kosten Geld übrig ist, rahme ich den Kontoauszug ein.“',
    paidCash:s.settlements.rows.length?'„Der Kunde hat bezahlt. Jetzt sehen wir nach, wem das Geld gehört.“':'',
    brand:'„Ihr Name auf der Ware, Chef. Die Reklamationen finden uns dann auch ohne Briefkopf.“',
    invention:'„Wenn alle es schon wissen, ist es für unsere Patentabteilung ein bisschen spät.“',
    control:'„Mit 51 Prozent dürften Sie dort sogar das letzte Wort haben. Ich meine, nach mir.“',
    profit:'„Umsatz klingt prächtig. Darf ich vor dem Applaus die Kosten abziehen?“',
    series:'„Das zweite Produkt ist erst dann ein Erfolg, wenn jemand dafür bezahlt. Möglichst jemand von außerhalb.“',
    capital:'„Die erste Tausend wollten Sie selbst verdienen. Die Bank habe ich wieder ausgeladen.“'
  }
  if(floor) {
    const i=duties.findIndex((job,i)=>job===floor[0]&&s.posts[i]!=null)
    const w=i<0?null:s.workers.find(w=>w.serial===s.posts[i])
    return w?'<aside class="goal-voice shop">'+personnelFace(w)+'<div><b>'+properName(w.name)+
      ' · '+tr(floor[0])+'</b><p>'+floor[1]+'</p></div></aside>':''
  }
  const line=lines[key]||(need==='cash'?'„Ich habe das Geld schon mal auf dem Papier ausgegeben. Da lässt es sich leichter zurückholen.“':'')
  if(!line) return ''
  return '<aside class="goal-voice">'+hildePortrait(need==='cash'?'brow':'proud')+
    '<div><b>Hilde Band</b><p>'+line+'</p></div></aside>'
}

// A separate callout needs space beside the actual window, including after a drag or resize.
function placeCareerVoice(win) {
  if(win?.dataset.kind!=='guide') return
  const voice=win.querySelector('.goal-voice:not(.shop)')
  if(!voice) return
  const box=win.getBoundingClientRect()
  const left=box.left>336
  const right=deskWidth()-box.right>=280
  const outside=(left||right)&&innerWidth>760&&innerHeight>500&&win===panels.lastElementChild&&
    !win.matches('.map-preview,.reading-large,.stowed')
  voice.classList.toggle('beside',outside)
  voice.classList.toggle('on-right',outside&&!left)
}

// Keep actual equipment and financial evidence in the preview, but never offer an order or a hire there.
function goalPreview(s,goal,details,more,tip) {
  const preview=document.createElement('template')
  preview.innerHTML=details+more
  for(const node of preview.content.querySelectorAll('.group,.passage-note')) node.remove()
  for(const btn of preview.content.querySelectorAll('button')) {
    if(btn.closest('.line-tools,.line-crew')||independenceGoals.includes(goal.key)) {
      btn.disabled=true
      btn.removeAttribute('data-action')
      btn.setAttribute('inert','')
    } else btn.remove()
  }
  const select=goal.missing?'':button('Ziel wählen','ambition:'+goal.key)
  return preview.innerHTML+paragraph(tip)+'<div class="group goal-select">'+select+button('Zurück','goalBack')+'</div>'
}

function revealCareer(win,where) {
  const album=win.querySelector('[data-fold=memories]')
  if(where==='album'&&album) {
    album.open=true
    album.scrollIntoView({block:'start'})
  }
  if(where==='pick') win.querySelector('.goal-list')?.scrollIntoView({block:'start'})
}
function deskGoalAction(s,command,arg,win) {
  if(command==='careerTab') {
    if(!chapters[arg]||+arg>activeChapter(s)) return true
    win.careerChapter=+arg===activeChapter(s)?undefined:+arg
    win.albumFirst=false
    refreshPanel(win)
    win.querySelector('.content').scrollTop=0
    win.querySelector('[data-action="careerTab:'+arg+'"]').focus({preventScroll:true})
  } else if(command==='goalOpen') openPanel('guide')
  else if(command==='goalBack') act(win,'close')
  else if(command==='goalPreview') {
    const target=goalCandidate(s,arg)
    if(target) openPanel('guide',{target})
  } else if(command==='goalProof'||command==='goalMemory') {
    const key=command==='goalProof'?'proof-'+arg:'keepsake-'+memoryKey(s,arg)
    const receipt=win.querySelector('[data-fold="'+key+'"]')
    if(receipt) {
      for(let d=receipt;d;d=d.parentElement.closest('details')) d.open=true
      receipt.querySelector('summary').focus({preventScroll:true})
      receipt.scrollIntoView({block:'start'})
    }
  } else if(command==='ambition') {
    const options=careerOptions(s),option=options.get(arg)
    const target=goalCandidate(s,arg,options)
    if(!target||win.proposal&&!sameProposal(win.proposal,target)||proposalGoal(s,target).missing) return true
    const career=$('#win-career')
    const content=career?.querySelector('.content')
    const top=content?.scrollTop
    chooseAmbition(s,arg,option.comparison?.race.product,option)
    saveLocal('resume')
    if(win.proposal) act(win,'close')
    if(career) {
      refreshPanel(career)
      const active=career.querySelector('.goal-card[aria-current]')
      const fold=active?.closest('details')
      if(fold) fold.open=true
      active?.querySelector('button:last-child')?.focus({preventScroll:true})
      content.scrollTop=top
      active?.scrollIntoView({block:'nearest'})
    }
  } else return false
  return true
}
