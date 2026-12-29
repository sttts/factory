const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('a packer spots a real detour in the corner works and proposes the opposite door once',()=>{
  const results=model(`
    const records=[]
    for(const product of [0,1,9,16]) for(const layout of [0,1,2,'detour']) {
      const s=startShift(null,product,1)
      legacyPickup(s)
      if(layout==='detour') cornerDetour(s)
      else arrangeWorkshop(s,layout)
      if(packingShortcut(s)) throw Error('Reported before the first trolley trip')
      for(let i=0;i<34/step;i++) {
        tick(s,step/secondsPerDay)
        advanceBriefings(s)
        if(s.briefings.current?.phase==='knock') break
      }
      const t=briefingTopics(s).find(t=>t.shortcut)
      if(layout!=='detour') {
        if(t) throw Error('Suggested a door where it would not help')
        continue
      }

      // The exact site must be legal, affordable and no longer proposed once ordered.
      const v=s.briefings.current
      if(!t||v?.key!==t.key) throw Error(JSON.stringify({product,layout,v}))
      answerBriefing(s,'admit')
      answerBriefing(s,'advice')
      const p=newRemodel(s)
      editRemodel(p,t.shortcut)
      const quote=reviewRemodel(p)
      records.push([t.shortcut.y,quote.cost,orderRemodel(s,p),!!packingShortcut(s)].join())
      const follow=deserialize(serialize(s)).problemFollowup
      if(follow?.witness!==v.serial||follow.id!=='cart'||follow.action!=='door'||follow.result) throw Error('Wrong witness')
    }
    records
  `)
  assert.deepEqual([...results],Array(4).fill('6,25,true,false'))
})
