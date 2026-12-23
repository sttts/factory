'use strict'

let selectedLot=0,branchProduct=null

function landLink(s) {
  const a=s.network.auction
  const label=a?'Bieterrennen · '+addresses[a.id].town+' · '+mark(a.price):'Zweigwerk gründen'
  return '<div class="landLink">'+link(label,'land')+'</div>'
}
function showLot(id) {
  delete state.network.land?.[id]?.showResult
  const survey=toolView?.key==='land'
  const page=survey?null:atlasPage(id||undefined)
  const list=$('#win-land .content')
  if(survey&&!selectedLot&&id) toolView.lots={top:list.scrollTop,position:cameraPosition()}
  if(!survey||id!==selectedLot) branchProduct=null
  selectedLot=id
  if(!survey) {
    openTool('land')
    return atlasDestination(page)
  }
  openPanel('land')
  if(!id&&toolView.lots) {
    list.scrollTop=toolView.lots.top
    Object.assign(camera,toolView.lots.position)
    projectCamera()
  } else frameTool($('#win-land'))
}
function lotSummary(s,lot) {
  const {land,auction}=s.network,title=land?.[lot.id]
  if(!title) {
    const active=auction?.id===lot.id
    const byAuction=active||landBidders(s,lot).length>0
    return [byAuction?'Bieterrennen':'Direktkauf',active?auction.price:lot.price,byAuction]
  }
  if(!siteOwned(s,title.owner)) return [siteAt(s,title.owner).name,title.price]
  const p=plantAt(s,lot.id)
  return [p?products[p.product].name:title.plan?'Im Bau':'Eigener Bauplatz',title.price]
}
function auctionPanel(s,a) {
  const left=Math.max(0,a.ends-s.time)
  const offers=raises.map(n=>button('+'+mark(n)+'<small>auf '+mark(a.price+n)+'</small>','raiseLot:'+n,s.money<a.price+n))
  return '<div class="bid">'+auctionFigure(s,a)+row('Zuschlag in',dealClock(motionSeconds(left)))+meter(left*100/bidWindow)+
    (speed?'':button('Auktion fortsetzen','resumeLot'))+
    (a.leader?group(...offers,button('Aussteigen','passLot')):s.money<a.price?row('Geld fehlt',mark(a.price-s.money)):'')+
    paragraph('Jedes Gebot startet die Uhr neu. Erst beim Zuschlag wird bezahlt.')+'</div>'
}
function branchPlan(s,lot) {
  const list=branchProducts(s)
  const id=list.length===1?list[0]:list.includes(branchProduct)?branchProduct:null
  const choices='<b>Produkt wählen</b><div class="branchChoices">'+group(...list.map(i=>
    button(sampleImage(i,false)+'<span>'+products[i].name+'</span>','lotProduct:'+i,i===id)))+'</div>'
  if(id===null) return choices+link('Forschung','lab')
  const site=branchSpec(lot.id,id)
  const margin=s.prices[id]-s.materials[id]-plantUnitFee(id)
  return choices+
    row('Monatliche Kapazität',site.lot+' Stück')+row('Marge je Stück',unitMark(margin))+
    row('Fixkosten',mark(site.fee)+' / Monat')+row('Eröffnung',dateAt(s.month+mayorMood(s).build))+
    siteFunding(s,branchBudget(s,site))+
    group(button('Werk bauen · '+mark(site.base),'buildBranch:'+id,s.money<site.base),link('Forschung','lab'))+
    paragraph('Die Halle wird für ein Produkt eingerichtet. Schiffbau braucht einen Hafen.')
}
function landPanel(s) {
  const {auction,land}=s.network
  if(!selectedLot) {
    return '<div class="maphead">'+toolMark('district')+'<b>Zweigwerk gründen</b></div>'+
      paragraph('Ohne Anlieger gilt der Festpreis. Sonst können die Nachbarn dich überbieten.')+
      activeLots(s).map(lot=>{
        const [label,price]=lotSummary(s,lot)
        return '<div data-map="'+lot.id+'">'+row('<strong>'+lot.town+'</strong><br><small>'+label+' · '+mark(price)+'</small>',button('Zeigen','lot:'+lot.id))+'</div>'
      }).join('')+group(link('Stammwerk','district'),link('Werkskarte','region'))
  }

  const lot=addresses[selectedLot],title=land?.[lot.id],p=plantAt(s,lot.id)
  let detail=''
  if(title) {
    const owned=siteOwned(s,title.owner)
    detail=lotFigure(s,lot,title)
    if(p) detail+=row('Produkt',products[p.product].name)+button(owned?'Verwalten':'Verhandeln','visit:'+p.id)
    else if(title.plan) {
      const {product,opening}=title.plan
      detail+=row('Im Bau',products[product].name)+meter(100*buildingProgress(s,title.plan))+row('Eröffnung',dateAt(opening))
    } else if(!owned) detail+=button('Verhandeln','visit:'+title.owner)
    else {
      detail+=branchPlan(s,lot)
      if(!title.owner) detail+=button('Verkaufen · '+mark(landResale(title)),'sellLot:'+lot.id)
    }
  } else {
    const names=landBidders(s,lot).map(b=>siteAt(s,b.id).name)
    if(names.length) detail+=row('Anlieger',names.join('<br>'))
    if(auction?.id===lot.id) detail+=auctionPanel(s,auction)
    else if(auction) detail+=landLink(s)
    else {
      detail+=group(button((names.length?'Verbindlich bieten':'Direktkauf')+' · '+mark(lot.price),'buyLot:'+lot.id,s.money<lot.price))+
        row('Werk ab',mark(Math.min(...branchProducts(s).map(i=>branchSpec(lot.id,i).base))))+
        (names.length?paragraph('Ohne Anlieger gilt der Festpreis. Sonst können die Nachbarn dich überbieten.'):'')
    }
  }
  return group(button('Alle Bauplätze','lot:0'),button('Zeigen','locate:'+lot.id))+
    (title?'':'<div class="maphead">'+toolMark('district')+'<b>'+lot.town+'</b></div>')+detail+
    group(link('Rathaus','mayor'),link('Hausbank','bank'),link('Werkskarte','region'))
}
function landAction(s,command,arg) {
  const n=Number(arg)
  switch(command) {
    case 'panel':
      if(arg!=='land') return false
      showLot(s.network.auction?.id||0)
      break
    case 'lot': showLot(n);break
    case 'buyLot': bidForLand(s,n);break
    case 'sellLot': sellLand(s,n);break
    case 'raiseLot': raiseLandBid(s,n);break
    case 'passLot': advanceAuction(s,true);break
    case 'resumeLot': setSpeed(1);break
    case 'lotProduct': branchProduct=n;break
    case 'buildBranch': buildBranch(s,selectedLot,n);break
    default: return false
  }
  return true
}
