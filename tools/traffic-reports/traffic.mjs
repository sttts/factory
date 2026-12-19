// Cloudflare started proxying this site during this hour. Suppress incomplete comparisons.
const firstHour=Date.UTC(2026,11,18,9)
const hour=3600000, day=24*hour, week=7*day
const berlin=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',hourCycle:'h23'})
const numbers=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
const dateLabel=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric'})
const dashboard='https://dash.cloudflare.com/?to=/:account/playftd.com/analytics/traffic'
const pad=n=>String(n).padStart(2,'0')
const berlinHour=t=>berlin.formatToParts(t).find(part=>part.type==='hour').value
const timeLabel=t=>berlinHour(t)+':'+pad(new Date(t).getUTCMinutes())
const fmt=n=>numbers.format(n)

// Project clock times into Berlin calendar days. Week boundaries need independent UTC offsets.
function offset(t) {
  return ((Number(berlinHour(t))-new Date(t).getUTCHours()+24)%24)*hour
}
function asUTC(wallTime) {
  return wallTime-offset(wallTime-offset(wallTime))
}
export function calendar(t) {
  const local=new Date(t+offset(t))
  const monday=Math.floor(+local/day)*day-(local.getUTCDay()+6)%7*day
  return {
    monday,from:asUTC(monday-week),until:asUTC(monday),previous:asUTC(monday-2*week),
    due:local.getUTCDay()===1 && local.getUTCHours()>=8
  }
}

// Count successful homepage responses, including revalidation. Avoid logging individual visitors.
const pages="clientRequestPath = '/' AND edgeResponseStatus IN (200, 304)"
const scope="requestSource = 'eyeball' AND clientRequestHttpHost IN ('playftd.com','www.playftd.com')"
const halfHours=`SELECT intDiv(toUnixTimestamp(timestamp),1800)*1800 AS bin, COUNT(*) AS pages
  FROM events.httpRequests WHERE timestamp >= $start AND timestamp < $end
  AND ${scope} AND ${pages} GROUP BY bin ORDER BY bin LIMIT 400`
const hourly=`SELECT toUnixTimestamp(toStartOfHour(timestamp)) AS bin, COUNT(*) AS hits,
  SUM(edgeResponseBytes) AS bytes, countIf(edgeResponseStatus >= 500) AS errors,
  countIf(${pages}) AS pages FROM events.httpRequests
  WHERE timestamp >= $start AND timestamp < $end AND ${scope}
  GROUP BY bin ORDER BY bin LIMIT 350`

async function query(env,sql,start,end) {
  const params={start:new Date(start).toISOString(),end:new Date(end).toISOString()}
  const result=await env.TRAFFIC.query({query:sql,params})
  if(!Array.isArray(result.data)) throw new Error('Invalid traffic summary')
  return result.data
}

// Compare with the same Berlin half-hour on the previous seven days, including quiet days.
export async function alert(env,now) {
  const slot=hour/2, end=Math.floor(now/slot)*slot, start=end-slot
  const rows=await query(env,halfHours,end-8*day,end)
  const counts=new Map(rows.map(r=>[Number(r.bin)*1000,Number(r.pages)]))
  const current=counts.get(start)||0
  if(current<30) return
  const samples=[]
  for(let i=1;i<=7;i++) {
    const at=asUTC(start+offset(start)-i*day)
    if(at>=firstHour) samples.push(counts.get(at)||0)
  }

  // While history builds up, compare with the preceding four hours.
  let baseline='gleiche Uhrzeit an den Vortagen'
  if(!samples.length) {
    baseline='vorherige halbe Stunden, bis zu vier Stunden zurück'
    for(let i=1;i<=8 && start-i*slot>=firstHour;i++) samples.push(counts.get(start-i*slot)||0)
  }
  const average=samples.reduce((a,b)=>a+b,0)/Math.max(1,samples.length)
  if(current<5*average) return
  const comparison=samples.length ? 'Durchschnitt '+fmt(average)+' ('+baseline+').' : 'Für einen Vergleich fehlen noch frühere Messwerte.'
  return {
    subject:'Factory · '+fmt(current)+' Startseitenabrufe in 30 Minuten',
    text:[dateLabel.format(start)+' · '+timeLabel(start)+'–'+timeLabel(end)+' Uhr (Berlin)',
      '',fmt(current)+' Startseitenabrufe auf playftd.com.',comparison,
      average ? 'Das entspricht dem '+fmt(current/average)+'-fachen Wert.' : '',
      '','Eine weitere Warnung kommt frühestens in einer Stunde.',dashboard].join('\n')
  }
}

function bytes(value) {
  return value>=1e9 ? fmt(value/1e9)+' GB' : fmt(value/1e6)+' MB'
}
function totals(rows) {
  const sum={hits:0,pages:0,bytes:0,errors:0}
  for(const row of rows) for(const key of Object.keys(sum)) sum[key]+=Number(row[key])
  return sum
}

// Build a readable plain-text version as well as a compact email with a daily bar chart.
export async function report(env,now,first=false) {
  const cal=calendar(now)
  const until=first?now:cal.until
  const from=first?Math.max(firstHour,now-week):cal.from
  const compare=!first && cal.previous>=firstHour
  const rows=await query(env,hourly,compare?cal.previous:from,until)
  const recent=rows.filter(r=>r.bin*1000>=from)
  const current=totals(recent), prior=totals(rows.filter(r=>r.bin*1000<from))
  const title=first?'Erster Verkehrsbericht':'Wochenbericht'
  const period=dateLabel.format(Math.max(firstHour,from))+(first?' ab '+timeLabel(from)+' Uhr':'')+
    ' – '+dateLabel.format(until-1)+(first?' um '+timeLabel(until)+' Uhr':'')
  const metrics=[['Startseitenabrufe','pages'],['HTTP-Anfragen','hits'],['Datenvolumen','bytes'],['Serverfehler (5xx)','errors']].map(([label,key])=>{
    const value=key==='bytes'?bytes(current[key]):fmt(current[key])
    const diff=current[key]-prior[key]
    const change=!compare?'':prior[key]?(diff>0?'+':'')+fmt(100*diff/prior[key])+' %':'Vorwoche 0'
    return [label,value,change]
  })
  const note=compare?'Änderung gegenüber der Vorwoche.':'Noch keine vollständige Vorwoche zum Vergleich.'
  const days=['Mo','Di','Mi','Do','Fr','Sa','So'].map((dayName,i)=>{
    const start=asUTC(cal.monday-week+i*day)
    const stop=asUTC(cal.monday-week+(i+1)*day)
    const count=totals(recent.filter(r=>r.bin*1000>=start && r.bin*1000<stop)).pages
    return [dayName,stop<=firstHour?null:count]
  })
  const max=Math.max(1,...days.map(([,n])=>n||0))
  const peak=recent.reduce((best,row)=>Number(row.pages)>Number(best.pages)?row:best,{pages:0})
  const peakLabel=peak.pages>0?'Stärkste Stunde ab '+dateLabel.format(peak.bin*1000)+' um '+timeLabel(peak.bin*1000)+' Uhr mit '+fmt(peak.pages)+' Abrufen.':'Keine Startseitenabrufe im Zeitraum.'
  const foot='Berliner Zeit. Die HTTP-Zahlen können Schätzungen, Bots und Mehrfachabrufe enthalten. Sie zählen keine einzelnen Spieler.'
  const text=[period,'',...metrics.map(line=>line.join('  ').trim()),note,'',
    ...(first?[]:days.map(([day,n])=>day+'  '+(n===null?'–':fmt(n)))),peakLabel,'',foot,'Länder und weitere Details',dashboard].join('\n')
  const html=`<div style="max-width:530px;background:#fff6dc;color:#122b40;font:16px/1.45 Arial,sans-serif;border:2px solid #122b40;border-radius:10px">
    <div style="background:#5ad2bf;padding:12px 18px;font-size:21px"><b>Factory · ${title}</b></div>
    <div style="padding:0 18px 14px"><p>playftd.com · ${period}</p><table width="100%" cellpadding="5">${metrics.map(([label,value,change])=>
      `<tr><td>${label}</td><td align="right"><b>${value}</b></td><td align="right">${change}</td></tr>`).join('')}</table>
    <small>${note}</small>
    ${first?'':`<h3>Startseitenabrufe pro Tag</h3><table width="100%">${days.map(([day,n])=>
      `<tr><td width="35">${day}</td><td>${n?`<div style="height:12px;background:#138777;width:${Math.max(1,Math.round(n/max*100))}%"></div>`:''}</td><td align="right">${n===null?'–':fmt(n)}</td></tr>`).join('')}</table>`}
    <p>${peakLabel}</p><p><a href="${dashboard}">Länder und weitere Details bei Cloudflare ↗</a></p><small>${foot}</small></div></div>`
  return {subject:'Factory · '+title+' · '+fmt(current.pages)+' Startseitenabrufe',text,html}
}
