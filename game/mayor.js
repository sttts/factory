'use strict'

// The mayor knows the director personally. Customers judge the whole firm.
const townDesk=[23.5,-1.7,1.9]
const localOffices=['Gewerbeaufsicht','Umweltamt','Wasserbehörde']
const recoveryMonths=12
const civicActions={
  gift:{name:'Pralinen',cost:12,favor:7,reputation:0},
  donate:{name:'Feuerwehrspende',cost:40,favor:5,reputation:3},
  bribe:{name:'Bestechung',cost:50,favor:28,reputation:0}
}
function newMayor() {
  return {favor:50,remaining:0,met:-1,action:null,fault:-1}
}
function changeFavor(s,amount) {
  const mayor=s.mayor??=newMayor()
  mayor.favor=Math.max(0,Math.min(100,mayor.favor+amount))
}

// Seasonal swings do not consume the random stream used for production and incidents.
function mayorMood(s) {
  const favor=s.mayor?.favor??50
  const swing=Math.round(8*Math.sin(s.month*1.7)+4*Math.sin(s.month*.39))
  const mood=Math.max(0,Math.min(100,favor+swing-(s.strike?10:0)-(s.incident?6:0)))
  const standing=mood>=70?1:mood<30?-1:0
  return {mood,standing,deadline:2+standing,build:2-standing}
}
function mayorTerms(s) {
  const scandals=s.visits?.scandals||0
  return {risk:Math.min(90,35+10*scandals),fine:300+100*scandals}
}
function nextAudience(mayor) {
  return mayor?.met>=0?mayor.met+3:0
}
function canMeetMayor(s,action) {
  const mayor=s.mayor
  if(s.lost||!Object.hasOwn(civicActions,action)||s.money<civicActions[action].cost) return false
  if(s.month<nextAudience(mayor)) return false
  return !mayor?.remaining||action==='donate'
}
function meetMayor(s,action) {
  if(!canMeetMayor(s,action)) return false
  const mayor=s.mayor??=newMayor()
  const offer=civicActions[action]
  mayor.met=s.month
  mayor.action=action
  delete mayor.fine
  book(s,-offer.cost,offer.name+' · Rathaus','capital',townDesk)

  // A public scandal also reaches the shareholders at the next quarterly vote.
  if(action==='bribe') {
    const {fine,risk}=mayorTerms(s)
    if(random(s)*100<risk) {
      mayor.action='caught'
      mayor.fine=fine
      mayor.favor=0
      mayor.remaining=recoveryMonths
      recordScandal(s,Math.ceil(s.network.reputation*.9))
      book(s,-fine,'Geldstrafe · Rathaus','capital',townDesk)
      announce(s,'Rathaus · Bestechung aufgeflogen · '+mark(fine),'warning','mayor')
      return true
    }
  }
  changeFavor(s,offer.favor)
  changeReputation(s,offer.reputation)
  announce(s,'Rathaus · '+(action==='bribe'?'Unter vier Augen':offer.name)+' · '+mark(offer.cost),'info','mayor')
  return true
}

// An inspection sets its deadline before the finding changes the mayor's opinion.
function civicFault(s,penalty) {
  changeFavor(s,-penalty)
  s.mayor.fault=s.month
}
function mayorMonth(s) {
  const mayor=s.mayor
  if(!mayor?.remaining||mayor.met===s.month||mayor.fault===s.month) return
  const faults=problems(s)
  if(s.checks.some(c=>faults[c.authority])) return
  mayor.remaining--
  changeFavor(s,2)
  changeReputation(s,1)
  if(!mayor.remaining) announce(s,'Rathaus · Bewährungszeit beendet','success','mayor')
}

// Archive the story with the issue. Later donations cannot erase an old scandal.
function townStory(s,issue) {
  const m=s.mayor
  if(!m||m.met!==s.month-1) return
  if(m.action==='caught') {
    issue.extra=true
    issue.town='Umschlag im Rathaus sorgt für Aufsehen. Der Bürgermeister bestreitet, je einen Briefschlitz besessen zu haben.'
  } else if(m.action==='donate') {
    issue.town='Die Feuerwehr bedankt sich für die Spende. Zum ersten Mal reicht der Schlauch bis zum Brand.'
  }
}
function validateMayor(s,fail) {
  const m=s.mayor
  if(m===undefined) return
  const date=n=>Number.isSafeInteger(n)&&n>=-1&&n<=s.month
  if(!m||!Number.isInteger(m.favor)||m.favor<0||m.favor>100||!date(m.met)||!date(m.fault)||
     !Number.isInteger(m.remaining)||m.remaining<0||m.remaining>recoveryMonths) fail()
  if(m.met===-1?m.action!==null:m.action!=='caught'&&!Object.hasOwn(civicActions,m.action)) fail()
  if((m.remaining||m.action==='caught')&&!s.visits?.scandals) fail()
  if(m.action==='caught'&&(!Number.isSafeInteger(m.fine)||m.fine<=0)) fail()
  if(m.remaining&&m.action!=='caught'&&m.action!=='donate') fail()
}
