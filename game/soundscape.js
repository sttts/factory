'use strict'

// The pitch changes with the actual machine setting, never with the player's fast-forward button.
const machineSounds={
  sensor:['tool',.12,1.43],fold:['rollers',.15,.8],rivet:['tool',.17,1.2],stamp:['workshop',.12,.86],
  assemble:['tool',.15,.84],straighten:['rollers',.22,.85],trim:['saw',.16,1.18],bundle:['rollers',.12,.84],inspect:['sewing',.12,.72],roll:['rollers',.14,1.16],
  saw:['saw',.19],plane:['saw',.15,.74],loom:['sewing',.22,.66],sew:['sewing',.19,1.08],
  turn:['tool',.19],mill:['tool',.19,1.34],rim:['tool',.17,1.53],engine:['tool',.17,.82],
  steel:['rollers',.26,.78],pulp:['rollers',.18],dye:['rollers',.15,.66],
  coat:['rollers',.12,1.2],glass:['rollers',.16,.54],print:['sewing',.09,.85],
  board:['sewing',.12,1.27],circuit:['sewing',.1,1.14],wire:['sewing',.12,.87]
}
const toolHits={
  fold:'clank',rivet:'press',bundle:'air',assemble:'wood',print:'paper',sensor:'air',
  stamp:'press',rubber:'press',mould:'press',cell:'press',recover:'clank',
  join:'sparks',weld:'sparks',auto:'sparks',wing:'sparks',hull:'sparks',
  coat:'air',mirror:'air',solar:'air'
}

function machineSound(machine,point,cycle,health,drive,hit,asset=machine) {
  if(asset.fitting) return
  const [name,level,base=1]=drive
  const rate=base*(1+.04*((asset.retrofit?.stage||1)-1))
  sustain(machine,name,point,level,rate)
  const phase=motionPhase(cycle)
  const phases=soundScene.phases
  const previous=phases.get(machine)
  phases.set(machine,phase)

  // The press reaches bottom dead centre halfway through the very same cycle used by drawPress.
  if(previous<.5&&phase>=.5) {
    if(hit) impact(hit,point,hit==='air'?.11:.43,rate*(.97+.06*Math.random()))
    if(health<40) impact('rattle',point,(46-health)/185,.85,.39)
  }
}

function workshopSounds(s,previous) {
  for(const p of s.presses) {
    if(p.removed||p.buildUntil>s.time) continue
    const point=equipmentPoint(p)
    if(p.state==='Läuft') {
      const rate=(p===s.presses[0]?.94:1.04)*(.8+.2*p.speed)
      const drive=machineSounds[p.operation]||['workshop',.135,rate]
      machineSound(p,point,p.phase,p.health,drive,p.operation?toolHits[p.operation]:'press')
    } else if(p.service>0&&p.mechanic!=null) {
      const mechanic=s.workers.find(w=>w.serial===p.mechanic)
      if(mechanic?.agent?.task==='Wartet die Presse'&&atStation(mechanic.agent)) impact('clank',point,.18,1.32,.82)
    }
  }
  for(const o of s.objects) {
    if(o.buildUntil>s.time) {
      if(!(o.buildStart>s.time)) {
        const tool=departments[o.type]||o.type==='press'||isFinisher(o.type)?'clank':'wood'
        impact(tool,equipmentPoint(constructionPose(s,o)),.2,1.12,.88)
      }
      continue
    }
    if(o.stopped) continue
    if(isFinisher(o.type)) {
      const line=o.lineId&&s.lines.find(l=>l.id===o.lineId)
      const main=activeFinisher(s)===o
      const jobs=line?[line]:main?activeStations(s):[]
      if(o.service>0||line?.service>0||main&&s.setup||line?.setup) {
        impact('clank',equipmentPoint(o),.16,1.28,.75)
        continue
      }
      const tools=cellTooling(line?.product??(main?s.product:o.tooling))?.tools||finishingArt[o.type.slice(7)]
      for(const [i,p] of jobs.entries()) if(p.state==='Läuft') {
        const tool=tools[line?.formed?1:i]||tools[0]
        machineSound(p,equipmentPoint(o),p.phase,o.health,machineSounds[tool]||['workshop',.12],toolHits[tool],o)
      }
    } else if(o.type==='press'&&o.lineId!=null) {
      const line=s.lines.find(l=>l.id===o.lineId)
      if(line?.state==='Läuft') machineSound(o,equipmentPoint(o),line.phase,o.health,['workshop',.12,.86+.13*line.speed],'press')
    } else if(departments[o.type]&&o.status==='Läuft'&&o.operator!==undefined) {
      machineSound(o,equipmentPoint(o),o.progress,o.health,machineSounds[o.type]||['workshop',.12],toolHits[o.type])
    } else if(o.type==='conveyor') {
      const id=conveyorLine(s,o)
      const line=id&&s.lines.find(l=>l.id===id)
      if((line||s.packSpeed>0)&&o===packingBelt(s,line)) sustain(o,'rollers',equipmentPoint(o),.095,.92)
    }
  }
  if(previous&&s.packing<previous.packing) impact('wood',equipmentPoint(s.fittings[1]),.21,1.24)
}

// Use the same materials shown on the receiving bed. The initial tin factory receives sheet metal.
function unloadSound(product,point) {
  const sector=products[product]?.sector
  if(product<3||['steel','road','sea','air'].includes(sector)) impact('metal',point,.59)
  else if(sector==='textile') impact('paper',point,.46,.71)
  else impact('wood',point,.59,.79)
}

// Measure displacement along the reverse direction, not the journey's return flag.
// A repaint of the same simulation tick should keep an existing pulse in phase.
function reverseAlarm(key,point,distance,rate) {
  const id='reverse:'+key
  const repaint=distance===0&&soundScene.previous?.time===motionTime(soundScene.game)
  if(distance>1e-6||repaint&&soundScene.loops.has(id)) sustain(id,'reverse',point,.12,rate)
}

function yardSounds(s,previous,frame) {
  const lift=liftPosition(s),point=[lift.x,lift.y,1]
  frame.lift=lift
  if(s.lift.blocked&&employee(s,7)&&!s.incident&&!s.strike) {
    frame.blockedSince=previous?.blockedSince??frame.time
    if(frame.time-frame.blockedSince>2) impact('forkHorn',point,.23,1,16)
  }
  if(s.lift.progress&&!s.lift.blocked&&!s.incident&&!s.strike) {
    const travel=Math.abs(Math.sin(s.lift.progress*2*Math.PI))
    sustain(s.lift,'forklift',point,.17,.75+.38*travel)

    // Project movement onto the counterweight direction, including during a turn.
    if(s.posts[7]!==null&&previous?.lift) {
      const backing=(lift.x-previous.lift.x)*Math.cos(lift.angle)+(lift.y-previous.lift.y)*Math.sin(lift.angle)
      reverseAlarm('lift',point,backing,1.12)
    }
  }
  if(previous&&frame.load!==previous.load) {
    impact('wood',point,.4,frame.load?1.13:.83)
    impact('air',point,.077,1.37)
  }

  // Parked fleet vehicles idle, but the permanent display truck at the dispatch bay has its engine off.
  const inbound=receivingPosition(s)
  if(inbound&&!roadVehicleAside(s,'receipt')) {
    frame.left=inbound.left
    const parked=inbound.left<=1.6&&s.purchase
    const bay=[inbound.x,inbound.y,1]
    sustain('inbound','diesel',bay,parked?.075:.19,parked?.82:1.17)
    if(s.purchase&&!parked) reverseAlarm('inbound',bay,previous?.left-inbound.left,.94)
    if(previous?.left>1.6&&parked) impact('air',[inbound.x,inbound.y],.17,.79)
  }
  if(previous&&previous.receipt!==s.lastReceipt) {
    const [x,y]=receivingBay(s.unloadAt,s)
    unloadSound(s.receipt?.product??previous.product,[x,y-1,.55])
  }
  const exit=dispatchMotion(s)
  if(exit&&exit.delivery!=='heavy') {
    const point=departurePoint(exit)
    const {delivery,f,age}=exit
    if(delivery==='rail') {
      sustain('axles','tool',point,.17,.62+f*.42)
      if(!age) impact('clank',point,.18,.76,1.4)
    } else if(delivery==='launch') {
      sustain('launch','diesel',point,.21,.53+.26*f)
      if(age&&age<1) impact('ship',point,.52,1.08,24)
    } else if(delivery==='flight') {
      const rate=Math.max(.68,.74+f*.47-age*.08)
      sustain('flight',exit.product===13?'diesel':'tool',point,.21,rate)
      sustain('slipstream','harbor',point,.16*f,rate*1.76)
    }
  }
  const outbound=shippingPosition(s)
  if(outbound.departure<5&&!roadVehicleAside(s,'shipment')) {
    frame.shippingY=outbound.y
    const bay=[outbound.x,outbound.y,1]
    const car=outbound.departure<2.5&&[12,53].includes(s.shipment?.id)
    sustain('outbound',car?'car':'diesel',bay,.2,1.18)
    reverseAlarm('outbound',bay,previous?.shippingY-outbound.y,.89)
  }
  const pickup=pickupPosition(s)
  if(pickup&&!sidePickup(s).roadRecovery) {
    frame.pickupX=pickup.x
    const bay=[pickup.x,pickup.y,1]
    sustain('pickup','diesel',bay,.14,pickup.x>sideGate[0]?1.1:.85)
    if(pickup.x>sideGate[0]) reverseAlarm('pickup',bay,previous?.pickupX-pickup.x,1.01)
  }
  const train=s.rail?.train
  if(train) {
    const x=railPosition(train)
    frame.trainX=x
    const engine=[x,railY,1]
    sustain(train,'diesel',engine,.26,x<railStop?.83:.64)
    reverseAlarm('train',engine,previous?.trainX-x,.77)
    if(x<railStop) sustain('tracks','tool',[x-railPitch,railY,1],.17,.73)
    if(train.unloaded>(previous?.unloaded??train.unloaded)) unloadSound(train.product,[x-railPitch*train.unloaded,railY])
  }
}

// Engine revs rise out of idle as the individual vehicle clears the lights, and fall on approach.
function engineSound(key,pose,diesel,elapsed) {
  const {x,y}=pose,positions=soundScene.positions
  const old=positions.get(key)
  positions.set(key,{x,y})
  const pace=old&&elapsed?Math.min(1,Math.hypot(x-old.x,y-old.y)/elapsed/2.5):0
  sustain(key,diesel?'diesel':'car',[x,y,.75],(diesel?.084:.057)*(1+pace),.79+.41*pace)
}

function streetSounds(s,previous,frame) {
  const elapsed=previous?frame.time-previous.time:0
  for(const car of s.network.traffic?.cars||[]) {
    if(car.lane>=2) continue
    const pos=streetBody(car,year(s)>=1980)
    if(inDistrictView(pos.x,pos.y,240)) engineSound(car,pos,false,elapsed)
  }
  for(const t of s.network.trips) if(!t.queued&&!t.roadRecovery) engineSound(t,tripPose(t),!!t.type,elapsed)
  if(s.visit&&!s.visit.roadRecovery) {
    const visit=visitWhere(s)
    frame.visitElapsed=s.visit.elapsed
    if(visit.stage==='road') engineSound(s.visit,visit.car,false,elapsed)
    if(visit.reverse&&!s.visit.waiting) reverseAlarm('visit',[visit.x,visit.y,.75],s.visit.elapsed-previous?.visitElapsed,1.19)
  }

  // The crew turns off the two-tone horn as soon as the engine reaches the fire.
  if(s.rescue?!roadVehicleAside(s,'rescue'):s.incident?.kind==='Feuer'&&!s.incident.brigade&&!roadVehicleAside(s,'fire')) {
    const age=s.rescue?gateTime(s,'rescue',s.rescue.start):fireAge(s)
    const {x,y}=s.rescue?ambulanceBody(age):fireBody(age)
    const moving=age<5||s.rescue&&age>14
    const point=[x,y,1]
    sustain('fire','diesel',point,moving?.19:.075,moving?1.19:.85)
    if(age<5) sustain('siren','siren',[x,y,1.6],.52)
    if(s.rescue) {
      frame.rescueX=x
      reverseAlarm('rescue',point,x-previous?.rescueX,.98)
    }
  }
}

function districtSounds(s) {
  for(const plant of s.network.plants) {
    const {product}=siteFor(plant)
    if(!plant.open||product!==undefined&&plant.owned&&!plant.started) continue
    const saw=product===9||product===10
    sustain(plant,saw?'saw':'workshop',plantPoint(plant.id),saw?.13:.105,saw?.91:.94)
  }

  // Sound the horn on entering the harbour, then only occasionally while a vessel remains in view.
  const tug=[tugX(motionTime(s)),30.75,.7]
  const freighter=[...mooring,1.1]
  const ship=soundAt(freighter).visible?freighter:soundAt(tug).visible?tug:null
  sustain('waves','harbor',freighter,.36)
  sustain('tug','diesel',tug,.12,.65)
  const horn=soundScene.horn
  if(!ship) {
    if(horn&&effects.has(horn)) fadeVoice(horn)
    soundScene.horn=null
  } else if(!horn||!effects.has(horn)) {
    soundScene.horn=impact('ship',ship,.55,ship===tug?1.21:1,36)
  }
}

function soundFrame(s) {
  if(!soundActive()||!soundBuffers.size) return
  if(soundScene?.game!==s) {
    stopScene()
    soundScene={game:s,loops:new Map(),sources:[],phases:new WeakMap(),positions:new WeakMap()}
  }
  const previous=soundScene.previous
  const frame={time:motionTime(s),month:s.month,incident:s.incident,packing:s.packing,load:liftCargo(s),
    receipt:s.lastReceipt,product:s.purchase?.product,unloaded:s.rail?.train?.unloaded}

  // An interruption in this hall must not stop traffic or the neighbours' workshops.
  if(previous&&previous.month!==s.month) impact('clock',equipmentPoint(s.fittings[0]),.24)
  if(s.incident?.kind==='Stromausfall'&&previous&&previous.incident!==s.incident) {
    impact('shutdown',powerPoint(s),.52)
  }
  if(!s.incident&&!s.strike) workshopSounds(s,previous)
  yardSounds(s,previous,frame)
  streetSounds(s,previous,frame)
  districtSounds(s)
  mixScene(soundScene)
  soundScene.previous=frame
}
