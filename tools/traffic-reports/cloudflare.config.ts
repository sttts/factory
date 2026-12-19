import {bindings, defineConfig, triggers} from 'cf/config'

// Keep the verified destination and deployment IDs out of the public game.
const {REPORT_TO, REPORT_DB, FIRST_REPORT}=process.env
if(!REPORT_TO || !REPORT_DB) throw new Error('Set REPORT_TO and REPORT_DB before building')

export default defineConfig({
  worker:{
    name:'playftd-traffic-reports',
    compatibilityDate:'2026-12-01',
    entrypoint:'./reports.mjs',
    workersDev:false,
    previewUrls:false,
    triggers:[
      triggers.scheduled({schedule:'*/30 * * * *'}),
      ...(FIRST_REPORT==='yes' ? [triggers.scheduled({schedule:'* * * * *'})] : [])
    ],
    env:{
      TRAFFIC:bindings.analyticsSql(),
      STATE:bindings.d1({id:REPORT_DB}),
      TO:bindings.text(REPORT_TO),
      MAIL:bindings.sendEmail({destinationAddress:REPORT_TO,allowedSenderAddresses:['mail@playftd.com']})
    }
  }
})
