const run=require('./model.cjs')

module.exports=()=>run(`
  const translations=key=>Object.values(messages.get(key))
  const models=[...modelCards.values()].map(c=>({
    id:'brand.'+c.id,category:'brand',speaker:c.maker,trigger:'product '+c.product,
    era:String(c.launch),route:'market → catalog → paper',
    lines:[c.maker,c.founder,c.model,c.ad,c.review].map(translations)
  }))
  const cases=[...buyerNotes.values()].map(n=>({
    id:'customer.'+n.id,category:'customer',speaker:'order.name',trigger:n.kind+' · product '+n.product,
    era:String(({wolfFleet:1974,wolfMirror:1983,williWrap:1978})[n.id]||research[n.product][1]),
    route:'product → order → clients',lines:[translations(n.text)]
  }))
  ;[...models,...cases]
`,['i18n','lang-action-help','lang-satire','lang-plants','lang-district','lang-brands'])
