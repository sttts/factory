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
  const conversations=Object.keys(breakTopics).concat(smallTalk).map(key=>{
    const rule=scriptRules.get(key)
    const trigger=rule?.followUp?'After '+rule.followUp.join(' / '):breakTopics[key]?.toString()||'ordinary break'
    return {id:'staff.talk.'+key,category:'conversation',speaker:rule?.roles||'Two coworkers',
      section:rule?.section,trigger,era:rule?.era||'1950+',route:'recordTalk → listen → chats',
      lines:shopScenes.get(key).map(variants)}
  })
  applications.concat(conversations)
`,['i18n','lang-action-help','lang-satire','lang-talk']))
