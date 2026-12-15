'use strict'

// A reporting category refines a posting without changing tax, cash-flow or site accounting.
const cashKinds={
  sale:['sale','Verkaufserlöse'],dividend:['sale','Dividenden'],
  material:['expense','Rohstoffe und Zukauf'],parts:['expense','Vorfertigung'],
  payroll:['expense','Personal'],energy:['expense','Energie und Unterhalt'],
  service:['expense','Wartung und Umbau'],freight:['expense','Transport'],
  lab:['expense','Forschung und Patente'],water:['expense','Wasser und Umwelt'],
  works:['expense','Weitere Werke'],interest:['expense','Zinsen und Gebühren'],
  fine:['expense','Strafen'],expense:['expense','Sonstiger Betrieb'],
  investment:['capital','Investitionen'],disposal:['capital','Anlagenverkäufe'],
  loan:['loan','Kreditaufnahme'],repayment:['capital','Tilgung'],
  shares:['capital','Beteiligungen'],equity:['capital','Eigenkapital'],
  tax:['capital','Steuern'],capital:['capital','Sonstige Zahlungen']
}
const cashDay=s=>s.month*MONTH+Math.max(0,Math.min(MONTH-1,Math.floor(s.time)-s.month*MONTH))
const statementStart=(month,span)=>month-(month+10)%span

// Keep the current calendar year and two prior years. Store a label only once per month,
// and one sum per active day so a partial period can be compared on the same calendar day.
function postCashItem(s,kind,reason,delta) {
  if(!delta) return
  const {months}=s.cashBook??={since:cashDay(s),legacy:true,months:[]}
  if(months[0]?.month!==s.month) {
    months.unshift({month:s.month,items:[]})
    const oldest=statementStart(s.month,12)-24
    while(months.at(-1).month<oldest) months.pop()
  }
  const items=months[0].items
  const lot=reason.match(/ × (\d+)$/)
  const label=lot?reason.slice(0,lot.index):reason
  const units=lot?Number(lot[1]):kind==='parts'?1:0
  let item=items.find(i=>i.kind===kind&&i.label===label)
  if(!item) items.push(item={kind,label,days:[]})
  const day=cashDay(s)
  let entry=item.days.at(-1)
  if(entry?.[0]!==day) item.days.push(entry=[day,0,0,0])
  entry[1]+=delta
  entry[2]++
  entry[3]+=units
}

function validateCashBook(s,fail) {
  // The old ten-line view does not identify capital movements and may have lost earlier payments.
  if(s.cashBook===undefined) return
  const book=s.cashBook
  if(!book||!Number.isSafeInteger(book.since)||book.since<0||book.since>cashDay(s)||
     book.legacy!==undefined&&book.legacy!==true||!Array.isArray(book.months)||book.months.length>36) fail()
  let month=s.month+1
  for(const sheet of book.months) {
    if(!Number.isSafeInteger(sheet?.month)||sheet.month<0||sheet.month>=month||!Array.isArray(sheet.items)) fail()
    month=sheet.month
    for(const item of sheet.items) {
      if(!item||typeof item.kind!=='string'||!Object.hasOwn(cashKinds,item.kind)||typeof item.label!=='string'||
         !Array.isArray(item.days)||!item.days.length||item.days.length>MONTH) fail()
      let last=month*MONTH-1
      for(const row of item.days) {
        if(!Array.isArray(row)||row.length!==4||!row.every(Number.isSafeInteger)||
           row[0]<=last||row[0]<book.since||row[0]>=MONTH*(month+1)||row[0]>cashDay(s)||row[2]<1||row[3]<0) fail()
        last=row[0]
      }
    }
  }
}

function statementRange(s,span,selected) {
  const {since,legacy}=s.cashBook||{since:cashDay(s),legacy:true}
  const earliest=Math.max(Math.floor(since/MONTH),statementStart(s.month,12)-24)
  const first=statementStart(earliest,span),current=statementStart(s.month,span)
  const start=Math.max(first,Math.min(current,statementStart(selected??s.month,span)))
  const from=Math.max(since,start*MONTH),end=Math.min(cashDay(s)+1,(start+span)*MONTH)
  const previous=(start-span)*MONTH
  const compare=previous>=earliest*MONTH&&previous>=since+(legacy?1:0)
  return {span,first,current,start,from,end,previous,compare,partial:!!legacy&&start*MONTH<=since}
}

function cashStatement(s,span=3,selected) {
  return cashTotals(s,statementRange(s,span,selected))
}

function cashTotals(s,range) {
  const {from,end,previous,compare}=range
  const groups=new Map()
  for(const sheet of s.cashBook?.months||[]) {
    if(sheet.month*MONTH>=end) continue
    if((sheet.month+1)*MONTH<=(compare?previous:from)) break
    for(const {kind,label,days} of sheet.items) {
      let sum=0,before=0,count=0,units=0
      for(const [day,value,n,qty] of days) {
        if(day>=from&&day<end) {
          sum+=value
          count+=n
          units+=qty
        } else if(compare&&day>=previous&&day<previous+end-from) before+=value
      }
      if(!count&&!before) continue
      if(!groups.has(kind)) groups.set(kind,{kind,sum:0,before:0,items:new Map()})
      const g=groups.get(kind)
      g.sum+=sum
      g.before+=before
      if(!count) continue
      if(!g.items.has(label)) g.items.set(label,{label,sum:0,count:0,units:0})
      const item=g.items.get(label)
      item.sum+=sum
      item.count+=count
      item.units+=units
    }
  }

  // Distinguish paid operating receipts and bills from purchases of assets and borrowing.
  const sorted=[...groups.values()].sort((a,b)=>Math.abs(b.sum)-Math.abs(a.sum))
  const receipts=[],costs=[],other=[]
  let operating=0,net=0
  for(const g of sorted) {
    const type=cashKinds[g.kind][0]
    net+=g.sum
    if(type==='sale'||type==='expense') {
      operating+=g.sum
      if(type==='sale') receipts.push(g)
      else costs.push(g)
    } else other.push(g)
  }
  return {range,receipts,costs,other,operating,net}
}
