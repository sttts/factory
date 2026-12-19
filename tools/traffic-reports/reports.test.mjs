import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import worker from './reports.mjs'
import {alert,calendar,report} from './traffic.mjs'

// Use the deployment schema and actual SQL for claims, with no external mail or storage.
function fixture(data=[]) {
  const db=new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
  const messages=[]
  const env={
    TO:'test@example.org',
    MAIL:{send:async message=>messages.push(message)},
    TRAFFIC:{query:async()=>({data})},
    STATE:{prepare:sql=>({bind:(...args)=>({run:()=>({meta:db.prepare(sql).run(...args)})})})}
  }
  const tick=(scheduledTime,cron='*/30 * * * *')=>worker.scheduled({scheduledTime,cron},env)
  return {env,messages,tick}
}

test('08:00 Berlin after both clock changes, Monday retries and no duplicate reports',async()=>{
  for(const [stamp,hours] of [['2027-03-29T06:00Z',167],['2027-11-01T07:00Z',169]]) {
    const now=Date.parse(stamp)
    const {from,until}=calendar(now)
    assert.equal((until-from)/3600000,hours)
    const {tick,messages}=fixture()
    await tick(now-1800000)
    assert.equal(messages.length,0)
    await Promise.all([tick(now),tick(now),tick(now+1800000)])
    assert.equal(messages.length,1)
    assert.match(messages[0].subject,/Wochenbericht/)
    assert.doesNotMatch(messages[0].html,/NaN|undefined/)
    await tick(now+7*86400000)
    assert.equal(messages.length,2)
  }
})

test('a spike needs 30 page requests and five times the baseline, with an hourly cap',async()=>{
  const now=Date.parse('2027-02-04T11:30Z')
  const rows=(hits,usual)=>[hits,...Array(7).fill(usual)].map((pages,i)=>({bin:now/1000-1800-i*86400,pages}))
  assert.equal(await alert(fixture(rows(29,1)).env,now),undefined)
  assert.equal(await alert(fixture(rows(30,7)).env,now),undefined)
  const data=rows(30,6)
  const {tick,messages}=fixture(data)
  await Promise.all([tick(now),tick(now)])
  data[0].bin+=1800
  await tick(now+1800000)
  assert.equal(messages.length,1)
  assert.match(messages[0].text,/12:00–12:30/)
  data[0].bin+=1800
  await tick(now+3600000)
  assert.equal(messages.length,2)
})

test('initial delivery retries after a failure, succeeds once and never exposes a public URL',async()=>{
  const now=Date.parse('2026-12-18T09:30Z')
  const {tick,messages,env}=fixture()
  const send=env.MAIL.send
  env.MAIL.send=async()=>{ throw new Error('test failure') }
  await assert.rejects(tick(now,'* * * * *'),/test failure/)
  env.MAIL.send=send
  await tick(now+60000,'* * * * *')
  await tick(now+120000,'* * * * *')
  assert.equal(messages.length,1)
  assert.equal(messages[0].to,env.TO)
  assert.match(messages[0].text,/keine vollständige Vorwoche/)
  assert.equal(worker.fetch,undefined)
})

test('Sunday night and Monday morning are allocated to the right week',async()=>{
  const now=Date.parse('2027-01-18T07:00Z')
  const {from}=calendar(now)
  const rows=[-1,0,1].map((n,i)=>({pages:10*(i+1),hits:100,bytes:1000000,errors:1,bin:from/1000+n*3600}))
  const mail=await report(fixture(rows).env,now)
  assert.match(mail.text,/Startseitenabrufe  50  \+400 %/)
  assert.match(mail.text,/Mo  50/)
  assert.match(mail.text,/01:00 Uhr mit 30 Abrufen/)
  assert.match(mail.text,/Serverfehler \(5xx\)  2/)
})
