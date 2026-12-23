'use strict'

// Explicit follow-up questions use the player's tip preferences, never the simulation random stream.
// Historic notes stay verbatim. New answers are selected only when the player asks.
const deskTopics={
  ...readingTips,
  cash:['Zahlungskalender','panel:cash'],
  people:['Belegschaft','panel:crew'],
  lab:['Forschung','panel:lab'],
  rivals:['Beteiligungen','panel:exchange']
}
const deskTitles={pair:'Maschinen',stock:'Lieferanten',door:'Schicht & Pausen',buffer:'Zwischenlager',pace:'Taktgeber',wear:'Wartung'}
const deskReplies=Object.fromEntries(Object.entries(deskTopics).map(([id,[,,original]])=>[id,original?[original]:[]]))
const deskGroups={
  cart:'cart table0 table1',door:'shift',parts:'parts component',stock:'market suppliers purchase',
  buffer:'storage',pace:'production',wear:'press0 press1 object',orders:'order product volumes',
  cost:'estimate',shipping:'shipping',cash:'bank account cash stats tax',lab:'lab labTree labSheet labMachines patents',
  rivals:'exchange plant district visit rivals',people:'crew staff hire worker union pay management'
}
function deskHeading(key) {
  return deskTitles[key]||deskTopics[key][0]
}

// A lecture on orders would be unhelpful when a click was about a broken machine.
function questionAt(s,win) {
  const kind=productionDesk(win)?win.deskTab==='issues'?'constraints':'production':win?.dataset.kind
  if(win?.readingPage!=null) return s.hilde?.reading?.[win.readingPage]?.key
  if(kind==='production'&&win?.review?.graph) {
    const n=win.review.node
    if(n===win.review.drum&&n.id==='cart') return 'cart'
    if(n.id==='lift'||n.id==='order') return 'shipping'
    if(n.id.startsWith('stock:')) return 'stock'
    if(n.id.startsWith('obj:')) return 'parts'
  }
  if(kind==='constraints'||win?.review&&!win.review.graph||kind==='production') {
    const row=win?.review?.rows[win.review.index]||floorReview(s,null,true)[0]
    if(row) return topicForScene(row.scene)
  }
  if(kind==='cart'&&s.cart.stopped) return 'door'
  if((kind==='press0'||kind==='press1')&&!finishingLine(s)&&s.presses[+kind.at(-1)].health>40) return 'pair'
  if(kind==='constraints') return 'again'
  return Object.keys(deskGroups).find(key=>deskGroups[key].split(' ').includes(kind))
}

function topicForScene(scene) {
  if(scene.cause==='door') return 'door'
  if(scene.cause==='repair') return 'wear'
  if(scene.cause==='staff') return 'people'
  if(scene.id==='cart') return 'cart'
  if(scene.id==='lift') return 'shipping'
  if(scene.id.startsWith('stock:')) return 'stock'
  if(scene.id.startsWith('part:')) return 'parts'
  return scene.cause==='pace'?'pace':'again'
}

// Offer a single observation per chapter. A reminder follows the original bottleneck across months.
function readingCall(s) {
  const g=s.guidance
  if(!s.job||!s.deliveries||s.design||s.trial||s.month<1||g.muted.includes('reading')) return
  const pending=[g.call?.key,g.interrupted?.key,...Object.keys(g.reminders||{})].find(key=>key?.startsWith('reading.'))
  const chapter=pending?Number(pending.split('.')[1]):s.month<=3?0:s.month<=6?1:2
  const prefix='reading.'+chapter+'.'
  if(!pending&&(s.month>12||guidanceLevel(s,hintBook.off)>0||hintBook.seen.includes('event:hilde-reading-'+chapter)||
    g.history.some(n=>n.key.startsWith(prefix)))) return

  // Use the same main line and 30-day evidence as the linked report. Ignore brief handovers.
  const row=floorReview(s,null,true)[0]
  if(!row||row.time<secondsPerDay||row.scene.product!==s.product) return
  const key=prefix+row.key.replace(/[:/]/g,'.')
  if(pending&&pending!==key) return
  return {key,topic:'reading',rank:30,face:'proud',chapter,row,lesson:topicForScene(row.scene)}
}

// Put the measured delay and a practical next step ahead of the joke.
function readingContent(s,item) {
  const {row,chapter,lesson}=item
  const heading=tr(reviewSubject(s,row.scene))+' · '+tr('Letzte 30 Tage')
  const days=row.time===secondsPerDay?tr('1 Tag'):deskDays(row.time)
  const delay=tr('Hier hat die Linie {0} verloren.').replace('{0}',days)
  const advice=readingSteps[lesson]||readingSteps.again
  const aside='<div class="call-status">'+bookRemarks[chapter]+'</div>'
  const actions=[guidanceButton('do-review','Engpass zeigen','view',true),guidanceButton('do-book','Frag Hilde')]
  return callBody(hildePortrait(item.face),heading,delay+' '+tr(advice),aside,actions)
}

function openReadingCall(s,item,id) {
  const live=readingCall(s)
  if(live?.key!==item.key) return false
  if(id==='book') askAtDesk(s,null,live.lesson)
  else if(id==='review') {
    openPanel('constraints')
    turnDesk(s,panels.lastElementChild,'issues',0,MONTH)
  } else return false
  return true
}

// Randomise only the dialogue. Recent choices stay in this tab, outside the game's random stream.
const recentHildeLines=new WeakMap()
function hildeChoice(pool,skip) {
  const recent=recentHildeLines.get(pool)||[]
  const avoid=[...new Set([skip,...recent].filter(Number.isInteger))].slice(0,Math.min(3,pool.length-1))
  const candidates=pool.map((_,i)=>i).filter(i=>!avoid.includes(i))
  const index=candidates[Math.floor(Math.random()*candidates.length)]
  recentHildeLines.set(pool,[index,...recent.slice(0,2)])
  return index
}

function hildeReply(s,key,follow=false,fromNote=false) {
  const pool=deskReplies[key]
  if(!hintBook.questions||typeof hintBook.questions!=='object'||Array.isArray(hintBook.questions)) hintBook.questions={}
  const seen=hintBook.questions,prior=seen[key]
  const scene=floorReview(s,null,true).find(row=>topicForScene(row.scene)===key)?.scene
  const stamp=scene&&[scene.product,scene.id,scene.cause].join('/')
  const again=stamp&&stamp===prior?.stamp&&(s.month>prior.month||scene.start>prior.start)
  const aside=again?(key==='cart'?'Die beiden kennen wir doch. Der Wagen und die Warteschlange.':
    'Im Monatsrückblick steht wieder derselbe Engpass.'):follow&&prior?.index===pool.length-1&&stamp?
    'Der Engpass hat seine eigene Akte. Ich brauchte einen dickeren Ordner.':''
  const archived=readingTips[key]&&s.hilde?.reading?.some(n=>n.key===key)
  const index=hildeChoice(pool,fromNote||!prior&&archived?0:prior?.index)
  seen[key]={index,stamp,start:scene?.start,month:s.month}
  storeHints()
  return {key,aside,index,face:['listen','brow','proud','laugh'][index]}
}

// The phone list hides the selected research sheet until a project is opened.
function visibleLabPreview(win) {
  const flow=win?.lab&&win.querySelector('.lab-flow')
  if(flow?.offsetWidth) return {id:win.lab.id,machine:flow.dataset.key}
}

function askAtDesk(s,win,key) {
  const example=key==='lab'&&visibleLabPreview(win)
  const created=!$('#win-reception')
  if(win?.dataset.kind!=='reception') openPanel('reception','handbook')
  const target=panels.lastElementChild
  if(target?.dataset.kind!=='reception') return
  const scroll=target.querySelector('.content').scrollTop
  target.handbook={created,scroll}
  if(example) target.handbook.answer={key,example,face:'listen',index:0}
  else if(Object.hasOwn(deskReplies,key)) target.handbook.answer=hildeReply(s,key)
  else target.handbook.index=true
  refreshBook(target)
}

// Include common names for the fault as well as the official names of the controls.
const deskAliases={
  cart:'Stau Logistik Abtransport Laufweg',door:'Stau Durchgang Tür Pausen',pair:'Fertigung Teile',
  parts:'Materialfluss Zulieferer Vorprodukte',stock:'Einkauf Material fehlt Nachschub',
  buffer:'Engpass Puffer Buffer',pace:'Takt und Puffer Drum Buffer Rope Engpasstakt Freigabe',
  wear:'Maschinen Ausfall Zustand Reparatur',orders:'Kunde bestellen',cost:'Marge Gewinn Kosten',
  shipping:'LKW Lieferung Abholung',again:'Bottleneck Engpass Umbau Theory of Constraints',
  cash:'Geld Bank Kredit Zinsen Cashflow',people:'Lohn Personal Mitarbeiter',lab:'Technologie Forschung Patent',
  rivals:'Übernahme Konkurrenz Börse Aktien'
}
function searchDesk(input) {
  const win=input.closest('.window')
  win.handbook.search=input.value
  const phrase=input.value.toLocaleLowerCase().trim()
  let found=0
  for(const item of win.querySelectorAll('[data-entry]')) {
    const key=item.dataset.entry
    const terms=[item.textContent,tr(deskTopics[key][0]),...deskReplies[key].map(tr),
      language==='de'?deskAliases[key]:''].join(' ').toLocaleLowerCase()
    const match=phrase.split(/\s+/).every(word=>terms.includes(word))
    item.hidden=!match
    if(match) found++
  }
  win.querySelector('.book-empty').hidden=!!found
}

function refreshBook(win) {
  panels.layoutKey=null
  updateUI(true)
  const content=win.querySelector('.content')
  const search=content.querySelector('.book-search')
  content.scrollTop=0
  if(search) {
    search.value=win.handbook.search||''
    searchDesk(search)
    if(!matchMedia('(pointer:coarse)').matches) search.focus({preventScroll:true})
  }
}

function deskBrowse(s,win,key) {
  const file=win.handbook??={scroll:win.querySelector('.content').scrollTop}
  if(key==='index') file.index=true
  else if(key==='back') file.index=false
  else if(key==='closed') {
    delete win.handbook
    if(file.created) return act(win,'close')
    updateUI(true)
    win.querySelector('.content').scrollTop=file.scroll
    return
  } else if(key==='original') file.original=true
  else {
    const topic=key==='more'?file.answer?.key:key
    if(!Object.hasOwn(deskReplies,topic)) return
    file.index=false
    file.answer=hildeReply(s,topic,key==='more',file.original&&topic===file.answer?.key)
  }
  if(key!=='original') file.original=false
  refreshBook(win)
}

function deskIndex(s,file) {
  const list=Object.keys(deskTopics).map(key=>{
    const archived=s.hilde?.reading?.some(n=>n.key===key)
    return '<button data-entry="'+key+'" data-action="deskBook:'+key+'"><span>'+deskHeading(key)+'</span>'+(archived?' ✓':'')+'</button>'
  }).join('')
  return '<div class="drum-head"><strong>Hildes Handbuch</strong>'+button(file.answer?'Zurück':'Fertig',file.answer?'deskBook:back':'deskBook:closed')+'</div>'+
    '<input type="search" class="book-search" placeholder="'+tr('Suche')+'" aria-label="Suche" autocomplete="off">'+
    '<div class="book-index">'+list+'</div><p class="book-empty" hidden>Keine Treffer</p>'
}

function labAdvice({quote:q,flow,stage}) {
  if(!flow) return 'Für die Versandprognose fehlen mir gerade verlässliche Zahlen. Den Einbau bezahlen Sie extra.'
  if(stage==='pack'&&q.nextBottleneck==='Fertigung'&&!q.gain)
    return 'Die Fertigung liefert zu wenig Teile. Mit dem schnelleren Packtisch wären wir bloß früher mit dem Warten dran.'
  if(stage==='pack'&&q.nextBottleneck==='Teilewagen'&&q.gain>0)
    return 'Mit dem schnelleren Packtisch schaffen wir mehr. Dann bestimmt der Teilewagen, wie viel am Lkw ankommt.'
  return q.gain>0?'Ich habe denselben Auftrag mit und ohne das neue Teil durchgerechnet. Erst nach dem Einbau kann diese Maschine mehr zum Versand beitragen.':
    'Die Maschine wird schneller. Für diesen Auftrag kommt aber genauso viel am Lkw an. Prüfen Sie zuerst den Engpass.'
}

// Recalculate for the chosen machine even if another is now a better buy.
function explainLabPreview(s,{id,machine}) {
  const preview=researchRetrofitPreview(s,id,machine)
  if(!preview) return
  const {quote:q,flow}=preview
  const {cost,total}=researchGoalPlan(s,id)
  const details=row(q.name,q.next+' · '+retrofitChange(q.rate,q.nextRate))+
    (total?row('Forschungsweg',mark(cost)+' · '+total+' Mon.'):'')+
    row('Einbau',mark(q.price)+' · '+retrofitTime(q))+
    (cost?row('Forschungsweg und Einbau',mark(cost+q.price)):'')+
    (flow?row('Versand pro Monat',researchChange(q.before,q.after)):'')+
    row('Engpass',q.nextBottleneck)
  return {text:labAdvice(preview),details}
}

function deskPage(s,file) {
  if(file.index) return deskIndex(s,file)
  const {key,index,face,aside,example}=file.answer
  const [label,action]=deskTopics[key]
  const archived=s.hilde?.reading?.findIndex(n=>n.key===key)??-1
  const note=file.original&&archived>=0
  const preview=example&&explainLabPreview(s,example)
  const text=note?readingTips[key][2]:preview?.text||deskReplies[key][index]
  const ps=note?readingPostscript[archived+1]:aside
  const header='<div class="drum-head"><strong>'+deskHeading(key)+'</strong>'+button('Nachschlagen','deskBook:index')+'</div>'
  const details='<div class="hilde-speech drum-guide">'+hildePortrait(face)+'<div><strong>Hilde Band</strong>'+
    '<p>„'+tr(text)+'“</p></div></div>'
  const extra=ps?'<p class="reading-ps">'+tr(ps)+'</p>':''
  const original=archived>=0&&!note?button('Hildes Randnotizen','deskBook:original'):''
  const date=note?'<small>'+dateAt(s.hilde.reading[archived].month)+'</small>':''
  const next=preview?.details||readingShortcut(s,key)+group(button(label,action),original)
  return '<section class="floor-report drum-sheet lesson reading">'+header+date+details+extra+next+
    '</section>'+group(button('Noch ein Tipp','deskBook:more'),button('Fertig','deskBook:closed'))
}

document.addEventListener('input',e=>{
  if(e.target.matches('.book-search')) searchDesk(e.target)
})

// Register each subject and its translations together, keeping automatic suggestions out of the reply pool.
function registerHandbookLines(rows,add) {
  const translated=[]
  for(const row of rows.trim().split('\n')) {
    const [key,de,...rest]=row.split('|')
    add(key,de)
    translated.push([de,...rest].join('|'))
  }
  registerLocale(translated.join('\n'))
}

const bookRemarks=registerLocale(`
In »Das Ziel« habe ich den Engpass unterstrichen. Für die Halle war der Stift zu klein.|I underlined the bottleneck in The Goal. My pen was too small for the factory.|J’ai souligné le goulot dans Le But. Pour l’atelier, mon stylo était trop petit.|Ho sottolineato il collo di bottiglia in L’obiettivo. Per lo stabilimento la penna era troppo piccola.|Subrayé el cuello de botella en La meta. Para la fábrica me faltó rotulador.|『ザ・ゴール』のボトルネックに線を引きました。工場にはペンが小さすぎました。|我在《目标》里给瓶颈画了下划线。到了车间，这支笔就太小了。
Im Buch »Das Ziel« blättere ich einfach weiter. Hier brauchen wir dafür Sie.|In The Goal I just turn the page. Here we need you for that.|Dans Le But, il me suffit de tourner la page. Ici, on a besoin de vous.|In L’obiettivo mi basta voltare pagina. Qui serve lei.|En La meta me basta con pasar página. Aquí necesitamos que lo haga usted.|『ザ・ゴール』ならページをめくるだけですが、ここでは社長の出番です。|读《目标》时我可以直接翻页。在这里，得请您来翻了。
»Das Ziel« habe ich durch. Beim Kapitel über Engpässe ist der Rücken gebrochen. Der vom Buch.|I finished The Goal. The chapter on bottlenecks broke the spine. The book’s.|J’ai fini Le But. Le chapitre sur les goulots a cassé le dos. Celui du livre.|Ho finito L’obiettivo. Il capitolo sui colli di bottiglia ha spezzato il dorso. Del libro.|Terminé La meta. El capítulo de los cuellos de botella acabó con el lomo. El del libro.|『ザ・ゴール』を読み終えました。ボトルネックの章で背が折れました。本のですよ。|《目标》读完了。读到瓶颈那一章，脊背都断了。我说的是书脊。
`)

registerLocale(`
Engpass zeigen|Show bottleneck|Voir le goulot|Mostra il collo di bottiglia|Ver cuello de botella|ボトルネックを表示|查看瓶颈
Öffnet den Rückblick an der Stelle, die Hilde meint.|Open the review at the station Hilde is referring to.|Ouvre le bilan au poste dont parle Hilde.|Apre il riepilogo alla postazione indicata da Hilde.|Abre el informe en el puesto que indica Hilde.|ヒルデが指摘した工程の振り返りを開きます。|打开希尔德所指工位的回顾。
Hier hat die Linie {0} verloren.|The line lost {0} here.|La ligne a perdu {0} ici.|Qui la linea ha perso {0}.|Aquí la línea perdió {0}.|この工程でラインに{0}の遅れが出ました。|生产线在这里耽搁了{0}。
Frag Hilde|Ask Hilde|Demander à Hilde|Chiedi a Hilde|Pregunta a Hilde|ヒルデに聞く|问希尔德
Noch ein Tipp|Another tip|Un autre conseil|Altro consiglio|Otro consejo|別のヒント|再来一条
Nachschlagen|Look it up|Consulter|Consulta|Consultar|調べる|查阅
Hildes Handbuch|Hilde’s handbook|Manuel d’Hilde|Manuale di Hilde|Manual de Hilde|ヒルデの手引き|希尔德的手册
Die beiden kennen wir doch. Der Wagen und die Warteschlange.|We know those two. The cart and the queue.|On les connaît, ces deux-là. Le chariot et la file.|Li conosciamo già. Il carrello e la coda.|Ya los conocemos. El carro y la cola.|おなじみの二人組です。台車と行列。|这两位是老熟人了。推车和长队。
Der Engpass hat seine eigene Akte. Ich brauchte einen dickeren Ordner.|This bottleneck has its own file. I had to get a thicker binder.|Ce goulot a son propre dossier. Il m’a fallu un classeur plus épais.|Questo collo ha un fascicolo tutto suo. Ho preso un raccoglitore più grande.|Este cuello tiene su propio expediente. He comprado una carpeta más gruesa.|この制約には専用ファイルがあります。もっと厚いのを買いました。|这个瓶颈有自己的档案。我换了个更厚的文件夹。
Im Monatsrückblick steht wieder derselbe Engpass.|The same bottleneck shows up again in the monthly review.|Le même goulot revient dans le bilan du mois.|Nel riepilogo mensile ricompare lo stesso collo.|El mismo cuello reaparece en el resumen mensual.|月報にまた同じ制約工程が出ています。|月报里又是同一个瓶颈。
`)

const readingSteps={}
registerHandbookLines(`
cart|Prüfen Sie die Wartezeit am Durchgang und den Weg zum Packtisch.|Check the wait at the passage and the route to the packing table.|Vérifiez l’attente au passage et le trajet jusqu’à la table d’emballage.|Controlli l’attesa al varco e il percorso fino al banco d’imballaggio.|Revise la espera en el paso y el trayecto hasta la mesa de embalaje.|通路での待ち時間と梱包台までの経路を確認してください。|请检查通道处的等待时间和前往包装台的路线。
door|Prüfen Sie den Pausenplan. Versetzte Pausen entlasten die Tür, kosten aber Stimmung.|Check the break schedule. Staggered breaks ease congestion at the door but lower morale.|Vérifiez les pauses. Les décaler désengorge la porte, mais le moral en pâtit.|Controlli le pause. Scaglionarle libera il passaggio, ma abbassa il morale.|Revise las pausas. Escalonarlas despeja la puerta, pero baja la moral.|休憩の予定を確認してください。時間をずらすと出入口の混雑は減りますが、士気も下がります。|查看休息安排。错峰休息能缓解门口拥堵，但会降低士气。
people|Schauen Sie unter „Belegschaft“ nach, wer diese Station besetzt und wer einspringen kann.|Check Staff to see who works at this station and who can fill in.|Vérifiez dans le personnel qui occupe ce poste et qui peut prendre le relais.|Controlli nel personale chi copre questa postazione e chi può dare il cambio.|Mire en Personal quién cubre este puesto y quién puede sustituirle.|従業員の一覧でこの工程の担当者と交代要員を確認してください。|在人事页面查一下谁负责这个工位，谁能替班。
wear|Öffnen Sie die Maschine und vergleichen Sie den Verschleiß bei normalem und erhöhtem Tempo.|Open the machine details and compare wear at normal and increased speed.|Ouvrez la fiche de la machine et comparez l’usure à vitesse normale et accélérée.|Apra la scheda della macchina e confronti l’usura a velocità normale e aumentata.|Abra la ficha de la máquina y compare el desgaste a velocidad normal y alta.|機械の詳細を開いて、通常運転と高速運転の摩耗を比べてください。|打开机器详情，比较正常运转和加速运转时的磨损。
shipping|Vergleichen Sie die verpackte Menge mit der verladenen. Dazwischen liegt der Weg des Staplers.|Compare the quantities packed and loaded. The forklift covers the distance between them.|Comparez les quantités emballées et chargées. Entre les deux, il y a le trajet du chariot élévateur.|Confronti le quantità imballate e caricate. In mezzo c’è il tragitto del muletto.|Compare la cantidad embalada con la cargada. Entre ambas está el trayecto de la carretilla.|梱包数と積込数を比べてください。その間をつなぐのがフォークリフトです。|比较已包装和已装车的数量。中间这段路靠叉车。
parts|Prüfen Sie in der Vorfertigung, welches Teil fehlt und woher es kommen soll.|Check which component is missing in pre-production and where it should come from.|Vérifiez en préfabrication quelle pièce manque et d’où elle doit venir.|Controlli nella prefabbricazione quale pezzo manca e da dove dovrebbe arrivare.|Revise en la prefabricación qué pieza falta y de dónde debe llegar.|前工程でどの部品が不足しているか、どこから届く予定かを確認してください。|查看预制环节缺哪个零件，应该从哪里供货。
stock|Vergleichen Sie im Einkauf die Reichweite des Vorrats mit dem nächsten Liefertermin.|In Purchasing, check if stock will last until the next delivery.|Aux achats, vérifiez si le stock tiendra jusqu’à la prochaine livraison.|Negli acquisti controlli se le scorte basteranno fino alla prossima consegna.|En Compras, compruebe si hay existencias hasta la próxima entrega.|仕入れ画面で、次の納品まで在庫が持つか確認してください。|在采购页面看看库存能否撑到下次到货。
pace|Prüfen Sie im Rückblick, wo sich Teile stauten und wer auf Nachschub wartete.|Check the review for parts piling up and stations waiting for more.|Dans le bilan, repérez où les pièces s’accumulaient et qui attendait d’être livré.|Nel riepilogo verifichi dove si accumulavano i pezzi e chi aspettava i rifornimenti.|En el informe, mire dónde se acumularon piezas y quién esperaba más.|振り返りで、部品が滞った場所と補給を待っていた工程を確認してください。|查看回顾，找出零件堆积的位置和等待补料的工位。
again|Öffnen Sie den Rückblick und vergleichen Sie die Wartezeiten, bevor Sie etwas umbauen.|Open the review and compare waiting times before changing the layout.|Ouvrez le bilan et comparez les temps d’attente avant de réaménager l’atelier.|Apra il riepilogo e confronti i tempi di attesa prima di fare modifiche.|Abra el informe y compare los tiempos de espera antes de hacer reformas.|配置を変える前に、振り返りで待ち時間を比べてください。|改造之前，请打开回顾，比较一下各处的等待时间。
`,(key,de)=>{readingSteps[key]=de})

registerHandbookLines(`
cart|Messen Sie mal die Fahrzeit. Wenn der Wagen länger unterwegs ist als die Ware in Arbeit, betreiben wir eine Spedition.|Time a round trip. If the cart travels longer than we work on the goods, we’re in haulage.|Chronométrez un tour. Si le trajet dure plus que la fabrication, on fait du transport.|Cronometri un giro. Se il viaggio dura più della lavorazione, siamo trasportatori.|Cronometre una vuelta. Si el viaje dura más que la fabricación, somos transportistas.|台車の一往復を計ってください。加工より長ければ、うちは運送屋です。|给推车跑一圈计个时。路上比加工还久，咱就是运输公司了。
cart|Rücken Sie Abholung und Packtisch näher zusammen. Der Fahrer wird’s verschmerzen. Er kennt die Aussicht.|Move pickup closer to packing. The driver won’t miss the view. He knows it by heart.|Rapprochez le retrait de l’emballage. Le conducteur connaît déjà le paysage.|Avvicini il ritiro al banco. Il carrellista conosce già il panorama.|Acerque la recogida al embalaje. El conductor ya se sabe el paisaje.|集荷場所と梱包台を近づけましょう。運転手も景色は見飽きています。|让取货点离包装台近些吧。沿途的风景，推车工早背下来了。
cart|Sehen Sie auf die Rückfahrt. Für den Hinweg haben wir einen Kunden. Für den leeren Wagen noch keinen.|Watch the return trip. We have a buyer for the load. Still looking for one for the empty cart.|Regardez le retour. On a un client pour la cargaison. Pour le chariot vide, on cherche encore.|Guardi il ritorno. Il carico ha un cliente. Per il carrello vuoto lo stiamo ancora cercando.|Fíjese en la vuelta. La carga tiene cliente. El carro vacío sigue sin encontrarlo.|帰り道も見てください。荷物には買い手がいます。空の台車にはまだいません。|看看回程。满车货有人买，空车跑一趟还没找到买家。
door|Die Tür ist breit genug für den Wagen. Für den Wagen und die gesamte Gewerkschaft wird es knapp. Entzerren Sie die Pause.|The cart fits. The cart and the entire union are a squeeze. Stagger the breaks.|Le chariot passe. Avec tout le syndicat, c’est juste. Décalez les pauses.|Il carrello ci passa. Insieme a tutto il sindacato, un po’ meno. Sfalsi le pause.|El carro cabe. Con todo el sindicato, ya no. Escalone los descansos.|台車は通れます。組合全員も一緒では無理です。休憩をずらしましょう。|门能过推车，外加整个工会就悬了。把休息时间错开吧。
door|Ist der Gang auch zwischen den Pausen dicht? Dann zeichnen Sie einen zweiten Weg ein. Der Kaffee ist diesmal unschuldig.|Still jammed between breaks? Plan a second route. The coffee’s innocent this time.|Ça coince même hors pause ? Tracez un autre chemin. Le café est innocent cette fois.|Coda anche fuori pausa? Progetti un altro percorso. Stavolta il caffè è innocente.|¿Hay atasco fuera del descanso? Trace otra ruta. Esta vez el café es inocente.|休憩以外も渋滞なら別の道を計画しましょう。今度はコーヒーは無罪です。|不休息也堵？再规划一条路吧。这回咖啡是清白的。
door|Probieren Sie erst den anderen Pausenplan. Den kann ich wegradieren. Bei einer Tür brauche ich einen Maurer.|Try a new break schedule first. I can erase that. A door takes a bricklayer.|Essayez les nouveaux horaires. Ça, je peux le gommer. Pour la porte, il faut un maçon.|Provi prima altri orari. Quelli li cancello io. Per la porta ci vuole il muratore.|Pruebe otro horario. Eso lo borro yo. Para la puerta necesito un albañil.|まず休憩表を変えましょう。消しゴムで戻せます。ドアなら左官屋が要ります。|先试试新休息表。这个我拿橡皮就能改回来。门就得请泥瓦匠了。
pair|Zählen Sie die vollständigen Sätze. Wir verkaufen schließlich keine linke und rechte Hälfte auf getrennten Rechnungen.|Count complete sets. We don’t bill the left half and the right half separately.|Comptez les jeux complets. On ne facture pas les deux moitiés séparément.|Conti le coppie complete. Non fatturiamo le due metà separatamente.|Cuente los juegos completos. No facturamos cada mitad por separado.|完成した組を数えましょう。左右別々に請求書は出せません。|数配齐的套数吧。咱总不能左右两半各开一张发票。
pair|Schauen Sie, welches Teil am Treffpunkt fehlt. Das andere ist schon da. Es hat Zeit, sich umzusehen.|See which part is missing at assembly. The other one’s already there, taking in the sights.|Quelle pièce manque au montage ? L’autre est déjà là. Elle visite les lieux.|Quale pezzo manca al montaggio? L’altro è già lì. Sta ammirando il panorama.|¿Qué pieza falta en el montaje? La otra ya está allí, haciendo turismo.|組み立て地点で足りない部品を調べてください。もう片方は見物中です。|看装配点还缺哪件。另一件早到了，正四处观光呢。
pair|Bauen Sie die langsamere Seite aus. Sonst brauchen wir bald ein zweites Lager für die schnellere.|Improve the slower side, or we’ll need a second store for the faster one.|Améliorez le côté lent, sinon il faudra un deuxième dépôt pour le rapide.|Potenzi il lato lento o servirà un secondo magazzino per il veloce.|Mejore el lado lento o hará falta otro almacén para el rápido.|遅い方を強化しましょう。さもないと速い方に倉庫がもう一つ必要です。|先改进慢的那边。不然得给快的那边再盖个仓库。
parts|Gehen Sie die Kette rückwärts ab. Wo die erste Kiste leer ist, hört die Ausrede des Nächsten auf.|Trace it backwards. The first empty crate tells you where the next fellow’s excuse runs out.|Remontez la chaîne. À la première caisse vide, les excuses du voisin s’arrêtent.|Risaliamo la linea. Alla prima cassa vuota finiscono le scuse del vicino.|Recorra la cadena al revés. En la primera caja vacía se acaban las excusas del vecino.|逆にたどりましょう。最初の空箱で隣の言い訳が尽きます。|倒着追查。碰到第一个空箱子，隔壁的借口也就用完了。
parts|Prüfen Sie, wer noch aus derselben Kiste nimmt. Unsere Abteilungen teilen gern. Vor allem den letzten Rest.|See who else draws from that bin. Our departments love sharing. Especially the last piece.|Qui pioche aussi dans ce bac ? Nos services partagent volontiers. Surtout la dernière pièce.|Chi altro pesca dallo stesso contenitore? I reparti condividono volentieri. Soprattutto l’ultimo pezzo.|¿Quién más usa esa caja? A las secciones les encanta compartir. Sobre todo la última pieza.|同じ箱を使う部署を確認しましょう。最後の一個ほど人気です。|看看还有谁从同一个箱子取件。各部门都爱共享，尤其爱分最后一件。
parts|Für ein fehlendes Teil können Sie ein Angebot einholen. Die ganze Zulieferfabrik läuft Ihnen schon nicht weg.|Get a quote for the missing part. The entire supplier’s factory can wait.|Demandez un devis pour la pièce. L’usine du fournisseur peut attendre.|Chieda un preventivo per il pezzo. Lo stabilimento del fornitore può aspettare.|Pida precio por la pieza. Comprar toda la fábrica puede esperar.|不足分だけ見積もりを。工場ごと買うのはあとでも間に合います。|先问问缺的零件多少钱。收购整座供应厂的事可以缓缓。
stock|Die billigste Lieferung kommt erst am Freitag? Fragen Sie den Donnerstag, wovon er leben soll.|The cheapest delivery is on Friday? Ask Thursday what it’s supposed to live on.|La livraison la moins chère arrive vendredi ? Et jeudi, il mange quoi ?|La consegna più economica è venerdì? Di cosa campa il giovedì?|¿La entrega más barata llega el viernes? ¿Y el jueves de qué vive?|一番安い便は金曜日ですか。木曜日は何で食いつなぎますか。|最便宜的那批周五到？问问周四靠什么过活。
stock|Holen Sie ein zweites Angebot ein. Unser Stammlieferant hält uns für treu. Das ist der teuerste Familienstand.|Get a second quote. Our supplier thinks we’re faithful. That’s an expensive marital status.|Demandez un autre devis. Notre fournisseur nous croit fidèles. C’est un état civil coûteux.|Chieda un secondo preventivo. Il fornitore ci crede fedeli. È uno stato civile costoso.|Pida otra oferta. El proveedor nos cree fieles. Es un estado civil carísimo.|相見積もりを。仕入れ先は私たちが一途だと思っています。高くつきますよ。|再问一家。老供应商以为我们专一，这种感情最烧钱。
stock|Prüfen Sie, ob der Nachschub rechtzeitig da ist. Einen Lieferschein hat die Presse schon einmal gefressen. Gab Ausschuss.|Check when stock runs out against the truck’s arrival. A lorry at the gate beats a dispatch note.|Comparez l’autonomie et l’arrivée. Un camion au portail vaut mieux qu’un bon de livraison.|Confronti scorta e arrivo. Un camion al cancello vale più di una bolla.|Compare la reserva con la llegada. Mejor un camión en la puerta que un albarán.|在庫切れとトラック到着を比較しましょう。納品書より門前のトラックです。|比比库存用完和货车到达的时间。门口的卡车好歹比送货单近一点。
buffer|Schauen Sie vor dem Engpass nach. Ist der Puffer oft leer, hat unser teuerster Arbeitsplatz gerade Aussicht auf einen freien Nachmittag.|If the buffer often empties, our most expensive station has a lovely afternoon off in prospect.|Tampon souvent vide ? Notre poste le plus cher a un bel après-midi de libre en vue.|Scorta spesso vuota? Il nostro posto più caro ha un pomeriggio libero in vista.|¿Reserva vacía a menudo? Nuestro puesto más caro se prepara para una tarde libre.|手前の在庫がよく空なら、一番高価な工程が午後休みになります。|瓶颈前的库存总见底？最贵的工位眼看就能放半天假了。
buffer|Ein dauernd voller Puffer ist ein Brief an die nächste Station. Öffnen Sie den bitte vor der Bestellung eines größeren Regals.|A permanently full buffer is a letter to the next station. Read it before ordering a bigger rack.|Un tampon toujours plein est un courrier au poste suivant. Lisez-le avant de commander une étagère.|Una scorta sempre piena è una lettera al posto successivo. La legga prima di ordinare uno scaffale.|Una reserva siempre llena es una carta al siguiente puesto. Léala antes de comprar otra estantería.|いつも満杯の在庫は次工程への手紙です。棚を増やす前に読んでください。|总是满的缓冲区是给下道工序的一封信。买大货架之前先拆开看看。
buffer|Legen Sie nur so viel bereit, dass eine kurze Verspätung nicht auffällt. Wir versichern die Schicht, nicht die nächste Eiszeit.|Keep enough for a short delay. We’re insuring a shift, not the next ice age.|Gardez de quoi couvrir un petit retard. On assure le service, pas la prochaine glaciation.|Tenga la scorta per un breve ritardo. Assicuriamo il turno, non la prossima glaciazione.|Guarde para un retraso corto. Aseguramos el turno, no la próxima glaciación.|短い遅れを補えるだけで十分です。備えるのは一勤務分、次の氷河期ではありません。|备够应付短暂延误就好。保的是这个班，不是下一次冰河期。
pace|Ein Teil geht raus, eins darf nachrücken. Das Prinzip kennen Sie vom Parkplatz. Nur ohne Hupen.|One out, one in. Like the car park. Without the horns.|Une sortie, une entrée. Comme au parking, sans les klaxons.|Uno esce, uno entra. Come al parcheggio, senza clacson.|Sale uno, entra otro. Como en el aparcamiento, sin bocinas.|一つ出たら一つ入れる。駐車場と同じです。クラクション抜きで。|出去一件才进一件。跟停车场一样，只是没人按喇叭。
pace|Prüfen Sie, wer den Takt vorgibt. Wenn die schnellste Maschine dirigiert, spielt das halbe Orchester schon die Zugabe.|Check who sets the pace. With the fastest machine conducting, half the orchestra’s already playing the encore.|Qui donne le rythme ? Si la plus rapide dirige, la moitié de l’orchestre joue déjà le rappel.|Chi dà il ritmo? Se dirige la più veloce, metà orchestra suona già il bis.|¿Quién dirige? Si es la máquina más rápida, media orquesta ya está tocando el bis.|一番速い機械が指揮すると、半分はもうアンコールを演奏中です。|先看谁在指挥。让最快的机器打拍子，半个乐团都开始返场了。
pace|Lassen Sie den Engpass Nachschub anfordern. Die Kollegen weiter vorn dürfen ausnahmsweise auf eine Anweisung warten.|Let the bottleneck request supplies. For once the upstream crew can wait for instructions.|Laissez le goulot réclamer ses pièces. Pour une fois, l’amont peut attendre les consignes.|Lasci che il collo richieda i pezzi. Per una volta a monte si possono aspettare ordini.|Deje que el cuello pida piezas. Por una vez, los de antes pueden esperar órdenes.|制約工程に補充を頼ませましょう。前工程もたまには指示待ちで結構です。|让瓶颈工位发补料信号。上游这回可以理直气壮地等指示了。
wear|Suchen Sie die Maschine, deren Ausfall alle anderen mit in Urlaub schickt. Die bekommt den ersten Wartungstermin.|Find the machine whose breakdown sends everyone on holiday. Give it the first service slot.|Trouvez la panne qui enverrait tout le monde en vacances. Révisez cette machine en premier.|Trovi la macchina che se si guasta manda tutti in ferie. Ha la precedenza in officina.|Busque la máquina cuya avería da vacaciones a todos. Revísela primero.|故障すると全員が休暇になる機械を、最初に整備しましょう。|先找出一坏就能让全厂放假的机器。第一个检修名额给它。
wear|Planen Sie die Wartung vor der nächsten Lieferung. Sonst plant die Maschine den Termin. Meistens für genau dann.|Service it before the delivery. Otherwise the machine picks the date. Usually the delivery date.|Révisez avant la livraison. Sinon la machine choisira la date. Généralement celle de la livraison.|Faccia manutenzione prima della consegna. Altrimenti decide la macchina. Di solito sceglie quel giorno.|Revise antes de la entrega. Si no, elige la máquina. Suele elegir ese mismo día.|納品前に整備を。機械任せにすると、たいてい納品日を選びます。|交货前安排保养。否则机器会自己挑日子，通常就挑交货那天。
wear|Der blaue Balken ist Auslastung, Chef. Wenn Sie wissen wollen, wie lange die Maschine das noch mitmacht, schauen Sie darüber.|Blue means utilisation. How long the machine will put up with it is the bar above.|Le bleu, c’est l’utilisation. Pour savoir combien de temps elle tiendra, regardez au-dessus.|Il blu è l’utilizzo. Per quanto reggerà la macchina guardi sopra.|El azul es el uso. Para saber cuánto aguantará, mire encima.|青は稼働率です。あとどれだけ耐えられるかはその上です。|蓝条是利用率。想知道机器还能撑多久，看上面那条。
orders|Erst den Liefertermin lesen, dann unterschreiben. Letztes Mal haben wir uns über die kurze Zahlungsfrist gefreut. Es war unsere.|Read the deadline before signing. We liked the short payment term last time. It was ours.|Lisez la date avant de signer. Le dernier délai de paiement était court. C’était le nôtre.|Legga la scadenza prima di firmare. L’ultima volta il pagamento era rapido. Toccava a noi.|Lea el plazo antes de firmar. La última vez nos alegró el pago rápido. Pagábamos nosotros.|署名の前に納期を。前回喜んだ短い支払期限は、こちらの分でした。|签字前先看期限。上回还高兴回款快，后来才知道该付钱的是我们。
orders|Vormerken kostet einen Klick. Zusagen kostet Maschinenzeit. Den Klick haben wir noch frei.|Saving the offer takes one click. Accepting it takes machine time. We can spare the click.|Retenir une offre coûte un clic. Accepter prend du temps machine. On a encore le clic.|Salvare costa un clic. Accettare costa ore macchina. Il clic ce lo possiamo permettere.|Guardar cuesta un clic. Aceptar cuesta horas de máquina. El clic nos lo podemos permitir.|候補に入れるのは一クリック。受注には機械の時間が要ります。クリックなら余裕です。|收藏费一次点击，接单费机器工时。点击咱还富余。
orders|Legen Sie die Aufträge nebeneinander. Wenn beide am Freitag fertig sein müssen, fragen Sie vorher, wie viele Freitage wir haben.|Compare deadlines. If both are due Friday, find out how many Fridays we have.|Comparez les dates. Si tout est dû vendredi, combien de vendredis avons-nous ?|Confronti le scadenze. Se entrambe sono venerdì, quanti venerdì abbiamo?|Compare fechas. Si ambos vencen el viernes, ¿cuántos viernes tenemos?|納期を並べてみましょう。両方金曜なら、金曜はいくつありますか。|把交期摆在一起。两单都要周五交，先数数咱有几个周五。
cost|Teilen Sie den Überschuss durch die belegten Stunden am Engpass. Der Kunde kauft Kisten. Sie verkaufen Freitagnachmittage.|Divide the surplus by bottleneck hours. They buy boxes. You sell Friday afternoons.|Divisez la marge par les heures au goulot. Ils achètent des caisses. Vous vendez des vendredis après-midi.|Divida il margine per le ore al collo. Loro comprano casse. Lei vende venerdì pomeriggio.|Divida el margen por las horas del cuello. Compran cajas. Usted vende tardes de viernes.|利益を制約工程の時間で割ってください。客が買うのは箱、社長が売るのは金曜の午後です。|用结余除以占用瓶颈的时数。客户买的是箱子，您卖的是星期五下午。
cost|Ziehen Sie die Fracht ab. Mancher Auftrag ernährt eine ganze Familie. Die des Spediteurs.|Deduct freight. Some orders feed an entire family. The haulier’s.|Déduisez le transport. Certaines commandes nourrissent une famille entière. Celle du transporteur.|Sottragga il trasporto. Certi ordini mantengono una famiglia intera. Quella del trasportatore.|Reste el transporte. Algunos pedidos mantienen a toda una familia. La del transportista.|運賃を引きましょう。家族を養える注文です。運送屋の家族を。|扣掉运费吧。有些订单足够养活一家人。运输老板一家。
cost|Rechnen Sie den Auftrag einmal ohne Prämie. Wenn er dann rot wird, ist Pünktlichkeit unser einziges Produkt.|Cost it without the bonus. If it turns red, punctuality is our only product.|Calculez sans prime. Si c’est rouge, notre seul produit est la ponctualité.|Calcoli senza premio. Se va in rosso, vendiamo solo puntualità.|Calcule sin prima. Si sale rojo, solo vendemos puntualidad.|ボーナス抜きで計算を。赤字なら、うちの商品は時間厳守だけです。|先不算奖金。要是这样就亏了，咱卖的只剩准时了。
shipping|Vom Packtisch bis zur Rampe ist es auch ein Produktionsschritt. Fragen Sie die Kiste. Sie steht da beruflich.|Packing to ramp is a production step too. Ask the crate. It’s there on business.|De la table au quai, c’est aussi une étape. Demandez à la caisse. Elle est là pour le travail.|Dal banco alla banchina è una fase anche quella. Chieda alla cassa. È lì per lavoro.|De la mesa al muelle también hay trabajo. Pregúntele a la caja. Está ahí por negocios.|梱包台から出荷口も工程です。箱に聞いてください。仕事で立っています。|从包装台到月台也是工序。问问那只箱子。它是因公站在那儿的。
shipping|Ein voller Versand bei leerer Rampe? Prüfen Sie den Stapler. Die Pakete haben sich gegen eine Wanderung ausgesprochen.|Dispatch full and the bay empty? Check the forklift. The parcels voted against walking.|Expéditions pleines et quai vide ? Vérifiez le chariot. Les colis refusent de marcher.|Spedizioni piene e banchina vuota? Controlli il muletto. I pacchi rifiutano di camminare.|¿Expedición llena y muelle vacío? Revise la carretilla. Los paquetes votaron contra ir a pie.|出荷場が満杯で積み場は空？フォークリフトを確認。荷物は徒歩反対です。|发货区满了，月台却空着？看看叉车。包裹们投票反对步行。
shipping|Vergleichen Sie verpackt und abgeholt. Der Abstand dazwischen ist unser teuerstes Standbild.|Compare packed with collected. The difference is our most expensive still life.|Comparez emballé et enlevé. L’écart est notre nature morte la plus chère.|Confronti imballato e ritirato. La differenza è la nostra natura morta più cara.|Compare embalado y retirado. La diferencia es nuestro bodegón más caro.|梱包済みと集荷済みを比べてください。差はうちで一番高い静物画です。|对比打包量和提货量。中间那一截是厂里最贵的静物画。
again|Ändern Sie erst eine Sache. Wenn Sie drei umbauen, darf ich hinterher allen drei Abteilungen gratulieren.|Change one thing first. Change three and I have to congratulate three departments.|Changez une chose à la fois. Sinon je dois féliciter trois services.|Cambi una cosa alla volta. Altrimenti devo congratularmi con tre reparti.|Cambie una cosa primero. Si cambia tres, tendré que felicitar a tres departamentos.|一つずつ変えましょう。三つ変えると三部署にお祝いを言う羽目になります。|先改一处。改了三处，回头我得给三个部门都发贺信。
again|Ein stiller Montag beweist wenig. Schauen Sie sich den letzten Monat an. Da war der Dienstag auch dabei.|A quiet Monday proves little. Check last month. It had Tuesdays too.|Un lundi calme ne prouve rien. Regardez le mois passé. Il avait aussi des mardis.|Un lunedì tranquillo dice poco. Guardi il mese scorso. C’erano anche i martedì.|Un lunes tranquilo dice poco. Mire el mes pasado. También hubo martes.|静かな月曜だけでは分かりません。先月を見ましょう。火曜もありましたから。|平静的周一说明不了什么。看看上个月，那里还有周二。
again|Mehr verladen seit dem Umbau? Dann hat er geholfen. Für hübschere Laufwege gibt’s höchstens den Architekturpreis.|Shipping more since the refit? Then it helped. Prettier paths might win an architecture prize.|Plus d’expéditions depuis les travaux ? Bien. Les jolies allées gagnent tout au plus un prix d’architecture.|Più spedizioni dopo i lavori? Bene. I bei percorsi al massimo vincono un premio di architettura.|¿Más envíos tras la reforma? Bien. Los pasillos bonitos solo ganan premios de arquitectura.|改装後に出荷増なら成功です。通路がきれいなだけなら建築賞止まりです。|改造后出货多了吗？那就有效。光是走道漂亮，顶多拿个建筑奖。
cash|Schauen Sie auf den Zahlungseingang. Der Kunde hat überwiesen, sagt er. Den Satz akzeptiert unsere Bank leider nicht als Sicherheit.|Check the date cash arrives. The customer says he paid. The bank won’t accept that sentence as collateral.|Vérifiez la date d’encaissement. Le client dit avoir payé. La banque refuse cette phrase en garantie.|Verifichi l’incasso. Il cliente dice di aver pagato. La banca non accetta la frase in garanzia.|Mire la fecha de cobro. El cliente dice que pagó. El banco no acepta esa frase como aval.|入金日をご確認ください。「振り込んだ」とのお話は担保にならないそうです。|看看到账日期。客户说付过了，可银行不收这句话做抵押。
cash|Ziehen Sie erst die nächsten Löhne ab. Der Rest darf sich Startkapital nennen.|Set aside the next payroll first. What’s left may call itself capital.|Réservez les prochains salaires. Le reste peut se dire capital.|Metta da parte gli stipendi. Il resto può chiamarsi capitale.|Reserve la próxima nómina. El resto puede llamarse capital.|次の給料を先に確保。残りは資本を名乗れます。|先留出下次的工资。剩下的才有资格叫资本。
cash|Vergleichen Sie die Kreditrate mit dem schwächsten Monat. Im besten sind wir ja alle Bankdirektoren.|Check the instalment against your worst month. In our best month we’re all bankers.|Comparez l’échéance au pire mois. Le meilleur mois, on est tous banquiers.|Confronti la rata col mese peggiore. Nel migliore siamo tutti banchieri.|Compare la cuota con el peor mes. En el mejor todos somos banqueros.|最悪の月で返済額を確認。最高の月ならみんな銀行頭取です。|拿最差那个月对比还款额。挑最好的月份，人人都能当行长。
cash|Rechnen Sie Zinsen mit ein. Nur der Kredit arbeitet bei uns auch sonntags.|Count interest too. Only the loan works Sundays.|Comptez les intérêts. Seul l’emprunt travaille le dimanche.|Conti gli interessi. Solo il prestito lavora la domenica.|Incluya intereses. Solo el préstamo trabaja los domingos.|利息も計算に。日曜も働くのは借金だけです。|别忘了利息。周日还在上班的只有贷款。
people|Prüfen Sie die Besetzung am Engpass. Der Betriebsausflug darf nicht ausgerechnet dort anfangen.|Check staffing at the bottleneck. That’s no place to start the company outing.|Vérifiez l’effectif au goulot. La sortie du personnel ne doit pas commencer là.|Controlli il personale al collo. La gita aziendale non deve partire da lì.|Revise el personal del cuello. Que la excursión de empresa no empiece allí.|制約工程の人員確認を。社員旅行はそこから出発しないでください。|看看瓶颈工位有没人。公司团建可别从那儿出发。
people|Fragen Sie die Leute, wo sie warten. Das Gutachten eines Mitarbeiters kostet meistens nur einen guten Morgen.|Ask people where they wait. A worker’s report often costs one good morning.|Demandez où les gens attendent. Leur expertise coûte souvent un bonjour.|Chieda dove aspettano. Una consulenza operaia spesso costa un buongiorno.|Pregunte dónde esperan. El informe suele costar un buenos días.|どこで待つか現場に聞いてください。相談料は大抵「おはよう」です。|问问大家在哪儿等。工人的咨询费通常只要一句早上好。
people|Lesen Sie die Sterne für die richtige Tätigkeit. Ein ausgezeichneter Packer kann auch ausgezeichnet falsch eingesetzt sein.|Read the stars for the actual job. An excellent packer can be excellently misplaced.|Regardez les étoiles du bon métier. Un excellent emballeur peut être très mal placé.|Guardi le stelle del mestiere giusto. Un ottimo imballatore può essere al posto sbagliato.|Mire las estrellas del oficio correcto. Un gran embalador puede estar muy mal colocado.|担当職の星を確認。名梱包係も配置を間違えれば台無しです。|看对应工种的星级。优秀包装工也可能被优秀地安排错了岗位。
people|Bevor Sie einstellen, prüfen Sie, ob Arbeit fehlt oder Hände. Für Ersteres haben wir den Vertrieb.|Before hiring, see what’s missing. Work or hands? The first is a job for sales.|Avant d’embaucher, manque-t-il du travail ou des bras ? Pour le travail, on a les ventes.|Prima di assumere verifichi se mancano lavoro o mani. Per il primo ci sono le vendite.|¿Falta trabajo o faltan manos? Antes de contratar, pregunte a ventas por lo primero.|採用前に仕事不足か人手不足か確認。前者には営業がいます。|招人前先弄清是缺活还是缺手。前者请找销售部。
lab|Schauen Sie, welche Anlagen von der Forschung profitieren. Mein Lieblingsprojekt verbessert gleich drei. Der Antrag ist nur einmal auszufüllen.|See which machines benefit. My favourite project helps three. Just one form.|Regardez quelles machines en profitent. Mon projet préféré en aide trois. Un seul formulaire.|Quali macchine ne beneficiano? Il mio progetto preferito ne aiuta tre. Un solo modulo.|Mire qué máquinas se benefician. Mi proyecto favorito mejora tres. Un solo formulario.|恩恵を受ける機械を確認。私の好みは一申請で三台です。|看看能惠及哪些机器。我偏爱一次改进三台的项目。只填一张表。
lab|Prüfen Sie den Vorsprung vor dem Standard. Für ein Verfahren, das morgen jeder kennt, würde ich heute keinen Flügel anbauen.|Check the lead over the standard. I wouldn’t add a lab wing for tomorrow’s common knowledge.|Vérifiez l’avance. Je n’agrandirais pas le labo pour ce que tous sauront demain.|Verifichi il vantaggio. Non amplierei il laboratorio per quello che domani sapranno tutti.|Mire la ventaja. No ampliaría el laboratorio por lo que mañana sabrá todo el mundo.|標準化までの期間を確認。明日常識になることに研究棟は建てません。|看看能领先多久。明天大家都知道的事，今天不必为它盖实验楼。
lab|Planen Sie den Einbau gleich mit ein. Das Patentamt schickt keine Monteure mit.|Budget for installation. The patent office doesn’t send mechanics.|Prévoyez le montage. Le bureau des brevets ne livre pas de mécaniciens.|Calcoli il montaggio. L’ufficio brevetti non manda meccanici.|Cuente el montaje. La oficina de patentes no envía mecánicos.|取付費も予算に。特許庁は整備士まで送りません。|把安装费也算进去。专利局可不附送机修工。
lab|Prüfen Sie den Absatz vor dem Forschungsantrag. Für eine Erfindung ohne Käufer haben wir schon eine Vitrine.|Check demand first. We already have a display case for inventions without buyers.|Vérifiez la demande. Pour les inventions sans clients, on a déjà une vitrine.|Verifichi la domanda. Per invenzioni senza clienti abbiamo già una vetrina.|Revise la demanda. Para inventos sin clientes ya tenemos vitrina.|申請前に需要を確認。売れない発明の展示棚はもうあります。|先看需求。没人买的发明，咱已经有个展示柜了。
rivals|Rechnen Sie nach, was nach dem Anteilskauf für den Betrieb bleibt. Eine halbe Fabrik zahlt keine ganze Lohnliste.|Check cash after buying shares. Half a factory won’t cover a full payroll.|Vérifiez la trésorerie après l’achat. Une demi-usine ne paie pas tous les salaires.|Calcoli la cassa dopo l’acquisto. Mezza fabbrica non paga tutti gli stipendi.|Calcule la caja tras comprar. Media fábrica no paga una nómina entera.|株購入後の現金確認を。工場半分で全員に給料は払えません。|看看买股之后还剩多少钱。半座厂可发不了全厂工资。
rivals|Ein Anteil öffnet Türen. Für die Schlüssel brauchen Sie 51 Prozent.|A stake opens doors. The keys take 51 percent.|Une part ouvre des portes. Pour les clés, il faut 51 %.|Una quota apre porte. Per le chiavi serve il 51%.|Una participación abre puertas. Para las llaves hace falta el 51 %.|持ち株で扉は開きます。鍵は51％からです。|持股能敲开门。想拿钥匙得有51%。
rivals|Prüfen Sie, was der Nachbar herstellt. Für eine fehlende Schraube kann man auch erst einmal beim Einkauf klingeln.|Check what the neighbour makes. For one missing screw you could try procurement first.|Que fabrique le voisin ? Pour une vis, sonnez d’abord aux achats.|Cosa produce il vicino? Per una vite provi prima gli acquisti.|¿Qué fabrica el vecino? Por un tornillo pruebe primero con compras.|隣の製品を確認。ねじ一本ならまず購買に相談を。|看邻厂生产什么。缺一颗螺丝可以先去敲采购部的门。
rivals|Planen Sie vor der Übernahme, wer das zweite Werk führt. Ich kann schlecht an zwei Schreibtischen gleichzeitig Ihre Arbeit machen.|Before taking over, choose who runs the second plant. I can hardly do your job at two desks at once.|Avant le rachat, choisissez un directeur. Je ne peux pas faire votre travail à deux bureaux à la fois.|Prima di comprare scelga un direttore. Non posso fare il suo lavoro a due scrivanie insieme.|Antes de comprar elija director. No puedo hacer su trabajo en dos mesas a la vez.|買収前に次の工場長を。私も机二つで同時に社長の仕事はできません。|收购前先选好第二座厂的厂长。我可没法同时坐两张桌子替您干活。
`,(key,de)=>deskReplies[key].push(de))
