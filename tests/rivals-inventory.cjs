'use strict'

const model=require('./model.cjs')

// Include the actual player question and the named host's answer, in display order.
module.exports=()=>Array.from(model(`
  const staff={
    buy:'Purchasing',urgent:'Purchasing',saved:'Purchasing',late:'Purchasing',goods:'Purchasing',order:'Purchasing',
    sell:'Sales',blocked:'Sales',pact:'Sales',materials:'Sales',snub:'Reception'
  }
  const desks=['counter','denied','transfer','ally','competitor']
  Array.from(rivalLines,([id,lines])=>{
    const trigger=id.slice(0,-1)
    const role=staff[trigger]||(desks.includes(trigger)?'Negotiating partner':'Director')
    return {id:'rival.'+id,category:'rival',speaker:'Visitor and '+role,era:'1950+',
      trigger:trigger+(voicesByStyle.includes(trigger)?' · '+directorStyles[+id.at(-1)].label:''),
      route:'region → plant → '+(trigger==='snub'?'appointment denied':'visit → '+role),
      lines:lines.map(line=>Object.values(messages.get(line)))}
  })
`,['i18n','lang-action-help','lang-rival-talk']))
