// Capture the visible beats, not translations. No prop has a written punch line.
const model=require('./model.cjs')
const routes={
  reception:['Hilde Band','Reception desk with no visitor or open message'],
  director:['Director','Seated behind the private desk'],
  care:['Operator','No work, servicing a worn machine'],
  wipe:['Operator','Cleaning during downtime'],
  read:['Worker','Long enough without work to read'],
  doze:['Worker','Extended idle period before the camp bed'],
  notes:['Researcher','On duty, taking research notes'],
  break:['Colleague','Standing conversation or break'],
  smoke:['Smoker','At the smoking spot with a permitted break'],
  dispatch:['Driver','At the parked outbound lorry'],
  inspector:['Inspector','In the aisle after an actual audit']
}

// Each row names one event, the change in the prop and the reaction before work resumes.
const storyboard={
  carriage:['Typing','The carriage runs out of space','The lever snaps back','Hilde recoils at the bell'],
  carbon:['Live order','One carbon set','The pages fan out in three colours','Hilde stamps the copy and aligns the sheets'],
  facsimile:['Live order','A fax slips through the rollers','The paper reaches past the desk','Hilde rescues the dangling tail'],
  'mouse-cord':['Computer on desk','The mouse moves away','The spiral cord pulls it back','Hilde catches it'],
  sticky:['Applicant waiting','One adhesive note','More notes stick to each other','Hilde peels them back off'],
  'in-tray':['Multiple applicants','A leaning stack','The upper half tilts','Hilde levels the pile'],
  'stamp-pad':['Live order','The stamp rises','The pad meets the form','Hilde examines the fresh impression'],
  'clip-chain':['Research in progress','One paper clip','A chain drops from her fingers','Hilde winds it back up'],
  calendar:['Outstanding inspection','A desk calendar','Several pages fan out','Hilde locates the circled date'],
  bills:['Overdrawn account','An envelope','The bill pops back out','Hilde pushes it back in'],
  'empty-purse':['Negative cash','A closed purse','A moth escapes','The director checks the empty lining'],
  ink:['Signing by hand','Pen and ink well','A spray of blue drops','The director steadies the pen'],
  'adding-tape':['Outstanding debt','An adding machine roll','The tape extends past eye level','The director tries to follow it'],
  keys:['Executive car tier','A key ring','Keys swing in opposite directions','The director shows off the glint'],
  tie:['Improved wardrobe','A spare tie','The tail unrolls to a ridiculous length','The director gathers it back up'],
  'pocket-watch':['Overtime','A brass watch','The lid flips open','The director checks the extra hours'],
  'red-graph':['Economic crisis','A falling chart','The graph sinks below the paper','The director pulls it back aboard'],
  loop:['Diamond ring earned','A cut stone','A jeweller’s lens closes in','The director blinks at the sparkle'],
  spanners:['Maintenance','Nested spanners','Three sizes fan out','The operator folds away the wrong ones'],
  oiler:['Maintenance','A hand oiler','The pump releases a single drop','The operator rights the can'],
  mirror:['Polishing','A cloudy mirror','A face emerges','The cleaner admires the shine'],
  feather:['Cleaning','A feather duster','The feathers tickle a nose','The worker shakes the duster free'],
  broadsheet:['Reading','A folded paper','The pages unfold beyond arm’s length','The worker wrestles it shut'],
  crossword:['Reading','A newspaper puzzle','The pencil spins around','The reader marks the square'],
  origami:['Reading','A loose clipping','The clipping becomes a paper plane','The reader catches the glider'],
  alarm:['Dozing','A silent bedside clock','Both bells rattle','The sleeper jolts and quiets the bells'],
  pillow:['Dozing','A small cushion','The cushion squashes under a heavy head','The sleeper lifts their head'],
  compass:['Research work','A closed compass','The legs open far too wide','The researcher narrows the span'],
  scroll:['Research work','A tightly wound plan','The sheet opens to reveal a drawing','The researcher grabs the curling edge'],
  sugar:['Coffee break','A sugar tower','The cubes topple in sequence','The colleague steadies the cup'],
  sandwich:['Food break','A three-layer sandwich','The filling slides sideways','The colleague catches the layers'],
  apple:['Food break','A ripe apple','The apple tumbles into a bite','The colleague finds only the core'],
  flask:['Hot drink','A vacuum flask','Steam lifts the lid','The colleague catches it'],
  spoon:['Coffee break','A spoon stirs','The spoon shoots towards the nose','The colleague lowers it gingerly'],
  pretzel:['Food break','A pretzel','The knot turns upside down','The colleague examines the other side'],
  teabag:['Tea break','A tea bag','The string tugs the tag up','The colleague dips the bag again'],
  seconds:['Staff meal bought this month','A lunch plate','A stack appears beneath it','The diner balances all the plates'],
  match:['Smoking permitted','An open matchbox','Several spent matches fan out','The smoker checks each tip'],
  'smoke-ring':['Smoking permitted','A lit cigarette','Three expanding rings','The smoker watches them dissipate'],
  map:['Paper atlas era','A folded map','The creases reverse the route','The driver refolds the map'],
  'carbon-copy':['Order in progress','A delivery slip','One signed copy peels off','The driver realigns the set'],
  barcode:['Goods loaded','A handheld scanner','The beam finds the striped label','The driver corrects the angle'],
  string:['Goods loaded','A spool of twine','The thread tangles in loops','The driver reels it back in'],
  sundial:['Waiting for first load','A wristwatch','A tiny flag rises','The driver resets the flag'],
  manifest:['Order in progress','A clipboard','A long row of labels emerges','The driver tucks them away'],
  eyeglass:['Inspection','A magnifying glass','One eye fills the lens','The inspector lowers the glass'],
  tape:['Inspection','A tape measure','The blade shoots out','The inspector flinches on retraction'],
  pencil:['Inspection','A freshly sharpened pencil','The lead breaks','The inspector produces a spare'],
  glove:['Visible grime on a machine','A white glove','Dust marks appear on the fingertips','The inspector examines the spots'],
  abacus:['Tax audit','A wooden counting frame','Rows of beads race across','The official checks the result']
}

module.exports=()=>Array.from(model(`
  Object.entries(visualRoles).flatMap(([role,entries])=>entries.map(([id,,first=1950,last])=>[id,role,first,last]))
`,['sprites/moments']),([id,role,first,last])=>{
  const [speaker,route]=routes[role]
  const [trigger,...frames]=storyboard[id]
  return {id:'visual.'+id,category:'sequence',speaker,route,era:last?first+'–'+last:first+'+',trigger,frames}
})
