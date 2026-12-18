const assert=require('node:assert/strict')
const test=require('node:test')
const model=require('./model.cjs')
const check=(src,expected)=>assert.deepEqual([...model(src)],expected)

const chairRace=`
  let s=startShift()
  const id=siteFor(plantAt(s,5)).product
  const report=(month,qty,other)=>({month,main:{[id]:qty},branches:{},local:{[id]:other},
    outside:{},sources:{[id]:{5:other}}})
  s.month=2
  s.time=MONTH*2
  s.volumes=[report(2,46,50),report(1,48,45),report(0,44,40)]
`

test('only the third close wins, preserving both the rival and all three dated scores after a takeover',()=>{
  check(chairRace+`
    s.money=100000
    tradeShares(s,plantAt(s,5),51)
    const gap=marketLeadMonth(s,id,2).gap
    const product=marketLeadProduct(s)
    recordSales(s,id,6,5)
    checkMarketLead(s)
    const before=marketLeadScore(s,id)
    s=deserialize(serialize(s))
    s.time=3*MONTH
    s.month=3
    updateVolumes(s)
    checkMarketLead(s)
    const proof=s.achievements.marketLead
    for(let i=4;i<=16;i++) {s.month=i;s.time=i*MONTH;updateVolumes(s);checkMarketLead(s)}
    s=deserialize(serialize(s))
    restoreMarketLead(s,()=>{throw Error('valid lead')})
    ;[gap,product===id,before,proof.month,proof.qty,proof.units,proof.rival===siteFor(plantAt(s,5)).name,
      proof.races.map(r=>r.gap).join(),marketLeadScore(s,id),s.achievements.marketLead.month]
  `,[-4,true,'2 / 3',2,52,50,true,'4,3,2','3 / 3',2])
})

test('ties, empty, missing or incomplete months and product switches break the streak',()=>{
  check(chairRace+`
    const results=[]
    for(const entry of [report(1,45,45),report(1,0,0),null,{...report(1,48,45),incomplete:true},
      {...report(1,0,1),main:{0:200}}]) {
      s.volumes=[report(2,52,50),entry,report(0,44,40)].filter(Boolean)
      s.month=3
      s.time=3*MONTH
      checkMarketLead(s)
      results.push(marketLeadCount(s,id))
    }
    s.volumes=[report(2,52,50),report(1,48,45),report(0,44,40)]
    s.guideTarget={key:'marketLead',product:0}
    checkMarketLead(s)
    results.push(!!s.achievements?.marketLead,marketLeadProduct(s))
    results
  `,[1,1,1,1,1,false,0])
})

test('commercial groups and sales estimates are frozen, never the sum of unrelated rivals',()=>{
  check(chairRace+`
    const m=s.volumes[0]
    m.sources[id]={4:20,5:30}
    m.outside[id]=60
    const read=()=>marketLeadMonth(s,id,2).units
    const separate=read()
    m.owners={4:5}
    const group=read()
    s=deserialize(serialize(s))
    s.money=100000
    tradeShares(s,plantAt(s,5),51)
    const frozen=read()
    s.volumes[0].outside[id]=109
    const outside=read()
    delete s.volumes[0].sources
    s.volumes[0].outside={}
    ;[separate,group,frozen,outside,read()]
  `,[30,50,50,63,50])
})

test('six majorities, two half shares and a branch do not suffice. The title survives a change of stakes',()=>{
  check(`
    let s=startShift()
    s.money=100000
    for(let id=1;id<=8;id++) tradeShares(s,plantAt(s,id),id<=6?51:50)
    s.network.branches=[{id:100,owned:true,shares:100,product:0}]
    checkMagnate(s)
    const before=magnateScore(s)
    delete s.network.branches
    chooseAmbition(s,'reserve')
    const p=plantAt(s,7)
    tradeShares(s,p,-10)
    p.ask=8000
    plantAt(s,8).ask=100000
    const cash=s.money,q=majorityQuote(s)
    tradeShares(s,p,11)
    tradeShares(s,p,5)
    s=deserialize(serialize(s))
    const result=s.achievements.magnate
    const original=result.holdings.at(-1)
    restoreMarketLead(s,()=>{throw Error('valid title')})
    // Model a loss of control on a later save. Normal stock trading locks the controlling stake.
    const firm=plantAt(s,1)
    firm.shares=50
    firm.owned=false
    checkSiteLedger(s)
    s=deserialize(serialize(s))
    const retained=magnateScore(s)
    tradeShares(s,plantAt(s,1),1)
    checkMagnate(s)
    let invalid=false
    s.achievements.magnate.holdings.at(-1).site=1
    restoreMarketLead(s,()=>{invalid=true})
    ;[before,q.site,q.cost,q.free===bankAmount(cash-q.cost-q.reserve),
      result.holdings.length,result.decisive.site,original.shares,
      !!s.achievements.chapter5,!!s.achievements.chapter1,s.ambition,retained,magnateScore(s),s.editions.pages.filter(e=>e.kind==='magnate').length,invalid]
  `,['6 / 7',7,880,true,7,7,51,true,false,undefined,'7 / 7','7 / 7',1,true])
})

test('the first market headline can belong to a different product from the player’s goal',()=>{
  check(chairRace+`
    let editions=0
    globalThis.printCareerFeature=(s,e)=>{
      s.editions.pages.push({kind:e.key,product:e.product})
      editions++
    }
    s.month=3
    s.time=MONTH*3
    s.volumes[0].main[id]=52
    s.guideTarget={key:'marketLead',product:0}
    checkMarketLead(s)
    checkMarketLead(s)
    ;[editions,s.editions.pages.at(-1).product===id,s.guideTarget.product,!!s.achievements?.marketLead]
  `,[1,true,0,false])
})

test('both chapter five widgets and their switches explain the numbers in seven languages',()=>{
  const results=model(`
    compileMessages()
    const translations=[]
    for(const code of Object.keys(languageNames)) {
      setLanguage(code)
      const labels=['Marktführer werden','Drei Monate in Folge Platz 1','✓ Platz 1','Zwischenstand',
        'Bis zur Mehrheit','+11 %-Punkte','Welche Werke zählen?','Welche Verkäufe zählen?',
        dialogHelp.get('raceMonth'),dialogHelp.get('raceProduct')]
      if(labels.some(text=>!tr(text)||code!=='de'&&tr(text)===text)) throw Error(code)
      translations.push(tr('Bei gleichem Absatz der Konkurrenz brauchst du diesen Monat noch 5 Stück.'))
    }
    new Set(translations).size
  `,['i18n','lang-action-help','lang-windows','lang-market-lead'])
  assert.equal(results,7)
})
