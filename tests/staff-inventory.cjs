'use strict'

const model=require('./model.cjs')

// Inventory the actual signed letters and exchanges. Private reactions and mood variants don't count.
module.exports=()=>Array.from(model(`
  const variants=line=>Object.values(messages.get(line))
  const applications=previousTrades.map((trade,i)=>({
    id:'staff.application.'+i, category:'application', speaker:'Applicant · '+trade, trigger:'monthly mail or vacancy',
    era:'1950+',route:'crew → hire → askApplicant → worker',
    lines:['letter','how','why'].map(key=>variants(asides[key+i]))
  }))
  const catalog={
    production:'jam press door cans jammed missing',
    pay:'suggestion quit loyal wages raise money union shares payday overhead slides expansion',
    conditions:'overtime smoke fumes heat safety seat stool',
    breaks:'sausage yolk laundry thinSoup eggs linen lateLunch meal '+smallTalk.join(' '),
    customers:'win deadline driver pride noTime coldPlate gateLetter plateSaved',
    district:'crisis lab train'
  }
  const conversations=Object.keys(breakTopics).concat(smallTalk).map(key=>{
    const rule=scriptRules.get(key)
    const trigger=rule?.followUp?'After '+rule.followUp.join(' / '):breakTopics[key]?.toString()||'ordinary break'
    const section=rule?.section||(Object.hasOwn(payWitnesses,key)&&'pay')||Object.keys(catalog).find(k=>catalog[k].split(' ').includes(key))
    const era=['win','deadline'].includes(key)?'1950–1951':rule?.era||'1950+'
    return {id:'staff.talk.'+key,category:'conversation',speaker:rule?.roles||'Two coworkers',
      section,trigger,era,route:'recordTalk → live speech bubbles',
      lines:shopScenes.get(key).map(variants)}
  })
  applications.concat(conversations)
`,['i18n','lang-action-help','lang-satire','lang-talk']))
