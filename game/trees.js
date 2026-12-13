'use strict'

// Keep the trees in world coordinates. Buying a plot must not move any of the other trees.
function treeLocations() {
  const trees=[[-5,6,194],[-5,9,142],[2,-6.5,215],[8,-6,196],[13,-4,207],[13,-1,155],[0,19,154],[4,20,167],[20,5,199]]
  for(const [x,y] of [[6,20],[3,23],[2,26],[4,28],[6,30],[11,31],[15,32],[22,20],[24,18.75],[27,19],[32,14],[32,11],[30,6],[24,6],[22,7],[-19,12],[-19,10],[-18,6],[-15,5],[-11,13],[-10,19],[-6,21]]) {
    trees.push([x,y,125+Math.abs(11*x+17*y)%51])
  }
  const random=randomStream(172)
  for(let i=0;i<55;i++) {
    const x=random()*36-17,y=random()*35-17

    // Keep the saplings between the estate hedge and the pond low enough to see the ice.
    if ((x<-6.8||y<-5||x>20||y>19) && (x<15||x>20) && (y<14||y>19)) {
      const bank=x>=-9&&x< -6&&y> -9&&y< -8
      trees.push([x,y,(130+random()*84)*(bank?.38:1)])
    }
  }
  return trees
}
const trees=treeLocations()

// Previously purchased parcels were already cleared in old saves. Only retain new acquisitions.
const originalTrunks=trees.map(([x,y])=>[Math.floor(x),Math.floor(y)]).filter(([x,y])=>owned({parcels:[]},x,y)).map(p=>cell(...p))
function standingTree(s,x,y) {
  const k=cell(x,y)
  return (originalTrunks.includes(k)||s.trunks?.includes(k))&&!s.felled?.includes(k)
}
function keepTrees(s,i) {
  const keys=new Set(s.trunks||[])
  for(const [a,b] of trees) {
    const x=Math.floor(a),y=Math.floor(b)
    if(plotAt(x,y)===i&&!(s.eastGate&&eastLane(x,y))) keys.add(cell(x,y))
  }
  s.trunks=[...keys]
}
