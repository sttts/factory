'use strict'

// Count an entire playable item once. Dialogue turns and translations belong to their original item.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const directory=path.resolve(__dirname,'../tests')
const locales=['de','en','fr','it','es','ja','zh']
const targets={application:100,conversation:300,hilde:150,customer:100,paper:200,authority:80,rival:100,story:50,sequence:50,brand:16}
const minimumLines={application:3,conversation:2,story:3,rival:2,brand:5,sequence:3}

function inventory() {
  const sources=fs.readdirSync(directory).filter(name=>name.endsWith('-inventory.cjs')).sort()
  return sources.flatMap(name=>Array.from(require(path.join(directory,name))()))
}

// Swapping two speakers, changing a number or adding punctuation does not create new material.
const parameters=text=>(text.match(/\{[a-z0-9_]+\}/gi)||[]).sort().join(',')
const normalized=text=>text.normalize('NFKC').toLowerCase().replace(/\{\w+\}|[\p{P}\s\p{N}]+/gu,'')
function signature(row,language) {
  const lines=row.frames||row.lines.map(line=>line[language])
  return lines.map(normalized).sort().join('|')
}

// Compare only pieces sharing a trigram. Use a separate index for each language.
function similar(rows,language) {
  const seen=new Map(),lengths=[],pairs=[]
  rows.forEach((row,i)=>{
    if(row.frames&&language>0) return
    const text=signature(row,language)
    const keys=new Set()
    for(let k=0;k+2<text.length;k++) keys.add(text.slice(k,k+3))
    const counts=new Map()
    lengths[i]=keys.size
    for(const key of keys) {
      if(!seen.has(key)) seen.set(key,[])
      const previous=seen.get(key)
      for(const j of previous) counts.set(j,(counts.get(j)||0)+1)
      previous.push(i)
    }
    for(const [j,shared] of counts) {
      const score=2*shared/(lengths[i]+lengths[j])
      if(score>=.92) pairs.push({first:rows[j].id,second:row.id,language:locales[language],score})
    }
  })
  return pairs
}

function audit(rows) {
  const ids=new Set(),counts={},byLanguage=locales.map(()=>new Map())
  for(const row of rows) {
    const {id,category,trigger,speaker,era,route,lines,frames}=row
    assert.ok(id&&trigger&&speaker&&era&&route&&Object.hasOwn(targets,category),'Missing metadata for '+id)
    assert.ok(!ids.has(id),'Duplicate ID '+id)
    ids.add(id)
    assert.ok((frames||lines).length>=(minimumLines[category]||1),'Incomplete item '+id)
    if(category==='sequence') assert.ok(frames.every(text=>text.trim()),id)
    else for(const line of lines) {
      assert.equal(line.length,locales.length,id)
      for(const text of line) {
        assert.ok(typeof text==='string'&&text.trim(),id)
        assert.equal(parameters(text),parameters(line[0]),id+' · '+text)
      }
    }
    byLanguage.forEach((seen,i)=>{
      const key=signature(row,i)
      assert.ok(key&&!seen.has(key),locales[i]+' · '+id+' repeats '+seen.get(key))
      seen.set(key,id)
    })
    counts[category]=(counts[category]||0)+1
  }
  for(const [category,minimum] of Object.entries(targets)) {
    assert.ok(counts[category]>=minimum,category+' · '+counts[category]+' / '+minimum)
  }
  return counts
}

module.exports={inventory,audit,similar,locales}
if(require.main===module) {
  const rows=inventory()
  const counts=audit(rows)
  const review=locales.flatMap((_,i)=>similar(rows,i))
  if(process.argv.includes('--json')) console.log(JSON.stringify({locales,counts,review,rows},null,2))
  else {
    console.table(counts)
    console.log(rows.length+' playable pieces, '+review.length+' close pairs for editorial review')
    if(review.length) console.table(review)
  }
}
