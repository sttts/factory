'use strict'

// The same action can either open or cancel a route. Match labels before and after localization.
function helpLabelStartsWith(button,label) {
  const text=button?.textContent?.trim()
  return text?.startsWith(label)||text?.startsWith(tr(label))
}

// Keep the first argument of compound commands such as appointment:buy:3.
function actionHelp(command,arg='',button) {
  const sub=String(arg).split(':')[0]
  let key=command+':'+sub
  if(command==='tradePress') key=button?.closest?.('.window')?.dataset?.kind?.startsWith('trade')?'sellPress':'buyPress'
  else if(command==='equity'&&!['cancel','confirm'].includes(sub)) key=Number(sub)>0?'issueShares':'repurchase'
  else if(command==='shares') key=Number(sub)>0?'buyStake':'sellStake'
  else if(command==='buyLot') key=helpLabelStartsWith(button,'Direktkauf')?'directLot':'openAuction'
  else if(command==='shuttle') key=helpLabelStartsWith(button,'Linie einstellen')?'cancelRoute':'monthlyRoute'
  else if(command==='lawyers') key=Number(sub)>0?'addLawyer':'dropLawyer'
  else if(command==='declare') key=Number(sub)===100?'declareAll':'understate'
  else if(command==='talks') key=helpLabelStartsWith(button,'Pausen versetzen')?'stagger':'together'
  const text=dialogHelp.get(key)??dialogHelp.get(command)
  return text?tr(text):''
}
