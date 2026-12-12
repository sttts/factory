const test=require('node:test')
const assert=require('node:assert/strict')
const model=require('./model.cjs')

test('all product, component and research graphs are acyclic and dated consistently',()=>{
  const issues=model(`
    const errors=[]
    function graph(name,ids,edges,date) {
      const active=new Set(),done=new Set()
      function visit(id) {
        if(done.has(id)) return
        if(active.has(id)) return errors.push(name+' cycle at '+id)
        active.add(id)
        for(const dependency of edges(id)) {
          if(!ids.includes(dependency)) errors.push(name+' missing '+id+' -> '+dependency)
          else {
            if(date(dependency)>date(id)) errors.push(name+' unavailable '+id+' -> '+dependency)
            visit(dependency)
          }
        }
        active.delete(id)
        done.add(id)
      }
      ids.forEach(visit)
    }
    graph('research',[...techniques.keys()],requirements,i=>techniques[i][1])
    graph('components',[...products.keys()],i=>ingredients[i],i=>research[i][1])
    graph('machines',Object.keys(departments),type=>departments[type].slice(5),type=>techniques[departments[type][2]][1])
    for(const [id,p] of products.entries()) {
      if(p.skill!==id||techniques[productTech(id)]!==research[id]) errors.push('wrong recipe '+id)
      if(new Set(ingredients[id]).size!==ingredients[id].length) errors.push('one component claimed twice by '+p.name)
      for(const type of toolChains[id]) {
        const tech=departments[type][2]
        if(!buildables[type]||techniques[tech][1]>research[id][1]) errors.push(p.name+' needs '+type)
      }
      for(const source of ingredients[id]) {
        if(!downstream[source].includes(id)) errors.push('missing downstream '+source+' -> '+id)
      }
    }
    errors
  `)
  assert.deepEqual([...issues],[])
})

test('process IDs 9 through 18 do not unlock products with the same number or vice versa',()=>{
  const values=model(`
    const goods=startShift(),processes=startShift()
    const ids=products.map((p,id)=>productTech(id))
    const upgrades=techniques.map((t,id)=>id).filter(id=>techProduct(id)===null)
    goods.skills=[...products.keys()]
    processes.network.upgrades=upgrades
    const g=deserialize(serialize(goods)),p=deserialize(serialize(processes))
    ;[products.length,new Set([...ids,...upgrades]).size,techniques.length,upgrades.join(','),
      ids.every((id,i)=>techProduct(id)===i&&hasTech(g,id)&&hasTech(p,id)===(i===0)),
      upgrades.every(id=>!hasTech(g,id)&&hasTech(p,id)),requirements(productTech(35)).includes(railTech)]
  `)
  assert.deepEqual([...values],[62,72,72,'9,10,11,12,13,14,15,16,17,18',true,true,true])
})

test('every ship requires a dock at the assembly line, even with ample materials and cash',()=>{
  const blocked=model(`
    const tests=[]
    for(const [id,p] of products.entries()) {
      if(p.sector!=='sea') continue
      const s=startShift()
      s.money=100000
      s.skills.push(...new Set([14,id]))
      s.job=s.purchase=null
      s.stock[id]=24
      selectOrder(s,marketLot(s,id))
      for(let i=0;i<60*20;i++) tick(s)
      const waiting=s.stock[id]===24&&s.presses.every(p=>p.made===0&&p.state==='Baudock fehlt')
      if(waiting&&buildDock(s)&&processReady(s,s.presses[0],true)) tests.push(id)
    }
    tests
  `)
  assert.deepEqual([...blocked],[14,32,44,59])
})

test('one company can fund research, manufacture and sell all 62 products from the initial 200 M',()=>{
  const values=model(`
    const s=startShift(),sold=new Set()
    buildDoor(s,6)
    let month=-1

    // Keep an operating reserve and invest only actual cash earned in this campaign.
    function invest() {
      if(s.embargo===s.vendor) s.vendor=(s.vendor+1)%3
      if(s.money>650&&!count(s,'fan')) {
        for(const [type,x,y] of [['fan',1,2],['duct',1,1],['stack',2,1]]) addBuilding(s,footprint(type,x,y,0))
      }
      if(s.money>350&&!protection(s)) {
        for(const o of layout(s,'fence',[5,9],[7,9]).cells) addBuilding(s,o)
      }
      if(s.money>3000&&!hasDock(s)) buildDock(s)
      if(s.research) return
      const tech=techniques.findIndex(([,,cost],id)=>s.money>cost*2+450&&!techIssue(s,id))
      if(tech>0) learn(s,tech)
    }

    // Try each new product once. Between launches, take the best affordable contract.
    function nextContract() {
      let best=s.contracts[0],score=-Infinity,launch=false
      for(const id of s.skills) {
        if(products[id].sector==='sea'&&!hasDock(s)) continue
        const fresh=!sold.has(id)
        if(launch&&!fresh) continue
        const order=s.contracts[id],c=orderCost(s,order)
        if(c.materials>s.money-180) continue
        const value=c.net/c.months
        if(fresh&&!launch||value>score) {best=order;score=value;launch=fresh}
      }
      selectOrder(s,best)
    }

    // The final technology appears in 2025 and takes another twelve months to research.
    while(!s.lost&&s.month<930&&sold.size<products.length) {
      const deliveries=s.deliveries
      tick(s)
      if(s.deliveries>deliveries&&s.lastBill?.income>0) sold.add(s.product)
      if(month!==s.month) {
        month=s.month
        invest()
      }
      if(!s.job) nextContract()
    }
    const copy=deserialize(serialize(s))
    ;[s.lost,s.money>200,copy.skills.length,copy.network.upgrades.length,hasDock(copy),
      products.filter((p,id)=>!sold.has(id)).map(p=>p.name).join(', ')]
  `)
  assert.deepEqual([...values],[false,true,62,10,true,''])
})
