// Compare a single loading change with the unchanged workshop from the same save.
const run=require('./model.cjs')
for(const id of [0,1,9,16]) for(let layout=0;layout<3;layout++){
  run(`
    const s=automatedShift(null,${id},112350)
    arrangeWorkshop(s,${layout})
    const stamps=[],pack=careerPack
    careerPack=(shop,lot,w)=>{
      if(shop===s&&lot===dispatchLot(shop)&&lot.product===s.foundingProduct) stamps.push(s.time)
      pack(shop,lot,w)
    }
    for(let i=0;i<90*secondsPerDay/step&&!s.lost;i++) {
      if(s.incident)respondToIncident(s)
      tick(s,step/secondsPerDay)
    }
    const save=serialize(s)
    for(const mode of ['full','half']) {
      const shop=deserialize(save)
      const hits=stamps.slice()
      careerPack=(active,lot,w)=>{
        if(active===shop&&lot===dispatchLot(shop)&&lot.product===shop.foundingProduct) hits.push(shop.time)
        pack(active,lot,w)
      }
      if(mode==='half')changeControl(shop,null,'loads','half')
      for(let i=0;i<90*secondsPerDay/step&&!shop.lost;i++) {
        if(shop.incident) respondToIncident(shop)
        tick(shop,step/secondsPerDay)
      }
      const peak=days=>Math.max(0,...hits.map((t,i)=>hits.slice(0,i+1).filter(d=>d>t-days+1e-7).length))
      const ninety=peak(90)
      if((ninety>=100)!==careerDone(shop,'doubleOutput'))throw Error('Count mismatch')
      console.log(JSON.stringify([${id},${layout},mode,stamps.length,hits.length-stamps.length,peak(30),ninety,shop.achievements?.doubleOutput?.time,shop.time,!!shop.lost]))
    }`)
}
