'use strict'

const test=require('node:test')
const assert=require('node:assert/strict')
const {inventory,audit,similar,locales}=require('../tools/content-check.cjs')
const rows=inventory()

test('all playable pieces are unique across catalogues and preserve every parameter in seven languages',()=>{
  const counts=audit(rows)
  assert.equal(Object.keys(counts).length,10)
  const answers=rows.filter(r=>r.category==='application').reduce((n,r)=>n+r.lines.length-1,0)
  assert.ok(answers>=200)
  const sections=new Map()
  for(const row of rows.filter(r=>r.category==='conversation')) {
    assert.ok(row.section,row.id)
    sections.set(row.section,(sections.get(row.section)||0)+1)
  }
  assert.equal(sections.size,6)
  assert.ok([...sections.values()].every(n=>n>=50))
})

test('normalisation rejects reordered lines and number-only variants across categories',()=>{
  const original=rows.find(row=>row.category==='conversation')
  const copy={...original,id:'example.transposed',category:'paper',
    lines:original.lines.slice().reverse().map(line=>line.map(text=>text+' 42!'))}
  assert.throws(()=>audit([original,copy]),/repeats/)
})

test('no two complete entries share 92 percent of their three-character groups in a language',()=>{
  for(const [i,language] of locales.entries()) assert.deepEqual(similar(rows,i),[],language)
})
