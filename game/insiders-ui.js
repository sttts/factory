'use strict'

// Slots 0–19 work the machines, 20–29 carry parts, 30–39 assemble, 40–49 finish expansion orders.
const visitingHands=[]
let privateTalk=null
function handLook(p,slot) {
  const look=siteFor(p).look
  if(slot<20) return (slot+look)%crew.length
  if(slot<30) return (slot-20+look+3)%crew.length
  if(slot<40) return [look,0,2,5,7,2,look][slot-30]
  return (look+slot)%crew.length
}
function handName(p,slot) {
  const first=['Berta','Heinz','Gustav','Else','Friedel','Kurt','Paul','Rita','Egon']
  const last=['Nietnagel','Kurz','Feierabend','Schicht','Lunte','Klemme','Funke','Pause','Kante','Zahltag','Schlüssel','Schraube','Winkel']
  return first[handLook(p,slot)]+' '+last[(p.id*5+slot)%last.length]
}

// Assembly is drawn relative to its hall. The neighbouring bays already use world coordinates.
function worksHand(s,p,slot,x,y,t,facing,action,stride,work,cargo) {
  person(handLook(p,slot),x,y,t,facing,action,stride,work,0,0,shopEra(s),cargo)
  if(!p.open||p.owned) return
  if(slot>=30&&slot<40||slot<20&&!worksPlan(siteFor(p)).rows) {
    const [u,v]=worksOrigin(p.id)
    x+=u
    y+=v
  }
  registerHand(p,slot,x,y)
}

function registerHand(p,slot,x,y) {
  if(building||activeGroup||toolView&&toolView.key!=='region') return
  if(inDistrictView(x,y,98)) visitingHands.push({p,slot,x,y})
}

// Register faces after the big machine targets. Keep the wide regional view free of speech bubbles.
function drawHandContacts(s) {
  if(s.network.approach&&!building&&!toolView) drawEnvelope(s)
  for(const {p,slot,x,y} of visitingHands) {
    const status=insiderStatus(s,p,slot)
    const paid=status==='paid',selected=privateTalk?.p===p&&privateTalk.slot===slot&&document.getElementById('win-plant')
    const visible=camera.scale>=.43&&(paid||selected||status==='willing')
    const scale=Math.min(1.07,Math.max(.78,.89/camera.scale))
    const label=paid?'Vertrauensperson':status==='willing'?'Unzufrieden':'Gespräch'
    const hit=hitBox('insider:'+p.id+':'+slot,x,y,0,35,visible?79+24*scale:76,handName(p,slot)+' · '+label,siteFor(p).name+' · Ansprechen')
    hit.point=[x,y,1]
    if(!visible) continue
    at(x,y,1.64,()=>{
      ctx.scale(scale,scale)
      const fill=paid?'#63ebc7':selected?'#fff5cd':'#ffb65a'
      rect(-15,-24,31,20,fill,ink,2,7)
      poly([-5,-5,-3,1,4,-5],fill,ink,1.8)
      line([-5,-5,4,-5],fill,2.5)
      if(paid) line([-6,-14,-2,-10,6,-18],ink,2.8)
      else for(const u of [-7,0,7]) dot(u,-14,2.15,ink,null)
    })
  }
}

// Two people on a break are accessible even when the plant itself is off limits.
function gateSlots(s,p) {
  const site=siteFor(p),{stations,rows}=worksPlan(site)
  const slots=stations.map(t=>t.index)
  for(let i=0;i<rows;i++) slots.push(20+i)
  if(site.product!==undefined) slots.push(...(p.id===9?[35,36]:[31,32]))
  const first=slots.find(i=>insiderStatus(s,p,i)==='willing')??slots[0]
  return [first,first===slots[0]?slots[1]:slots[0]]
}

function gateHands(s,p,enqueue) {
  if(!p.open||canSeeWorks(s,p)) return
  const [x,y]=worksOrigin(p.id)
  const {front,contacts,quay}=worksPlan(siteFor(p))
  if(!inDistrictView(x+contacts[0][0],y+front,220)) return
  gateSlots(s,p).forEach((slot,i)=>{
    const [dx,dy]=contacts[i],u=x+dx,b=y+front+dy

    // Sort at the feet. At the quay, keep the dockers in front of the swinging cargo.
    enqueue(quay?x+y+13:u+b,()=>{
      person(handLook(p,slot),u,b,motionTime(s),i?-1:1,i?'idle':'notes',0,0,0,0,shopEra(s))
      registerHand(p,slot,u,b)
    })
  })
}

// The same contact is reachable from the card on a phone or with a keyboard.
function insiderLink(s,p) {
  if(!p.open) return ''
  const hired=p.rival?.source?.until>s.month
  const slot=hired?p.rival.source.slot:gateSlots(s,p)[0]
  const label=hired?'Vertrauensperson':insiderStatus(s,p,slot)==='willing'?'Unzufrieden':'Gespräch'
  return group(button(label+' · '+handName(p,slot),'meetHand:'+slot))
}

function insiderQuote(s,p,slot,status) {
  const r=p.rival
  if(status==='away') return 'Heute ist das Tor zu. Versuchen Sie es nach dem Wiederanlauf.'
  if(status==='loyal') return 'Mein Lohn kommt pünktlich. Und mit dem Pförtner spiele ich Skat. Soll ich ihn mal rufen?'
  if(status==='paid') return 'Einen Gefallen. Dann kennen wir uns wieder nur vom Sehen.'
  const confirmed=r?.intelUntil>s.month
  if(confirmed&&(r.cash<0||r.losses)) return 'Die Bank ruft jetzt öfter an als meine Mutter. Wissen Sie, wer hier zuletzt Geld gesehen hat? Der Briefträger.'
  if(confirmed&&r.violation>s.month) return 'Nach dem Unfall gab es eine Schweigeminute. Die gilt hier offenbar immer noch.'
  if(p.buildUntil>s.time) return 'Für eine neue Halle reicht es. Für meine Zulage brauchen sie noch einen Kostenvoranschlag.'
  return [
    'Mein Verbesserungsvorschlag hängt am schwarzen Brett. Unter dem Namen vom Meister. Was zahlen Sie für die nächste Idee?',
    'Seit drei Wochen schiebe ich Doppelschichten. Der Chef lobt meinen Einsatz. Mein Vermieter nimmt leider kein Lob.',
    'Die Prämie fiel dieses Jahr klein aus. Ein Händedruck. Links, weil rechts die Kaffeetasse war.'
  ][(p.id+slot)%3]
}

function insiderReport(s,p) {
  const r=p.rival
  if(!(r?.intelUntil>s.month)) return ''
  const limit=plantBidLimit(s,p),fault=rivalViolation(s,p)
  const site=siteFor(p),stock=p.stock[site.material]
  const capacity=site.lot*activeHalls(s,p)
  const trouble=fault?'Hier lohnt sich eine Prüfung.':r.cash<0||r.losses?'Die Bank sitzt uns im Nacken.':
    stock<capacity?'Der Vorrat reicht nicht für einen vollen Monat.':'Die Direktion hat mir ihre Schmerzgrenze verraten.'
  return '<div class="siteLine">'+row('Interna',dateAt(r.intelUntil))+paragraph(trouble)+
    row('Monatsergebnis',unitMark(p.profit??outsideResult(s,p)))+row('Kredite',mark(r.debt))+
    row(products[site.material].material,stock+' / '+capacity)+
    (fault?row(fault,reportButton(s,p)):'')+
    (p.offer?'':row('Preisuntergrenze',button('Übernahme · '+mark(limit),'insideBid:'+limit,s.money<limit)))+'</div>'
}

function insiderPanel(s,p,talk) {
  const {slot,result,product}=talk,status=insiderStatus(s,p,slot)
  const look=handLook(p,slot),r=p.rival
  const replies={
    recruited:status==='paid'&&'Die Seitentür klemmt. Zweimal drücken. Und falls jemand fragt, Sie lesen den Strom ab.',
    tip:'Sie haben das nicht von mir. Schon gar nicht schriftlich.',
    caught:'Das war der Werkschutz. Ich gehe dann mal.',
    stopped:'Die Auftragsbücher sind weg. Zwei Monate lang läuft hier nichts.',
    copied:'Die Zeichnungen sind bei Ihnen. Die Kaffeeflecken gehören nicht zur Konstruktion.'
  }
  const quote=replies[result]||insiderQuote(s,p,slot,status)
  const mood=insiderMood(s,p,slot)
  const head=speech('<img class="manager" src="'+portrait(look,look)+'" alt="">',handName(p,slot)+' · '+siteFor(p).name,quote)+
    row('Stimmung',mood+' %')+meter(mood)
  const back=group(button('Werk ansehen','visit:'+p.id))
  const outcome=result==='caught'?row('Geldstrafe',mark(-150)) :
    result==='copied'?row('Fremde Pläne',button(products[product].name,'catalog:'+product)):
    r?.incident&&(r.intelUntil>s.month||canSeeWorks(s,p))?row(mishaps[r.incident.kind],dateAt(r.incident.until)):''
  const info=head+outcome+detectiveNote(result,status,r?.intelUntil>s.month)+(status==='paid'?worksAccessPanel(s,p):''),report=insiderReport(s,p)
  if(status==='loyal'||status==='away') return info+report+back

  function action(kind,label,id) {
    const deal=insiderOffer(s,p,slot,kind,id)
    if(!deal) return ''
    const cmd=kind==='copy'?'steal:'+id:'confide:'+kind
    if(deal.locked) return row(label,mark(deal.cost)+' · '+deal.risk+' %')
    const btn=button(label+' · '+mark(deal.cost),cmd,s.money<deal.cost)
    return deal.risk?row(btn,deal.risk+' %'):group(btn)
  }
  const paid=status==='paid'
  const tip=action('tip','Interna')
  if(r?.quietUntil>s.month) return info+tip+row('Funkstille',dateAt(r.quietUntil))+report+back
  if(!paid&&r?.source?.until>s.month) return info+tip+insiderLink(s,p)+report+back
  const warning='<small>Entdeckungsrisiko je Auftrag. Bei Entdeckung verlierst du 150 M, Ansehen und Vertrauen im Rathaus.</small>'
  const terms=paragraph('Die Bestechung öffnet die Halle für sechs Monate. Nach einem Auftrag ist der Kontakt weg.')
  if(!paid) return info+tip+report+'<hr>'+terms+warning+action('recruit','Bestechen')+back

  // Research plans are private until the employee agrees to work for us.
  const plans=insiderPlans(s,p)
  return info+tip+(result==='tip'?report:'')+'<hr>'+terms+warning+
    paragraph('Ein Auftrag in sechs Monaten. Sabotage stoppt die Fertigung für zwei Monate.')+action('stop','Sabotage')+
    (plans.length?paragraph('Fremde Pläne sparen 75 % der Laborzeit und der offenen Forschungskosten. Vorwissen bleibt nötig.')+
      plans.map(id=>action('copy','Pläne stehlen · '+products[id].name,id)).join(''):paragraph('Keine neuen Pläne verfügbar.'))+
    (result==='tip'?'':report)+back
}

function insiderAction(s,talk,command,arg) {
  const {p,slot}=talk
  const point=hits.find(h=>h.id==='insider:'+p.id+':'+slot)?.point
  const result=payInsider(s,p,slot,command==='steal'?'copy':arg,+arg,point)
  if(result==='recruited') showSite(p.id)
  if(result) Object.assign(talk,{result,product:result==='copied'?+arg:null})
}

// Use the very same projected target as the person, even while walking or changing shifts.
function drawEnvelope(s) {
  const index=s.workers.findIndex(w=>w.serial===s.network.approach.serial)
  const hit=hits.find(h=>h.id==='worker:'+index)
  if(!hit) return
  const u=hit.u+hit.w/2,v=hit.v-37+Math.sin(motionTime(s)*4)*2
  local(u,v,()=>{
    rect(-18,-11,36,23,'#ffe9b2',ink,2,3)
    line([-16,10,0,-1,16,10],'#b17f4b',1.6)
    poly([-17,-9,17,-9,0,3],'#fff9de',ink,1.6)
    dot(0,2,5,'#c93825',ink,1.2)
    dot(-1,1,1.7,'#ffb35a',null)
  })
  hits.push({...hit,u:u-20,v:v-13,w:40,h:28,detail:'Fragwürdiges Angebot'})
}

function approachPanel(s,person) {
  const a=s.network.approach,w=approachedWorker(s)
  if(!w||person&&person!==w) return ''
  const site=siteAt(s,a.buyer)
  const quote=a.kind==='tip'?'Man wollte unseren letzten Einkaufspreis wissen. Sogar für die Antwort gab es ein Angebot.':
    a.kind==='stop'?'Für zwei Monate ohne Auftragsbuch zahlen die mehr als wir für zwei Monate mit.':
    'Die Konkurrenz möchte meine Zeichnungen. Sie hat extra betont, wie gut ihr Kopierer zahlt.'
  const subject=leakLabels[a.kind]+(a.product===null?'':' · '+products[a.product].name)
  const risk={tip:'Drei Monate höchstens 1 % Verhandlungsspielraum. Eine Prüfung droht.',
    stop:'Zwei Monate Stillstand. Soforthilfe kostet 48 M.',
    copy:'Mit den Plänen spart das fremde Labor bis zu 75 % der Forschungszeit.'}
  const willing=openToOffer(s,w)
  const response=willing?button('Treueprämie · '+mark(retentionBonus),'retain:'+w.serial,s.money<retentionBonus):
    button('Angebot ablehnen','refuseOffer:'+w.serial)
  return '<section class="siteLine">'+row('Fragwürdiges Angebot',site.name)+
    (person?paragraph('„'+quote+'“'):row(properName(w.name)+' '+staffStars(w),button('Akte','worker:'+s.workers.indexOf(w))))+
    row(subject,'Frist bis '+dateAt(a.due))+
    (willing?paragraph(risk[a.kind])+paragraph('Stimmung auf 45 % oder Vertrauen auf 50 % bringen, eine Bitte erfüllen oder die Treueprämie zahlen.'):'')+
    group(response,link('Schicht & Lohn','shift'),button('Werk ansehen','visit:'+a.buyer))+'</section>'
}
