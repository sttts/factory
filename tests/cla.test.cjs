const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {join}=require('node:path')
const cla=import('../.github/cla.mjs')

const account=databaseId=>({databaseId,login:'name'+databaseId})
const author=id=>({user:id?account(id):null})
function page(ids,after=null,head='head1',total=1) {
  const authors={nodes:ids.map(author),pageInfo:{hasNextPage:false}}
  return {data:{repository:{pullRequest:{
    state:'OPEN',baseRefName:'main',author:account(2),headRefOid:head,
    commits:{nodes:[{commit:{authors}}],totalCount:total,pageInfo:{hasNextPage:!!after,endCursor:after}}
  }}}}
}

function signature(id,body) {
  return {action:'created',sender:{id},issue:{number:7,pull_request:{}},
    comment:{id:1234,user:{id,type:'User'},created_at:'2026-12-19T13:00:00Z',body}}
}

// Reject unexpected writes. Each ref update must extend the receipt branch.
function ledger() {
  const files=new Map(),statuses=[]
  let tip,staged,commit
  async function api(path,method='GET',body) {
    if(path.startsWith('git/blobs/')) {
      const source=[...files.values()][Number(path.slice('git/blobs/'.length))]
      return {content:Buffer.from(source).toString('base64')}
    }
    switch(method+' '+path) {
      case 'GET git/ref/heads/cla-signatures':
        if(!tip) throw Object.assign(Error('no branch'),{status:404})
        return {object:{sha:tip}}
      case 'GET git/trees/'+tip+'?recursive=1':
        return {sha:tip+'tree',tree:[...files.keys()].map((path,i)=>({path,sha:String(i),type:'blob'}))}
      case 'POST git/trees':
        assert.equal(body.base_tree,tip&&tip+'tree')
        staged=body.tree
        return {sha:'newTree'}
      case 'POST git/commits':
        assert.deepEqual(body.parents,tip?[tip]:[])
        assert.equal(body.tree,'newTree')
        commit='commit'+files.size
        return {sha:commit}
      case 'POST git/refs':
      case 'PATCH git/refs/heads/cla-signatures':
        assert.deepEqual(body,tip?{sha:commit,force:false}:{ref:'refs/heads/cla-signatures',sha:commit})
        for(const {path,content} of staged) {
          assert.ok(!files.has(path))
          files.set(path,content)
        }
        tip=commit
        return
      case 'POST statuses/head1':
      case 'POST statuses/head2':
        assert.equal(body.context,'Factory CLA')
        statuses.push([path,body.state])
        return
      default: assert.fail(method+' '+path)
    }
  }
  return {api,files,statuses}
}

test('PR author, authors and co-authors sign individually across all pages and new commits',async()=>{
  const {participants,record,check,statement,digest}=await cla
  const {api,files,statuses}=ledger()
  const pr=await participants(async(path,method,{variables})=>{
    assert.equal(path,'graphql')
    return variables.after?page([3,4],null,'head1',2):page([1,3],'next','head1',2)
  },7,1)
  assert.deepEqual([...pr.users.keys()],[2,3,4])
  assert.equal((await check(api,pr,'base','run')).ok,false)
  for(const id of [2,3]) await record(api,signature(id,statement),pr)
  const pending=await check(api,pr,'base','run')
  assert.ok(!pending.ok&&pending.summary.includes('@name4')&&pending.summary.includes(statement))
  await record(api,signature(4,statement),pr)
  assert.ok((await check(api,pr,'base','run')).ok)
  assert.equal(files.size,4)
  assert.equal(createHash('sha256').update(files.get(digest+'/CLA.md')).digest('hex'),digest)
  assert.deepEqual(JSON.parse(files.get(digest+'/4.json')),{account:4,pull:7,comment:1234,at:'2026-12-19T13:00:00Z',statement})
  const next=await participants(async()=>page([3,4,5],null,'head2'),8,1)
  assert.equal((await check(api,next,'base','run')).ok,false)
  assert.deepEqual(statuses.slice(-3),[['statuses/head1','success'],['statuses/head2','pending'],['statuses/head2','failure']])
})

test('only an exact, personal, new comment on a PR counts for this agreement version',async()=>{
  const {participants,record,check,statement,digest}=await cla
  const {api,files}=ledger()
  const pr=await participants(async()=>page([2]),7,1)
  const valid=signature(2,statement)
  for(const event of [signature(3,statement),signature(2,'> '+statement),signature(2,statement.replace(digest,'old')),
    {...valid,sender:{id:3}},{...valid,action:'edited'},{...valid,issue:{number:8}},
    {...valid,comment:{...valid.comment,user:{id:2,type:'Bot'}}}]) {
    await record(api,event,pr)
  }
  assert.equal(files.size,0)
  await record(api,valid,pr)
  await record(api,valid,pr)
  assert.equal(files.size,2)
  pr.users.set(2,'renamed')
  assert.ok((await check(api,pr,'base','run')).ok)
  files.set(digest+'/2.json','{}')
  await assert.rejects(check(api,pr,'base','run'),/receipt/)
  files.delete(digest+'/2.json')
  files.set('older/2.json','{}')
  assert.equal((await check(api,pr,'base','run')).ok,false)
})

test('missing accounts, partial pages, changing heads and network failures cannot pass',async()=>{
  const {participants,check}=await cla
  const {api}=ledger()
  const many=page([1])
  many.data.repository.pullRequest.commits.nodes[0].commit.authors.pageInfo.hasNextPage=true
  for(const response of [page([1,null]),page([1],null,'head1',2),many]) {
    response.data.repository.pullRequest.author=account(1)
    const pr=await participants(async()=>response,7,1)
    assert.equal((await check(api,pr,'base','run')).ok,false)
  }
  await assert.rejects(participants(async(path,m,{variables})=>variables.after?page([2],null,'head2',2):
    page([2],'next','head1',2),7,1),/changed/)
  const pr=await participants(async()=>page([2]),7,1)
  await assert.rejects(check(async path=>{
    if(path.startsWith('git/')) throw Error('unavailable')
  },pr,'base','run'),/unavailable/)
  const closed=page([2])
  closed.data.repository.pullRequest.state='CLOSED'
  assert.equal(await participants(async()=>closed,7,1),undefined)
})

test('racing signatures preserve the first acceptance on a new branch',async()=>{
  const {participants,record,statement,digest}=await cla
  const {api,files}=ledger()
  const pr=await participants(async()=>page([3]),7,1)
  async function concurrent(path,...args) {
    if(path==='git/refs') {
      await record(api,signature(2,statement),pr)
      throw Object.assign(Error('another signer created the branch'),{status:422})
    }
    return api(path,...args)
  }
  await record(concurrent,signature(3,statement),pr)
  assert.ok(files.has(digest+'/2.json')&&files.has(digest+'/3.json'))
})

test('privileged workflow checks out only trusted main and never runs PR content',()=>{
  const workflow=readFileSync(join(__dirname,'../.github/workflows/cla.yml'),'utf8')
  assert.equal(workflow.match(/ref: refs\/heads\/main/g)?.length,2)
  assert.equal(workflow.match(/persist-credentials: false/g)?.length,2)
  assert.doesNotMatch(workflow,/pull_request\.head|github\.head_ref|\$\{\{\s*github\.event\.comment\.body/)
  assert.doesNotMatch(workflow.split('\n  record:')[0],/contents: write/)
})
