const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const files=['economy','cash-book','settlements','bank','finance','catalog','investment','company','wealth','casebook','water','rail','advert-copy','dialogues','chronicles','newsdesk','brief-news','talk','motor-pool','fleet','network','district-roll','management','traffic','holdings','rivals','insiders','land','exchange','board','rival-talk','visits','mayor','lottery','technology','patents','lines','logistics','lift','transfers','recipes','production','line-control','finishing','outlook','diagnostics','exhaust','navigation','layout','remodel','trials','services','climate','feedback','safety','achievements','career','chapters','site-ledger','market-lead','packing-buffer','memories','editions','retrofit','retrofit-forecast','simulation','save','sprites/people','draw','trees','orders','standing','business','flow-time','line-metrics','transport-log','constraints','remedies','floor-advice','interventions','briefing','guidance','hilde-lines','hilde','brand-copy','brands','brand-ui']
// Long campaigns and forecasts opt into unattended trading and servicing explicitly.
function automatedShift(...args) {
  const s=startShift(...args)
  s.autoBuy=s.autoOrder=true
  for(const drive of serviceDrives(s)) drive.auto=true
  return s
}

// Timed historical scenarios start with the pre-policy threshold of four.
// Only explicitly named owners use this fixture. New games and new lines keep full loads.
function legacyPickup(owner) {
  delete owner.collection
}

// Recreate the original corner detour by moving the rotated bench back against the doorway.
function cornerDetour(s) {
  arrangeWorkshop(s,2)
  const plan=newRemodel(s)
  const issue=editRemodel(plan,{kind:'move',target:plan.draft.fittings[1],x:6,y:4})
  const quote=reviewRemodel(plan)
  if(issue||quote.issue) throw Error(issue||quote.issue)
  applyRemodel(s,plan.draft,quote,false)
}

// A dedicated crew for scenarios that measure parallel machines at full staffing.
function hireLineCrew(s) {
  for(const job of lineJobs) {
    Object.assign(s.applicants[0],{job,trait:0})
    if(!hire(s,0)) throw Error('Could not hire '+job)
  }
}

module.exports=function run(code,extra=[]) {
  const source=files.concat(extra).map(file=>fs.readFileSync(path.resolve(__dirname,'../game/'+file+'.js'),'utf8')).join('\n')

  // Keep the 930-month catalogue campaign in its own realm without proxying every simulation tick.
  const context=vm.createContext(vm.constants?.DONT_CONTEXTIFY)
  Object.assign(context,{console,structuredClone})
  return vm.runInContext(source+'\n'+hireLineCrew+'\n'+automatedShift+'\n'+legacyPickup+'\n'+cornerDetour+'\n{\n'+code+'\n}',context)
}

module.exports.cornerDetour=cornerDetour
