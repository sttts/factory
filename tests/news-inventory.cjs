'use strict'

const model=require('./model.cjs')

// Only complete published articles count. A headline and its lead are one piece.
module.exports=()=>Array.from(model(`
  const articles=[]
  function add(id,author,when,era,...copy) {
    const lines=copy.map(text=>{
      if(!messages.has(text)) throw Error('Missing translation: '+text)
      return Object.values(messages.get(text))
    })
    articles.push({id:'paper.'+id,category:'paper',speaker:author,trigger:when,era,route:'paper',lines})
  }
  for(const [month,text] of worldNews) {
    if(worldDispatch(month)?.text!==text) throw Error('Unpublished dispatch '+month)
    add('wire.'+month,'Wire service',dateAt(month),dateAt(month),text)
  }
  const s=startShift(),name='{0}',employee0={name}
  for(const w of s.workers) w.name=name
  newspaperAds.forEach((text,month)=>{
    s.month=month
    if(worksAd(s)!==text) throw Error('Unreachable advertisement '+month)
    add('ad.'+month,'Advertiser','Rotation '+month,'1950+',text)
  })
  for(let m=0;m<16;m++) {
    s.month=m
    add('humour.'+m,'Employee','Monthly column '+m,'1950+',localColumn(s,employee0))
  }
  for(const [key,values] of Object.entries({strike:{strike:1},fire:{strike:0,incident:{kind:'Feuer'}},jam:{incident:null,cart:{stopped:true}}})) {
    Object.assign(s,values)
    add('humour.'+key,'Employee',key,'1950+',localColumn(s,employee0))
  }
  const vote={month:s.month-1,due:s.month,serial:0,walkout:true}
  add('humour.ballot','Representative','Refusal followed by a walkout','1950+',
    localColumn({...s,refusal:vote,strike:1,strikeSince:s.month},{name,serial:0}))
  for(const [name,copy] of Object.entries(exhibition)) {
    const id=techniques.findIndex(t=>t[0]===name)
    if(id===-1) throw Error('Unknown technology '+name)
    add('tech.'+id,'Science desk',name,techniques[id][1],...copy)
  }
  for(let i=0;i<8;i++) add('era.'+i,'Reader','Opening edition of the decade',1950+10*i,asides['era'+i])
  for(let i=0;i<7;i++) add('classified.'+i,'Advertiser','Classified rotation '+i,'1950+',asides['ad'+i])
  for(const key of staffLetters) add('letter.'+key,'Staff','Postcard '+key,'1950+',asides['paper_'+key])
  for(const r of deskStories.values()) add('desk.'+r.id,columnText[r.writer],r.after||r.id,'1950+',columnText[r.id])
  articles
`,['i18n','lang-action-help','lang-stories','lang-satire','world-news','lang-newsdesk']))
