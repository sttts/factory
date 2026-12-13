'use strict'

// A works can buy parts, never the final work itself. Founding lines also keep their original family.
const finishFamilies={
  press:{name:'Dosenlinie',products:[]},
  metal:{name:'Form- und Schneidlinie',products:[]},
  assembly:{name:'Montagebank',products:[]},
  electronics:{name:'Elektronikprüfplatz',products:[]},
  wood:{name:'Holzlinie',products:[]},
  paper:{name:'Druck- und Papierlinie',products:[]},
  furniture:{name:'Möbelbank',products:[]},
  textile:{name:'Textillinie',products:[]},
  vehicle:{name:'Fahrzeugmontage',products:[]},
  aircraft:{name:'Flugzeughalle',products:[]},
  shipyard:{name:'Werft',products:[]}
}

// Purchased stock, a prepared set or a kit from another job can fill a single interchangeable slot.
// Separate grades such as the veneer on a wardrobe or the upholstery on a sofa remain distinct.
const rawSlots={10:'plane',17:'sew',26:'pulp'}
function substitutesRaw(id,type) {
  return rawSlots[id]===type
}

// Tooling gives a standard blank its final form. Keep the specific job visible in the order and catalogue.
const partNames={
  18:{stamp:'Schirmgestänge'},
  20:{stamp:'Spiegelgehäuse'},
  23:{stamp:'Tischbeschläge'},
  24:{stamp:'Scharniere und Griffe'},
  26:{stamp:'Buchdeckel'},
  38:{rubber:'Dichtungssätze'},
  40:{circuit:'Unbestückte Platinen',stamp:'Kontaktleisten'},
  50:{wire:'Generatoren'}
}
function recipeInputName(id,type) {
  return type==='blank'?products[id].material:partNames[id]?.[type]||departments[type][3]
}

// A department cycle makes one set per saleable unit. Quantities describe sets, never single tyres or cells.
function recipeInput(id,type) {
  const product=type==='blank'?null:componentFor(id,type)
  const replacesRaw=substitutesRaw(id,type)
  const raw=type==='blank'||replacesRaw
  const alternatives=[]
  if(raw) alternatives.push({kind:'stock',product:id})
  if(product!==null) alternatives.push({kind:'kit',product})
  if(type!=='blank') alternatives.push({kind:'parts',type,machines:machineChain(type)})
  if(!raw) alternatives.push({kind:'purchase',type})
  return {type,product,raw,replacesRaw,name:recipeInputName(id,type),qty:1,unit:'set',alternatives}
}

// A shared upstream machine must make a separate blank for each downstream branch that consumes one.
function preparationStages(types,parts) {
  const stages=[]
  for(const type of types) {
    const input=types.indexOf(departments[type][5])
    stages.push({type,input,count:0,depth:input<0?0:stages[input].depth+1})
  }
  const kit=parts.map(type=>types.indexOf(type))
  for(const part of kit) for(let i=part;i>=0;i=stages[i].input) stages[i].count++
  return {stages,kit,duration:Math.max(-1,...stages.map(stage=>stage.depth))+2}
}

// Product IDs, never research IDs. The last two tools are serial except for the two sets of matching dies.
// Each output counts as one commercial unit, e.g. one roll, a matched tyre set or one finished vehicle.
const productionRecipes=[]
function defineRecipe(id,family,first,second,unit='piece',site=null) {
  if(!products[id]||productionRecipes[id]||!Object.hasOwn(finishFamilies,family)) throw Error('Invalid production route '+id)
  const delivery={dock:'launch',rail:'rail',airfield:'flight',heavy:'heavy'}[site]||'truck'
  const cycle=cycleTime(id)
  const paired=family==='press'
  const operations=[first,second].map((key,i)=>({
    key,station:i,family,after:i&&!paired?[first]:[],labour:1,cycle,yield:1
  }))
  const inputs=partLists[id].map(type=>recipeInput(id,type))
  if(!inputs.some(input=>input.replacesRaw)) inputs.unshift(recipeInput(id,'blank'))
  const workshop=preparationStages(toolChains[id],partLists[id])
  const tech=productTech(id)
  productionRecipes[id]={id,tech,family,site,delivery,inputs,operations,workshop,
    requirements:requirements(tech),uses:downstream[id],components:ingredients[id],hazards:waterProfile(id),
    unit,yield:1,setup:Math.ceil(4*cycle),cycle,paired}
  finishFamilies[family].products.push(id)
}

defineRecipe(0,'press','drawBottom','stampLid')
defineRecipe(1,'metal','foldShell','rivetFittings')
defineRecipe(2,'press','drawPrintedBottom','lacquerLid')
defineRecipe(3,'assembly','fitLiner','sealAndLeakTest')
defineRecipe(4,'assembly','mountRotor','fitGuardAndSpin')
defineRecipe(5,'electronics','solderClock','tuneRadio')
defineRecipe(6,'electronics','mountMeasuringHead','calibrateInstrument')
defineRecipe(7,'electronics','wireMeter','calibrateAndSeal')
defineRecipe(8,'assembly','sortRecoveredParts','assembleAndVerifyModule')
defineRecipe(9,'wood','trimBoards','seasonAndBundle','bundle')
defineRecipe(10,'furniture','cutAndDrillChair','glueChair')
defineRecipe(11,'assembly','joinCycleFrame','mountDriveAndRoadTest')
defineRecipe(12,'vehicle','paintBody','fitDriveAndInspect')
defineRecipe(13,'aircraft','joinAndRigAirframe','fitPropellerAndInspect','piece','airfield')
defineRecipe(14,'shipyard','joinSteelHull','outfitAndLaunch','piece','dock')
defineRecipe(15,'metal','straightenProfile','cutAndGaugeBeam')
defineRecipe(16,'textile','inspectCloth','windRoll','roll')
defineRecipe(17,'textile','cutShirt','sewAndPress')
defineRecipe(18,'textile','sewCanopy','fitAndTestFrame')
defineRecipe(19,'metal','formCarcass','cureAndInspect','set')
defineRecipe(20,'metal','grindInsert','mountAndAlignMirror','set')
defineRecipe(21,'assembly','fitRotatingParts','testEngine')
defineRecipe(22,'metal','paintCycleFrame','fitWheelsAndBrakes')
defineRecipe(23,'furniture','trimPanelEdges','mountDeskTop')
defineRecipe(24,'furniture','sizeAndDrillPanels','hangDoorsAndFinish')
defineRecipe(25,'paper','pressAndDryWeb','windPaper','roll')
defineRecipe(26,'paper','printAndFold','bindAndTrim')
defineRecipe(27,'metal','coolSheet','cutAndInspectGlass','sheet')
defineRecipe(28,'assembly','alignNeedleDrive','testStitch')
defineRecipe(29,'textile','cutAndSewDenim','rivetAndWash')
defineRecipe(30,'textile','sewCoatedCloth','sealSeams')
defineRecipe(31,'furniture','joinSofaFrame','upholster')
defineRecipe(32,'shipyard','fitDeck','installDriveAndLaunch','piece','dock')
defineRecipe(33,'vehicle','joinChassisAndCab','fitBodyAndInspect')
defineRecipe(34,'vehicle','mountTransmission','testHydraulics')
defineRecipe(35,'vehicle','fitWagonBody','mountAndGaugeBogies','piece','rail')
defineRecipe(36,'aircraft','joinFuselage','fitCabinAndInspect','piece','airfield')
defineRecipe(37,'assembly','connectCoolantLoop','testSealAndCooling')
defineRecipe(38,'assembly','mountDrumAndDrive','plumbAndCycle')
defineRecipe(39,'electronics','wireDisplay','tunePicture')
defineRecipe(40,'electronics','etchTracks','populateAndTestBoard')
defineRecipe(41,'assembly','alignBedAndGuides','fitControlAndCalibrate')
defineRecipe(42,'metal','turnRim','finishAndBalance','set')
defineRecipe(43,'metal','joinWeatheringSteel','fitLocksAndGauge')
defineRecipe(44,'shipyard','craneHullSections','fitCargoGearAndLaunch','piece','dock')
defineRecipe(45,'electronics','mountMainboard','wireAndBoot')
defineRecipe(46,'assembly','assembleAxes','programAndCalibrate')
defineRecipe(47,'metal','joinAlloyFrame','fitSuspensionAndWheels')
defineRecipe(48,'electronics','wireHandset','testRadio')
defineRecipe(49,'electronics','connectCells','laminateAndTest')
defineRecipe(50,'assembly','joinTowerSections','testNacelle','set','heavy')
defineRecipe(51,'electronics','fitHingesAndDisplay','connectAndBoot')
defineRecipe(52,'electronics','groupCells','testPack')
defineRecipe(53,'vehicle','finishLightBody','fitElectricDriveAndTest')
defineRecipe(54,'metal','fitCycleDrive','testAssist')
defineRecipe(55,'electronics','bondTouchscreen','sealAndTestPhone')
defineRecipe(56,'assembly','alignPrintAxes','calibrateAndPrint')
defineRecipe(57,'assembly','fitRotorsAndAvionics','testFlight')
defineRecipe(58,'assembly','joinHeatCircuit','pressureAndHeatTest')
defineRecipe(59,'shipyard','joinAlloyHull','commissionAndLaunch','piece','dock')
defineRecipe(60,'aircraft','bondCompositeSections','fitElectricMotorsAndInspect','piece','airfield')
defineRecipe(61,'textile','dyeReclaimedCloth','cutAndSewJacket')

function productionRecipe(id) {
  return Number.isInteger(id)?productionRecipes[id]??null:null
}

// Keep reverse indexes next to the definitions. The district simulates batches of the same upstream stages.
const worksRecipes=productionRecipes.map(route=>route.workshop)
const machineProducts=Object.fromEntries(Object.keys(departments).map(type=>[
  type,productionRecipes.filter(route=>route.workshop.stages.some(stage=>stage.type===type)).map(route=>route.id)
]))
const technologyUses=techniques.map((_,tech)=>({
  products:productionRecipes.filter(route=>route.tech===tech).map(route=>route.id),
  next:techniques.flatMap((_,id)=>requirements(id).includes(tech)?[id]:[]),
  machines:Object.keys(departments).filter(type=>departments[type][2]===tech)
}))

// These pre-migration workshops may have a prepaid batch or a partially delivered part on the old route.
const legacySlots={
  24:['plane','join'],
  40:['board'],
  41:['mill','board','engine'],
  56:['print','mill','sensor']
}
function legacyRecipeSlots(id) {
  return legacySlots[id]??partLists[id]
}

// Convert work already paid for without restarting a batch or changing its saleable quantity.
function convertWorkshopTools(shop,id) {
  const prior=Object.fromEntries(shop.tools.map(t=>[t.type,t]))
  const remap={40:{stamp:'board'},41:{turn:'steel',wire:'engine'},56:{stamp:'print'}}
  const {stages,kit}=worksRecipes[id]
  shop.tools=stages.map(({type,count})=>{
    const from=prior[remap[id]?.[type]||type]
    let {progress,paused}=from

    // One hardware set now replaces two successive metalworking operations.
    if(id===24&&type==='stamp') {
      progress=(progress+prior.join.progress)/2
      paused||=prior.join.paused
    }
    return {type,paused,progress,stock:progress===1?count:0}
  })

  // A changed split may put a formerly consumed blank back in a bin or divide two blanks between tools.
  for(const [i,{input,count}] of stages.entries()) {
    if(input>=0&&shop.tools[i].progress) shop.tools[input].stock-=count
  }
  if(shop.assembly) for(const i of kit) shop.tools[i].stock--
}

function restoreOldWorkshopRoutes(s,fail) {
  restoreMaterialInputs(s,fail)
  if(!Array.isArray(s.network?.plants)||s.network.branches&&!Array.isArray(s.network.branches)) fail()
  for(const p of allPlants(s)) {
    if(!p?.shop) continue
    const id=siteFor(p).product
    const parts=legacySlots[id]
    if(!parts) continue
    const tools=p.shop.tools
    if(!Array.isArray(tools)) fail()
    const current=worksRecipes[id].stages
    if(tools.length===current.length&&tools.every((t,i)=>t?.type===current[i].type)) continue
    const types=[...new Set(parts.flatMap(machineChain))]
    validateShop(p,fail,preparationStages(types,parts))
    convertWorkshopTools(p.shop,id)
  }
}
