'use strict'

const mandateModes=['Selbst entscheiden','Vorschläge','In Grenzen ausführen']
let deskUnit=0,deskRole='buying'
const managementSites=s=>[0,...allPlants(s).filter(p=>p.owned).map(p=>p.id)]
function managementLink(id=0) {
  return button('Geschäftsführung','manageSite:'+id)
}

function officerCard(s,role,index) {
  const [name,look,years,wage,story]=mandates[role][index]
  const current=s.management?.team[role]===index
  const portraitArt='<img class="manager" src="'+portrait(look,look)+'" alt="">'
  const title=name+' · '+years+' Jahre · '+mark(wage)+' / Monat'
  return '<div class="siteLine" style="border-color:'+(current?'#159f88':'#d99b42')+'">'+
    speech(portraitArt,title,story)+
    button(current?'Abberufen':'Einstellen','officer:'+role+'-'+(current?0:index))+'</div>'
}

function policyValue(key,value) {
  if(key==='stock') return value+' Stück'
  if(key==='lead') return value+' Monate'
  return key==='margin'?value+' %':mark(value)
}

function limitPanel(s,id) {
  const policy=managementPolicy(s,id)
  const settings=id===-1?s.management?.policy:s.management?.units[id]?.policy
  return '<div class="share-sheet"><b>'+(id===-1?'Konzernvorgaben':addresses[id].name)+'</b>'+
    Object.entries(policySteps).map(([key,steps])=>{
      const value=policy[key],n=steps.indexOf(value),arg=key+(id===-1?'-all':'')
      return '<div class="policy-line"><span>'+steps[0]+'</span>'+
        button('−','limitDown:'+arg,n<=1)+'<b>'+policyValue(key,value)+'</b>'+
        button('+','limitUp:'+arg,n===steps.length-1)+button('↺','limitReset:'+arg,!Object.hasOwn(settings||{},key))+'</div>'
    }).join('')+'</div>'
}

function proposalText(s,q) {
  const {action,product,qty,at,cost}=q
  const item=product===undefined?'':products[product][['buy','restock','raw'].includes(action)?'material':'name']
  const actionText=action==='service'?s.presses[at].name+' · '+countdown(deviceActive(s,'spares')?3.5:6)+' s':
    action==='expand'?'+'+qty+' / Monat · '+countdown(16)+' s':
    action==='hours'?qty+' h':qty?qty+' Stück':''
  const value=q.margin!=null?Math.floor(q.margin)+' %':cost?unitMark(cost):''
  const vendor=q.vendor==null?'':vendors[q.vendor]+' · '+unitMark(q.price)
  return [decisionLabels[action],item,actionText,vendor,value].filter(Boolean).join(' · ')
}

function executiveDecision(s,q) {
  if(!q) return ''
  const {action,id,role,issue}=q
  const buttons={fence:link('Arbeitsschutz','safety'),air:link('Hafen & Umwelt','water'),spares:button('Ersatzteillager','construct:spares')}
  const approve=buttons[action]||button('Einmal freigeben','authorize:'+decisionKey(q),q.cost>s.money)
  const rule=managementPolicy(s,id)
  const comparison=issue==='Preisgrenze'?unitMark(q.price)+' > '+unitMark(rule.price):
    issue==='Mindestmarge'?Math.floor(q.margin)+' % < '+rule.margin+' %':
    issue==='Monatsbudget'?unitMark(policyRemaining(s,id)):unitMark(s.money)
  const info=issue?row('<span class="loss">'+issue+'</span>',comparison):''
  const detail=action==='service'?'Wartung vor dem Ausfall.':action==='fence'?'Drei Zaunfelder trennen Menschen und Stapler.':
    action==='spares'?'Wartung · '+countdown(6)+' s → '+countdown(3.5)+' s':
    role==='production'?'Weniger Wartezeit am Engpass.':role==='sales'?'Lieferzusagen haben Vorrang.':
    role==='buying'?'Ohne Nachschub droht Stillstand.':q.why
  return '<div class="treeIntro"><b>'+addresses[id].name+' · '+mandates[role][0]+'</b>'+
    paragraph(proposalText(s,q))+info+'<small>'+[q.why,detail].filter((v,i,a)=>a.indexOf(v)===i).join(' · ')+'</small>'+
    group(approve,button('Vorgaben','manageLimits:'+id))+'</div>'
}

// Only a decision beyond a limit needs a separate alert. Ordinary activity goes into one report.
function executiveExceptions(s) {
  const list=[]
  if(!s.management) return list
  for(const [key,unit] of Object.entries(s.management.units)) {
    for(const role of Object.keys(unit.modes)) {
      if(unit.modes[role]!==2) continue
      const q=executiveProposal(s,+key,role)
      if(q?.issue&&!q.advice) list.push(q)
    }
  }
  return list
}

function executiveReport(s) {
  const blocked=executiveExceptions(s)
  const reports=s.management?.reports||[]
  return blocked.map(q=>executiveDecision(s,q)).join('')+
    (reports.length?reports.slice(0,20).map(r=>{
      const [person]=mandates[r.role][r.index]
      return '<div class="siteLine" style="border-color:#268a83"><b>'+addresses[r.id].name+' · '+person+'</b>'+
        row(dateAt(r.month),decisionLabels[r.action]+(r.qty?' · '+r.qty:''))+
        row(mandates[r.role][0],profitLabel(r.amount))+
        (r.why?'<small>'+r.why+' · '+r.count+' ×</small>':'')+'</div>'
    }).join(''):paragraph('Noch keine Entscheidungen.'))
}

function managementPanel(s,win) {
  const ids=managementSites(s)
  if(!ids.includes(deskUnit)) deskUnit=0
  const source=win?.decisionSource
  const back=source?.isConnected?titles[source.dataset.kind]:s.visit?'Geschäftsbesuch':''
  const tabs=(back?button('← '+back,'resumeDesk'):'')+group(...Object.entries(mandates).map(([role,[name]])=>button(name,'manageTab:'+role,role===deskRole)),
    button('Vorgaben','manageTab:limits',deskRole==='limits'),button('Werksbericht','manageTab:report',deskRole==='report'))
  if(deskRole==='report') return tabs+executiveReport(s)
  const select=group(...ids.map(id=>button(addresses[id].name,'manageSite:'+id,id===deskUnit)))
  const head=tabs+select
  if(deskRole==='limits') return head+limitPanel(s,deskUnit)+limitPanel(s,-1)
  const active=executive(s,deskRole)
  const mode=supervision(s,deskUnit,deskRole)
  const order=active?group(...mandateModes.map((label,i)=>button(label,'mandate:'+i,mode===i)))+
    executiveDecision(s,executiveProposal(s,deskUnit,deskRole)):''
  return head+order+row('Konzernvorgaben',mandates[deskRole][0])+
    officerCard(s,deskRole,1)+officerCard(s,deskRole,2)
}

function managementAction(s,command,arg,win) {
  switch(command) {
    case 'manageSite':
      if(!siteOwned(s,+arg)) return true
      deskUnit=+arg
      if(deskRole==='report') deskRole='buying'
      openPanel('management')
      break
    case 'manageLimits':
      deskRole='limits'
      deskUnit=+arg
      win.querySelector('.content').scrollTop=0
      break
    case 'manageTab':
      if(Object.hasOwn(mandates,arg)||['limits','report'].includes(arg)) deskRole=arg
      win.querySelector('.content').scrollTop=0
      break
    case 'officer': {
      const [role,index]=arg.split('-')
      appointExecutive(s,deskUnit,role,+index)
      break
    }
    case 'mandate':
      if(executive(s,deskRole)&&[0,1,2].includes(+arg)) {
        const unit=managementUnit(s,deskUnit)
        unit.modes[deskRole]=+arg
        if(deskRole==='buying'&&!+arg) delete unit.batch
      }
      break
    case 'limitReset':case 'limitDown':case 'limitUp': {
      const [key,scope]=arg.split('-')
      changeLimit(s,scope==='all'?-1:deskUnit,key,command==='limitReset'?0:command==='limitUp'?1:-1)
      break
    }
    case 'authorize': {
      const [role,key]=arg.split('-')
      const q=executiveProposal(s,+key,role)
      if(q&&decisionKey(q)===arg) executeProposal(s,q,true)
      break
    }
    default:return false
  }
  return true
}
