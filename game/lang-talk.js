'use strict'

// Even and odd lines belong to different people. Each entry is translated as a complete utterance.
const shopScenes=new Map()
function shopScene(id,lines) {
  registerLocale(lines)
  shopScenes.set(id,lines.trim().split('\n').map(line=>line.split('|')[0]))
}

shopScene('jam',`
Der Wagen hat jetzt einen Namen.|The cart has a name now.|Le chariot a un nom, maintenant.|Il carrello ora ha un nome.|El carro ya tiene nombre.|台車に名前がついたよ。|小推车有名字了。
Hat er sich vorgestellt?|Did it introduce itself?|Il s’est présenté ?|Si è presentato?|¿Se ha presentado?|自己紹介したの？|它自己说的？
Hinten steht „Bitte durchlassen“.|Says “Let me through” on the back.|Derrière, y a écrit « Laissez passer ».|Dietro dice « Fatemi passare ».|Detrás pone «Dejen pasar».|後ろに「通して」って。|后面写着“请让路”。
Vorne steht einer mit rotem Kopf.|And a red face up front.|Et devant, une tête toute rouge.|E davanti c’è una faccia paonazza.|Y delante hay una cara colorada.|前の人、顔が真っ赤だよ。|前面那位脸都红了。
Hier müsste eine zweite Tür hin.|We need another door right here.|Faudrait une deuxième porte ici.|Qui ci vorrebbe un’altra porta.|Aquí hace falta otra puerta.|ここにもう一つ扉が欲しいね。|这儿该再开道门。
Oder wir gehen mal beiseite.|Or we could move over.|Ou on pourrait se pousser.|O potremmo spostarci noi.|O podríamos apartarnos.|僕らがどけば？|要不咱俩先让让？
`)

shopScene('deadline',`
Was kriegen wir zu Weihnachten?|What are we getting for Christmas?|On aura quoi à Noël ?|Cosa ci danno a Natale?|¿Qué nos dan por Navidad?|クリスマス、何がもらえる？|圣诞节咱能拿到啥？
Krümel zahlt für die ersten 24 extra.|Krümel pays extra for the first 24.|Krümel paie un bonus pour les 24 premières.|Krümel paga un extra per le prime 24.|Krümel paga un extra por las primeras 24.|最初の24個にクルーメルからおまけが出る。|克吕梅尔给头24件加钱。
Und wenn die auf dem Tisch liegen?|Even if they’re on the table?|Même si elles restent sur la table ?|Anche se restano sul tavolo?|¿Aunque sigan en la mesa?|作業台の上でも？|在桌上也算？
Im Laster! Bis Ende Dezember!|On the truck! By the end of December!|Dans le camion ! Avant fin décembre !|Sul camion! Entro dicembre!|¡En el camión! ¡Antes de fin de año!|トラックに積んで年内だよ！|得在十二月底前装上车！
`)

shopScene('win',`
Die Prämie ist da!|The bonus is in!|La prime est arrivée !|È arrivato il premio!|¡Llegó la prima!|ボーナスが出たぞ！|奖金到了！
Ich hab schon die Gans bestellt.|I’ve ordered the goose already.|J’ai déjà commandé l’oie.|Ho già ordinato l’oca.|Ya encargué el ganso.|もうガチョウを頼んだぞ。|烤鹅我都订好了。
Die Firma hat das Geld gekriegt.|The company got the money.|C’est la boîte qui a touché l’argent.|I soldi li ha presi la ditta.|El dinero lo cobró la empresa.|もらったのは会社だよ。|是公司拿到了钱。
Dann soll die Firma sie abholen.|Then it can go pick up the goose.|Alors qu’elle aille chercher l’oie.|Allora che vada lei a ritirarla.|Pues que vaya ella a recogerlo.|じゃあ会社に取りに行かせて。|那就让公司去取鹅吧。
`)

shopScene('door',`
Ist dir der Wagen begegnet?|Seen the cart lately?|T’as croisé le chariot ?|Hai incrociato il carrello?|¿Has visto el carro?|最近、台車見た？|最近见过推车吗？
Zweimal. Ohne ein böses Wort.|Twice. Not one rude word.|Deux fois. Pas une insulte.|Due volte. Neanche un insulto.|Dos veces. Ni un insulto.|二回。文句ひとつなし。|两回。连句骂声都没听见。
Seit der neuen Tür fehlt mir was.|I miss something since that door went in.|Depuis la nouvelle porte, il me manque un truc.|Da quando c’è quella porta mi manca qualcosa.|Desde que abrieron esa puerta echo algo de menos.|扉が増えて何か物足りないね。|多了道门，总觉得少了点啥。
Der tägliche Sprachkurs?|Your daily language lesson?|Ton cours de langue quotidien ?|La lezione di lingua quotidiana?|¿La clase diaria de idiomas?|毎日の語学講座？|每天的粗话课？
`)

shopScene('seat',`
Rutsch mal. Das hier ist mein Platz.|Budge up. That’s my seat.|Pousse-toi, c’est ma place.|Spostati, è il mio posto.|Haz sitio, ese es mi asiento.|詰めて。そこ、僕の席。|挪挪，这是我的座。
Steht dein Name drauf?|Got your name on it?|Y a ton nom dessus ?|C’è scritto il tuo nome?|¿Lleva tu nombre?|名前でも書いてある？|写你名字了？
Noch nicht. Hast du einen Nagel?|Not yet. Got a nail?|Pas encore. T’as un clou ?|Non ancora. Hai un chiodo?|Aún no. ¿Tienes un clavo?|まだ。釘持ってる？|还没。你有钉子吗？
Kaum haben wir ’ne Bank …|We’ve only just got the bench…|On vient à peine d’avoir un banc…|Abbiamo appena avuto una panca…|Si acabamos de estrenar el banco…|せっかくベンチができたのに…|这长椅才刚装上啊……
`)

shopScene('stool',`
Wo ist mein Stuhl hin?|Where did my chair go?|Où est passée ma chaise ?|Dov’è finita la mia sedia?|¿Y mi silla?|僕の椅子は？|我的椅子呢？
Mit der Spedition nach Bremen.|Shipped out to Bremen.|Partie par camion à Brême.|Sul camion per Brema.|Rumbo a Bremen en camión.|トラックでブレーメンへ。|运到不来梅去了。
Ich saß doch nur auf der Kiste!|I was only sitting on that crate!|Je m’étais juste assis sur la caisse !|Mi ero solo seduto sulla cassa!|¡Solo me senté en esa caja!|あの箱に座ってただけだよ！|我就坐了会儿那只箱子！
Beantrag eine Bank. Ohne Adresse.|Ask for a bench. No shipping label.|Demande un banc. Sans adresse.|Chiedi una panca. Senza indirizzo.|Pide un banco. Sin dirección.|ベンチを頼みな。宛先なしで。|申请条长椅吧。别写收件人。
`)

shopScene('overtime',`
Meine Kleine sagt jetzt Sie zu mir.|My little girl calls me sir now.|Ma petite me dit vous, maintenant.|Mia figlia mi dà del Lei, ormai.|Mi niña ya me trata de usted.|うちの子が僕に敬語を使うんだ。|闺女现在管我叫“您”了。
Wie kommt’s denn dazu?|How come?|Comment ça se fait ?|Come mai?|¿Y eso?|どうして？|怎么回事？
Ich komm immer nach dem Sandmann.|I get home well past bedtime.|Je rentre après son coucher.|Rientro quando dorme già.|Llego cuando ya está dormida.|帰る頃には寝てるからね。|我到家时她早睡了。
Dann komm ich mit zum Meister.|I’ll come see the foreman with you.|Je viens voir le chef d’équipe avec toi.|Vengo con te dal caporeparto.|Te acompaño a hablar con el encargado.|一緒に班長に話そう。|我陪你去找班长。
Und was sagen wir dem?|What do we tell him?|Et on lui dit quoi ?|E che gli diciamo?|¿Y qué le decimos?|何て言うの？|怎么跟他说？
Acht Stunden. Den Rest braucht sie.|Eight hours. She needs the rest.|Huit heures. Le reste est pour elle.|Otto ore. Il resto serve a lei.|Ocho horas. El resto es para ella.|仕事は八時間。あとは娘さんに。|八小时。剩下的时间留给她。
`)

shopScene('wages',`
Zähl mal die Scheine nach.|Count those bills again.|Recompte les billets.|Riconta le banconote.|Cuenta otra vez los billetes.|お札、数え直してみて。|再数一遍钞票。
Hab ich. Wird nicht mehr.|I did. Still the same.|Déjà fait. Ça monte pas.|Già fatto. Non aumentano.|Ya lo hice. No salen más.|もう数えた。増えないよ。|数过了。又不会变多。
Oben nennen sie das Sparen.|Upstairs they call it saving.|En haut, ils appellent ça des économies.|Di sopra lo chiamano risparmio.|Arriba lo llaman ahorrar.|上じゃ節約って言うんだ。|楼上管这叫节约。
Bei mir heißt das Kartoffeln.|At my place it’s called potatoes.|Chez moi, ça s’appelle des patates.|A casa mia si chiama patate.|En mi casa se llama patatas.|うちじゃ芋ばっかりだよ。|我家管这叫顿顿土豆。
`)

shopScene('raise',`
Ich hab im Lohnbüro angerufen.|I called payroll.|J’ai appelé la paie.|Ho chiamato l’ufficio paghe.|Llamé a nóminas.|給料係に電話したんだ。|我给工资科打电话了。
Bloß nicht! Die wollen’s zurück!|Don’t! They’ll want it back!|Malheur ! Ils vont le reprendre !|No! Lo rivorranno indietro!|¡No! ¡Te lo van a quitar!|よせよ！返せって言われるぞ！|别呀！他们会要回去的！
Ist Absicht. Wir kriegen mehr.|It’s on purpose. We got a raise.|C’est voulu. On est augmentés.|È voluto. Ci hanno dato l’aumento.|Es a propósito. Nos han subido el sueldo.|わざとだって。昇給だよ。|没算错。咱涨工资了。
Dann doch das rote Fahrrad.|The red bike it is, then.|Alors va pour le vélo rouge.|Allora prendo la bici rossa.|Pues me compro la bici roja.|じゃあ赤い自転車にしよう。|那就买红色的自行车。
`)

shopScene('smoke',`
Hast du Feuer?|Got a light?|T’as du feu ?|Hai da accendere?|¿Tienes fuego?|火、ある？|有火吗？
Hier gilt Rauchverbot.|No smoking here.|Défense de fumer ici.|Qui è vietato fumare.|Aquí no se fuma.|ここは禁煙だよ。|这儿禁烟。
Für die Kerze. Ich hab Geburtstag.|For the candle. It’s my birthday.|Pour la bougie. C’est mon anniversaire.|Per la candela. È il mio compleanno.|Para la vela. Es mi cumpleaños.|ろうそく用。今日、誕生日。|点蜡烛。今天我生日。
Ach Mensch. Komm, ich singe.|Oh, blimey. I’ll sing for you.|Oh là ! Allez, je te chante un truc.|Accidenti. Dai, ti canto gli auguri.|Vaya. Anda, te canto algo.|そうか。じゃあ歌ってあげる。|哎呀。来，我给你唱首歌。
`)

shopScene('fumes',`
Wer hat die Fenster übermalt?|Who painted over the windows?|Qui a peint les vitres ?|Chi ha verniciato i vetri?|¿Quién ha pintado los cristales?|窓を塗ったのは誰？|谁把窗户涂了？
Mach eins auf.|Open one.|Ouvres-en une.|Aprine una.|Abre una.|開けてみな。|开一扇试试。
Ist ja immer noch grau.|It’s still grey.|C’est toujours gris.|È ancora grigio.|Sigue todo gris.|まだ灰色だ。|还是灰的。
Siehst du. Der Dreck ist hier drin.|See? The muck’s in here.|Tu vois ? La crasse est dedans.|Vedi? Lo sporco è qui dentro.|¿Ves? La porquería está dentro.|な。汚れてるのは中の空気だ。|瞧，脏的是屋里的空气。
Ich huste schon im Schlaf.|I cough in my sleep now.|Je tousse même en dormant.|Tossisco anche nel sonno.|Ya toso hasta dormido.|寝てても咳が出るよ。|我睡着了都咳嗽。
Die Absaugung muss an den Kamin.|Hook the extractor to the chimney.|Faut relier la hotte à la cheminée.|L’aspiratore va collegato al camino.|Hay que conectar el extractor a la chimenea.|集じん機を煙突につながなきゃ。|得把抽风机接到烟囱上。
`)

shopScene('heat',`
Fass mal mein Pausenbrot an.|Feel my sandwich.|Touche un peu mon casse-croûte.|Tocca il mio panino.|Toca mi bocadillo.|僕のパン、触ってみて。|摸摸我的三明治。
Schön knusprig.|Nice and crisp.|Bien croustillant.|Bello croccante.|Bien crujiente.|カリカリだ。|真脆。
Heute früh war das Butter.|That was butter this morning.|Ce matin, c’était du beurre.|Stamattina era burro.|Esta mañana era mantequilla.|朝はバターだったんだ。|早上那还是黄油。
Dreh das Tempo runter, bitte.|Slow the machines down, please.|Ralentis les machines, s’il te plaît.|Rallenta le macchine, per favore.|Baja el ritmo, por favor.|機械の速度、落としてくれ。|求你把机器调慢点吧。
`)

shopScene('safety',`
Siehst du die Spur auf meinem Schuh?|See that mark on my shoe?|Tu vois la trace sur ma chaussure ?|Vedi il segno sulla mia scarpa?|¿Ves la marca en mi zapato?|靴のこの跡、見える？|看见我鞋上这道印了吗？
Vom Stapler?!|The forklift?!|Le chariot élévateur ?!|Il muletto?!|¿De la carretilla?!|フォークリフトかい？！|叉车压的？！
Vom Absatz beim Zurückspringen.|My heel, jumping out of the way.|Mon talon quand j’ai sauté en arrière.|Il tacco, saltando indietro.|Del tacón al saltar hacia atrás.|飛びのいた時のかかとさ。|往后跳时自己鞋跟蹭的。
Drei Zaunfelder am Stück. Bitte.|Three fence sections in a row. Please.|Trois barrières d’affilée. Pitié.|Tre tratti di recinzione di fila. Vi prego.|Tres tramos de valla seguidos. Por favor.|柵を三つつなげてくれよ。|拜托，连着装三段护栏吧。
`)

shopScene('press',`
Klopf mal auf den Tisch.|Knock on the table.|Tape sur la table.|Batti sul tavolo.|Da un golpe en la mesa.|机を叩いて。|敲敲桌子。
Wozu denn das?|What for?|Pour quoi faire ?|A che serve?|¿Para qué?|なんで？|干吗？
Die Presse antwortet.|The press answers back.|La presse répond.|La pressa risponde.|La prensa contesta.|プレス機が返事するよ。|冲床会答话。
Die müsste mal gewartet werden.|It could use a service.|Faudrait la réviser.|Ci vuole una revisione.|Le hace falta una revisión.|そろそろ整備だね。|真该检修了。
Warte. Da kommt noch was.|Wait. There’s more.|Attends. Elle continue.|Aspetta. C’è dell’altro.|Espera. Hay más.|待って。まだ続きが。|等会儿，还有话呢。
Das war meine Brotdose.|That was my lunch tin.|Ça, c’était ma gamelle.|Era la mia gavetta.|Era mi fiambrera.|今のは僕の弁当箱だよ。|那是我的饭盒。
`)

shopScene('money',`
Die Kasse ist im Minus.|We’re in the red.|La caisse est dans le rouge.|Siamo in rosso.|Estamos en números rojos.|金庫が赤字だって。|账上是负数了。
Und der Kunde?|What about the customer?|Et le client ?|E il cliente?|¿Y el cliente?|お客さんは？|客户呢？
Der hat ein Zahlungsziel.|He gets time to pay.|Il a un délai de paiement.|Ha una scadenza per pagare.|Tiene un plazo para pagar.|支払いに猶予がある。|人家有账期。
Ich auch. Die Miete. Montag.|So do I. Rent. Monday.|Moi aussi. Le loyer. Lundi.|Anch’io. Affitto. Lunedì.|Yo también. Alquiler. Lunes.|僕にもある。家賃。月曜だ。|我也有。房租。周一交。
`)

shopScene('crisis',`
Mein Bruder steht auf Kurzarbeit.|My brother’s on short hours.|Mon frère est au chômage partiel.|Mio fratello lavora a orario ridotto.|Mi hermano está a jornada reducida.|兄貴の工場は時短だ。|我哥那边工时减半了。
Im Walzwerk auch schon?|At the rolling mill too?|Au laminoir aussi ?|Anche al laminatoio?|¿También en la laminadora?|圧延所もかい？|轧钢厂也这样了？
Der Meister sagt, es wird eng.|His foreman says it’ll be tight.|Le chef dit que ça va être dur.|Il capo dice che si mette male.|El encargado dice que viene mal año.|班長も厳しくなるって。|班长说日子要紧了。
Sag mir, wenn ihr was braucht.|Tell me if you need anything.|Dis-moi s’il vous manque quelque chose.|Dimmi se vi serve qualcosa.|Avísame si os hace falta algo.|何か要るなら言ってね。|有啥需要就跟我说。
`)

shopScene('meal',`
Heute gibt’s Gulasch.|Goulash today.|Aujourd’hui, goulasch.|Oggi c’è il gulasch.|Hoy hay gulash.|今日はグヤーシュだ。|今天吃炖牛肉。
Mit Fleisch?|With meat?|Avec de la viande ?|Con la carne?|¿Con carne?|肉入り？|有肉吗？
Hab eins erwischt.|I caught a piece.|J’ai attrapé un morceau.|Ho beccato un pezzo.|He pescado un trozo.|一切れ捕まえた。|捞到一块。
Stillhalten. Ich hol den Fotoapparat.|Hold still. I’ll get the camera.|Bouge pas. Je cherche l’appareil photo.|Fermo lì. Prendo la macchina fotografica.|No te muevas. Voy por la cámara.|動くな。カメラ取ってくる。|别动。我去拿相机。
`)

shopScene('union',`
Gehst du zur Versammlung?|Going to the union meeting?|Tu vas à la réunion syndicale ?|Vai all’assemblea sindacale?|¿Vas a la asamblea sindical?|組合の集会、行く？|工会开会，你去吗？
Wenn du mitkommst.|If you come with me.|Si tu m’accompagnes.|Se vieni con me.|Si vienes conmigo.|君も来るなら。|你去我就去。
Ich soll was zu den Schichten sagen.|I’m speaking about shifts.|Je dois parler des horaires.|Devo parlare dei turni.|Me toca hablar de los turnos.|シフトの話をするんだ。|我要谈谈排班。
Hast du Bammel?|Nervous?|T’as le trac ?|Hai paura?|¿Te da miedo?|緊張してる？|紧张吗？
Schon beim Gedanken dran.|Just thinking about it.|Rien que d’y penser.|Al solo pensiero.|Solo de pensarlo.|考えただけでね。|光想想就紧张。
Ich setz mich ganz vorn hin.|I’ll sit right up front.|Je me mets au premier rang.|Mi siedo in prima fila.|Me siento en primera fila.|最前列に座るよ。|我坐第一排给你撑腰。
`)

shopScene('train',`
Der Lokführer winkt immer.|That train driver always waves.|Le mécano fait toujours signe.|Il macchinista saluta sempre.|El maquinista siempre saluda.|機関士、いつも手を振るね。|火车司机老朝咱挥手。
Ich winke seit Wochen zurück.|I’ve waved back for weeks.|Ça fait des semaines que je réponds.|Sono settimane che ricambio.|Llevo semanas devolviéndole el saludo.|何週間も振り返してるよ。|我都回了好几个星期的礼了。
Der meint die Weiche.|He means the switch.|Il parle de l’aiguillage.|Indica lo scambio.|Se refiere al cambio de vía.|あれ、分岐器の合図だよ。|他是让人扳道岔呢。
Deshalb wird er immer wilder.|That’s why he’s getting so frantic.|D’où tous ces grands gestes.|Ecco perché si sbraccia tanto.|Por eso agita tanto los brazos.|だからあんなに必死なのか。|怪不得越挥越急。
`)

shopScene('lab',`
Im Labor wird wieder geforscht.|The lab’s at it again.|Le labo cherche encore.|Al laboratorio si studia di nuovo.|El laboratorio investiga otra vez.|研究室がまた動き出した。|实验室又开始搞研究了。
Diesmal mit uns oder über uns?|With us this time, or on us?|Avec nous ou sur nous ?|Con noi o su di noi?|¿Con nosotros o sobre nosotros?|一緒に？ それとも僕らを？|这次是跟咱们研究，还是研究咱们？
Sie wollen meinen alten Handschuh.|They want my old glove.|Ils veulent mon vieux gant.|Vogliono il mio vecchio guanto.|Quieren mi guante viejo.|僕の古い手袋が欲しいって。|他们要我那只旧手套。
Gib ihnen den mit den fünf Fingern.|Give them the one with five fingers.|Donne-leur celui à cinq doigts.|Dagli quello con cinque dita.|Dales el de cinco dedos.|指が五本ある方を渡しな。|把五根指头都在的那只给他们。
`)

shopScene('shares',`
Mein Onkel hat eine Aktie von uns.|My uncle bought one share in us.|Mon oncle a acheté une de nos actions.|Mio zio ha comprato una nostra azione.|Mi tío compró una acción nuestra.|叔父がうちの株を一株買った。|我叔买了咱厂一股股票。
Grüß den Chef von mir.|Say hi to the boss for me.|Passe le bonjour au patron.|Salutami il capo.|Saluda al jefe de mi parte.|社長によろしく。|替我向老板问好。
Er will die Bücher sehen.|He wants to see the books.|Il veut voir les comptes.|Vuole vedere i conti.|Quiere ver las cuentas.|帳簿が見たいってさ。|他要查账。
Dann fang mit dem Pausenplan an.|Start with the break rota.|Commence par le planning des pauses.|Comincia dagli orari delle pause.|Empieza por los turnos de descanso.|まず休憩表から見せよう。|先给他看休息表吧。
`)

shopScene('expansion',`
Jetzt gehört uns noch ein Werk.|We own another factory now.|On a une autre usine, maintenant.|Adesso abbiamo un’altra fabbrica.|Ahora tenemos otra fábrica.|うちに工場が増えたよ。|咱们又多了家厂。
Uns beiden?|You and me?|À nous deux ?|Noi due?|¿Tú y yo?|僕ら二人の？|咱俩的？
Na, der Firma.|Well, the company.|Enfin, à la boîte.|Beh, la ditta.|Bueno, la empresa.|いや、会社の。|呃，公司的。
Schade. Ich hatte schon Pläne.|Shame. I had plans.|Dommage. J’avais des projets.|Peccato. Avevo dei progetti.|Qué pena. Ya tenía planes.|残念。もう計画立てたのに。|可惜。我都想好怎么用了。
`)

shopScene('cans',`
Bei uns steht eine von den Dosen.|We’ve got one of our tins at home.|On a une de nos boîtes à la maison.|A casa abbiamo una delle nostre scatole.|Tenemos una lata de las nuestras en casa.|うちにもここの缶があるよ。|我家有个咱们做的铁盒。
Kekse drin?|Biscuits inside?|Des biscuits dedans ?|Dentro ci sono biscotti?|¿Con galletas?|中はクッキー？|装的饼干？
Knöpfe. Wie bei allen Leuten.|Buttons. Same as everyone else.|Des boutons. Comme partout.|Bottoni. Come tutti.|Botones. Como todo el mundo.|ボタン。どこも同じさ。|纽扣。谁家不这样。
Ich fall jedes Mal drauf rein.|Gets me every time.|Je me fais avoir à chaque fois.|Ci casco ogni volta.|Siempre pico.|毎回だまされるんだ。|我每回都上当。
`)

shopScene('payday',`
Der Laster ist doch längst weg.|That truck’s long gone.|Le camion est déjà loin.|Il camion è partito da un pezzo.|El camión ya se fue hace rato.|トラックはとっくに出たよ。|卡车早开走了啊。
Das Geld macht die Reise zu Fuß.|The money’s coming back on foot.|L’argent revient à pied.|I soldi tornano a piedi.|El dinero vuelve a pie.|お金は歩いて戻るのさ。|钱是走路回来的。
Wie lange dauert der Rückweg?|How long’s the walk back?|C’est long, le retour ?|Quanto dura il ritorno?|¿Cuánto tarda en volver?|帰りはどれくらい？|得走多久？
Steht im Zahlungskalender.|Check the cash calendar.|Regarde l’échéancier.|Guarda lo scadenzario.|Mira el calendario de pagos.|入金予定表に載ってるよ。|看收款日历就知道了。
`)

shopScene('jammed',`
Noch mehr Teile am Packtisch.|More parts piling up at packing.|Encore des pièces à emballer.|Altri pezzi da imballare.|Más piezas en la mesa de embalaje.|梱包台にまた部品が。|包装台上又堆了一批。
Die Presse schafft noch mehr.|The press can make more.|La presse peut en faire plus.|La pressa può farne di più.|La prensa puede hacer más.|プレス機はもっと作れるよ。|冲床还能再快点。
Soll ich die Kisten stapeln?|Shall I stack the boxes?|J’empile les caisses ?|Impilo le casse?|¿Apilo las cajas?|箱、積もうか？|要我把箱子码起来吗？
Pack mit an. Dann sehen wir uns wieder.|Help me pack. Then I’ll see you again.|Aide-moi à emballer, je te verrai de nouveau.|Aiutami a imballare, così ti rivedo.|Ayúdame a embalar y volveré a verte.|梱包手伝って。箱で君が見えない。|来帮我打包吧。箱子都把你挡住了。
`)

shopScene('missing',`
Auf dem Dienstplan ist ein Loch.|There’s a hole in the rota.|Y a un trou dans le planning.|C’è un buco nei turni.|Hay un hueco en el cuadrante.|シフト表に穴があるよ。|排班表上有个空。
Da steht doch „Vertretung“.|It says “cover” right there.|C’est écrit « remplaçant ».|C’è scritto « sostituto ».|Ahí pone «suplente».|「代役」って書いてある。|那儿写着“替班”啊。
Wie heißt die mit Vornamen?|What’s Cover’s first name?|Et son prénom, c’est quoi ?|E di nome come fa?|¿Y cómo se llama de pila?|代役さんの下の名前は？|替班姓什么？
Meistens so wie ich.|Usually the same as mine.|En général, le mien.|Di solito come me.|Normalmente, igual que yo.|だいたい僕と同じ。|一般跟我一个姓。
`)

shopScene('driver',`
Wann kommt die Lieferung?|When’s the delivery due?|Elle arrive quand, la livraison ?|Quando arriva la consegna?|¿Cuándo viene la entrega?|荷物、いつ着く？|货什么时候到？
Sowie ich mich hinsetze.|As soon as I sit down.|Dès que je m’assois.|Appena mi siedo.|En cuanto me siente.|僕が座った途端さ。|我一坐下就到。
Dann setz dich doch.|Well, sit down then.|Ben assieds-toi.|Allora siediti.|Pues siéntate.|じゃあ座ってよ。|那你快坐下呀。
Erst lass ich den Kaffee abkühlen.|Let me cool my coffee first.|Je laisse d’abord refroidir le café.|Prima lascio raffreddare il caffè.|Primero dejo enfriar el café.|先にコーヒー冷まさせて。|先让我把咖啡晾凉。
`)

shopScene('pride',`
Hab unser Zeichen im Laden gesehen.|Saw our mark in a shop.|J’ai vu notre logo en vitrine.|Ho visto il nostro marchio in negozio.|Vi nuestra marca en una tienda.|店でうちの印を見たよ。|我在商店看见咱们的商标了。
Und? Hast du’s gekauft?|Did you buy it?|Alors, t’as acheté ?|E l’hai comprato?|¿Lo compraste?|買った？|买了吗？
Hab meiner Mutter gezeigt, wo es sitzt.|I showed Mum where to look.|J’ai montré à ma mère où regarder.|Ho mostrato a mamma dove guardare.|Le enseñé a mi madre dónde mirar.|母さんに場所を教えた。|我指给我妈看了。
Und sie hat’s gekauft.|And she bought it.|Et elle l’a acheté.|E lei l’ha comprato.|Y ella lo compró.|で、お母さんが買った。|然后她就买了。
Drei Stück. Für die Verwandtschaft.|Three of them. For the family.|Trois. Pour la famille.|Tre. Per i parenti.|Tres. Para la familia.|三つも。親戚の分だって。|买了三个。要送亲戚。
Die Frau gehört in den Verkauf.|Get that woman a job in sales.|Embauchez-la à la vente !|Assumetela alle vendite!|¡Que la fichen para ventas!|営業に来てもらおうよ。|得请她来跑销售。
`)

shopScene('football',`
Wie ging das Spiel aus?|What was the score?|Le match, ça a donné quoi ?|Com’è finita la partita?|¿Cómo quedó el partido?|試合どうだった？|比赛结果呢？
Eins zu null. Mein Tor.|One nil. My goal.|Un à zéro. Mon but.|Uno a zero. Gol mio.|Uno a cero. Gol mío.|一対ゼロ。僕のゴール。|一比零。我进的球。
Du spielst doch im Tor.|But you’re the goalie.|Mais tu joues gardien.|Ma tu sei in porta.|Pero tú eres el portero.|君、キーパーだろ。|你不是守门员吗？
Ich sagte ja, mein Tor.|That’s what I said. My goal.|C’est ce que je dis. Mon but.|Appunto. La mia porta.|Eso digo. Mi portería.|だから僕のゴールにさ。|是呀，进了我守的门。
`)

shopScene('thermos',`
Die Flasche hält Heißes heiß.|This flask keeps hot things hot.|Ce thermos garde le chaud au chaud.|Il termos tiene caldo il caldo.|El termo mantiene caliente lo caliente.|この水筒、熱い物は熱いまま。|这壶能保温。
Und Kaltes kalt.|And cold things cold.|Et le froid au froid.|E freddo il freddo.|Y lo frío, frío.|冷たい物は冷たいまま。|还能保冷。
Ich hatte Kaffee und Eis drin.|I put coffee and ice cream in.|J’y ai mis du café et de la glace.|Ci ho messo caffè e gelato.|Metí café y helado.|コーヒーとアイスを入れたんだ。|我放了咖啡和冰激凌。
Beides auf einmal?|Both at once?|Les deux à la fois ?|Insieme?|¿A la vez?|一緒に？|一起放的？
Woher soll die das wissen?|How’s it meant to know?|Comment il sait, le thermos ?|Il termos come fa a saperlo?|¿Cómo lo iba a saber el termo?|水筒はどう見分けるんだ？|壶怎么分得清？
Gib her. Ich mag Eiskaffee.|Hand it over. I like iced coffee.|Passe. J’aime le café glacé.|Passa qui. Adoro il caffè freddo.|Dámelo. Me gusta el café helado.|ちょうだい。アイスコーヒー好きだよ。|给我吧。我爱喝冰咖啡。
`)

shopScene('photo',`
Morgen ist das Belegschaftsfoto.|Staff photo tomorrow.|Demain, photo du personnel.|Domani foto del personale.|Mañana toca foto de plantilla.|明日は集合写真だ。|明天拍全厂合影。
Ziehst du die gute Hose an?|Wearing your good trousers?|Tu mets ton beau pantalon ?|Metti i pantaloni buoni?|¿Te pones los pantalones buenos?|よそ行きのズボンで来る？|穿你那条好裤子吗？
Ich steh wieder hinten.|I’m in the back row again.|Je suis encore au dernier rang.|Sono di nuovo dietro.|Me toca otra vez atrás.|また後ろの列だよ。|我又站最后一排。
Dann reicht die gute Mütze.|Just the good cap then.|Alors la belle casquette suffira.|Allora basta il berretto buono.|Entonces con la gorra buena basta.|じゃあ帽子だけでいいね。|那戴顶好帽子就够了。
`)

shopScene('radio',`
Darf ich das Radio anmachen?|Can I turn on the radio?|Je peux allumer la radio ?|Posso accendere la radio?|¿Puedo encender la radio?|ラジオつけていい？|我能开收音机吗？
Läuft seit sechs.|Been on since six.|Elle marche depuis six heures.|È accesa dalle sei.|Lleva desde las seis.|六時からついてるよ。|六点就开了。
Ich hör nur dieses Tacktacktack.|All I hear is clack clack clack.|J’entends que tac tac tac.|Sento solo tac tac tac.|Solo oigo tac tac tac.|カタカタしか聞こえない。|我只听见哒哒哒。
Heute spielt die Werkskapelle.|It’s the factory band today.|C’est la fanfare de l’usine.|Oggi suona la banda della fabbrica.|Hoy toca la banda de la fábrica.|今日は工場の楽団だ。|今天是厂乐队演奏。
`)

shopScene('pencils',`
Wer klaut immer meine Stifte?|Who keeps pinching my pencils?|Qui pique mes crayons ?|Chi mi frega le matite?|¿Quién me roba los lápices?|僕の鉛筆、誰が取ってるの？|谁老拿我铅笔？
Hinterm Ohr.|Behind your ear.|Derrière ton oreille.|Dietro l’orecchio.|Detrás de la oreja.|耳の後ろ。|耳朵后面。
Da ist nur einer.|That’s only one.|Y en a qu’un.|Ce n’è solo una.|Solo hay uno.|一本しかないよ。|只有一支啊。
Dreh mal den Kopf.|Turn your head.|Tourne la tête.|Gira la testa.|Gira la cabeza.|顔を回してみな。|你把头转过来。
`)

shopScene('bread',`
Tausche Käse gegen Leberwurst.|Cheese for liver sausage?|Fromage contre pâté ?|Formaggio per paté?|¿Queso por paté?|チーズとレバー、交換しない？|奶酪换肝肠？
Leg eine Gurke drauf.|Throw in a pickle.|Ajoute un cornichon.|Aggiungi un cetriolino.|Añade un pepinillo.|ピクルスもつけて。|再加根酸黄瓜。
Du gehörst in den Einkauf.|You belong in purchasing.|Va bosser aux achats.|Sei da ufficio acquisti.|Lo tuyo son las compras.|購買部向きだね。|你该去采购科。
Da gibt’s auch keine Gurken.|No pickles there either.|Là non plus, y a pas de cornichons.|Neanche lì hanno i cetriolini.|Ahí tampoco hay pepinillos.|あそこにもピクルスはないよ。|那儿也没酸黄瓜。
`)

shopScene('clock',`
Die Uhr geht sieben Minuten vor.|The clock’s seven minutes fast.|La pendule avance de sept minutes.|L’orologio è avanti di sette minuti.|El reloj adelanta siete minutos.|あの時計、七分進んでる。|钟快了七分钟。
Meldest du das dem Meister?|Telling the foreman?|Tu préviens le chef ?|Lo dici al capo?|¿Se lo dices al encargado?|班長に伝える？|跟班长说吗？
Selbstverständlich.|Certainly.|Bien entendu.|Certamente.|Por supuesto.|もちろん。|当然。
Wann denn?|When, exactly?|Quand ça ?|Quando?|¿Cuándo?|いつ？|什么时候？
Pünktlich zum Feierabend.|Right at clocking-off time.|Pile à la sortie.|Appena finisce il turno.|Justo al salir.|終業時間ぴったり。|准点下班时。
Nach welcher Uhr?|By which clock?|À quelle pendule ?|Secondo quale orologio?|¿Según qué reloj?|どの時計で？|按哪只钟？
`)

shopScene('dance',`
Samstag ist Tanz im Adler.|Dancing at the Eagle on Saturday.|Bal à l’Aigle samedi.|Sabato si balla all’Aquila.|El sábado hay baile en el Águila.|土曜は鷲亭でダンスだ。|周六老鹰酒馆有舞会。
Ich kann nur drei Schritte.|I only know three steps.|Je connais que trois pas.|So fare solo tre passi.|Solo sé tres pasos.|三歩しか踊れないよ。|我只会走三步。
Welche denn?|Which ones?|Lesquels ?|Quali?|¿Cuáles?|どんな？|哪三步？
Rein, umdrehen, wieder raus.|In, turn, straight back out.|Entrer, demi-tour, sortir.|Entro, mi giro, esco.|Entro, giro y salgo.|入る、回れ右、帰る。|进门，转身，出去。
`)

shopScene('careful',`
Sie stehen doch direkt vor mir. Was soll ich da sagen?|You’re standing right here. What am I supposed to say?|Avec vous juste en face, je dis quoi ?|Con lei qui davanti, cosa dovrei dire?|Con usted delante, ¿qué quiere que diga?|目の前にいらっしゃるのに、何と言えば？|您就站在面前，让我怎么说呢？
`)

shopScene('notes',`
Würden Sie den Bleistift mal weglegen?|Would you put that pencil down?|Vous pourriez poser ce crayon ?|Può posare quella matita?|¿Podría soltar ese lápiz?|その鉛筆、置いていただけます？|能不能先把铅笔放下？
`)

shopScene('fine',`
Alles bestens. So schreiben Sie’s bitte auf.|All wonderful. Please write exactly that.|Tout va à merveille. Notez bien ça.|Tutto benissimo. Scriva proprio così.|Todo estupendo. Apúntelo tal cual.|万事順調。そう書いてください。|一切都好。请就这么记。
`)

shopScene('heard',`
Hier hat sich wirklich was getan, seit ich den Mund aufgemacht hab.|Something actually changed here when I spoke up.|Ici, ça a vraiment bougé quand j’ai ouvert la bouche.|Qui è cambiato davvero qualcosa da quando ho parlato.|Aquí algo cambió de verdad cuando hablé.|声を上げたら、本当にここが変わったよ。|我提了意见，厂里还真改了。
Dann trau ich mich vielleicht auch.|Maybe I’ll speak up too.|Alors j’oserai peut-être aussi.|Allora forse ci provo anch’io.|Entonces igual me animo yo.|じゃあ僕も言ってみようかな。|那我也敢说了。
`)

shopScene('ignored',`
Seit meiner Bitte sind Monate rum. Ich spar mir die nächste.|Months since I asked. I won’t bother again.|J’ai demandé il y a des mois. Je m’épargne la prochaine fois.|Ho chiesto mesi fa. La prossima volta lascio perdere.|Lo pedí hace meses. No pienso volver a pedirlo.|頼んで何か月もたった。もういいよ。|提了好几个月了。下回懒得再提了。
Komm, diesmal gehen wir zu zweit hin.|Come on, we’ll go together this time.|Viens, cette fois on y va à deux.|Dai, stavolta ci andiamo insieme.|Venga, esta vez vamos juntos.|今度は二人で行こう。|走，这次我陪你去。
`)

shopScene('ban',`
Seit dem Rauchverbot fehlt mir die Runde im Hof.|Since the smoking ban I miss the gang outside.|Depuis l’interdiction, nos pauses dans la cour me manquent.|Da quando è vietato fumare mi manca il gruppo in cortile.|Desde que prohibieron fumar echo de menos la tertulia del patio.|禁煙になって中庭の仲間が恋しいよ。|禁烟以后，我挺想念院里那帮人的。
Den Kaffee dürfen wir noch mit rausnehmen.|We can still take coffee out.|On peut encore sortir avec le café.|Il caffè possiamo ancora portarlo fuori.|Aún podemos sacar el café.|コーヒーなら外に持っていけるよ。|咖啡还能带出去呀。
`)

shopScene('rent',`
Für den Lohn hier kann ich mir die Wohnung bald sparen.|On our wages I’ll soon have to give up my flat.|Avec cette paie, je vais devoir rendre les clés.|Con questa paga dovrò lasciare casa.|Con este sueldo pronto tendré que dejar el piso.|ここの給料じゃ、もうすぐ家賃が払えない。|靠厂里这点工资，快租不起房了。
Weiß man das oben?|Do they know upstairs?|Ils savent ça, là-haut ?|Di sopra lo sanno?|¿Lo saben arriba?|上の人は知ってる？|楼上知道吗？
Die kennen meinen Lohn auf den Pfennig.|They know my wages to the penny.|Ils connaissent ma paie au centime près.|Sanno la mia paga al centesimo.|Conocen mi sueldo al céntimo.|僕の給料は一銭まで知ってる。|我挣多少，他们一分不差都知道。
Meine Miete bring ich denen mal mit.|I’ll show them my rent bill.|J’apporte ma quittance, alors.|Porterò la ricevuta dell’affitto.|Les llevaré el recibo del alquiler.|うちの家賃の明細も持っていこう。|我得把房租单给他们看看。
`)

shopScene('late',`
Ich mag die Arbeit. Bloß hätte ich gern noch was vom Tag.|I like the job. I’d like some day left over too.|J’aime le boulot. J’aimerais qu’il me reste un bout de journée.|Mi piace il lavoro. Vorrei che mi restasse un po’ di giornata.|Me gusta el trabajo. Quisiera que me quedara algo de día.|仕事は好き。でも自分の時間も欲しい。|我喜欢这活儿，也想白天有点自己的时间。
Mein Garten kennt mich nur mit Taschenlampe.|My garden only knows me by torchlight.|Mon jardin me connaît à la lampe de poche.|Il mio orto mi vede solo con la torcia.|Mi huerto solo me ve con linterna.|うちの庭にはいつも懐中電灯だよ。|我都是打着手电去浇菜。
`)

shopScene('reward',`
Mit dem Lohn hier kann ich endlich was zurücklegen.|I can finally save a bit on these wages.|Avec cette paie, je peux enfin mettre un peu de côté.|Con questa paga riesco finalmente a risparmiare.|Con esta paga por fin puedo ahorrar algo.|この給料ならやっと貯金できる。|照现在的工资，终于能攒点钱了。
Erzähl das bloß meinem Kühlschrank nicht.|Don’t tell my fridge.|Dis surtout pas ça à mon frigo.|Non dirlo al mio frigo.|Que no se entere mi nevera.|うちの冷蔵庫には内緒ね。|可别让我家冰箱知道。
Ist der kaputt?|Is it broken?|Il est en panne ?|È rotto?|¿Se ha roto?|壊れたの？|坏了？
Der wartet nur auf Zahltag.|It’s waiting for payday.|Il attend juste la paie.|Aspetta il giorno di paga.|Solo espera que cobre.|給料日を待ってるんだ。|就等发薪日再坏呢。
`)

shopScene('alone',`
Seit den versetzten Pausen esse ich allein. Fehlt mir was.|I eat alone on staggered breaks. I miss the company.|Avec ces pauses décalées, je mange en solo. Les autres me manquent.|Con le pause sfalsate mangio da solo. Mi manca la compagnia.|Con los descansos escalonados como a solas. Echo de menos al grupo.|休憩がずれて一人で昼飯。寂しいよ。|错开休息以后总是一个人吃饭，挺想大家的。
`)

shopScene('suspicion',`
Wenn die da oben fragen, sag ich nur noch „läuft“.|When the suits ask, I just say “fine” now.|Quand la direction demande, je dis juste « ça va ».|Se me lo chiedono di sopra, rispondo solo « bene ».|Si preguntan los de arriba, ya solo digo «bien».|上に聞かれたら「順調」としか言わないよ。|楼上的人问起来，我只说“挺好”。
Und wenn ich frage?|And if I ask?|Et si c’est moi ?|E se chiedo io?|¿Y si pregunto yo?|僕が聞いたら？|那我问呢？
Wie viel Zeit hast du?|How long have you got?|T’as combien de temps ?|Quanto tempo hai?|¿Cuánto tiempo tienes?|時間ある？|你有多少时间？
Ich hol die große Kanne.|I’ll get the big coffee pot.|Je vais chercher la grande cafetière.|Prendo la caffettiera grande.|Traigo la cafetera grande.|大きなポット持ってくる。|我去提壶茶来。
`)

shopScene('silent',`
Ich trau dem Frieden hier nicht.|I don’t trust this quiet spell.|Ce calme ne me dit rien qui vaille.|Non mi fido di questa calma.|No me fío de tanta calma.|この静けさ、信用できないな。|厂里这么安静，我心里没底。
Du meinst, weil oben die Tür zu ist?|Because the office door’s shut?|À cause de la porte fermée là-haut ?|Per la porta chiusa di sopra?|¿Por la puerta cerrada de arriba?|上の扉が閉まってるから？|因为楼上关着门？
`)

shopScene('leave',`
Ich guck jetzt sonntags bei den Stellenanzeigen.|I read the job ads on Sundays now.|Le dimanche je lis les offres d’emploi, maintenant.|Ora la domenica guardo gli annunci di lavoro.|Ahora los domingos miro ofertas de empleo.|最近、日曜は求人欄を見てるよ。|现在每到周日我都翻招聘栏。
Lass mir die Seite übrig.|Save that page for me.|Garde-moi la page.|Tienimi da parte la pagina.|Guárdame esa página.|そのページ、取っといて。|那页给我留着。
`)

shopScene('tired',`
Ich hab hier mal gepfiffen bei der Arbeit.|I used to whistle on the job here.|Avant, je sifflais en travaillant ici.|Una volta qui lavoravo fischiettando.|Antes trabajaba silbando aquí.|前はここで口笛吹きながら働いてた。|以前我干活时还吹口哨呢。
Ich weiß. Immer dieselben drei Töne.|I know. Same three notes every time.|Je sais. Toujours les trois mêmes notes.|Lo so. Sempre le stesse tre note.|Lo sé. Siempre las mismas tres notas.|覚えてる。いつも同じ三音。|记得。翻来覆去就那三个音。
Hat dich furchtbar genervt.|Drove you mad.|Ça te rendait dingue.|Ti dava sui nervi.|Te ponía de los nervios.|うるさがってたよね。|你那时烦死了。
Jetzt fehlen sie mir.|Now I miss them.|Maintenant, elles me manquent.|Adesso mi mancano.|Ahora las echo de menos.|今は懐かしいよ。|现在倒挺想听的。
`)

shopScene('sunday',`
Schon sonntags drückt mir der Montag auf den Magen.|I feel Monday in my gut by Sunday.|Dès dimanche, le lundi me noue l’estomac.|Già di domenica il lunedì mi chiude lo stomaco.|El domingo ya tengo el lunes atravesado.|日曜から月曜のことを思うと胃が痛い。|一到周日，想到周一就胃疼。
Setz dich nachher zu uns, ja?|Come sit with us later, all right?|Viens t’asseoir avec nous après, d’accord ?|Dopo siediti con noi, va bene?|Luego siéntate con nosotros, ¿vale?|あとでこっちにおいでよ。|待会儿过来跟我们坐吧。
`)

shopScene('mixed',`
Halb so viel Papierkram und ich wär hier richtig gern.|Halve the paperwork and I’d love it here.|Avec moitié moins de paperasse, j’adorerais travailler ici.|Con metà scartoffie qui starei benissimo.|Con la mitad de papeleo estaría encantado aquí.|書類が半分ならここが大好きになるのに。|表格少一半，我就真喜欢这儿了。
Schreib’s auf. In dreifacher Ausfertigung.|Put it in writing. In triplicate.|Mets-le par écrit. En trois exemplaires.|Mettilo per iscritto. In triplice copia.|Ponlo por escrito. Por triplicado.|書面で出して。三部ね。|写个申请吧。一式三份。
`)

shopScene('fair',`
Oben sollten sie mal eine Schicht mitlaufen.|The suits should try a shift down here.|La direction devrait faire un service avec nous.|I dirigenti dovrebbero farsi un turno qui.|Los de arriba deberían hacer un turno aquí.|上の人も一度ここで働いてみればいい。|楼上那几位该下来跟一天班。
Mit meinen Schuhen. Die drücken.|In my shoes. They pinch.|Avec mes chaussures. Elles serrent.|Con le mie scarpe. Stringono.|Con mis zapatos. Aprietan.|僕の靴でね。きついよ。|穿我的鞋。夹脚。
`)

shopScene('team',`
Ich bleib wegen der Leute hier.|It’s the people who keep me here.|Je reste pour les collègues.|Resto per i colleghi.|Me quedo por la gente.|仲間がいるから続けてる。|我是冲着这帮工友才留下的。
Sag das mal lauter. Ich hör das gern.|Say that louder. I like hearing it.|Dis-le plus fort. Ça fait plaisir.|Dillo più forte. Mi fa piacere.|Dilo más alto. Me gusta oírlo.|もっと大きい声で。うれしいから。|大点声，我爱听。
`)

shopScene('recommend',`
Ich hab meiner Schwester geraten, sich hier zu bewerben.|I told my sister to apply here.|J’ai conseillé à ma sœur de postuler ici.|Ho detto a mia sorella di fare domanda qui.|Le he dicho a mi hermana que pida trabajo aquí.|妹にもここを勧めたんだ。|我让妹妹也来这儿应聘。
Versteht ihr euch noch?|Still on speaking terms?|Vous vous parlez encore ?|Vi parlate ancora?|¿Todavía os habláis?|今も仲いいの？|你们现在还说话吗？
Bestens. Deswegen ja.|Very well. That’s why.|Très bien. Justement.|Benissimo. Proprio per questo.|De maravilla. Por eso.|仲がいいから勧めたのさ。|关系好才推荐的呀。
Dann halt ich ihr den Spind frei.|Then I’ll save her a locker.|Alors je lui garde un casier.|Allora le tengo un armadietto.|Entonces le guardo una taquilla.|じゃあロッカー空けとくよ。|那我给她留个柜子。
`)

shopScene('stay',`
Für ein paar Pfennig mehr kriegt mich hier keiner weg.|It’ll take more than a few pennies to get me to leave.|Pour quelques sous de plus, je pars pas d’ici.|Per qualche soldo in più non me ne vado.|Por unas monedas más no me voy de aquí.|少し給料が高いくらいじゃ辞めないよ。|多给几个钱也挖不走我。
Wie viele Pfennig genau?|How many pennies exactly?|Combien de sous exactement ?|Quanti soldi esattamente?|¿Cuántas monedas exactamente?|具体的にはいくら？|具体几个钱？
`)

shopScene('respect',`
Ich kann hier sogar dem Chef widersprechen.|I can even disagree with the boss here.|Ici je peux même contredire le patron.|Qui posso perfino contraddire il capo.|Aquí hasta puedo llevarle la contraria al jefe.|ここじゃ社長にも意見が言える。|在这儿我连老板的意见都敢反驳。
Das glaub ich dir nicht.|I don’t believe you.|Je te crois pas.|Non ti credo.|No te creo.|信じられない。|我不信。
Gestern erst. Ging um den Fußball.|Just yesterday. About football.|Hier encore. Pour le foot.|Proprio ieri. Sul calcio.|Ayer mismo. Sobre fútbol.|昨日も。サッカーの話でね。|昨天才反驳过。聊足球的时候。
Na, das nenn ich Mut.|Now that takes guts.|Ça, c’est du courage.|Questo sì che è coraggio.|Eso sí es valor.|それは勇気がいるね。|那可真够大胆的。
`)

shopScene('home',`
Ich komm gern her. Hier merkt einer, wenn ich fehle.|I like coming in. Someone here notices if I’m missing.|J’aime venir ici. On remarque quand je manque.|Vengo volentieri. Qui si accorgono se manco.|Me gusta venir. Aquí se nota si falto.|ここが好きだよ。休むと誰かが気づいてくれる。|我喜欢来这儿。哪天没来，总有人惦记。
Mir fällt’s schon am Tor auf.|I notice right at the gate.|Moi, je le vois dès le portail.|Io me ne accorgo già al cancello.|Yo lo noto ya en la entrada.|僕は門で気づくよ。|我一到厂门就知道了。
`)

shopScene('friends',`
Bei uns erklärt dir einer die Arbeit auch ein drittes Mal.|People here will show you how even a third time.|Ici, on t’explique le travail même une troisième fois.|Qui ti spiegano il lavoro anche una terza volta.|Aquí te explican el trabajo hasta por tercera vez.|ここでは三回目でも教えてくれる。|在这儿问第三遍也有人教。
Gut, dass du beim vierten Mal zu mir kamst.|Good thing you asked me the fourth time.|Heureusement qu’à la quatrième tu m’as demandé.|Per fortuna la quarta volta hai chiesto a me.|Menos mal que a la cuarta me preguntaste a mí.|四回目は僕のところに来たね。|好在第四回你来问我了。
`)

shopScene('quality',`
Was wir hier machen, würd ich selber kaufen.|I’d buy what we make here.|Ce qu’on fabrique ici, je l’achèterais.|Quello che facciamo qui lo comprerei anch’io.|Yo compraría lo que hacemos aquí.|ここの製品なら自分でも買いたいよ。|咱们造的东西，我自己都愿意买。
Zum Personalpreis?|At staff rates?|Au tarif du personnel ?|Con lo sconto dipendenti?|¿Con descuento de empleado?|社員割引で？|按内部价？
Zum vollen Preis.|Full price.|Plein tarif.|A prezzo pieno.|A precio completo.|定価で。|原价买。
Das schreib ich dem Verkauf.|I’ll tell sales.|Je le dis aux commerciaux.|Lo dico alle vendite.|Se lo diré a ventas.|営業に伝えとく。|我得跟销售科说说。
`)

shopScene('craft',`
Ich mag’s, wenn am Abend was dasteht, das morgens noch Blech war.|I like seeing something finished that was sheet metal this morning.|J’aime voir le soir ce qui n’était que tôle le matin.|Mi piace vedere la sera cosa è diventata la lamiera del mattino.|Me gusta ver por la tarde lo que era chapa esta mañana.|朝は鉄板だった物が夕方には形になる。いいね。|早上还是铁皮，晚上就成了东西。我喜欢这点。
Bei mir ist es meistens der leere Brotkasten.|For me it’s usually an empty lunch box.|Pour moi, c’est souvent la gamelle vide.|Per me di solito è la gavetta vuota.|Para mí suele ser la fiambrera vacía.|僕のはたいてい空の弁当箱だ。|我眼前通常只剩个空饭盒。
`)

shopScene('laugh',`
Hier darf man wenigstens bei der Arbeit lachen.|At least we can laugh on the job here.|Ici, au moins, on peut rire en travaillant.|Almeno qui si può ridere sul lavoro.|Aquí por lo menos podemos reírnos trabajando.|ここは仕事中に笑ってもいいからね。|在这儿干活，起码还能笑出声。
Laut Dienstplan erst ab halb zehn.|Rota says only after nine thirty.|D’après le planning, pas avant neuf heures et demie.|Da orario solo dopo le nove e mezza.|Según el horario, a partir de las nueve y media.|予定表では九時半からだよ。|按排班表得九点半以后。
`)

shopScene('apprentice',`
Hier würde ich noch mal in die Lehre gehen.|I’d do my apprenticeship here all over again.|Je referais volontiers mon apprentissage ici.|Rifarei l’apprendistato qui.|Volvería a ser aprendiz aquí.|またここで見習いから始めてもいいよ。|再当一回学徒，我还选这儿。
Diesmal weißt du, wo der Besen steht.|This time you know where the broom is.|Cette fois tu sais où est le balai.|Stavolta sai dov’è la scopa.|Esta vez ya sabes dónde está la escoba.|今度はほうきの場所を知ってるね。|这回你知道扫帚放哪儿了。
`)

shopScene('gate',`
Wenn ich morgens das Werkstor sehe, geht’s mir gleich besser.|I feel better as soon as I see the factory gate in the morning.|Le matin, rien que voir le portail me fait du bien.|Al mattino sto già meglio quando vedo il cancello.|Por la mañana me anima ver la entrada de la fábrica.|朝、工場の門を見ると元気が出る。|早晨一看见厂门，我就精神了。
Mir abends auch.|Same here in the evening.|Moi aussi, le soir.|Anche a me, la sera.|A mí también, por la tarde.|僕は夕方にね。|我也是，不过是下班时。
`)

shopScene('ideas',`
Manchmal wüsste ich gern, wohin unsere Vorschläge verschwinden.|Sometimes I wonder where our suggestions disappear to.|Je me demande où disparaissent nos idées.|Ogni tanto mi chiedo dove finiscano le nostre proposte.|A veces me pregunto adónde van nuestras sugerencias.|提案したこと、どこへ消えるんだろう。|真想知道咱提的建议都去哪儿了。
Mal unter dem kurzen Tischbein nachsehen?|Checked under the short table leg?|T’as regardé sous le pied bancal ?|Hai guardato sotto la gamba corta del tavolo?|¿Has mirado debajo de la pata corta de la mesa?|短い机の脚の下は見た？|看看是不是拿去垫桌脚了？
`)

shopScene('listen',`
Ein Morgen hier unten würde der Direktion guttun.|A morning down here would do management good.|Une matinée ici ferait du bien à la direction.|Una mattina qui farebbe bene alla direzione.|Una mañana aquí le iría bien a la dirección.|経営陣も半日ここで過ごすといい。|管理层该来车间待一上午。
Gib ihnen meinen Wecker.|Lend them my alarm clock.|Prête-leur mon réveil.|Prestagli la mia sveglia.|Préstales mi despertador.|僕の目覚ましを貸してあげて。|我的闹钟借给他们。
`)

shopScene('rain',`
Ich zähl die Stunden bis Feierabend.|I’m counting the hours till we clock off.|Je compte les heures jusqu’à la sortie.|Conto le ore fino a fine turno.|Cuento las horas para salir.|終業まであと何時間だろう。|我就数着钟点等下班。
Sogar wenn’s draußen schüttet?|Even when it’s pouring out?|Même quand il pleut à seaux ?|Anche se diluvia?|¿Aunque llueva a cántaros?|土砂降りでも？|外面下暴雨也盼着？
Dann besonders. Da hört mich keiner fluchen.|Especially then. Nobody can hear me swear.|Surtout là. Personne ne m’entend râler.|Soprattutto allora. Nessuno mi sente imprecare.|Sobre todo entonces. Nadie me oye maldecir.|なおさら。悪態ついても聞こえない。|那更好了。骂两句也没人听见。
Ich hab einen Schirm für zwei.|I’ve got an umbrella big enough for two.|J’ai un parapluie pour deux.|Ho un ombrello per due.|Tengo paraguas para dos.|二人で入れる傘があるよ。|我有把双人伞。
`)

shopScene('breath',`
Manchmal brauch ich nach Feierabend erst mal zehn Minuten Luft.|Some days I need ten minutes of fresh air after work.|Parfois il me faut dix minutes au grand air après le travail.|A volte a fine turno mi servono dieci minuti all’aperto.|A veces necesito diez minutos de aire al salir.|仕事の後、十分は外の空気を吸わないと。|有时下班得先在外面透十分钟气。
Die da oben sollten hier unten mal tief einatmen.|Upstairs should come down and take a deep breath.|La direction devrait venir respirer un bon coup ici.|Quelli di sopra dovrebbero fare un bel respiro qui.|Los de arriba deberían respirar hondo aquí abajo.|上の人にここで深呼吸してほしいね。|楼上那几位真该下来深呼吸试试。
`)

registerLocale(`
Werkgespräche|Shop talk|Échos de l’atelier|Voci di fabbrica|Charlas de fábrica|工場の会話|车间闲聊
Mithören|Listen in|Écouter|Ascolta|Escuchar|耳を傾ける|听听看
Am Durchgang|In the doorway|Dans le passage|Nel passaggio|En el paso|通路で|在过道
Auf der Pausenbank|On the break bench|Sur le banc de pause|Sulla panchina|En el banco|休憩ベンチで|在休息长椅上
An den Pressen|By the presses|Aux presses|Alle presse|En las prensas|プレス機のそば|在冲床旁
An den Packtischen|At the packing tables|À l’emballage|Ai tavoli d’imballaggio|En las mesas de embalaje|梱包台で|在包装台旁
In der Halle|On the shop floor|Dans l’atelier|In reparto|En la nave|工場内|在车间里
Und sonst?|What else?|Et sinon ?|E poi?|¿Y qué más?|ほかには？|还有呢？
Wie findest du die Firma?|How do you like it here?|Que penses-tu de la boîte ?|Come ti trovi in ditta?|¿Qué te parece la empresa?|この会社をどう思う？|你觉得公司怎么样？
Älteres Gespräch|Older chat|Plus ancien|Precedente|Charla anterior|前の会話|上一段
Neueres Gespräch|Newer chat|Plus récent|Successivo|Charla siguiente|次の会話|下一段
`)

registerDialogHelp(`
listen|Lies den ganzen Wortwechsel in Ruhe nach. Die Schicht läuft weiter.|Read the full exchange at your pace. The shift continues.|Relis tout le dialogue à ton rythme. Le travail continue.|Leggi tutta la conversazione con calma. Il turno continua.|Lee la conversación completa a tu ritmo. El turno sigue.|会話をゆっくり読み返せます。作業は続きます。|可慢慢阅读整段对话，生产照常进行。
interview:company|Frage nach einer persönlichen Einschätzung. Wer dir vertraut, spricht offener.|Ask for a personal opinion. People who trust you speak more freely.|Demande un avis personnel. La confiance délie les langues.|Chiedi un parere personale. Chi si fida parla più liberamente.|Pide una opinión personal. Quien confía en ti habla con más libertad.|会社への本音を聞きます。信頼が高いほど率直に答えます。|问问员工的真实想法。越信任你，回答就越坦诚。
`)

shopScene('jamGood',`
Weißt du, warum ich hier gern arbeite?|Know why I like this place?|Tu sais pourquoi j’aime bosser ici ?|Sai perché mi piace lavorare qui?|¿Sabes por qué me gusta trabajar aquí?|ここで働くのが好きな理由、わかる？|知道我为啥爱在这儿干吗？
Weil wir im Weg stehen dürfen?|We’re allowed to be in the way?|On a le droit de gêner ?|Perché possiamo stare tra i piedi?|¿Porque nos dejan estorbar?|通せんぼできるから？|因为能在这儿挡道？
Weil du mir morgens Kaffee mitbringst.|You bring me coffee every morning.|Tu m’apportes le café tous les matins.|Mi porti il caffè ogni mattina.|Porque me traes café cada mañana.|毎朝君がコーヒーをくれるから。|因为你每天早上给我带咖啡。
Morgen bring ich drei. Einen für den Fahrer.|Tomorrow I’ll bring three. One for the driver.|Demain j’en apporte trois. Un pour le livreur.|Domani ne porto tre. Uno per chi guida.|Mañana traigo tres. Uno para el conductor.|明日は三杯。台車の人にもね。|明天带三杯。给推车的也来一杯。
`)

shopScene('jamBad',`
Bleib ruhig. Oben sitzen sie auch zusammen.|Stay. They’re having a chat upstairs too.|Reste. Là-haut aussi, ils bavardent.|Resta. Anche di sopra chiacchierano.|Quédate. Arriba también están de charla.|いいよ。上だっておしゃべり中だ。|别走。楼上也凑在一块儿聊呢。
Da heißt das Besprechung.|They call it a meeting.|Chez eux ça s’appelle une réunion.|Lì si chiama riunione.|Allí lo llaman reunión.|あっちは会議って言うんだ。|人家那叫开会。
Und bei uns gleich wieder Faulheit.|Down here it’s laziness, as usual.|Et chez nous, de la paresse, comme toujours.|E qui è subito pigrizia.|Y aquí enseguida es vagancia.|こっちはすぐサボり扱いだ。|轮到咱们就叫偷懒。
Das ärgert mich an dem Laden.|That’s what gets me about this place.|C’est ça qui m’énerve ici.|È questo che mi fa arrabbiare qui.|Eso me fastidia de esta empresa.|うちの会社のそこが嫌なんだ。|我就烦这厂里这点。
`)

shopScene('loyal',`
Drüben suchen sie Leute.|They’re hiring next door.|À côté, ils embauchent.|Di là cercano personale.|Al lado buscan gente.|隣が人を募集してるよ。|隔壁招人呢。
Und du sagst mir das erst jetzt?|And you’re only telling me now?|Et tu me le dis que maintenant ?|E me lo dici solo ora?|¿Y me lo dices ahora?|今頃教えてくれるの？|你怎么才告诉我？
Du würdest gehen?|You’d leave?|Tu partirais ?|Te ne andresti?|¿Te irías?|辞めるの？|你想走？
Nein. Ich will wissen, was sie zahlen.|No. I want to know what they pay.|Non. Je veux savoir combien ils paient.|No. Voglio sapere quanto pagano.|No. Quiero saber cuánto pagan.|いや。給料を知りたいんだ。|不走。想知道他们给多少。
Für die nächste Lohnrunde?|For the next pay talks?|Pour négocier la prochaine hausse ?|Per il prossimo aumento?|¿Para la próxima negociación?|次の賃上げ交渉に？|下回谈工资用？
Für meinen Vater. Der fragt jeden Sonntag.|For Dad. He asks every Sunday.|Pour mon père. Il demande tous les dimanches.|Per mio padre. Me lo chiede ogni domenica.|Para mi padre. Me lo pregunta cada domingo.|親父にさ。毎週日曜に聞くんだ。|给我爸个答复。他每周日都问。
Sag ihm doch, was dich hier hält.|Tell him what keeps you here.|Dis-lui ce qui te retient ici.|Digli cosa ti trattiene qui.|Dile por qué te quedas aquí.|ここに残る理由を言えば？|你跟他说说为啥愿意留在这儿呗。
Mach ich. Du bist zum Essen eingeladen.|I will. You’re invited to dinner.|C’est prévu. Tu viens dîner chez nous.|Lo farò. Vieni a cena da noi.|Lo haré. Te esperamos para cenar.|そうするよ。君も夕飯においで。|行。周日来我家吃饭吧。
`)

shopScene('quit',`
Lies mal. Klingt das so gut?|Read this. Does it sound right?|Lis ça. Ça va comme ça ?|Leggi qui. Suona bene?|Lee esto. ¿Suena bien?|これ読んで。どうかな？|帮我看看。这样写行吗？
„Hiermit kündige ich …“|“I hereby resign…”|« Par la présente, je démissionne… »|«Con la presente mi dimetto…»|«Por la presente, renuncio…»|「一身上の都合により…」|“本人在此提出辞职……”
Nicht so laut!|Keep it down!|Moins fort !|Piano!|¡Más bajo!|声が大きいよ！|小点声！
Seit wann trägst du das mit dir rum?|How long have you carried that around?|Ça fait combien de temps que tu gardes ça ?|Da quanto te la porti dietro?|¿Desde cuándo llevas eso encima?|いつから持ち歩いてるの？|这信你揣多久了？
Siehst du, wie dünn das Papier ist?|See how thin the paper’s worn?|Tu vois comme le papier s’use ?|Vedi com’è consumata la carta?|¿Ves lo gastado que está el papel?|紙が薄くなってるだろ？|看见纸都磨薄了吗？
Geh noch mal hoch. Ich komm mit.|Go upstairs once more. I’ll come too.|Remonte les voir. Je viens avec toi.|Torna di sopra. Vengo con te.|Sube otra vez. Voy contigo.|もう一度上に行こう。一緒に行く。|再去楼上谈一次吧。我陪你。
Und wenn sie wieder nur nicken?|And if they just nod again?|Et s’ils hochent juste la tête comme d’habitude ?|E se annuiscono e basta, come sempre?|¿Y si otra vez solo asienten?|またうなずくだけだったら？|要是他们又光点头呢？
Dann tipp ich dir das auf festes Papier.|Then I’ll type it on thicker paper.|Alors je te le tape sur du papier épais.|Allora te la batto su carta più spessa.|Entonces te la paso a máquina en papel grueso.|その時は厚い紙に打ち直してあげる。|那我给你换张厚纸重新打。
`)

shopScene('suggestion',`
Weißt du noch, was ich oben gemeldet hab?|Remember what I reported upstairs?|Tu te rappelles ce que j’ai signalé là-haut ?|Ricordi cosa ho segnalato di sopra?|¿Recuerdas lo que avisé arriba?|上に相談したこと、覚えてる？|记得我跟楼上反映的事吗？
Hat jemand zugehört?|Did anyone listen?|Quelqu’un t’a écouté ?|Ti hanno dato retta?|¿Te hicieron caso?|聞いてくれた？|有人听吗？
Schon erledigt. Einfach so.|Already sorted. Just like that.|Déjà réglé. Comme ça.|Già sistemato. Così, senza storie.|Ya está resuelto. Así de fácil.|もう解決したよ。あっさりと。|都办好了。就这么快。
Und ich hab dir noch abgeraten.|And I told you not to bother.|Et moi qui te le déconseillais.|E io ti avevo detto di lasciar perdere.|Y yo te dije que ni lo intentaras.|言っても無駄って言ったのに。|亏我还劝你别提。
Ich war dreimal an der Treppe.|I got as far as the stairs three times.|J’ai fait trois allers-retours à l’escalier.|Sono arrivato tre volte alle scale.|Llegué tres veces a la escalera.|階段まで三回行ったよ。|我走到楼梯口三回。
Was war beim vierten Mal anders?|What changed the fourth time?|Et la quatrième fois ?|E la quarta volta?|¿Qué cambió a la cuarta?|四回目はどうしたの？|第四回怎么就上去了？
Die Direktion kam runter.|Management came down.|La direction est descendue.|La direzione è scesa.|La dirección bajó.|向こうが下りてきた。|领导自己下来了。
Das sollten die öfter machen.|They should do that more often.|Ils devraient faire ça plus souvent.|Dovrebbero farlo più spesso.|Deberían hacerlo más a menudo.|もっと来てほしいね。|应该常下来走走。
`)

// A works dinner often outlives the food. The sequel starts when the local paper arrives.
shopScene('thinSoup',`
Die Suppe ist heute dünn.|The soup's thin today.|La soupe est claire aujourd’hui.|Brodo leggero, oggi.|La sopa está aguada hoy.|今日のスープ、薄いね。|今天汤好稀。
Dafür gibt es Nachschlag.|But we can have seconds.|On peut se resservir.|Però si può fare il bis.|Pero se puede repetir.|でもおかわりできるよ。|可以续碗嘛。
Wie oft?|How many?|Combien de fois ?|Quante volte?|¿Cuántas veces?|何杯まで？|能续几次？
Bis einer den Boden sieht.|Until someone sees the bottom.|Jusqu’à ce qu’on voie le fond.|Finché si vede il fondo.|Hasta que se vea el fondo.|誰かが底を見るまで。|直到有人看见碗底。
Den sehe ich jetzt schon.|I can see it already.|Je le vois déjà.|Lo vedo già.|Ya lo veo.|もう見えるけど。|我已经看见了。
Dann nehm ich noch ein Brot.|I’ll have more bread, then.|Alors je reprends du pain.|Allora prendo altro pane.|Entonces cojo más pan.|じゃ、パンをもう一つ。|那我再拿块面包。
`)

shopScene('eggs',`
Du sitzt ja noch hier.|You’re still here.|Tu es encore là ?|Sei ancora qui?|¿Sigues aquí?|まだいたの？|你还在这儿啊？
Zum ersten Mal seit Wochen ist die ganze Schicht am Tisch.|First time in weeks we’ve all sat down together.|Ça fait des semaines qu’on n’a pas mangé tous ensemble.|Era da settimane che non mangiavamo tutti insieme.|Hacía semanas que no comíamos juntos.|班全員で食べるのは何週間ぶりだろう。|好几个星期没全班一起吃饭了。
Sonst seh ich die vom Lager nur im Vorbeigehen.|Usually I only see the warehouse crew in passing.|D’habitude je ne fais que croiser ceux du dépôt.|Di solito quelli del magazzino li vedo solo di sfuggita.|A los del almacén solo los veo de pasada.|いつも倉庫の人とはすれ違うだけだし。|平时跟仓库的人都只能打个照面。
Jetzt weiß ich wenigstens, warum die unsere Kisten zurückschicken.|Now I know why they send our crates back.|Au moins je sais pourquoi ils renvoient nos caisses.|Ora so perché ci rimandano le casse.|Al menos ya sé por qué devuelven las cajas.|やっと箱を返される理由が分かった。|现在总算知道他们为什么把箱子退回来了。
Warum denn?|Why’s that?|Pourquoi donc ?|Per quale motivo?|¿Por qué será?|どうして？|为什么啊？
Wir schreiben die Nummer auf die Seite, die an der Wand steht.|We put the number on the side facing the wall.|On écrit le numéro du côté du mur.|Scriviamo il numero sul lato contro il muro.|Ponemos el número en el lado que da a la pared.|番号を書いた面が壁に向いてるんだ。|咱们把编号写在了靠墙那面。
`)

shopScene('linen',`
Kalbsbraten. Weißt du noch, wann es den zuletzt gab?|Roast veal. Remember the last time we had that?|Du rôti de veau. Tu te souviens de la dernière fois ?|Arrosto di vitello. Ricordi l’ultima volta?|Ternera asada. ¿Recuerdas la última vez?|子牛のロースト。前はいつだっけ。|烤小牛肉。还记得上回吃是什么时候吗？
Als die Bank hier war.|When the bank came round.|Quand la banque est venue.|Quando è venuta la banca.|Cuando vino el banco.|銀行が来た時。|银行来人的时候。
Wer kommt denn heute?|Who’s coming today?|Qui vient aujourd’hui ?|Chi viene oggi?|¿Quién viene hoy?|今日は誰が来るの？|今天谁来？
Keiner. Heute ist der für uns.|Nobody. Today it’s for us.|Personne. Aujourd’hui c’est pour nous.|Nessuno. Oggi è per noi.|Nadie. Hoy es para nosotros.|誰も。今日は私たちのだよ。|没人。今天是给咱们吃的。
`)

shopScene('slides',`
Der Berater hat mich gefragt, wo es klemmt.|The consultant asked me what’s holding us up.|Le consultant m’a demandé où ça coince.|Il consulente mi ha chiesto dove siamo bloccati.|El consultor me preguntó dónde nos atascamos.|コンサルにどこが詰まるか聞かれた。|顾问问我哪里堵了。
Und dann?|Then what?|Et après ?|E poi?|¿Y después?|それで？|然后呢？
Hab’s ihm gezeigt.|I showed him.|Je lui ai montré.|Gliel’ho mostrato.|Se lo enseñé.|案内したよ。|我带他去看了。
Und er?|And him?|Et lui ?|E lui?|¿Y él?|向こうは？|他呢？
Hat es dem Chef gezeigt.|He showed the boss.|Il l’a montré au patron.|L’ha mostrato al capo.|Se lo enseñó al jefe.|社長を案内した。|他带老板去看了。
So einfach kommt man also ins Büro.|So that’s how you get an office job.|C’est donc ça, le travail de bureau.|Ecco come si fa carriera in ufficio.|Así se consigue un despacho.|そうやって事務職になるのか。|原来这样就能坐办公室。
`)

shopScene('sausage',`
Hast du den Leserbrief über die Kantine gelesen?|Did you read the letter about the canteen?|Tu as lu la lettre sur la cantine ?|Hai letto la lettera sulla mensa?|¿Leíste la carta sobre el comedor?|食堂の投書、読んだ？|看到那封说食堂的来信了吗？
Ja. Den hab ich geschrieben.|Yes. I wrote it.|Oui. C’est moi qui l’ai écrite.|Sì. L’ho scritta io.|Sí. La escribí yo.|うん。書いたのは私。|看到了，我写的。
Du hättest doch mit dem Meister reden können.|You could have talked to the foreman.|Tu aurais pu en parler au chef.|Potevi parlarne col caporeparto.|Podías haber hablado con el encargado.|職長に話せばよかったのに。|你可以直接跟工头说啊。
Hab ich. Zweimal.|I did. Twice.|Je l’ai fait. Deux fois.|L’ho fatto. Due volte.|Lo hice. Dos veces.|話したよ。二回。|说过了。两次。
Und jetzt?|And now?|Et maintenant ?|E adesso?|¿Y ahora?|それで今は？|那现在呢？
Heute hat er gefragt, ob ich lieber Roggenbrot mag.|Today he asked if I prefer rye bread.|Aujourd’hui il m’a demandé si je préférais le pain de seigle.|Oggi mi ha chiesto se preferisco il pane di segale.|Hoy me ha preguntado si prefiero pan de centeno.|今朝はライ麦パンの方が好きかって聞かれたよ。|今天他问我是不是更喜欢黑麦面包。
`)

shopScene('yolk',`
Der Brief in der Zeitung ist aus dem Lager.|That letter in the paper came from the warehouse.|La lettre dans le journal vient du dépôt.|La lettera sul giornale viene dal magazzino.|La carta del diario viene del almacén.|新聞の投書、倉庫からだよ。|报上那封信是仓库写的。
Wegen der Kisten?|About the crates?|À propos des caisses ?|Per le casse?|¿Por las cajas?|箱の件？|因为箱子？
Wegen der gemeinsamen Pause.|About taking breaks together.|À propos de la pause commune.|Per la pausa insieme.|Por el descanso juntos.|一緒に休憩する件。|因为大家一起休息。
Ach, dann hat ihnen das Essen auch geschmeckt.|So they liked the food too.|Alors ils ont aimé le repas aussi.|Allora è piaciuto anche a loro.|Entonces también les gustó la comida.|向こうも食事が気に入ったのか。|看来他们也觉得饭不错。
Vom Essen steht da gar nichts.|They don’t even mention the food.|Ils ne disent rien du repas.|Non parlano neanche del cibo.|No dicen nada de la comida.|食事の話は一言もないよ。|里面压根没提吃的。
Dann haben sie wohl die Kisten gemeint.|Must be about the crates after all.|Alors c’était bien les caisses.|Allora erano le casse.|Entonces sí era por las cajas.|やっぱり箱の件だね。|那说的还是箱子。
`)

shopScene('laundry',`
Die aus der Küche haben an die Zeitung geschrieben.|The kitchen crew wrote to the paper.|La cuisine a écrit au journal.|Hanno scritto al giornale dalla cucina.|Los de cocina escribieron al periódico.|厨房の人が新聞に投書したよ。|厨房的人给报社写信了。
Wegen dem Braten?|About the roast?|À cause du rôti ?|Per l’arrosto?|¿Por el asado?|ローストの件？|因为烤肉？
Die haben erst gegessen, als wir längst zu Hause waren.|They ate long after we’d gone home.|Ils ont mangé bien après notre départ.|Hanno mangiato quando eravamo già a casa.|Comieron cuando ya estábamos en casa.|私たちが帰ってずいぶん経ってから食べたって。|咱们到家好久了他们才吃上饭。
Und wir haben nicht mal die Tische abgeräumt.|We didn’t even clear the tables.|Et on n’a même pas débarrassé.|E non abbiamo neanche sparecchiato.|Y ni recogimos las mesas.|こっちは食器も片付けずに帰ったね。|我们连桌子都没收。
Das machen wir nächstes Mal anders.|Next time we’ll do our share.|La prochaine fois, on s’en charge.|La prossima volta ci pensiamo noi.|La próxima vez nos encargamos.|次は手伝おう。|下次咱们来收。
Wieso nächstes Mal? Ich geh nachher noch rüber.|Why wait? I’ll drop by later today.|Pourquoi attendre ? J’y passe tout à l’heure.|Perché aspettare? Ci passo dopo.|¿Para qué esperar? Paso luego.|次まで待つの？あとで行くよ。|干吗等下次？我一会儿就去。
`)

shopScene('overhead',`
Für die Sache mit dem Engpass gab’s jetzt doch Geld.|Turns out there was money for that bottleneck idea.|Finalement l’idée sur le goulot a rapporté.|Alla fine l’idea sul collo di bottiglia ha reso.|Al final sí había dinero por lo del cuello de botella.|例の改善案、お金が出たって。|瓶颈那事还真给钱了。
Wie viel?|How much?|Combien ?|Quanto?|¿Cuánto?|いくら？|多少钱？
Achtzehn Mark.|Eighteen marks.|Dix-huit marks.|Diciotto marchi.|Dieciocho marcos.|十八マルク。|十八马克。
Für die ganze Schicht zusammen?|Split between the whole shift?|À partager entre toute l’équipe ?|Per tutto il turno?|¿Para todo el turno?|班全員で分けるの？|全班一起分？
Für den Berater. Steht im Leserbrief.|For the consultant. It’s in the letters column.|Pour le consultant. C’est dans le courrier des lecteurs.|Per il consulente. È nelle lettere al giornale.|Para el consultor. Lo cuenta la carta al director.|顧問に。投書欄に出てるよ。|给顾问的。读者来信里写着呢。
Nächstes Mal schreiben wir rechts oben gleich den Preis drauf.|Next time we’ll put a price in the top corner.|La prochaine fois on marquera le prix en haut à droite.|La prossima volta scriviamo il prezzo in alto a destra.|La próxima vez ponemos el precio arriba a la derecha.|次は提案書の右上に値段も書こう。|下次咱们直接把价格写在提案右上角。
`)

shopScene('noTime',`
Die nebenan brauchen jetzt Geld von uns.|Next door needs our money.|Les voisins ont besoin de notre argent.|I vicini vogliono i nostri soldi.|Los vecinos necesitan nuestro dinero.|隣がうちに融資を頼んでる。|隔壁现在要找我们借钱。
Die hatten doch nie Zeit für uns.|They never had time for us.|Ils n’avaient jamais le temps pour nous.|Non avevano mai tempo per noi.|Nunca tenían tiempo para nosotros.|前は会う暇もなかったのに。|以前他们不是没空见咱们吗？
Hilde hat den alten Terminkalender rausgelegt.|Hilde put the old diary out.|Hilde a sorti le vieil agenda.|Hilde ha tirato fuori la vecchia agenda.|Hilde sacó la agenda vieja.|ヒルデが昔の手帳を出したよ。|希尔德翻出了旧日程本。
Dann wird das ein kurzes Gespräch.|This’ll be a short meeting.|La réunion sera courte.|Sarà una riunione breve.|Será una reunión corta.|すぐ終わりそうな会議だ。|看来这次会谈长不了。
`)

shopScene('lateLunch',`
Der Tarifvertrag ist gestern ausgelaufen.|Our pay deal ended yesterday.|L’accord a pris fin hier.|L’accordo è scaduto ieri.|El convenio terminó ayer.|労働協約、昨日までだったね。|工资协议昨天到期了。
Dann zahlen wir mittags wieder selbst?|So we’re paying for lunch again?|On repaie nos repas ?|Tocca di nuovo pagare il pranzo?|¿Volvemos a pagar la comida?|また昼食は自腹？|又得自己掏饭钱了？
Bis sie sich einig sind, ja.|Until they agree, yes.|Oui, le temps qu’ils se mettent d’accord.|Finché non si mettono d’accordo, sì.|Hasta que se pongan de acuerdo, sí.|合意するまではね。|是啊，得等他们谈妥。
Weißt du, wo die heute verhandeln?|Know where they’re meeting today?|Tu sais où ils négocient ?|Sai dove trattano oggi?|¿Sabes dónde negocian hoy?|今日の交渉場所、知ってる？|知道他们今天在哪儿谈吗？
Wo denn?|Where?|Où ça ?|Dove?|¿Dónde?|どこ？|哪儿？
Beim Mittagessen. Auf Firmenkosten.|Over lunch. On the company.|Au restaurant. Aux frais de la boîte.|A pranzo. Paga la ditta.|En el almuerzo. Paga la empresa.|昼食会。会社持ち。|饭桌上。公司报销。
`)

shopScene('coldPlate',`
Ich hab den Teller von der Rampe zurückgebracht.|I took the plate back from the dock.|J’ai rapporté l’assiette du quai.|Ho riportato il piatto della banchina.|Devolví el plato del muelle.|荷受けの皿を返してきた。|我把收货台的盘子还回去了。
Schon fertig gegessen?|Finished already?|Déjà fini ?|Già finito?|¿Ya se lo han comido?|もう食べたの？|吃完啦？
Die Küche war zu. Der Laster kam zu spät.|Kitchen shut. The truck ran late.|Cuisine fermée. Le camion était en retard.|Cucina chiusa. Il camion era in ritardo.|Cerró la cocina. El camión se retrasó.|厨房が閉まってた。トラックが遅れてね。|厨房关门了。货车晚点。
Dann holen wir das nächste Mal zwei Teller.|Next time we’ll get two plates.|On prendra deux assiettes la prochaine fois.|La prossima volta prendiamo due piatti.|La próxima vez pedimos dos platos.|次は二皿もらっておこう。|那下回领两份。
Darfst du nicht. Pro Kopf einer.|Can’t. One per head.|Interdit. Une par tête.|Vietato. Uno a testa.|No dejan. Uno por cabeza.|だめ。一人一皿だって。|不许。每人一份。
Dann löst das Lager ab. Ich schreib das der Zeitung.|Then the warehouse can cover the dock. I’ll write to the paper.|Alors le magasin prendra la relève. J’écris au journal.|Allora il magazzino darà il cambio. Scrivo al giornale.|Que cubra el turno el almacén. Escribiré al periódico.|じゃあ倉庫から交代を出そう。新聞に投書するよ。|那让仓库来替班。我给报社写信。
`)

shopScene('gateLetter',`
Dein Leserbrief hängt am Brett.|Your letter’s on the noticeboard.|Ta lettre est affichée.|La tua lettera è in bacheca.|Tu carta está en el tablón.|君の投書、掲示板にあるよ。|你的读者来信上了公告栏。
Hat ihn die Küche gelesen?|Did the kitchen read it?|La cuisine l’a lue ?|In cucina l’hanno letta?|¿La han leído en cocina?|厨房の人は読んだ？|食堂看了吗？
Sie hat die Öffnungszeiten druntergeschrieben.|They wrote the opening hours underneath.|Elle a écrit les horaires dessous.|Sotto hanno scritto gli orari.|Han puesto los horarios debajo.|下に営業時間を書き込んでた。|在下面添了营业时间。
Die kennt der Laster schon.|The truck knows those already.|Le camion les connaît déjà.|Il camion li conosce già.|El camión ya se los sabe.|トラックも知ってるよ、それ。|这连货车都知道了。
Wir müssen zu verschiedenen Zeiten Pause machen.|We need staggered breaks.|Il faut décaler nos pauses.|Dobbiamo sfalsare le pause.|Hay que escalonar las pausas.|休憩をずらさないとね。|咱们得错开休息。
Das sag ich der Direktion. Diesmal mündlich.|I’ll tell the boss. In person this time.|Je le dirai à la direction. De vive voix, cette fois.|Lo dico in direzione. Stavolta a voce.|Se lo diré a dirección. Esta vez de viva voz.|今度は直接、社長に言おう。|这次我亲口跟老板说。
`)

shopScene('plateSaved',`
Weißt du noch, der leere Teller?|Remember that empty plate?|Tu te souviens de l’assiette vide ?|Ricordi il piatto vuoto?|¿Recuerdas el plato vacío?|空のお皿、覚えてる？|还记得那个空盘子吗？
Seit dem neuen Pausenplan löst ihr euch ab, oder?|You covered for each other on the new break rota, right?|Avec les nouvelles pauses, vous vous relayez, non ?|Con le pause nuove vi date il cambio, vero?|Con las nuevas pausas os releváis, ¿verdad?|新しい休憩表で交代できたんだね？|换了休息表，能轮班了吧？
Genau. Jetzt kann die Rampe zum Essen.|Yes. Now the dock crew can get lunch.|Oui. Le quai peut aller manger.|Sì. Alla banchina possono andare a mangiare.|Sí. Ya pueden comer los del muelle.|うん。荷受けも食事に行ける。|嗯。收货的人能去吃饭了。
Und ich hatte schon den nächsten Brief fertig.|And I’d drafted my next letter.|Et j’avais déjà rédigé ma deuxième lettre.|E io avevo già pronta la seconda lettera.|Y yo con la segunda carta lista.|次の投書も用意したのに。|亏我把第二封信都写好了。
Lass den Umschlag da. Wir schreiben Danke drauf.|Keep the envelope. We’ll write thank you on it.|Garde l’enveloppe. On écrira merci dessus.|Tieni la busta. Ci scriviamo grazie.|Guarda el sobre. Escribiremos gracias.|封筒は残して。お礼を書こう。|信封留着。写声谢谢。
Mit beiden Namen.|Both our names this time.|On signe à deux.|Con tutte e due le firme.|Con las dos firmas.|二人の名前でね。|咱俩一起署名。
`)
