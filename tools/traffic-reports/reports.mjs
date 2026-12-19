import {alert,calendar,report} from './traffic.mjs'

// An atomic claim keeps retries or concurrent triggers from sending a second message.
async function deliver(env,kind,now,next,compose) {
  const {STATE,MAIL,TO}=env
  const claim=await STATE.prepare(`INSERT INTO reports(kind,next_at,status) VALUES(?,?,'pending')
    ON CONFLICT(kind) DO UPDATE SET next_at=excluded.next_at,status='pending'
    WHERE reports.next_at<=?`).bind(kind,next,now).run()
  if(!claim.meta.changes) return
  try {
    const message=await compose()
    await MAIL.send({from:'mail@playftd.com',to:TO,...message})
  } catch(error) {
    // Record a short error category only. Allow the next scheduled check to retry.
    const reason=String(error.code||error.name||'error').slice(0,60)
    await STATE.prepare('UPDATE reports SET next_at=0,status=? WHERE kind=? AND next_at=?').bind(reason,kind,next).run()
    throw error
  }
  await STATE.prepare("UPDATE reports SET completed=?,status='sent' WHERE kind=?").bind(now,kind).run()
}

export default {
  async scheduled(event,env) {
    const now=event.scheduledTime

    // A temporary commissioning trigger sends exactly one initial report, even across redeploys.
    if(event.cron==='* * * * *') {
      return deliver(env,'initial',now,Number.MAX_SAFE_INTEGER,()=>report(env,now,true))
    }

    // Both tasks share the half-hour clock. Retry a missed report on subsequent Monday checks.
    const cal=calendar(now)
    if(cal.due) await deliver(env,'weekly',now,cal.until+5*86400000,()=>report(env,now))
    const spike=await alert(env,now)
    if(spike) await deliver(env,'spike',now,now+3600000,()=>spike)
    await env.STATE.prepare(`INSERT INTO reports(kind,next_at,completed,status) VALUES('check',0,?,'ok')
      ON CONFLICT(kind) DO UPDATE SET completed=excluded.completed`).bind(now).run()
  }
}
