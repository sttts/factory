const run=require('./model.cjs')

// Let the cross-category inventory read the same dictionary as the running game.
module.exports=()=>run(`
  [...hildeLines.values()].map(line=>({
    id:line.id,category:'hilde',speaker:'Hilde Band',trigger:line.topic,
    era:'all',route:'reception → '+line.panel,lines:[Object.values(messages.get(hildeText(line)))]
  }))
`,['i18n','lang-action-help','lang-satire','lang-hilde'])
