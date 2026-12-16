'use strict'

// The office follows the visible speaker. Reading the archive never restages a call.
const hildePoses=new WeakMap()
function hildeGesture(s) {
  if($('#win-reception')) return hildePoses.get(s)
  if(!officeCard.hidden&&officeCard.owner===s&&officeCard.dataset.subject!=='floor') return officeCard.pose
}
function hildePose(line) {
  if(['rivals.snub','staff.union'].includes(line.topic)) return 'chair'
  if(['rivals.ally','staff.visitor'].includes(line.topic)) return 'door'
  if(['phone','cover'].includes(line.face)) return line.face
  if(['worry','proud'].includes(line.face)) return 'file'
  return 'glasses'
}
function hildePortrait(face) {
  const tile=hildeFaces.indexOf(face)
  const position=n=>.5+n*49.5+'%'
  return '<span class="hilde-portrait" data-face="'+face+'" style="background-position:'+
    position(tile%3)+' '+position(Math.floor(tile/3))+'"></span>'
}

const hildeStatus={
  'orders.late':'Überfällig','staff.arrears':'Überfällig','cash.broken':'Überfällig',
  'rivals.snub':'Übernahme','rivals.ally':'Übernahme','rivals.majority':'Übernahme','public.audit':'Betriebsprüfung'
}
function receptionMessage(s,win={}) {
  const history=s.hilde?.history||[],index=win.hildeIndex||0
  const items=hildeOptions(s),note=history[index]
  const live=!index&&hildeLive(s,note,items),filed=win.hildeQuiet||index>0||!live
  const line=note&&!win.hildeQuiet&&(live||win.hildeReading)?hildeLines.get(note.id):null
  const copy='„'+(line?hildeText(line):officeDraw(quietOffice,s.network.district?.seed||0,s.month))+'“'
  win.hildeCurrent=line&&!filed?note:null
  hildePoses.set(s,line&&!filed?hildePose(line):null)

  // Keep the questions beside Hilde, independent of the length or date of her answer.
  const heading='<div class="hilde-heading">'+hildePortrait(line?.face||'listen')+
    '<div><strong>Hilde Band</strong><time>'+dateAt(s.month)+'</time><span>Deine Chefsekretärin</span></div>'+
    '<div class="hilde-questions">'+button('Was ist wichtig?','hilde:today')+
    button('Sonst noch etwas?','hilde:next',!line)+'</div></div>'

  // Keep each archived answer with its original figures and without a live action.
  const stamp=line&&filed?'<strong class="hilde-stamp"><span>Aus Hildes Kalender</span> · '+dateAt(note.month)+'</strong>':''
  const controls=[]
  if(line) {
    const subject=filed?note:live
    const status=note.brief&&(hildeStatus[line.topic]||titles[line.panel])
    const caption=[status,subject.subject,subject.detail].filter(Boolean).join(' · ')
    if(caption) controls.push('<div class="hilde-caption">'+caption+'</div>')
    if(!filed) {
      const [command,arg]=live.action.split(':')
      const target=command==='panel'?arg:command==='showApplicant'?'hire':command
      controls.push(button(command==='locateTool'?live.subject:titles[target],'hilde:go'))
      if(hildeAnswers(line.topic)) controls.push(button('Sagen Sie, ich bin bei der Bank.','hilde:excuse'))
      if(hildeAnswers(line.topic)||line.topic==='cash.excused')
        controls.push(button('Bis Monatsende gleiche ich aus.','hilde:promise'))
    }
  }

  const archive=history.length>1||history.length&&!line?
    '<div class="hilde-pages">'+button('← Frühere Notiz','hilde:older',!!line&&index===history.length-1)+
    button('→ Neuere Notiz','hilde:newer',!index)+'</div>':''
  const goal=nextGuideGoal(s)
  const target=link('★ '+goal.title+(goal.score?' · '+goal.score:''),'career')
  return '<section class="hilde-note">'+heading+'<div class="hilde-speech">'+stamp+paragraph(copy)+
    (controls.length?'<div class="hilde-actions">'+controls.join('')+'</div>':'')+'</div>'+archive+group(target)+'</section>'
}

// Revalidate after deliveries, staff changes or a takeover between paint and click.
function hildeAction(s,win,action) {
  const history=s.hilde?.history||[]
  if(action==='older'||action==='newer') {
    const index=win.hildeReading||win.hildeCurrent?win.hildeIndex||0:-1
    win.hildeReading=true
    win.hildeIndex=Math.max(0,Math.min(history.length-1,index+(action==='older'?1:-1)))
    win.hildeQuiet=false
    return
  }
  if(action==='go') {
    const note=win.hildeCurrent
    if(!note||history[0]!==note) return
    const item=hildeLive(s,note,hildeOptions(s))
    if(!item) return
    const [command,id]=item.action.split(':')
    if(command==='plant') {
      switchWorks(s,Number(id))
      visitSite(Number(id))
    } else {
      act(win,item.action)
      if(item.topic.key==='orders.invoice') {
        const receipt=document.querySelector('#win-account [data-receipt="'+s.accounts.findIndex(a=>String(a.since)===item.ref)+'"]')
        if(receipt) {
          const fold=receipt.closest('details')
          if(fold) fold.open=true
          receipt.classList.add('hilde-receipt')
          receipt.scrollIntoView({block:'center',inline:'nearest'})
        }
      }
    }
    return
  }
  if(action==='today'||action==='next') {
    const before=history[0]
    greetHilde(s,action)
    win.hildeQuiet=action==='next'&&before===history[0]
    win.hildeIndex=0
    win.hildeReading=false
  } else if(win.hildeCurrent&&win.hildeCurrent===history[0]) hildeAnswer(s,action)
}
