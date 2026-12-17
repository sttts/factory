'use strict'

// The gold statue is both an office tier and a staff gift. It only has one entry in the book.
function rewardSteps(kind,thresholds) {
  return thresholds.map((at,i)=>({id:kind+(i+1),kind,level:i+1,at}))
}
const wealthRewards=[
  ...rewardSteps('car',directorCars.slice(1).map(car=>car.at)),
  ...rewardSteps('house',estateThresholds),
  ...rewardSteps('office',officeThresholds).filter(g=>officeRewards[g.level]!==tributes.at(-1).name),
  ...rewardSteps('fence',fenceThresholds),
  ...rewardSteps('gift',tributes.map(g=>g.at))
].sort((a,b)=>a.at-b.at)
const wealthById=new Map(wealthRewards.map(goal=>[goal.id,goal]))

function wealthGift(goal) {
  if(goal.kind==='gift') return tributes[goal.level-1]
  if(goal.kind==='office'&&goal.level>=16) return goal.level===16?tributes[0]:tributes.at(-1)
}

function rewardEarned(s,goal,capital) {
  if(goal.kind==='office') return officeStatus(s,capital).tier>=goal.level
  const gift=wealthGift(goal)
  return capital>=goal.at&&(!gift||s.milestones?.includes(gift.art))
}

// An older game can show a completed extension in a downturn. Do not invent dates for it.
function initialWealthGoals(s,capital) {
  const high=Math.max(capital,estateThresholds[s.estate?.level-1]||0,fenceThresholds[s.perimeter?.level-1]||0,
    ...tributes.filter(g=>s.milestones?.includes(g.art)).map(g=>g.at))
  const first={}
  for(const g of wealthRewards) {
    if(rewardEarned(s,g,high)) first[g.id]=s.month?-1:0
  }
  return {first,cards:{}}
}

// Only the first month of each improvement and catalogue is kept, never a second balance.
function restoreWealthGoals(s) {
  const raw=s.wealthGoals
  if(raw===undefined) return
  const history=(entries,min)=>Object.fromEntries(Object.entries(entries||{}).filter(([id,m])=>
    wealthById.has(id)&&Number.isSafeInteger(m)&&m>=min&&m<=s.month))
  const book={first:history(raw?.first,-1),cards:history(raw?.cards,0)}
  if(wealthById.has(raw?.pin)) book.pin=raw.pin
  if(wealthById.has(raw?.recent)&&book.first[raw.recent]>=0) book.recent=raw.recent
  s.wealthGoals=book
}

// A chosen ambition stays put. Automatic selection moves forward once, even if a tier later falls.
function wealthGoal(s,book=s.wealthGoals||initialWealthGoals(s,wealth(s))) {
  if(book.pin) return wealthById.get(book.pin)
  if(book.first[book.recent]===s.month) return wealthById.get(book.recent)
  return wealthRewards.find(g=>book.first[g.id]===undefined)||wealthRewards.at(-1)
}

function chooseWealthGoal(s,id) {
  if(id!=='next'&&!wealthById.has(id)) return
  const book=s.wealthGoals??=initialWealthGoals(s,wealth(s))
  if(id==='next') {
    delete book.pin
    delete book.recent
  } else book.pin=id
}

// Older workshops started with the same four equipment packages but kept no opening balance.
function foundingWealth(s) {
  return s.foundingWealth??({0:1050,1:1239,9:1097,16:1108})[s.foundingProduct??0]
}
function earnedWealth(s,capital=wealth(s)) {
  return bankAmount(capital-foundingWealth(s)-(s.finance?.equity||0)/100)
}
function updateWealthGoals(s,capital=wealth(s)) {
  const earned=earnedWealth(s,capital)
  if(earned>=1000&&!careerDone(s,'capital')) careerFirst(s,'capital',{amount:earned})
  if(s.ambition==='estate'&&capital>=s.ambitionAt) chooseAmbition(s,'auto')
  const book=s.wealthGoals??=initialWealthGoals(s,capital)
  const target=wealthGoal(s,book)
  let latest
  for(const g of wealthRewards) {
    if(g.at>capital) break
    if(book.first[g.id]!==undefined||!rewardEarned(s,g,capital)) continue
    book.first[g.id]=s.month
    if(g.id==='car1') careerFirst(s,'car',{amount:capital})
    if(g.id==='house1') careerFirst(s,'estate',{amount:capital})
    if(latest!==target) latest=g
  }
  if(latest) book.recent=latest.id

  // Hilde leaves one proof at most every other month. A missed threshold never reprints it.
  if(book.first[target.id]===undefined&&capital>=target.at*.85&&capital<target.at&&
      book.cards[target.id]===undefined&&!Object.values(book.cards).some(m=>m>=s.month-1)) {
    book.cards[target.id]=s.month
  }
}

function wealthCard(s) {
  const book=s.wealthGoals
  if(!book) return
  const goal=wealthGoal(s,book)
  if(book.cards[goal.id]===s.month&&book.first[goal.id]===undefined) return goal
}
