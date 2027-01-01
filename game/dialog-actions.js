'use strict'

// Classify commands before translation. Changing labels, prices or languages must not change the meaning.
const callIntents={read:'accept',later:'snooze',mute:'',settings:'view'}
const confirmations=new Set([
  'fleetBuy','applyStaff','reserveLane','research','wageApply','motorBuy','orderRetrofit','refinance','tenderBid',
  'buy','buyComponents','drive','saveRoute','buyLot','bid','imprint','shares','copyLimits','managePlant:on','dinner','advisor','hilde:promise','aid:pay',
  'lotto:winter','lotto:subscribe','lotto:once','lotto:renew',
  'repeatSale','fixed','variable','increaseLoan','accept','spot','hire','retain','authorize','counterBid','patentFile','lawyers:1',
  'appealGive','appealCover','appealTopUp','inspection:accept','equity:confirm','pact:raise','pact:meal','pact:bonus','appointment:transfer','buildBranch','civic:shelter'
])
const refusals=new Set(['fleetCancel','cancelPickup','endRoute','cancelStaff','cancelRetrofit','forgetOffer','clearResearchGoal','wageCancel','pact:refuse','muteRoutine','managePlant:off','declineQuote','lotto:stop','lotto:pass','appealNo','reject','refuseOffer','aid:decline','passLot','equity:cancel','cancelDismiss','cancelSale'])
const riskyActions=new Set([
  'fleetSale','fleetSell','reviewSale','sell','sellPlot','sellLot','fire','dismiss','lawyers:-1','accord:break','appointment:bribe','confide:recruit','civic:bribe',
  'panel:trade0','panel:trade1','unstar'
])
const viewCommands=new Set([
  'freightMap','inspectMotor','newRoute','routeField','lanePopup','staffFor','staffScope','staffTransfer','staffPage','chooseLane','orderLine',
  'readingSize','windowOptions','newAdvert','problem',
  'readVerdict','returnVerdict','ledgerStep',
  'readingDoor','deskBook','drumRead','drumLesson','drumNode','reviewStop','floorPeriod:next','labView','labZoom','labPick','labList','labPage','labClear','labMachines','labLocate','inspectRetrofit',
  'finishPlan','land','mapLots','returnAtlas','stakeAt','editRoute','supplyTrip','cargoSpot','track','supplyRoute','shipFrom','plankRoute','feedPlant','wealthShow','wealthReturn',
  'routineDesk','askApplicant','hilde','recall',
  'reviewLoan','panel','catalog','component','invest','upgradePath','readTech','reviewOffer','reviewTerms','prepare','proposalParts',
  'lotto:locate','orderList','supplyFor','supplyParts','volumes','raceMaintenance','patentOffice','patentCase','showApplicant','worker',
  'visit','visitDirector','visitSales','lot','locate','locateTool','manageSite','manageLimits','resumeDesk','stationBack','stationCause','stationRoute',
  'inspectCart','stationCarts','stationSpot','stationFollow','find','focusStage','focusWorker','focusCar','focusEstate','focusTribute','focusBoss',
  'townFocus','pondFocus','shelterFocus','waterFocus','railFocus','showMachine','partSpot','accidentSite','worksFocus','flowFit','wide','jumpFavorite','traceAir','guidePick','guideView','guideAuto',
  'boardOpen','boardPage','boardList','boardClear','offerPage','firstStaff','prevStaff','nextStaff','lastStaff','meetHand','rename','planAir',
  'staffFile','candidateFile','fileBack',
  'older','newer','today','extraPage','cashPage','diplomacy','compareDoor','stationTalk','sector','catalogPage','catalogReset','groupView',
  'inspection:show','inspection:heat','inspection:area','inspection:water','inspection:tax','inspection:trace','appointment:follow'
])

// In these single-choice lists only the current entry is disabled. A locked action is never a selection.
const choiceFilters=new Set(['fleetClass','from','to','goods','interval','loadLimit','keepStock','freightPriority','bankPage','cashSpan','loanTerm','staffJob','staffSort','offerSector','manageTab','marketItem','lotProduct'])
const viewFilters=new Set(['rackPort','outputIdea','vehicleTab','catalogLine','catalogFilter','staffMode','staffProduct','staffTrade','laneChoice','raceProduct','raceDetail','sitePlan','siteMonth','compareVerdict','atlasTab','labFilter','labMachineFilter','ambition','wealthPick','overlay','stationTab','stationCrew','stationBuffer','motorSize','motorPerson','guideStep','offerSort','offerFilter','boardSort','boardFilter','boardPick','earlyLab','wage'])
function dialogIntent(btn,kind) {
  if(btn.dataset.destination) return 'view'
  const action=btn.dataset.action
  const [cmd,arg,rate]=action.split(':')
  if(cmd==='requestAudit'&&btn.closest('.paid-report')) return 'accept'
  if(cmd==='withdrawAdvert') return 'decline'
  if(cmd==='advertiseJob'&&kind==='hire') return 'accept'
  if(cmd==='careerTab') return 'filter'
  if(['goalPreview','goalBack','goalOpen','goalMemory','goalProof'].includes(cmd)) return 'view'
  if(cmd==='ambition') return 'recommend'
  if(action==='pace:cancel') return 'decline'
  if(cmd==='pace'&&btn.closest('.drum-sheet')) return 'filter'
  if(action==='deskBook:closed') return 'accept'
  if(['drumLesson:done','drumRead:done'].includes(action)) {
    return btn.parentElement.querySelector('[data-action="drumLesson:next"],[data-action="drumRead:next"],[data-action="drumRead:open"]')?'':'accept'
  }
  if(cmd==='drumNode'&&arg==='all') return 'filter'
  if(btn.hasAttribute('aria-pressed')&&Object.hasOwn(settingModes,cmd)) return 'filter'
  if(btn.dataset.routine||cmd==='draftAdvice'||cmd==='mandate') return 'filter'
  if(cmd==='delegate'||cmd==='cancelAppointment') return 'view'
  if(cmd==='hireDelegate') return 'accept'
  if(cmd==='lineControl') {
    const key=arg.split('/')[0]
    if(['apply','grant'].includes(key)) return 'accept'
    if(['close','cancel'].includes(key)) return 'decline'
    if(['station','locate','next','pause'].includes(key)) return 'view'
    return 'filter'
  }
  if(cmd==='haulPath') return 'view'
  if(cmd==='meterPick') return arg==='hide'?'decline':'view'
  if(['productionMode','lineMode','reserveSize','floorPeriod','autoOrder','labFlow'].includes(cmd)) return 'filter'
  if(['deskCause','focusLine','deskMachine'].includes(cmd)) return 'view'
  if(cmd==='grantRaise') return 'accept'
  if(cmd==='cancelRaise') return 'decline'
  if(cmd==='shares'&&+arg<0) return 'danger'
  if(cmd==='overlay'&&kind!=='overlays') return 'view'
  if(confirmations.has(cmd)||confirmations.has(action)) return 'accept'
  if(refusals.has(cmd)||refusals.has(action)) return 'decline'
  if(riskyActions.has(cmd)||riskyActions.has(action)) return 'danger'
  if(cmd==='shuttle') return selectedRoute(state)?'decline':'accept'
  if(cmd==='remedy') return arg!=='apply'?'view':['stagger','power','reuse','rope','advert'].includes(rate)?'':'accept'
  if(cmd==='briefing') {
    if(['admit','service','coach','recruit','advert'].includes(arg)) return 'accept'
    if(arg==='dismiss'||arg==='decline') return 'decline'
    if(arg==='fire'||arg==='terminate') return 'danger'
    if(['show','bank','advice','open','back','door','tradeFile'].includes(arg)) return 'view'
  }
  if(cmd==='outputVisit') return 'view'
  if(cmd==='followGoal') return arg==='door'?'':'view'
  if(cmd==='tradePress') return kind.startsWith('trade')?'danger':'view'
  if(cmd==='officer') return arg.endsWith('-0')?'danger':'view'
  if(cmd==='standing') return ['sign','renew'].includes(arg.split('-')[1])?'accept':''
  if(cmd==='appointment'&&arg==='decline') return 'decline'
  if(cmd==='appointment'&&['meet','agree'].includes(arg)) return 'accept'
  if(cmd==='appointment'&&arg==='tour') return 'view'
  if(cmd==='appointment'&&arg==='sign') return +rate===(state.visit?.counter||0)?'accept':''
  if(action==='appointment:return'&&btn.closest('.content').querySelector('.visit-contacts')) return 'decline'

  // Keep the existing pressed state of map layers and tabs. Only infer it for the older lists.
  if(cmd==='vendor') {
    btn.setAttribute('aria-pressed',String(+arg===state.vendor&&+arg!==state.embargo))
    return 'filter'
  }
  const localTab=cmd==='groupView'&&kind==='groupDesk'||cmd==='manageSite'&&kind==='management'
  if(localTab||choiceFilters.has(cmd)||btn.closest('.volume-list,.patentRegister')) {
    btn.setAttribute('aria-pressed',String(btn.disabled))
    return 'filter'
  }
  if(viewFilters.has(cmd)) return 'filter'
  if(viewCommands.has(cmd)||viewCommands.has(action)) return 'view'
  return ''
}

// A recommendation belongs to the current task. The same product appears in several different windows.
const dialogSteps={
  tender:'.tender-next button',
  lost:'[data-action="readVerdict"], .inside-page + .group [data-action="reset"]',
  career:'.goal-card[aria-current] [data-action=goalOpen]:last-child',
  guide:'.goal-select [data-action^="ambition:"], .upgrade-links button:last-child, .guide-head ~ p + .group > button:first-child, .workshop-picture:is([data-step=siteDelivery],[data-step=secondSite]) + .group > button:first-child',
  product:'.offer-slip.picked .bid-body > .group :is([data-intent=accept],[data-action^="reviewTerms:"],[data-action^="prepare:"]:only-child,.unprofitable [data-action^="prepare:"])',
  prepare:'.proposal-next button:enabled',
  visit:'[data-action="appointment:resume"]',
  worker:'.worker-answer button:enabled',
  reception:'.hilde-actions [data-action="hilde:go"]',
  patents:'[data-action^="patentFile:"]:enabled',
  briefing:'.invention button:enabled, [data-action="briefing:admit"], [data-action="briefing:advice"], [data-action="briefing:tradeFile"], '+
    '[data-action="briefing:door"], [data-action="briefing:service"], [data-action="briefing:open"]',
  safety:'[data-action="repair"]:enabled, [data-action="releaseFloor"]:enabled',
  exhaust:'[data-action="ductQuote"]'
}

function primaryStep(content,kind) {
  const lesson=content.querySelector('[data-action="drumLesson:next"],[data-action="drumRead:next"],.step-4+.group [data-action="drumRead:open"]')
  if(lesson) return lesson
  const retrofit=content.querySelector('.retrofit-offer [data-action^="orderRetrofit:"]:enabled')
  if(retrofit) return retrofit
  const fix=content.querySelector('.fix-option.best button:enabled')
  if(fix) return fix

  // A blocked product leads to its dependencies before offering to spend money on materials.
  if(kind==='market') return content.querySelector('.market-next button,.supply-action button:enabled')
  if(kind==='parts') return content.querySelector('.part-focus .part-next button:enabled')
  if(kind==='briefing'&&content.querySelector('.make-quote')) return content.querySelector('[data-action="briefing:open"],[data-action="briefing:advice"]')
  if(kind==='catalog') {
    return content.querySelector('.catalog-actions [data-action^="upgradePath:"]')
  }
  if(kind==='visit'&&state.visit?.result) return content.querySelector('[data-action="appointment:return"]')
  if(kind==='order'&&content.querySelector('.order-new')) return content.querySelector('.order-new button')
  if(kind==='overlays'||kind==='audit') return content.querySelector('[data-action="inspection:fence"]:enabled')
  if(dialogSteps[kind]) return content.querySelector(dialogSteps[kind])
  return content.querySelector('.lab-cost [data-action^="research:"]:enabled, .station-state button:enabled, .work-problem button:first-child')
}

// Replacing a button under a stationary mouse loses :hover for a frame. Keep active
// controls and their ancestors connected while live values around them change.
function updateDialogMarkup(root,html) {
  const active=[...root.querySelectorAll(':is(button,.hover-summary,.offer-book summary,.stock-track,.course input,.offer-filter input,.staff-fixed):is(:hover,:focus,[aria-describedby])')]

  // Keep the inspected route list attached to the card during a live shift update.
  const route=root.closest('.staffing')&&document.getElementById('route-tip')?.routeTarget
  if(route) active.push(route)
  const lane=lanePreview?.target
  if(lane&&root.contains(lane)) {
    active.push(lane)
    if(lane.contains(document.activeElement)) active.push(document.activeElement)
  }

  // The native line picker can stay open between pointer events and without DOM focus.
  active.push(...root.querySelectorAll('select.desk-lines,select.cart-path'))

  // Keep the live newspaper frame in place when a price, application or language changes.
  if(root.parentElement?.id==='win-paper') active.push(...root.querySelectorAll('ftd-banner'))

  // Net worth can change while the player scrolls to the administration controls.
  if(root.parentElement?.id==='win-office') {
    active.push(...root.querySelectorAll('[data-fold=administration] summary,[data-fold=administration][open] button'))
  }
  if(!active.length) {
    root.innerHTML=html
    return
  }

  // A different action needs its own control, even if it occupies the same slot.
  function sync(parent,draft) {
    const children=[...draft.childNodes]
    while(parent.childNodes.length>children.length) parent.lastChild.remove()
    for(const [i,next] of children.entries()) {
      const current=parent.childNodes[i]
      if(!current) parent.append(next)
      else if(current.nodeName!==next.nodeName||!active.some(b=>current.contains(b))||
              current.dataset.action!==next.dataset.action||current.dataset.call!==next.dataset.call||current.dataset.lane!==next.dataset.lane) {
        current.replaceWith(next)
      } else {
        // Replacing even an option can dismiss an open native picker.
        if(current.matches('select.desk-lines,select.cart-path')) {
          if(!current.isEqualNode(next)) {
            const value=next.value
            current.replaceChildren(...next.options)
            current.setAttribute('aria-label',next.getAttribute('aria-label'))
            current.value=value
          }
          continue
        }
        if(current.localName==='ftd-banner') {
          if(current.dataset.view===next.dataset.view) current.refreshLabel()
          else current.replaceWith(next)
          continue
        }

        // A live redraw must not drop keyboard focus or shift an inspected sample to the live dot.
        const track=current.matches('.stock-track')&&current.querySelector('.reading')
        const reading=track&&current.getAttribute('aria-valuenow')
        const live=track&&reading===current.getAttribute('aria-valuemax')
        for(const name of current.getAttributeNames()) {
          if(name!=='aria-describedby'&&!next.hasAttribute(name)) current.removeAttribute(name)
        }
        for(const {name,value} of next.attributes) current.setAttribute(name,value)

        // Search results have their own refresh immediately after the surrounding panel.
        if(!next.matches('.catalog-results:empty')) sync(current,next)
        if(track) inspectStock(current,live?+current.getAttribute('aria-valuemax'):+reading)
      }
    }
  }

  const template=document.createElement('template')
  template.innerHTML=html
  sync(root,template.content)
  if(route) showLane(route.isConnected?route:null)
}

function styleDialogActions(content,kind) {
  if(kind==='shortcuts') drawShortcutIcons(content,state)
  const approvals=[]
  for(const btn of content.querySelectorAll('button[data-action]')) {
    const intent=dialogIntent(btn,kind)
    if(intent) btn.dataset.intent=intent
    if(intent==='accept') approvals.push(btn)
  }

  // Never pick a winner among equal candidates, amounts or contracts.
  const primary=primaryStep(content,kind)||(approvals.length===1?approvals[0]:null)
  if(primary&&!primary.disabled&&!['danger','decline','filter'].includes(primary.dataset.intent)) {
    primary.classList.add('primary-action')
  }
}
