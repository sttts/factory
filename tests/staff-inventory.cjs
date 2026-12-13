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
  const conversations=Object.keys(breakTopics).concat(smallTalk).map(key=>({
    id:'staff.talk.'+key, category:'conversation',speaker:'Two coworkers',
    trigger:breakTopics[key]?.toString()||'ordinary break',era:'1950+',route:'recordTalk → listen → chats',
    lines:shopScenes.get(key).map(variants)
  }))
  applications.concat(conversations)
`,['i18n','lang-action-help','lang-satire','lang-talk']))
