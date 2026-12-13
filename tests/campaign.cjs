// Both long campaigns pay for extraction only where the current machine actually needs it.
module.exports=`
  function ventilate(s) {
    if(s.money<=130||s.remodel||!products[s.product].exhaust) return
    const source=activeFinisher(s)||s.presses[0]
    if(connectedFans(s).some(f=>fanDistance(f,source)<=fanReach)) return
    const quote=traceExhaust(s,source)
    if(quote.issue||!quote.items.length) return
    const plan=newRemodel(s)
    if(!editRemodel(plan,{kind:'pair',quote})) orderRemodel(s,plan)
  }
`
