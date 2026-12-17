const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const files=['economy','cash-book','settlements','bank','finance','catalog','investment','company','wealth','casebook','water','rail','dialogues','chronicles','newsdesk','talk','network','district-roll','management','traffic','holdings','rivals','insiders','land','exchange','board','rival-talk','visits','mayor','lottery','technology','patents','lines','logistics','lift','transfers','recipes','production','finishing','outlook','diagnostics','exhaust','navigation','layout','remodel','trials','services','climate','feedback','safety','achievements','career','chapters','memories','editions','retrofit','retrofit-forecast','simulation','save','sprites/people','draw','trees','orders','standing','business','constraints','remedies','floor-advice','interventions','briefing','guidance','hilde-lines','hilde','brand-copy','brands','brand-ui']
// Long campaigns and forecasts opt into unattended trading and servicing explicitly.
function automatedShift(...args) {
  const s=startShift(...args)
  s.autoBuy=s.autoOrder=true
  for(const p of s.presses) p.auto=true
  return s
}

module.exports=function run(code,extra=[]) {
  const source=files.concat(extra).map(file=>fs.readFileSync(path.resolve(__dirname,'../game/'+file+'.js'),'utf8')).join('\n')
  return vm.runInNewContext(source+'\n'+automatedShift+'\n{\n'+code+'\n}',{console,structuredClone})
}
