'use strict'

// The floor and office already know who is present and what their hands are doing.
// Collect candidates from those draw passes only, without scanning the workforce.
const visualRoles={
  reception:[
    ['carriage',null,1950,1979],
    ['carbon',s=>!!s.job,1950,1989],
    ['facsimile',s=>!!s.job,1980,2004],
    ['mouse-cord',null,1990],
    ['sticky',s=>s.applicants.length>0,1980],
    ['in-tray',s=>s.applicants.length>=2],
    ['stamp-pad',s=>!!s.job],
    ['clip-chain',s=>!!s.research],
    ['calendar',s=>s.checks.length>0],
    ['bills',s=>s.money<0]
  ],
  director:[
    ['empty-purse',s=>s.money<0],
    ['ink',null,1950,1999],
    ['adding-tape',s=>s.debt>0],
    ['keys',(s,tier)=>tier>=6],
    ['tie',(s,tier)=>tier>=3],
    ['pocket-watch',s=>s.hours>8],
    ['red-graph',s=>s.crisis>0],
    ['loop',(s,tier)=>tier>=11]
  ],
  care:[['spanners'],['oiler']],
  wipe:[['mirror'],['feather']],
  read:[['broadsheet'],['crossword'],['origami']],
  doze:[['alarm'],['pillow']],
  notes:[['compass'],['scroll']],
  break:[
    ['sugar'],['sandwich'],['apple'],['flask'],['spoon'],['pretzel'],
    ['teabag'],['seconds',s=>s.dinner?.month===s.month]
  ],
  smoke:[['match'],['smoke-ring']],
  dispatch:[
    ['map',null,1950,2004],
    ['carbon-copy',s=>!!s.job],
    ['barcode',s=>s.delivered>0,1990],
    ['string',s=>s.delivered>0],
    ['sundial',s=>!!s.job&&!s.delivered],
    ['manifest',s=>!!s.job]
  ],
  inspector:[
    ['eyeglass'],['tape'],['pencil'],
    ['glove',s=>s.presses.some(p=>!p.removed&&machineGrime(p)>.3)],
    ['abacus',s=>s.lastAudit.authority==='Finanzamt',1950,1979]
  ]
}

function availableVisual(s,[,condition,first=1950,last=Infinity],tier) {
  const y=year(s)
  return y>=first&&y<=last&&(!condition||condition(s,tier))
}

// A real-time director's clock belongs to this play session alone. A pause,
// background tab, redraw or screenshot cannot advance it or change the game.
const visualSessions=new WeakMap()
let visualFrame
function beginVisuals(s) {
  let v=visualSessions.get(s)
  if(!v) {
    v={time:0,last:s.time,next:2,recent:new Map(),random:randomStream(613+s.month)}
    visualSessions.set(s,v)
  }

  // A blur can land between a tick and its paint. Consume that tick without moving the actor.
  const tempo=hasControl?speed:0
  const elapsed=motionSeconds(s.time-v.last)
  v.last=s.time
  if(elapsed>0&&tempo) v.time+=Math.min(.25,elapsed/tempo)
  const blocked=s.lost||s.incident||s.strike||s.remodel||s.visit||floorPlan||building||activeGroup||
    s.briefings?.current||camera.scale<.52||s.nextWork>s.time
  if(blocked||v.active&&v.time>=v.active.end) {
    v.active=null
    v.next=v.time+(blocked?1.5:6+v.random()*6)
  }
  v.candidate=null
  v.seen=false
  visualFrame=!blocked&&(v.active||tempo&&v.time>=v.next)?v:null
}

function endVisuals() {
  const v=visualFrame
  visualFrame=null
  if(!v) return
  if(v.active) {
    // Movement, a completed job, walking off screen and an empty station
    // all interrupt the sequence instead of leaving a disembodied prop.
    if(!v.seen) {
      v.active=null
      v.next=v.time+2.5
    }
    return
  }
  const choice=v.candidate
  if(!choice) {
    v.next=v.time+1
    return
  }
  v.active=choice
  v.previous=choice.actor
  choice.start=v.time
  choice.end=v.time+(choice.role==='smoke'?2.4:3.3+v.random()*.6)
  v.recent.set(choice.entry[0],v.time)
}

function visualFor(s,actor,role,x,y,z=0,tier) {
  const v=visualFrame
  if(!v||!visualRoles[role]) return
  const a=v.active
  if(a&&(a.actor!==actor||a.role!==role||!availableVisual(s,a.entry,tier))) return
  const [u,h]=iso(x,y,z)
  const left=camera.x+u*camera.scale,top=camera.y+(h-40)*camera.scale
  if(left<20||left>camera.width-20||top<20||top>camera.height-20) return
  if(a) {
    v.seen=true
    return visualMotion(a.entry[0],(v.time-a.start)/(a.end-a.start))
  }

  // A short inspection gets first refusal. The same worker and recently seen
  // business cannot crowd out a less familiar reaction across the hall.
  const bias=(role==='inspector'?2:0)-(v.previous===actor ? .5 : 0)
  for(const entry of visualRoles[role]) {
    const since=v.time-(v.recent.get(entry[0])??-Infinity)
    if(since<95||!availableVisual(s,entry,tier)) continue
    const score=bias+v.random()+(since===Infinity ? .4 : 0)
    if(!v.candidate||score>v.candidate.score) v.candidate={actor,role,entry,score}
  }
}

function visualMotion(id,time) {
  const ramp=(a,b)=>{
    const x=Math.min(1,Math.max(0,(time-a)/(b-a)))
    return x*x*(3-2*x)
  }
  const show=ramp(0,.15)-ramp(.86,1)
  const wind=ramp(.12,.37)-ramp(.38,.57)
  const snap=ramp(.34,.44)-ramp(.47,.67)
  const hold=ramp(.33,.56)-ramp(.73,.92)
  const nod=ramp(.48,.62)-ramp(.69,.85)
  const bounce=Math.sin(Math.PI*ramp(.36,.79))
  const tilt=.17*wind-.31*snap+.18*nod
  return {id,time,ramp,show,wind,snap,hold,nod,bounce,tilt}
}

// These hosts use the same anchored human figure as ordinary shop staff.
function visualHost(s,actor,role,x,y,face,pose,variant) {
  const cue=visualFor(s,actor,role,x,y)
  person(8,x,y,motionTime(s),face,pose,0,0,0,variant,shopEra(s),null,false,false,clearAir,false,false,cue)
}
