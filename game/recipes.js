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
  const inputs=partLists[id].map(type=>({type,product:componentFor(id,type),qty:1,unit:'set'}))
  productionRecipes[id]={id,tech:productTech(id),family,site,delivery,inputs,operations,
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
