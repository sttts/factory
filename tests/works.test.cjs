const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('every manufacturing neighbour has a physical station per required tool and room for every machine',()=>{
  const result=model(`
    const sizes=[]
    for(const site of sites.slice(4)) {
      const {x,y,w,d,rows,stations}=worksPlan(site)
      const types=stations.map(t=>t.type)
      if(types.join()!==plantTools(site.product).join()) throw Error(site.name)
      for(const a of stations) {
        if(a.x<x||a.x+a.w>x+w||a.y<y||a.y+a.d>y+(rows?d:8)) throw Error('bounds '+a.type)
        if(a.input>=a.index||a.count<=0) throw Error('prerequisite '+a.type)
        for(const b of stations.slice(a.index+1)) {
          if(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.d&&a.y+a.d>b.y) throw Error('collision '+b.type)
        }
      }
      sizes.push(stations.length)
    }
    ;[...sizes,worksSize(sites[4]),worksSize(sites[7]),worksSize(sites[12])]
  `,['works'])
  assert.deepEqual([...result],[1,2,4,7,4,4,2,2,11,'10 × 8 Felder','10 × 20 Felder','10 × 24 Felder'])
})

test('supplier lines and branch bays leave room for both roads and both expansions',()=>{
  const sizes=model(`
    const sizes=[]
    for(const [id,site] of [...sites.entries(),[100,branchSpec(100,12)]]) {
      if(!id) continue
      const {x,y,w,d,stations}=worksPlan(site)
      if(id<4||id===100) sizes.push(stations.length)
      const [a,b]=worksOrigin(id)
      const bays=[extraBay(site,1),extraBay(site,2)]
      if(d) bays.push([x,y,w,d])
      for(const [i,[u,v,width,depth]] of bays.entries()) {
        if(a+u<19&&a+u+width>16||b+v<18&&b+v+depth>15) throw Error('road '+id)
        for(const [l,t,r,h] of bays.slice(i+1)) {
          if(u<l+r-1e-8&&u+width>l+1e-8&&v<t+h-1e-8&&v+depth>t+1e-8) throw Error('overlap '+id)
        }
      }
      if(worksSize(site,1)===worksSize(site,2)) throw Error('size '+id)
    }
    sizes
  `,['works'])
  assert.deepEqual([...sizes],[2,2,3,7])
})

test('two steel blanks feed different machines, survive a majority purchase and block final assembly independently',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7),site=sites[7]
    s.money=90000
    advanceNetwork(s,1.5)
    const stock=p.stock[site.material]
    const before=JSON.stringify(p.shop)
    const blanks=p.shop.tools[0].stock
    tradeShares(s,p,51)
    const kept=JSON.stringify(p.shop)===before
    const paid=s.money
    p.shop.tools[3].paused=true
    runWorkshop(s,p,site,9)
    const copy=deserialize(serialize(s)),q=plantAt(copy,7)
    const held=q.shop.tools.map(t=>t.stock).join()
    const blocked=q.owned&&!q.finished&&!q.shop.assembly&&q.shop.tools[3].paused
    q.shop.tools[3].paused=false
    runWorkshop(copy,q,site,1.5)
    const motor=q.shop.tools[3].stock
    runWorkshop(copy,q,site,1.5)
    ;[blanks,kept,blocked,held,motor,q.finished,q.started,q.shop.tools.every(t=>!t.stock),
      copy.money===paid,q.stock[site.material]===stock]
  `)
  assert.deepEqual([...result],[2,true,true,'1,0,1,0,0,1,1',1,1,false,true,true,true])
})

test('whole-company purchase retains finished inventory and partially assembled goods',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7),site=sites[7]
    s.money=90000
    advanceNetwork(s,11.25)
    const assembly=p.shop.assembly
    const parts=p.shop.tools
    bidForPlant(s,p.id,p.ask)
    answerOffer(s,p)
    const first=p.finished
    const cash=s.money
    runWorkshop(s,p,site,.75)
    ;[p.owned,parts===p.shop.tools,assembly,first,p.finished,p.produced,s.money===cash]
  `)
  assert.deepEqual([...result],[true,true,.5,1,2,1,true])
})

test('only actual output counts towards independent sales, market share and the monthly result',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7)
    const cash=s.money
    p.stock[12]=1
    advanceNetwork(s,12)
    const made=p.finished
    s.month++
    advanceNetwork(s,step)
    ;[made,p.finished,p.output,p.produced,p.profit===outsideResult(s,p,1),
      s.volumes[0].local[12],cash===s.money]
  `)
  assert.deepEqual([...result],[1,0,1,1,true,1,true])
})

test('legacy paid batches resume without new charges and duplicate stock is rejected',()=>{
  const result=model(`
    const s=startShift(),p=plantAt(s,7)
    Object.assign(p,{owned:true,started:true,work:.5})
    const copy=deserialize(serialize(s)),q=plantAt(copy,7)
    if(q.shop.tools[1].progress!==1) throw Error('missing work after loading')
    runWorkshop(copy,q,sites[7],.75)
    const partial=q.shop.tools[2].progress
    const invalid=structuredClone(copy)
    plantAt(invalid,7).shop.tools[0].stock++
    let rejected=false
    try { deserialize(serialize(invalid)) } catch { rejected=true }
    runWorkshop(copy,q,sites[7],2.25)
    ;[partial,rejected,q.finished,q.stock[12]===p.stock[12],s.money===copy.money]
  `)
  assert.deepEqual([...result],[.5,true,1,true,true])
})
