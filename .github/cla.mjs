// This runs only from the official default branch. Pull requests supply metadata, never code.
import {createHash} from 'node:crypto'
import {appendFileSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

const repo='sttts/factory'
const branch='cla-signatures'
const text=readFileSync(new URL('../CLA.md',import.meta.url),'utf8')
export const digest=createHash('sha256').update(text).digest('hex')
export const statement='I have read and agree to the Factory Tycoon Deluxe Contributor License Agreement '+
  '(SHA-256 '+digest+'). I confirm that I am authorized to grant the rights described therein.'
const receipt=id=>digest+'/'+id+'.json'

// GitHub resolves both the primary author and Co-authored-by trailers to accounts.
const query=`query($number:Int!, $after:String) {
  repository(owner:"sttts", name:"factory") {
    pullRequest(number:$number) {
      state baseRefName headRefOid author { login ... on User { databaseId } }
      commits(first:50, after:$after) {
        totalCount pageInfo { hasNextPage endCursor }
        nodes { commit { authors(first:50) {
          pageInfo { hasNextPage } nodes { user { login databaseId } }
        } } }
      }
    }
  }
}`

async function github(path,method='GET',body) {
  const url=path==='graphql'?'graphql':'repos/'+repo+'/'+path
  const response=await fetch('https://api.github.com/'+url,{
    method,redirect:'error',body:JSON.stringify(body),
    headers:{authorization:'Bearer '+process.env.GH_TOKEN,'content-type':'application/json'}
  })
  if(!response.ok) throw Object.assign(Error(method+' '+path+' returned '+response.status),{status:response.status})
  const result=await response.json()
  if(result.errors) throw Error('GitHub could not resolve the entire pull request.')
  return result
}

export async function participants(api,number,owner) {
  const users=new Map()
  let head,after=null,count=0,unresolved=false
  function include(user) {
    if(!Number.isSafeInteger(user?.databaseId)) unresolved=true
    else if(user.databaseId!==owner) users.set(user.databaseId,user.login)
  }

  // Read a consistent head across every page. Never approve a partial list.
  do {
    const {data}=await api('graphql','POST',{query,variables:{number,after}})
    const pr=data.repository.pullRequest
    if(!pr||pr.state!=='OPEN'||pr.baseRefName!=='main') return
    if(head&&head!==pr.headRefOid) throw Error('The pull request changed during the check.')
    head=pr.headRefOid
    include(pr.author)
    const {nodes,pageInfo,totalCount}=pr.commits
    for(const {commit} of nodes) {
      if(!commit.authors.nodes.length||commit.authors.pageInfo.hasNextPage) unresolved=true
      for(const author of commit.authors.nodes) include(author.user)
    }
    count+=nodes.length
    after=pageInfo.hasNextPage?pageInfo.endCursor:null
    if(!after&&(!count||count!==totalCount)) unresolved=true
  } while(after)
  return {head,users,unresolved}
}

async function ledger(api) {
  let ref
  try {
    ref=await api('git/ref/heads/'+branch)
  } catch(error) {
    if(error.status===404) return {files:new Map()}
    throw error
  }
  const parent=ref.object.sha
  const tree=await api('git/trees/'+parent+'?recursive=1')
  if(tree.truncated) throw Error('Signature index incomplete. Review the ledger before merging.')
  const files=new Map(tree.tree.filter(t=>t.type==='blob').map(t=>[t.path,t.sha]))
  return {parent,base_tree:tree.sha,files}
}

// An empty or misplaced receipt must never pass merely because its filename matches.
async function accepted(api,files,id) {
  const sha=files.get(receipt(id))
  if(!sha) return false
  const blob=await api('git/blobs/'+sha)
  const entry=JSON.parse(Buffer.from(blob.content,'base64').toString('utf8'))
  if(entry.account!==id||entry.statement!==statement||!Number.isSafeInteger(entry.pull)||
     !Number.isSafeInteger(entry.comment)||!Number.isFinite(Date.parse(entry.at))) {
    throw Error('The saved CLA receipt does not match the contributor and agreement.')
  }
  return true
}

export async function record(api,event,pr) {
  const {comment,issue,sender}=event
  const id=comment?.user?.id
  if(!issue?.pull_request||event.action!=='created'||comment?.user?.type!=='User'||
     sender?.id!==id||!pr.users.has(id)||comment.body.trim()!==statement) return

  // Keep the accepted text and authenticated comment reference outside the source tree.
  const path=receipt(id)
  const entry={account:id,pull:issue.number,comment:comment.id,at:comment.created_at,statement}
  const blob=(path,content)=>({path,mode:'100644',type:'blob',content})
  for(let attempt=0;attempt<4;attempt++) {
    const {parent,base_tree,files}=await ledger(api)
    if(await accepted(api,files,id)) return
    const tree=[blob(path,JSON.stringify(entry,null,2)+'\n')]
    if(!files.has(digest+'/CLA.md')) tree.push(blob(digest+'/CLA.md',text))
    const next=await api('git/trees','POST',{base_tree,tree})
    const commit=await api('git/commits','POST',{
      message:'cla/acceptance: record agreement on #'+issue.number,tree:next.sha,parents:parent?[parent]:[]
    })

    // Two co-authors may reply at once. Retry on the new tip without ever forcing a ref.
    try {
      if(parent) await api('git/refs/heads/'+branch,'PATCH',{sha:commit.sha,force:false})
      else await api('git/refs','POST',{ref:'refs/heads/'+branch,sha:commit.sha})
      return
    } catch(error) {
      if(![409,422].includes(error.status)||attempt===3) throw error
    }
  }
}

export async function check(api,pr,revision,run) {
  const status=(state,description)=>api('statuses/'+pr.head,'POST',{
    context:'Factory CLA',state,description,target_url:run
  })
  await status('pending','Checking the contributor agreement')
  const {files}=await ledger(api)
  const missing=[]
  for(const [id,login] of pr.users) {
    if(!files.has(digest+'/CLA.md')||!await accepted(api,files,id)) missing.push('@'+login)
  }
  const ok=!pr.unresolved&&!missing.length
  const message=ok?'All identified contributors are covered.':
    pr.unresolved?'An author could not be verified. See the run summary.':'Agreement needed. See the run summary for the exact comment.'
  const summary=['## Factory CLA',message]
  if(pr.unresolved) summary.push('Link every commit author and co-author to a GitHub account. Ask the maintainer about unresolved attribution.')
  if(missing.length) summary.push('Awaiting '+missing.join(', ')+'. Each person must read [this agreement](https://github.com/'+repo+
    '/blob/'+revision+'/CLA.md) and post the following line as a new comment on the pull request.', '~~~\n'+statement+'\n~~~')
  await status(ok?'success':'failure',message)
  return {ok,summary:summary.join('\n\n')+'\n'}
}

async function main() {
  const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))
  if(event.repository.full_name!==repo) throw Error('Unexpected repository')
  const number=event.pull_request?.number??event.issue.number
  const pr=await participants(github,number,event.repository.owner.id)
  if(!pr) return
  if(process.argv[2]==='record') return record(github,event,pr)
  const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  const run='https://github.com/'+repo+'/actions/runs/'+process.env.GITHUB_RUN_ID
  const result=await check(github,pr,revision,run)
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,result.summary)
  if(!result.ok) process.exitCode=1
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) await main()
