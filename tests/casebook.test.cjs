'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')
const inventory=require('./casebook-inventory.cjs')

test('each field note requires visible evidence and has an actionable destination',()=>{
  const rows=inventory()
  assert.equal(rows.length,80)
  for(const row of rows) assert.equal(row.lines[0].length,7)
  const missed=model(`
    function flip(s,id) {
      const m=s.mayor=newMayor(),[a,b]=s.presses,w=s.workers[0],u=s.water,v=u.last
      const add=(type,x=4,y=5)=>s.objects.push(footprint(type,x,y,0))
      const fence=n=>{for(let i=0;i<n;i++) add('fence',5+i,9)}
      const vent=()=>{add('fan',1,2);add('duct',1,1);add('stack',2,1)}
      const yearAt=y=>s.month=releaseMonth(y)
      const pump=()=>{yearAt(1982);v.pumped=8;u.well=true;u.level=10}
      const cough=()=>{
        s.air={[cell(3,3)]:[coughLevel,0]}
        w.onDuty=true
        w.agent={x:3,y:3,dx:0,dy:0,frac:0}
      }
      switch(id) {
      case 'lane': fence(1);break
      case 'stub': fence(1);break
      case 'gap': fence(2);break
      case 'guard': fence(3);break
      case 'crossing': s.closeCalls=1;break
      case 'shift': s.hours=10;break
      case 'training': s.drill={kind:'induction'};break
      case 'aid': w.firstAid=true;break
      case 'cabinet': add('kit');break
      case 'medic': w.firstAid=true;break
      case 'fire': s.incident={kind:'Feuer'};break
      case 'brigade': s.brigade=true;break
      case 'safecrew': s.workers.forEach(w=>w.induction=true);break
      case 'sick': w.sick=1;break
      case 'wear': a.health=20;break
      case 'wear2': b.health=20;break
      case 'emptybase': a.removed=true;break
      case 'scrap': a.scrap=3;break
      case 'matched': a.health=95;break
      case 'service': a.service=1;break
      case 'manual': b.auto=false;break
      case 'cycles': a.speed=1.2;break
      case 'skew': a.made=12;break
      case 'packing': s.boxes=2;break
      case 'claim': s.job.complaint=true;break
      case 'supplier': s.vendor=s.embargo=2;break
      case 'lot': s.network.clients.X={contract:{}};break
      case 'batch': add('buffer');break
      case 'honest': s.taxes.push({hidden:0});break
      case 'firstyear': s.taxes.push({hidden:0});break
      case 'omit': s.taxes.push({hidden:1});break
      case 'repeat': s.taxes.push({hidden:2},{hidden:1});break
      case 'future': s.declaration=85;break
      case 'arrears': s.taxes.push({hidden:3});break
      case 'bill': s.lastAudit={authority:'Finanzamt',fault:'x'};break
      case 'loss': s.expenses=40;break
      case 'receivables': s.accounts.push({amount:20});break
      case 'loan': s.debt=100;break
      case 'reserves': s.money=-20;break
      case 'dividend': s.listing={since:0};break
      case 'smog': s.fumes=35;break
      case 'clear': s.fumes=32;vent();break
      case 'heat': s.heat=54;break
      case 'hood': add('fan');break
      case 'stack': add('stack');break
      case 'duct': add('duct');break
      case 'breeze': vent();break
      case 'filter': yearAt(1982);v.smoke=10;break
      case 'captured': v.filtered=v.smoke=5;break
      case 'cough': cough();break
      case 'plants': s.heat=25;a.speed=1.2;break
      case 'fresh': s.heat=1;break
      case 'murky': v.dirt=40;break
      case 'pump': pump();break
      case 'rest': pump();u.well=false;break
      case 'half': v.treated=4;v.volume=9;break
      case 'treated': v.treated=v.volume=6;break
      case 'raw': v.volume=12;break
      case 'supply': v.city=8;break
      case 'mixed': v.city=5;v.pumped=8;break
      case 'low': u.pollution=62;break
      case 'jacket': yearAt(1981);v.pumped=4;break
      case 'strict': yearAt(2001);v.dirt=17;break
      case 'harbour': u.dock=true;break
      case 'gift': m.action='gift';break
      case 'brigadeGift': m.action='donate';break
      case 'feed': m.action='shelter';break
      case 'caught': m.action='caught';m.remaining=9;break
      case 'trust': m.remaining=7;m.action='donate';break
      case 'appeal': m.appeal={opened:0,answer:0};break
      case 'pledge': m.appeal={answer:12};break
      case 'refuse': m.appeal={answer:-1};break
      case 'school': m.schoolUntil=12;break
      case 'warm': m.favor=85;break
      case 'cold': m.favor=10;break
      case 'successor': m.successor=true;break
      case 'extension': m.shelterLevel=1;break
      case 'aidOrders': m.giving={donate:s.month};break
      case 'deadline': s.checks.push({authority:'Gewerbeaufsicht',answered:true,due:2});break
      case 'openHouse': m.met=0;break
      }
    }
    const missed=[]
    for(const [office,rules] of Object.entries(observationRules)) for(const id of Object.keys(rules)) {
      const s=startShift()
      if(office==='Wasserbehörde') {
        if(observations(s,office).length) throw Error('Authority before 1970')
        s.month=releaseMonth(1971)
      }
      const before=observations(s,office).includes(id)
      flip(s,id)
      if(before===observations(s,office).includes(id)) missed.push(id)
    }
    missed
  `)
  assert.deepEqual([...missed],[])
})

test('a promised repair survives a reload, is rechecked and closes at its own deadline',()=>{
  const data=model(`
    const s=startShift()
    s.mayor={...newMayor(),favor:90}
    audit(s,'Gewerbeaufsicht')
    const headline=frontPageAlert(s)[1]
    acceptInspection(s)
    const saved=deserialize(serialize(s))
    const e=saved.inspectionLedger[0]
    for(let i=0;i<3;i++) addBuilding(saved,footprint('fence',6+i,9,0))
    const solved=!pendingInspection(saved)&&!frontPageAlert(saved)[0]
    saved.month=e.due
    factoryMonth(saved,0)
    const result=deserialize(serialize(saved))
    ;[headline.endsWith(dateAt(3)+'.'),solved,e.answered,e.due,result.inspectionLedger[0].outcome]
  `)
  assert.deepEqual([...data],[true,true,true,3,'repaired'])
})

test('no prior knowledge of tax fraud or private favours reaches the public press',()=>{
  const data=model(`
    const s=startShift(),story={}
    s.taxes=[{year:1949,hidden:12,declared:0}]
    s.mayor={...newMayor(),action:'bribe',met:0}
    s.month=1
    townStory(s,story)
    const before=[frontPageAlert(s)[0],!!story.town,observations(s,'Rathaus').includes('caught')]
    s.mayor.action='caught'
    townStory(s,story)
    audit(s,'Finanzamt')
    const e=s.inspectionLedger[0]
    ;[...before,!!story.town,frontPageAlert(s)[0],e.note,e.cost,e.outcome,s.taxes[0].hidden]
  `)
  assert.deepEqual([...data],['',false,false,true,'Finanzamt','omit',24,'paid',0])
})

test('the record retains a previous fine without inventing notices in legacy games',()=>{
  const data=model(`
    const s=deserialize(serialize(startShift()))
    const fresh=s.inspectionLedger===undefined
    audit(s,'Gewerbeaufsicht')
    s.month=s.checks[0].due
    factoryMonth(s,0)
    audit(s,'Gewerbeaufsicht')
    const [next,old]=s.inspectionLedger
    const values=[fresh,old.outcome,old.cost===inspectionFine,next.outcome]
    for(const invalid of [{authority:'constructor'},{note:'omit'},{due:s.month-1},{outcome:'paid'}]) {
      const bad=structuredClone(s)
      Object.assign(bad.inspectionLedger[0],invalid)
      try {deserialize(serialize(bad));values.push(false)} catch {values.push(true)}
    }
    values
  `)
  assert.deepEqual([...data],[true,'fine',true,'open',true,true,true,true])
})
