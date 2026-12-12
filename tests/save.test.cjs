const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const model=require('./model.cjs')

// A real export from the previous release, captured during a transport job with a loan and a second door.
const first=fs.readFileSync(path.join(__dirname,'fixtures/factory-1.json'),'utf8')
test('the first release migrates without rerolling the market, workers, positions or random stream',()=>{
  const text=model(`serialize(deserialize(${JSON.stringify(first)}))`)
  const copy=JSON.parse(text)
  assert.equal(copy.format,'factory')
  assert.equal(copy.version,2)
  assert.deepEqual(copy.state,JSON.parse(first).state)
  assert.equal(copy.state.debt,100)
  assert.deepEqual(copy.state.doors,[5,6])
  assert.equal(model(`serialize(deserialize(${JSON.stringify(text)}))`),text)
})

test('paused sessions preserve their camera, overlay and in-progress simulation',()=>{
  const values=model(`
    const s=startShift()
    for(let i=0;i<843;i++) tick(s)
    const view={speed:0,u:-70,v:145,zoom:1.75,overlay:'Verkehr'}
    const copy=decodeSave(serialize(s,view))
    for(let i=0;i<900;i++) {tick(s);tick(copy.state)}
    ;[serialize(s)===serialize(copy.state),JSON.stringify(view)===JSON.stringify(copy.session)]
  `)
  assert.deepEqual([...values],[true,true])
})

test('future and unknown schemas, missing modern fields and invalid camera settings fail closed',()=>{
  for(const edit of ['d.version++','d.version=-1','d.version="2"','d.format="other"','delete d.state.water',
    'delete d.state.network','delete d.state.posts','d.session.speed=99','d.session.zoom=0','d.session.overlay="unknown"']) {
    assert.throws(()=>model(`
      const d=JSON.parse(serialize(startShift(),{speed:1,u:0,v:204,zoom:1,overlay:'Keine'}))
      ${edit}
      deserialize(JSON.stringify(d))
    `),/Dateiformat|Neueres Speicherformat/)
  }
})
