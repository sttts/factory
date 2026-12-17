const test = require('node:test')
const assert = require('node:assert/strict')
const model = require('./model.cjs')

test('75 years at 30 seconds per month, local newspaper with ampersand and play beyond 2025', () => {
  const r=model(`
    const s=automatedShift()
    buildDoor(s,6)
    for (let i=0;i<60*27001;i++)tick(s)
    const date=year(s)
    for (let i=0;i<60*500;i++)tick(s)
    const data=serialize(s)
    ;[date,year(s),s.totalSales,s.lost,s.news.length,data.includes('Meyer & Söhne'),serialize(deserialize(data))===data]
  `)
  assert.equal(r[0],2025)
  assert.ok(r[1]>2025&&r[2]>10000&&!r[3]&&r[4]>900)
  assert.ok(r[5]&&r[6])
})
