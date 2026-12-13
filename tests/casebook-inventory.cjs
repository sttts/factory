'use strict'

const model=require('./model.cjs')

module.exports=()=>Array.from(model(`
  const records=[]
  for(const [office,rules] of Object.entries(observationRules)) for(const [id,[route,predicate]] of Object.entries(rules)) {
    const speaker=agencyStaff[office]||mayorName(startShift())
    const era=id==='strict'?'2000+':['pump','rest','filter','jacket'].includes(id)?'1980+':office==='Wasserbehörde'?'1970+':'1950+'
    records.push({id:'inspection.'+id,category:'authority',speaker,trigger:office+' · '+String(predicate).split('=>').slice(1).join('=>'),
      era,route,lines:[Object.values(messages.get(caseCopy[id]))]})
  }
  records
`,['i18n','lang-casebook']))
