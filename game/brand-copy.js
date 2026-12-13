'use strict'

// Atlas coordinates refer to the unscaled 1254-pixel proof. The products never replace recipe IDs.
const tradeCopy={}
const modelCards=new Map(),modelFamily=new Map(),buyerNotes=new Map(),notesByProduct=new Map()
function readModels(text) {
  for(const entry of text.trim().split('\n\n')) {
    const [header,...copy]=entry.split('\n')
    const [id,product,launch,x,y,w,h]=header.split(' ')
    const rows=copy.map(line=>line.split('|'))
    const [maker,founder,model,ad,review]=rows.map(r=>r[0])
    if(modelCards.has(id)||!review) throw Error('Invalid model '+id)
    const card={id,product:+product,launch:+launch,crop:[+x,+y,+w,+h],maker,founder,model,ad,review,rows}
    modelCards.set(id,card)
    if(!modelFamily.has(+product)) modelFamily.set(+product,[])
    modelFamily.get(+product).push(card)
  }
}
readModels(`
tomato 0 1950 24 11 256 289
Konserven Krempel|Campan & Sons|Conserves Cambelle|Conserve Campanella|Conservas Campana|カネベル缶詰|康贝罐头
Klara Krempel|Clara Campan|Claire Cambelle|Chiara Campanella|Clara Campana|金井トマ子|康小茄
Tomatissimo 50|Soup-er 50|Tomate Minute 50|Pomodorissimo 50|Tomatísimo 50|トマト一番50|番茄五〇
Die rote Tomate auf der Dose spart das Probieren beim Einkaufen.|The red tomato on the tin saves tasting it in the shop.|La tomate rouge sur la boîte évite la dégustation en magasin.|Il pomodoro rosso sulla latta evita l'assaggio in negozio.|El tomate rojo de la lata ahorra probarla en la tienda.|赤いトマトが目印。売り場で味見は要りません。|看准罐上的红番茄，买前不用开罐尝。
Die Dose hielt dicht. Über den Inhalt waren sich alle einig, bis jemand den Öffner fand.|The tin held tight. Everyone agreed on the contents until someone found the opener.|La boîte est étanche. Le contenu a fait l'unanimité jusqu'à ce qu'on trouve l'ouvre-boîte.|La latta tiene. Tutti d'accordo sul contenuto finché non è spuntato l'apriscatole.|Cierre perfecto. Todos de acuerdo sobre el contenido hasta que apareció el abrelatas.|密閉は完璧。缶切りが見つかるまで中身の評判も満場一致だった。|罐封得很严。众人对内容物的评价也很一致，直到有人找来开罐器。

cafe 10 1950 332 3 251 305
Möbel Lange Bank
Leni Lange
Kaffeehaus 14½|Coffeehouse 14½|Bistrot 14½|Caffè 14½|Café 14½|喫茶14号半|咖啡座十四号半
Das Holz ist gebogen. Die Rechnung bleibt gerade.|Bent wood. Straight bill.|Bois courbé, addition honnête.|Legno curvo. Conto diritto.|Madera curva, cuenta clara.|曲げるのは木だけ。お勘定はまっすぐ。|木头可以弯，账目得直。
Nach der dritten Stunde bestellten wir noch einen Kaffee. Der Stuhl hatte gewonnen.|Three hours in, we ordered another coffee. The chair won.|Au bout de trois heures, encore un café. La chaise a gagné.|Dopo tre ore un altro caffè. Ha vinto la sedia.|A las tres horas pedimos otro café. Ganó la silla.|三時間後にコーヒーをおかわり。椅子の勝ちだ。|三小时后我们又叫了杯咖啡。椅子赢了。

spectre 12 1956 593 49 360 229
Ruhm & Reuß|Royston & Rollsby|Rôle & Roycelet|Rulli & Reussi|Rueda & Royceño|ルールス・ロイズ|劳思莱仕
Rosa Reuß|Rose Rollsby|Rose Roycelet|Rosa Reussi|Rosa Rueda|ローザ・ロイズ|罗莎·劳
Silver Spectre|Silver Spectre|Spectre d’Argent|Spettro d’Argento|Espectro de Plata|シルバー・スペクター|银幽灵
Unter dem Stern am Kühler hören Sie nur die Uhr. Der Fahrer trägt sie.|Behind the star on the grille you'll only hear a watch. The driver's.|Derrière l'étoile de la calandre, seule la montre du chauffeur se fait entendre.|Dietro la stella sulla calandra si sente solo l'orologio dell'autista.|Tras la estrella de la parrilla solo oirá el reloj del chófer.|グリルの星の後ろで聞こえるのは運転手の腕時計だけ。|星徽之下，您只能听见司机腕表的滴答声。
Die hintere Bank schluckt jede Bodenwelle. Die vordere Bank schluckte beim Preis.|The rear bench absorbed every bump. Our bank manager absorbed the price, eventually.|À l'arrière, la banquette amortit les chocs. À la banque, le prix a fait un choc.|Il sedile assorbe le buche. Il direttore della banca deve ancora assorbire il prezzo.|La banqueta amortigua los baches. El banco aún se repone del precio.|後席は段差を吸収した。銀行は価格の衝撃からまだ立ち直れない。|后座化解了一路颠簸。银行经理还没从车价的冲击里缓过来。

needle 28 1955 953 10 298 290
Säumer & Singerle|Seamster|La Piqueuse|Singerina|Cantora|シンガル|胜家巧
Hedda Saum|Edna Hem|Edith Ourlet|Edda Orlo|Hilda Hilo|縫田ヘム|何巧针
Goldstich 15|Golden Stitch 15|Point d'Or 15|Punto Oro 15|Puntada de Oro 15|金縫い15|金针十五
Schwarzer Lack, goldene Blüten. Sie nähen die Sonntagskleider jetzt werktags.|Black enamel, gold flowers. Make your Sunday best on a weekday.|Laque noire et fleurs d'or. La robe du dimanche se coud en semaine.|Smalto nero e fiori d'oro. L'abito della domenica si cuce in settimana.|Esmalte negro y flores de oro. Cosa de diario su traje de domingo.|黒い漆に金の花。日曜の晴れ着を平日のうちに。|黑漆金花，礼拜天的好衣裳平日就缝好。
Die erste Naht wurde kerzengerade. Wir hätten nur den Ärmel vorher aus der Tasche ziehen sollen.|Our first seam was dead straight. We should have taken the sleeve out of the pocket first.|Première couture bien droite. On aurait dû sortir la manche de la poche avant.|Prima cucitura dritta. Bastava sfilare prima la manica dalla tasca.|Primera costura rectísima. Faltó sacar antes la manga del bolsillo.|初めてでも縫い目は一直線。ポケットから袖を抜いておけばよかった。|第一道线笔直。早知道先把袖子从口袋里抽出来。

ice 37 1966 22 311 266 327
FrigiDame|Fridgeaire|Frigi-Dame|Frigidaria|Frigolinda|フリジ姫|冰丽人
Freya Eis|Freya Frost|Frédérique Gel|Freda Brina|Frida Hielo|氷川フレヤ|冯小冰
Gletscherblau|Glacier Blue|Bleu Glacier|Blu Ghiacciaio|Azul Glaciar|氷河ブルー|冰川蓝
Ein blauer Schrank mit Chromgriff. Der Winter bleibt jetzt in der Küche.|A blue cabinet with a chrome handle. Winter stays in the kitchen.|Un meuble bleu, une poignée chromée. L'hiver reste en cuisine.|Un armadio azzurro con maniglia cromata. L'inverno resta in cucina.|Armario azul y tirador cromado. El invierno se queda en la cocina.|青い扉にクロムの取っ手。冬は台所に常駐します。|蓝柜镀铬把手，让冬天常驻厨房。
Die Butter blieb fest. Der Tester bog zwei Messer und empfahl einen Buttertisch.|The butter stayed firm. Our tester bent two knives and recommended a butter shelf.|Le beurre est resté ferme. Deux couteaux tordus plus tard, on réclame un compartiment à beurre.|Il burro è rimasto duro. Piegati due coltelli, chiediamo uno scomparto per il burro.|La mantequilla siguió dura. Tras doblar dos cuchillos, pedimos mantequillero.|バターは固いまま。ナイフを二本曲げ、専用の棚を提案した。|黄油冻得结实。试用员掰弯两把刀，建议加个黄油格。

willi 24 1978 332 312 250 331
EIKÅ|EIKÅ|EIKÅ|EIKÅ|EIKÅ|エイコー|宜咔
Inga Steck|Inga Pegg|Inga Cheville|Inga Spina|Inga Clavija|インガ・ダボ|英嘉·榫
WILLI|WILLI|WILLI|WILLI|WILLI|ウィリー|威利
Bücherregal und Kleiderschrank in einem. Flach verpackt, kinderleicht aufgebaut.|Bookcase and wardrobe in one. Flat-packed, child's play to build.|Bibliothèque et penderie en un. À plat, montage enfantin.|Libreria e armadio insieme. Pacco piatto, montaggio da bambini.|Librería y armario en uno. Paquete plano, montaje de niños.|本棚兼洋服だんす。平らに届いて組み立ては子供でも簡単。|书架衣柜二合一。平板包装，小孩都会装。
Das Regal stand in zehn Minuten. Dann stellten wir fest, dass die Tür zur Wand aufging.|Up in ten minutes. Then we noticed the door opened towards the wall.|Monté en dix minutes. La porte s'ouvrait côté mur.|Montato in dieci minuti. Poi la porta si apriva verso il muro.|Montado en diez minutos. La puerta abría hacia la pared.|十分で完成。扉は壁に向かって開くと判明。|十分钟装好。然后发现柜门朝墙开。

wash 38 1968 630 320 305 313
Miehler|Mieler|Mielle|Mielina|Mieler|ミーレン|米乐
Milla Lauge|Millie Suds|Mila Lessive|Milla Schiuma|Mila Espuma|泡田ミラ|米拉·泡
Buntomat 60|Colourmatic 60|Couleurmatic 60|Coloromat 60|Colorama 60|色物マチック60|彩洗六〇
Endlich ein Programm, das die ganze Familie durchs Bullauge verfolgt.|At last a programme the whole family watches through the porthole.|Enfin un programme que toute la famille suit à travers le hublot.|Finalmente un programma che tutta la famiglia segue dall'oblò.|Por fin un programa para toda la familia al otro lado del ojo de buey.|一家で丸窓から見守る番組ができました。|终于有了全家都爱隔着圆窗看的节目。
Die Trommel schleudert lautlos. Erst die Münzen aus der Hosentasche brachten Leben in die Sendung.|Silent spin. Trouser-pocket coins finally livened up the show.|Essorage silencieux. La monnaie oubliée a réveillé l'émission.|Centrifuga silenziosa. Solo gli spiccioli hanno ravvivato lo spettacolo.|Centrifugado silencioso. Las monedas del bolsillo animaron el programa.|脱水は静か。ズボンの小銭が番組を盛り上げた。|脱水很安静。裤兜里的硬币让节目热闹了起来。

screen 39 1975 949 306 296 329
Gründlich Funk|Grundley Radio|Télé Gründi|Gründilà|Radio Gründez|グルンディック|根迪电视
Theo Röhre|Theo Tube|Théo Tube|Teo Valvola|Teo Tubo|管野テオ|陶显像
Farbton 75|TrueHue 75|Nuance 75|Tinta 75|Tono 75|色彩75|彩调七五
Zwei Antennen, ein Walnussgehäuse. Sehen Sie jetzt, wie rot der Minister wird.|Twin aerials, walnut case. See just how red the minister goes.|Deux antennes, un coffret noyer. Admirez le ministre rougir en couleurs.|Due antenne, mobile in noce. Guardi il ministro arrossire a colori.|Dos antenas, caja de nogal. Vea cómo se sonroja el ministro.|二本のアンテナとクルミの箱。大臣の赤面もカラーでどうぞ。|双天线，胡桃木外壳。部长脸红也能看个真切。
Wir fanden die richtige Hautfarbe. Leider erst nach dem Wetterbericht.|We found the right skin tone. Unfortunately after the forecast.|On a trouvé le bon teint. Après la météo, hélas.|Trovato il colorito giusto. Purtroppo dopo il meteo.|Dimos con el tono de piel. Lástima que ya terminó el tiempo.|肌の色がちょうどよくなった。天気予報はもう終わっていた。|肤色终于调对了，可惜天气预报已经播完。

wolf1 12 1974 1 677 312 222
Wolfswerk|Wolfsworks|Loupmobile|Lupomobile|Lobomóvil|ヴォルフ工業|狼堡汽车
Wilma Wolf|Wilma Wolf|Wilma Loup|Vilma Lupi|Vilma Lobo|ヴィルマ・ヴォルフ|薇玛·沃尔夫
Kolf I|Kolf I|Kolf I|Kolf I|Kolf I|コルフⅠ|科尔夫一代
Runde Augen, eckiges Heck. Die Lücke vor dem Bäcker gehört Ihnen.|Round eyes, square hatch. That gap outside the bakery is yours.|Yeux ronds, hayon carré. La place devant la boulangerie est à vous.|Occhi tondi, portellone squadrato. Il posto davanti al forno è suo.|Ojos redondos, portón cuadrado. El hueco ante la panadería es suyo.|丸い目に角張った後ろ姿。パン屋の前の隙間はあなたのもの。|圆眼方尾，面包房前那点空当归您了。
Vier Leute und ein Kasten fanden Platz. Über die Zugehörigkeit des fünften wurde abgestimmt.|Room for four and a crate. The fifth passenger's membership went to a vote.|Quatre personnes et une caisse. L'admission du cinquième a été soumise au vote.|Posto per quattro e una cassa. Il quinto è stato messo ai voti.|Cabían cuatro y una caja. El quinto ocupante se sometió a votación.|四人と木箱は乗った。五人目を乗せるかは多数決に。|坐下四人又装了一箱。第五个人能否上车交付表决。

pear 45 1984 315 654 295 261
Obstwerk|Orchard Systems|Le Verger|Frutteto|Frutal|果樹園計算機|果园电脑
Stefan Kernobst|Steve Pips|Stéphane Pépin|Stefano Semi|Esteban Pepita|スティーブ・タネ|史蒂夫·果核
Birne II|Pear II|Poire II|Pera II|Pera II|ペアⅡ|梨子二代
Bunte Birne am Gehäuse. Ein eigener Rechner für jeden Küchentisch.|Rainbow pear on the case. A personal computer for every kitchen table.|Poire arc-en-ciel en façade. Un ordinateur pour chaque table de cuisine.|Pera arcobaleno sul guscio. Un computer per ogni tavolo di cucina.|Pera multicolor en la carcasa. Un ordenador para cada mesa de cocina.|筐体に虹色の洋梨。どの食卓にも一台を。|机身一颗彩梨，每家餐桌一台电脑。
Das Haushaltsbuch rechnete in Sekunden vor, dass wir uns den Rechner nicht leisten konnten.|In seconds the household budget proved we couldn't afford the computer.|En quelques secondes le budget familial a prouvé qu'on n'avait pas les moyens de l'acheter.|In pochi secondi il bilancio di casa ha provato che non potevamo permettercelo.|En segundos el presupuesto demostró que no podíamos permitirnos el ordenador.|家計簿は数秒で、この計算機を買う余裕がなかったと証明した。|家用账本几秒钟就算出，我们买不起这台电脑。

wolf2 12 1983 619 676 344 227
Wolfswerk
Wilma Wolf
Kolf II|Kolf II|Kolf II|Kolf II|Kolf II|コルフⅡ|科尔夫二代
Gleiche Raute, breitere Schultern, eckige Augen. Jetzt darf die Familie mit.|Same diamond, broader shoulders, square eyes. Bring the family this time.|Même losange, épaules larges, yeux carrés. Emmenez la famille.|Stesso rombo, spalle larghe e occhi quadri. Stavolta porti la famiglia.|Mismo rombo, más ancho y ojos cuadrados. Ahora cabe la familia.|おなじ菱形、広い肩、四角い目。今度は家族もご一緒に。|菱徽没变，肩宽了，眼方了。这回全家都能来。
Die Fahrt ist ruhiger. Der Parkplatz vor dem Bäcker ist allerdings nicht mitgewachsen.|A smoother ride. The gap outside the bakery hasn't grown with it.|Conduite plus douce. La place devant la boulangerie n'a pas grandi.|Marcia più dolce. Il posto davanti al forno però non è cresciuto.|Más suave. La plaza ante la panadería no ha crecido.|乗り心地は改善。パン屋の前の隙間は広くならなかった。|车更稳了，可面包房前的空当没跟着长大。

mobile 48 1993 989 635 229 296
Nokling|Nokio|Nokiaou|Nocchia|NokíaYa|ノキリン|诺铃
Pekka Kling|Pekka Bell|Pekka Sonne|Pekka Squillo|Pekka Timbre|ペッカ・リン|佩卡·铃
331½|331½|331½|331½|331½|331半|三三一半
Blaue Schale, echte Tasten. Ihre Tasche klingelt, wo früher die Zelle stand.|Blue shell, real buttons. Your pocket rings where the phone box used to be.|Coque bleue, vraies touches. Votre poche sonne à la place de la cabine.|Scocca blu, tasti veri. La cabina ora squilla in tasca.|Carcasa azul, teclas de verdad. La cabina suena en el bolsillo.|青い外装と本物のボタン。電話ボックスの代わりにポケットが鳴ります。|蓝色机壳，实打实的按键。电话亭搬进了口袋。
Der erste Sturz blieb folgenlos. Für den Boden bestellen wir eine neue Fliese.|The first drop left no damage. We've ordered a replacement floor tile.|Aucun dégât à la première chute. On a commandé un nouveau carreau pour le sol.|Indenne alla prima caduta. Per il pavimento abbiamo ordinato una piastrella.|Sobrevivió a la primera caída. Para el suelo pedimos otra baldosa.|初めて落としても無傷だった。床には替えのタイルを注文した。|头回摔下去毫发无伤。地板砖已订了块新的。

touch 55 2009 27 948 247 295
Obstwerk
Stefan Kernobst
iBirne|iPear|iPoire|iPera|iPera|アイペア|爱梨
Glas bis zum Rand. Das Obst am Telefon erkennt jetzt Ihren Finger.|Glass to the edge. The fruit on your phone knows your finger now.|Du verre jusqu'au bord. Le fruit reconnaît votre doigt.|Vetro fino al bordo. La frutta riconosce le dita.|Cristal hasta el borde. La fruta reconoce su dedo.|縁までガラス。電話の果物が指を覚えます。|玻璃一直铺到边，手机上的水果认识您的手指。
Die glatte Scheibe bekam beim Auspacken schon ihre erste persönliche Note. Einen Daumenabdruck.|The smooth screen got its first personal touch straight out of the box. A thumbprint.|Personnalisé dès l'ouverture. Une empreinte de pouce sur la vitre.|Appena aperta la scatola, primo tocco personale sul vetro. Il pollice.|Recién abierto, primer toque personal en la pantalla. Una huella.|開封と同時にガラスが自分仕様になった。親指の跡だ。|刚开盒，屏幕就有了个性标记。一个拇指印。

watt 53 2008 281 991 346 214
Reich & Weite E-Mobile
Ilse Reich
Modell Watt|Model Watt|Modèle Watt|Modello Watt|Modelo Vatio|モデルワット|瓦特型
Blauer Lack, gelber Blitz. Die Nachbarn hören nur noch das Garagentor.|Blue paint, yellow bolt. The neighbours only hear the garage door.|Peinture bleue, éclair jaune. Les voisins n'entendent que le garage.|Blu con fulmine giallo. I vicini sentono solo la porta del garage.|Azul con rayo amarillo. Los vecinos solo oyen el garaje.|青い車体に黄色い稲妻。近所に響くのは車庫の扉だけ。|蓝车黄闪电，邻居只听得见车库门。
Bei der Probefahrt hörten wir erstmals, was die Kinder auf der Rückbank besprechen.|For the first time on a test drive we heard what the children discuss in the back.|Pour une fois on a entendu ce que disaient les enfants à l'arrière.|Al collaudo abbiamo sentito per la prima volta i bambini sul sedile posteriore.|Por primera vez en la prueba oímos a los niños del asiento trasero.|試乗中、後席で子供たちが何を話しているか初めて聞こえた。|头一回试车听清了后排孩子在议论什么。

duck 56 2011 628 940 295 295
Schichtwerk|Layer by Layer|Couche à Couche|Strato su Strato|Capa a Capa|積層工房|层层工坊
Ella Lage|Ella Layer|Ella Strate|Ella Strato|Ella Capa|重田エラ|艾拉·层
Entomat|Duck-o-Matic|Canardomatic|Paperomatic|Patomático|アヒルマチック|鸭立印
Eine orange Spule, tausend Möglichkeiten. Eine davon schwimmt.|One orange spool, a thousand possibilities. One of them floats.|Une bobine orange, mille possibilités. L'une flotte.|Un rocchetto arancio, mille possibilità. Una galleggia.|Una bobina naranja, mil posibilidades. Una flota.|オレンジのリールに千の可能性。一つは浮かびます。|一卷橙丝，千种可能。有一种能浮起来。
Den fehlenden Drehknopf kann das Gerät selbst drucken. Zum Starten fehlt der Drehknopf.|It can print its missing knob. We need the knob to start it.|Il imprime le bouton manquant. Il faut le bouton pour démarrer.|Stampa da sola la manopola mancante. Per avviarla serve la manopola.|Imprime su propio mando. Para arrancar falta el mando.|足りないつまみは印刷できる。開始するにはつまみが要る。|它能把缺的旋钮打出来。开机得先有旋钮。

drone 57 2016 926 956 324 268
Paketzon|Parmazon|Colizon|Pacchetzon|Paqzon|ハコゾン|包马逊
Dora Luft|Dora Air|Dora Vol|Dora Aria|Dora Aire|空野ドラ|朵拉·风
Primus Air|Primus Air|Primus Air|Primus Air|Primus Air|プリムスエア|先飞达
Vier Propeller. Die Ware ist vor dem Paketboten da.|Four propellers. Your goods arrive before the courier.|Quatre hélices. Le colis arrive avant le livreur.|Quattro eliche. Il pacco arriva prima del corriere.|Cuatro hélices. El paquete llega antes del repartidor.|プロペラ四枚。配達員より荷物が先に着きます。|四个螺旋桨，货比快递员先到。
Die Zustellung aufs Dach klappte. Wir warten auf die Leiter aus der zweiten Bestellung.|Rooftop delivery went well. We're waiting for the ladder we ordered next.|Livré sur le toit. On attend l'échelle commandée ensuite.|Consegna sul tetto riuscita. Attendiamo la scala del secondo ordine.|Entrega perfecta en el tejado. Esperamos la escalera del siguiente pedido.|屋根への配達は成功。次に頼んだはしごを待っている。|屋顶签收成功。现在等第二单的梯子。
`)


// A handwriting sample is an aside, never a hidden acceptance test.
function readCases(rows) {
  for(const row of rows.trim().split('\n')) {
    if(!row.trim()) continue
    const [header,...copy]=row.split('|')
    const [id,index,kind]=header.split(' ')
    const product=+index
    if(buyerNotes.has(id)||!kind) throw Error('Invalid request '+id)
    const note={id,product,kind,copy}
    buyerNotes.set(id,note)
    if(!notesByProduct.has(product)) notesByProduct.set(product,[])
    notesByProduct.get(product).push(note)
  }
}
readCases(`
family 0 use|@order0
keys 1 parts|@order1
sorry 2 use|@order2
coffee 3 use|@order3
payroll 4 parts|@order4
snooze 5 parts|@order5
knots 9 finish|@order9
wait 10 use|@order10
mileage 11 use|@order11
leather 12 finish|@order12
range 13 tolerance|@order13
baptism 14 time|@order14
wash 16 tolerance|@order16
collar 17 tolerance|@order17
sun 18 time|@order18
badge 20 use|@order20
files 23 parts|@order23
scale 6 tolerance|Die Null bitte in die Mitte. Auch wir liegen gelegentlich darunter.|Put zero in the middle. Sometimes even we fall below it.|Le zéro au milieu. Même nous passons parfois en dessous.|Zero al centro. Capita anche a noi di scendere sotto.|El cero en medio. A veces hasta nosotros bajamos de él.|ゼロは中央に。うちだってたまにはマイナスです。|零放中间。我们偶尔也会跌破零。
watts 7 use|Wir messen jetzt, was der alte Zähler selbst verbraucht.|We're measuring what the old meter itself consumes.|On mesure la consommation du vieux compteur lui-même.|Misuriamo quanto consuma il vecchio contatore.|Vamos a medir cuánto gasta el propio contador viejo.|古い計器自体の消費電力を測ります。|这回要测老电表自己耗多少电。
loop 8 parts|Gibt es eine Rücknahme für das Rücknahmemodul?|Do you take back the take-back module?|Vous reprenez le module de reprise ?|Ritirate anche il modulo di ritiro?|¿Recogen también el módulo de recogida?|回収装置の回収もありますか。|回收模块也回收吗？
span 15 tolerance|Die Halle ist schon vermessen. Bitte nicht wieder bis zur falschen Wand.|We've measured the hall. Please use the right wall this time.|L'atelier est mesuré. Prenez le bon mur cette fois.|Capannone misurato. Stavolta fino al muro giusto.|Nave ya medida. Esta vez hasta la pared correcta.|工場は採寸済み。今度は正しい壁までお願いします。|厂房量好了。这回别又量到另一堵墙。
tread 19 finish|Ein gleichmäßiges Profil, bitte. Der Fuhrparkleiter erkennt seine Reifen am Abdruck im Blumenbeet.|Even tread, please. The fleet manager knows his tyres by the flowerbed prints.|Sculpture régulière. Le chef du parc reconnaît ses pneus dans les parterres.|Battistrada uniforme. Il capo riconosce le gomme dalle impronte nelle aiuole.|Dibujo uniforme. El jefe reconoce las huellas en el jardín.|溝は均一に。車両係長は花壇の跡でタイヤを見分けます。|花纹要匀。车队长看花坛的印子就认得自己的胎。
idle 21 tolerance|Im Leerlauf darf der Kaffee auf der Haube keine Wellen schlagen.|Coffee on the bonnet should stay still at idle.|Au ralenti, le café posé sur le capot ne doit pas trembler.|Al minimo il caffè sul cofano non deve fare onde.|Al ralentí no debe temblar el café del capó.|アイドリングでもボンネットのコーヒーが波立たないように。|怠速时，引擎盖上的咖啡不能起波纹。
bell 22 parts|Klingeln bitte montiert. Der letzte Karton läutet immer noch im Lager.|Fit the bells. The last box still rings in stores.|Sonnettes montées, merci. Le dernier carton sonne encore au dépôt.|Campanelli montati. L'ultimo cartone suona ancora in magazzino.|Timbres montados. La última caja aún suena en el almacén.|ベルは取り付けて。前の箱は倉庫でまだ鳴っています。|车铃请装好。上回那箱在库房里还响。
hanger 24 parts|Die Kleiderstange fehlte. Wir hatten nur die Kleider zum Aufhängen.|The rail was missing. All we had to hang were the clothes.|Il manquait la tringle. Les vêtements, eux, étaient là.|Mancava l'asta. I vestiti da appendere c'erano.|Faltaba la barra. Ropa para colgar sí teníamos.|ハンガー棒がありません。掛ける服だけはあります。|少了挂衣杆。要挂的衣服倒是齐的。
roll 25 packing|Rollen bitte gegen Wegrollen sichern. Unser Hof hat Gefälle.|Chock the rolls. Our yard slopes.|Calez les rouleaux. La cour est en pente.|Fermate i rotoli. Il piazzale è in discesa.|Calcen las bobinas. Hay pendiente en el patio.|巻紙には歯止めを。中庭が坂です。|纸卷请垫牢。院子有坡。
pages 26 parts|Nach Seite zwölf bitte Seite dreizehn. Der Täter war so zu früh bekannt.|Page thirteen after twelve, please. We learnt the culprit too soon.|La page treize après la douze. Le coupable était connu trop tôt.|Tredici dopo dodici. L'assassino si è scoperto troppo presto.|La trece después de la doce. Descubrimos al asesino demasiado pronto.|十二ページの次は十三で。犯人が早々にわかってしまいました。|十二页后面请接十三页。凶手暴露得太早。
clear 27 finish|Ohne Schlieren. Der Aussichtsturm hat sonst wenig zu bieten.|No streaks. The lookout tower has little else to offer.|Sans traces. Le belvédère n'a guère d'autre attrait.|Senza aloni. La torre panoramica offre poco altro.|Sin rayas. El mirador ofrece poco más.|曇りなしで。展望台にはほかに売りがありません。|要通透。观景塔也就这点看头。
foot 28 parts|Bitte den Nähfuß beilegen. Mit der Hand festhalten war eine einmalige Erfahrung.|Include the presser foot. Holding it by hand was a one-off experience.|Joignez le pied-de-biche. Tenir à la main, une fois suffit.|Includete il piedino. Tenere con la mano ci è bastato una volta.|Incluyan el prensatelas. Sujetar a mano nos bastó una vez.|押さえ金も入れて。手で押さえるのは一度で懲りました。|压脚请附上。用手扶的体验一次就够了。
blue 29 finish|Das Blau gehört auf die Hose. Unsere Sitzpolster waren beige.|The blue belongs on the trousers. Our seats used to be beige.|Le bleu va sur le jean. Nos sièges étaient beiges.|Il blu va sui pantaloni. I sedili erano beige.|El azul va en los vaqueros. Los asientos eran beige.|青いのはズボンだけで。座席は元々ベージュでした。|蓝色该留在裤子上。我们的坐垫原本是米色。
rain 30 use|Für den Wetterdienst. Das Futter sollte auch bei angekündigtem Sonnenschein trocken bleiben.|For the weather bureau. Keep the lining dry even when sunshine is forecast.|Pour la météo. Doublure sèche même quand on annonce du soleil.|Per il meteo. Fodera asciutta anche quando prevediamo sole.|Para meteorología. Forro seco incluso si anunciamos sol.|気象台用。晴れ予報の日でも裏地は濡れないように。|气象台用。即使预报晴天，衬里也要防水。
stairs 31 packing|Beine abschrauben. Unser Treppenhaus steht unter Denkmalschutz.|Unscrew the legs. Our staircase is listed.|Dévissez les pieds. L'escalier est classé.|Svitate i piedi. La scala è tutelata.|Desmonten las patas. La escalera es patrimonio histórico.|脚は外して。階段は文化財です。|请卸下沙发腿。楼梯是保护文物。
wake 32 use|Zum Filmen von Ruderregatten. Weniger Heckwelle wäre sportlicher.|For filming rowing races. A smaller wake would be sporting.|Pour filmer l'aviron. Moins de remous serait plus sportif.|Per filmare regate. Meno scia sarebbe sportivo.|Para filmar regatas. Menos estela sería más deportivo.|ボート競技の撮影用。引き波は控えめが公平です。|拍赛艇用。尾浪小点才公平。
height 33 tolerance|Höhe samt Dachlicht angeben. Wir haben nur noch eine unbeschädigte Unterführung.|State height including roof light. We have one intact underpass left.|Hauteur avec gyrophare. Il nous reste un seul pont intact.|Altezza col lampeggiante. Resta un solo sottopasso intatto.|Altura con luz de techo. Solo queda un paso intacto.|屋根の灯り込みの高さを。無傷のガードはあと一つ。|高度要算车顶灯。我们只剩一个完好的涵洞了。
harvest 34 time|Die Ernte wartet nicht. Der Händler schon, aber draußen im Regen.|The harvest won't wait. The dealer will, out in the rain.|La récolte n'attend pas. Le vendeur attendra, sous la pluie.|Il raccolto non aspetta. Il rivenditore sì, sotto la pioggia.|La cosecha no espera. El vendedor sí, bajo la lluvia.|収穫は待てません。販売店は待ちます。雨の中で。|庄稼不等人。经销商倒是会等，在雨里。
track 35 tolerance|Spurweite wie vereinbart. Den Bahnhof verrücken wir nicht noch einmal.|Agreed gauge, please. We won't move the station again.|Écartement convenu. On ne déplace plus la gare.|Scartamento pattuito. Non spostiamo più la stazione.|Ancho acordado. No volveremos a mover la estación.|軌間は取り決めどおり。駅はもう動かしません。|按约定轨距做。车站可不能再挪了。
elbow 36 use|Zum Probesitzen schicken wir zwei Leute, die sich nicht kennen. Es geht um die Armlehne.|Two strangers will test the seats. It's about the armrest.|Deux inconnus essaieront les sièges. Question d'accoudoir.|Due estranei proveranno i sedili. È per il bracciolo.|Dos desconocidos probarán los asientos. Es por el reposabrazos.|試座には初対面の二人を。肘掛けの件です。|派两个陌生人试座。为了测试扶手。
door 37 parts|Anschlag links. Rechts steht bereits der Metzger.|Hinge on the left. The butcher's on the right.|Charnières à gauche. À droite il y a le boucher.|Cerniere a sinistra. A destra c'è già il macellaio.|Bisagra izquierda. A la derecha está el carnicero.|左開きで。右には肉屋が立っています。|铰链装左边。右边站着肉铺师傅。
spin 38 tolerance|Beim Schleudern bitte auf dem markierten Feld bleiben.|Please stay inside the marked square during the spin cycle.|Rester dans le carré au moment de l'essorage.|Restare nel quadrato durante la centrifuga.|Sin salir del recuadro al centrifugar.|脱水中も白線の内側でお願いします。|甩干时请留在划好的格子里。
final 39 time|Die Geräte vor dem Endspiel, bitte. Den Spielstand kennen wir hinterher auch ohne Bild.|Before the final, please. Afterwards we'll know the score without a picture.|Avant la finale. Après on saura le score sans l'image.|Prima della finale. Dopo sapremo il risultato senza immagini.|Antes de la final. Después sabremos el resultado sin imagen.|決勝前に。終われば映像なしで結果がわかります。|决赛前请送到。赛后没画面也知道比分。
tracks 40 finish|Keine Lötbrücken. Den Kurzschluss zeigen wir im Lehrfilm, nicht im Gerät.|No solder bridges. Shorts belong in the training film, not the unit.|Pas de ponts de soudure. Les courts-circuits, c'est pour le film de formation.|Niente ponti di stagno. Il corto lo mostriamo nel film didattico.|Sin puentes de soldadura. El corto sale en el vídeo de formación.|はんだブリッジなしで。短絡は教材だけで十分です。|不要连锡。短路在教学片里演示就好。
hundredth 41 tolerance|Aufs Hundertstel. Die Schwiegermutter des Prüfers macht die Gegenprobe.|To a hundredth. The inspector's mother-in-law double-checks.|Au centième. La belle-mère du contrôleur vérifie.|Al centesimo. Ricontrolla la suocera del collaudatore.|A la centésima. Repasa la suegra del inspector.|百分の一まで。検査員のお姑さんが再検査します。|精确到百分位。检验员的岳母还要复查。
curb 42 finish|Hochglanz bis zum Rand. Den ersten Kratzer bezahlt der Kunde selbst.|Polish to the rim. The buyer pays for the first scratch.|Brillant jusqu'au bord. La première rayure est pour le client.|Lucido fino al bordo. Il primo graffio è a carico del cliente.|Brillo hasta el borde. El primer arañazo lo paga el cliente.|縁まで鏡面に。最初の傷はお客様負担です。|亮到边。第一道划痕留给顾客自己买单。
nested 43 packing|Sie dürfen die Verpackung weglassen. Genau die bestellen wir ja.|Skip the packaging. That's what we're ordering.|Pas d'emballage. C'est précisément ce qu'on commande.|Saltate l'imballo. È quello che ordiniamo.|Sin embalaje. Para eso precisamente hacemos el pedido.|梱包は不要です。注文したのがその箱です。|不用另打包。我们订的就是箱子。
locks 44 tolerance|Bitte das Schleusenmaß einhalten. Das Meer ist groß, der Weg dorthin nicht.|Mind the lock dimensions. The sea is wide, the route there isn't.|Respectez le gabarit des écluses. La mer est large, le chemin moins.|Rispettate le chiuse. Il mare è largo, la via meno.|Respeten las esclusas. El mar es ancho, el camino no.|水門の寸法にご注意を。海は広くても道中は狭い。|请按船闸尺寸。海很宽，去海边的路不宽。
backup 45 parts|Die Sicherungsdiskette diesmal bitte außerhalb des versiegelten Gehäuses.|Keep the backup disk outside the sealed case this time.|Cette fois la disquette de secours hors du boîtier scellé.|Stavolta il disco di riserva fuori dal telaio sigillato.|Esta vez el disco de copia fuera de la carcasa sellada.|予備ディスクは封印した本体の外にお願いします。|备份盘这次请放在封死的机壳外。
hand 46 use|Er soll sich selbst verpacken. Wer schließt dann den Karton?|It's meant to pack itself. Who closes the carton?|Il doit s'emballer lui-même. Qui ferme le carton ?|Deve imballarsi da solo. Chi chiude il cartone?|Debe embalarse solo. ¿Quién cierra la caja?|自分を梱包させたい。最後に箱を閉じるのは誰？|想让它自己打包。那谁来封箱？
mud 47 finish|Bitte ohne Zierschlamm. Davon haben wir hier genug.|No decorative mud. We have enough here.|Sans boue décorative. On en a assez.|Senza fango decorativo. Ne abbiamo abbastanza.|Sin barro decorativo. Aquí sobra.|飾りの泥は不要です。こちらに十分あります。|别抹装饰泥。这边管够。
ring 48 use|Leiser Klingelton. Wir verkaufen an Bibliotheken.|Quiet ring. We supply libraries.|Sonnerie discrète. On livre les bibliothèques.|Suoneria bassa. Serviamo biblioteche.|Tono discreto. Vendemos a bibliotecas.|着信音は小さく。図書館向けです。|铃声轻些。卖给图书馆的。
sunny 49 packing|Bitte glasaufwärts stapeln. Die letzte Palette erzeugte vor allem Splitter.|Stack glass up. The last pallet mainly produced splinters.|Verre vers le haut. La dernière palette produisait surtout des éclats.|Vetro in alto. L'ultimo pallet produceva soprattutto schegge.|Vidrio arriba. El último palé producía astillas.|ガラスを上に。前のパレットは破片ばかり作りました。|玻璃朝上。上个托盘主要生产碎玻璃。
blades 50 parts|Alle Flügel zur selben Baustelle. Unser Lager ist kein Windpark.|All blades to one site. Our depot isn't a wind farm.|Toutes les pales au même chantier. Le dépôt n'est pas un parc éolien.|Pale allo stesso cantiere. Il deposito non è un parco eolico.|Todas las palas a la misma obra. El almacén no es un parque eólico.|羽根は同じ現場へ。倉庫は風力発電所ではありません。|叶片送同一工地。仓库不是风电场。
train 51 tolerance|Geöffnet muss er auf den Klapptisch im Zug passen. Mit Kaffee.|Open, it must fit the train tray table. With coffee.|Ouvert, il doit tenir sur la tablette du train. Avec le café.|Aperto sul tavolino del treno. Col caffè.|Abierto debe caber en la mesa del tren. Con café.|開いた状態で列車のテーブルに。コーヒー込みです。|打开后要放得下火车小桌。还得搁杯咖啡。
cells 52 volume|Zählen Sie ganze Packs. Mit einzelnen Zellen gewinnt nur die Statistik.|Count whole packs. Individual cells only help the statistics.|Comptez les blocs complets. Les cellules n'aident que les statistiques.|Contate i pacchi interi. Le celle aiutano solo le statistiche.|Cuenten paquetes enteros. Las celdas solo ayudan a las estadísticas.|パック単位で。セル単位で喜ぶのは統計係だけです。|按整包算。数电芯只有统计员高兴。
plug 53 parts|Das Ladekabel gehört ins Auto, der Schlüssel zum Fahrer. Letztes Mal war es umgekehrt.|Cable in the car, keys with the driver. Last time it was the other way round.|Câble dans la voiture, clés au chauffeur. La dernière fois c'était l'inverse.|Cavo in auto, chiavi all'autista. L'ultima volta era il contrario.|Cable al coche, llaves al conductor. La última vez fue al revés.|ケーブルは車内、鍵は運転手へ。前回は逆でした。|线放车里，钥匙交司机。上回正好反了。
hill 54 use|Probefahrt bergauf. Bergab überzeugt uns auch das alte Rad.|Test uphill. Our old bicycle does fine downhill.|Essai en montée. En descente le vieux vélo suffit.|Prova in salita. In discesa va bene la vecchia bici.|Prueba cuesta arriba. Cuesta abajo vale la bici vieja.|試乗は上り坂で。下りなら古い自転車でも十分。|试骑请上坡。下坡旧车也行。
thumb 55 finish|Folie ohne Fingerabdrücke. Die legt der Besitzer selbst an.|Film without fingerprints. Owners supply their own.|Film sans empreintes. Le propriétaire fournit les siennes.|Pellicola senza impronte. Le mette il proprietario.|Lámina sin huellas. Las pone el dueño.|指紋なしのフィルムを。指紋は持ち主が用意します。|膜上别留指纹。机主自己会添。
sample 56 packing|Muster nicht am Druckbett festkleben. Wir möchten die Unterseite zeigen.|Don't glue the sample down. We'd like to show its underside.|Ne collez pas l'échantillon. On veut montrer le dessous.|Non incollate il campione. Vogliamo mostrarne il fondo.|No peguen la muestra. Queremos mostrar la base.|見本は台に接着せずに。底を見せたいので。|样品别粘死在底板上。我们还要展示底面。
parcel 57 tolerance|Nutzlast bitte einschließlich der Schleife. Wir versenden Geschenke.|Include the ribbon in the payload. We deliver presents.|Charge utile avec le ruban. On livre des cadeaux.|Carico utile col fiocco. Spediamo regali.|Incluyan el lazo en la carga. Enviamos regalos.|積載量はリボン込みで。贈答品を運びます。|载重要算上丝带。我们送礼物。
winter 58 time|Die Einweihung ist vor dem Frost geplant. Die Gäste bleiben nur im Warmen.|Opening before frost, please. Our guests only stay if it's warm.|Inauguration avant le gel. Nos invités ne restent qu'au chaud.|Inaugurazione prima del gelo. Gli ospiti restano solo al caldo.|Inauguración antes de las heladas. Los invitados solo se quedan si hace calor.|初霜の前にお披露目を。暖かくないと客が帰ります。|霜降前得启用。不暖和客人就走了。
crossing 59 use|Die Probefahrt bitte mit Rückweg. Der Bürgermeister wohnt auf dieser Seite.|Include a return trip. The mayor lives on this bank.|Essai aller-retour. Le maire habite sur cette rive.|Prova andata e ritorno. Il sindaco abita da questa parte.|Prueba con vuelta. El alcalde vive en esta orilla.|試運航は往復で。市長の家はこちら岸です。|试航请算往返。市长住这岸。
bag 60 tolerance|Reichweite mit Handgepäck ausweisen. Unsere Piloten lesen gern dicke Bücher.|Quote range with carry-on. Our pilots like thick books.|Autonomie avec bagages cabine. Nos pilotes aiment les pavés.|Autonomia con bagaglio a mano. I piloti leggono libri grossi.|Autonomía con equipaje de mano. Nuestros pilotos leen libros gruesos.|航続距離は手荷物込みで。操縦士は分厚い本が好きです。|续航请算随身行李。飞行员爱看厚书。
pocket 61 parts|Alle Taschen leeren. Beim letzten Mal war noch die Quittung vom Vorbesitzer drin.|Empty every pocket. Last time we found the previous owner's receipt.|Videz les poches. On a retrouvé le ticket de l'ancien propriétaire.|Svuotate le tasche. C'era lo scontrino del vecchio proprietario.|Vacíen los bolsillos. Venía el recibo del dueño anterior.|ポケットは空に。前の持ち主のレシートが残っていました。|口袋清空。上回还有前任主人的小票。
`)

readCases(`
williWrap 25 packing|Papier für WILLI. Bitte die Beschläge mit einwickeln, die Tüte ist kleiner als die Anleitung.|Paper for WILLI. Wrap the fittings too. The bag is smaller than the instructions.|Papier pour WILLI. Enveloppez aussi les ferrures. Le sachet est plus petit que la notice.|Carta per WILLI. Avvolgete anche la ferramenta. Il sacchetto è più piccolo delle istruzioni.|Papel para WILLI. Envuelvan los herrajes. La bolsa es menor que las instrucciones.|ウィリーの包装紙です。説明書より小さな金具袋も包んでください。|威利包装纸。五金袋比说明书还小，请一并包好。
wolfFleet 12 volume|Wir stellen den Außendienst auf den Kolf I um. Orange, damit man die Kollegen vor dem Café erkennt.|We're giving sales reps the Kolf I. Orange so we can spot them outside the café.|Des Kolf I pour nos commerciaux. Orange pour les repérer devant le café.|Kolf I ai rappresentanti. Arancio per riconoscerli davanti al bar.|Kolf I para comerciales. Naranja para verlos frente al café.|営業車はコルフⅠに。喫茶店の前でも目立つオレンジで。|外勤全换科尔夫一代。选橙色，好认出咖啡馆门口的同事。
wolfMirror 20 parts|Der Kolf II ist hübsch. Wir brauchen trotzdem Spiegel für die erste Serie, die Sie uns geliefert haben.|The Kolf II is lovely. We still need mirrors for the first series you sold us.|Le Kolf II est joli. Il nous faut des rétroviseurs pour la première série que vous nous avez livrée.|Bello il Kolf II. Ci servono però gli specchietti retrovisori per la prima serie che ci avete venduto.|El Kolf II es bonito. Pero seguimos necesitando retrovisores para la primera serie que nos vendieron.|コルフⅡも素敵ですが、納めていただいた初代のミラーをください。|科尔夫二代很漂亮。可我们需要的是您交付的一代后视镜。
stack 0 tolerance|Beim letzten Stapel passte der Deckel unten besser als oben. Die Suppe hatte Einwände.|Last time the lid fitted the bottom better. The soup objected.|Le dernier couvercle allait mieux sous la boîte. La soupe a protesté.|L'ultimo coperchio calzava meglio sotto. La zuppa ha protestato.|La tapa anterior encajaba mejor abajo. La sopa protestó.|前のふたは底にぴったりでした。スープは不服です。|上回盖子扣底更合适。汤表示不同意。
mountain 0 packing|Für die Berghütte bitte mit Aufreißlasche. Der Dosenöffner ist schon im Tal.|Pull tabs for the mountain hut. The opener's down in the valley.|Ouverture facile pour le refuge. L'ouvre-boîte est dans la vallée.|Linguetta per il rifugio. L'apriscatole è a valle.|Anilla para el refugio. El abrelatas está en el valle.|山小屋用はプルタブで。缶切りはもう麓です。|山屋要拉环盖。开罐器已经下山了。
census 0 volume|Wir zählen bei Ankunft. Die letzte Pyramide im Schaufenster hatte eine flache Spitze.|We'll count on arrival. Our last window pyramid had a flat top.|On compte à réception. La dernière pyramide en vitrine était décapitée.|Contiamo all'arrivo. La piramide in vetrina era piatta in cima.|Contamos al recibir. La última pirámide del escaparate quedó plana.|到着時に数えます。前の店頭ピラミッドはてっぺんが平らでした。|到货就数。上次橱窗金字塔是平顶的。
latch 1 finish|Den Verschluss entgraten. Unsere Mechaniker erkennen die Kästen schon mit geschlossenen Augen.|Deburr the latch. Our fitters recognise the boxes with their eyes closed.|Ébavurez le fermoir. Nos mécaniciens reconnaissent les caisses les yeux fermés.|Levate le bave dalla chiusura. I meccanici riconoscono le cassette a occhi chiusi.|Quiten las rebabas del cierre. Los mecánicos ya reconocen las cajas a ojos cerrados.|留め具のバリ取りを。整備士は目を閉じても箱がわかります。|锁扣请去毛刺。机修工闭眼都认得这箱子。
tool 1 tolerance|Innenmaß angeben. Der größte Schlüssel liegt seit Monaten quer über dem Deckel.|State inside dimensions. Our biggest spanner has lived on top for months.|Dimensions intérieures. La grande clé dort sur le couvercle depuis des mois.|Misure interne. La chiave grande vive sul coperchio da mesi.|Medidas interiores. La llave grande lleva meses sobre la tapa.|内寸を明記して。大きなスパナは何か月もふたの上です。|请写内尺寸。大扳手在箱盖上躺了几个月。
velvet 2 packing|Samt nach innen. Im Schaufenster klebten alle Ringe unter der Schachtel.|Velvet inside. Every ring in the window stuck to the underside.|Velours à l'intérieur. Les bagues collaient sous la boîte.|Velluto dentro. In vetrina gli anelli erano sotto la scatola.|Terciopelo dentro. Los anillos quedaron bajo la caja.|ベルベットは内側に。店頭の指輪は全部箱の裏でした。|绒面朝里。橱窗里的戒指全粘盒底了。
gift 2 time|Bitte vor der Silberhochzeit. Die goldene ist noch nicht sicher.|Before the silver anniversary. The golden one's uncertain.|Avant les noces d'argent. Pour l'or, rien n'est sûr.|Prima delle nozze d'argento. L'oro è incerto.|Antes de las bodas de plata. Las de oro están por ver.|銀婚式までに。金婚式はまだわかりません。|赶在银婚前。金婚还不一定呢。
stopper 3 parts|Ersatzkorken erwünscht. Der erste ist in der Flasche unerreichbar.|Spare stopper wanted. The first is beyond reach inside the flask.|Bouchon de rechange. Le premier est inaccessible dans la bouteille.|Serve tappo di ricambio. Il primo è irraggiungibile dentro.|Tapón de repuesto. El primero quedó dentro, inalcanzable.|替えの栓を。最初のは瓶の中で取れません。|请配备用塞。头一个已经掉进瓶里够不着了。
draft 4 tolerance|Bei Stufe eins darf der Vertragsentwurf noch auf dem Tisch liegen bleiben.|On low, the draft contract should stay on the desk.|En première vitesse, le projet de contrat doit rester sur la table.|Al minimo la bozza deve restare sul tavolo.|En la primera velocidad, el borrador debe quedarse en la mesa.|弱風では契約書案が机に残る程度に。|一档风别把合同草稿吹走。
twins 5 volume|Zwei pro Zimmer. In unserer Pension schläft man auch nach dem ersten Klingeln gut.|Two per room. Our guests sleep well after the first alarm.|Deux par chambre. Nos pensionnaires dorment bien après la première sonnerie.|Due per camera. Da noi si dorme bene dopo il primo squillo.|Dos por cuarto. Aquí se duerme bien tras el primer aviso.|一室に二つ。うちは一度鳴ってもよく眠れる宿です。|每间两台。我们旅馆头一遍铃响完照样好睡。
yard 9 time|Der Zimmermann steht seit gestern auf dem Gerüst. Es fehlt ihm nur noch das Holz.|Our carpenter's been on the scaffold since yesterday. All he needs now is timber.|Le charpentier attend sur l'échafaudage depuis hier. Il ne manque que le bois.|Il carpentiere è sul ponteggio da ieri. Gli manca solo il legno.|Carpintero en el andamio desde ayer. Solo falta la madera.|大工は昨日から足場の上。足りないのは木材だけです。|木匠昨天就上了架子。现在只差木头。
length 9 tolerance|Bitte nicht auf Lastwagenlänge kürzen. Die Balken werden für einen längeren Lastwagen gebraucht.|Don't trim to lorry length. These beams are for a longer lorry.|Ne recoupez pas à la longueur du camion. Les poutres serviront à un camion plus long.|Non accorciate al camion. Le travi servono per un camion più lungo.|No corten al largo del camión. Son vigas para un camión mayor.|荷台に合わせて切らずに。もっと長いトラックに使う梁です。|别照车长锯短。这些梁是造更长的车用的。
feet 10 tolerance|Alle Beine gleich lang. Wir haben die Speisekarten gerade erst erneuert.|Equal legs, please. We've just replaced the menus.|Pieds égaux. On vient de refaire les menus.|Gambe uguali. Abbiamo appena rifatto i menù.|Patas iguales. Acabamos de renovar las cartas.|脚は同じ長さに。メニューを新調したばかりです。|椅腿请等长。菜单刚换新，舍不得垫。
choir 10 volume|Ein Stuhl pro Chormitglied. Der Bass musste zuletzt stehen und war sehr präsent.|One per singer. The bass stood last time and came through rather strongly.|Une chaise par choriste. La basse debout se faisait trop entendre.|Una sedia per corista. Il basso in piedi si sentiva fin troppo.|Una por corista. Al bajo de pie se le oyó demasiado.|合唱団は一人一脚。前回立った低音がよく響きすぎました。|合唱团每人一把。上次低音站着，存在感太强。
helmet 11 packing|Spiegel bitte getrennt verpacken. Den Karton haben wir im Rückblick lange genug gesehen.|Pack mirrors separately. We've seen enough cardboard in the rear view.|Rétroviseurs à part. On a assez vu le carton dans la glace.|Specchi a parte. Di cartone nel retrovisore ne abbiamo visto abbastanza.|Espejos aparte. Ya vimos suficiente cartón por el retrovisor.|ミラーは別包みに。後ろの段ボールは見飽きました。|后视镜分开包。镜子里的纸板已经看够了。
taxi 12 use|Für den Taxistand bitte die Türen hinten genauso oft prüfen wie vorne.|For taxis, test rear doors as often as front doors.|Pour nos taxis, testez autant les portes arrière que celles de devant.|Per i taxi provate le porte dietro quanto quelle davanti.|Para taxis, prueben las puertas traseras tanto como las delanteras.|タクシー用。後ろの扉も前と同じ回数試験を。|出租车用，后门也要跟前门一样反复测试。
hangar 13 tolerance|Spannweite vorab melden. Das Tor ist schmaler als die Halle.|Send wingspan first. The door's narrower than the hangar.|Envergure à l'avance. La porte est moins large que le hangar.|Apertura alare in anticipo. Il portone è più stretto dell'hangar.|Avísennos de la envergadura. La puerta es menor que el hangar.|翼幅を先に。格納庫より入口が狭いので。|翼展提前报。门比机库窄。
tide 14 time|Bei Flut liefern. Ebbe hatten wir schon bei der letzten Übergabe.|Deliver at high tide. Last handover was at low tide.|Livrez à marée haute. La dernière fois c'était marée basse.|Consegnate con l'alta marea. L'ultima volta era bassa.|Entreguen con pleamar. Ya tuvimos bajamar la última vez.|満潮での引き渡しを。前回は干潮でした。|涨潮时交船。上回已经赶过一次退潮。
beam 15 finish|Die Träger bleiben sichtbar. Die Kreidewitze vom Walzwerk bitte vorher entfernen.|The beams stay visible. Erase the rolling mill's chalk jokes first.|Poutres apparentes. Effacez les blagues à la craie du laminoir.|Travi a vista. Cancellate le battute in gesso del laminatoio.|Vigas vistas. Borren los chistes a tiza del laminador.|梁はむき出しです。圧延工場の落書きは消してください。|钢梁要外露。轧钢厂粉笔写的段子先擦掉。
shade 16 finish|Ein Farbton für den ganzen Vorhang. Links ist bei uns nicht immer Schatten.|One shade for the whole curtain. The left isn't always in shadow.|Une seule teinte pour le rideau. La gauche n'est pas toujours à l'ombre.|Un colore solo per la tenda. A sinistra non è sempre ombra.|Un solo tono para la cortina. No siempre hay sombra a la izquierda.|カーテンは同じ色で。左側だって日が当たります。|整幅窗帘用一个色。左边不总是背阴。
measure 16 volume|Meter am Stoff messen, nicht am abgewickelten Maßband daneben.|Count metres on the fabric, not on the tape unrolled beside it.|Mesurez les mètres de tissu, pas le ruban déroulé à côté.|Misurate la stoffa, non il metro srotolato accanto.|Midan la tela, no la cinta extendida al lado.|隣に伸ばした巻尺ではなく、生地の長さを測って。|量布的米数，别量旁边展开的皮尺。
cuff 17 parts|Knopf und Knopfloch bitte am selben Ärmel.|Keep the button and buttonhole on the same sleeve.|Évitez le bouton sur une manche et la boutonnière sur l'autre.|Non mettete il bottone su una manica e l'asola sull'altra.|No pongan el botón en una manga y el ojal en la otra.|ボタンと穴を左右の袖に分けないでください。|别把扣子和扣眼分在两只袖子上。
wind 18 tolerance|Bei Gegenwind bitte weiterhin die farbige Seite nach außen.|In a headwind we'd still like the coloured side outside.|Même face au vent, couleur à l'extérieur.|Anche controvento, colore all'esterno.|Con viento en contra, el color sigue por fuera.|向かい風でも色の面を外側に。|顶风时也请保持彩面朝外。
relay 19 volume|Ein Satz pro Taxi plus Reserve. Wir wechseln nicht mehr an der roten Ampel durch.|A set per taxi plus spares. We've stopped sharing at the lights.|Un jeu par taxi plus réserve. On ne partage plus au feu rouge.|Un treno per taxi e scorte. Basta scambi al semaforo.|Un juego por taxi y repuestos. Ya no los turnamos en el semáforo.|タクシーごとに一組と予備。信号待ちで回すのはやめました。|每台车一套再加备胎。红灯时不再轮着换了。
fog 20 finish|Das Glas beschlägt innen. Unsere Fahrer kommen dort mit dem Ärmel nicht hin.|Glass fogs up inside. Our drivers can't reach it with a sleeve.|Buée à l'intérieur. La manche du conducteur n'y passe pas.|Appannamento interno. La manica non ci arriva.|Se empaña por dentro. La manga no llega.|内側が曇ります。運転手の袖は届きません。|镜子里面起雾。司机的袖子够不到。
factory 21 time|Motoren vor der Eröffnung. Den Probelauf mussten wir letztes Mal summen.|Engines before opening. We hummed the test run last time.|Moteurs avant l'ouverture. La dernière fois on a imité le bruit.|Motori prima dell'apertura. L'altra volta abbiamo imitato il rombo.|Motores antes de inaugurar. La prueba anterior la tarareamos.|開業前にエンジンを。前回は試運転の音を口で出しました。|开业前交发动机。上次试车的动静是我们哼的。
mail 22 volume|Für jeden Zusteller ein Rad. Den Rückweg kann man schlecht teilen.|One bicycle per postman. It's hard to share the ride back.|Un vélo par facteur. Difficile de partager le retour.|Una bici a postino. Difficile dividere il ritorno.|Una bici por cartero. La vuelta no se puede repartir.|配達員一人に一台。帰り道は分配できません。|邮递员每人一辆。回程没法分着骑。
drawer 23 tolerance|Die unterste Schublade bitte ganz herausziehbar. Da liegen unsere Jahresziele.|Make the bottom drawer open fully. That's where we keep our annual targets.|Tiroir du bas à ouverture complète. On y range les objectifs annuels.|Cassetto basso estraibile. Ci teniamo gli obiettivi annuali.|Cajón inferior extraíble. Ahí guardamos los objetivos del año.|一番下の引き出しは奥まで。年間目標が入っています。|最底层抽屉请能全拉开。年度目标放在里面。
doors 24 finish|Die beiden Türen sollten aus demselben Wald stammen.|Both doors should come from the same forest.|Les deux portes devraient venir de la même forêt.|Le due ante dallo stesso bosco, grazie.|Que ambas puertas vengan del mismo bosque.|左右の扉は同じ森からお願いします。|两扇门请用同一片林子的木头。
paper 25 time|Die Sonntagsausgabe kommt sonntags. Das Papier gern etwas früher.|The Sunday edition comes on Sunday. The paper can come earlier.|Le journal du dimanche paraît dimanche. Le papier peut arriver avant.|L'edizione domenicale esce domenica. La carta anche prima.|La edición dominical sale el domingo. El papel puede llegar antes.|日曜版は日曜日。紙はもう少し早くて結構です。|周日版周日出。纸可以早到点。
blank 26 use|Für die Buchattrappen echte Seiten nehmen. Der Direktor liest neuerdings.|Use real pages for the display books. The director's taken up reading.|De vraies pages dans les faux livres. Le directeur s'est mis à lire.|Pagine vere nei libri finti. Il direttore ha iniziato a leggere.|Páginas de verdad en los libros de adorno. El director ahora lee.|飾りの本にも本物のページを。社長が読書を始めました。|装饰书要真书页。主任最近开始看书了。
pane 27 packing|Zwischenlagen bitte auch zwischen den Scheiben. Oben auf dem Stapel bringen sie wenig.|Put separators between panes too. They're little use on top.|Intercalaires aussi entre les vitres. Sur le dessus ils servent peu.|Fogli anche fra i vetri. In cima servono poco.|Separadores también entre cristales. Arriba sirven de poco.|間紙はガラスの間にも。上だけでは効きません。|隔纸也请夹在玻璃之间。全放最上层用处不大。
seam 29 tolerance|Beide Hosenbeine gleich lang. Die Models wechseln sich ab.|Both legs the same length. The models take turns.|Jambes de même longueur. Les mannequins se relaient.|Gambe uguali. I modelli si alternano.|Perneras iguales. Los modelos se turnan.|左右の丈を同じに。モデルは交代制です。|两条裤腿一样长。模特轮班。
keysPc 45 tolerance|Die Leertaste bitte bis an beide Enden testen. Wir tippen mit zwei Daumen.|Test both ends of the space bar. We use both thumbs.|Testez les deux bouts de la barre d'espace. On tape des deux pouces.|Provate le due estremità della barra. Usiamo entrambi i pollici.|Prueben ambos extremos de la barra. Usamos los dos pulgares.|スペースキーは両端まで試して。両方の親指で打ちます。|空格键两头都要试。我们两个拇指轮着来。
silent 53 use|Für die Oper. Der letzte Wagen war leise, nur der Rückwärtsgang hatte eine eigene Arie.|For the opera. The last car was quiet, except for an aria in reverse.|Pour l'opéra. Le dernier était silencieux, sauf un air en marche arrière.|Per l'opera. L'ultima era silenziosa tranne l'aria in retromarcia.|Para la ópera. El último era silencioso salvo el aria de marcha atrás.|歌劇場用。前の車は静かでした。バックのアリア以外は。|歌剧院用。上辆挺安静，除了倒车那段咏叹调。
`)
