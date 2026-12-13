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
Oder wir gehen mal beiseite.|Or we could move over.|Ou on pourrait se pousser.|O potremmo spostarci noi.|O podríamos apartarnos.|こっちがどけばいいんじゃない？|要不咱俩先让让？
`)

shopScene('deadline',`
Was kriegen wir zu Weihnachten?|What are we getting for Christmas?|On aura quoi à Noël ?|Cosa ci danno a Natale?|¿Qué nos dan por Navidad?|クリスマス、何がもらえる？|圣诞节咱能拿到啥？
Für die ersten 24 gibt es eine Prämie.|There’s a bonus for the first 24.|Une prime pour les 24 premières pièces.|Un premio per i primi 24 pezzi.|Hay prima por las primeras 24 unidades.|最初の24個にボーナスが出る。|头24件有奖金。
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
Rutsch mal. Das hier ist mein Platz.|Budge up. That’s my seat.|Pousse-toi, c’est ma place.|Spostati, è il mio posto.|Haz sitio, ese es mi asiento.|ちょっと詰めて。そこ、私の席。|挪挪，这是我的座。
Steht dein Name drauf?|Got your name on it?|Y a ton nom dessus ?|C’è scritto il tuo nome?|¿Lleva tu nombre?|名前でも書いてある？|写你名字了？
Noch nicht. Hast du einen Nagel?|Not yet. Got a nail?|Pas encore. T’as un clou ?|Non ancora. Hai un chiodo?|Aún no. ¿Tienes un clavo?|まだ。釘持ってる？|还没。你有钉子吗？
Kaum haben wir ’ne Bank …|We’ve only just got the bench…|On vient à peine d’avoir un banc…|Abbiamo appena avuto una panca…|Si acabamos de estrenar el banco…|せっかくベンチができたのに…|这长椅才刚装上啊……
`)

shopScene('stool',`
Wo ist mein Stuhl hin?|Where did my chair go?|Où est passée ma chaise ?|Dov’è finita la mia sedia?|¿Y mi silla?|私の椅子、どこ行った？|我的椅子呢？
Mit der Spedition nach Bremen.|Shipped out to Bremen.|Partie par camion à Brême.|Sul camion per Brema.|Rumbo a Bremen en camión.|トラックでブレーメンへ。|运到不来梅去了。
Ich saß doch nur auf der Kiste!|I was only sitting on that crate!|Mais je me servais juste de cette caisse pour m’asseoir !|Ma quella cassa mi serviva solo per sedermi!|¡Solo me senté en esa caja!|あの箱に座ってただけだよ！|我就坐了会儿那只箱子！
Beantrag eine Bank. Ohne Adresse.|Ask for a bench. No shipping label.|Demande un banc. Sans adresse.|Chiedi una panca. Senza indirizzo.|Pide un banco. Sin dirección.|ベンチを頼みな。宛先なしで。|申请条长椅吧。别写收件人。
`)

shopScene('overtime',`
Meine Kleine sagt jetzt Sie zu mir.|My little girl greets me like a visitor now.|Ma petite me dit vous, maintenant.|Mia figlia mi dà del Lei, ormai.|Mi niña ya me trata de usted.|うちの娘、最近は家でも敬語で話しかけてくるんだ。|闺女现在管我叫“您”了。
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
Fass mal mein Pausenbrot an.|Feel my sandwich.|Touche un peu mon casse-croûte.|Tocca il mio panino.|Toca mi bocadillo.|このパン、ちょっと触ってみて。|摸摸我的三明治。
Schön knusprig.|Nice and crisp.|Bien croustillant.|Bello croccante.|Bien crujiente.|カリカリだ。|真脆。
Heute früh war das Butter.|That was butter this morning.|Ce matin, c’était du beurre.|Stamattina era burro.|Esta mañana era mantequilla.|朝はバターだったんだ。|早上那还是黄油。
Dreh das Tempo runter, bitte.|Slow the machines down, please.|Ralentis les machines, s’il te plaît.|Rallenta le macchine, per favore.|Baja el ritmo, por favor.|機械の速度、落としてくれ。|求你把机器调慢点吧。
`)

shopScene('safety',`
Siehst du die Spur auf meinem Schuh?|See that mark on my shoe?|Tu vois la trace sur ma chaussure ?|Vedi il segno sulla mia scarpa?|¿Ves la marca en mi zapato?|靴のこの跡、見える？|看见我鞋上这道印了吗？
Vom Stapler?!|The forklift?!|Le chariot élévateur ?!|Il muletto?!|¡¿De la carretilla?!|フォークリフトかい？！|叉车压的？！
Vom Absatz beim Zurückspringen.|My heel, jumping out of the way.|Mon talon quand j’ai sauté en arrière.|Il tacco, saltando indietro.|Del tacón al saltar hacia atrás.|飛びのいた時のかかとさ。|往后跳时自己鞋跟蹭的。
Drei Zaunfelder am Stück. Bitte.|Three fence sections in a row. Please.|Trois barrières d’affilée. Pitié.|Tre tratti di recinzione di fila. Vi prego.|Tres tramos de valla seguidos. Por favor.|柵を三つつなげてくれよ。|拜托，连着装三段护栏吧。
`)

shopScene('press',`
Klopf mal auf den Tisch.|Knock on the table.|Tape sur la table.|Batti sul tavolo.|Da un golpe en la mesa.|机を叩いて。|敲敲桌子。
Wozu denn das?|What for?|Pour quoi faire ?|A che serve?|¿Para qué?|なんで？|干吗？
Die Presse antwortet.|The press answers back.|La presse répond.|La pressa risponde.|La prensa contesta.|プレス機が返事するよ。|冲床会答话。
Die müsste mal gewartet werden.|It could use a service.|Faudrait la réviser.|Ci vuole una revisione.|Le hace falta una revisión.|そろそろ整備だね。|真该检修了。
Warte. Da kommt noch was.|Wait. There’s more.|Attends. Elle continue.|Aspetta. C’è dell’altro.|Espera. Hay más.|待って。まだ続きが。|等会儿，还有话呢。
Das war meine Brotdose.|That was my lunch tin.|Ça, c’était ma gamelle.|Era la mia gavetta.|Era mi fiambrera.|今のはこっちの弁当箱だよ。|那是我的饭盒。
`)

shopScene('money',`
Die Kasse ist im Minus.|We’re in the red.|La caisse est dans le rouge.|Siamo in rosso.|Estamos en números rojos.|金庫が赤字だって。|账上是负数了。
Und der Kunde?|What about the customer?|Et le client ?|E il cliente?|¿Y el cliente?|お客さんは？|客户呢？
Der hat ein Zahlungsziel.|He gets time to pay.|Il a un délai de paiement.|Ha una scadenza per pagare.|Tiene un plazo para pagar.|支払いに猶予がある。|人家有账期。
Ich auch. Die Miete. Montag.|So do I. Rent. Monday.|Moi aussi. Le loyer. Lundi.|Anch’io. Affitto. Lunedì.|Yo también. Alquiler. Lunes.|こっちにもある。月曜に家賃だ。|我也有。房租。周一交。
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
Diesmal mit uns oder über uns?|With us this time, or on us?|Avec nous ou sur nous ?|Con noi o su di noi?|¿Con nosotros o sobre nosotros?|一緒に研究するの？　それとも私たちが研究対象？|这次是跟咱们研究，还是研究咱们？
Sie wollen meinen alten Handschuh.|They want my old glove.|Ils veulent mon vieux gant.|Vogliono il mio vecchio guanto.|Quieren mi guante viejo.|私の古い手袋が欲しいんだって。|他们要我那只旧手套。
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
Uns beiden?|You and me?|À nous deux ?|Noi due?|¿Tú y yo?|私たち二人の工場？|咱俩的？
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
Meistens so wie ich.|Usually the same as mine.|En général, le mien.|Di solito come me.|Normalmente, igual que yo.|だいたい私と同じ。|一般跟我一个姓。
`)

shopScene('driver',`
Wann kommt die Lieferung?|When’s the delivery due?|Elle arrive quand, la livraison ?|Quando arriva la consegna?|¿Cuándo viene la entrega?|荷物、いつ着く？|货什么时候到？
Sowie ich mich hinsetze.|As soon as I sit down.|Dès que je m’assois.|Appena mi siedo.|En cuanto me siente.|こっちが座った途端にね。|我一坐下就到。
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
Eins zu null. Mein Tor.|One nil. My goal.|Un à zéro. Mon but.|Uno a zero. Gol mio.|Uno a cero. Gol mío.|一対ゼロ。私のゴールだよ。|一比零。我进的球。
Du spielst doch im Tor.|But you’re the goalie.|Mais tu joues gardien.|Ma tu sei in porta.|Pero tú eres el portero.|君、キーパーだろ。|你不是守门员吗？
Ich sagte ja, mein Tor.|That’s what I said. My goal.|C’est ce que je dis. Mon but.|Appunto. La mia porta.|Eso digo. Mi portería.|だから、私のゴールにさ。|是呀，进了我守的门。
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
Wer klaut immer meine Stifte?|Who keeps pinching my pencils?|Qui pique mes crayons ?|Chi mi frega le matite?|¿Quién me roba los lápices?|私の鉛筆、いつも誰が持っていくの？|谁老拿我铅笔？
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
Dann trau ich mich vielleicht auch.|Maybe I’ll speak up too.|Alors j’oserai peut-être aussi.|Allora forse ci provo anch’io.|Entonces igual me animo yo.|それなら私も言ってみようかな。|那我也敢说了。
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
Die kennen meinen Lohn auf den Pfennig.|They know my wages to the penny.|Ils connaissent ma paie au centime près.|Sanno la mia paga al centesimo.|Conocen mi sueldo al céntimo.|こっちの給料は一銭まで知ってる。|我挣多少，他们一分不差都知道。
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
Und wenn ich frage?|And if I ask?|Et si c’est moi ?|E se chiedo io?|¿Y si pregunto yo?|じゃあ、私が聞いたら？|那我问呢？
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
Mit meinen Schuhen. Die drücken.|In my shoes. They pinch.|Avec mes chaussures. Elles serrent.|Con le mie scarpe. Stringono.|Con mis zapatos. Aprietan.|私の靴でね。きついよ。|穿我的鞋。夹脚。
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
Mir fällt’s schon am Tor auf.|I notice right at the gate.|Moi, je le vois dès le portail.|Io me ne accorgo già al cancello.|Yo lo noto ya en la entrada.|私は門で気づくよ。|我一到厂门就知道了。
`)

shopScene('friends',`
Bei uns erklärt dir einer die Arbeit auch ein drittes Mal.|People here will show you how even a third time.|Ici, on t’explique le travail même une troisième fois.|Qui ti spiegano il lavoro anche una terza volta.|Aquí te explican el trabajo hasta por tercera vez.|ここでは三回目でも教えてくれる。|在这儿问第三遍也有人教。
Gut, dass du beim vierten Mal zu mir kamst.|Good thing you asked me the fourth time.|Heureusement qu’à la quatrième tu m’as demandé.|Per fortuna la quarta volta hai chiesto a me.|Menos mal que a la cuarta me preguntaste a mí.|四回目にこっちへ来てくれてよかったよ。|好在第四回你来问我了。
`)

shopScene('quality',`
Was wir hier machen, würd ich selber kaufen.|I’d buy what we make here.|Ce qu’on fabrique ici, je l’achèterais.|Quello che facciamo qui lo comprerei anch’io.|Yo compraría lo que hacemos aquí.|ここの製品なら自分でも買いたいよ。|咱们造的东西，我自己都愿意买。
Zum Personalpreis?|At staff rates?|Au tarif du personnel ?|Con lo sconto dipendenti?|¿Con descuento de empleado?|社員割引で？|按内部价？
Zum vollen Preis.|Full price.|Plein tarif.|A prezzo pieno.|A precio completo.|定価で。|原价买。
Das schreib ich dem Verkauf.|I’ll tell sales.|Je le dis aux commerciaux.|Lo dico alle vendite.|Se lo diré a ventas.|営業に伝えとく。|我得跟销售科说说。
`)

shopScene('craft',`
Ich mag’s, wenn am Abend was dasteht, das morgens noch Blech war.|I like seeing something finished that was sheet metal this morning.|J’aime voir le soir ce qui n’était que tôle le matin.|Mi piace vedere la sera cosa è diventata la lamiera del mattino.|Me gusta ver por la tarde lo que era chapa esta mañana.|朝は鉄板だった物が夕方には形になる。いいね。|早上还是铁皮，晚上就成了东西。我喜欢这点。
Bei mir ist es meistens der leere Brotkasten.|For me it’s usually an empty lunch box.|Pour moi, c’est souvent la gamelle vide.|Per me di solito è la gavetta vuota.|Para mí suele ser la fiambrera vacía.|私のはたいてい空の弁当箱だよ。|我眼前通常只剩个空饭盒。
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
Mir abends auch.|Same here in the evening.|Moi aussi, le soir.|Anche a me, la sera.|A mí también, por la tarde.|私は夕方にもね。|我也是，不过是下班时。
`)

shopScene('ideas',`
Manchmal wüsste ich gern, wohin unsere Vorschläge verschwinden.|Sometimes I wonder where our suggestions disappear to.|Je me demande où disparaissent nos idées.|Ogni tanto mi chiedo dove finiscano le nostre proposte.|A veces me pregunto adónde van nuestras sugerencias.|提案したこと、どこへ消えるんだろう。|真想知道咱提的建议都去哪儿了。
Mal unter dem kurzen Tischbein nachsehen?|Checked under the short table leg?|T’as regardé sous le pied bancal ?|Hai guardato sotto la gamba corta del tavolo?|¿Has mirado debajo de la pata corta de la mesa?|短い机の脚の下は見た？|看看是不是拿去垫桌脚了？
`)

shopScene('listen',`
Ein Morgen hier unten würde der Direktion guttun.|A morning down here would do management good.|Une matinée ici ferait du bien à la direction.|Una mattina qui farebbe bene alla direzione.|Una mañana aquí le iría bien a la dirección.|経営陣も半日ここで過ごすといい。|管理层该来车间待一上午。
Gib ihnen meinen Wecker.|Lend them my alarm clock.|Prête-leur mon réveil.|Prestagli la mia sveglia.|Préstales mi despertador.|うちの目覚ましを貸してあげて。|我的闹钟借给他们。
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
Am Durchgang|In the doorway|Dans le passage|Nel passaggio|En el paso|通路で|在过道
Auf der Pausenbank|On the break bench|Sur le banc de pause|Sulla panchina|En el banco|休憩ベンチで|在休息长椅上
An den Pressen|By the presses|Aux presses|Alle presse|En las prensas|プレス機のそば|在冲床旁
An den Packtischen|At the packing tables|À l’emballage|Ai tavoli d’imballaggio|En las mesas de embalaje|梱包台で|在包装台旁
In der Halle|On the shop floor|Dans l’atelier|In reparto|En la nave|工場内|在车间里
Und sonst?|What else?|Et sinon ?|E per il resto?|¿Y qué más?|ほかには？|还有呢？
Wie findest du die Firma?|How do you like it here?|Que penses-tu de la boîte ?|Come ti trovi in ditta?|¿Qué te parece la empresa?|この会社をどう思う？|你觉得公司怎么样？
`)

registerDialogHelp(`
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
Für die nächste Lohnrunde?|For the next pay talks?|Pour négocier la prochaine hausse ?|Per il prossimo aumento?|¿Para la próxima negociación salarial?|次の賃上げ交渉に？|下回谈工资用？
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
Ich war dreimal an der Treppe.|I got as far as the stairs three times.|J’ai fait trois allers-retours à l’escalier.|Tre volte ho fatto la strada fino alle scale.|Llegué tres veces a la escalera.|階段まで三回行ったよ。|我走到楼梯口三回。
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
Heute hat sich die ganze Schicht zum Essen getroffen.|The whole shift got together for lunch today.|Toute l’équipe a déjeuné ensemble aujourd’hui.|Oggi il turno ha pranzato insieme.|Hoy comimos juntos todo el turno.|今日は班のみんなで食べたね。|今天全班聚在一起吃了饭。
Sogar Lager und Packerei kommen mal ins Gespräch.|Even the warehouse and packing teams got talking.|Même le magasin et l’emballage ont pu parler.|Persino magazzino e imballaggio hanno parlato.|Hasta almacén y embalaje pudieron hablar.|倉庫と包装の人も話せたね。|连仓库和包装的人也聊上了。
Jetzt weiß ich wenigstens, warum die Kisten zurückkommen.|Now I know why the crates come back.|Au moins je sais pourquoi les caisses reviennent.|Ora so perché le casse tornano indietro.|Al menos ya sé por qué vuelven las cajas.|やっと箱が戻る理由が分かった。|现在总算知道箱子为什么退回来了。
Warum denn?|Why’s that?|Pourquoi donc ?|Per quale motivo?|¿Por qué será?|なんでまた？|为什么啊？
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

shopScene('tinSong',`
Die Dosen klingen heute tiefer.|The cans sound lower today.|Les boîtes sonnent plus grave.|Oggi le scatole suonano basse.|Hoy las latas suenan más graves.|缶の音が低いね。|今天罐子声音低了。
Sind noch leer.|They’re still empty.|Elles sont encore vides.|Sono ancora vuote.|Siguen vacías.|まだ空だよ。|还空着呢。
Eben. Früher haben sie gesungen.|Exactly. They used to sing.|Justement. Avant elles chantaient.|Appunto. Prima cantavano.|Por eso. Antes cantaban.|だからさ。前は歌ってた。|对呀。以前会唱歌。
Setz den Deckel drauf.|Put a lid on one.|Mets le couvercle.|Metti il coperchio.|Pon la tapa.|ふたをして。|盖上盖子。
Jetzt ist Ruhe.|Now it’s quiet.|Plus un bruit.|Ora tacciono.|Ahora callan.|静かになった。|安静了。
Darum heißt es Konserve.|We’ve preserved the song.|On a mis la chanson en conserve.|Canzone in scatola.|Canción en conserva.|歌の缶詰だ。|歌声罐头。
`)

shopScene('upside',`
Die hat oben keinen Boden.|There’s no bottom on top.|Il manque le fond en haut.|Manca il fondo sopra.|Le falta el fondo arriba.|上に底がないよ。|上面没底。
Dreh sie um.|Turn it over.|Retourne-la.|Girala.|Dale la vuelta.|ひっくり返して。|倒过来。
Jetzt fehlt er unten.|Now it’s missing underneath.|Maintenant il manque en bas.|Ora manca sotto.|Ahora falta abajo.|今度は下にない。|这下是下面没底。
Sortier sie aus. Guter Blick.|Reject it. Good catch.|Au rebut. Bien vu.|Scartala. Buon occhio.|Apártala. Bien visto.|除けて。よく見つけたね。|挑出来吧。眼力真好。
`)

shopScene('lidStamp',`
Was steht unter dem Deckel?|What’s under the lid?|Sous le couvercle, c’est quoi ?|Cosa c’è sotto il coperchio?|¿Qué hay bajo la tapa?|ふたの裏の文字は？|盖底写的什么？
Meine Prüfnummer.|My inspection number.|Mon numéro de contrôle.|Il mio numero di controllo.|Mi número de control.|私の検査番号。|我的检验号。
Die liest doch keiner.|Nobody reads that.|Personne ne lit ça.|Nessuno lo legge.|Nadie lo lee.|誰も読まないよ。|谁看呀？
Wer sich beschwert, schon.|People with complaints do.|Les mécontents, si.|Chi reclama sì.|El que reclama sí.|苦情を出す人は読むよ。|投诉的人会看。
`)

shopScene('dent',`
Diese Beule kenne ich.|I know that dent.|Je connais cette bosse.|Conosco questa ammaccatura.|Conozco esa abolladura.|このへこみ、見覚えが。|这凹痕眼熟。
Vom letzten Los?|Last batch?|Le lot précédent ?|Lotto scorso?|¿Del lote anterior?|前のロット？|上一批的？
Jede zwölfte Dose. Immer links.|Every twelfth can. Always left.|Une boîte sur douze. Toujours à gauche.|Una ogni dodici. Sempre a sinistra.|Una de cada doce. Siempre a la izquierda.|十二個に一個。必ず左。|每十二罐一个。都在左边。
Zwölf Plätze in der Kiste!|Twelve slots to a case!|Douze places par caisse !|Dodici posti per cassa!|¡Doce por caja!|一箱十二個だ！|每箱十二罐！
Dann suchen wir an der Kiste.|Let’s check the case.|Regardons la caisse.|Guardiamo la cassa.|Revisemos la caja.|箱を調べよう。|查箱子吧。
Und ich wollte schon die Presse zerlegen.|I was about to strip the press.|Et j’allais démonter la presse.|Stavo per smontare la pressa.|Y yo iba a desmontar la prensa.|プレスを分解するところだった。|我都准备拆压机了。
`)

shopScene('twist',`
Wieso rollst du die Dose?|Why roll the can?|Pourquoi rouler la boîte ?|Perché fai rotolare la scatola?|¿Por qué ruedas la lata?|どうして缶を転がすの？|干吗滚罐子？
Eine runde kommt zurück.|A round one rolls back.|Bien ronde, elle revient.|Se è tonda torna indietro.|Si es redonda vuelve.|真円なら戻るよ。|圆的会滚回来。
Der Tisch ist schief.|That table slopes.|La table penche.|Il tavolo pende.|La mesa está inclinada.|台が傾いてるよ。|这桌子是斜的。
Deshalb nehm ich diesen.|That’s why I picked it.|Justement, je l’ai choisie.|Per questo lo uso.|Por eso uso esta.|だからこの台。|所以挑了这张。
`)

shopScene('counting',`
Hundert Deckel, neunundneunzig Böden.|A hundred lids. Ninety-nine bases.|Cent couvercles, quatre-vingt-dix-neuf fonds.|Cento coperchi, novantanove fondi.|Cien tapas, noventa y nueve fondos.|ふた百、底九十九。|一百个盖，九十九个底。
Der erste war ein Muster.|First one was a sample.|Le premier servait de modèle.|Il primo era il campione.|El primero era de muestra.|一個目は見本だよ。|第一个是样品。
Wer hat das Muster?|Who’s got the sample?|Qui l’a ?|Chi ha il campione?|¿Quién tiene la muestra?|見本は誰が？|样品在谁那儿？
Dein Bleistift steht drin.|Your pencil’s in it.|Ton crayon est dedans.|Ci tieni la matita.|Tienes el lápiz dentro.|君の鉛筆が入ってる。|你的铅笔插在里面。
`)

shopScene('pressBeat',`
Seit wann klopft sie zweimal?|When did that double knock start?|Depuis quand ce double coup ?|Da quando batte due volte?|¿Desde cuándo golpea dos veces?|いつから二度打ち？|什么时候开始响两下的？
Seit der ersten Kiste.|First crate.|La première caisse.|Dalla prima cassa.|Desde la primera caja.|一箱目から。|第一箱就这样。
Was sagst du dem Meister?|What will you tell the foreman?|Tu diras quoi au chef ?|Che dirai al capo?|¿Qué le dirás al encargado?|職長に何て言う？|怎么跟工长说？
Dass sie noch läuft.|That it still runs.|Qu’elle tourne encore.|Che va ancora.|Que aún funciona.|まだ動きますって。|还能转。
Dann hört er nur „läuft“.|All he’ll hear is “runs”.|Il retiendra « tourne ».|Sentirà solo «va».|Solo oirá «funciona».|「動く」しか聞かないよ。|他只听得见“能转”。
Ich sag ihm, er soll selber hören.|I’ll have him listen for himself.|Alors je le ferai écouter.|Gli farò sentire il rumore.|Que venga a escucharla.|本人に聞きに来てもらう。|请他亲自来听。
`)

shopScene('chalkTurn',`
Der Kreidestrich wandert.|The chalk mark’s moving.|Le trait de craie bouge.|Il segno di gesso si sposta.|La marca de tiza se mueve.|チョークの線が動く。|粉笔线会走。
Hat er Beine?|Grown legs?|Il a des jambes ?|Ha le gambe?|¿Tiene patas?|足でも生えた？|长腿了？
Die Presse vibriert.|The press is shaking.|La presse vibre.|Vibra la pressa.|Vibra la prensa.|プレスが震えてる。|压机在抖。
Dann holen wir die Wartung.|Call maintenance, then.|Appelons l’entretien.|Chiamiamo la manutenzione.|Llamemos a mantenimiento.|整備を呼ぼう。|叫维修吧。
`)

shopScene('earTest',`
Du trägst die Ohrstöpsel richtig?|Are your earplugs in properly?|Tes bouchons sont bien mis ?|Hai messo bene i tappi?|¿Llevas bien los tapones?|耳栓、ちゃんと入ってる？|耳塞戴好了？
Bis zum Anschlag.|All the way.|Bien enfoncés.|Fino in fondo.|Hasta el fondo.|しっかりね。|塞紧了。
Und hörst das Lager trotzdem?|And you can still hear the bearing?|Et tu entends le roulement ?|E senti il cuscinetto?|¿Y oyes el rodamiento?|それでも軸受の音が？|还听得见轴承响？
Sogar welches.|I can tell you which one.|Je sais même lequel.|So persino quale.|Sé hasta cuál es.|どの軸受かもわかる。|连哪个都听得出。
`)

shopScene('greaseTag',`
Wartung. Wie lange noch?|Maintenance. How much longer?|Révision. Encore longtemps ?|Manutenzione. Quanto manca?|Mantenimiento. ¿Cuánto falta?|整備、あとどれくらい？|还要检修多久？
Bis der Zettel runterkommt.|Until that tag comes off.|Jusqu’au retrait de la fiche.|Finché tolgono il cartello.|Hasta que retiren la etiqueta.|札が外れるまで。|到摘牌为止。
Wer nimmt ihn ab?|Who takes it off?|Qui l’enlève ?|Chi lo toglie?|¿Quién la quita?|誰が外すの？|谁摘牌？
Wer ihn aufgehängt hat.|Whoever put it there.|La personne qui l’a mise.|Chi l’ha messo.|Quien la puso.|掛けた本人。|谁挂谁摘。
`)

shopScene('wrenchLoan',`
Suchst du den Dreizehner?|Looking for the thirteen?|Tu cherches la clé de treize ?|Cerchi la tredici?|¿Buscas la llave del trece?|十三ミリのスパナ？|找十三号扳手？
Für nach der Wartung.|For after the service.|Pour après la révision.|Per dopo la revisione.|Para después de la revisión.|整備後に使うんだ。|修好了要用。
Der ist schon reserviert.|It’s booked.|Déjà réservée.|È prenotata.|Está reservada.|予約済みだよ。|有人预订了。
Von wem bitte?|By whom?|Par qui donc ?|Da chi, scusa?|¿Por quién?|誰が予約を？|哪位订的？
Von dir. Hier ist dein Zettel.|You. Here’s your note.|Toi. Voilà ta fiche.|Da te. Ecco il foglio.|Por ti. Mira tu nota.|君だよ。このメモ。|你呀。字条在这儿。
Dann hat das ja geklappt.|So the system works.|Ça marche donc.|Allora funziona.|Pues funciona.|ちゃんと取れたんだね。|还真管用。
`)

shopScene('brownPaper',`
Warum faltest du das Papier zweimal?|Why fold the paper twice?|Pourquoi deux plis ?|Perché pieghi due volte la carta?|¿Por qué doblas dos veces el papel?|紙を二回折るの？|纸折两遍干吗？
Damit die Kante hält.|To save the edge.|Pour protéger le bord.|Per proteggere il bordo.|Para proteger el borde.|縁を守るため。|护边。
Das kostet Zeit.|That takes time.|Ça prend du temps.|Ci vuole tempo.|Lleva tiempo.|手間だね。|费时间。
Ein Rückläufer kostet mehr.|Returns take longer.|Un retour aussi. Encore plus.|Per un reso di più.|Una devolución lleva más.|返品はもっとだよ。|退回来更费。
`)

shopScene('tieLoop',`
Ist das eine Schleife?|Is that a bow?|Un joli nœud ?|Un fiocco?|¿Un lazo?|ちょう結び？|蝴蝶结？
Zum Öffnen ohne Messer.|So it opens without a knife.|Pour ouvrir sans couteau.|Per aprire senza coltello.|Para abrir sin cuchillo.|刃物なしで開くよ。|不用刀就能开。
Wie bei einem Geschenk.|Like a present.|Comme un cadeau.|Come un regalo.|Como un regalo.|贈り物みたい。|像份礼物。
Die Rechnung liegt ja auch bei.|Invoice included.|Facture comprise.|Fattura inclusa.|Factura incluida.|請求書付きでね。|还附发票。
`)

shopScene('signature',`
Du schreibst deinen Namen in die Kiste?|Signing the box?|Tu signes la caisse ?|Firmi la cassa?|¿Firmas la caja?|箱に署名するの？|箱子都要签名？
Nur auf die Prüfkarte.|Just the check slip.|Juste la fiche de contrôle.|Solo la scheda di controllo.|Solo la ficha de control.|検査票だけ。|只签检验卡。
Und wenn jemand anruft?|What if they call?|Et si on appelle ?|E se chiamano?|¿Y si llaman?|電話が来たら？|有人来电话呢？
Dann weiß er, wen er fragen kann.|They’ll know who to ask for.|On saura qui demander.|Sanno di chi chiedere.|Sabrán por quién preguntar.|誰に聞けばいいかわかる。|知道该找谁。
`)

shopScene('corners',`
Leg die Ecken nach außen.|Corners facing out.|Les coins vers l’extérieur.|Angoli verso l’esterno.|Las esquinas hacia fuera.|角は外向き。|角朝外。
Der Karton sieht innen genauso aus.|The carton looks identical inside.|Le carton est pareil dedans.|Il cartone dentro sembra uguale.|El cartón parece igual por dentro.|内側も同じに見えるよ。|纸箱里面看着一样。
Streich mal drüber.|Run a finger over it.|Passe le doigt.|Passaci il dito.|Pasa un dedo.|なぞってみて。|摸一下。
Ach. Das fühl ich sogar mit Handschuhen.|Oh. Even through gloves.|Ah. Même avec les gants.|Ah. Si sente anche coi guanti.|Ah. Hasta con guantes se nota.|あ。手袋越しでもわかる。|哦。隔着手套也摸得出来。
`)

shopScene('returnBox',`
Die alte Adresse muss runter.|Take off the old address.|Enlève l’ancienne adresse.|Via il vecchio indirizzo.|Quita la dirección vieja.|前の宛先を剥がして。|旧地址要刮掉。
Die neue klebt doch drüber.|The new one covers it.|L’autre la recouvre.|Il nuovo lo copre.|La nueva la tapa.|上から貼ったよ。|新的盖住了。
Beim Regen sieht man beide.|Rain shows both.|Sous la pluie on voit les deux.|Con la pioggia si vedono entrambi.|Si llueve se leen ambas.|雨だと両方見える。|下雨就能看见两个。
Woher weißt du das?|How do you know?|Comment tu sais ?|Come lo sai?|¿Cómo lo sabes?|なぜわかる？|你怎么知道的？
Ich hab diese Kiste schon mal gepackt.|I’ve packed this very box before.|J’ai déjà emballé cette caisse.|Questa cassa l’ho già imballata.|Ya he embalado esta caja antes.|この箱、前にも詰めたんだ。|这箱子我已经装过一次了。
Gib mir den Schaber.|Pass the scraper.|Passe le grattoir.|Passami il raschietto.|Pásame la rasqueta.|へらを貸して。|刮刀给我。
`)

shopScene('cartWhistle',`
Der Wagen pfeift.|The cart’s whistling.|Le chariot siffle.|Il carrello fischia.|Silba el carro.|台車が口笛を。|推车在吹哨。
Die Räder?|The wheels?|Les roues ?|Le ruote?|¿Las ruedas?|車輪が？|轮子？
Der Mensch dahinter.|The person behind it.|La personne derrière.|Chi sta dietro.|Quien va detrás.|押してる人。|后面的人。
Dann gehen wir zur Seite.|Let’s step aside.|Poussons-nous.|Spostiamoci.|Apartémonos.|よけよう。|咱让让。
`)

shopScene('palletLane',`
Im Plan passt der Wagen durch.|The cart fits on the plan.|Sur le plan le chariot passe.|Sul disegno il carrello passa.|En el plano cabe el carro.|図面なら台車が通れる。|图上推车能过。
Mit den Griffen?|Handles included?|Avec les poignées ?|Con le maniglie?|¿Con las asas?|取っ手も？|带把手吗？
Hier sind keine Griffe.|No handles here.|Il n’y en a pas ici.|Qui non ci sono.|Aquí no hay asas.|描いてない。|图上没画。
Dann schiebt ihn der Zeichner.|Let the drafter push it.|Que le dessinateur le pousse.|Lo spinga il disegnatore.|Que lo empuje el dibujante.|描いた人に押してもらおう。|让画图的人推吧。
`)

shopScene('detour',`
Ein Umweg wär jetzt schneller.|A detour would be faster.|Un détour irait plus vite.|Fare il giro sarebbe più rapido.|Dar un rodeo sería más rápido.|回り道が早いね。|绕路还快点。
Durch welche Tür?|Through which door?|Par quelle porte ?|Per quale porta?|¿Por qué puerta?|どの扉から？|从哪扇门？
Die im Antrag.|The one we applied for.|Celle de la demande.|Quella sulla richiesta.|La de la solicitud.|申請中のやつ。|申请的那扇。
Den hab ich gestern weitergegeben.|I sent that form yesterday.|J’ai transmis la demande hier.|L’ho inoltrata ieri.|Ayer la envié.|申請書は昨日回した。|昨天就把申请送走了。
An wen?|To whom?|À qui donc ?|A chi?|¿A quién?|誰に回した？|送给谁了？
Er steckt noch im Wagen.|It’s still on the cart.|Elle est encore sur le chariot.|È ancora sul carrello.|Sigue en el carro.|まだ台車の上。|还在车上。
`)

shopScene('singleFile',`
Wer hat hier Vorfahrt?|Who has right of way?|Qui est prioritaire ici ?|Chi ha la precedenza qui?|¿Quién tiene preferencia aquí?|ここは誰が優先？|这儿谁先走？
Der volle Wagen.|The loaded cart.|Le chariot plein.|Il carrello pieno.|El carro lleno.|荷物のある台車。|满载的车。
Und wenn er leer ist?|What if it’s empty?|Et vide ?|E se è vuoto?|¿Y vacío?|空のときは？|空车呢？
Dann fehlt er schon drüben.|They need it back already.|On l’attend déjà là-bas.|Di là lo aspettano già.|Al otro lado ya lo esperan.|向こうで待ってる。|那边正等着。
`)

shopScene('shelfCount',`
Am Packtisch wird’s eng.|Packing’s filling up.|Ça s’entasse à l’emballage.|Si accumula roba all’imballaggio.|Se acumula todo en embalaje.|包装台がいっぱいだ。|包装台堆满了。
Wir könnten schneller zählen.|Could count faster.|On peut compter plus vite.|Contiamo più in fretta.|Contemos más rápido.|数えるのを速くしようか。|数快点？
Dann wissen wir früher, wie eng.|We’d know sooner how full it is.|On saura plus tôt à quel point.|Sapremo prima quanta.|Sabremos antes cuánto hay.|混み具合が早くわかるね。|那就能早点知道有多少。
Ich pack schon mit.|I’ll help pack.|Je viens emballer.|Vengo a imballare.|Ayudo a embalar.|包装を手伝う。|我去帮忙打包。
`)

shopScene('parcelTower',`
Der Stapel wächst wieder.|That pile’s growing again.|La pile remonte.|La pila cresce di nuovo.|La pila vuelve a crecer.|また山が高くなった。|又堆高了。
Meine Armlänge leider nicht.|My arms aren’t.|Pas la longueur de mes bras.|Le mie braccia no.|Mis brazos no.|腕は伸びないよ。|我的胳膊可没长。
Mehr Platz vor dem Tisch?|More room in front of the table?|Plus de place devant la table ?|Più spazio davanti al tavolo?|¿Más espacio delante de la mesa?|台の前を広くする？|桌前多留点地方？
Lieber mehr Hände dahinter.|More hands behind it.|Plus de bras derrière.|Più mani dietro.|Más manos detrás.|後ろに人手を増やそう。|桌后多加几双手。
`)

shopScene('fastSide',`
Sie wollen vorne schneller werden.|They want to speed up the front.|Ils veulent accélérer en amont.|Vogliono accelerare a monte.|Quieren acelerar al principio.|前工程を速くしたいって。|前面想提速。
Hinten werden wir langsamer.|We’re slowing down at the back.|Nous, on ralentit en aval.|A valle rallentiamo.|Al final vamos más despacio.|後ろは遅くなるよ。|后面倒慢了。
Wegen der Hände?|Tired hands?|Les mains fatiguées ?|Mani stanche?|¿Manos cansadas?|手が疲れた？|手累了？
Wegen der Suche nach dem Tisch.|Trying to find the table.|On cherche la table.|Cerchiamo il tavolo.|Buscamos la mesa.|台を探すのにね。|得先找到桌子。
`)

shopScene('emptyBin',`
Ist die Kiste wirklich leer?|Is that bin really empty?|Le bac est vraiment vide ?|La cassetta è proprio vuota?|¿Está vacío de verdad?|箱、本当に空？|箱子真空了？
Ich hab sogar den Zettel angehoben.|I even lifted the note.|J’ai même soulevé la fiche.|Ho persino sollevato il foglio.|Hasta levanté la nota.|メモの下まで見た。|连纸条都掀开看了。
Was stand drauf?|What did it say?|Elle disait quoi ?|Che diceva?|¿Qué ponía?|何て書いてあった？|写的什么？
Rechtzeitig nachbestellen.|Reorder early.|Commander à temps.|Riordinare per tempo.|Pedir con tiempo.|早めに発注。|及时补货。
`)

shopScene('orderBook',`
Kein Material, keine Bestellung.|No stock, no order.|Pas de matière, pas de commande.|Niente materiale né ordini.|Ni material ni pedido.|材料なし、発注なし。|没料，也没下单。
Ich dachte, du rufst an.|I thought you’d call.|Je pensais que tu appelais.|Pensavo chiamassi tu.|Pensé que llamarías tú.|君が電話するかと。|以为你会打电话。
Du hattest das Buch.|You had the book.|Tu avais le carnet.|Tu avevi il registro.|Tú tenías el libro.|帳簿はそっち。|账本在你手上。
Du die Nummer.|You had the number.|Et toi le numéro.|Tu il numero.|Tú el número.|番号はそっち。|号码在你手上。
Sollen wir zusammen hoch?|Shall we go upstairs together?|On monte ensemble ?|Saliamo insieme?|¿Subimos juntos?|一緒に上に行こうか。|一起上楼吧？
Nimm den Hörer mit.|Bring the receiver.|Apporte le combiné.|Porta la cornetta.|Trae el auricular.|受話器も持って。|带上听筒。
`)

shopScene('lastBlank',`
Kannst du was ausleihen?|Can you borrow some?|Tu peux en emprunter ?|Puoi fartene prestare?|¿Puedes pedir prestado?|少し借りられる？|能借点吗？
Bei uns ist das Lager leer.|Our warehouse is empty.|Le magasin est vide.|Magazzino vuoto.|El almacén está vacío.|倉庫は空だよ。|仓库空了。
Beim Nachbarn vielleicht?|Next door maybe?|Chez le voisin, peut-être ?|Magari dai vicini?|¿Al vecino quizá?|隣の工場は？|隔壁呢？
Erst frag ich den Einkauf.|I’ll ask purchasing first.|Je demande d’abord aux achats.|Prima chiedo agli acquisti.|Pregunto antes a compras.|まず購買に聞いてみる。|先问采购。
`)

shopScene('grain',`
Die beiden Bretter gehören zusammen.|These boards belong together.|Ces planches vont ensemble.|Queste tavole vanno insieme.|Estas tablas van juntas.|この二枚は一組。|这两块板得放一起。
Laut Stückliste nicht.|Not on the list.|Pas selon la liste.|Non sulla lista.|En la lista no.|表では別だよ。|清单上不是。
Schau auf die Maserung.|Look at the grain.|Regarde les veines.|Guarda le venature.|Mira las vetas.|木目を見て。|看木纹。
Wie zwei Buchseiten.|Like pages of a book.|Deux pages d’un livre.|Due pagine di libro.|Dos páginas de un libro.|本の見開きみたい。|像翻开的书。
Für später, wenn jemand einen Tisch draus macht.|For whoever makes a table later.|Pour qui en fera une table.|Per chi ci farà un tavolo.|Para quien haga una mesa.|いつか机を作る人のため。|给以后做桌子的人。
Dann binde ich sie zusammen.|I’ll bundle them together.|Je vais les lier ensemble.|Allora le lego insieme.|Las ato juntas.|一緒に束ねるよ。|那我捆一起。
`)

shopScene('knots',`
Der Ast da sieht aus wie ein Auge.|That knot looks like an eye.|Ce nœud ressemble à un œil.|Quel nodo pare un occhio.|Ese nudo parece un ojo.|あの節、目みたい。|那个树节像眼睛。
Welcher Ast?|Which knot?|Quel nœud ?|Quale nodo?|¿Qué nudo?|どの節？|哪个树节？
Am kurzen Brett.|On the short board.|Sur la planche courte.|Sulla tavola corta.|En la tabla corta.|短い板の。|短板上的。
Der passt heute auf uns auf.|Our supervisor for today.|Il nous surveille aujourd’hui.|Oggi ci sorveglia lui.|Hoy nos vigila él.|今日の見張り役だ。|今天它来监工。
`)

shopScene('selvedge',`
Warum hebst du die Webkante auf?|Why save the selvage?|Pourquoi garder la lisière ?|Perché conservi la cimosa?|¿Por qué guardas el orillo?|耳を残す理由は？|留布边干吗？
Da sieht man die Farbe von gestern.|Yesterday’s colour sample.|Pour la couleur d’hier.|Per il colore di ieri.|Por el color de ayer.|昨日の色見本。|昨天的色样。
Heute wirkt sie heller.|Today’s looks paler.|Aujourd’hui c’est plus clair.|Oggi sembra più chiaro.|Hoy parece más claro.|今日は薄いね。|今天的浅一点。
Geh damit ans Fenster.|Try the window.|Va près de la fenêtre.|Vai alla finestra.|Acércate a la ventana.|窓際で見て。|去窗边看。
Da sind sie gleich.|They match there.|Là c’est pareil.|Lì sono uguali.|Ahí son iguales.|同じだ。|一样啊。
Das Fenster bleibt unser Prüfer.|The window keeps its job.|La fenêtre reste au contrôle.|La finestra resta al controllo.|La ventana seguirá de inspectora.|検査役は引き続き窓だね。|窗户继续当质检员。
`)

shopScene('rollMark',`
Wo fängt die Bahn an?|Where does this fabric start?|Où commence le tissu ?|Dove inizia la pezza?|¿Dónde empieza la tela?|布の始まりは？|布头在哪儿？
Am roten Faden.|At the red thread.|Au fil rouge.|Al filo rosso.|En el hilo rojo.|赤い糸。|红线那儿。
Und wo hört sie auf?|Where does it end?|Et où finit-il ?|E dove finisce?|¿Y dónde termina?|終わりは？|布尾呢？
Da, wo du wieder fragst.|Where you ask me again.|Là où tu redemandes.|Dove me lo richiedi.|Donde vuelvas a preguntar.|君がまた聞く所。|你再问一回的地方。
`)

shopScene('hinge',`
Der Deckel schließt perfekt.|Lid closes perfectly.|Le couvercle ferme bien.|Il coperchio chiude benissimo.|La tapa cierra de maravilla.|ふたは完璧に閉まる。|盖子合得严实。
Mach ihn noch mal auf.|Open it again.|Rouvre-le.|Riaprilo.|Ábrela de nuevo.|開け直して。|再打开。
Wieso klemmt der jetzt?|Why is it stuck now?|Pourquoi ça coince ?|Perché si blocca?|¿Por qué se atasca?|引っかかるよ？|怎么卡住了？
Darum prüfen wir beides.|That’s why we check both.|Voilà pourquoi on teste les deux.|Per questo proviamo entrambi.|Por eso probamos las dos cosas.|だから両方試すんだ。|所以开合都要查。
`)

shopScene('handle',`
Die Griffe sitzen mittig.|Handles are centred.|Les poignées sont centrées.|Maniglie al centro.|Asas centradas.|取っ手は真ん中。|把手居中。
Leer hängt er gerade.|It hangs level empty.|À vide, il reste droit.|Vuoto sta dritto.|Vacío queda recto.|空なら水平だね。|空着提是平的。
Und mit Werkzeug?|And with tools?|Et avec les outils ?|E con gli attrezzi?|¿Y con herramientas?|工具を入れたら？|装上工具呢？
Hol mal deinen Hammer.|Get your hammer.|Cherche ton marteau.|Prendi il martello.|Trae tu martillo.|ハンマー持ってきて。|拿你的锤子来。
`)

shopScene('stockCard',`
Was schreibt ihr aufs Zwischenlager?|What goes on a buffer label?|Que notez-vous sur le stock tampon ?|Cosa scrivete sul deposito intermedio?|¿Qué ponéis en el almacén intermedio?|中間置場の札には？|中转库标签写什么？
Von wem und für wen.|From whom, to whom.|Expéditeur et destinataire.|Mittente e destinatario.|Remitente y destinatario.|差出人と宛先。|寄件人和收件人。
Wie bei einem Brief.|Like a letter.|Comme une lettre.|Come una lettera.|Como una carta.|手紙みたい。|像封信。
Sonst kommt auch hier nichts an.|Same problem with lost mail.|Sinon ça se perd aussi.|Anche qui si perde la posta.|Aquí también se pierde el correo.|ないと届かないのも一緒。|不写也会寄丢。
`)

shopScene('bufferChalk',`
Ist der Puffer richtig platziert?|Is the buffer in the right spot?|Le tampon est bien situé ?|La scorta è al posto giusto?|¿Está bien situada la reserva?|中間置場の位置はいい？|缓冲区位置合适吗？
Ich zähle gerade die Schritte.|I’m counting steps.|Je compte mes pas.|Conto i passi.|Cuento los pasos.|歩数を数えてる。|在数步子。
Und was kommt raus?|And the result?|Résultat ?|Risultato?|¿Resultado?|結果は？|结果呢？
Mehr Schuhe als nötig.|More shoes than necessary.|Trop de chaussures usées.|Troppe scarpe consumate.|Demasiados zapatos gastados.|靴の減りすぎ。|费鞋。
`)

shopScene('together',`
Heute ist mir was aufgefallen.|Noticed something today.|J’ai remarqué un truc.|Ho notato una cosa.|Hoy noté algo.|今日気づいた。|今天我发现了。
Was fehlt denn?|What’s missing?|Qu’est-ce qui manque ?|Che manca?|¿Qué falta?|何が足りない？|少了什么？
Das Rufen von drüben.|The shouting across the floor.|Les cris d’en face.|Le urla di là.|Los gritos de enfrente.|向こうの怒鳴り声。|对面的喊声。
Wir sind jetzt im selben Takt.|We’re in sync now.|On a le même rythme.|Abbiamo lo stesso ritmo.|Vamos al mismo ritmo.|今は息が合ってる。|节奏合上了。
Fast langweilig.|Almost boring.|Presque ennuyeux.|Quasi noioso.|Casi aburrido.|退屈なくらい。|都快无聊了。
Lass uns das behalten.|Let’s keep it.|Gardons-le.|Teniamocelo.|Que siga así.|このまま行こう。|就这样挺好。
`)

shopScene('paceLabel',`
Schreib die Einstellung auf.|Note the setting.|Note le réglage.|Segna la regolazione.|Anota el ajuste.|設定を書いて。|把设置记下。
Steht doch auf der Skala.|It’s on the dial.|Il est sur le cadran.|È sul quadrante.|Está en el dial.|目盛りでわかるよ。|刻度上有。
Für morgen. Wenn alle schneller wollen.|For tomorrow, when they want more speed.|Pour demain, quand on voudra accélérer.|Per domani, quando vorranno correre.|Para mañana, cuando quieran más velocidad.|明日もっと速くしろって言われたら？|明天都想提速时要用。
Ich schreibe „bewährt“ daneben.|I’ll add “tried and tested”.|J’ajoute « validé ».|Aggiungo «collaudata».|Pondré «comprobado».|「実績あり」と添えるよ。|我再写上“验证有效”。
`)

shopScene('trainingNotes',`
Wer hat die Anleitung geschrieben?|Who wrote this manual?|Qui a écrit la notice ?|Chi ha scritto il manuale?|¿Quién escribió el manual?|説明書、誰が書いた？|谁写的说明书？
Jemand mit drei Händen.|Someone with three hands.|Quelqu’un à trois mains.|Qualcuno con tre mani.|Alguien con tres manos.|手が三本ある人。|长三只手的人。
Zeig mir die Stelle.|Show me where.|Montre le passage.|Mostrami il punto.|Enséñame dónde.|どこを見て？|哪一段？
Hier. Festhalten, drehen, unterschreiben.|Here. Hold, turn, sign.|Ici. Tenir, tourner, signer.|Qui. Tenere, girare, firmare.|Aquí. Sujetar, girar, firmar.|ここ。押さえて、回して、署名。|这里。扶住，旋转，签字。
Wir unterschreiben hinterher.|We sign afterwards.|On signera après.|Firmiamo dopo.|Firmamos después.|署名は後で。|事后再签。
Schreib das gleich dazu.|Put that in writing.|Note-le tout de suite.|Scrivilo subito.|Anótalo ya.|それも書いといて。|把这句补上。
`)

shopScene('sampleShelf',`
Darf ich das erste Stück behalten?|Can I keep the first piece?|Je peux garder la première pièce ?|Tengo il primo pezzo?|¿Me quedo la primera pieza?|一つ目、取っていい？|第一件能留着吗？
Als Andenken?|A souvenir?|En souvenir ?|Per ricordo?|¿De recuerdo?|記念に？|作纪念？
Zum Vergleichen mit dem letzten.|To compare with the last.|Pour comparer avec la dernière.|Per confrontarlo con l’ultimo.|Para compararla con la última.|最後のと比べるよ。|跟最后一件比。
Dann kommt es ins Musterfach.|Use the sample shelf.|Alors au rayon des modèles.|Mettilo coi campioni.|Al estante de muestras entonces.|見本棚に置こう。|那放样品架。
`)

shopScene('batchCard',`
Warum zwei Striche unter der Nummer?|Why underline that number twice?|Pourquoi souligner deux fois ?|Perché sottolinei due volte?|¿Por qué dos rayas debajo?|番号の下に二本線？|数字下画两道线？
Damit ich sie richtig herum lese.|So I know which way up.|Pour lire dans le bon sens.|Per leggere nel verso giusto.|Para saber cómo leerlo.|上下がわかるように。|分清上下。
Es ist eine Acht.|It’s an eight.|C’est un huit.|È un otto.|Es un ocho.|八だよ。|这是八。
Warte auf die Neun.|Wait for nine.|Attends le neuf.|Aspetta il nove.|Espera al nueve.|九まで待って。|等到九吧。
`)

shopScene('gaugeZero',`
Was prüfst du da so lange?|What’s taking so long to check?|Que vérifies-tu si longtemps ?|Cosa controlli da tanto?|¿Qué revisas tanto tiempo?|何をずっと調べてるの？|查什么查这么久？
Die Lehre.|The gauge.|Le calibre.|Il calibro.|El calibre.|ゲージ。|量规。
Die Teile warten schon.|The parts are waiting.|Les pièces attendent.|I pezzi aspettano.|Las piezas esperan.|部品が待ってるよ。|零件都等着呢。
Wenn die Lehre falsch ist, warten sie zweimal.|A bad gauge makes them wait twice.|Un mauvais calibre les fait attendre deux fois.|Col calibro sbagliato aspettano due volte.|Si mide mal esperarán dos veces.|ゲージが狂うと二度待つよ。|量规不准就得等两回。
`)

shopScene('steadyBeat',`
Hörst du den Unterschied?|Hear the difference?|Tu entends la différence ?|Senti la differenza?|¿Oyes la diferencia?|音の違い、わかる？|听出区别了吗？
Ich höre wieder die Uhr.|I can hear the clock again.|J’entends à nouveau l’horloge.|Risento l’orologio.|Vuelvo a oír el reloj.|また時計が聞こえる。|又能听见钟声了。
Genau. Das Klopfen ist weg.|Exactly. The knocking’s gone.|Voilà. Le claquement a cessé.|Esatto. Niente più colpi.|Eso. Se acabaron los golpes.|そう。打つ音が消えた。|对。敲击声没了。
Hat sich die Wartung gelohnt.|That service was worth it.|La révision valait le coup.|È valsa la pena fare manutenzione.|Valió la pena la revisión.|整備してよかった。|这次保养真值。
Ich geh kurz rüber.|I’ll pop over.|Je vais les voir.|Passo da loro.|Voy a verlos.|ちょっと行ってくる。|我去一趟。
Zum Bedanken?|To thank them?|Pour les remercier ?|A ringraziarli?|¿A dar las gracias?|お礼に？|去道谢？
Ja. Die hören sonst nur von uns, wenn was kaputt ist.|Yes. They only hear from us when things break.|Oui. D’habitude on ne vient que pour les pannes.|Sì. Di solito ci sentono solo per i guasti.|Sí. Solo nos oyen cuando algo se rompe.|うん。いつも故障の時しか声を掛けないから。|嗯。平时只有坏了才找人家。
Sag’s von uns beiden.|Say it from both of us.|De notre part à tous les deux.|Anche da parte mia.|De parte de los dos.|二人分伝えて。|替我也说一声。
`)

shopScene('newShortcut',`
Wir wollten doch einen zweiten Durchgang.|We wanted another passage.|On voulait un deuxième passage.|Volevamo un secondo passaggio.|Queríamos otro paso.|もう一つ通路が欲しかったよね。|咱们想多开道门来着。
Jetzt ist er da.|Now we’ve got one.|On l’a maintenant.|Ora c’è.|Ya lo tenemos.|今はあるよ。|现在有了。
Ich bin vorhin aus Gewohnheit ausgewichen.|I stepped aside out of habit.|J’ai fait un écart par habitude.|Mi sposto ancora per abitudine.|Me aparté por costumbre.|つい癖でよけたんだ。|刚才我习惯性地让路。
Und der Wagen war längst drüben.|And the cart was already through.|Le chariot était déjà passé.|Il carrello era già passato.|Y el carro ya había pasado.|台車はもう向こうだった。|车早就过去了。
`)

shopScene('fullBin',`
Die leere Kiste von neulich?|That empty bin from the other day?|Le bac vide de l’autre jour ?|La cassetta vuota dell’altro giorno?|¿La caja vacía del otro día?|この前の空箱は？|前几天那空箱子呢？
Schwer geworden.|Got heavy.|Il pèse lourd.|Ora pesa.|Ahora pesa.|ずっしり。|沉甸甸的。
Gut, dass du nachgefragt hast.|Glad you asked.|Heureusement que tu as demandé.|Meno male che hai chiesto.|Menos mal que preguntaste.|聞いてよかったね。|幸亏你问了。
Gut, dass einer bestellt hat.|Glad someone ordered.|Heureusement que quelqu’un a commandé.|Meno male che hanno ordinato.|Menos mal que alguien pidió.|発注してくれてよかった。|幸亏有人下单了。
`)

shopScene('clearTable',`
Man sieht den Packtisch wieder.|We can see the packing table again.|On revoit la table d’emballage.|Si rivede il tavolo d’imballaggio.|Se ve la mesa de embalaje otra vez.|包装台がまた見える。|又能看见包装台了。
Die letzte Kiste ist weg.|Last box gone.|Dernière caisse partie.|Via l’ultima cassa.|Se fue la última caja.|最後の箱が片付いた。|最后一箱也走了。
Jetzt gleich wieder mehr drauf?|Pile it up again?|On la remplit à nouveau ?|Lo riempiamo di nuovo?|¿La llenamos de nuevo?|また山積みにする？|马上再堆满？
Eine nach der anderen reicht.|One at a time will do.|Une à la fois, ça suffit.|Una alla volta basta.|De una en una basta.|一箱ずつで十分。|一箱一箱来就好。
`)

shopScene('lastTram',`
Die letzte Bahn kennt mich jetzt.|The last tram knows me now.|Le dernier tram me connaît.|L’ultimo tram mi conosce.|Ya me conoce el último tranvía.|終電とは顔なじみだよ。|末班电车都认识我了。
Der Schaffner?|The conductor?|Le contrôleur ?|Il bigliettaio?|¿El revisor?|車掌と？|售票员？
Die Rücklichter.|The tail lights.|Les feux arrière.|I fanali dietro.|Las luces traseras.|尾灯と。|尾灯。
Schon wieder Überstunden?|Overtime again?|Encore des heures sup ?|Ancora straordinari?|¿Más horas extra?|また残業？|又加班？
Ich krieg den Zuschlag.|I get extra pay.|J’ai la prime.|Mi danno la maggiorazione.|Cobro el plus.|手当は出る。|有补贴。
Aber kein Taxi dafür.|Won’t buy a cab ride.|Pas de quoi payer un taxi.|Non basta per il taxi.|No da para un taxi.|タクシー代には足りないね。|不够打车的。
`)

shopScene('soupKeys',`
Zu Hause steht mein Essen bereit.|My dinner’s waiting at home.|Mon dîner m’attend chez moi.|La cena mi aspetta a casa.|Mi cena me espera en casa.|家で夕飯が待ってる。|晚饭在家等我。
Wie nett von ihnen.|That’s kind of them.|C’est gentil de leur part.|Che gentili.|Qué detalle.|優しいね。|真体贴。
Direkt neben dem Frühstück.|Right next to breakfast.|Juste à côté du petit déjeuner.|Proprio accanto alla colazione.|Al lado del desayuno.|朝食の隣にね。|就在早饭旁边。
Zeit für kürzere Schichten.|Time for shorter shifts.|Il faut raccourcir les journées.|Servono turni più corti.|Toca acortar turnos.|勤務を短くしよう。|该缩短工时了。
`)

shopScene('spareApron',`
Wofür die zweite Schürze?|Why two aprons?|Pourquoi deux tabliers ?|Perché due grembiuli?|¿Por qué dos delantales?|エプロン二枚？|怎么两条围裙？
Eine für jede Hälfte der Schicht.|One per half shift.|Un par demi-journée.|Uno per metà turno.|Uno por cada medio turno.|前半と後半用。|前后半班各一条。
Früher reichte eine.|One used to last.|Un seul suffisait.|Prima bastava uno.|Antes bastaba uno.|昔は一枚で足りた。|以前一条就够。
Früher reichten acht Stunden.|So did eight hours.|Huit heures aussi.|Prima bastavano otto ore.|Antes bastaban ocho horas.|八時間で足りたから。|以前八小时也够。
`)

shopScene('schoolGate',`
Ich muss heute pünktlich los.|I need to leave on time.|Je dois partir à l’heure.|Devo uscire in orario.|Hoy salgo a mi hora.|今日は定時に出たい。|今天得准点走。
Wir machen länger.|We’re working late.|On finit tard.|Si finisce tardi.|Alargamos turno.|残業だよ。|还得加班。
Meine Tochter liest vor.|My daughter’s reading on stage.|Ma fille lit sur scène.|Mia figlia legge sul palco.|Mi hija lee en el escenario.|娘の朗読会でね。|女儿上台朗读。
Dann übernehme ich die letzte Stunde.|I’ll cover the last hour.|Je prends la dernière heure.|Copro l’ultima ora.|Te cubro la última hora.|最後の一時間は代わる。|最后一小时我顶。
Das hast du gestern auch schon gemacht.|You did that yesterday.|Déjà hier.|Anche ieri l’hai fatto.|Ya lo hiciste ayer.|昨日も代わってくれたね。|昨天你就替过我。
Morgen bist du dran. Elternabend.|Your turn tomorrow. Parents’ evening.|À toi demain. Réunion de parents.|Domani tocca a te. Riunione dei genitori.|Mañana tú. Reunión de padres.|明日はお願い。保護者会だ。|明天换你。我开家长会。
`)

shopScene('inkSleeve',`
Die Stechuhr geht nach.|Time clock’s slow.|La pointeuse retarde.|L’orologio del cartellino ritarda.|El reloj de fichar atrasa.|タイムカードの時計、遅いよ。|打卡钟慢了。
Woran merkst du das?|What gave it away?|Comment tu le sais ?|Da cosa lo capisci?|¿En qué lo notas?|どこで気づいたの？|你从哪儿看出来的？
An meinem Ärmel steht schon Feierabend.|My sleeve says quitting time.|Sur ma manche, c’est déjà l’heure de la sortie.|Sulla manica c’è già l’uscita.|Mi manga ya marca la salida.|袖には退勤の印が。|袖子上都印下班了。
Das ist der Abdruck von gestern.|That’s yesterday’s stamp.|C’est le tampon d’hier.|È il timbro di ieri.|Es el sello de ayer.|それは昨日の。|那是昨天的章。
`)

shopScene('doubleEntry',`
Ich hab die letzte Zahl doppelt geschrieben.|I wrote the last number twice.|J’ai écrit deux fois le dernier chiffre.|Ho scritto due volte l’ultimo numero.|Escribí dos veces la última cifra.|最後の数を二回書いた。|最后一个数我写了两遍。
Welche von beiden ist richtig?|Which one’s right?|Lequel est bon ?|Qual è giusto?|¿Cuál es correcta?|どっちが正しい？|哪个对？
Beide. Ich hab zweimal gezählt.|Both. I counted twice.|Les deux. J’ai compté deux fois.|Entrambi. Ho contato due volte.|Ambas. Conté dos veces.|両方。二回数えた。|都对。数了两次。
Nach zwölf Stunden zählen wir zu zweit.|On twelve-hour shifts we count in pairs.|En douze heures on compte à deux.|Nei turni da dodici ore contiamo in due.|En turnos de doce contamos en pareja.|十二時間勤務では二人で数えよう。|十二小时的班咱俩一起数。
`)

shopScene('longDivision',`
Zwölf Stunden hier, acht im Bett.|Twelve hours here, eight in bed.|Douze heures ici, huit au lit.|Dodici ore qui, otto a letto.|Doce horas aquí, ocho en cama.|ここで十二時間、寝るのに八時間。|这儿十二小时，睡觉八小时。
Bleiben vier für dich.|Four to yourself.|Il t’en reste quatre.|Ne restano quattro per te.|Te quedan cuatro.|自由時間は四時間。|还剩四小时。
Zwei davon im Bus.|Two on the bus.|Dont deux en bus.|Due in autobus.|Dos en autobús.|二時間はバス。|两小时坐公交。
Dann lern den Fahrer kennen.|Get to know the driver.|Fais connaissance avec le chauffeur.|Fai amicizia con l’autista.|Haz amistad con el conductor.|運転手と仲良くなろう。|跟司机交个朋友吧。
`)

shopScene('tiredHands',`
Meine Hände zittern.|My hands are shaking.|Mes mains tremblent.|Mi tremano le mani.|Me tiemblan las manos.|手が震える。|我手发抖。
Seit wann denn?|Since when?|Depuis quand ?|Da quando?|¿Desde cuándo?|いつから？|从什么时候开始？
Immer bei den Zwölfstundenschichten.|Every twelve-hour shift.|À chaque poste de douze heures.|Ogni turno da dodici ore.|Cada turno de doce horas.|十二時間勤務のたび。|每次上十二小时班都这样。
Wir holen jetzt Ablösung.|We’ll get relief now.|On va chercher la relève.|Cerchiamo subito un cambio.|Busquemos relevo ya.|すぐ交代を頼もう。|马上找人替。
`)

shopScene('moonClock',`
Die Uhr draußen ist kaputt.|Outside clock’s broken.|L’horloge dehors est cassée.|L’orologio fuori è rotto.|Se rompió el reloj de fuera.|外の時計が壊れた。|外面的钟坏了。
Welche Uhr draußen?|Which outside clock?|Quelle horloge dehors ?|Quale orologio fuori?|¿Qué reloj de fuera?|外に時計？|外面哪来的钟？
Der Mond steht immer noch da.|Moon hasn’t moved.|La lune n’a pas bougé.|La luna non si è mossa.|La luna sigue ahí.|月が動かない。|月亮还在原地。
Der hat auch Nachtschicht.|It’s on nights too.|Elle est de nuit aussi.|Fa la notte anche lei.|También hace noches.|月も夜勤だ。|它也上夜班。
`)

shopScene('bakery',`
Riechst du das Brot?|Smell the bread?|Tu sens le pain ?|Senti il pane?|¿Hueles el pan?|パンの匂いがする？|闻到面包香了吗？
Die Bäckerei fängt an.|Bakery’s starting up.|Le boulanger commence.|Il forno comincia.|Empieza la panadería.|パン屋が仕事を始めた。|面包房开工了。
Und wir hören bald auf.|We’re nearly done.|Et nous on va finir.|Noi quasi finito.|Nosotros ya casi acabamos.|こっちはもうすぐ終わり。|咱们快收工了。
Einmal tauschen?|Swap for once?|On échange un jour ?|Facciamo cambio?|¿Cambiamos un día?|一度交代する？|换一天试试？
Nein, ich bleibe lieber Kundschaft.|I’d rather stay a customer.|Je préfère acheter le pain.|Preferisco comprare il pane.|Prefiero comprar el pan.|お客でいたいな。|我还是当顾客吧。
Dann bring ich Brötchen mit.|I’ll bring rolls then.|Je rapporterai des petits pains.|Porterò i panini.|Traeré panecillos.|じゃパン買ってくる。|那我去买面包。
`)

shopScene('silentHall',`
Nachts hört man die Halle besser.|You hear the hall better at night.|La nuit on entend mieux l’atelier.|Di notte si sente meglio il reparto.|De noche se oye mejor la nave.|夜は工場の音がよく聞こえる。|夜里听厂房动静更清楚。
Sogar das Tor hinten.|Even the back gate.|Même le portail du fond.|Perfino il cancello dietro.|Hasta el portón trasero.|奥の門まで。|连后门都听得见。
Woran erkennst du das?|How can you tell?|Comment tu le reconnais ?|Come lo riconosci?|¿Cómo lo distingues?|どう見分ける？|怎么认出来的？
Es quietscht in zwei Sprachen.|It squeaks in two languages.|Il grince en deux langues.|Cigola in due lingue.|Chirría en dos idiomas.|二か国語できしむ。|它用两种语言吱呀响。
`)

shopScene('nightBus',`
Fährst du nachher mit dem Nachtbus?|Taking the night bus later?|Tu prends le bus de nuit ?|Prendi il notturno dopo?|¿Luego coges el nocturno?|帰りは深夜バス？|下班坐夜班车吗？
Ich laufe am Kanal entlang.|I walk along the canal.|Je longe le canal à pied.|Cammino lungo il canale.|Voy andando por el canal.|運河沿いを歩く。|我沿运河走。
Allein?|Alone?|Sans compagnie ?|Senza compagnia?|¿Sin compañía?|一人で？|一个人？
Zu zweit wär mir lieber.|I’d prefer company.|À deux ce serait mieux.|Preferirei in due.|Prefiero ir en pareja.|二人がいいな。|两个人更好。
`)

shopScene('matchbook',`
Mein Streichholzheft ist noch voll.|My matchbook’s still full.|Mon carnet d’allumettes est plein.|Ho ancora tutti i fiammiferi.|Tengo la caja de cerillas llena.|マッチが減らない。|火柴还是满的。
Seit dem Verbot?|Since the ban?|Depuis l’interdiction ?|Da quando è vietato?|¿Desde la prohibición?|禁煙になって？|从禁烟开始？
Ja. Jetzt notier ich meine Pausen drauf.|Yes. I mark breaks on it now.|Oui. J’y note mes pauses.|Sì. Segno le pause sul blocchetto.|Sí. Ahora anoto las pausas ahí.|うん。箱に休憩を記録してる。|嗯。现在盒上记休息。
Sind das Striche oder Zigaretten?|Are those marks or cigarettes?|Des traits ou des cigarettes ?|Trattini o sigarette?|¿Rayas o cigarrillos?|線？たばこ？|这是竖线还是香烟？
Minuten.|Minutes.|Des minutes.|Minuti.|Minutos.|分数だよ。|分钟。
Dann fehlen dir welche.|You’re short a few.|Il t’en manque.|Te ne mancano.|Te faltan unos cuantos.|何分か足りないね。|那你少歇了几分钟。
`)

shopScene('spareMinute',`
Ohne Zigarette weiß ich nicht, wohin mit der Hand.|Without a cigarette my hand feels empty.|Sans cigarette j’ai la main vide.|Senza sigaretta ho la mano vuota.|Sin cigarrillo me sobra una mano.|たばこがないと手持ち無沙汰。|没烟抽，手没处放。
Hier, mein Becher.|Here, hold my mug.|Tiens ma tasse.|Tieni la tazza.|Sujeta mi taza.|私のカップ持って。|帮我拿杯子。
Jetzt hast du beide Hände frei.|Now you have both hands free.|Tu as les mains libres maintenant.|Ora hai le mani libere.|Ahora tienes las dos libres.|両手が空いたね。|这下你腾出两只手了。
Für deinen Kaffee.|To pour your coffee.|Pour te servir du café.|Per versarti il caffè.|Para servirte café.|君にコーヒーを注ぐため。|给你倒咖啡。
`)

shopScene('coatPocket',`
Was raschelt in meiner Tasche?|Hear my pocket rustle?|Tu entends ma poche ?|Senti il fruscio in tasca?|¿Oyes mi bolsillo?|ポケットの音、聞こえる？|听我口袋里这声响？
Die letzte Packung?|Last pack?|Dernier paquet ?|Ultimo pacchetto?|¿El último paquete?|最後の一箱？|最后一包？
Pfefferminz. Seit dem Rauchverbot.|Mints since the ban.|Des menthes depuis l’interdiction.|Mentine da quando è vietato fumare.|Mentas desde la prohibición.|禁煙になってからミント。|禁烟后换薄荷糖了。
Dann bitte eins für mich.|One for me, please.|Une pour moi alors.|Allora una per me.|Una para mí, por favor.|一つちょうだい。|给我一颗吧。
`)

shopScene('rainRoof',`
Zum Rauchen muss ich in den Hof.|I have to smoke in the yard.|Je dois fumer dans la cour.|Devo fumare in cortile.|Solo puedo fumar en el patio.|吸うなら中庭だ。|抽烟只能去院里。
Auch bei Regen?|Even in rain?|Même sous la pluie ?|Anche con la pioggia?|¿Aunque llueva?|雨でも？|下雨也去？
Der Hof ist bei jedem Wetter geöffnet.|Yard’s open in all weathers.|Elle ouvre par tous les temps.|È aperto con ogni tempo.|Abre haga el tiempo que haga.|全天候営業だからね。|院子风雨无休。
Ein Dach wär ein Anfang.|A roof would help.|Un toit aiderait.|Servirebbe un tetto.|Un techo ayudaría.|屋根が欲しいね。|有个棚就好。
`)

shopScene('outsideOnly',`
Ich geh kurz in den Hof.|I’m stepping into the yard.|Je sors dans la cour.|Vado in cortile un attimo.|Salgo un momento al patio.|ちょっと中庭へ。|我去院子一趟。
Warte, ich komm mit.|Wait, I’m coming.|Attends, je viens.|Aspetta, vengo.|Espera, voy contigo.|待って、一緒に行く。|等等，我也去。
Du rauchst doch gar nicht.|You don’t even smoke.|Mais tu ne fumes pas.|Tu non fumi mica.|Pero tú no fumas.|たばこ吸わないよね。|你又不抽烟。
Ich hör dir gern zu.|I like listening to you.|J’aime t’écouter.|Mi piace ascoltarti.|Me gusta escucharte.|話を聞くのが好きなんだ。|我喜欢听你说话。
`)

shopScene('ashTray',`
Hier drin darf ich rauchen.|I’m allowed to smoke in here.|J’ai le droit de fumer ici.|Qui posso fumare.|Aquí puedo fumar.|ここでは吸っていい。|这里允许抽烟。
Ich würde gern atmen.|I’d like to breathe.|J’aimerais respirer.|Vorrei respirare.|Quisiera respirar.|息がしたいな。|我想喘口气。
Ich geh raus.|I’ll go outside.|Je vais sortir.|Esco fuori.|Salgo fuera.|外に行くよ。|我去外面。
Danke. Ich halt dir den Platz frei.|Thanks. I’ll save your seat.|Merci. Je garde ta place.|Grazie. Ti tengo il posto.|Gracias. Te guardo el sitio.|ありがとう。場所取っとく。|谢谢。给你留位。
`)

shopScene('greySleeve',`
Mein Ärmel war heute früh weiß.|My sleeve was white this morning.|Ma manche était blanche ce matin.|La manica era bianca stamattina.|Mi manga era blanca esta mañana.|今朝は袖が白かった。|早上袖子还是白的。
Da am Saum sieht man’s noch.|Still is at the cuff.|Encore au poignet.|Lo è ancora al polso.|El puño aún lo es.|手首はまだ白い。|袖口还是白的。
Der hing unterm Handschuh.|That part was under my glove.|Sous le gant.|Era sotto il guanto.|Estaba bajo el guante.|手袋の下だから。|手套遮着嘛。
Zeig das der Leitung.|Show management.|Montre ça à la direction.|Mostralo alla direzione.|Enséñaselo a dirección.|上に見せよう。|拿给领导看。
Die sagt wieder Wäscherei.|They’ll send me to laundry again.|Encore la blanchisserie.|Mi manderanno in lavanderia.|Otra vez a la lavandería.|また洗濯に回される。|又得去洗衣房。
Nimm den sauberen Handschuh als Vergleich.|Take the clean glove as evidence.|Apporte le gant propre pour comparer.|Porta il guanto pulito per confronto.|Lleva el guante limpio para comparar.|比べるため清潔な手袋も持って。|带只干净手套作对照。
`)

shopScene('chalkCloud',`
Meine Stimme kratzt schon.|My voice is going rough.|Ma voix s’enroue.|Mi si abbassa la voce.|Se me pone ronca la voz.|声がかすれる。|我嗓子都哑了。
Seit dem Kreidestaub?|Since that chalk dust?|Depuis la poussière de craie ?|Dalla polvere di gesso?|¿Desde el polvo de tiza?|チョークの粉のせい？|粉笔灰呛的？
Die Kreide ist längst weg.|Chalk’s long gone.|La craie est partie depuis longtemps.|Il gesso è finito da tempo.|La tiza se acabó hace tiempo.|チョークはとっくに片付けた。|粉笔早就收了。
Dann schauen wir nach der Absaugung.|Let’s check extraction.|Vérifions l’aspiration.|Controlliamo l’aspirazione.|Revisemos la extracción.|排気を確認しよう。|查查排风。
`)

shopScene('finePrint',`
Lies mir bitte die letzte Zeile vor.|Read me the last line, please.|Lis-moi la dernière ligne.|Leggimi l’ultima riga.|Léeme la última línea.|最後の行、読んで。|请念最后一行。
Zu klein gedruckt?|Print too small?|Trop petit ?|Caratteri piccoli?|¿Letra pequeña?|字が小さい？|字太小？
Zu viel Dunst.|Too much haze.|Trop de brume.|Troppa foschia.|Demasiada neblina.|煙でかすむ。|烟雾太重。
Komm mit raus, da lesen wir beide.|Come outside. We’ll both read it.|Sortons. On lira ensemble.|Usciamo, leggiamo insieme.|Salgamos a leer juntos.|外で一緒に読もう。|出去一起看吧。
`)

shopScene('scarf',`
Bei dem Husten denken alle, ich sei erkältet.|Everyone thinks I’ve caught a cold.|Tout le monde croit que j’ai un rhume.|Pensano tutti che abbia il raffreddore.|Todos creen que tengo un resfriado.|咳で風邪だと思われてる。|咳得大家都以为我感冒了。
Bist du das denn?|Have you?|C’est vrai ?|Ce l’hai?|¿Lo tienes?|風邪なの？|真感冒了？
Nur hier drin.|Only in here.|Seulement ici.|Solo qui dentro.|Solo aquí dentro.|ここにいる間だけ。|只在这儿。
Das gehört ins Betriebsbuch.|Put that in the log.|Il faut le noter au registre.|Va messo a verbale.|Que conste en el parte.|日誌に書こう。|得记到日志上。
`)

shopScene('coldWater',`
Ich hab schon wieder Durst.|I’m thirsty again.|J’ai encore soif.|Ho di nuovo sete.|Vuelvo a tener sed.|また喉が渇いた。|我又渴了。
Hier, nimm meine Flasche.|Take my bottle.|Prends ma bouteille.|Tieni la mia bottiglia.|Toma mi botella.|私の水筒どうぞ。|喝我的水。
Dann hast du keine mehr.|You’ll be out too.|Tu n’auras plus rien.|Tu resti senza.|Y tú te quedas sin agua.|君の分がなくなる。|那你就没了。
Wir gehen beide zum Hahn.|Let’s both go to the tap.|Allons au robinet ensemble.|Andiamo insieme al rubinetto.|Vamos al grifo juntos.|一緒に水をくもう。|一起去接水吧。
`)

shopScene('butterPaper',`
Das Papier klebt an meinem Arm.|Paper’s stuck to my arm.|Le papier me colle au bras.|La carta mi resta sul braccio.|Se me pega el papel al brazo.|紙が腕に張り付く。|纸粘胳膊上了。
War da Leim dran?|Glue on it?|De la colle ?|C’era colla?|¿Llevaba cola?|のりが付いた？|有胶水？
Nee. Schweiß.|No. Sweat.|Non. La sueur.|No. Sudore.|No. Sudor.|違う。汗だ。|不是。汗。
Ich hol dir ein Tuch und die Ablösung.|I’ll get a towel and someone to cover.|Je cherche une serviette et la relève.|Cerco un asciugamano e un cambio.|Traigo una toalla y relevo.|タオルと交代を頼んでくる。|我去拿毛巾，找人替你。
`)

shopScene('coolSide',`
Wo ist die kühle Seite hier?|Where’s the cool side?|Où est le côté frais ?|Dov’è il lato fresco?|¿Dónde hace fresco?|涼しい所は？|哪边凉快？
Drei Schritte weiter.|Three steps over.|Trois pas plus loin.|Tre passi più in là.|Tres pasos más allá.|三歩先。|再走三步。
Da ist es genauso heiß.|Just as hot there.|Il fait aussi chaud.|Fa caldo uguale.|Hace el mismo calor.|ここも暑い。|一样热。
Dann gehen wir noch drei.|Three more, then.|Encore trois pas.|Altri tre allora.|Otros tres entonces.|あと三歩。|再来三步。
So landen wir am Tor.|We’ll reach the gate like this.|On va finir au portail.|Finiremo al cancello.|Así llegamos al portón.|門まで行っちゃうよ。|要走到厂门口了。
Das war der Plan.|That was the plan.|C’était prévu.|Era il piano.|Ese era el plan.|そのつもり。|就是这个打算。
`)

shopScene('saltLine',`
Siehst du den Rand am Kragen?|See the rim on my collar?|Tu vois cette trace au col ?|Vedi l’alone sul colletto?|¿Ves el cerco del cuello?|襟の輪、見える？|看见衣领这圈了吗？
Salz vom Schwitzen.|Salt from sweating.|Le sel de la sueur.|Sale del sudore.|Sal del sudor.|汗の塩だ。|汗里的盐。
Oben messen sie nur die Raumtemperatur.|Upstairs they measure the room average.|En haut ils prennent la moyenne.|Sopra misurano la media.|Arriba miden la media.|上は室温の平均しか測らない。|楼上只测平均室温。
Dann sollen sie mal hier unten messen.|Have them measure down here.|Qu’ils mesurent ici en bas.|Che misurino qui sotto.|Que midan aquí abajo.|今度はここで測ってもらおう。|让他们到下面来测。
`)

shopScene('yellowPaint',`
Gelb ist eine schöne Farbe.|Yellow’s a nice colour.|Le jaune est joli.|Il giallo è bello.|Bonito el amarillo.|黄色はきれいだね。|黄色挺好看。
Für die Staplerspur?|For the forklift lane?|Pour la voie des chariots ?|Per la corsia dei muletti?|¿Para el carril de carretillas?|フォークリフト用に？|叉车道？
Ja. Nur hält Farbe keinen Stapler auf.|Yes. Paint won’t stop a forklift though.|Oui. Mais la peinture ne les arrête pas.|Sì. Ma la vernice non li ferma.|Sí. Pero la pintura no las frena.|でも塗料じゃ車両は止まらない。|可油漆拦不住叉车。
Ein Zaun trennt wenigstens die Wege.|A fence would separate traffic.|Une barrière séparerait les parcours.|Una barriera separa i percorsi.|Una valla separaría los caminos.|柵で通路を分けよう。|护栏至少能分道。
`)

shopScene('mirrorHalf',`
Der Stapler kam mir ziemlich nah.|That forklift came close to me.|Le chariot est passé tout près.|Il muletto è passato vicino.|Pasó muy cerca la carretilla.|リフト、近かったね。|叉车刚才离得真近。
Ich hab dich gar nicht gesehen.|I didn’t even see you.|Je ne te voyais même pas.|Non ti vedevo neanche.|Ni te veía.|君が見えなかった。|都没看见你。
Das ist das Problem.|That’s the problem.|C’est bien le problème.|È questo il problema.|Ese es el problema.|そこが問題。|这就是问题。
Melden wir das zusammen.|Let’s report it together.|Signalons-le ensemble.|Segnaliamolo insieme.|Avisemos juntos.|一緒に報告しよう。|咱俩一起报告。
`)

shopScene('shoePrint',`
Ist das im Unfallbuch?|Is it in the accident log?|C’est au registre des accidents ?|È nel registro infortuni?|¿Está en el registro de accidentes?|事故記録に書いた？|登记事故了吗？
Es ist doch gut gegangen.|Nothing happened though.|On s’en est bien tirés.|È andata bene.|No pasó nada.|無事だったよ。|不是没出事吗？
Dann steht da seit Wochen nichts.|So the book’s been empty for weeks.|Donc rien d’écrit depuis des semaines.|Allora è vuoto da settimane.|Entonces lleva semanas vacío.|なら何週間も空欄だ。|那册子几周都空着。
Genau.|Exactly.|Exact.|Esatto.|Exacto.|そうだね。|对啊。
Wie sollen sie oben davon wissen?|How will management know?|Comment le sauront-ils en haut ?|Come lo sapranno in direzione?|¿Cómo se enterarán arriba?|上はどうやって知る？|领导怎么知道？
Ich trag den Beinaheunfall ein.|I’ll log the near miss.|Je note le quasi-accident.|Segno il mancato incidente.|Anotaré el susto.|ヒヤリハットで記録する。|我记成险情。
`)

shopScene('firstAidBox',`
Seit dem Kurs seh ich überall Verbandskästen.|Since training I notice every first aid box.|Depuis le stage je vois toutes les trousses.|Dal corso noto ogni cassetta di pronto soccorso.|Desde el curso me fijo en cada botiquín.|講習以来、救急箱が目につく。|培训后我总留意急救箱。
Und hier?|And here?|Et ici ?|E qui?|¿Y aquí?|ここでは？|这儿呢？
Da schau ich zuerst, wer den Schlüssel hat.|First I check who has the key.|Je cherche d’abord qui a la clé.|Cerco prima chi ha la chiave.|Primero averiguo quién tiene la llave.|まず鍵の持ち主を確認。|先看谁拿着钥匙。
Zeig mir das auch.|Show me too.|Montre-moi aussi.|Mostralo anche a me.|Enséñamelo también.|私にも教えて。|也教教我。
`)

shopScene('bandage',`
Bei der Erste-Hilfe-Prüfung hab ich gezittert.|My hands shook in the first aid test.|Je tremblais à l’examen de secourisme.|Tremavo all’esame di primo soccorso.|Me temblaban las manos en el examen de primeros auxilios.|救護の試験で手が震えた。|急救考试时我手发抖。
Vor Aufregung?|Nerves?|Le trac ?|L’emozione?|¿Nervios?|緊張して？|紧张？
Meine Prüfperson war der Meister.|My patient was the foreman.|Le patient était le chef.|Il paziente era il capo.|El paciente era el encargado.|患者役が職長でね。|扮病人的是工长。
Hast du bestanden?|Did you pass?|Tu as réussi ?|Hai superato l’esame?|¿Aprobaste?|合格した？|你过了吗？
Ich ja.|I did.|Moi oui.|Io sì.|Yo sí.|私はね。|我过了。
Und er hat stillgehalten?|And did he keep still?|Et lui, il a su rester tranquille ?|E lui è stato fermo?|¿Y él se quedó quieto?|職長はじっとできた？|他坐得住吗？
`)

shopScene('rollCall',`
Im Brandschutzkurs fehlte einer beim Zählen.|We were one short at fire training.|Il en manquait un au cours incendie.|Ne mancava uno al corso antincendio.|Faltaba uno en el curso contra incendios.|防火講習の点呼で一人足りなかった。|消防课点名少了一个人。
Verlaufen?|Someone lost?|Perdu ?|Perso?|¿Se perdió?|迷子？|迷路了？
Er führte die Liste.|He was taking attendance.|Il faisait l’appel.|Faceva l’appello.|Pasaba lista.|点呼係本人。|他在点名。
Hat sich selbst vergessen?|Forgot to count himself?|Il s’est oublié ?|Si è dimenticato di contarsi?|¿Olvidó contarse?|自分を数え忘れた？|忘了数自己？
`)

shopScene('sportsPage',`
Da liest jemand schon den Sportteil.|Someone’s on the sports page already.|Quelqu’un lit déjà les sports.|Qualcuno legge già lo sport.|Alguien ya lee deportes.|もうスポーツ欄を読んでる人が。|有人都看上体育版了。
Ist die Arbeit alle?|Out of work?|Plus de travail ?|Finito il lavoro?|¿Se acabó el trabajo?|仕事終わった？|没活了？
An dem Platz offenbar ja.|At that station, apparently.|À ce poste, apparemment.|Lì pare di sì.|En ese puesto parece que sí.|あの持ち場はね。|那个岗位好像是。
Ich frag mal, ob wir tauschen können.|I’ll ask about swapping.|Je vais proposer un échange.|Chiedo se facciamo cambio.|Preguntaré si cambiamos.|交代できるか聞こう。|问问能不能换。
`)

shopScene('cotRental',`
Seit wann steht da ein Feldbett?|Since when is there a camp bed?|Depuis quand ce lit de camp ?|Da quando c’è una branda?|¿Desde cuándo hay un catre?|いつから簡易ベッドが？|哪来的行军床？
Seit die Arbeit ausgegangen ist.|Since the work ran out.|Depuis la fin du travail.|Da quando manca il lavoro.|Desde que se acabó la tarea.|仕事が切れてから。|没活后搬来的。
Wer hat das genehmigt?|Who approved that?|Qui a autorisé ça ?|Chi l’ha autorizzata?|¿Quién lo autorizó?|誰の許可？|谁批准的？
Die lange Wartezeit.|The long wait.|La longue attente.|La lunga attesa.|La larga espera.|長い待ち時間。|漫长的等待。
`)

shopScene('dustMap',`
Da wird schon zum zweiten Mal gewischt.|Another wipe over there.|On essuie encore là-bas.|Lì puliscono di nuovo.|Allí limpian otra vez.|向こうはまた拭いてる。|那边又在擦。
Sonst nichts zu tun?|Nothing else to do?|Rien d’autre à faire ?|Nient’altro da fare?|¿Nada más que hacer?|ほかの仕事は？|没别的活？
Nichts bis zum nächsten Teil.|Not until the next part arrives.|En attendant la pièce suivante, non.|Fino al prossimo pezzo, no.|Hasta la pieza siguiente, no.|次の部品が来るまでなし。|等下个零件呢。
Dann wissen wir, wo wir Hilfe bekommen.|Now we know where to find help.|On sait où trouver du renfort.|Sappiamo dove trovare aiuto.|Ya sabemos dónde buscar ayuda.|手伝いを頼めるね。|知道去哪儿找帮手了。
`)

shopScene('lullaby',`
Hörst du das Sägen?|Hear that sawing?|Tu entends scier ?|Senti la sega?|¿Oyes esa sierra?|のこぎりの音？|听见拉锯声没？
Hier schläft jemand ein.|Someone’s nodding off.|Quelqu’un somnole.|Qualcuno sonnecchia.|Alguien cabecea.|誰か居眠りしてる。|有人打盹。
So lang warten wir schon?|Waiting that long?|On attend depuis si longtemps ?|Si aspetta da tanto?|¿Tanto llevamos esperando?|そんなに待ってる？|等这么久了？
Für einen kleinen Traum reicht’s.|Enough for a little dream.|Assez pour un petit rêve.|Abbastanza per un sogno breve.|Da para un sueño corto.|短い夢くらいは。|够做个小梦。
`)

shopScene('oilCan',`
Wieso wird drüben geölt?|Why are they oiling over there?|Pourquoi on huile là-bas ?|Perché lubrificano laggiù?|¿Por qué engrasan allí?|向こうはなぜ注油を？|那边怎么在上油？
Gerade nichts zu tun.|No work right now.|Pas de travail pour l’instant.|Per ora niente lavoro.|Ahora no hay trabajo.|今は暇だから。|暂时没活。
Die Wartung freut sich.|Maintenance will be pleased.|L’entretien va apprécier.|La manutenzione sarà contenta.|Mantenimiento se alegrará.|整備係が喜ぶ。|维修班会高兴。
Noch mehr, wenn bald wieder Arbeit kommt.|Even happier when work picks up.|Encore plus si le travail reprend.|Ancora di più se torna il lavoro.|Más si vuelve el trabajo.|仕事が戻ればもっとね。|有活了更高兴。
`)

shopScene('earlyHome',`
Heute komm ich bei Tageslicht heim.|I’ll get home in daylight today.|Je rentrerai de jour aujourd’hui.|Oggi torno con la luce.|Hoy llegaré de día.|今日は明るいうちに帰れる。|今天能趁天亮到家。
Mit dem kürzeren Dienst?|On the shorter shift?|Avec la journée réduite ?|Col turno più corto?|¿Con el turno más corto?|勤務が短くなったから？|工时缩短了？
Ich muss mir den Weg neu merken.|I have to learn the way again.|Je dois réapprendre le chemin.|Devo imparare di nuovo la strada.|Tendré que reaprender el camino.|道を覚え直さなきゃ。|得重新认路了。
Nimm die Straße mit den Kindern.|Take the street with the kids.|Prends la rue des enfants.|Prendi quella dei bambini.|Ve por la calle de los niños.|子どものいる道を通って。|走孩子们玩的那条街。
Da ist meine auch dabei.|My daughter plays there too.|Ma fille y joue aussi.|Ci gioca anche mia figlia.|Mi hija también juega allí.|娘もそこで遊んでるよ。|我女儿也在那儿玩。
Eben.|That’s the point.|Justement.|Appunto.|Por eso.|だからさ。|对呀。
`)

shopScene('freshShirt',`
Endlich wieder Luft hier.|Air we can breathe again.|On respire de nouveau.|Si respira di nuovo.|Volvemos a respirar.|やっと空気が良くなった。|总算能好好呼吸了。
Du hast den ganzen Satz geschafft.|You got through a whole sentence.|Tu as fini ta phrase.|Hai finito la frase.|Terminaste la frase.|最後まで言えたね。|你说完一整句了。
Ohne Husten.|Without coughing.|Sans tousser.|Senza tossire.|Sin toser.|せきこまずに。|没咳嗽。
Den Satz hängen wir oben aus.|Let’s post that sentence upstairs.|On l’affiche à la direction.|Appendiamola in direzione.|Colguemos esa frase en dirección.|上にその言葉を貼ろう。|这句话贴到楼上吧。
`)

shopScene('coolRoom',`
Der Kragen bleibt trocken.|My collar’s staying dry.|Mon col reste sec.|Il colletto resta asciutto.|El cuello sigue seco.|襟が乾いたままだ。|衣领还是干的。
Endlich kühler.|Cooler at last.|Enfin plus frais.|Finalmente più fresco.|Por fin refresca.|涼しくなったね。|总算凉快了。
Ich hatte zwei Hemden dabei.|I brought two shirts.|J’avais pris deux chemises.|Avevo due camicie.|Traje dos camisas.|シャツを二枚持ってきた。|我带了两件衬衫。
Lass eins im Schrank.|Leave one in the locker.|Laisse-en une au casier.|Lasciane una nell’armadietto.|Deja una en la taquilla.|一枚はロッカーに置こう。|留一件在柜里吧。
`)

shopScene('safeWalk',`
Jetzt steht der Zaun an der Spur.|The lane’s fenced now.|La voie a sa barrière.|Ora la corsia ha il recinto.|Ya hay valla en el carril.|通路に柵が付いた。|车道装上护栏了。
Ich seh dich wieder gehen.|You’re walking again.|Tu marches à nouveau.|Ti rivedo camminare.|Vuelves a caminar.|また歩いてるね。|你又能正常走路了。
Was hab ich vorher gemacht?|What was I doing before?|Je faisais quoi avant ?|Prima cosa facevo?|¿Qué hacía antes?|前は何してた？|以前怎么了？
Bei jedem Stapler einen Satz zurück.|Jumping back at each forklift.|Un bond à chaque chariot.|Un salto indietro a ogni muletto.|Saltar atrás con cada carretilla.|リフトのたびに飛びのいてた。|每过一辆叉车就往后跳。
`)

shopScene('courtyard',`
Im Hof darf ich wieder rauchen.|I can smoke in the yard again.|Je peux refumer dans la cour.|Posso rifumare in cortile.|Vuelvo a poder fumar en el patio.|中庭でまた吸える。|院里又能抽烟了。
Benutzt du das gleich aus?|Taking advantage already?|Tu en profites déjà ?|Ne approfitti subito?|¿Ya lo aprovechas?|さっそく吸う？|这就抽？
Erst mal stell ich mich hin.|First I’ll just stand there.|Je vais juste y rester debout.|Prima resto lì un po’.|Primero me quedaré de pie allí.|まずは立ってみるだけ。|先去站一会儿。
Ohne Zigarette?|Without a cigarette?|Sans cigarette ?|Senza sigaretta?|¿Sin cigarrillo?|たばこなしで？|不点烟？
Nur mal so.|Just for a bit.|Un petit moment.|Solo un attimo.|Solo un momento.|ちょっとね。|就一会儿。
Dann komm ich mit raus.|I’ll join you outside.|Je viens avec toi.|Allora vengo fuori anch’io.|Entonces te acompaño.|私も行こう。|那我也出去。
`)

shopScene('firstSeat',`
Die neue Bank ist besser als die Kiste.|The new bench beats that crate.|Ce banc vaut mieux que la caisse.|La nuova panca batte la cassa.|El banco nuevo supera a la caja.|新しいベンチ、箱よりいい。|新长凳比箱子强。
Was gefällt dir daran?|What’s better about it?|Qu’a-t-il de mieux ?|Cos’ha di meglio?|¿Qué tiene de mejor?|どこが？|强在哪儿？
Sie wird nicht verschickt.|It won’t get shipped.|On ne l’expédie pas.|Non viene spedita.|No se envía.|出荷されない。|不会发走。
Dann bleiben wir noch kurz sitzen.|Let’s sit a little longer.|Restons encore un peu.|Restiamo ancora un po’.|Quedémonos un rato más.|もう少し座ろう。|再坐一会儿。
`)

shopScene('benchSlat',`
Die Bank knarzt nur bei mir.|This bench only creaks for me.|Le banc ne grince que pour moi.|La panca scricchiola solo con me.|El banco solo cruje conmigo.|私が座るとベンチが鳴る。|这长凳就我坐着响。
Rutsch mal ein Stück.|Move along a bit.|Pousse-toi un peu.|Spostati un po’.|Muévete un poco.|少しずれて。|挪一点。
Jetzt knarzt sie bei dir.|Now it creaks for you.|Maintenant c’est pour toi.|Adesso tocca a te.|Ahora cruje contigo.|今度は君の方。|现在换你响了。
Das nenn ich gerechte Verteilung.|Fair distribution.|Répartition équitable.|Equa distribuzione.|Reparto justo.|公平な配分だ。|公平分配。
`)

shopScene('cushion',`
Du hast ein Kissen mitgebracht?|Brought a cushion?|Tu as apporté un coussin ?|Hai portato un cuscino?|¿Trajiste un cojín?|座布団持参？|带了坐垫？
Ein gefaltetes Handtuch.|Folded towel.|Une serviette pliée.|Un asciugamano piegato.|Una toalla doblada.|畳んだタオル。|折起来的毛巾。
Sieht bequem aus.|Looks comfy.|Ça semble confortable.|Sembra comodo.|Parece cómodo.|座り心地よさそう。|看着舒服。
Eine Hälfte ist für dich.|Half is yours.|La moitié est pour toi.|Metà è per te.|La mitad es tuya.|半分どうぞ。|一半给你。
`)

shopScene('seatMark',`
Wer legt hier immer die Mütze hin?|Who keeps leaving that cap?|Qui laisse toujours cette casquette ?|Chi lascia sempre il berretto?|¿Quién deja aquí la gorra?|いつも帽子を置くのは誰？|谁老把帽子放这儿？
Ich halte dir den Platz frei.|I’m saving your seat.|Je garde ta place.|Ti tengo il posto.|Te guardo el sitio.|君の席を取ってる。|我给你占座。
Seit wann trag ich eine Mütze?|Since when do I wear a cap?|Depuis quand j’en porte une ?|Da quando porto il berretto?|¿Desde cuándo llevo gorra?|いつから私が帽子を？|我什么时候戴帽子了？
Seit ich eine übrig habe.|Since I had a spare.|Depuis que j’en ai une en trop.|Da quando me ne avanza uno.|Desde que me sobra una.|一つ余った時から。|从我多出一顶开始。
`)

shopScene('lunchBox',`
Die Dose geht nicht auf.|This lunch tin won’t open.|La boîte ne s’ouvre pas.|La scatola non si apre.|La fiambrera no abre.|弁当箱が開かない。|饭盒打不开。
Setz dich erst mal.|Sit down first.|Assieds-toi d’abord.|Prima siediti.|Siéntate primero.|まず座って。|先坐下。
Ich sitze doch schon.|I am sitting.|J’y suis déjà.|Sono già qui.|Ya estoy en el banco.|座ってるよ。|已经坐了。
Dann lass los.|Then let go.|Alors lâche.|Allora lascia.|Entonces suelta.|じゃ、手を離して。|那松手。
Jetzt hast du mein Brot.|Now you’ve got my lunch.|Tu as mon déjeuner.|Ora tu hai il mio pranzo.|Ahora tienes mi comida.|私のお弁当がそっちに。|现在你拿着我的饭。
Nein. Du hast meine Dose.|No. You’ve got my tin.|Non. Tu as ma boîte.|No. Tu hai la mia scatola.|No. Tú tienes mi fiambrera.|違う。君の手に私の箱。|不，你拿着我的饭盒。
`)

shopScene('carvedHeart',`
Was malst du auf die Bank?|Drawing on the bench?|Tu dessines sur le banc ?|Disegni sulla panca?|¿Dibujas en el banco?|ベンチに何を描いてる？|在长凳上画什么？
Ein Herz. Mit Kreide.|A chalk heart.|Un cœur à la craie.|Un cuore col gesso.|Un corazón de tiza.|チョークでハート。|粉笔画个心。
Für wen ist die andere Hälfte?|Who’s the other half for?|L’autre moitié est pour qui ?|Per chi è l’altra metà?|¿Para quién es la otra mitad?|半分は誰の？|另一半给谁？
Noch frei.|Still vacant.|Encore libre.|Ancora libera.|Aún libre.|まだ空き。|还空着。
Die Kreide auch?|Can I borrow the chalk?|La craie aussi ?|Anche il gesso?|¿Y la tiza?|チョーク借りていい？|粉笔也空着吗？
Hier.|Here you go.|Tiens.|Tieni.|Toma.|どうぞ。|给。
`)

shopScene('crumbTrail',`
Die Spatzen finden uns überall.|Sparrows find us everywhere.|Les moineaux nous trouvent partout.|I passeri ci trovano ovunque.|Los gorriones nos encuentran siempre.|スズメがどこでも見つけるね。|麻雀总能找到咱们。
Seit wann?|Since when is that?|Depuis quand ça ?|Da quanto tempo?|¿Desde cuándo pasa?|いつからそう？|从什么时候起？
Seit du auf der Bank frühstückst.|Since you started eating on the bench.|Depuis ton petit déjeuner sur le banc.|Da quando fai colazione sulla panca.|Desde que desayunas en el banco.|君がここで朝食を始めてから。|从你在长凳上吃早饭起。
Ich sollte kleinere Brötchen kaufen.|I should buy smaller rolls.|Je devrais acheter des pains plus petits.|Comprerò panini più piccoli.|Compraré bollos menores.|小さいパンにしよう。|我得买小点的面包。
`)

shopScene('longSeat',`
Zwei sitzen hier bequem.|Room for two in comfort.|Deux à l’aise ici.|In due si sta comodi.|Dos caben bien aquí.|二人ならゆったり。|坐两人宽敞。
Drei mit gutem Willen.|Three with good will.|Trois avec de la bonne volonté.|In tre con buona volontà.|Tres con buena voluntad.|譲れば三人。|让让能坐三个。
Vier mit einem Lied.|Four with a song.|Quatre avec une chanson.|In quattro con una canzone.|Cuatro con una canción.|歌えば四人。|唱首歌就能坐四个。
Du fängst an, ich rutsche.|You sing. I’ll move over.|Tu chantes, je me pousse.|Tu canta, io mi sposto.|Tú canta, yo me muevo.|君が歌って、私が詰める。|你唱，我挪。
`)

shopScene('forgottenKey',`
Ich hab meinen Schlüssel vergessen.|Forgot my key.|J’ai oublié ma clé.|Ho dimenticato la chiave.|Olvidé la llave.|鍵を忘れた。|忘带钥匙了。
Dann komm nachher zu uns.|Come over after work.|Viens chez nous ce soir.|Dopo vieni da noi.|Luego vienes a casa.|帰りにうちへおいで。|下班来我家。
Bis jemand heimkommt?|Until someone gets home?|En attendant le retour des autres ?|Finché torna qualcuno?|¿Hasta que vuelva alguien?|家の人が戻るまで？|等有人回家？
Bis du den Abwasch fertig hast.|Until you finish the dishes.|Le temps de faire la vaisselle.|Finché finisci i piatti.|Hasta que friegues los platos.|皿洗いが終わるまで。|等你洗完碗。
`)

shopScene('spoon',`
Du rührst mit dem Bleistift um?|Stirring with a pencil?|Tu remues avec un crayon ?|Giri con la matita?|¿Remueves con lápiz?|鉛筆で混ぜるの？|用铅笔搅？
Löffel vergessen.|Forgot my spoon.|Oublié ma cuillère.|Dimenticato il cucchiaio.|Olvidé la cuchara.|スプーン忘れた。|忘带勺子。
Mit dem Ende schreibt er nicht mehr.|That end won’t write now.|Ce bout n’écrira plus.|Così non scrive più.|Esa punta ya no escribe.|その先じゃもう書けない。|这头写不了字了。
Mit dem anderen schmeckt’s nach Gummi.|Other end tastes of rubber.|L’autre a goût de gomme.|L’altra punta sa di gomma.|La otra sabe a goma.|逆だとゴム味だよ。|另一头有橡皮味。
`)

shopScene('cocoa',`
Das riecht nach Kakao.|Smells like cocoa.|Ça sent le cacao.|Sa di cacao.|Huele a cacao.|ココアの匂い。|可可的味道。
Hat mein Junge eingepackt.|My boy packed it.|Mon fils a préparé ça.|L’ha preparato mio figlio.|Lo preparó mi hijo.|息子が詰めたんだ。|儿子装的。
Und was hat er mitgenommen?|What’s he got then?|Et lui, il a quoi ?|E lui cosa ha preso?|¿Y él qué se llevó?|息子は何を持ってった？|他带走什么？
Meinen schwarzen Kaffee.|My black coffee.|Mon café noir.|Il mio caffè nero.|Mi café solo.|私のブラックコーヒー。|我的黑咖啡。
Dann lernt er heute was.|He’ll learn something today.|Il va apprendre quelque chose.|Oggi impara qualcosa.|Hoy aprenderá algo.|今日は勉強になるね。|今天长见识了。
Ich ruf lieber an.|I’d better call.|Je vais appeler.|Meglio telefonare.|Mejor llamo.|電話しよう。|我还是打个电话吧。
`)

shopScene('raincoat',`
Du hast meinen Mantel an.|You’re wearing my coat.|Tu portes mon manteau.|Hai il mio cappotto.|Llevas mi abrigo.|それ私のコートだ。|你穿着我的大衣。
Woran siehst du das?|How can you tell that?|Tu le reconnais à quoi ?|Da cosa lo vedi?|¿Por qué dices que es el tuyo?|どこでわかる？|凭什么说？
Meiner hat innen eine Tasche.|Mine has an inside pocket.|Une poche intérieure.|Una tasca interna.|Tiene bolsillo interior.|内ポケットがある。|里面有个兜。
Und fünf Mark drin?|With five marks in it?|Avec cinq marks ?|Con cinque marchi?|¿Con cinco marcos?|五マルク入り？|还有五马克？
Jetzt weiß ich’s genau.|Now I’m sure.|Maintenant plus de doute.|Ora è certo.|Ya no hay duda.|これで確実。|这下确定了。
Wir teilen uns den Finderlohn.|We’ll split the reward.|On partage la récompense.|Dividiamo la ricompensa.|Compartimos la recompensa.|お礼は山分けね。|酬金平分。
`)

shopScene('parcelString',`
Sammelst du den Bindfaden?|Saving that string?|Tu gardes la ficelle ?|Tieni lo spago?|¿Guardas el cordel?|ひもを集めてるの？|攒细绳干吗？
Für einen Drachen.|For a kite.|Pour un cerf-volant.|Per un aquilone.|Para una cometa.|たこを揚げる。|放风筝。
Wie hoch soll der steigen?|How high should it go?|Il doit monter à quelle hauteur ?|Quanto deve salire?|¿Hasta dónde subirá?|どこまで高く？|要飞多高？
Bis mein Sohn aufhört, mehr zu verlangen.|Until my son stops asking for more.|Jusqu’à ce que mon fils dise assez.|Finché mio figlio dice basta.|Hasta que mi hijo diga basta.|息子がもっとって言わなくなるまで。|飞到儿子不喊再高点为止。
`)

shopScene('quietBook',`
Was liest du da Schönes?|What are you reading?|Tu lis quoi de beau ?|Che leggi di bello?|¿Qué lees por ahí?|何を読んでるの？|读什么好书？
Einen Krimi.|A mystery.|Un polar.|Un giallo.|Una novela negra.|推理小説。|侦探小说。
Weißt du schon, wer es war?|Know who did it yet?|Tu connais le coupable ?|Sai già chi è stato?|¿Ya sabes quién fue?|もう犯人はわかった？|知道凶手了吗？
Der Mensch, der hinten den Namen unterstrichen hat.|The person who underlined the name at the back.|La personne qui a souligné le nom à la fin.|Chi ha sottolineato il nome in fondo.|Quien subrayó el nombre al final.|最後のページで名前に線を引いた人。|就是在最后一页给名字画线的人。
`)

shopScene('pickle',`
Tausche Gurke gegen Apfel.|Pickle for an apple?|Cornichon contre pomme ?|Cetriolo per una mela?|¿Pepinillo por manzana?|ピクルスとりんごを交換？|黄瓜换苹果？
Eine ganze Gurke?|A whole pickle?|Un cornichon entier ?|Un cetriolo intero?|¿Un pepinillo entero?|一本丸ごと？|整根黄瓜？
Zwei Hälften.|Two halves.|Deux moitiés.|Due metà.|Dos mitades.|半分が二つ。|两个半根。
Mit Bissspuren?|With bite marks?|Avec des marques de dents ?|Con segni di denti?|¿Con mordiscos?|歯形付き？|还有牙印？
Dann leg ich noch eine halbe drauf.|I’ll add another half.|Je rajoute une moitié.|Aggiungo un’altra metà.|Añado otra mitad.|もう半分つける。|再加半根。
Abgemacht.|Deal.|Marché conclu.|Affare fatto.|Trato hecho.|成立。|成交。
`)

shopScene('firstDay',`
Wie lange dauert es, bis man hier alle kennt?|How long till I know everyone?|Combien de temps pour connaître tout le monde ?|Quanto ci vuole per conoscere tutti?|¿Cuánto se tarda en conocer a todos?|全員覚えるまでどれくらい？|多久能认全大家？
Die Namen oder die Stimmen?|Names or voices?|Noms ou voix ?|Nomi o voci?|¿Nombres o voces?|名前？声？|名字还是声音？
Beides wär gut.|Both would be nice.|Les deux seraient bien.|Entrambi sarebbe bello.|Ambos estaría bien.|両方だと助かる。|都想记住。
Stimmen einen Tag. Namen frag ich heute noch.|Voices a day. I still ask names.|Les voix, un jour. Les noms, je demande encore.|Le voci un giorno. I nomi li chiedo ancora.|Las voces un día. Los nombres aún los pregunto.|声は一日。名前は今も聞く。|声音一天。名字我现在还在问。
`)

shopScene('wrongName',`
Ich sag immer noch Sie.|I still call everyone by their last name.|Je vouvoie encore tout le monde.|Do ancora del Lei a tutti.|A todos les digo usted.|まだ皆さんに敬語で。|我还是管大家叫您。
Das legt sich.|You’ll stop.|Ça passera.|Passerà.|Ya se te pasará.|そのうち慣れる。|慢慢就改了。
Wann war das bei dir?|When did you?|Et toi, ça t’est passé quand ?|E a te quando è passato?|¿Cuándo se te pasó a ti?|いつ慣れたの？|你什么时候改的？
Als mir der Meister auf den Fuß trat.|When the foreman trod on my foot.|Quand le chef m’a marché sur le pied.|Quando il capo mi ha pestato il piede.|Cuando el encargado me pisó.|職長に足を踏まれた時。|工长踩我脚时。
Was hast du gesagt?|What did you call him?|Tu lui as dit quoi ?|Che gli hai detto?|¿Qué le dijiste?|何て言ったの？|你怎么叫他的？
Das heben wir uns für später auf.|We’ll save that for later.|On verra ça plus tard.|Questo lo teniamo per dopo.|Eso lo dejamos para luego.|それはまた今度。|以后再说。
`)

shopScene('coatHook',`
Ist der Haken noch frei?|Is this hook free?|Ce crochet est libre ?|È libero il gancio?|¿Está libre la percha?|このフック空いてる？|这挂钩空着吗？
Ja, der wurde nie benutzt.|Yes, it’s never been used.|Oui, il n’a jamais servi.|Sì, mai usato.|Sí, nunca se usó.|うん、未使用だよ。|对，没人用过。
Soll ich das Schild „frei“ abmachen?|Remove the vacant tag?|J’enlève la fiche « libre » ?|Tolgo il cartello «libero»?|¿Quito el letrero de libre?|「空き」の札を取ろうか？|去掉空位牌吗？
Dreh es um. Hinten ist Platz für dich.|Turn it over. Room for you on the back.|Retourne-la. Il reste le dos pour toi.|Girala. Dietro c’è spazio per te.|Dale la vuelta. Detrás cabes tú.|裏返して。君の分は裏に。|翻过来。背面留给你。
`)

shopScene('lunchBell',`
Woran merk ich, dass Pause ist?|How do I know it’s break time?|Je reconnais la pause comment ?|Come capisco che è pausa?|¿Cómo sé cuándo es el descanso?|休憩はどう見分けるの？|怎么知道该休息了？
Alle hören gleichzeitig auf zu fragen.|Everyone stops asking at once.|Tout le monde cesse de poser des questions.|Smettono tutti di fare domande.|Todos dejan de preguntar a la vez.|一斉に質問が止む。|大家同时不再提问。
Und wenn ich noch eine Frage hab?|What if I’ve another question?|Et si j’en ai encore une ?|E se ne ho un’altra?|¿Y si tengo otra pregunta?|まだ質問があったら？|我还有个问题呢？
Dann setz dich zu mir.|Come sit with me.|Viens t’asseoir avec moi.|Siediti con me.|Siéntate conmigo.|隣に座って。|来坐我旁边。
`)

shopScene('chessMove',`
Dein König steht noch im Schach.|Your king’s still in check.|Ton roi est toujours en échec.|Il tuo re è ancora sotto scacco.|Tu rey sigue en jaque.|まだ王手だよ。|你的王还被将着。
Seit vorgestern?|Since the day before yesterday?|Depuis avant-hier ?|Dall’altro ieri?|¿Desde anteayer?|一昨日から？|从前天？
Seit deiner letzten Pause.|Since your last break.|Depuis ta dernière pause.|Dall’ultima pausa.|Desde tu último descanso.|前の休憩から。|从上次休息起。
Dann hatte er Zeit zum Nachdenken.|Time to think then.|Il a eu le temps de réfléchir.|Ha avuto tempo di riflettere.|Ha tenido tiempo de pensar.|考える時間はあった。|有时间想了。
Was tut er?|What’ll he do?|Il fait quoi ?|Che fa?|¿Qué hará?|王様はどうする？|他打算怎么办？
Abdanken.|Abdicate.|Il abdique.|Abdica.|Abdicar.|退位する。|退位。
`)

shopScene('radioPlay',`
Hast du das Hörspiel zu Ende gehört?|Hear the end of the radio play?|Tu as entendu la fin du feuilleton ?|Hai sentito la fine del radiodramma?|¿Oíste el final de la radionovela?|ラジオ劇、最後まで聞いた？|广播剧听完了吗？
Der Gärtner war’s.|The gardener did it.|C’était le jardinier.|È stato il giardiniere.|Fue el jardinero.|犯人は庭師。|园丁干的。
Den gab’s doch gar nicht.|There was no gardener.|Il n’y en avait pas.|Non c’era nessun giardiniere.|No había jardinero.|庭師なんていないよ。|里面哪有园丁？
Dann hab ich den falschen Sender erwischt.|I had the wrong station.|J’ai dû me tromper de station.|Ho sbagliato stazione.|Me equivoqué de emisora.|局を間違えた。|我调错台了。
`)

shopScene('spareTicket',`
Die zweite Karte ist noch da.|Still got the second ticket.|J’ai encore le deuxième billet.|Ho ancora il secondo biglietto.|Aún tengo la segunda entrada.|二枚目、まだあるよ。|第二张票还在。
Fürs Konzert?|For the concert?|Du concert ?|Per il concerto?|¿Para el concierto?|演奏会の？|音乐会的？
Du wolltest doch mit.|You wanted to come.|Tu voulais venir.|Volevi venire.|Querías venir.|行きたいって。|你说想去。
Ich kann erst nach der Schicht.|Only after my shift.|Après le travail seulement.|Posso solo dopo il turno.|Solo puedo tras el turno.|勤務後なら。|下班后才行。
Das Konzert auch.|Same for the concert.|Le concert aussi.|Anche il concerto.|El concierto también.|演奏会もその後。|音乐会也得等下班。
Dann heb sie mir auf.|Save it for me.|Garde-le-moi.|Tienimelo.|Guárdamela.|取っておいて。|给我留着。
`)

shopScene('musicLesson',`
Übst du noch Akkordeon?|Still practising accordion?|Tu travailles toujours l’accordéon ?|Studi ancora la fisarmonica?|¿Sigues con el acordeón?|アコーディオン続けてる？|还练手风琴吗？
Jeden Abend zehn Minuten.|Ten minutes every evening.|Dix minutes chaque soir.|Dieci minuti ogni sera.|Diez minutos cada tarde.|毎晩十分。|每晚十分钟。
Hört man schon Fortschritte?|Any audible progress?|On entend les progrès ?|Si sentono i progressi?|¿Se notan los avances?|上達した？|有进步吗？
Der Nachbar bleibt jetzt bis zum Ende.|Next door stays till the end now.|Le voisin reste jusqu’au bout.|Il vicino resta fino alla fine.|El vecino ya se queda hasta el final.|隣の人が最後までいるよ。|邻居肯听到最后了。
`)

shopScene('pictureFrame',`
Das Foto von uns beiden ist fertig.|Our photo’s ready.|Notre photo est prête.|La nostra foto è pronta.|Nuestra foto está lista.|二人の写真できた。|咱俩照片洗好了。
Hast du es gerahmt?|Did you frame it?|Tu l’as encadrée ?|L’hai incorniciata?|¿La enmarcaste?|額に入れた？|装框了？
Meine Mutter hat’s eingerahmt.|My mother did.|Ma mère l’a fait.|L’ha fatto mia madre.|Lo hizo mi madre.|母がね。|我妈装的。
Kennt sie mich denn?|Does she know me?|Elle me connaît ?|Mi conosce?|¿Me conoce?|私を知ってるの？|她认识我？
Vom Erzählen.|From my stories.|Par mes histoires.|Dai miei racconti.|Por lo que le cuento.|いつも話すから。|常听我提你。
Dann muss ich mal richtig Guten Tag sagen.|I should come and say hello properly.|Je viendrai lui dire bonjour pour de vrai.|Allora passerò a salutarla di persona.|Iré a saludarla en persona.|ちゃんと挨拶に行こう。|那我得亲自去问声好。
`)

shopScene('borrowedCup',`
Deine Tasse hab ich immer noch.|I still have your cup.|J’ai encore ta tasse.|Ho ancora la tua tazza.|Sigo teniendo tu taza.|君のカップまだ持ってる。|你的杯子还在我这。
Die blaue mit dem Sprung?|Blue one with the crack?|La bleue fêlée ?|Quella blu crepata?|¿La azul agrietada?|ひびの入った青いの？|裂了的蓝杯子？
Ich bring sie morgen mit.|I’ll bring it tomorrow.|Je la rapporte demain.|La riporto domani.|La traigo mañana.|明日返す。|明天带来。
Behalt sie. Der Sprung passt zu meiner Untertasse.|Keep it. The crack matches my saucer.|Garde-la. La fêlure va avec ma soucoupe.|Tienila. La crepa si abbina al mio piattino.|Quédatela. La grieta combina con mi plato.|持ってて。ひびが私の受け皿とお揃い。|留着吧。裂纹跟我的小碟正配。
`)

shopScene('hardDay',`
Ich mag heute nichts erzählen.|I don’t feel like talking today.|Pas envie de parler aujourd’hui.|Oggi non ho voglia di parlare.|Hoy no me apetece hablar.|今日は話したくない。|今天不想说话。
Soll ich gehen?|Should I go?|Je m’en vais ?|Me ne vado?|¿Me voy?|行こうか？|要我走吗？
Bleib ruhig da.|Stay, please.|Reste un peu.|Resta pure.|Quédate, por favor.|いてほしい。|留下吧。
Dann machen wir einfach Pause.|We’ll just take our break.|On fait juste une pause.|Facciamo solo pausa.|Descansemos sin más.|じゃ一緒に休もう。|那就一起歇着。
`)

shopScene('halfBread',`
Ich hab das Essen vergessen.|I forgot my lunch.|J’ai oublié mon repas.|Ho dimenticato il pranzo.|Olvidé la comida.|お昼を忘れた。|忘带饭了。
Hier ist eine Hälfte.|Have half of mine.|Tiens, la moitié.|Tieni metà del mio.|Toma la mitad.|半分あげる。|分你一半。
Du hast doch selber wenig.|You hardly have any.|Tu en as déjà si peu.|Hai già poco.|Apenas tienes.|君の分も少ないのに。|你自己也没多少。
Jetzt haben beide gleich viel.|Now we’ve got the same.|Maintenant on a autant.|Adesso abbiamo lo stesso.|Ahora tenemos lo mismo.|これでお互い同じ。|现在一样多了。
`)

shopScene('emptyChair',`
Zu Hause frag ich mich, warum ich noch hier bin.|At home I wonder why I still work here.|Chez moi je me demande pourquoi je reste ici.|A casa mi chiedo perché resto qui.|En casa me pregunto por qué sigo aquí.|家で、なぜここで働くのか考える。|回家总想为什么还留在这儿。
Findest du eine Antwort?|Any answers?|Une réponse ?|Trovi una risposta?|¿Alguna respuesta?|答えは出た？|有答案吗？
Heute hast du mir den Platz freigehalten.|You saved my place today.|Tu m’as gardé ma place aujourd’hui.|Oggi mi hai tenuto il posto.|Hoy me guardaste el sitio.|今日は君が場所を取ってくれた。|今天你给我留了位置。
Das tu ich morgen auch.|I will tomorrow too.|Demain aussi.|Anche domani.|Mañana también.|明日も取るよ。|明天也留。
`)

shopScene('braveFace',`
Wenn der Chef fragt, sag ich wieder „gut“.|If the boss asks, I’ll say “fine” again.|Au patron je dirai encore que ça va.|Al capo dirò ancora che va bene.|Al jefe le volveré a decir que bien.|社長にはまた順調ですって言う。|老板要是问起来，我还是说“挺好”。
Und wenn ich nachfrage?|What if I ask how you really are?|Et si je te demande comment tu vas vraiment ?|E se ti chiedo come stai davvero?|¿Y si te pregunto cómo estás de verdad?|私が聞いたら？|我问呢？
Setz dich. Das dauert.|Sit down. It’s a long story.|Assieds-toi. Ça va être long.|Siediti. Ci vuole tempo.|Siéntate. Va para largo.|座って。長くなる。|坐下吧。说来话长。
Ich höre zu.|I’m listening.|Je t’écoute.|Ti ascolto.|Te escucho.|聞くよ。|我听着。
`)

shopScene('newTune',`
Woher kennst du das Lied?|How do you know that song?|Tu connais cette chanson d’où ?|Dove hai sentito la canzone?|¿De dónde conoces la canción?|その歌、どこで覚えた？|这歌哪儿学的？
Du summst es seit Montag.|You’ve hummed it since Monday.|Tu la fredonnes depuis lundi.|La canticchi da lunedì.|La tarareas desde el lunes.|月曜から君が口ずさんでる。|从周一你就一直哼。
Ich kenne nur die erste Zeile.|I only know one line.|Je ne connais qu’une ligne.|So solo il primo verso.|Solo sé la primera frase.|一行目しか知らない。|我只会第一句。
Die zweite hab ich schon erfunden.|I’ve made up the second.|J’ai inventé la suivante.|Ho inventato il secondo.|Me inventé la segunda.|二行目は作ったよ。|第二句我编好了。
`)

shopScene('picnic',`
Sonntag an den Kanal?|Canal on Sunday?|Dimanche au canal ?|Domenica al canale?|¿El domingo al canal?|日曜は運河へ？|周日去运河边？
Ich bring den Kuchen.|I’ll bring cake.|J’apporte le gâteau.|Porto la torta.|Llevo tarta.|ケーキ持ってくよ。|我带蛋糕。
Wer bringt die Decke?|Who’s bringing the blanket?|Qui apporte la couverture ?|Chi porta la coperta?|¿Quién lleva la manta?|敷物は誰が？|谁带垫子？
Die Leute, die nichts backen können.|Those who can’t bake.|Ceux qui ne savent pas cuire.|Chi non sa fare torte.|Quien no sepa hacer tartas.|お菓子作りが苦手な人。|不会烤蛋糕的人。
Also ich.|Me, then.|Donc moi.|Quindi io.|Yo entonces.|つまり私。|那就是我。
Deinen Kuchen essen wir trotzdem gern.|We love your cake anyway.|On aime quand même tes gâteaux.|Le tue torte ci piacciono lo stesso.|Tus tartas nos gustan igual.|それでも君のケーキは好きだよ。|我们还是爱吃你的蛋糕。
`)

shopScene('cookBook',`
Ich hab dein Rezept probiert.|I tried your recipe.|J’ai essayé ta recette.|Ho provato la tua ricetta.|Probé tu receta.|君のレシピ、試した。|试了你的菜谱。
Hat’s geklappt?|Did it work?|Réussie ?|È riuscita?|¿Salió bien?|うまくいった？|成功了吗？
Der Topf war am Ende leer.|The pot was empty at the end.|La marmite était vide à la fin.|Alla fine pentola vuota.|Al final la olla quedó vacía.|最後に鍋が空っぽ。|最后锅都空了。
Dann war’s richtig.|Then it worked.|Alors c’est réussi.|Quindi sì.|Entonces sí.|なら成功だね。|那就成了。
`)

shopScene('halfway',`
Heute lächelst du schon am Tor.|You’re smiling at the gate today.|Tu souris dès le portail aujourd’hui.|Oggi sorridi già al cancello.|Hoy sonríes ya en la entrada.|今日は門でもう笑ってたね。|今天到门口就笑了。
Ich hab dich kommen sehen.|I saw you coming.|Je te voyais arriver.|Ti vedevo arrivare.|Te vi llegar.|君が来るのが見えたから。|看见你来了。
Was ist daran so lustig?|What’s so funny?|Qu’est-ce qui est drôle ?|Che c’è da ridere?|¿Qué tiene de gracioso?|何がおかしいの？|有什么好笑的？
Du lächelst schon an der Ecke.|You start smiling at the corner.|Toi, tu souris dès le coin.|Tu sorridi già all’angolo.|Tú sonríes desde la esquina.|君は角から笑ってた。|你从拐角就开始笑了。
`)

shopScene('secretPlan',`
Ich hab meiner Schwester von der Arbeit hier vorgeschwärmt.|I’ve been singing this place’s praises to my sister.|J’ai vanté cet atelier à ma sœur.|Ho parlato benissimo di questa fabbrica a mia sorella.|Le he hablado maravillas de la fábrica a mi hermana.|姉にここの仕事がいかにいいか話したんだ。|我在姐姐面前把厂里这份活夸了个遍。
Weiß sie von unseren Pausen?|Does she know about our breaks?|Elle sait pour nos pauses ?|Sa delle pause?|¿Sabe lo de las pausas?|休憩の話もしたの？|她知道咱们的休息时间吗？
Die waren der Grund.|That was the selling point.|C’était mon meilleur argument.|Era l’argomento migliore.|Era mi mejor argumento.|それが決め手。|那可是我夸得最起劲的地方。
Und die Arbeit?|And the work?|Et le travail ?|E il lavoro?|¿Y el trabajo?|仕事は？|工作呢？
Hab ich auch erwähnt.|I mentioned it.|J’en ai parlé aussi.|L’ho menzionato.|También lo mencioné.|一応話したよ。|也提了一句。
Kleingedruckt?|In small print?|En petits caractères ?|In piccolo?|¿En letra pequeña?|小さい字で？|小字写的？
`)

shopScene('keepsake',`
Darf ich das Gruppenbild mitnehmen?|May I take that group photo?|Je peux prendre la photo de groupe ?|Posso prendere la foto di gruppo?|¿Puedo llevarme la foto de grupo?|集合写真借りていい？|能拿走合影吗？
Es hängt doch nur einmal da.|It’s the only one.|Il n’y en a qu’une.|Ne abbiamo solo una.|Solo hay una.|一枚しかないよ。|就这一张。
Für den Fotografen. Zum Abziehen.|To the photographer. For copies.|Chez le photographe. Pour des copies.|La porto dal fotografo per le copie.|Al fotógrafo. Para hacer copias.|写真屋で焼き増すよ。|拿去照相馆加印。
Dann bestell mir eins mit.|Order one for me too.|Commandes-en une pour moi.|Ordinane una anche per me.|Pídeme una también.|私の分もお願い。|替我也洗一张。
`)

shopScene('rentBook',`
Mein Vermieter hat für uns gerechnet.|My landlord did the sums.|Mon propriétaire a fait le calcul.|Il padrone di casa ha fatto i conti.|Mi casero hizo las cuentas.|大家が計算してくれた。|房东帮我们算了账。
Auch den Lohn?|Pay too?|Du salaire aussi ?|Anche la paga?|¿También del sueldo?|給料も？|工资也算了？
Nein, nur seinen Teil.|No, just his share.|Non, juste sa part.|No, solo la sua parte.|No, solo su parte.|自分の取り分だけ。|只算他那份。
Und unser Teil?|What about ours?|Et la nôtre ?|E la nostra?|¿Y la nuestra?|こっちの分は？|我们的呢？
Das ist der Platz am Rand.|That’s the margin here.|C’est la marge ici.|È questo margine qui.|Es este margen de aquí.|この余白。|这里的页边。
Da passt kein Frühstück drauf.|Not enough room for breakfast.|Pas de place pour le petit déjeuner.|Non ci sta la colazione.|No cabe el desayuno.|朝食も入らない。|连早餐都放不下。
`)

shopScene('cheeseScale',`
Der Käse ist dünner geworden.|Cheese got thinner.|Le fromage est plus fin.|Il formaggio è più sottile.|El queso es más fino.|チーズが薄くなった。|奶酪薄了。
Beim selben Händler?|Same shop?|Même boutique ?|Stesso negozio?|¿Misma tienda?|同じ店で？|同一家店？
Beim kleineren Lohn.|Smaller pay packet.|Paye plus légère.|Paga più piccola.|Sueldo menor.|給料が軽くて。|工资少了。
Nimm eine Scheibe von mir.|Have a slice of mine.|Prends une de mes tranches.|Prendi una fetta da me.|Toma una loncha mía.|私のを一枚どうぞ。|分你一片。
`)

shopScene('shoeShop',`
Unsere Löhne reichen für einen Schuh.|Our wages buy one shoe.|La paye suffit pour une chaussure.|La paga basta per una scarpa.|La paga alcanza para un zapato.|今の給料だと靴が片方。|工资够买一只鞋。
Den linken?|Left one?|La gauche ?|La sinistra?|¿El izquierdo?|左足？|左脚的？
Den rechten kauf ich nächsten Monat.|I’ll buy the right next month.|La droite le mois prochain.|La destra il mese prossimo.|El derecho el mes que viene.|右は来月買うよ。|右脚的下月买。
So lange geh ich neben dir.|I’ll walk beside you till then.|Je marcherai à côté de toi en attendant.|Intanto cammino con te.|Hasta entonces camino contigo.|それまで隣を歩くよ。|那我先陪你走。
`)

shopScene('payWindow',`
Am Lohnfenster hängt ein Schild.|There’s a sign at payroll.|Un écriteau à la paie.|Un cartello alle paghe.|Hay un letrero en nóminas.|給与窓口に貼り紙が。|工资窗口有牌子。
„Bitte passend“?|“Exact change”?|« Faire l’appoint » ?|«Soldi contati»?|¿«Importe exacto»?|「お釣りなし」？|“请备零钱”？
„Reklamationen sofort“.|“Report errors immediately.”|« Réclamations immédiates ».|«Reclami immediati».|«Reclame al momento».|「苦情はすぐに」。|“有意见当场提”。
Und hast du reklamiert?|Did you complain?|Tu as réclamé ?|Hai reclamato?|¿Reclamaste?|言った？|你提了？
Ja. Die Summe stimmt.|Yes. The sum’s right.|Oui. Le compte est bon.|Sì. Il conto torna.|Sí. La suma es correcta.|うん。計算は合ってるって。|提了。账算得没错。
Genau das ist die Reklamation.|That’s the complaint.|C’est bien ça le problème.|È proprio questo il reclamo.|Esa es la queja.|それが苦情だよ。|这就是意见。
`)

shopScene('tramTicket',`
Warum kommst du jetzt zu Fuß?|Why walk in now?|Pourquoi venir à pied ?|Perché vieni a piedi?|¿Por qué vienes andando?|歩いて来るようになったね。|怎么改走路了？
Mein Fahrgeld steckt in der Miete.|My fare goes on rent.|Le billet passe dans le loyer.|Il biglietto finisce nell’affitto.|El billete se va en alquiler.|運賃は家賃に消える。|车钱交房租了。
Ich hab eine Wochenkarte.|I’ve got a weekly pass.|J’ai un abonnement.|Ho la tessera settimanale.|Tengo abono semanal.|一週間の定期があるよ。|我有周票。
Gilt die auch für zwei?|Good for two?|Valable pour deux ?|Vale per due?|¿Sirve para dos?|二人使える？|能用两个人？
Nein. Ich geh mit dir.|No. I’ll walk with you.|Non. Je marcherai avec toi.|No. Vengo a piedi con te.|No. Caminaré contigo.|ううん。一緒に歩く。|不能。我陪你走。
Dann bleibt sie nächste Woche liegen.|Leave it home next week.|Laisse-le à la maison la semaine prochaine.|Lasciala a casa la settimana prossima.|Déjalo en casa la semana que viene.|来週は家に置いといて。|下周就别带票了。
`)

shopScene('pianoLesson',`
Der Zuschlag reicht für Klavierstunden.|Extra pay covers piano lessons.|Le supplément paie les cours de piano.|Il supplemento paga le lezioni di piano.|El plus cubre clases de piano.|上乗せ分でピアノの月謝が払える。|多发的够上钢琴课了。
Spielst du selber?|Do you play?|Tu joues toi-même ?|Suoni tu?|¿Tocas tú?|自分で弾く？|你弹吗？
Meine Tochter.|My daughter does.|Ma fille.|Mia figlia.|Mi hija.|娘がね。|我女儿。
Dann kriegst du Musik fürs Geld.|Music for your money.|De la musique pour ton argent.|Musica per i tuoi soldi.|Música a cambio de dinero.|お金が音楽になるね。|花钱就有音乐听了。
`)

shopScene('redEnvelope',`
Meine Mutter hat den Lohnzettel aufgehoben.|Mum kept my pay slip.|Maman a gardé ma fiche de paie.|Mamma ha tenuto la busta paga.|Mamá guardó mi nómina.|母が給与明細を取っておいた。|妈妈留着我的工资条。
Wegen dem Plus?|Because of the raise?|Pour la hausse ?|Per l’aumento?|¿Por la subida?|昇給したから？|因为涨薪？
Ja. Früher hatte sie viel weniger.|Yes. She made much less once.|Oui. Elle gagnait bien moins avant.|Sì. Una volta guadagnava molto meno.|Sí. Antes ganaba mucho menos.|昔はもっと給料が少なかった。|嗯，她以前挣得少多了。
Verrat ihr bloß die Preise von heute nicht.|Don’t tell her today’s prices.|Ne lui dis pas les prix actuels.|Non dirle i prezzi di oggi.|No le cuentes los precios de hoy.|今の物価は内緒だね。|别告诉她现在的物价。
`)

shopScene('savingsBox',`
Im Sparschwein klappert es wieder.|Piggy bank’s rattling again.|La tirelire fait du bruit.|Il salvadanaio tintinna di nuovo.|La hucha vuelve a sonar.|貯金箱がまた鳴った。|存钱罐又响了。
Mehr Lohn, mehr Münzen.|Higher pay, more coins.|Plus de paye, plus de pièces.|Più paga, più monete.|Más paga, más monedas.|給料も小銭も増えた。|工资高了，硬币多了。
Ich hab die erste einzeln eingeworfen.|I put the first in separately.|J’ai mis la première à part.|Ho messo la prima da sola.|Eché la primera sola.|一枚目は別に入れたよ。|第一枚单独投的。
Damit du’s länger hörst?|To hear it longer?|Pour mieux en profiter ?|Per sentirla più a lungo?|¿Para oírla más rato?|音を長く聞くため？|为了多听一会儿？
`)

shopScene('cinema',`
Mit dem neuen Lohn gehen wir ins Kino.|With this pay we’re going to the cinema.|Avec cette paye, on va au cinéma.|Con questa paga andiamo al cinema.|Con este sueldo vamos al cine.|今の給料なら映画に行ける。|这工资够看电影了。
Welcher Film läuft?|What’s showing?|Quel film passe ?|Che film danno?|¿Qué ponen?|何を上映中？|放什么片？
Egal. Zwei Stunden mit meiner Frau.|Doesn’t matter. Two hours with my wife.|Peu importe. Deux heures avec ma femme.|Non importa. Due ore con mia moglie.|Da igual. Dos horas con mi mujer.|何でもいい。妻と二時間。|无所谓。能跟太太待两小时。
Dann nehmt die hintere Reihe.|Take the back row.|Prenez le dernier rang.|Ultima fila allora.|Coged la última fila.|最後列を取ろう。|那就坐最后一排。
`)

shopScene('roundSum',`
Mein Lohn ist auf den Pfennig genau.|Pay’s exact to the penny.|La paie est juste au centime.|Paga precisa al centesimo.|La paga cuadra al céntimo.|給料は一銭までぴったり。|工资精确到一分。
Ist das gut?|Is that good?|C’est bien ?|È un bene?|¿Eso es bueno?|いいこと？|好事吗？
Es passt kein Pfennig mehr dazwischen.|No room for another penny.|Pas de place pour un centime de plus.|Non ci sta un centesimo in più.|No cabe un céntimo más.|一銭も入る余地なし。|一分都添不下。
Dann reden wir über ganze Mark.|Let’s talk whole marks.|Parlons en marks entiers.|Parliamo di marchi interi.|Hablemos de marcos enteros.|マルク単位で交渉しよう。|那咱们谈整马克。
`)

shopScene('passbook',`
Ich lege jeden Monat was zurück.|I put something away every month.|Je mets de côté tous les mois.|Metto da parte qualcosa ogni mese.|Guardo algo cada mes.|毎月何か残してる。|每月都存点。
Wie viel denn?|How much do you save?|Combien de côté ?|Quanto metti via?|¿Cuánto guardas?|毎月いくら？|存多少？
Den Lohnzettel.|The payslip.|La fiche de paie.|Il cedolino.|La nómina.|給与明細を。|工资条。
Für die nächste Verhandlung?|For the next negotiation?|Pour les prochaines négociations ?|Per la prossima trattativa?|¿Para la próxima negociación?|次の交渉用？|留着下次谈判？
`)

shopScene('coins',`
Wer rundet unsere Löhne?|Who rounds our pay?|Qui arrondit nos salaires ?|Chi arrotonda le paghe?|¿Quién redondea las pagas?|給料の端数は誰が処理？|谁给工资取整？
Das Büro.|The office.|Le bureau.|L’ufficio.|La oficina.|事務所だよ。|办公室。
Auf oder ab?|Up or down?|Vers le haut ou le bas ?|Per eccesso o difetto?|¿Hacia arriba o abajo?|切り上げ？切り捨て？|往上还是往下？
Das frag ich lieber vor dem Unterschreiben.|I’ll ask before I sign.|Je demande avant de signer.|Lo chiedo prima di firmare.|Preguntaré antes de firmar.|署名する前に聞こう。|签字前我先问问。
`)

shopScene('noticePin',`
Meine Bitte ist erledigt.|They dealt with my request.|Ma demande est réglée.|Hanno risolto la mia richiesta.|Atendieron mi petición.|頼んだこと、解決したよ。|我提的事解决了。
Dann kann der Zettel weg.|Take the note down then.|Tu peux retirer la note.|Puoi staccare il foglio.|Quita la nota entonces.|メモは外せるね。|那把纸条摘了吧。
Ich lass ihn noch hängen.|I’ll leave it up.|Je la laisse affichée.|Lo lascio ancora.|La dejaré puesta.|まだ貼っておく。|再贴几天。
Warum denn noch?|Why leave it up?|Pourquoi le laisser ?|Per che cosa?|¿Para qué más?|何のために？|还贴干吗？
Ich schreib das Datum dazu.|I’ll put the date on it.|J’ajoute la date.|Aggiungo la data.|Añadiré la fecha.|日付を書くよ。|我添个日期。
Damit man sieht, dass Fragen was bringt.|So they see it pays to ask.|Pour montrer que demander sert.|Così si vede che chiedere serve.|Así se ve que sirve pedir.|頼む意味があると伝わるね。|让大家看到提意见管用。
`)

shopScene('answeredNote',`
Ich muss was zurücknehmen.|I owe someone a retraction.|Je retire quelque chose.|Devo rimangiarmi una cosa.|Tengo que retirar algo.|撤回しないと。|我得收回一句话。
Deinen Vorschlag?|Your suggestion?|Ta proposition ?|La proposta?|¿Tu propuesta?|提案を？|你的建议？
Den Spruch, dass oben keiner zuhört.|My crack about nobody upstairs listening.|Ma blague sur les sourds de la direction.|La battuta che sopra non ascoltano.|Lo de que arriba nadie escucha.|上は聞く耳がないって言葉。|说楼上没人肯听那句。
Den nehm ich auch zurück.|I take it back too.|Moi aussi je la retire.|La ritiro anch’io.|Yo también lo retiro.|私も撤回だ。|我也收回。
`)

shopScene('noSignature',`
Die Sache von neulich läuft jetzt.|That problem’s sorted now.|Ça marche maintenant.|Quella faccenda ora va.|Lo del otro día ya funciona.|例の件、うまくいってる。|上回那事办妥了。
Hat der Chef was gesagt?|Did the boss say anything?|Le patron a dit quelque chose ?|Il capo ha detto qualcosa?|¿Dijo algo el jefe?|社長は何か言った？|老板说什么了？
Kein Wort. Hat’s einfach geändert.|Not a word. Just fixed it.|Pas un mot. Il a réglé ça.|Nemmeno una parola. L’ha sistemata.|Ni una palabra. Lo arregló.|一言も。直してくれた。|一句没说。直接改了。
So gefällt mir die Ansprache.|My kind of speech.|J’aime ce genre de discours.|Mi piace questo discorso.|Ese discurso sí me gusta.|いい演説だね。|这种讲话我喜欢。
`)

shopScene('carbonCopy',`
Beim nächsten Mal nehme ich Durchschlagpapier.|Next time I’ll use carbon paper.|La prochaine fois, papier carbone.|Prossima volta carta carbone.|La próxima vez usaré papel carbón.|次はカーボン紙を使う。|下次我要用复写纸。
Die erste Bitte ist weg?|First request gone?|La demande a disparu ?|Richiesta sparita?|¿Se perdió la primera petición?|頼みが消えた？|头一份意见丢了？
Sie ist noch da. Das Problem auch.|Still there. So’s the problem.|Elle est là. Le problème aussi.|È ancora lì. Anche il problema.|Ahí sigue. Y el problema también.|残ってる。問題も。|还在。问题也在。
Dann bring ich meinen Stift mit.|I’ll bring my pen then.|J’apporte mon stylo.|Porto la penna allora.|Llevaré mi bolígrafo.|じゃペンを持ってくる。|那我带笔来。
`)

shopScene('thirdMonth',`
Drei Monate seit meiner Frage.|Three months since I asked.|Trois mois depuis ma question.|Tre mesi dalla mia domanda.|Tres meses desde que pregunté.|質問して三か月。|提问三个月了。
Wer zählt denn mit?|Who’s counting?|Qui compte ?|Chi li conta?|¿Quién los cuenta?|誰が数えてる？|谁在数？
Ich.|I am.|Moi.|Io.|Yo.|私だよ。|我。
Sonst niemand?|Nobody else?|Personne d’autre ?|Nessun altro?|¿Nadie más?|ほかに誰もいないの？|没别人？
Das Problem hat inzwischen Geburtstag.|The problem’s having a birthday.|Le problème fête son anniversaire.|Il problema festeggia il compleanno.|El problema ya celebra su cumpleaños.|問題が誕生日を迎えそう。|问题都要过生日了。
Ich geh diesmal mit dir hoch.|I’ll come upstairs with you this time.|Cette fois je monte avec toi.|Stavolta salgo con te.|Esta vez subo contigo.|今度は一緒に上へ行くよ。|这次我陪你上楼。
`)

shopScene('firstStep',`
Meine erste Beförderung ist eingetragen.|My first promotion’s on file.|Ma première promotion est au dossier.|La mia prima promozione è agli atti.|Mi primer ascenso consta en el expediente.|初めての昇級が記録された。|第一次晋级记进档案了。
Nach dem Lehrgang?|After the course?|Après la formation ?|Dopo il corso?|¿Tras el curso?|研修の後？|培训以后？
Mit Datum und Stufe.|Date and grade.|Date et échelon.|Data e livello.|Fecha y grado.|日付と等級入り。|日期等级都有。
Und du schaust immer noch nach?|Still checking?|Tu regardes encore ?|Controlli ancora?|¿Sigues mirando?|まだ見てるの？|还在看？
Als Kind stand hinter meinem Namen „muss üben“.|At school my name came with “needs practice”.|À l’école c’était « doit s’exercer ».|A scuola scrivevano «deve esercitarsi».|En la escuela ponían «necesita practicar».|学校では「練習が必要」って。|上学时名字后总写“还需练习”。
Hat offenbar geholfen.|Seems to have worked.|Ça a marché.|Ha funzionato.|Parece que funcionó.|練習が効いたね。|看来练习有用。
`)

shopScene('newBadge',`
Eine Stufe höher.|One grade higher.|Un échelon de plus.|Un livello in più.|Un grado más.|一段上がった。|升了一级。
Fühlt sich das anders an?|Does it feel different?|Ça change quelque chose ?|Come ci si sente?|¿Se nota distinto?|違いは感じる？|感觉不同吗？
Gestern musste ich fragen.|Yesterday I had to ask.|Hier je devais demander.|Ieri chiedevo io.|Ayer preguntaba yo.|昨日までは質問する側。|昨天我问别人。
Und heute?|What about today?|Et aujourd’hui ?|E oggi?|¿Y hoy?|今日は？|今天呢？
Heute fragen sie mich.|Today they ask me.|Aujourd’hui on me demande.|Oggi chiedono a me.|Hoy me preguntan a mí.|質問される側。|别人问我。
Das ist die schwierigere Hälfte.|That’s the harder half.|C’est la partie difficile.|La parte difficile.|Esa es la parte difícil.|そっちの方が難しいね。|这才是难的部分。
`)

shopScene('apprenticeBook',`
Willst du mein Heft vom Kurs?|Want my course notes?|Tu veux mes notes de cours ?|Vuoi i miei appunti del corso?|¿Quieres mis apuntes del curso?|研修ノート、使う？|要我的培训笔记吗？
Brauchst du’s nicht mehr?|Finished with them?|Tu n’en as plus besoin ?|Non ti servono più?|¿Ya no los necesitas?|もういいの？|你不用了？
Ich zeig dir die wichtigen Seiten.|I’ll show you the key pages.|Je te montre les pages importantes.|Ti mostro le pagine importanti.|Te enseño lo importante.|大事なページを見せる。|给你看重要的页。
Wo die Ecken umgeknickt sind?|Folded corners?|Les coins pliés ?|Gli angoli piegati?|¿Las esquinas dobladas?|角が折れた所？|折角的？
Wo daneben „falsch“ steht.|The ones marked “wrong”.|Celles marquées « faux ».|Quelle con scritto «sbagliato».|Donde pone «mal».|「不正解」ってある所。|旁边写“错”的。
Dann lerne ich die zuerst.|I’ll study those first.|Je commence par elles.|Imparo prima quelle.|Empiezo por ahí.|そこから学ぼう。|先学那些。
`)

shopScene('proudLetter',`
Ich schreibe die neue Stufe nach Hause.|I’m writing home about my new grade.|J’écris chez moi pour mon avancement.|Scrivo a casa del nuovo livello.|Escribo a casa sobre mi ascenso.|昇級を家に知らせる。|我要写信回家说晋级了。
Mit einer Postkarte?|Postcard?|Une carte postale ?|Cartolina?|¿En postal?|はがきで？|明信片？
Ja. Der Briefträger war mein Lehrer.|Yes. The postman was my teacher.|Oui. Le facteur était mon instituteur.|Sì. Il postino era il mio maestro.|Sí. El cartero fue mi maestro.|うん。配達の人は恩師だ。|嗯。邮递员是我以前的老师。
Dann schreib besonders deutlich.|Use your best handwriting.|Applique-toi bien.|Allora scrivi bene.|Entonces con buena letra.|丁寧な字でね。|那字写工整点。
`)

shopScene('motion',`
Wer stellt den Antrag bei der Gewerkschaft?|Who puts the motion to the union?|Qui présente la motion au syndicat ?|Chi presenta la mozione al sindacato?|¿Quién presenta la moción al sindicato?|組合に提案するのは誰？|谁向工会提议？
Ich dachte, wir zusammen.|I thought we both would.|Nous deux, je pensais.|Pensavo insieme.|Pensé que los dos.|二人でしょ。|咱俩一起。
Ich red nicht gern vor Leuten.|I hate public speaking.|Je déteste parler en public.|Non amo parlare in pubblico.|No me gusta hablar en público.|人前で話すのが苦手。|我怕当众讲话。
Dann lese ich vor und du hältst das Blatt.|I’ll read. You hold the page.|Je lis et tu tiens la feuille.|Leggo io e tu tieni il foglio.|Yo leo y tú sujetas la hoja.|私が読んで、君が紙を持つ。|我念，你拿纸。
`)

shopScene('quorum',`
Der Saal für die Versammlung ist zu klein.|Meeting hall’s too small.|La salle est trop petite.|Sala troppo piccola per l’assemblea.|La sala es pequeña para la asamblea.|集会所が狭い。|会场太小。
Das ist doch gut.|Good news, surely.|C’est bon signe.|Buon segno.|Buena señal.|いいことだね。|这是好事。
Wir passen nicht rein.|We don’t fit.|On ne rentre pas.|Non ci stiamo.|No cabemos.|入りきれないよ。|坐不下。
Früher reichte die Ecke hier.|We used to fit in this corner.|Avant ce coin suffisait.|Prima bastava questo angolo.|Antes bastaba este rincón.|昔はこの隅で足りた。|以前这角落就够了。
`)

shopScene('chalkVote',`
Wer hat die Striche gezählt?|Who counted the marks?|Qui a compté les traits ?|Chi ha contato i segni?|¿Quién contó las rayas?|印を数えたのは？|谁数的票？
Beide Seiten.|Both sides.|Les deux camps.|Entrambe le parti.|Ambas partes.|双方だよ。|两边都数了。
Gleiches Ergebnis?|Same result?|Même résultat ?|Stesso risultato?|¿Mismo resultado?|結果は同じ？|结果相同？
Das wäre unser erstes Abkommen.|That would be our first agreement.|Ce serait notre premier accord.|Sarebbe il primo accordo.|Sería nuestro primer acuerdo.|なら初の合意だ。|那就是第一份协议了。
`)

shopScene('minuteBook',`
Im Protokoll steht „lebhafte Aussprache“.|Minutes say “lively debate”.|Le compte rendu dit « débat animé ».|Il verbale dice «vivace dibattito».|El acta dice «debate animado».|議事録に「活発な議論」。|纪要写着“讨论热烈”。
Das klingt freundlich.|Sounds friendly.|C’est gentil.|Suona gentile.|Suena cordial.|穏やかだね。|听着挺和气。
Ich hatte „Gebrüll“ geschrieben.|I wrote “shouting”.|J’avais écrit « hurlements ».|Avevo scritto «urla».|Yo puse «gritos».|「怒鳴り合い」と書いた。|我写的“吵翻了”。
Wer hat das geändert?|Who changed it?|Qui a corrigé ?|Chi ha corretto?|¿Quién lo cambió?|誰が直した？|谁改的？
Alle einstimmig.|Unanimous vote.|Vote unanime.|Voto unanime.|Voto unánime.|全会一致。|全票通过。
Na immerhin.|That’s something.|C’est déjà ça.|Almeno quello.|Algo es algo.|それは何より。|还算有成果。
`)

shopScene('redColumn',`
Die Kasse ist rot, sagen sie.|They say we’re in the red.|On serait dans le rouge.|Dicono che siamo in rosso.|Dicen que estamos en rojo.|赤字だって。|听说账上红了。
Wie rot?|How red?|Quel rouge ?|Quanto rosso?|¿Qué rojo?|どれくらい赤い？|多红？
Bis unter den Strich.|Below the bottom line.|Jusque sous le trait.|Fin sotto la riga.|Por debajo de la raya.|線の下まで。|红到横线下面。
Dann fragen wir nach dem nächsten Zahlungseingang.|Let’s ask when the next payment comes.|Demandons quand arrive le prochain paiement.|Chiediamo quando arriva il prossimo incasso.|Preguntemos cuándo llega el próximo cobro.|次の入金日を聞こう。|问问下笔钱何时到账。
`)

shopScene('shortPencil',`
Wegen der leeren Kasse sparen wir Papier.|No cash, so we save paper.|Plus de caisse, on économise le papier.|Cassa vuota, si risparmia carta.|Sin dinero ahorramos papel.|金欠で紙を節約。|没钱了要省纸。
Wie?|How?|Comment ?|Come?|¿Cómo?|方法は？|怎么省？
Jede Rechnung nur einmal ausdrucken.|Print every invoice once.|Une impression par facture.|Una sola copia per fattura.|Una sola copia de cada factura.|請求書は一部だけ。|账单只印一份。
Die Mahnungen kommen von allein.|Reminders arrive by themselves.|Les rappels viennent tout seuls.|I solleciti arrivano da soli.|Los avisos llegan solos.|催促状は勝手に届く。|催款单自己会来。
`)

shopScene('chairCount',`
Seit dem Börsengang haben wir mehr Chefs.|More bosses since we listed.|Plus de chefs depuis la cotation.|Più capi dalla quotazione.|Hay más jefes desde que cotizamos.|上場して上司が増えた。|上市后老板多了。
Wo sitzen die alle?|Where do they all sit?|Ils sont assis où ?|Dove stanno tutti?|¿Dónde caben?|全員どこに座る？|都坐哪儿？
Im Kurszettel.|On the stock page.|À la page de la bourse.|Nella pagina di borsa.|En la página de bolsa.|株価欄。|股票行情表上。
Dann lass die Zeitung nicht liegen.|Don’t leave the paper lying around.|Ne laisse pas traîner le journal.|Non lasciare in giro il giornale.|No dejes tirado el periódico.|新聞を置きっぱなしにしないで。|报纸别乱丢。
`)

shopScene('shareholderTea',`
Eine Aktie müsste reichen.|One share should do it.|Une action devrait suffire.|Basterebbe un’azione.|Con una acción bastaría.|一株でいい。|一股就够。
Wofür denn?|Enough for what?|Pour faire quoi ?|Per che cosa esattamente?|¿Para qué te basta?|何のため？|够干什么？
Damit ich auf der Versammlung reden darf.|To speak at the general meeting.|Parler à l’assemblée générale.|Per parlare in assemblea.|Para hablar en la junta.|総会で発言する。|去股东会上发言。
In der Halle redest du ständig.|You talk all day here.|Tu parles déjà toute la journée.|Qui parli sempre.|Aquí hablas todo el día.|ここでも一日話してる。|你在这儿说一整天。
Da muss mir keiner antworten.|Here nobody has to answer.|Ici personne ne doit répondre.|Qui nessuno deve rispondere.|Aquí nadie tiene que contestar.|誰も答えなくていいでしょ。|这儿没人非得答我。
Gutes Argument.|Good point.|Bien vu.|Giusto.|Buena razón.|なるほど。|有道理。
`)

shopScene('newLetterhead',`
Der neue Briefkopf hat zwei Adressen.|Two addresses on the new letterhead.|Deux adresses sur le nouvel en-tête.|Due indirizzi sulla nuova carta.|Dos direcciones en el membrete nuevo.|新しい便箋に住所が二つ。|新信头有两个地址。
Welche nehme ich?|Which should I use?|J’utilise laquelle ?|Quale uso?|¿Cuál uso?|どちらに送る？|用哪个？
Kommt auf die Frage an.|Depends on the question.|Ça dépend de la question.|Dipende dalla domanda.|Depende de la petición.|用件は？|看你问什么。
Urlaub.|Leave.|Les congés.|Ferie.|Vacaciones.|休暇。|休假。
Beide. Vielleicht antwortet eine schneller.|Both. One might answer sooner.|Les deux. Une répondra plus vite.|Entrambi. Uno risponderà prima.|Ambas. Una responderá antes.|両方。早い方を待とう。|两个都寄，谁先回用谁。
Oder beide sagen zu.|Or both say yes.|Ou les deux diront oui.|O diranno entrambi sì.|O las dos dirán que sí.|両方通るかも。|说不定都批准。
`)

shopScene('twoGates',`
Im anderen Werk grüßen sie jetzt zurück.|The other plant waves back now.|L’autre usine nous salue enfin.|Ora nell’altro stabilimento rispondono al saluto.|Ya nos devuelven el saludo en la otra fábrica.|別の工場も挨拶を返してくれる。|另一个厂的人也回礼了。
Seit es zu uns gehört?|Since we took over?|Depuis le rachat ?|Dall’acquisto?|¿Desde la compra?|買収してから？|收购以后？
Seit wir wissen, wie sie heißen.|Since we learnt their names.|Depuis qu’on connaît leurs noms.|Da quando conosciamo i nomi.|Desde que sabemos sus nombres.|名前を覚えてから。|记住名字以后。
Das hätten wir früher haben können.|Could’ve had that sooner.|On aurait pu commencer avant.|Potevamo farlo prima.|Eso se podía hacer antes.|もっと早くできたね。|这事早就能做。
`)

shopScene('trialDay',`
Mein Brief war ein bisschen kurz.|My letter was a little short.|Ma lettre était un peu courte.|La mia lettera era un po’ corta.|Mi carta era algo corta.|応募の手紙、短かった。|求职信短了点。
Stand alles drin?|Was everything in it?|Tu as tout mis ?|C’era tutto?|¿Estaba todo?|全部書いた？|写全了吗？
Was aufs Papier passte.|Whatever fitted on paper.|Ce qui tenait sur la feuille.|Quel che stava sul foglio.|Lo que cupo en el papel.|紙に入るだけ。|写了纸上能装下的。
Fehlt denn noch etwas?|Anything left out?|Il manque quelque chose ?|Manca qualcosa?|¿Falta algo?|何か書き残した？|还有遗漏？
Ich hätte noch ein paar Geschichten.|I’ve got a few more stories.|J’ai encore des histoires.|Ho ancora qualche storia.|Tengo unas cuantas historias más.|まだ話がいくつか。|我还有些故事。
Dann hol ich noch Kaffee.|I’ll get more coffee.|Je reprends du café.|Allora prendo altro caffè.|Voy por más café.|コーヒーを足してくる。|那我再倒杯咖啡。
`)

shopScene('samePhoto',`
Auf meinem Bewerbungsfoto erkenn ich mich kaum.|I barely recognise my application photo.|Je me reconnais à peine sur ma photo.|Quasi non mi riconosco sulla foto.|Apenas me reconozco en la foto.|応募写真、自分とは思えない。|求职照上我都认不出自己。
Hat der Fotograf was geändert?|Did the photographer change something?|Le photographe a changé quelque chose ?|Il fotografo ha cambiato qualcosa?|¿Cambió algo el fotógrafo?|写真屋が何か変えたの？|摄影师改了什么？
Er sagte, ich soll natürlich schauen.|He told me to look natural.|Il a dit de faire naturel.|Ha chiesto naturalezza.|Me pidió naturalidad.|自然な顔でって言われた。|他说自然点。
Und darüber denkst du immer noch nach.|You’re still thinking about that.|Tu y réfléchis encore.|Ci stai ancora pensando.|Aún estás pensando en ello.|まだそのことを考えてるね。|你还在琢磨这句话。
`)

shopScene('freshStart',`
Ich hab noch meinen alten Arbeitskittel.|I still have my old work coat.|J’ai gardé ma vieille blouse.|Ho ancora il vecchio camice.|Conservo mi bata de trabajo.|前の作業着がある。|旧工装还留着。
Aus der Abteilung auf deiner Bewerbung?|From the department on your letter?|Du service sur ta candidature ?|Dal reparto sulla domanda?|¿De la sección de tu carta?|応募に書いた部署の？|求职信上那个部门的？
Der passt heute noch.|Still fits.|Elle me va toujours.|Mi va ancora bene.|Todavía me vale.|まだ着られる。|还合身。
Dann lass uns unser Zeichen draufnähen.|Let’s sew our badge on it.|Cousons notre écusson dessus.|Cuciamoci il nostro stemma.|Cosamos nuestro emblema.|うちの印を縫い付けよう。|缝上咱厂的标志吧。
`)

shopScene('opinionBox',`
Ich sag das der Direktion.|I’ll tell management.|Je le dirai à la direction.|Lo dirò alla direzione.|Se lo diré a dirección.|上に話すよ。|我去找领导说。
Schreib lieber ohne Namen.|Write anonymously.|Écris sans signer.|Scrivi senza firmare.|Mejor escribe sin firmar.|匿名の手紙にしなよ。|匿名写信吧。
Wie sollen sie dann nachfragen?|How could they ask questions?|Comment poser des questions ?|Come faranno a chiedere?|¿Cómo preguntarán más?|質問があったら？|他们怎么追问？
Sie sollen nichts fragen. Sie sollen was ändern.|They should fix it, not ask.|Qu’ils agissent d’abord.|Devono agire, non chiedere.|Que hagan algo primero.|質問より先に直してほしい。|别问了，动手改吧。
Kommst du wenigstens mit?|Will you come along at least?|Tu viens au moins ?|Almeno vieni con me?|¿Al menos vienes?|ついてきてくれる？|至少陪我去？
Ich warte vor der Tür.|I’ll wait by the door.|J’attendrai devant la porte.|Aspetto alla porta.|Espero en la puerta.|扉の前で待つ。|我在门口等。
`)

shopScene('openDoor',`
Die Tür oben steht doch offen.|The office door’s open.|La porte du bureau est ouverte.|La porta sopra è aperta.|La puerta de arriba está abierta.|上の扉、開いてるよ。|办公室门开着呢。
Solange keiner reingeht.|Until somebody enters.|Tant que personne n’entre.|Finché nessuno entra.|Mientras nadie entre.|誰も入らないうちはね。|没人进去就开着。
Ich versuch’s mal.|I’ll try it.|Je vais essayer.|Ci provo io.|Voy a probar.|行ってみる。|我去试试。
Dann sag, du kommst von mir.|Say I sent you.|Dis que tu viens de ma part.|Di’ che ti mando io.|Di que vas de mi parte.|私からって伝えて。|说是我让你去的。
Mit Namen?|By name?|Avec ton nom ?|Con il tuo nome?|¿Con tu nombre?|名前も？|报名字？
Nur mit Grüßen.|Just send regards.|Passe juste le bonjour.|Solo saluti.|Solo manda saludos.|挨拶だけ。|问声好就行。
`)

shopScene('straightTalk',`
Du kannst doch sagen, was du denkst.|You can say what you think.|Tu peux dire ce que tu penses.|Puoi dire cosa pensi.|Puedes decir lo que piensas.|思った通り言っていいよ。|想什么就说什么。
Und wer schreibt es mit?|Who’s taking notes?|Qui prend des notes ?|E chi prende nota?|¿Quién toma nota?|誰が記録する？|谁做记录？
Ich bleib daneben.|I’ll stand beside you.|Je reste à côté.|Ti resto vicino.|Estaré a tu lado.|隣にいるから。|我在旁边。
Dann sag du es zuerst.|Then you go first.|Alors commence.|Allora comincia tu.|Entonces empieza tú.|じゃ君から先に。|那你先说。
`)

shopScene('fairRaise',`
Der Lohn stimmt wieder.|Pay’s right again.|La paie est correcte à nouveau.|La paga è tornata giusta.|El sueldo vuelve a ser justo.|給料が戻った。|工资总算对了。
Hast du nachgerechnet?|Checked the sums?|Tu as vérifié ?|Hai verificato i conti?|¿Hiciste cuentas?|計算した？|算过了？
Zweimal. Diesmal aus Freude.|Twice. For pleasure this time.|Deux fois. Par plaisir cette fois.|Due volte. Per piacere stavolta.|Dos veces. Esta vez por gusto.|二回。今回はうれしくて。|两遍。这回是高兴。
Ich lass es mir einmal reichen.|Once is enough for me.|Une fois me suffit.|A me basta una.|A mí me basta una.|私は一回でいい。|我一遍就好。
Warum nur einmal?|Why just once?|Pourquoi une seule ?|Perché una sola?|¿Por qué solo una?|なぜ一回？|为什么一遍？
Den Rest der Pause feiere ich.|I’ll spend the rest of the break celebrating.|Je fête ça le reste de la pause.|Il resto della pausa festeggio.|El resto del descanso lo celebro.|残りの休憩はお祝いだ。|剩下的休息时间用来庆祝。
`)

shopScene('streetNumber',`
Ist das Haus sieben oder siebzehn?|House seven or seventeen?|Numéro sept ou dix-sept ?|Civico sette o diciassette?|¿Número siete o diecisiete?|七番地？十七番地？|门牌七号还是十七号？
Ruf beim Kunden an.|Call the customer.|Appelle le client.|Chiama il cliente.|Llama al cliente.|お客に電話を。|问客户。
Der kennt doch seine Nummer.|They know their number.|Il connaît son numéro.|Lui sa il suo numero.|Él sabrá su número.|自分の番地くらい知ってるよ。|他当然知道。
Wir offenbar nicht.|Clearly we don’t.|Nous, visiblement pas.|Noi a quanto pare no.|Nosotros parece que no.|こっちは知らない。|显然我们不知道。
`)

shopScene('stampPad',`
Der Stempel ist spiegelverkehrt.|The stamp’s backwards.|Le tampon est à l’envers.|Il timbro è al contrario.|El sello está al revés.|印が左右逆だ。|印章反了。
Das muss so sein.|It should be.|C’est normal.|Deve esserlo.|Así debe ser.|それでいいの。|应该反着。
Auch auf dem Lieferschein?|On the delivery slip too?|Même sur le bon ?|Anche sulla bolla?|¿También en el albarán?|納品書の上でも？|送货单上也反着？
Gib mir mal das Original.|Let me see the original.|Montre-moi l’original.|Fammi vedere l’originale.|Enséñame el original.|原本を見せて。|给我看看原件。
`)

shopScene('sampleCase',`
Der Kunde wollte ein Muster.|Customer wants a sample.|Le client veut un échantillon.|Il cliente vuole un campione.|El cliente pidió una muestra.|客が見本を欲しいって。|客户要样品。
Eins von ganz oben?|One off the top?|Celui du dessus ?|Uno in cima?|¿Una de arriba?|一番上の？|最上面的？
Er sagte „ein beliebiges“.|They said “at random”.|Il a dit « au hasard ».|Ha detto «a caso».|Dijo «al azar».|「どれでも」って。|他说随便挑。
Nimm eins aus der Mitte.|Take one from the middle.|Prends au milieu.|Prendi in mezzo.|Coge una del medio.|真ん中から取って。|抽中间的。
Das macht mehr Arbeit.|That’s more work.|C’est plus de travail.|Più lavoro.|Da más trabajo.|手間が増えるよ。|更费事。
Für uns oder für die Reklamationsstelle?|For us or for complaints?|Pour nous ou pour les réclamations ?|Per noi o per i reclami?|¿A nosotros o a reclamaciones?|ここで？苦情係で？|我们费事，还是投诉处费事？
`)

shopScene('fragile',`
Oben steht „Vorsicht“.|Top says “Careful”.|Dessus il y a « attention ».|Sopra c’è «attenzione».|Arriba pone «cuidado».|上に「取扱注意」。|上面写“小心”。
Unten auch?|Bottom too?|Dessous aussi ?|Anche sotto?|¿También debajo?|下にも？|下面呢？
Warum denn unten?|Why underneath?|Pourquoi dessous ?|Perché sotto?|¿Para qué debajo?|どうして下に？|为什么写下面？
Falls sie es beim Umdrehen lesen.|In case they read it upside down.|S’ils lisent en retournant la caisse.|Se lo leggono girando la cassa.|Por si lo leen al darle la vuelta.|ひっくり返して読む人用。|万一他们翻过来看。
`)

shopScene('ribbonCut',`
Eine rote Schnur für die letzte Kiste.|Red string for the last case.|Un cordon rouge pour la dernière caisse.|Spago rosso per l’ultima cassa.|Cordón rojo para la última caja.|最後の箱に赤いひも。|最后一箱系红绳。
Feiert der Kunde Geburtstag?|Customer’s birthday?|Anniversaire du client ?|Compleanno del cliente?|¿Cumpleaños del cliente?|お客の誕生日？|客户过生日？
So sieht er, wann alles da ist.|So they know it’s all there.|Pour savoir que tout est là.|Così sa che c’è tutto.|Así sabe cuándo está todo.|全部届いたとわかる。|让他知道货齐了。
Dann schick sie bloß zuletzt.|Send it last then.|Envoie-la en dernier alors.|Mandala per ultima allora.|Envíala al final entonces.|最後に送ってね。|那记得最后再发。
`)

shopScene('gateBell',`
Die Lieferung ist unterwegs.|Delivery’s on the way.|Livraison en route.|Consegna in viaggio.|El envío está en camino.|配送中だ。|货在路上了。
Hat der Pförtner Bescheid?|Gatekeeper knows?|Le gardien le sait ?|Lo sa il portiere?|¿Lo sabe el portero?|門番に伝えた？|门卫知道吗？
Ja. Er hört den Motor vor uns.|Yes. He hears the engine first.|Oui. Il entend le moteur avant nous.|Sì. Sente il motore prima di noi.|Sí. Oye el motor antes que nosotros.|うん。エンジン音で先にわかる。|知道。他先听见发动机。
Dann sag ihm auch, wohin damit.|Tell him where to send it too.|Dis-lui aussi où l’envoyer.|Digli anche dove mandarla.|Dile también adónde mandarlo.|行き先も伝えて。|也告诉他往哪儿引。
`)

shopScene('packingSlip',`
Der Lieferant hat schon die Nummer geschickt.|Supplier sent the number ahead.|Le fournisseur a envoyé le numéro.|Il fornitore ha mandato il numero.|Ya mandaron el número.|納品番号だけ来た。|供应商先发了单号。
Wo ist die Ware?|Where are the goods?|Et la marchandise ?|E la merce?|¿Y la mercancía?|品物は？|货呢？
Auf der Straße.|On the road.|Sur la route.|In viaggio.|En carretera.|走行中。|在路上。
Dann leg ich die Nummer aufs Regal.|I’ll shelve the number then.|Je range le numéro en rayon.|Allora metto il numero sullo scaffale.|Pondré el número en el estante.|番号を棚に置いとこう。|那就先把单号上架。
`)

shopScene('incomingScale',`
Wie viel kommt diesmal an?|How much is coming?|On reçoit quelle quantité ?|Quanto arriva stavolta?|¿Cuánto viene esta vez?|今回の納品量は？|这次来多少？
So viel, wie wir bezahlt haben.|As much as we paid for.|Ce qu’on a payé.|Quanto abbiamo pagato.|Lo que pagamos.|払った分だけ。|付多少来多少。
Du kennst die Menge nicht?|You don’t know how much?|Tu ignores le nombre ?|Non sai la quantità?|¿No sabes la cantidad?|数は知らない？|你不知道数量？
Ich vertraue dem Einkauf.|I trust purchasing.|Je fais confiance aux achats.|Mi fido degli acquisti.|Me fío de compras.|購買を信用してる。|我信采购。
Und der Einkauf?|And purchasing?|Et les achats ?|E gli acquisti?|¿Y compras?|購買の方は？|采购呢？
Der zählt nach.|They count.|Ils comptent.|Contano.|Lo cuenta.|数えるよ。|他们要数。
`)

shopScene('loadingSpace',`
Die Rampe bleibt jetzt frei.|Keep the dock clear now.|Il faut libérer le quai.|Lasciamo libera la banchina.|Dejamos libre el muelle.|荷受け場を空けよう。|收货台得腾空。
Für den angeforderten Wagen?|For the truck we ordered?|Pour le camion attendu ?|Per il camion atteso?|¿Para el camión que viene?|入荷の車用？|给订的车？
Genau. Auch die Ecke da.|Yes. That corner too.|Oui. Ce coin aussi.|Sì. Anche quell’angolo.|Sí. Ese rincón también.|そう。その隅も。|对，那个角也要。
Dann nehm ich meine Tasche.|I’ll move my bag.|J’enlève mon sac.|Sposto la borsa.|Quito mi bolsa.|かばんを移すよ。|我拿走包。
`)

shopScene('expressCup',`
Wir haben Express bestellt.|We paid for express.|On a payé l’express.|Abbiamo ordinato espresso.|Pedimos envío urgente.|速達で頼んだ。|订的加急。
Dann reicht es für einen Kaffee.|Time for coffee then.|Le temps d’un café.|Tempo per un caffè.|Da tiempo a un café.|コーヒー一杯分だね。|够喝杯咖啡。
Der Wagen ist schnell.|That truck is fast.|Le camion est rapide.|Il camion corre.|El camión es rápido.|車は速いよ。|车来得快。
Der Kaffee auch. Von gestern.|So’s the coffee. Yesterday’s.|Le café aussi. D’hier.|Anche il caffè. È di ieri.|El café también. De ayer.|コーヒーも早い。昨日のだ。|咖啡也快。昨天的。
`)

shopScene('fastParcel',`
Der Eilzuschlag tut weh.|Express costs hurt.|Le supplément express fait mal.|Il supplemento espresso pesa.|Duele el recargo urgente.|特急料金は痛い。|加急费真心疼。
Was kostet Stillstand?|What does downtime cost?|Combien coûte l’arrêt ?|Quanto costa fermarsi?|¿Cuánto cuesta parar?|止まるといくら？|停工多少钱？
Mehr als die Lieferung.|More than delivery.|Plus que la livraison.|Più della consegna.|Más que el envío.|配送料以上。|比运费多。
Dann tut er schon weniger weh.|Hurts less now.|Ça fait déjà moins mal.|Allora pesa già meno.|Ya duele menos.|痛みが引いたね。|没那么心疼了。
`)

shopScene('neighbourReceipt',`
Die Lieferung kommt vom Nachbarwerk.|Delivery from the next plant.|Ça vient de l’usine voisine.|Consegna dallo stabilimento vicino.|Entrega de la fábrica vecina.|隣の工場からの納品。|货从邻厂来。
Müssen wir trotzdem unterschreiben?|Still have to sign?|Il faut signer quand même ?|Firmiamo lo stesso?|¿También firmamos?|それでも署名？|还得签字？
Gerade deshalb.|Especially then.|Surtout dans ce cas.|A maggior ragione.|Con más razón.|だからこそ。|更要签了。
Weil man sich wieder begegnet?|Because we’ll meet again?|Parce qu’on va se revoir ?|Perché ci rivedremo?|¿Porque volveremos a vernos?|また顔を合わせるから？|因为抬头不见低头见？
`)

shopScene('shortJourney',`
Wir kaufen jetzt hier im Viertel.|We’re buying locally now.|On achète dans le quartier.|Compriamo in zona.|Compramos en el barrio.|地元から買い付けだ。|改在附近采购了。
Der Fahrer kann heim zum Essen.|Driver can go home for lunch.|Le chauffeur peut déjeuner chez lui.|L’autista può pranzare a casa.|El conductor puede comer en casa.|運転手は家で昼食できるね。|司机能回家吃午饭。
Wenn wir ihn gleich abladen.|If we unload right away.|Si on décharge tout de suite.|Se scarichiamo subito.|Si descargamos en seguida.|すぐ荷下ろしすれば。|得马上卸货。
Ich hol schon den Wagen.|I’ll fetch the cart.|Je vais chercher le chariot.|Prendo il carrello.|Voy por el carro.|台車取ってくる。|我去拿推车。
`)

shopScene('halfLot',`
Der Lieferant teilt die Ware ein.|Supplier’s rationing stock.|Le fournisseur rationne.|Il fornitore raziona.|El proveedor raciona.|供給が割当制だ。|供应商限量了。
Jeder kriegt weniger?|Everyone gets less?|Chacun reçoit moins ?|Tutti ricevono meno?|¿Todos reciben menos?|みんな減る？|每家都少拿？
Jeder kriegt etwas.|Everyone gets some.|Chacun reçoit quelque chose.|Tutti ricevono qualcosa.|Todos reciben algo.|みんな少しはもらえる。|每家都有份。
So klingt’s schon anders.|That sounds different.|Dit comme ça, ça change.|Suona diverso così.|Así suena distinto.|言い方で違うね。|这听着就不同了。
`)

shopScene('reserveSheet',`
Jetzt fehlt das Material am Markt.|Market’s short of material.|La matière manque sur le marché.|Manca materiale sul mercato.|Falta material en el mercado.|市場で材料不足。|市场缺料。
Haben wir eine Reserve?|Any reserves?|Des réserves ?|Abbiamo riserve?|¿Hay reserva?|予備はある？|有储备吗？
Ich zähle gerade.|Counting now.|Je compte justement.|Sto contando.|Estoy contando.|数えてる。|正在数。
Mach zwei Zahlen draus.|Give me two figures.|Donne deux chiffres.|Dammi due cifre.|Dame dos cifras.|数字は二つで。|给我两个数。
Wozu zwei?|Why two?|Pourquoi deux ?|Perché due?|¿Por qué dos?|どうして二つ？|为什么两个？
Vorrat und wie lange er reicht.|Stock and how long it’ll last.|Le stock et sa durée.|Scorta e durata.|Existencias y cuánto duran.|在庫と持つ日数。|有多少，够用多久。
`)

shopScene('supplierCall',`
Was sagt der Einkauf zum Engpass?|What does purchasing say about the shortage?|Que disent les achats de la pénurie ?|Che dicono gli acquisti della carenza?|¿Qué dice compras de la escasez?|不足について購買は？|采购怎么说缺货的事？
Er telefoniert noch.|Still on the phone.|Toujours au téléphone.|Ancora al telefono.|Siguen al teléfono.|まだ電話中。|还在打电话。
Seit heute früh?|Since this morning?|Depuis ce matin ?|Da stamattina?|¿Desde esta mañana?|今朝から？|从早上开始？
Jetzt kennt er die ganze Vermittlung beim Vornamen.|They’re on first name terms with the switchboard now.|Ils connaissent tous les prénoms du standard.|Conoscono tutti i nomi del centralino.|Ya conocen por nombre a toda la centralita.|交換手全員の名前を覚えたよ。|总机接线员的名字全记住了。
`)

shopScene('pencilQueue',`
Der nächste Auftrag steht schon an.|Next job’s queued already.|La prochaine commande attend déjà.|Il prossimo ordine è in coda.|Ya espera el pedido siguiente.|次の注文が待ってる。|下笔订单排着队呢。
Mit Bleistift oder Tinte?|Pencil or ink?|Crayon ou encre ?|Matita o inchiostro?|¿Lápiz o tinta?|鉛筆？インク？|铅笔写的还是墨水？
Tinte. Unterschrieben.|Ink. Signed.|Encre. Signée.|Inchiostro. Firmato.|Tinta. Firmado.|インク。署名済み。|墨水。签过字了。
Dann lassen wir ihm Platz.|Let’s leave room for it.|Faisons-lui de la place.|Facciamo spazio.|Dejemos sitio.|場所を空けよう。|那留点地方。
`)

shopScene('dateStamp',`
Wer ist nachher dran?|Who’s up next?|Qui passe ensuite ?|Chi tocca dopo?|¿Quién sigue ahora?|次はどれ？|接下来轮谁？
Der Auftrag ganz oben.|Job at the top.|La commande en haut.|L’ordine in cima.|El pedido de arriba.|一番上の注文。|最上面那单。
Da steht der spätere Termin.|That one’s due later.|Elle est pour plus tard.|Quello scade dopo.|Ese vence después.|そっちは納期が後だよ。|那单交期晚。
Dann frag ich nach der Reihenfolge.|I’ll check the sequence.|Je vérifie l’ordre.|Verifico la sequenza.|Revisaré el orden.|順番を確認しよう。|我再问问顺序。
`)

shopScene('rushJob',`
Die nächste Bestellung eilt.|Next order’s urgent.|La suite est urgente.|Il prossimo ordine è urgente.|El siguiente pedido urge.|次の注文は至急。|下单加急。
Das steht auf jeder.|They all say that.|Elles le sont toutes.|C’è scritto su tutti.|Lo dicen todos.|全部そう書いてある。|每张都这么写。
Welche hatte zuletzt Zeit?|Which one could wait?|Qu’est-ce qui attendait ?|Quale poteva aspettare?|¿Cuál podía esperar?|急がないのは何？|什么不急？
Der Kostenvoranschlag für eine zweite Schicht.|The quote for a second shift.|Le devis pour une deuxième équipe.|Il preventivo per un secondo turno.|El presupuesto del segundo turno.|増員の見積もり。|加开一班的预算。
`)

shopScene('paperChain',`
Die Auftragsmappe geht nicht mehr zu.|Order folder won’t close.|Le dossier ne ferme plus.|Il registro non si chiude più.|La carpeta ya no cierra.|注文ファイルが閉まらない。|订单夹合不上了。
Sind die Formulare dicker?|Thicker forms?|Des formulaires plus épais ?|Moduli più spessi?|¿Formularios más gruesos?|用紙が厚いの？|表格变厚了？
Wir haben Arbeit auf Vorrat.|Work in reserve.|Du travail en réserve.|Lavoro di scorta.|Trabajo de reserva.|仕事がたまってる。|活有储备了。
Hoffentlich auch Material.|Hope we’ve got materials too.|Et des matières, j’espère.|Spero anche materiale.|Espero que también material.|材料もあるといいね。|希望材料也有。
`)

shopScene('standingChair',`
Liefervertrag klingt gemütlich.|A standing order sounds relaxing.|Un contrat régulier, c’est reposant.|Un contratto fisso sembra comodo.|Un contrato fijo suena cómodo.|定期契約なら気楽だね。|长期订单听着省心。
Wegen der festen Aufträge?|Reliable work?|Du travail assuré ?|Lavoro sicuro?|¿Trabajo seguro?|仕事が安定？|活稳定？
Ja, man weiß, was kommt.|Yes, you know what’s coming.|Oui, on sait ce qui vient.|Sì, sai cosa arriva.|Sí, sabes qué viene.|うん、次がわかる。|嗯，知道要做什么。
Der Kunde weiß auch, wann.|Customer knows when, too.|Le client sait quand aussi.|Il cliente sa anche quando.|El cliente sabe también cuándo.|お客は納期も知ってる。|客户还知道哪天要。
`)

shopScene('regularThursday',`
Wieder dieselbe Adresse.|Same address again.|Encore la même adresse.|Ancora lo stesso indirizzo.|Otra vez la misma dirección.|また同じ住所。|又是同一地址。
Zum Glück hab ich das Schild aufgehoben.|Good thing I saved the label.|J’ai gardé l’étiquette.|Ho conservato l’etichetta.|Guardé la etiqueta.|札を取っておいてよかった。|幸好留着标签。
Und das Datum?|What about the date?|Et la date ?|E la data?|¿Y la fecha?|日付は？|日期呢？
Das kleb ich neu.|New sticker for that.|Je la recolle.|La riattacco nuova.|Esa la cambio.|貼り直す。|换新的。
Die Menge auch prüfen.|Check quantity too.|Vérifie aussi la quantité.|Controlla anche la quantità.|Comprueba la cantidad también.|数量も確認。|数量也核对。
Deshalb steht hier dein Name mit drauf.|That’s why your name’s on here too.|Voilà pourquoi ton nom y figure aussi.|Per questo c’è anche il tuo nome.|Por eso figura tu nombre.|だから君の名前も書いてある。|所以也写了你的名字。
`)

shopScene('fourLots',`
Vier Lose im Vertrag.|Four lots in the contract.|Quatre lots au contrat.|Quattro lotti a contratto.|Cuatro lotes por contrato.|契約は四回分。|合同四批。
Hab schon vier Felder gemalt.|I drew four boxes.|J’ai dessiné quatre cases.|Ho disegnato quattro caselle.|Dibujé cuatro casillas.|四枠描いたよ。|我画了四格。
Für jedes ein Häkchen?|One tick for each?|Une coche par lot ?|Una spunta per lotto?|¿Una marca por lote?|毎回チェック？|每批打钩？
Für jede pünktliche Lieferung.|One for each on-time delivery.|Par livraison à temps.|Per ogni consegna puntuale.|Por entrega puntual.|納期を守れたらね。|准时交才打。
`)

shopScene('calendarDebt',`
Auf der Rechnung steht ein Datum.|There’s a date on the bill.|Une date sur la facture.|C’è una data sulla fattura.|Hay una fecha en la factura.|請求書に日付が。|发票上有个日期。
Das ist das Zahlungsziel.|That’s when they owe us.|C’est l’échéance.|È la scadenza.|Es el vencimiento.|支払期限だ。|收款日。
Ich hab’s rot eingekreist.|I circled it in red.|Entourée en rouge.|L’ho cerchiata in rosso.|La marqué en rojo.|赤丸を付けた。|我画了个红圈。
Kreis es grün ein, wenn das Geld da ist.|Circle it green when the money arrives.|Entoure-la en vert à l’encaissement.|Usa il verde all’incasso.|Ponla en verde al cobrar.|入金されたら緑で囲んで。|钱到了换绿圈。
`)

shopScene('twoLedgers',`
Verkauft steht im einen Buch.|Sold goes in one book.|Vendu dans un registre.|Venduto in un registro.|Vendido en un libro.|片方は販売帳。|一本记卖出。
Bezahlt steht im anderen.|Paid in the other.|Payé dans l’autre.|Pagato nell’altro.|Cobrado en el otro.|もう片方は入金帳。|另一本记收款。
Warum ist das zweite dünner?|Why’s the second thinner?|Pourquoi le second est plus mince ?|Perché il secondo è più sottile?|¿Por qué es más fino el segundo?|後のが薄いね。|后一本怎么薄些？
Die Kunden lesen langsamer.|Customers read more slowly.|Les clients lisent moins vite.|I clienti leggono piano.|Los clientes leen despacio.|お客は読むのが遅い。|客户读得慢。
`)

shopScene('unpaidPostage',`
Die Ware ist geliefert, die Rechnung offen.|Goods delivered, bill outstanding.|Marchandise livrée, facture en attente.|Merce consegnata, fattura aperta.|Mercancía entregada, factura pendiente.|納品済み、未入金。|货送了，账还没结。
Was fehlt noch?|What’s missing now?|Qu’est-ce qui manque encore ?|Cosa manca ancora?|¿Qué falta ahora?|あと何が？|还差什么？
Eine Überweisung.|A bank transfer.|Un virement.|Un bonifico.|Una transferencia.|振り込み。|一笔转账。
Das kleinste Teil der ganzen Lieferung.|Smallest part of the whole consignment.|La plus petite pièce du lot.|Il pezzo più piccolo del lotto.|La parte más pequeña del envío.|納品物で一番小さい部品だ。|这批货里最小的零件。
`)

shopScene('shortCheque',`
Die letzte Lieferung hat uns Geld gekostet.|Last delivery cost us money.|La dernière livraison a coûté cher.|Ultima consegna costosa.|Costó cara la última entrega.|前回の納品は損した。|上次交货损失不小。
Fracht?|Freight?|Le transport ?|Trasporto?|¿El porte?|運賃？|运费？
Verspätung. Ein Fünftel vom Preis.|Late. A fifth off the price.|Retard. Un cinquième du prix.|Ritardo. Un quinto del prezzo.|Retraso. Un quinto del precio.|遅れて二割引き。|迟交扣了两成。
Den nächsten Termin prüfen wir vor der Unterschrift.|Check the next deadline before signing.|Vérifions la date avant de signer.|Controlliamo la scadenza prima di firmare.|Comprobemos el plazo antes de firmar.|次は署名前に納期を確認。|下回签字前先核对交期。
`)

shopScene('lateStamp',`
Der Kunde hat die Verspätung angestrichen.|Customer marked our delay.|Le client a marqué le retard.|Il cliente ha segnato il ritardo.|El cliente marcó el retraso.|遅れに印を付けられた。|客户给迟交做了标记。
Mit Rotstift?|In red pencil?|Au crayon rouge ?|Con la matita rossa?|¿Con lápiz rojo?|赤鉛筆で？|用红笔？
Mit einem Abzug auf der Rechnung.|With a deduction on the invoice.|Par une retenue sur la facture.|Con una trattenuta sulla fattura.|Con una deducción en la factura.|請求額から引かれた。|从货款里扣。
Der hält länger.|That lasts longer.|Ça dure plus longtemps.|Dura di più.|Esa dura más.|そっちが残るね。|这个记得牢。
`)

shopScene('promise',`
Wer hat diesen Termin zugesagt?|Who promised that date?|Qui a promis cette date ?|Chi ha promesso quella data?|¿Quién prometió esa fecha?|あの納期を約束したのは？|那交期谁答应的？
Wir alle. Irgendwie.|All of us, sort of.|Nous tous, un peu.|Tutti noi, più o meno.|Todos, más o menos.|みんなかな。|算是大家吧。
Ich hab nur genickt.|I just nodded.|J’ai juste hoché la tête.|Ho solo annuito.|Yo solo asentí.|うなずいただけだ。|我只点了点头。
Als die Leitung fragte, ob du’s verstanden hast?|When they asked if you understood?|Quand on t’a demandé si tu comprenais ?|Quando hanno chiesto se capivi?|¿Cuando preguntaron si entendías?|理解したか聞かれて？|领导问你听懂没有的时候？
Ja. Verstanden schon.|I understood all right.|Oui, je comprenais bien.|Capivo benissimo.|Entender sí entendía.|理解はした。|听懂了啊。
Dann sagen wir beim nächsten Mal auch, ob es geht.|Next time let’s say if it’s possible too.|On dira aussi si c’est faisable.|La prossima volta diciamo anche se è fattibile.|La próxima vez diremos si es posible.|次は可能かどうかも言おう。|下次也说说能不能做到。
`)

shopScene('untouchedSeal',`
Die letzte Lieferung ging rechtzeitig raus.|Last shipment went out on time.|Dernier envoi à temps.|Ultima spedizione puntuale.|Último envío puntual.|前の出荷は間に合った。|上次准时出货了。
Ich hatte schon die Entschuldigung fertig.|I’d drafted the apology.|J’avais préparé les excuses.|Avevo preparato le scuse.|Ya tenía la disculpa lista.|お詫び文を書いたのに。|道歉信都写好了。
Was machst du jetzt damit?|What’ll you do with it?|Qu’en fais-tu maintenant ?|Che ne fai ora?|¿Qué haces con ella?|それはどうする？|现在怎么办？
Umdrehen. Auf die Rückseite kommt ein Dankeschön.|Turn it over. Write thanks on the back.|Je retourne la feuille pour écrire merci.|Giro il foglio e scrivo grazie.|Le doy la vuelta y escribo gracias.|裏にお礼を書く。|翻过来。背面写谢谢。
`)

shopScene('exactTime',`
Pünktlich. Sogar laut Kunde.|On time, even by their reckoning.|À l’heure, même selon le client.|Puntuali anche secondo il cliente.|A tiempo, hasta según el cliente.|先方の計算でも間に合った。|客户也说准时。
Sonst hat er eine andere Uhr?|Different clock normally?|Une autre montre d’habitude ?|Di solito ha un altro orologio?|¿Normalmente usa otro reloj?|時計が違うの？|平时时钟不同？
Einen anderen Kalender.|Different calendar.|Un autre calendrier.|Un altro calendario.|Otro calendario.|カレンダーが。|日历不同。
Dann behalte seinen.|Keep theirs then.|Garde le sien.|Tieni il suo allora.|Guarda el suyo.|先方のを取っておこう。|留着他的日历。
`)

shopScene('fullPrice',`
Kein Abzug auf der Rechnung.|No deductions on the bill.|Rien de déduit de la facture.|Nessuna detrazione in fattura.|Ningún descuento en la factura.|請求は減額なし。|这单没扣款。
Wirklich alles drin?|All of it?|Le montant entier ?|Importo intero?|¿Importe completo?|満額？|全额？
Ja. Jetzt muss sie nur einer bezahlen.|Yes. Now we need someone to pay it.|Oui. Reste à la payer.|Sì. Ora serve che paghino.|Sí. Solo falta cobrarla.|うん。あとは支払い待ち。|对。就等人付款。
Dann darfst du wieder strahlen.|Then you can smile again.|Tu pourras sourire encore.|Poi puoi sorridere ancora.|Entonces sonríe otra vez.|入金されたらまた笑えるね。|到账再高兴一回。
`)

shopScene('repeatLabel',`
Die Adresse kenn ich auswendig.|I know that address by heart.|Je connais l’adresse par cœur.|So l’indirizzo a memoria.|Sé la dirección de memoria.|住所は覚えた。|地址我都背下来了。
Ein Stammkunde?|Regular customer?|Un habitué ?|Cliente fisso?|¿Cliente habitual?|常連さん？|老客户？
Mindestens zweimal bei uns bestellt.|Ordered from us at least twice.|Au moins deux commandes.|Almeno due ordini qui.|Al menos dos pedidos.|二回以上注文してる。|至少订过两次。
Dann sollten wir auch seinen Namen kennen.|We should know their name too.|On devrait savoir son nom aussi.|Dovremmo sapere anche il nome.|Deberíamos saber también el nombre.|名前も覚えよう。|名字也该记住。
`)

shopScene('familiarVoice',`
Am Telefon hieß es nur „wie letztes Mal“.|On the phone they said “same as last time”.|Au téléphone, « comme la dernière fois ».|Al telefono «come l’ultima volta».|Por teléfono dijeron «como la última vez».|電話で「前と同じで」。|电话里只说“照旧”。
Hat das gereicht?|Was that enough?|Ça suffit ?|È bastato?|¿Bastó?|それで足りた？|够了吗？
Für ein freundliches Guten Morgen.|For a friendly good morning.|Pour un bonjour amical.|Per un buongiorno cordiale.|Para un saludo cordial.|朝の挨拶には。|够道声早安。
Und für den Auftrag?|And for the order?|Et la commande ?|E per l’ordine?|¿Y para el pedido?|注文には？|下单呢？
Da will ich Zahlen.|I want figures.|Je veux des chiffres.|Voglio cifre.|Quiero cifras.|数字が欲しい。|我要数字。
Ich auch. Auf Papier.|Me too. On paper.|Moi aussi. Par écrit.|Anch’io. Su carta.|Yo también. Por escrito.|私も。書面で。|我也要。白纸黑字。
`)

shopScene('customerChair',`
Wir haben jetzt Stammkundschaft.|We’ve got regulars now.|On a des habitués.|Abbiamo clienti abituali.|Tenemos clientela fija.|常連ができた。|有回头客了。
Siehst du. Die kommen wieder.|See, they come back.|Tu vois, ils reviennent.|Visto che tornano?|¿Ves cómo vuelven?|ほら、戻ってきた。|看，回来了。
Ich dachte, die Ware kommt wieder.|Thought the goods came back.|Je croyais que c’était la marchandise.|Credevo tornasse la merce.|Pensé que volvía la mercancía.|返品かと思った。|我还以为货回来了。
Solange es Menschen sind, freut sich der Vertrieb.|Sales prefers returning people.|La vente préfère le retour des gens.|Alle vendite preferiscono le persone.|Ventas prefiere que vuelva la gente.|戻るのがお客なら営業は喜ぶ。|回来的是人，销售就高兴。
`)

shopScene('dockList',`
Bei mir im Versand fehlt ein Haken.|Dispatch is missing a check mark.|Il me manque une coche à l’expédition.|Alle spedizioni mi manca una spunta.|En expedición me falta una marca.|発送表にチェックが一つ足りない。|发货单还差个钩。
Im Lager fehlt noch die Kiste.|Warehouse is missing the crate.|Au magasin il manque la caisse.|In magazzino manca la cassa.|En almacén falta la caja.|倉庫には箱が一つ足りない。|仓库还差个箱。
Dann wart ich mit dem Haken.|I’ll hold the check mark then.|Alors je coche plus tard.|Aspetto a spuntare.|Esperaré para marcar.|印は後にする。|那我先不打钩。
So sparen wir uns die Suche.|Saves us both searching.|Ça évitera de chercher.|Ci risparmiamo la ricerca.|Nos ahorramos buscar.|探し回らなくて済むね。|省得到处找。
`)

shopScene('emptyTruck',`
Wie viel Platz habt ihr im Lager?|How much warehouse space have you got?|Combien de place au magasin ?|Quanto spazio avete in magazzino?|¿Cuánto sitio hay en almacén?|倉庫の空きは？|仓库有多少空位？
Für was denn jetzt?|For what now?|Pour quoi encore ?|Per cosa adesso?|¿Para qué ahora?|今度は何用？|这回放什么？
Leergut vom nächsten Wagen.|Empties on the next truck.|Les caisses vides du prochain camion.|Vuoti del prossimo camion.|Envases vacíos del próximo camión.|次の車の空き箱。|下趟车的空箱。
So viel, wie du vorher verschickst.|As much as you ship first.|Autant que tu en libères en expédiant.|Quanto ne liberi spedendo.|El que liberes al enviar.|君が先に出荷した分だけ。|你先发多少，就有多少。
`)

shopScene('reversingBell',`
Der Versand wartet auf dein Zeichen.|Dispatch is waiting for your signal.|L’expédition attend ton signal.|Le spedizioni aspettano il tuo segnale.|Expedición espera tu señal.|発送係は君の合図待ち。|发货等你信号。
Ich hebe den Arm, wenn der Weg frei ist.|I raise my arm when it’s clear.|Je lève le bras quand c’est libre.|Alzo il braccio quando è libero.|Levanto el brazo al quedar libre.|空いたら腕を上げる。|路通了我举手。
Beide Arme?|Both arms?|Les deux bras ?|Entrambe le braccia?|¿Los dos brazos?|両腕なら？|两只手呢？
Dann trag ich eine Kiste. Dann wartest du.|Then I’m carrying a crate. You wait.|Je porte une caisse. Là tu attends.|Porto una cassa. Tu aspetti.|Llevo una caja. Ahí esperas.|箱を持ってる。待ってて。|那是我搬着箱子。你等等。
`)

shopScene('driverKnot',`
Ich fahr deine Kisten lieber.|I prefer hauling your crates.|Je préfère transporter tes caisses.|Preferisco trasportare le tue casse.|Prefiero transportar tus cajas.|君の箱は運びやすい。|我爱运你装的箱子。
Die anderen sind doch genauso schwer.|The others weigh the same.|Les autres font le même poids.|Le altre pesano uguale.|Las otras pesan lo mismo.|同じ重さだよ。|别人的也一样重。
Aber deine haben den Griff oben.|Yours have the handle on top.|Mais tes poignées sont en haut.|Le tue hanno la presa sopra.|Las tuyas tienen el asa arriba.|上に取っ手がある。|你的把手在上面。
Das schreib ich ins Verpackungsbuch.|I’ll put that in the packing notes.|Je le note pour l’emballage.|Lo segno nelle note d’imballaggio.|Lo anoto en embalaje.|包装手順に書いとく。|写进包装手册吧。
`)

shopScene('rearDoor',`
Kannst du die Schrift größer machen?|Could you make the writing bigger?|Tu peux écrire plus gros ?|Puoi scrivere più grande?|¿Puedes agrandar la letra?|字を大きくできる？|字能写大点吗？
Wie groß brauchst du sie?|How big?|Quelle taille ?|Quanto grande?|¿Cuánto necesitas?|どのくらい？|多大？
Vom Fahrersitz aus lesbar.|Readable from the driver’s seat.|Lisible depuis le siège du conducteur.|Leggibile dal posto di guida.|Que se lea desde el volante.|運転席から読めるくらい。|驾驶座上能看清。
Ich pack hier die Ware.|I pack the goods here.|J’emballe la marchandise.|Qui imballo la merce.|Yo embalo mercancía.|私は荷造り担当。|我是打包的。
Ich dachte, ihr schreibt auch drauf.|Thought you label them too.|Je croyais que tu écrivais aussi.|Pensavo scrivessi anche.|Pensé que también ponías etiquetas.|宛名も書くでしょ。|我以为你也写标签。
Ja. Auf einen Zettel, nicht auf die Halle.|Yes. On a slip, not the building.|Oui. Sur un papier, pas sur l’usine.|Sì. Su un foglio, non sulla fabbrica.|Sí. En papel, no en la nave.|うん。紙にね、工場の壁じゃない。|写在纸上，不是写在厂房上。
`)

shopScene('fullLot',`
Nach dem Engpass endlich wieder Nachschub.|Supplies at last after the shortage.|Enfin du ravitaillement après la pénurie.|Finalmente rifornimenti dopo la carenza.|Por fin suministros tras la escasez.|品薄の後、やっと補給。|缺料后终于补货了。
Ist schon was angekommen?|Anything arrived yet?|Quelque chose est arrivé ?|È già arrivato qualcosa?|¿Ya llegó algo?|もう何か届いた？|有货到了？
Ja, eben erst.|Yes, just now.|Oui, à l’instant.|Sì, poco fa.|Sí, hace nada.|今届いたよ。|刚到。
Dann ist das Warten wenigstens vorbei.|At least the wait’s over.|Au moins l’attente est finie.|Almeno l’attesa è finita.|Al menos acabó la espera.|待つのは終わりだね。|总算不用等了。
`)

shopScene('paidInFull',`
Diesmal haben wir den Termin gehalten.|We met the deadline this time.|Cette fois le délai est tenu.|Stavolta abbiamo rispettato i tempi.|Esta vez cumplimos el plazo.|今回は納期を守った。|这次按期交货了。
Kein Abzug mehr?|No deduction?|Pas de retenue ?|Niente trattenute?|¿Sin deducción?|減額なし？|没扣款？
Keiner. Den Preis kriegen wir ganz.|None. Full price due.|Aucune. Plein tarif.|Nessuna. Prezzo pieno.|Ninguna. Precio íntegro.|なし。満額請求。|没有。应收全额。
Dann hebe ich beide Rechnungen auf.|I’ll keep both invoices.|Je garde les deux factures.|Tengo entrambe le fatture.|Guardaré ambas facturas.|両方の請求書を取っておく。|两张账单我都留着。
Für die Buchhaltung?|For accounts?|Pour la compta ?|Per la contabilità?|¿Para contabilidad?|経理用？|会计要？
Für die nächste Terminbesprechung.|For the next scheduling meeting.|Pour la prochaine réunion de planning.|Per la prossima riunione sulle scadenze.|Para la próxima reunión de plazos.|次の納期会議用。|下次排期会上用。
`)

shopScene('testBatch',`
Die Forschung will ein schlechtes Stück.|Research wants a bad part.|Le labo veut une mauvaise pièce.|Il laboratorio vuole un pezzo difettoso.|El laboratorio quiere una pieza mala.|研究室が不良品を欲しいって。|研究室要个次品。
Sollen wir eins machen?|Make one for them?|On leur en fait une ?|Lo facciamo apposta?|¿Fabricamos una?|作ってあげる？|特地做一个？
Sie wollen wissen, warum es schiefgeht.|They want to see what goes wrong.|Ils veulent comprendre les défauts.|Vogliono capire il difetto.|Quieren saber qué falla.|原因を知りたいんだ。|想知道哪儿出了错。
Dann geb ich ihnen auch ein gutes.|I’ll give them a good one too.|J’en donne une bonne aussi.|Ne do anche uno buono.|Les daré una buena también.|良品も一緒に渡そう。|那再送个好的。
Wozu das gute?|Why a good one?|Pourquoi la bonne ?|Perché quello buono?|¿Para qué la buena?|良品はなぜ？|好的干吗？
Sie sollen sehen, wie’s gemeint war.|So they know what we meant.|Pour montrer notre intention.|Per far vedere l’intenzione.|Para enseñarles la intención.|目指した姿がわかるように。|让他们知道本来想做成什么。
`)

shopScene('chalkBoard',`
An der Tafel steht „Versuch sieben“.|Board says “test seven”.|Au tableau « essai sept ».|Sulla lavagna «prova sette».|En la pizarra pone «prueba siete».|黒板に「実験七」。|黑板写着“试验七”。
Was war mit sechs?|What happened to six?|Et le sixième ?|E la sesta?|¿Y la sexta?|六は？|第六次呢？
Die ersten fünf waren besser.|First five were better.|Les cinq premiers étaient meilleurs.|Le prime cinque erano meglio.|Las cinco primeras eran mejores.|五までの方がよかった。|前五次更好。
Dann weiß man jetzt mehr.|Now we know more.|On en sait plus.|Ora ne sappiamo di più.|Ahora sabemos más.|一つ学んだね。|现在又懂了一点。
`)

shopScene('labCoat',`
Im Labor fragt man nach Ideen.|The lab’s asking for ideas.|Le labo cherche des idées.|Il laboratorio cerca idee.|El laboratorio pide ideas.|研究室が意見募集中。|实验室征集点子。
Hast du eine eingereicht?|Sent one in?|Tu en as soumis une ?|Ne hai proposta una?|¿Enviaste alguna?|何か出した？|提交了吗？
Ja. Die Entwürfe mit Handschuhen testen.|Yes. Test designs wearing gloves.|Oui. Tester les modèles avec des gants.|Sì. Provare i modelli coi guanti.|Sí. Probar diseños con guantes.|手袋をして試作を試すこと。|戴手套测试设计。
Den Stift sollen sie gleich mitprüfen.|Have them test the pen too.|Qu’ils testent aussi le stylo.|Che provino anche la penna.|Que prueben también el bolígrafo.|ペンも試してほしい。|顺便也试试笔。
`)

shopScene('tomorrowPaper',`
Wir bauen etwas, das es noch gar nicht gibt?|Making something that doesn’t exist yet?|On fabrique ce qui n’existe pas encore ?|Facciamo qualcosa che ancora non esiste?|¿Fabricamos algo que aún no existe?|まだ世にないものを作るの？|做还不存在的东西？
Wir probieren’s.|Trying to.|On essaie.|Proviamo.|Lo intentamos.|試してる。|试试看。
Woher wisst ihr, ob es richtig ist?|How do you know it’s right?|Comment savoir si c’est bon ?|Come sapete se è giusto?|¿Cómo sabéis si está bien?|正解はどうわかる？|怎么知道对不对？
Wir heben das erste auf, das funktioniert.|We keep the first one that works.|On garde le premier qui marche.|Teniamo il primo che funziona.|Guardamos el primero que funcione.|最初に動いたのを残す。|先把第一个能用的留下。
`)

shopScene('aheadClock',`
Der Prospekt kommt erst in ein paar Jahren.|Brochure’s years away.|Le catalogue attendra quelques années.|Il catalogo arriverà fra anni.|El catálogo tardará años.|カタログは何年も先だよ。|目录几年后才出。
Und wir forschen jetzt daran?|And we’re researching it now?|Et on cherche déjà ?|Studiamo già il progetto?|¿Ya investigamos eso?|もう研究？|现在就研究？
Damit wir drinstehen.|To be in it.|Pour y figurer.|Per esserci.|Para figurar en él.|そこに載るため。|为了登上去。
Als Hersteller?|As manufacturers?|Comme fabricant ?|Come produttori?|¿Como fabricantes?|製造元として？|当厂家？
Das wär mir lieber.|Preferably.|De préférence.|Preferirei.|Preferiblemente.|できればね。|最好是。
Als warnendes Beispiel ist man schneller drin.|Cautionary tales get in faster.|Un mauvais exemple y entre plus vite.|Come cattivo esempio si entra prima.|Como mal ejemplo se entra antes.|失敗例ならもっと早く載る。|反面教材上得更快。
`)

shopScene('testPassed',`
Der Versuch ist durch.|The trial passed.|L’essai a réussi.|Prova superata.|Superó la prueba.|実験成功。|试验通过了。
Wie nennen sie es jetzt?|What do they call it now?|Comment on appelle ça maintenant ?|Come la chiamano ora?|¿Cómo lo llaman ahora?|今の呼び名は？|现在叫什么？
Serienreif.|Ready for production.|Prêt pour la série.|Pronta per la serie.|Listo para la serie.|量産可能。|可以量产。
Dann feiern wir, bevor die Serie anfängt.|Celebrate before production starts.|Fêtons avant le lancement.|Festeggiamo prima di iniziare.|Celebremos antes de empezar.|量産前に祝おう。|量产前先庆祝。
`)

shopScene('newManual',`
Die Forschung ist fertig.|Research is finished.|La recherche est terminée.|Ricerca conclusa.|Investigación terminada.|研究は終わった。|研究完成了。
Ist die Anleitung auch fertig?|Manual finished too?|La notice aussi ?|Anche il manuale?|¿Y el manual?|説明書も？|说明书也好了？
Die erste Seite.|First page.|La première page.|La prima pagina.|La primera página.|一ページ目は。|第一页好了。
Was steht drauf?|What’s on it?|Il y a quoi dessus ?|Cosa c’è scritto?|¿Qué dice?|内容は？|写了什么？
Ein Dank an alle Beteiligten.|Thanks to everyone involved.|Merci à toute l’équipe.|Grazie a tutti i partecipanti.|Gracias a todos los participantes.|関係者への謝辞。|感谢全体参与人员。
Die zweite schreiben wieder wir.|We’ll write page two again.|On écrira encore la deuxième.|La seconda la scriviamo di nuovo noi.|La segunda la escribimos otra vez nosotros.|二ページ目はまた私たちか。|第二页又得我们写。
`)

shopScene('inventorName',`
Steht der richtige Name im Patentantrag?|Right name on the patent application?|Le bon nom sur la demande de brevet ?|Nome giusto sulla domanda di brevetto?|¿Nombre correcto en la patente?|特許出願の名前、合ってる？|专利申请名字写对了吗？
Welcher wäre falsch?|Which would be wrong?|Lequel serait faux ?|Quale sarebbe sbagliato?|¿Cuál sería incorrecto?|違うとしたら？|哪个会错？
Der vom Aktenordner.|The binder maker’s.|Celui du classeur.|Quello del raccoglitore.|El del archivador.|ファイルのメーカー名。|文件夹厂家的。
Dann lesen wir die erste Seite noch mal.|Let’s reread page one.|Relisons la première page.|Rileggiamo la prima pagina.|Releamos la primera página.|表紙を読み直そう。|再读一遍首页吧。
`)

shopScene('legalWait',`
Zwölf Monate Prüfung fürs Patent.|Twelve months to review the patent.|Douze mois pour examiner le brevet.|Dodici mesi per esaminare il brevetto.|Doce meses para revisar la patente.|特許審査に十二か月。|专利审查十二个月。
Woran prüfen sie so lange?|What takes that long?|Pourquoi si longtemps ?|Perché tanto?|¿Qué tarda tanto?|何をそんなに？|什么要查这么久？
Ob vorher jemand dieselbe Idee hatte.|Checking who else thought of it before.|Vérifier qui y avait déjà pensé.|Controllano chi ci aveva pensato prima.|Comprobar quién lo pensó antes.|先に考えた人がいないか。|看谁先想到的。
Jetzt haben alle ein Jahr Zeit zum Nachdenken.|A whole year to jog their memories.|Un an pour se rafraîchir la mémoire.|Un anno per rinfrescarsi la memoria.|Un año para hacer memoria.|思い出す時間が一年あるね。|有一年时间回忆。
`)

shopScene('stampFee',`
Das Patent ist eingereicht.|Patent filed.|Brevet déposé.|Brevetto depositato.|Patente presentada.|特許出願済み。|专利交上去了。
Und schon was verdient?|Anyone earned anything yet?|Qui a déjà gagné quelque chose ?|Qualcuno ha già guadagnato?|¿Alguien ha cobrado ya?|もう誰か儲けた？|有人赚到钱了吗？
Das Amt schon.|The office has.|L’office.|L’ufficio sì.|La oficina sí.|特許庁はね。|专利局赚了。
Dann sind wir als Nächste dran.|Our turn next then.|À nous ensuite.|Ora tocca a noi.|Luego nos toca.|次はこっちだ。|下个该我们了。
`)

shopScene('exclusiveDoor',`
Ist das Patent jetzt unseres?|Is the patent ours now?|Le brevet est à nous ?|Il brevetto è nostro adesso?|¿La patente es nuestra ya?|特許はうちのもの？|专利归咱们了？
Solange der Schutz läuft.|While protection lasts.|Tant que dure la protection.|Finché dura la protezione.|Mientras dure la protección.|保護期間中は。|保护期内是。
Dann zeig es meinem Vater.|Show my father.|Montre-le à mon père.|Mostralo a mio padre.|Enséñasela a mi padre.|父に見せて。|给我爸看看。
Will er es nachbauen?|Will he copy it?|Il veut le copier ?|Vuole copiarlo?|¿Quiere copiarla?|まねしたいの？|他想仿制？
Er sagte, daraus wird nie was.|He said it’d never work.|Il disait que ça ne marcherait jamais.|Diceva che non avrebbe mai funzionato.|Dijo que nunca funcionaría.|絶対に無理だって言われた。|他说肯定做不成。
Dann zeig ihm den Stempel zuerst.|Show him the seal first.|Montre le sceau d’abord.|Prima mostragli il timbro.|Primero enséñale el sello.|まず印を見せよう。|先给他看公章。
`)

shopScene('lastPage',`
Beim Patent lese ich zuerst das Ende.|I read the patent backwards.|Je lis d’abord la fin du brevet.|Del brevetto leggo prima la fine.|De la patente leo primero el final.|特許は最後から読む。|专利我先读结尾。
Da steht der Ablauf.|Expiry date first?|La date d’expiration.|La scadenza.|Ahí pone cuándo vence.|期限の所だ。|上面写着期限。
Eben. Wir brauchen die nächste Idee.|Yes. We need the next idea.|Oui. Il faut une nouvelle idée.|Sì. Serve la prossima idea.|Sí. Necesitamos otra idea.|次の案が必要だから。|对，得想下个点子。
Möglichst vor dem letzten Tag.|Preferably before the last day.|De préférence avant le dernier jour.|Meglio prima dell’ultimo giorno.|Mejor antes del último día.|最終日より前がいい。|最好赶在最后一天前。
`)

shopScene('publicPlan',`
Jetzt ist das Verfahren Standard.|Process is standard now.|Le procédé est standard maintenant.|Il processo è standard ormai.|El proceso ya es estándar.|技術が標準になった。|工艺成了标准。
Auch für die Nachbarn?|Next door too?|Même chez les voisins ?|Anche dai vicini?|¿También para los vecinos?|隣も？|邻厂也能用？
Für alle.|For everyone.|Pour tous.|Per tutti.|Para todos.|みんなだよ。|大家都能。
Dann müssen wir’s nur noch besser machen.|Just have to do it better.|Il reste à faire mieux.|Bisogna solo farlo meglio.|Solo queda hacerlo mejor.|あとはもっと上手に作るだけ。|那就比谁做得好。
`)

shopScene('standardSheet',`
Der neue Bauplan kostet nichts.|The new plans are free.|Le nouveau plan est gratuit.|Il progetto nuovo è gratis.|El plano nuevo sale gratis.|新しい図面は無料。|新图纸免费。
Wo ist der Haken?|What’s the catch?|Où est le piège ?|Dov’è la fregatura?|¿Dónde está la trampa?|落とし穴は？|有什么条件？
Wir müssen immer noch bauen.|We still have to build it.|Il faut encore construire.|Dobbiamo ancora costruire.|Aún hay que construir.|作るのはこっち。|还得自己建。
Ich wusste es.|I knew it.|Je le savais.|Lo sapevo.|Lo sabía.|そんなことだろうと思った。|就知道。
`)

shopScene('railWatch',`
Der Güterzug ist unterwegs.|Freight train’s coming.|Le train de marchandises arrive.|Arriva il treno merci.|Viene el tren de mercancías.|貨物列車が来る。|货运列车来了。
Hast du Platz gemacht?|Made room?|Tu as fait de la place ?|Hai fatto spazio?|¿Hiciste sitio?|場所は空けた？|腾地方了吗？
Für die erste Ladung.|For the first load.|Pour le premier chargement.|Per il primo carico.|Para la primera carga.|一便分。|够第一批。
Und die nächste?|And the next?|Et le suivant ?|E il prossimo?|¿Y la siguiente?|次は？|下一批呢？
Ich dachte, die Lok kommt allein zurück.|Thought only the engine came back.|Je pensais que la locomotive revenait seule.|Pensavo tornasse solo la locomotiva.|Creí que volvía sola la locomotora.|機関車だけ戻るのかと。|我以为只回来个车头。
Schau mal auf den Frachtbrief.|Check the waybill.|Regarde la lettre de voiture.|Controlla la lettera di vettura.|Mira la carta de porte.|運送状を見て。|看看运单。
`)

shopScene('freightBell',`
Das Pfeifen höre ich bis hierher.|I hear the whistle from here.|J’entends le sifflet d’ici.|Sento il fischio fin qui.|Oigo el silbato desde aquí.|ここまで汽笛が聞こえる。|这儿都听得见汽笛。
Freust du dich so über Material?|That pleased about materials?|Tant de joie pour la matière ?|Tutta questa gioia per il materiale?|¿Tanta alegría por el material?|材料がそんなにうれしい？|来料这么高兴？
Über den Zug. Mein Großvater fuhr einen.|About the train. Grandpa drove one.|Pour le train. Mon grand-père en conduisait un.|Per il treno. Mio nonno ne guidava uno.|Por el tren. Mi abuelo conducía uno.|列車だよ。祖父が運転してた。|是火车。爷爷以前开过。
Dann wink für mich mit.|Wave for me too.|Salue pour moi aussi.|Saluta anche per me.|Saluda de mi parte.|私の分も手を振って。|替我也挥挥手。
`)

shopScene('railCount',`
Wie viel passt in einen Waggon?|How much in one wagon?|Combien par wagon ?|Quante unità per vagone?|¿Cuánto cabe en un vagón?|貨車一両でいくつ？|一节车皮装多少？
Vierundzwanzig Einheiten.|Twenty-four units.|Vingt-quatre unités.|Ventiquattro.|Veinticuatro unidades.|二十四個。|二十四个单位。
Und in zwei?|How about two?|Et pour deux ?|E per due?|¿Y en dos?|二両なら？|两节呢？
Bald kannst du selber disponieren.|You’ll be dispatching soon.|Bientôt tu organiseras les transports.|Presto gestirai le spedizioni.|Pronto organizarás los transportes.|もう配車係になれるね。|快能当调度员了。
`)

shopScene('rollerSong',`
Seit der Rollenbahn bin ich schneller.|Faster with the rollers.|Je vais plus vite avec les rouleaux.|Con i rulli faccio prima.|Con los rodillos voy más rápido.|ローラーで速くなった。|有了滚道快多了。
Beim Packen?|At packing?|Pour emballer ?|A imballare?|¿Embalando?|包装が？|打包？
Beim Leermachen vom Tisch.|Clearing the table.|Pour vider la table.|A liberare il tavolo.|Despejando la mesa.|台を空けるのが。|腾桌子。
Das zählt auch.|That counts too.|Ça compte aussi.|Conta anche quello.|Eso también cuenta.|それも大事。|那也算。
`)

shopScene('backwards',`
Auf dem Band ist mein Stift weggefahren.|My pencil went off on the belt.|Mon crayon est parti sur le tapis.|La matita è partita sul nastro.|Mi lápiz se fue en la cinta.|鉛筆がベルトで流れた。|铅笔顺着传送带走了。
Der hatte keinen Lieferschein.|No delivery slip.|Sans bon de livraison.|Senza bolla.|Sin albarán.|納品書なしで。|没带送货单。
Ist er weit gekommen?|Get far?|Il est allé loin ?|Ha fatto strada?|¿Llegó lejos?|遠くまで行った？|走远了吗？
Bis zur ersten Unterschrift.|As far as the first signature.|Jusqu’à la première signature.|Fino alla prima firma.|Hasta la primera firma.|最初の署名まで。|到第一处签字的地方。
`)

shopScene('craneHook',`
Der Kran hebt die schwere Last.|Crane takes the weight.|La grue porte la charge.|La gru solleva il peso.|La grúa levanta el peso.|重さはクレーンが持つ。|重量给吊车。
Und wer trägt die Verantwortung?|Who bears responsibility?|Qui porte la responsabilité ?|E la responsabilità?|¿Y la responsabilidad?|責任は誰が持つ？|责任谁担？
Die bleibt unten.|That stays on the ground.|Elle reste au sol.|Resta a terra.|Esa se queda abajo.|それは地上に残る。|那个留在地面。
Dann sprechen wir uns vorher ab.|Let’s agree before we lift.|Alors parlons avant de lever.|Mettiamoci d’accordo prima.|Hablemos antes de levantar.|先に相談しよう。|先商量好。
`)

shopScene('signalHands',`
Mein Vater fragt nach dem Portalkran.|Dad asked about the gantry crane.|Mon père demande des nouvelles du portique.|Papà chiede del carroponte.|Papá pregunta por la grúa pórtico.|父がガントリークレーンの話を。|爸爸问起龙门吊。
Ob der schnell ist?|How fast it is?|Sa vitesse ?|Se è veloce?|¿Si es rápida?|速さ？|问快不快？
Ob ich abends noch mit ihm kegle.|Can I still bowl with him tonight?|Si on joue encore aux quilles ce soir.|Se gioco a birilli con lui stasera.|Si jugamos a los bolos esta noche.|夜また一緒にボウリングできるかって。|问今晚能不能陪他打保龄。
Und?|Can you?|Alors ?|E allora?|¿Y bien?|どうなの？|能吗？
Seit der Kran hebt, geht’s wieder.|Since the crane took over, yes.|Depuis qu’il soulève, oui.|Da quando solleva lui, sì.|Desde que levanta ella, sí.|クレーンのおかげでね。|有它帮忙，又能了。
Dann grüß ihn von der Rampe.|Regards from the dock.|Salutations du quai.|Saluti dalla banchina.|Saludos del muelle.|荷受けからよろしく。|货台向他问好。
`)

shopScene('justEnough',`
Unser Lager soll kleiner werden.|Our stockroom’s meant to shrink.|Le stock doit diminuer.|Il magazzino deve ridursi.|Hay que reducir existencias.|在庫を減らすって。|库存要减。
Wir bestellen jetzt nach Verbrauch.|We order as we use things now.|On commande selon la consommation.|Ordiniamo in base al consumo.|Pedimos según gastamos.|使った分だけ注文。|用多少订多少。
Dann brauche ich genaue Zahlen.|Then I need accurate counts.|Il me faut des chiffres précis.|Mi servono cifre esatte.|Necesito cifras exactas.|正確な数字がいるね。|得有准数。
Das war schon vorher so.|You always did.|Comme avant.|Anche prima.|Igual que antes.|前からだよ。|以前也得有。
`)

shopScene('smallPiles',`
Kleine Lose, kurze Wege.|Small batches, short routes.|Petits lots, courts trajets.|Piccoli lotti, tragitti brevi.|Lotes pequeños, rutas cortas.|小ロット、短い動線。|小批量，短路线。
Das klingt gut.|Sounds good.|Ça sonne bien.|Sembra bello.|Suena bien.|よさそう。|听着好。
Bis jemand die letzte Kiste nicht meldet.|Until someone forgets to report the last box.|Sauf si on oublie de signaler la dernière caisse.|Finché qualcuno non segnala l’ultima cassa.|Hasta que olviden avisar de la última caja.|最後の箱の報告を忘れるまで。|就怕最后一箱没人报。
Ich melde lieber die vorletzte.|I’ll flag the one before.|Je préfère signaler l’avant-dernière.|Io segnalo la penultima.|Yo aviso en la penúltima.|私は一つ前に知らせる。|倒数第二箱我就报。
`)

shopScene('lateMinute',`
Just-in-Time. Was heißt das für mich?|Just in time. What changes for me?|Juste à temps, ça change quoi ?|Cosa cambia col just-in-time?|¿Qué cambia con el justo a tiempo?|ジャストインタイムって私には何？|准时生产对我意味什么？
Die Teile sollen genau dann da sein, wenn du zugreifst.|Parts arrive when you reach for them.|Les pièces arrivent quand tu tends la main.|I pezzi arrivano quando allunghi la mano.|Las piezas llegan cuando alargas la mano.|手を伸ばした時に部品が来る。|你一伸手零件就到。
Und wenn ich früher zugreife?|What if I reach early?|Et si je la tends trop tôt ?|E se anticipo?|¿Y si me adelanto?|早く伸ばしたら？|早伸手呢？
Dann müssen wir das vorher wissen.|Tell us beforehand.|Préviens avant.|Avvisa prima.|Avisa antes.|先に知らせて。|提前通知。
Und wenn ich später zugreife?|And if I reach late?|Et trop tard ?|E se ritardo?|¿Y si me retraso?|遅かったら？|晚伸手呢？
Dann heißen sie wieder Lagerbestand.|Then it’s inventory again.|Ça redevient du stock.|Diventano di nuovo scorte.|Vuelven a ser existencias.|また在庫になる。|又成库存了。
`)

shopScene('robotName',`
Wie nennen wir die Robotik am Packtisch?|What shall we call the packing robot?|Quel nom pour le robot d’emballage ?|Come chiamiamo il robot d’imballaggio?|¿Cómo llamamos al robot de embalaje?|包装ロボットの名前は？|包装机器人叫什么？
Feierabend.|Quitting Time.|Fin de service.|Fine turno.|Fin de turno.|定時。|下班。
Weil sie uns die Arbeit abnimmt?|Because it takes our jobs?|Il nous prend le travail ?|Perché ci toglie il lavoro?|¿Porque nos quita el trabajo?|仕事を取るから？|因为抢了我们的活？
Weil sie pünktlich damit fertig wird.|Because it finishes on time.|Il le finit à l’heure.|Perché lo finisce in orario.|Porque acaba a su hora.|時間通り終わるから。|因为准点干完。
`)

shopScene('steadyArm',`
Beim Packen sind wir jetzt schneller.|We’re packing faster now.|On emballe plus vite.|Ora imballiamo più in fretta.|Embalamos más rápido.|包装が速くなった。|打包现在快了。
Seit der Robotik?|Since robotics?|Depuis la robotique ?|Dalla robotica?|¿Desde la robótica?|ロボット導入から？|用了机器人以后？
Ja. Jetzt muss der Versand mithalten.|Yes. Dispatch has to keep up.|Oui. L’expédition doit suivre.|Sì. Le spedizioni dovranno tenere il passo.|Sí. Expedición ha de seguir el ritmo.|うん。発送も頑張らないと。|对，发货得跟上。
Ich bring die gute Nachricht rüber.|I’ll break the good news.|Je vais annoncer la bonne nouvelle.|Porto la bella notizia.|Daré la buena noticia.|朗報を伝えてこよう。|我去报喜。
`)

shopScene('drawerKey',`
Im Ersatzteillager ist jedes Fach beschriftet.|Every spares drawer is labelled.|Chaque tiroir des pièces est étiqueté.|Ogni cassetto dei ricambi ha l’etichetta.|Cada cajón de repuestos tiene etiqueta.|部品の引出し全部に札。|备件抽屉都有标签。
Was sucht ihr dann noch?|What are you still looking for?|Alors, qu’est-ce que vous cherchez encore ?|Allora cosa cercate ancora?|Entonces, ¿qué seguís buscando?|じゃあ、まだ何を探してるの？|那你们还在找什么？
Nur noch den Schlüssel.|Only for the key.|Juste la clé.|Solo la chiave.|Solo la llave.|鍵だけ。|只找钥匙。
Und wo ist der?|Where’s that?|Et elle est où, cette clé ?|E dov’è?|¿Y dónde está?|どこにある？|钥匙在哪儿？
In einem beschrifteten Fach.|In a labelled drawer.|Dans un tiroir étiqueté.|In un cassetto etichettato.|En un cajón etiquetado.|札付きの引出し。|贴标签的抽屉里。
Das ist gründlich.|Thorough.|Méticuleux.|Scrupoloso.|Qué rigor.|徹底してる。|真周到。
`)

shopScene('secondSpare',`
Früher warteten wir auf Ersatzteile.|We used to wait for spares.|Avant on attendait les pièces.|Prima aspettavamo i ricambi.|Antes esperábamos repuestos.|前は部品待ちだった。|以前等备件。
Und heute warten wir kürzer.|Shorter wait now.|Moins longtemps maintenant.|Ora aspettiamo meno.|Ahora esperamos menos.|今は短いね。|现在等得短了。
Worauf eigentlich?|What are we waiting for?|On attend quoi au juste ?|Cosa di preciso?|¿Esperamos qué?|何を待つの？|到底等什么？
Auf das Ende der Wartung.|End of maintenance.|La fin de la révision.|La fine della manutenzione.|Que termine el mantenimiento.|整備が終わるまで。|等保养结束。
`)

shopScene('canalRace',`
Drüben am Kanal arbeiten sie auch.|They work by the canal too.|On travaille aussi au canal.|Lavorano anche al canale.|También trabajan junto al canal.|運河のそばでも働いてるね。|运河边也有人上班。
Woran merkst du’s?|How can you tell that one?|Comment tu le vois ?|Da cosa lo noti?|¿En qué te fijas?|どうしてわかる？|你怎么看出来的？
Die Brottüten haben dieselbe Farbe.|Same colour sandwich bags.|Même couleur de sacs à pain.|Sacchetti del pane uguali.|Bolsas de pan iguales.|パンの袋が同じ色。|面包袋颜色一样。
Wir teilen uns den Bäcker.|We share a baker.|Même boulanger.|Stesso fornaio.|Compartimos panadero.|パン屋が同じ。|同一家面包店。
`)

shopScene('newSign',`
Die Nachbarn haben ein schönes Schild.|Neighbours have a nice sign.|Belle enseigne chez les voisins.|Bella insegna dei vicini.|Bonito letrero el de los vecinos.|隣の看板いいね。|邻厂的招牌不错。
Kann man lesen, was sie machen?|Can you read what they do?|Tu vois ce qu’ils font ?|Si legge cosa fanno?|¿Se lee lo que hacen?|製品が読める？|看得出做什么的？
Von hier nur den Namen.|Just the name from here.|D’ici juste le nom.|Da qui solo il nome.|Desde aquí solo el nombre.|ここからは名前だけ。|从这儿只看到名字。
Wir könnten mal fragen.|We could ask.|On pourrait demander.|Potremmo chiedere.|Podríamos preguntar.|聞いてみよう。|可以去问问。
`)

shopScene('wireless',`
Der neue Rundfunkempfänger ist da.|New wireless has arrived.|Le nouveau poste est là.|La radio nuova è arrivata.|Ya llegó la radio nueva.|新しいラジオが来た。|新收音机到了。
Was hörst du zuerst?|First thing you hear?|Qu’entends-tu d’abord ?|Che senti per primo?|¿Qué oyes primero?|最初に何が聞こえた？|最先听到什么？
Die Stimme aus dem Laden.|The voice from the shop.|La voix du magasin.|La voce del negozio.|La voz de la tienda.|店の声。|店里的声音。
Wie kommt die da rein?|How’d it get in there?|Comment ça ?|Come ci arriva?|¿Cómo entra ahí?|どうやって入った？|怎么进去的？
Der Händler wohnt unter uns.|Shopkeeper lives downstairs.|Le vendeur habite en dessous.|Il venditore abita sotto.|El vendedor vive debajo.|店主が下の階に住んでる。|店主住楼下。
Dann dreh mal lauter.|Turn it up then.|Monte le son alors.|Alza il volume allora.|Sube el volumen entonces.|じゃ音を上げよう。|那开大声点。
`)

shopScene('dayTrip',`
Sonntag fahren wir mit dem Omnibus raus.|Taking the bus out on Sunday.|Dimanche on sort en autocar.|Domenica gita in corriera.|El domingo salimos en autocar.|日曜はバスで遠出。|周日坐大巴郊游。
Wohin geht’s?|Where to?|Où allez-vous ?|Dove andate?|¿Adónde vais?|行き先は？|去哪儿？
Bis die Fahrkarte nicht mehr gilt.|End of our ticket.|Jusqu’au bout du billet.|Fin dove vale il biglietto.|Hasta donde vale el billete.|切符で行ける所まで。|车票能到的最远处。
Was macht ihr dort?|And what will you do there?|Et vous faites quoi là-bas ?|E lì cosa fate?|¿Y qué vais a hacer allí?|そこで何するの？|到那儿干吗？
Picknick neben dem Haltestellenschild.|Picnic by the bus stop sign.|Pique-nique à l’arrêt.|Picnic alla fermata.|Merendamos junto a la parada.|停留所の看板でピクニック。|车站牌旁野餐。
Dann findet ihr den Rückweg.|You’ll find the way back.|Vous retrouverez le retour.|Così ritrovate la via.|Sabréis volver.|帰り道はわかるね。|回程不会迷路了。
`)

shopScene('repairCafe',`
Beim Schuster steht jetzt ein Schild.|Cobbler’s put up a sign.|Nouvelle pancarte du cordonnier.|Cartello nuovo dal calzolaio.|El zapatero puso un cartel.|靴屋に貼り紙。|鞋匠挂了块牌。
„Heute geschlossen“?|“Closed today”?|« Fermé aujourd’hui » ?|«Oggi chiuso»?|¿«Hoy cerrado»?|「本日休業」？|“今日休息”？
„Absätze gegen Kaffee“.|“Heels in exchange for coffee.”|« Talons contre café ».|«Tacchi in cambio di caffè».|«Tacones por café».|「かかと修理、代金はコーヒー」。|“咖啡换修鞋跟”。
Dann schläft er bald nicht mehr.|He won’t be sleeping much.|Toute la rue le tiendra debout.|Mezza via lo terrà sveglio.|Media calle lo mantendrá despierto.|通りのみんなで眠れなくするね。|半条街能让他睡不着。
`)

shopScene('television',`
Wir haben jetzt Fernsehen.|We’ve got television now.|On a la télé.|Ora abbiamo la TV.|Ya tenemos televisión.|テレビを買った。|家里买电视了。
Wie ist das Bild?|How’s the picture?|Et l’image ?|Com’è l’immagine?|¿Qué tal la imagen?|映りは？|画面如何？
Kann ich nicht sagen.|Couldn’t say.|Je ne sais pas.|Non saprei.|No sabría decir.|わからない。|说不上。
Kein Empfang?|No reception?|Pas de signal ?|Niente segnale?|¿Sin señal?|電波がない？|没信号？
Die Nachbarn sitzen davor.|Neighbours sit in front.|Les voisins sont devant.|I vicini siedono davanti.|Los vecinos se sientan delante.|近所の人が前に座ってる。|邻居全坐在前面。
Dann bring ich einen hohen Stuhl.|I’ll bring a tall chair.|J’apporte une chaise haute.|Porto una sedia alta.|Llevaré una silla alta.|高い椅子を持ってくよ。|我带把高椅子。
`)

shopScene('transistor',`
Mein neues Radio passt in die Tasche.|My new radio fits in a pocket.|Mon nouveau poste tient en poche.|La radio nuova entra in tasca.|La radio nueva cabe en el bolsillo.|新しいラジオはポケットに入る。|新收音机能装进口袋。
Mit Batterie?|With battery?|Avec la pile ?|Con la pila?|¿Con pila?|電池込み？|连电池？
Mit Batterie. Nur der Empfang bleibt draußen.|Battery too. Reception stays outside.|Oui. La réception reste dehors.|Sì. Il segnale resta fuori.|Sí. La señal se queda fuera.|電池込み。電波は外。|连电池。信号留在外头。
Dann stell die Tasche ans Fenster.|Put the pocket by the window.|Pose la poche à la fenêtre.|Metti la tasca alla finestra.|Pon el bolsillo en la ventana.|窓際にポケットを置こう。|口袋放窗边吧。
`)

shopScene('carPool',`
Seit Benzin so teuer ist, fahren wir zusammen.|Petrol’s dear, so we share a ride.|Avec le prix de l’essence on partage la voiture.|Con la benzina cara dividiamo l’auto.|Con la gasolina cara compartimos coche.|ガソリンが高いから相乗り。|油价贵就拼车。
Wer sitzt vorne?|Who sits up front?|Qui s’assied devant ?|Chi sta davanti?|¿Quién va delante?|前席は誰？|谁坐前面？
Die Person mit dem Stadtplan.|Whoever holds the map.|La personne avec le plan.|Chi ha la cartina.|Quien lleva el mapa.|地図係。|拿地图的。
Und hinten?|And in back?|Et derrière ?|E dietro?|¿Y detrás?|後ろは？|后面呢？
Die wissen den Weg.|Those who know the way.|Ceux qui connaissent le chemin.|Chi conosce la strada.|Los que saben el camino.|道を知ってる人。|认路的。
Natürlich.|Of course.|Évidemment.|Certo.|Claro.|そりゃそうだ。|果然。
`)

shopScene('cassette',`
Leihst du mir deinen Bleistift?|Lend me your pencil?|Tu me prêtes ton crayon ?|Mi presti la matita?|¿Me prestas el lápiz?|鉛筆貸して。|借支铅笔？
Zum Schreiben etwa?|For writing, surely?|Pour écrire, peut-être ?|Per scrivere magari?|¿Para escribir acaso?|まさか書くため？|用来写字？
Meine Kassette hat Bandsalat.|My cassette tape’s tangled.|Ma cassette s’est déroulée.|Il nastro si è ingarbugliato.|Se enredó la cinta del casete.|カセットのテープが絡んだ。|磁带绞了。
Dann nimm den sechseckigen.|Take the hexagonal one.|Prends celui à six côtés.|Prendi quella esagonale.|Coge el hexagonal.|六角のを使って。|拿六角那支。
`)

shopScene('homeComputer',`
Mein Sohn hat einen Heimcomputer.|My son’s got a home computer.|Mon fils a un micro-ordinateur.|Mio figlio ha un computer a casa.|Mi hijo tiene un ordenador en casa.|息子が家庭用コンピューターを買った。|儿子买了家用电脑。
Was rechnet der?|What’s it calculating?|Il calcule quoi ?|Cosa calcola?|¿Qué calcula?|何を計算？|算什么？
Wie lange er für einen zweiten sparen muss.|How long to save for another one.|Le temps d’épargner pour un deuxième.|Quanto risparmiare per un altro.|Cuánto tardará en ahorrar para otro.|二台目までの貯金期間。|多久攒够第二台的钱。
Und das Ergebnis?|And the answer?|Et le résultat ?|E il risultato?|¿Y el resultado?|答えは？|答案呢？
Das lädt noch.|Still loading.|Ça charge encore.|Caricamento in corso.|Sigue cargando.|まだ読み込み中。|还在读取。
Wir haben Zeit.|We’ve got time.|On a le temps.|Abbiamo tempo.|Tenemos tiempo.|時間はあるね。|有的是时间。
`)

shopScene('floppy',`
Auf eine Diskette passt ein ganzer Ordner.|A floppy holds a whole binder.|Un classeur entier sur une disquette.|Un raccoglitore su un dischetto.|Un archivador entero en un disquete.|フロッピー一枚でファイル一冊分。|软盘能装下整本文件夹。
Und wohin mit der Diskette?|Where do we keep the floppy?|Où ranger la disquette ?|Dove va il dischetto?|¿Dónde va el disquete?|フロッピーの置き場は？|软盘放哪儿？
Die hefte ich ab.|I’ll file it away.|Je vais la classer.|Lo archivio.|Lo archivo.|とじておく。|归档。
Dafür brauchen wir einen Ordner.|We’ll need a binder.|Il faut un classeur.|Serve un raccoglitore.|Hace falta un archivador.|ファイルが要るね。|得有本文件夹。
`)

shopScene('dialTone',`
Ich war gestern im Internet.|I went online yesterday.|Hier j’étais sur Internet.|Ieri ero su Internet.|Ayer entré en internet.|昨日ネットにつないだ。|昨天上网了。
Und wie war’s?|How was it?|C’était comment ?|Com’era?|¿Cómo fue?|どうだった？|感觉如何？
Laut beim Einwählen.|Loud when dialling up.|Bruyant à la connexion.|Rumoroso alla connessione.|Ruidoso al conectar.|接続音が大きい。|拨号声很吵。
Ich hab versucht, dich anzurufen.|I tried to call you.|Je voulais t’appeler.|Ho provato a chiamarti.|Intenté llamarte.|電話かけたんだけど。|我给你打了电话。
Und bist du durchgekommen?|Did you get through?|Tu as réussi à me joindre ?|Ha funzionato?|¿Pudiste llamar?|つながった？|打通了吗？
Heute früh.|This morning.|Ce matin.|Stamattina.|Esta mañana.|今朝ね。|今天早上。
`)

shopScene('faxPaper',`
Die Schrift auf dem Fax ist weg.|The fax went blank.|Le fax s’est effacé.|Il fax è sbiadito.|El fax se ha borrado.|ファクスの文字が消えた。|传真上的字没了。
Wann kam das?|When did it arrive?|Il date de quand ?|Quando è arrivato?|¿Cuándo llegó?|いつの？|什么时候收到的？
Letzten Sommer.|Last summer.|De l’été dernier.|L’estate scorsa.|El verano pasado.|去年の夏。|去年夏天。
Zum Glück hab ich gleich eine Kopie gemacht.|Good thing I copied it straight away.|Heureusement que je l’ai copié tout de suite.|Per fortuna ho fatto subito una copia.|Menos mal que lo copié enseguida.|すぐコピーしておいてよかった。|幸好我当时就复印了。
`)

shopScene('messageLimit',`
Ich hab eine Kurznachricht bekommen.|Got a text message.|J’ai reçu un SMS.|Ho ricevuto un SMS.|Me llegó un mensaje de texto.|短いメールが来た。|收到短信了。
Von wem kam die?|Who sent it?|De qui ?|Da chi era?|¿De quién era?|誰から来た？|谁发的？
Vom Chef. „Bitte kurz melden.“|The boss. “Brief update please.”|Du patron. « Bref rapport SVP. »|Il capo. «Breve rapporto.»|Del jefe. «Informe breve».|社長。「簡潔に報告せよ」|老板。“简短汇报。”
Wie kurz war deine Antwort?|How brief was your reply?|Réponse brève ?|Quanto hai scritto?|¿Cómo de breve respondiste?|返信はどれだけ短く？|回得多简短？
„Hier.“|“Here.”|« Ici. »|«Qui.»|«Aquí».|「在席」。|“在。”
Beförderung in Sicht.|Promotion coming up.|Promotion en vue.|Promozione in vista.|Ascenso a la vista.|昇進しそう。|升职有望。
`)

shopScene('streetMap',`
Das Navi kennt jetzt unser Werk.|Satnav knows our plant now.|Le GPS connaît l’usine.|Il navigatore conosce la fabbrica.|El GPS ya conoce la fábrica.|ナビが工場を覚えた。|导航认识咱厂了。
Findet es auch die Einfahrt?|Finds the driveway too?|Et l’entrée aussi ?|Anche l’ingresso?|¿Encuentra la entrada?|入口もわかる？|找得到入口吗？
Es sagt, ich hätte mein Ziel erreicht.|It says I’ve arrived.|Il dit destination atteinte.|Dice destinazione raggiunta.|Dice destino alcanzado.|「目的地です」って。|提示已到目的地。
Wo stehst du dann?|Where does that leave you?|Et tu es où ?|Dove ti lascia?|¿Dónde te deja?|どこに着いた？|人在哪儿？
Auf der anderen Seite vom Kanal.|Across the canal.|De l’autre côté du canal.|Dall’altra parte del canale.|Al otro lado del canal.|運河の向こう。|运河对岸。
Besorg ein Boot.|Get a boat.|Achète une barque.|Prendi una barca.|Consigue una barca.|船を買おう。|买条船吧。
`)

shopScene('phoneLens',`
Warum fotografierst du dein Mittagessen?|Why photograph your lunch?|Pourquoi photographier ton repas ?|Perché fotografi il pranzo?|¿Por qué le haces fotos al almuerzo?|なぜ昼食を撮る？|干吗拍午饭？
Damit ich morgen weiß, was es gab.|So I remember tomorrow what I had.|Pour savoir demain ce que j’ai mangé.|Per ricordarlo domani.|Para recordarlo mañana.|明日何を食べたか思い出すため。|明天能记得吃了啥。
Vergisst du das so schnell?|Forget that fast?|Tu oublies si vite ?|Dimentichi così presto?|¿Se te olvida tan rápido?|もう忘れるの？|这么快就忘？
Das Foto geht an die Einkaufsliste.|Photo goes on my shopping list.|La photo va dans ma liste de courses.|La foto va nella lista della spesa.|La foto va a la lista de la compra.|買い物リストに貼るんだ。|照片要放购物清单上。
`)

shopScene('chatGroup',`
Wie heißt die neue Gruppe auf dem Handy?|New phone group’s name?|Le nom du nouveau groupe sur le portable ?|Nome del gruppo sul telefono?|¿Cómo se llama el grupo del móvil?|新しいグループ名は？|手机新群叫什么？
„Nur wichtige Meldungen“.|“Important messages only.”|« Messages importants uniquement ».|«Solo messaggi importanti».|«Solo mensajes importantes».|「重要連絡のみ」。|“仅限重要通知”。
Warum blinkt es dauernd?|Why’s it flashing constantly?|Pourquoi ça clignote sans arrêt ?|Perché lampeggia sempre?|¿Por qué parpadea tanto?|ずっと光ってるね。|怎么一直闪？
Jemand hat Geburtstag.|Someone’s birthday.|Un anniversaire.|Un compleanno.|Un cumpleaños.|誕生日の人がいる。|有人过生日。
Und alle gratulieren?|Everyone wishing them well?|Tout le monde félicite ?|Tutti fanno gli auguri?|¿Todos felicitan?|みんなでお祝い？|都在祝贺？
Sogar der Pförtner schickt Torten.|Even the gatekeeper sends cakes.|Même le gardien envoie des gâteaux.|Perfino il portiere manda torte.|Hasta el portero manda tartas.|門番までケーキを送ってる。|门卫也在发蛋糕。
`)

shopScene('scooterPark',`
Mein Roller meldet, ich hätte falsch geparkt.|My scooter says I parked wrong.|Ma trottinette signale un mauvais stationnement.|Il monopattino dice che ho parcheggiato male.|Mi patinete dice que aparqué mal.|電動キックボードから駐車違反の通知。|电动滑板车说我停错了。
Wo steht er?|Where is it?|Tu l’as garée où ?|Dove sta?|¿Dónde está?|どこに置いた？|停哪儿了？
Im Fahrradständer.|In the bicycle rack.|Dans le râtelier à vélos.|Nella rastrelliera.|En el aparcabicis.|自転車用のラック。|自行车架里。
Und dein Rad?|And your bike?|Et ton vélo ?|E la bici?|¿Y tu bici?|自転車は？|你的自行车呢？
Daneben.|Next to it.|À côté.|Accanto.|Al lado.|隣。|旁边。
Das meldet sich wenigstens nicht.|At least that won’t complain.|Lui ne dira rien.|Almeno lei non protesta.|Al menos ella no protesta.|そっちは文句言わないね。|至少它不会投诉。
`)

shopScene('videoCall',`
Die Besprechung war heute per Video.|Meeting by video today.|Réunion en vidéo aujourd’hui.|Riunione in video oggi.|Reunión por vídeo hoy.|今日はビデオ会議。|今天视频开会。
Auch der Rundgang?|Tour too?|La visite aussi ?|Anche il giro?|¿También la visita?|見学も？|参观也视频？
Den hab ich mit dem Telefon gemacht.|I used my phone for that.|Avec mon téléphone.|Col telefono.|Con mi teléfono.|スマホでね。|我用手机拍的。
Hat oben jemand die Halle gesehen?|Did management see the hall?|La direction a vu l’atelier ?|La direzione ha visto il reparto?|¿Vieron la nave desde dirección?|上は工場を見た？|楼上看到厂房了吗？
Vor allem mein linkes Ohr.|Mostly my left ear.|Surtout mon oreille gauche.|Soprattutto il mio orecchio sinistro.|Sobre todo mi oreja izquierda.|主に私の左耳。|主要是我的左耳。
Dann haben sie wenigstens zugehört.|At least they listened.|Au moins ils ont écouté.|Almeno hanno ascoltato.|Al menos escucharon.|少しは耳を傾けたかな。|至少有耳朵听了。
`)

// These are complete conversations. The same colleagues can meet again after a later payday.
shopScene('payLesson',`
Du kriegst mehr als ich.|You’re on more than I am.|Tu gagnes plus que moi.|Prendi più di me.|Cobras más que yo.|君のほうが給料が高いね。|你的工资比我还高。
Dabei lernst du mich an.|And you’re training me.|Et c’est toi qui me formes.|E mi insegni tu il mestiere.|Y me estás enseñando tú.|教えてくれるのは先輩なのに。|可我还得跟你学呢。
Heute zeig ich dir den Betrieb.|Today I’ll show you round.|Aujourd’hui, je te montre l’usine.|Oggi ti mostro la fabbrica.|Hoy te enseño la fábrica.|今日は工場を案内するよ。|今天我带你看厂子。
Morgen zeig ich dir meine Bewerbung.|Tomorrow I’ll show you my cover letter.|Demain, je te montre ma lettre de motivation.|Domani ti mostro la mia domanda d’assunzione.|Mañana te enseño mi carta de presentación.|明日は私が履歴書の書き方を教えます。|明天我教你写求职信。
`)

shopScene('lessonOver',`
Deine Bewerbung kannst du behalten.|You can keep that cover letter.|Tu peux garder ta lettre de motivation.|Puoi tenerti la domanda d’assunzione.|Ya puedes guardar la carta.|履歴書の件、もういいよ。|求职信不用给我看了。
Haben sie den Lohn angeglichen?|Did they bring your pay up?|Ils ont rattrapé l’écart ?|Ti hanno adeguato la paga?|¿Ya te han subido el sueldo?|給料、追いつきました？|工资赶上了？
Ja. Ich darf hierbleiben.|Yes. I get to stay here.|Oui. Je peux rester ici.|Sì. Posso restare qui.|Sí. Me quedo aquí.|うん。ここにいられるよ。|嗯，能留下了。
Gut. Ich hab noch Fragen.|Good. I’ve still got questions.|Tant mieux. J’ai encore des questions.|Meno male. Ho ancora delle domande.|Menos mal. Aún tengo dudas.|よかった。まだ聞きたいことが。|太好了，我还有好多要问的。
`)

shopScene('foldedNote',`
Mehr Lohn. Einfach so.|A raise. Out of the blue.|Une augmentation. Comme ça.|Un aumento. Così, di colpo.|Una subida. Sin pedirla.|頼む前に昇給だ。|还没开口就涨工资了。
Und dein Antrag auf mehr Lohn?|What about your written request?|Et ta demande d’augmentation ?|E la lettera per chiedere l’aumento?|¿Y tu solicitud de aumento?|じゃあ、昇給願いは？|那你写的加薪申请呢？
Hab ihn wieder eingesteckt.|Back in my pocket.|Remise dans ma poche.|Di nuovo in tasca.|Me la he vuelto a guardar.|ポケットに戻した。|又揣兜里了。
Heb ihn auf. Hinten ist noch frei.|Keep it. The back’s still blank.|Garde-la. Le dos est vierge.|Tienila. Dietro è bianca.|Guárdala. El dorso está en blanco.|取っときなよ。裏は白紙だ。|留着吧，背面还空着呢。
`)

shopScene('scrapPaper',`
Weißt du noch meinen Lohnantrag?|Remember my letter asking for a raise?|Tu te souviens de ma demande de hausse ?|Ricordi la mia lettera per l’aumento?|¿Recuerdas mi carta del aumento?|あの昇給願い、覚えてる？|还记得我那张加薪申请吗？
Jetzt, wo’s so schlecht läuft?|With business this bad?|En pleine mauvaise passe ?|Con gli affari che vanno così male?|¿Ahora que va tan mal la cosa?|こんなに苦しい時に？|生意这么差，你现在提？
Hinten schreib ich auf, wer bleibt.|I’m listing who’s staying on the back.|Au dos, je note qui reste.|Sul retro segno chi resta.|Detrás apunto quién se queda.|裏に、残る人の名前を書くんだ。|我在背面记下谁愿意留下。
Schreib mich gleich unter dich.|Put me right under your name.|Mets mon nom juste sous le tien.|Scrivi il mio nome sotto il tuo.|Ponme justo debajo de ti.|君の名前の下に私も。|把我写在你下面。
`)

shopScene('orderPad',`
Wir machen wieder Gewinn.|We’re turning a profit again.|On refait des bénéfices.|Siamo di nuovo in attivo.|Volvemos a tener beneficios.|また黒字だね。|厂里又赚钱了。
Hast du unsere Liste noch?|Still got our list?|Tu as encore notre liste ?|Hai ancora il nostro elenco?|¿Aún tienes nuestra lista?|あの名簿、まだある？|那张名单还在吗？
Jetzt stehen Aufträge drunter.|There are orders under our names now.|J’ai mis les commandes en dessous.|Ora sotto ci sono gli ordini.|Debajo he apuntado los pedidos.|名前の下は注文の控えだよ。|咱们名字下面都记上订单了。
Gut, dass wir geblieben sind.|Glad we stayed.|On a bien fait de rester.|Meno male che siamo rimasti.|Menos mal que nos quedamos.|残ってよかったね。|幸好咱俩留下了。
`)

shopScene('soupClause',`
Ich hab fürs Mittagessen unterschrieben.|I signed for lunch.|J’ai signé pour le déjeuner.|Ho firmato per il pranzo.|Firmé por el almuerzo.|昼食付きで調印したよ。|我签了管午饭的协议。
Gustav will noch eine Unterschrift.|Gustav wants another signature.|Gustav veut une autre signature.|Gustav vuole un’altra firma.|Gustav pide otra firma.|グスタフがもう一筆ほしいって。|古斯塔夫还要你签个字。
Für den Nachschlag?|For seconds?|Pour le rab ?|Per il bis?|¿Para repetir?|おかわりの分？|添饭还得签？
Auf seiner Kochmütze.|On his chef’s hat.|Sur sa toque.|Sul cappello da cuoco.|En su gorro de cocinero.|コック帽にサインだって。|签在他的厨师帽上。
`)

shopScene('backInside',`
Die Streikschilder sind eingeräumt.|The picket signs are put away.|Les pancartes de grève sont rangées.|I cartelli dello sciopero sono a posto.|Ya guardé las pancartas de la huelga.|ストの看板、片づけたよ。|罢工的牌子收好了。
Auch das mit den Unterschriften?|Even the one we all signed?|Même celle qu’on a signée ?|Anche quello con le firme?|¿También la que firmamos?|みんなが署名したのも？|签满名字的那块也收了？
Das hängt jetzt innen am Tor.|That one’s inside the gate now.|Elle est au portail, côté cour.|È al cancello, dalla parte interna.|Está en la puerta, por dentro.|あれは門の内側に掛けた。|那块挂在大门里头了。
Schön, mal alle Namen zu lesen.|Nice to read everyone’s name for once.|Ça fait plaisir de lire tous les noms.|Che bello leggere i nomi di tutti.|Da gusto leer todos los nombres.|全員の名前、いい眺めだね。|头一回能把大伙的名字看个遍。
`)
