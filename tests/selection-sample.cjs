'use strict'

const model=require('./model.cjs')

// Exercise the real monthly accounts, market, incidents and editorial desks. The fixture supplies
// working capital and a finished lot at scheduled intervals instead of running millions of animation frames.
module.exports=function sample() {
  return JSON.parse(model(`
    const totals={months:0,episodes:0,extras:0,interruptions:0,echoes:0,remarks:0,briefs:0,stale:0,
      repeatedBylines:0,witnessRepeats:0,repeatedColumns:0,repeatedStories:0,repeatMonths:{},eras:[],profiles:[]}
    const eras=new Set(),heard=new Set(),columns=new Set(),stories=new Set()
    function run(product,seed) {
      let s=startShift(undefined,product,seed)
      s.money=1000000
      s.purchase=null
      s.stock[s.product]=96
      const used=new Map(),published=new Set(),filed=new Set()
      function record(type,key) {
        const previous=used.get(type+key)
        if(previous!==undefined) {
          const prior=totals.repeatMonths[type]??Infinity
          totals.repeatMonths[type]=Math.min(prior,s.month-previous)
        }
        used.set(type+key,s.month)
      }
      const log=visits=>visits.map(n=>n.id).join('/')
      const start=totals.interruptions
      let opened=-Infinity
      for(let m=1;m<=900;m++) {
        if(s.incident) respondToIncident(s)
        if(s.strike) bargain(s,'meal')
        if(m===24||m===48) tradeShares(s,plantAt(s,m/24),51)
        if(m===11) learn(s,1)
        if(m%18===4) serveDinner(s,Math.floor(m/18)%staffDinners.length)
        if(m%80===61) disaster(s,'Lieferengpass')
        if(m%79===37) disaster(s,'Wirtschaftskrise')

        // Sustained jams and overdue jobs should not produce a monthly rerun of the same punchline.
        s.cart.stopped=m%33<4
        s.hours=m%45<4?10:8
        if(m%24===0&&s.job) {
          s.delivered=s.job.qty
          dispatch(s)
        }
        if(!s.job&&m%24===3) selectOrder(s,s.contracts[s.product])
        s.time=m*MONTH
        monthEnd(s)
        if(s.lost) throw Error('sampling company closed')
        totals.months++
        eras.add(Math.floor(year(s)/10)*10)
        const n=s.news[0],prev=s.news[1]
        if(n.column) {
          if(published.has(n.column.id)) totals.repeatedColumns++
          const rule=deskStories.get(n.column.id)
          if(rule.after&&!s.news.some(old=>old.month===n.column.source&&old.column?.id===rule.after)) totals.stale++
          columns.add(n.column.id)
          published.add(n.column.id)
        }
        if(n.extra) {
          totals.extras++
          // Upper bound at normal speed with an idle desktop and automatic delivery enabled.
          if(m-opened>=paperInterval) {
            totals.interruptions++
            record('extra',0)
            opened=m
          }
        }
        if(prev.author?.serial===n.author?.serial) {
          totals.repeatedBylines++
          if(typeof n.local==='string') totals.witnessRepeats++
        }
        record('joke',n.humor.slice(n.author.name.length))
        record('advert',n.ad)
        for(const text of [n.headline,n.lead,...n.stories]) {
          if(text&&s.messages.some(a=>a.text===text&&a.level!=='info')) totals.echoes++
        }
        for(let i=0;i<3;i++) {
          const prior=s.hilde?.history?.[0]
          greetHilde(s,'next')
          const now=s.hilde.history[0]
          if(!now||prior===now) break
          const line=hildeLines.get(now.id)
          const item=hildeLive(s,now,hildeOptions(s))
          if(!item) totals.stale++
          if(now.brief) {totals.briefs++;continue}
          totals.remarks++
          heard.add(now.id)
          record('hilde',now.id)
          if(item?.rank<75) record('ordinary',now.id)
        }
        if(m%120===0) {
          const before=log(s.hilde.history)
          s=deserialize(serialize(s))
          if(log(s.hilde.history)!==before) throw Error('lost diary')
        }
      }
      for(const entry of s.chronicle||[]) {
        if(filed.has(entry.id)) totals.repeatedStories++
        filed.add(entry.id)
        totals.episodes++
        stories.add(entry.id)
        if(!entry.end&&taleOutcome(s,entry)) totals.stale++
      }
      totals.profiles.push([product,seed,totals.interruptions-start])
    }
    for(const [product,seed] of [[0,1729],[1,1830],[9,4212],[16,3913]]) run(product,seed)
    totals.eras=[...eras]
    totals.observed={remarks:heard.size,columns:columns.size,stories:stories.size}
    JSON.stringify(totals)
  `))
}
if(require.main===module) console.log(JSON.stringify(module.exports(),null,2))
