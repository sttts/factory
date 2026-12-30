'use strict'

// Count finished packs on the affected line, independent of lorry and forklift batch sizes.
// Keep the rolling baseline out of saves until the player actually commits to a remedy.
const followupWindow=24
const followupSamples=new WeakMap()
const followupBuild=['capacity','bench','conveyor','buffer','door','route','store','replace','harbor','exhaust']
const followupActions=[...followupBuild,'assign','hire','advert','rope','reuse','service',
  'buy0','buy1','buy2','wait','stagger','respond','power','parts']

function packedOnLine(s,lot) {
  if(lot===dispatchLot(s)) return loadedMain(s)+s.packed+s.lift.load
  return lot===s.job?0:lot.qty-lot.remaining
}

function samplePacking(s,samples,lot,second) {
  const stock=s.stock[lot.product]
  const team=shiftCrew(s,lot)
  let sample=samples.get(lot)
  if(!sample||sample.second!==second-1||sample.team!==team||stock>sample.stock||s.lastReceipt!==sample.receipt||
     lot.product!==sample.product||lot.qty!==sample.qty) {
    sample={counts:[],loads:[],team,product:lot.product,qty:lot.qty,receipt:s.lastReceipt}
    samples.set(lot,sample)
  }
  sample.second=second
  sample.stock=stock
  sample.counts.push(packedOnLine(s,lot))
  sample.loads.push(s.delivered)
  if(sample.counts.length>followupWindow+1) {
    sample.counts.shift()
    sample.loads.shift()
  }
}

function followupQueue(s,f) {
  if(f.id.startsWith('stock:')) return s.stock[f.product]
  if(f.id.startsWith('part:')) return s.network.parts[f.id.slice(5)]||0
  return queueStock(s,f.line?'line-'+f.line:f.stage)
}

// Capture the fault before a manual change can clear it. A later plan review may supply a more precise cause.
function manualCause(s,action,drive) {
  if(s.trial||s.design||s.lost) return
  return productionDiagnosis(s).ranked.find(r=>r.level==='fault'&&remedyOffers(s,r).some(o=>
    o.key===action&&(!drive||o.drive===drive)))
}

// Keep no object references. A reload must resume the same order and the same machine.
function recordIntervention(s,cause,action) {
  if(!cause||!followupActions.includes(action)) return
  const lot=cause.line||s.job
  if(!lot?.qty) return
  const sample=followupSamples.get(s)?.lots.get(lot)
  const second=problemSecond(s.time)
  const loaded=lot===s.job&&(['buffer','reuse'].includes(action)||action==='route'&&['busy','overload','out'].includes(cause.kind))
  const made=loaded?s.delivered:packedOnLine(s,lot)
  const team=shiftCrew(s,lot)
  const measured=sample?.second===second&&sample.counts.length>followupWindow/2&&(!loaded||sample.team===team)
  const f=s.problemFollowup={
    action,second,id:cause.id,stage:cause.stage,line:cause.line?.id||0,lotId:lot.lotId,
    product:lot.product,qty:lot.qty,started:lot.started??lot.since??0,
    demand:s.demand,receipt:s.lastReceipt,stock:s.stock[lot.product],
    loaded,team,before:measured?made-(loaded?sample.loads:sample.counts)[0]:null,span:measured?sample.counts.length-1:followupWindow,
    last:made,elapsed:0,after:0,clear:0,queue:cause.stock
  }

  // A visit can end before the new door opens. Only store the witness's permanent number.
  const visitor=s.briefings?.current
  if(visitor?.phase==='advice'&&!personalVisit(visitor)&&!visitor.key.startsWith('patent-')) f.witness=visitor.serial
  if(followupBuild.includes(action)) {
    f.until=s.remodel?.until||s.time
    for(const o of constructionParts(s)) if(o.buildStart>=s.time) f.until=Math.max(f.until,o.buildUntil)
  }
  if(action.startsWith('buy')) {
    const vendor=Number(action.slice(3))
    const purchase=supplierPurchases(s).find(p=>p.product===f.product&&p.vendor===vendor&&p.ordered===s.time)
    if(purchase) f.expected=purchase.qty
  }
  if(followupPending(s,f)) f.pending=true
}

function followupPending(s,f) {
  if(f.until>s.time) return 'Umbau läuft'
  if(f.action==='exhaust'&&s.fumes>90&&clearingAir(s)) return 'Abgase im Monatsbericht'
  if(f.expected) return 'Wartet auf Lieferung'
  if(f.action==='service') {
    const [type,id]=f.id.split(':')
    const machine=f.line?s.lines.find(l=>l.id===f.line):type==='asset'?s.objects.find(o=>o.assetId===+id):s.presses[+id]
    if(machine?.service) return 'Wartung läuft'
  }
}

function restoreIntervention(s) {
  const f=s.problemFollowup
  if(f===undefined) return
  const count=n=>Number.isSafeInteger(n)&&n>=0
  const valid=f&&followupActions.includes(f.action)&&stageKeys.includes(f.stage)&&typeof f.id==='string'&&
    /^[a-zA-Z0-9:-]{1,60}$/.test(f.id)&&count(f.product)&&products[f.product]&&
    [f.line,f.qty,f.stock,f.queue,f.second,f.last,f.elapsed,f.after,f.clear,f.span,f.before??0,f.expected??0,f.keep??0].every(count)&&
    (f.lotId===undefined||count(f.lotId)&&f.lotId>0)&&
    (f.witness===undefined||count(f.witness))&&f.qty>0&&f.last<=f.qty&&f.after<=f.last&&f.before<=f.qty&&f.second<=problemSecond(s.time)&&
    f.span>=followupWindow/2&&f.span<=followupWindow&&f.elapsed<=f.span&&f.clear<=f.elapsed&&
    [f.started,f.receipt,f.demand,f.until??0].every(Number.isFinite)&&f.started<=s.time&&f.receipt<=s.time&&
    (!f.id.startsWith('part:')||Object.hasOwn(departments,f.id.slice(5)))&&
    (f.result===undefined||typeof f.result==='string'&&Object.hasOwn(followupResults,f.result))&&
    (f.result?f.keep>0&&f.keep<=followupWindow:f.keep===undefined)
  if(!valid) delete s.problemFollowup
}

function followupRate(f,n) {return Math.round(motionSeconds(MONTH)*n/f.span)}
function followupName(r) {
  return r.id.startsWith('stock:')?products[r.product].material:
    r.id.startsWith('part:')?departments[r.id.slice(5)]?.[0]||stages.feed.name:stages[r.stage].name
}

// A witness never takes credit for a changed customer, a short sample or an unrelated shipment.
function witnessRemark(s,f) {
  const worker=f.witness!==undefined&&s.workers.find(w=>w.serial===f.witness)
  if(!worker||!f.result) return ''
  const waiting=f.action==='wait'
  const line=f.loaded&&f.result==='gain'?'Mehr verladen. Auf dem Hof gibt es wieder Parkplätze.':
    f.result==='blocked'?(waiting?'Der Stau hat jetzt Stammgäste.':'Die Schlange steht noch. Wir haben nur die Plätze getauscht.'):
    f.result==='quiet'?'Es läuft wieder. Für einen Rekord reicht es noch nicht.':
    f.result==='gain'?(waiting?'Es ging von allein weiter. Ich gebe den Schraubenschlüssel zurück.':
      f.action==='door'?'Seit die Tür da ist, verpasse ich die Pointe. Die Kisten kommen durch.':
      'Mehr verpackt. Ich brauche den zweiten Strich auf der Zählliste.'):
      'Neues Spiel, neue Strichliste. Den Vergleich schulde ich Ihnen noch.'
  return worker.name+' · „'+line+'“'
}

// A real improvement can be measured against earlier packs or the untouched shipment forecast.
// Both count towards a decision. A percentage gain needs a nonzero reference.
function creditImprovement(s,{action,stage,product,line,lotId,before,after,span,queue}) {
  const change={action,product,lotId,before,after,span}
  if(['door','route','stagger'].includes(action)) noteCareerChoice(s,'layout',change)
  noteAchievement(s,'relief',{...change,stage,line,queue})
  if(before>0&&after>=1.2*before) careerFirst(s,'gain',change)
}

function finishFollowup(s,f,result,ranked) {
  f.keep=followupWindow
  f.result=result
  const remark=witnessRemark(s,f)
  if(result!=='gain'||f.action==='wait') {
    if(remark) announce(s,remark,'info','constraints','floor-result')
    return
  }
  creditImprovement(s,f)
  const next=ranked.find(r=>r.level==='fault')
  const change=followupRate(f,f.before)+' → '+followupRate(f,f.after)
  const text=followupName(f)+' · '+change+' · Stück pro Monat'+(next?' · Nächster Engpass · '+followupName(next):'')
  celebrate(s,text+(remark?'\n'+remark:''),'constraints','intervention')
}

// Reject a change of customer lot, an extra receipt, or a demand shock as evidence of a gain.
// Only a matching supplier order can move directly from waiting for stock into observation.
function advanceFollowup(s,f,observe) {
  if(f.result) {
    if(observe&&--f.keep===0) delete s.problemFollowup
    return
  }
  const lot=f.line?s.lines.find(l=>l.id===f.line):s.job
  if(!lot||f.lotId!==undefined&&f.lotId!==lot.lotId||lot.product!==f.product||lot.qty!==f.qty||
    (lot.started??lot.since??0)!==f.started)
    return finishFollowup(s,f,'order')
  const made=f.loaded?s.delivered:packedOnLine(s,lot)
  if(observe&&f.team&&(f.loaded||f.action==='assign')&&f.team!==shiftCrew(s,lot)) f.changed=true
  if(made<f.last||made>=f.qty) return finishFollowup(s,f,'order')
  if(s.demand!==f.demand||f.action==='stagger'&&s.talks) f.changed=true
  const expected=f.expected&&supplierPurchases(s).some(p=>p.product===f.product&&p.qty===f.expected&&p.vendor===Number(f.action.slice(3)))
  if(f.expected&&!expected) {
    if(s.lastReceipt<=f.receipt||s.reorderProduct!==f.product) return finishFollowup(s,f,'changed')
    delete f.expected
  } else {
    if(s.lastReceipt!==f.receipt||s.stock[f.product]>f.stock) f.changed=true
  }
  f.receipt=s.lastReceipt
  f.stock=s.stock[f.product]
  const delta=made-f.last
  f.last=made
  if(!observe) return
  if(f.pending) {
    if(!followupPending(s,f)) delete f.pending
    return
  }

  // A single trolley unloading is not a recovery. Require a clear run at the end of the window.
  f.after+=delta
  f.elapsed++
  const recent=s.problemHistory
  const blocked=recent?.rows.some(row=>row[0]===f.id&&row.at(-1)===recent.tick)
  f.clear=blocked?0:f.clear+1
  if(f.elapsed<f.span) return
  if(f.changed) return finishFollowup(s,f,'changed')
  if(f.before===null) return finishFollowup(s,f,'short')
  const {ranked}=productionDiagnosis(s)
  if(f.clear<6||ranked.some(r=>r.id===f.id)) return finishFollowup(s,f,'blocked')
  const gain=f.action!=='advert'&&f.after>f.before
  finishFollowup(s,f,gain?'gain':'quiet',ranked)
}

function observeIntervention(s,observe=true) {
  if(s.trial) return
  if(s.passageCheck) observePassageCheck(s)
  const second=problemSecond(s.time)
  let samples=followupSamples.get(s)
  if(samples?.second===second) return
  if(!samples) {
    samples={lots:new WeakMap()}
    followupSamples.set(s,samples)
  }
  samples.second=second
  if(observe) {
    if(s.job) samplePacking(s,samples.lots,s.job,second)
    for(const l of s.lines) if(l.remaining) samplePacking(s,samples.lots,l,second)
  }
  const f=s.problemFollowup
  if(f&&f.second<second) {
    f.second=second
    advanceFollowup(s,f,observe)
  }
}

// Refresh only the evidence. Navigation, previews and purchases stay in the remedy list.
const followupResults={
  gain:'Mehr verpackt',blocked:'Engpass besteht weiter',quiet:'Kein klarer Zuwachs',
  changed:'Nachfrage oder Lieferung geändert. Kein Vergleich.',order:'Los beendet oder gewechselt. Kein Vergleich.',
  short:'Für einen Vergleich fehlen frühere Messwerte.'
}
function problemFollowup(s,ranked) {
  const f=s.problemFollowup
  if(!f) return ''
  const pending=!f.result&&followupPending(s,f)
  const name=(f.line?'Linie '+f.line:'Stammwerk')+' · '+followupName(f)
  const status=followupResults[f.result]||pending||'Durchsatz messen'
  let evidence=''
  if(!f.result) {
    const label=f.id.startsWith('stock:')?'Vorrat':'Teile im Puffer'
    evidence=label+' · '+f.queue+' → '+followupQueue(s,f)
    if(!pending) {
      const current=(ranked||productionDiagnosis(s).ranked).find(r=>r.id===f.id)
      evidence+=' · Betroffene Personen · '+(current?.workers.size||0)
    }
  } else if(f.elapsed===f.span&&!f.changed) {
    const old=f.before===null?'':followupRate(f,f.before)+' → '
    evidence=(f.loaded?'Verladen':'Verpackt')+' · Stück pro Monat · '+old+followupRate(f,f.after)+' · Messdauer '+f.span+' s'
  }
  if(pending&&f.until>s.time) evidence+=' · noch '+Math.ceil(motionSeconds(f.until-s.time))+' s'
  else if(pending&&f.action==='exhaust') evidence=s.fumes+' % · noch '+Math.ceil(motionSeconds((s.month+1)*MONTH-s.time))+' s'
  const progress=f.result||pending?'':'<progress aria-label="Durchsatz messen" value="'+f.elapsed+
    '" max="'+f.span+'"></progress> '+f.elapsed+' / '+f.span+' s'
  const next=f.result&&(ranked||productionDiagnosis(s).ranked).find(r=>r.id!==f.id&&r.level==='fault')
  const remark=witnessRemark(s,f)
  return '<section class="intervention '+(f.result||'')+'"><b>'+name+'</b><div>'+status+'</div>'+
    (evidence?'<small>'+evidence+'</small>':'')+progress+(remark?'<p>'+remark+'</p>':'')+
    (next?'<small>Nächster Engpass · '+followupName(next)+'</small>':'')+'</section>'
}

// Keep a remark stable while the player weighs the options. Vary it on the next incident.
function problemAdvice(s,r,choice) {
  if(!r||s.problemFollowup?.id===r.id||r.age<3&&!r.repeats&&r.level!=='risk') return ''
  const variant=(s.month+r.repeats)%2
  let line
  if(r.demand?.orders.length>1&&r.demand.staffed===1) {
    line='Aufträge haben wir mehrere. Die Maschine hat trotzdem nur einen Montagmorgen.'
  } else if(r.kind==='delivery'&&r.cover!=null&&r.incoming?.left>r.cover) {
    line='Der Vorrat geht vor der Lieferung in Feierabend. Prüfen Sie den Fahrplan.'
  } else if(r.kind==='overload') {
    line=choice==='assign'&&!variant?'Die fehlenden zwei Hände stehen schon auf der Lohnliste. Nur am falschen Platz.':
      variant?'Für die eine Person am Packtisch habe ich zwei weitere Arme beantragt. Eine Aushilfe käme früher.':
      'Am Packtisch soll jemand gleichzeitig falten und stapeln. Ich würde die zweite Stelle ausschreiben.'
  } else if(r.stage==='pack'&&r.kind==='busy'&&!finishingLine(s)) {
    line=variant?'Noch eine Presse? Dann brauchen wir bald Hausnummern für die Schlange am Packtisch.':
      'Der Packtisch gibt den Takt vor. Sagen wir es den Pressen, bevor sie den Gang füllen.'
  } else if(r.kind==='delivery'&&r.incoming?.left>0&&r.incoming.source==='Lieferant'&&!r.stock) {
    line=variant?'Die Lücke bis zur Lieferung wäre noch frei für die Betriebsfeier. Fragen Sie vorher nach dem Lkw.':
      'Die Lieferung ist unterwegs. Eine zweite Bestellung macht den ersten Lkw nicht schneller.'
  } else if(r.kind==='wear') {
    line=variant&&!r.target?.operation&&!isFinisher(r.target?.type)?'Die Presse hätte gern einen Wartungstermin. Sonst legt sie ihn selbst fest.':
      'Ich hätte noch Platz im Kalender. Für die Wartung. Der Ausfall hat nicht angefragt.'
  } else if(r.stage==='cart'&&r.kind==='road'||r.kind==='traffic') {
    line=variant?'Den Durchgang freihalten wäre günstiger als eine zweite Schlange.':
      'Ich würde den Weg freimachen. Für das Warten brauchen wir hier keine Fachkräfte.'
  }
  return line?'„'+line+'“':''
}
