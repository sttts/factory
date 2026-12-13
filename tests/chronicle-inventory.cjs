'use strict'

const model=require('./model.cjs')

module.exports=()=>Array.from(model(`
  Array.from(factoryTales.values(),r=>({
    id:'diary.'+r.id,category:'story',speaker:r.section,trigger:r.id,era:r.id==='filter'?'1970+':'1950+',
    route:'office → archive → '+r.route,lines:diaryPages.get(r.id).map(line=>Object.values(messages.get(line)))
  }))
`,['i18n','lang-chronicles']))
