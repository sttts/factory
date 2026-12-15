'use strict'

// First the visiting player, then the named counterpart. Each pair is a complete conversation.
const rivalLines=new Map()
function rivalLinesFor(topic,rows) {
  const turns=registerLocale(rows)
  if(turns.length!==8||rivalLines.has(topic+'0')) throw Error('Rival lines: '+topic)
  for(let i=0;i<4;i++) rivalLines.set(topic+i,turns.slice(2*i,2*i+2))
}

registerLocale(`
Am Empfang|Reception|Accueil|Accoglienza|Recepción|受付|前台
Spielraum beim Preis|Room on price|Marge de négociation|Margine di trattativa|Margen de negociación|価格の交渉幅|议价余地
Hilfe in der Krise|Emergency delivery|Livraison de secours|Fornitura di soccorso|Entrega de emergencia|緊急納品|紧急供货
Verspätete Lieferung|Late delivery|Livraison en retard|Consegna in ritardo|Entrega tardía|納品遅れ|交货逾期
Kränkendes Gebot|Insulting bid|Offre vexante|Offerta offensiva|Oferta ofensiva|失礼な買収額|侮辱性报价
`)

// Directions given at a controlled factory have no price negotiation.
const visitReplies={}
;[visitReplies.transfer,visitReplies.run,visitReplies.pause,visitReplies.stock,visitReplies.market]=registerLocale(`
Der Wagen ist unterwegs. Das Formular holt ihn schon noch ein.|The truck’s on its way. The paperwork will catch up.|Le camion est parti. La paperasse finira par le rattraper.|Il camion è partito. La burocrazia lo raggiungerà.|El camión ya salió. El papeleo lo alcanzará.|トラックは出発しました。書類もそのうち追いつきます。|车已经出发了。手续过会儿就能追上。
Wir fahren wieder an. Ich muss nur noch die Mäntel von den Maschinen nehmen.|We’re starting up again. I’ll just get the coats off the machines.|On redémarre. Je retire juste les manteaux des machines.|Ripartiamo. Tolgo solo i cappotti dalle macchine.|Volvemos a arrancar. Solo falta quitar los abrigos de las máquinas.|操業再開です。機械に掛けたコートをどけてきます。|重新开工。等我把挂在机器上的大衣拿下来。
Stillgelegt. So deutlich habe ich die Wanduhr noch nie gehört.|Shut down. I’ve never heard that wall clock so clearly.|À l’arrêt. Je n’ai jamais aussi bien entendu la pendule.|Tutto fermo. Non avevo mai sentito così bene l’orologio.|Todo parado. Nunca había oído tan bien el reloj de pared.|操業停止です。壁時計がこんなにはっきり聞こえたのは初めてです。|停产了。头一回把墙上的钟听得这么清楚。
Also auf Vorrat. Ich sage dem Lageristen, er soll den Bauch einziehen.|Stockpiling it is. I’ll tell the storekeeper to breathe in.|On stocke, alors. Je dis au magasinier de rentrer le ventre.|Facciamo scorta. Dirò al magazziniere di tirare in dentro la pancia.|A almacenar, pues. Le diré al encargado que meta barriga.|在庫を積むんですね。倉庫係にお腹を引っ込めるよう言っておきます。|那就先存着。我去叫仓管员收收肚子，腾点地方。
Monatsverkauf ist vermerkt. Der Kalender gehört jetzt dem Vertrieb.|Monthly sales it is. The sales office gets the calendar.|Vente mensuelle, c’est noté. Le calendrier passe au service commercial.|Vendita mensile, segnato. Il calendario passa ai commerciali.|Venta mensual, anotado. El calendario pasa a ventas.|毎月販売ですね。カレンダーは営業部に渡します。|记下了，每月销售。日历现在归销售部了。
`)

rivalLinesFor('buy',`
Was ist Ihnen am wichtigsten?|Your top priority?|Votre priorité ?|La sua priorità?|¿Su prioridad?|最優先は？|最看重什么？
Ein Preis, den ich vorlesen kann, ohne zu husten.|A price I can read aloud without coughing.|Un prix que je peux lire sans tousser.|Un prezzo che riesca a leggere senza tossire.|Un precio que pueda leer sin toser.|読み上げてもむせない値段です。|念出来不会呛到的价格。
Wer prüft die Ware?|Who checks the goods?|Qui contrôle la marchandise ?|Chi controlla la merce?|¿Quién revisa la mercancía?|検品はどなたが？|谁验货？
Otto. Er zählt sogar die Löcher im Sieb.|Otto. He even counts the holes in a sieve.|Otto. Il compte même les trous des passoires.|Otto. Conta perfino i buchi del colino.|Otto. Hasta cuenta los agujeros del colador.|オットーです。ざるの目まで数えます。|奥托。他连筛眼都要数。
Wer hat die Menge festgelegt?|Who set the quantity?|Qui a fixé la quantité ?|Chi ha fissato la quantità?|¿Quién fijó la cantidad?|数量を決めたのは？|数量谁定的？
Der Lagermeister. Mit ausgestreckten Armen.|Our storekeeper. Arms outstretched.|Le magasinier, les bras écartés.|Il magazziniere, a braccia aperte.|El jefe de almacén, con los brazos abiertos.|倉庫係です。両手を広げてね。|库管员。他张开双臂比划的。
Wohin mit dem Angebot?|Where do I put the quote?|Où poser le devis ?|Dove metto il preventivo?|¿Dónde dejo el presupuesto?|見積書はどちらに？|报价单放哪儿？
Auf den kleinen Stapel. Das ist der mit Aussicht.|On the small pile. Those stand a chance.|Sur la petite pile. Celle qui a ses chances.|Sulla pila più bassa. Quella ha speranze.|En el montón pequeño. Ese tiene posibilidades.|低い山へ。そっちには見込みがあります。|放矮的那摞。那摞还有希望。
`)

rivalLinesFor('sell',`
Ist der Preis fest?|Is the price firm?|Le prix est ferme ?|Il prezzo è fisso?|¿Es un precio fijo?|値段は固定ですか？|一口价吗？
Er wackelt ein bisschen. Wie Ihr Stuhl.|A bit wobbly. Like your chair.|Il bouge un peu. Comme votre chaise.|Traballa un po’, come la sua sedia.|Se tambalea un poco, como su silla.|少しぐらつきます。お座りの椅子と同じで。|有点松动。跟您那把椅子一样。
Gibt es einen Prospekt?|Do you have a brochure?|Vous avez une brochure ?|Avete un dépliant?|¿Tienen folleto?|パンフレットは？|有宣传册吗？
Ich kann Ihnen die Rechnung bunt anmalen.|I can colour in the invoice for you.|Je peux colorier la facture.|Posso colorarle la fattura.|Puedo colorearle la factura.|請求書に色なら塗れますよ。|我可以给发票涂点颜色。
Was sagt Ihr Lager dazu?|What does the warehouse say?|Et le magasinier, il en dit quoi ?|Che dice il magazziniere?|¿Qué dice el almacén?|倉庫の意見は？|仓库怎么说？
Weg damit. Ich sage dasselbe mit Krawatte.|Shift it. I say the same thing in a tie.|« Débarrassez-nous de ça ! » Je dis la même chose avec une cravate.|Via tutto. Io lo dico con la cravatta.|Que salga ya. Yo digo lo mismo con corbata.|「持ってけ」と。私はネクタイ姿で同じことを。|赶紧拉走。我打着领带说的也是这话。
Darf ich vergleichen?|May I shop around?|Je peux comparer ?|Posso confrontare i prezzi?|¿Puedo comparar precios?|相見積もりを取っても？|能货比三家吗？
Gern. Mein Bleistift bleibt gespitzt.|Please do. I'll keep my pencil sharp.|Bien sûr. Je garde mon crayon taillé.|Certo. Terrò la matita appuntita.|Claro. Mantendré el lápiz afilado.|どうぞ。鉛筆は削っておきます。|请便。我先把铅笔削好。
`)

rivalLinesFor('pact',`
Wo steht der Paktrabatt?|Where's the pact discount?|Où est la remise du pacte ?|Dov’è lo sconto del patto?|¿Dónde está el descuento del pacto?|協定の割引はどこに？|协议折扣在哪儿？
Schon im Preis. Den Rest hat mein Chef versteckt.|Already in the price. My boss hid the rest.|Déjà déduit. La direction a caché le reste.|Già nel prezzo. Il resto l’ha nascosto il capo.|Ya incluido. La dirección escondió el resto.|値引き済みです。残りは社長が隠しました。|已经扣了。剩下的让老板藏起来了。
Gilt unsere Abmachung hier?|Does our agreement cover this?|Notre accord vaut aussi ici ?|Vale il nostro accordo?|¿Se aplica nuestro acuerdo?|協定は適用されますか？|这也按协议走吗？
Ja. Die Zehn hat sogar eine eigene Taste.|Yes. Ten even has its own key.|Oui. Le dix a même sa propre touche.|Sì. Il dieci ha persino il suo tasto.|Sí. El diez hasta tiene tecla propia.|ええ。十には専用のキーまであります。|对。十这个数都有专用键。
Denselben Satz wie für Fremde?|The same rate as everyone else?|Le même tarif que les autres ?|La stessa tariffa di chi non ha un accordo?|¿La misma tarifa que para los demás?|一見さんと同じ値段？|和陌生人一个价？
Für Fremde hole ich die andere Liste.|Strangers get the other list.|Pour les autres, je sors l’autre liste.|Per gli estranei tiro fuori l’altro listino.|A los demás les saco la otra lista.|一見さんには別の表を出します。|陌生人来，我就拿另一本价目表。
Wozu der rote Stempel?|What's the red stamp for?|Pourquoi ce tampon rouge ?|A che serve il timbro rosso?|¿Para qué es el sello rojo?|赤い判子は何ですか？|红章干什么用？
Sonst rechnet jemand die zehn Prozent wieder drauf.|To stop someone adding the ten percent back.|Sinon on rajoute les dix pour cent.|Altrimenti rimettono il dieci per cento.|Si no, vuelven a sumar el diez por ciento.|ないと一割を足し戻されます。|免得有人又把那一成加回去。
`)

rivalLinesFor('blocked',`
Kann ich schon unterschreiben?|Can I sign yet?|Je peux déjà signer ?|Posso già firmare?|¿Ya puedo firmar?|もう署名できますか？|现在能签吗？
Der Stift ist frei. Die Lieferung leider nicht.|The pen is free. The shipment isn't.|Le stylo est libre. L’expédition est bloquée.|La penna è libera. La spedizione è bloccata.|El bolígrafo está libre. El envío no.|ペンは空いてますが、出荷はまだです。|笔倒是空着，货还发不了。
Was fehlt auf dem Schein?|What's missing from the slip?|Que manque-t-il sur le bon ?|Cosa manca sul buono?|¿Qué falta en el albarán?|伝票に何か不足が？|单子上少了什么？
Das kleine Häkchen neben „geht“.|The little tick beside “possible”.|La petite coche devant « possible ».|La spunta accanto a «fattibile».|La marca junto a «posible».|「実行可」の横の小さな丸です。|就差在“可行”旁边打个勾。
Kann der Wagen los?|Can the truck leave?|Le camion peut partir ?|Può partire il camion?|¿Puede salir el camión?|もう出発できますか？|车能走了吗？
Noch nicht. Lesen Sie den Vermerk unten.|Not yet. See the note below.|Pas encore. Lisez la note en bas.|Non ancora. Legga la nota qui sotto.|Aún no. Lea la nota de abajo.|まだです。下の注記をどうぞ。|还不行。请看下面的备注。
Nützt ein zweites Formular?|Would a second form help?|Un second formulaire aiderait ?|Servirebbe un altro modulo?|¿Ayudaría otro impreso?|用紙をもう一枚出せば？|再填一张表有用吗？
Dann hätten wir zwei Gründe zum Warten.|Then we'd have two reasons to wait.|On aurait deux raisons d’attendre.|Avremmo due motivi per aspettare.|Tendríamos dos motivos para esperar.|待つ理由が二つに増えますね。|那就有两个理由等下去了。
`)

rivalLinesFor('urgent',`
Trotz Geldnot bestellen?|Ordering despite the cash squeeze?|Commander en pleine crise ?|Ordinate in piena crisi?|¿Piden en plena crisis?|資金難でも発注を？|手头紧还订货？
Ohne Ware wird der Banktermin kürzer.|Without goods the bank meeting gets shorter.|Sans marchandise, l’entretien à la banque sera bref.|Senza merce il colloquio in banca sarà breve.|Sin mercancía, la cita bancaria será breve.|品がなければ銀行との面談はすぐ終わります。|没货，银行那边的会可就短了。
Drängt die Bank?|Is the bank pressing?|La banque vous presse ?|La banca fa pressione?|¿Presiona el banco?|銀行が催促を？|银行在催？
Ihr Wagen darf gern schneller sein.|I'd like your truck to beat them here.|J’espère que votre camion arrivera avant elle.|Spero che il camion arrivi prima.|Ojalá su camión llegue antes.|運転手さんには先に着いてほしいですね。|但愿您的货车先到。
Hilft eine Lieferung?|Would a delivery help?|Une livraison aiderait ?|Una fornitura aiuterebbe?|¿Serviría una entrega?|納品が助けになりますか？|送货能帮忙吗？
Sehr. Bitten kann ich schon im Schlaf.|Very much. I can beg in my sleep now.|Beaucoup. Je sais déjà supplier en dormant.|Molto. Ormai imploro anche nel sonno.|Mucho. Ya sé suplicar dormido.|大いに。もう寝言でも頼んでいます。|太能了。我做梦都在求人。
Was brauchen Sie heute?|What do you need today?|Que vous faut-il aujourd’hui ?|Cosa le serve oggi?|¿Qué necesitan hoy?|今日は何が必要ですか？|今天最缺什么？
Ware. Gutes Zureden haben wir auf Lager.|Goods. We're well stocked with kind words.|Des produits. Les bons mots, on en a en stock.|Merce. Le belle parole le abbiamo in magazzino.|Mercancía. Nos sobran las palabras de ánimo.|品物です。励ましの言葉なら在庫十分で。|货。宽心话已经堆满仓了。
`)

rivalLinesFor('saved',`
Sie kennen unseren Fahrer?|You know our driver?|Vous connaissez notre chauffeur ?|Conosce il nostro autista?|¿Conoce a nuestro chófer?|うちの運転手をご存じで？|您认识我们的司机？
Der kam damals, als die Bank schon ging.|He arrived as the bank was walking out.|Il est arrivé quand la banque s’en allait.|Arrivò mentre la banca se ne andava.|Llegó cuando el banco ya se marchaba.|銀行が帰るところに来てくれた人です。|那时银行的人前脚走，他后脚就到了。
Wieso der bessere Preis?|Why the better price?|Pourquoi ce meilleur prix ?|Perché questo prezzo migliore?|¿Por qué ese mejor precio?|この好条件はなぜ？|怎么给了个好价？
Für Ihre Hilfe damals. Quitt genug?|For that emergency delivery. Are we even?|Pour votre livraison de secours. On est quittes ?|Per quella consegna d’emergenza. Pari?|Por aquella entrega de emergencia. ¿En paz?|あの時の助け舟のお礼です。これで貸し借りなし？|报答您那批救急货。两清了？
Unser Lieferschein im Rahmen?|Our delivery slip in a frame?|Notre bon de livraison encadré ?|La nostra bolla incorniciata?|¿Nuestro albarán enmarcado?|うちの納品書に額縁を？|我们的送货单还装了框？
Ja. Der Pfändungsbescheid passte nicht.|Yes. The repossession order wouldn't fit.|Oui. L’avis de saisie ne rentrait pas.|Sì. L’atto di pignoramento non ci stava.|Sí. La orden de embargo no cabía.|ええ。差押通知書は大きすぎて。|是啊。查封通知书太大，塞不下。
Immer noch der alte Block?|Still using that pad?|Toujours ce vieux carnet ?|Ancora quel vecchio blocco?|¿Aún usa esa libreta?|まだその古い手帳を？|还用那本老本子？
Unter „Retter“ stehen Sie ganz oben.|You're first under “Rescuers”.|Vous êtes en tête à « Sauveurs ».|È in cima alla voce «Salvatori».|Encabeza la lista de salvadores.|「恩人」の欄の筆頭はあなたです。|“救星”一栏，您排第一。
`)

rivalLinesFor('late',`
Wofür der Abzug?|What's the deduction for?|Pourquoi cette retenue ?|Perché la trattenuta?|¿A qué viene la rebaja?|この減額は？|为什么压价？
Ihre Verspätung. Auch Warten kostet.|Your late delivery. Waiting costs money.|Votre retard. Attendre coûte aussi.|Il ritardo. Anche aspettare costa.|Su retraso. Esperar también cuesta.|前の遅れです。待つにも金がかかります。|上回迟交。等货也要钱。
Keine Hand mehr frei?|No handshake for me?|Pas de poignée de main ?|Niente stretta di mano?|¿Ya no nos damos la mano?|握手はなしですか？|不握手了？
Die hält noch Ihr letztes Lieferdatum fest.|My hand’s still clutching the delivery date you promised last time.|Ma main tient encore le bon avec la date de livraison que vous aviez promise.|La mia mano stringe ancora il foglio con la data di consegna che ci aveva promesso.|Mi mano aún sujeta la nota con la fecha de entrega que nos prometió.|前に破られた納期の約束を握ったままでね。|这只手还攥着您没兑现的承诺。
Noch böse wegen der Verspätung?|Still upset about the delay?|Toujours fâché pour le retard ?|Ancora rancore per il ritardo?|¿Aún molesta el retraso?|遅れた件、まだお怒りで？|还在气那次迟交？
Ein bisschen. Die nächste Halle wartet nicht.|A little. The next hall won't wait.|Un peu. Le prochain atelier n’attend pas.|Un po’. Il prossimo reparto non aspetta.|Un poco. La nueva nave no espera.|少し。次の工場は待ってくれません。|有点。下一座厂房可等不起。
Was sagt die Familie?|What does the family say?|Et la famille ?|Che dice la famiglia?|¿Qué dice la familia?|ご家族の反応は？|家里怎么说？
Ihr Verzug ist jetzt ein Tischgebet.|We mention your late delivery every time we say grace.|On évoque votre retard à chaque bénédicité.|Ormai preghiamo per il suo ritardo prima di ogni pasto.|Su retraso ya figura en la bendición de la mesa.|納期遅れの話が食前のお祈りになりました。|每顿饭前，家里都要念叨您那次迟交。
`)

rivalLinesFor('ally',`
Darf ich offen reden?|May I speak frankly?|Je peux parler franchement ?|Posso parlare chiaro?|¿Puedo hablar claro?|率直に言っても？|能说句实话吗？
Bei Ihnen spare ich mir die Vorrede.|With you I skip the preamble.|Avec vous je saute le préambule.|Con lei salto i preamboli.|Con usted me salto el preámbulo.|あなたなら前置きは抜きです。|跟您就省了开场白。
Wo ist Ihr Anwalt?|Where's your lawyer?|Où est votre avocat ?|Dov’è l’avvocato?|¿Y su abogado?|弁護士さんは？|您的律师呢？
Bei Fremden. Für Sie reicht Kaffee.|With strangers. Coffee will do for you.|Avec les inconnus. Pour vous, du café suffit.|Con gli sconosciuti. Con lei basta il caffè.|Con desconocidos. Con usted basta el café.|初対面の方と。あなたとは珈琲で十分。|陪生客去了。跟您有杯咖啡就够。
Wieder derselbe Platz?|My usual seat?|Ma place habituelle ?|Il solito posto?|¿Mi sitio de siempre?|いつもの席で？|还是老位子？
Der Stuhl trägt schon Ihren Namen.|Your name is already on the chair.|Votre nom est déjà sur la chaise.|La sedia porta già il suo nome.|La silla ya lleva su nombre.|椅子にお名前が入っています。|椅子上早写了您的名字。
Brauchen Sie Referenzen?|Do you need references?|Des références ?|Servono referenze?|¿Necesita referencias?|紹介状が要りますか？|要推荐信吗？
Gern. Soll ich Ihre selbst schreiben?|Gladly. Shall I write yours myself?|Avec plaisir. Je vous les rédige ?|Volentieri. Le scrivo io le sue?|Claro. ¿Se las escribo yo?|ぜひ。私が書きましょうか？|好啊。要我替您写吗？
`)

rivalLinesFor('competitor',`
Geschäfte mit der Konkurrenz?|Trading with a rival?|Traiter avec la concurrence ?|Affari con la concorrenza?|¿Negocios con la competencia?|競合と取引を？|跟同行做生意？
Die kennt wenigstens die Ware.|At least they know the goods.|Elle connaît au moins la marchandise.|Almeno conosce la merce.|Al menos conoce el producto.|少なくとも品物に詳しい。|至少同行识货。
Verraten Sie Ihren Trick?|Will you share your trick?|Votre secret ?|Mi svela il trucco?|¿Me revela su truco?|秘訣を教えても？|能透露诀窍吗？
Nur gegen Ihren. Sie zuerst.|Only for yours. You first.|Contre le vôtre. Après vous.|Solo in cambio del suo. Prima lei.|A cambio del suyo. Usted primero.|交換なら。そちらからどうぞ。|拿您的换。您先说。
Wir kennen dieselben Kunden.|We know the same customers.|On connaît les mêmes clients.|Conosciamo gli stessi clienti.|Conocemos a los mismos clientes.|取引先が同じですね。|咱们认识同一批客户。
Die kennen auch beide Preise.|They know both prices, too.|Ils connaissent aussi les deux prix.|E loro conoscono entrambi i prezzi.|Y ellos conocen ambos precios.|先方は両方の値段もご存じです。|他们也知道咱俩的报价。
Warum die zwei Hüte?|Why two hats?|Pourquoi deux chapeaux ?|Perché due cappelli?|¿Por qué dos sombreros?|帽子が二つ？|怎么有两顶帽子？
Einer für Nachbarn, einer für Gegner.|One for neighbours, one for rivals.|Un pour les voisins, un pour les rivaux.|Uno per i vicini, uno per i rivali.|Uno para vecinos y otro para rivales.|隣人用と競合用です。|一顶见邻居，一顶见对手。
`)

rivalLinesFor('boss',`
Komme ich ungelegen?|Bad time?|Je dérange ?|Disturbo?|¿Interrumpo?|お邪魔でしたか？|来得不是时候？
Gerade recht. Ich sollte Akten lesen.|Perfect timing. I was due to read files.|À point. Je devais lire des dossiers.|Tempismo perfetto. Dovevo leggere i fascicoli.|Justo a tiempo. Me tocaba leer expedientes.|ちょうどいい。書類を読むところでした。|正好。本来该看文件了。
Wie viel Zeit haben Sie?|How much time can you spare?|Combien de temps avez-vous ?|Quanto tempo ha?|¿De cuánto tiempo dispone?|お時間はどのくらい？|您有多少时间？
Bis dieser Kaffee genießbar ist.|Until this coffee is drinkable.|Jusqu’à ce que ce café soit buvable.|Finché il caffè non diventa bevibile.|Hasta que se pueda beber este café.|この珈琲が飲める味になるまで。|等这杯咖啡变得能入口为止。
Darf ich Platz nehmen?|May I sit down?|Je peux m’asseoir ?|Posso sedermi?|¿Puedo sentarme?|座ってもよろしいですか？|我能坐吗？
Den Sitz gern. Den Vorsitz verhandeln wir.|A seat, yes. The chair is negotiable.|Une place, oui. La présidence se négocie.|La sedia sì. La presidenza si tratta.|La silla sí. La presidencia se negocia.|椅子なら。社長の座は交渉次第です。|座位请便。董事长的位子得谈。
Sind Sie entscheidungsbefugt?|Can you make decisions?|Vous pouvez décider ?|Ha potere decisionale?|¿Puede tomar decisiones?|決裁権はお持ちですか？|您能拍板吗？
Laut Türschild ja.|According to the door, yes.|D’après ma porte, oui.|Secondo la targa, sì.|Según la placa, sí.|ドアの肩書きではね。|门牌上是这么写的。
`)

rivalLinesFor('carpet',`
Extra der rote Teppich?|A red carpet just for me?|Le tapis rouge pour moi ?|Tappeto rosso per me?|¿Alfombra roja para mí?|私のために赤じゅうたんを？|专门给我铺红毯？
Ihr Vermögen passt nicht auf die Fußmatte.|Your fortune won't fit on the doormat.|Votre fortune déborde du paillasson.|Il suo patrimonio non sta sullo zerbino.|Su fortuna no cabe en el felpudo.|玄関マットには財産が収まりませんから。|门垫放不下您的家底。
Wer hat hier gebohnert?|Who polished the floor?|Qui a ciré le parquet ?|Chi ha dato la cera?|¿Quién enceró el suelo?|床を磨いたのは？|谁打的地板蜡？
Ich. Für Ihren Besuch war das Chefsache.|I did. For your visit, that was a job for the boss.|Moi. Pour vous, c’est l’affaire de la direction.|Io. Per lei ci pensa la direzione.|Yo. Para su visita, eso era cosa de la dirección.|私です。今回ばかりは社長の仕事です。|我。您来，这就是老板的活。
Warum so feierlich?|Why all the ceremony?|Pourquoi tant de cérémonie ?|Perché tante cerimonie?|¿A qué tanta ceremonia?|なぜこんなに盛大に？|怎么这么隆重？
Mein Bankier liest die Gästeliste.|My banker reads the guest list.|Mon banquier lit la liste des invités.|Il mio banchiere legge la lista degli ospiti.|Mi banquero lee la lista de invitados.|銀行が来客名簿を読むんです。|银行经理会看访客名单。
Ist das echtes Silber?|Real silver?|De l’argent massif ?|Argento vero?|¿Plata auténtica?|本物の銀ですか？|是真银吗？
Bitte vor vier austrinken. Dann muss es zurück.|Finish by four, please. It's due back.|Finissez avant quatre heures. Je dois le rendre.|Finisca entro le quattro. Va restituito.|Termine antes de las cuatro. Hay que devolverla.|四時までに飲み干してください。返却時刻です。|请四点前喝完。到点得还。
`)

rivalLinesFor('snub',`
Hat man meinen Namen notiert?|Did you take down my name?|Vous avez noté mon nom ?|Ha segnato il mio nome?|¿Apuntó mi nombre?|名前は控えましたか？|记下我的名字了吗？
Ja. Gleich neben „leider“.|Yes. Right beside “regrettably”.|Oui. À côté de « hélas ».|Sì. Accanto a «purtroppo».|Sí. Junto a «lamentablemente».|ええ。「あいにく」の隣に。|记了，就在“很遗憾”旁边。
Wann wäre etwas frei?|When is there an opening?|Une disponibilité ?|Quando c’è posto?|¿Cuándo habrá un hueco?|空きはいつですか？|什么时候有空？
Der Kalender richtet sich nach der Bilanz.|The diary follows the balance sheet.|L’agenda suit le bilan.|L’agenda segue il bilancio.|La agenda sigue al balance.|日程は貸借対照表次第です。|日程跟着资产负债表走。
Soll ich warten?|Shall I wait?|Je dois attendre ?|Aspetto?|¿Espero?|待ちましょうか？|我等一下？
Lieber investieren. Das geht schneller.|Better invest. It's quicker.|Investissez plutôt. C’est plus rapide.|Meglio investire. Si fa prima.|Mejor invierta. Es más rápido.|出資した方が早いですよ。|不如入股。那个快。
Darf ich eine Karte dalassen?|May I leave a card?|Je vous laisse ma carte ?|Lascio un biglietto da visita?|¿Le dejo una tarjeta?|名刺を置いても？|留张名片行吗？
Sehr gern. Aktien gehen auch.|Of course. Shares work too.|Avec plaisir. Ou des actions.|Volentieri. Anche delle azioni.|Claro. También aceptamos acciones.|喜んで。株券でも結構です。|欢迎。股票也行。
`)

rivalLinesFor('return',`
Und heute haben Sie Zeit?|And today you have time?|Aujourd’hui vous avez le temps ?|E oggi ha tempo?|¿Y hoy sí tiene tiempo?|今日はお時間が？|今天有空了？
Ihr alter Eintrag wurde gerade befördert.|Your old entry just earned a promotion.|Votre ancienne fiche vient d’être promue.|La sua vecchia scheda è stata promossa.|Su vieja ficha acaba de ascender.|以前の記録が昇進しまして。|您过去那条登记刚升职了。
Mein Name sagt Ihnen etwas?|My name rings a bell?|Mon nom vous dit quelque chose ?|Ricorda il mio nome?|¿Le suena mi nombre?|私の名前に覚えが？|记得我的名字？
Der Empfang hat die Absage aufgehoben.|Reception kept the rejection slip.|L’accueil a gardé le refus.|La reception ha conservato il rifiuto.|Recepción guardó la negativa.|受付があのお断り状を保管していました。|前台还留着那张回绝单。
Heute kein Bedauern?|No regrets today?|Aucun regret aujourd’hui ?|Nessun rimpianto oggi?|¿Hoy no lo lamenta?|今日は残念じゃないんですか？|今天不遗憾了？
Heute bedauere ich meine vorige Absage.|Today I regret turning you away.|Aujourd’hui je regrette mon refus.|Oggi rimpiango il mio rifiuto.|Hoy lamento haberle rechazado.|今日は以前お断りしたことが残念です。|今天遗憾的是上次回绝了您。
Diesmal bis zum Schreibtisch?|All the way to the desk this time?|Jusqu’au bureau cette fois ?|Stavolta fino alla scrivania?|¿Hasta el despacho esta vez?|今度は机まで？|这回能到办公桌前了？
Ja. Das letzte Nein blieb unten.|Yes. I left the last no downstairs.|Oui. Le dernier non est resté en bas.|Sì. L’ultimo no è rimasto al piano di sotto.|Sí. El último no se quedó abajo.|ええ。前のお断りは一階に置いてきました。|对。上回那个“不”留在楼下了。
`)

rivalLinesFor('stake',`
Reichen meine Stimmen schon?|Enough votes yet?|J’ai assez de voix ?|Bastano i miei voti?|¿Ya tengo votos suficientes?|もう票は足りますか？|票够了吗？
Zum Mitreden ja. Zum Anordnen fehlen noch welche.|Enough to have a say. A few votes short of giving orders.|Pour parler, oui. Pour commander, il en manque.|Per parlare sì. Per comandare ne mancano.|Para opinar, sí. Para mandar le faltan votos.|発言するには十分です。指図するにはまだ票が足りません。|发言够了。发号施令还差些。
Wem gehört dieser Stuhl?|Whose chair is this?|À qui est cette chaise ?|Di chi è questa sedia?|¿De quién es esta silla?|この椅子は誰の物？|这椅子归谁？
Ein paar Schrauben davon gehören Ihnen.|A few screws are yours.|Quelques vis sont à vous.|Qualche vite è sua.|Algunos tornillos son suyos.|ねじ何本かはあなたのです。|有几颗螺丝归您。
Wann darf ich ans Steuer?|When do I get the wheel?|Quand puis-je prendre le volant ?|Quando posso guidare?|¿Cuándo me toca conducir?|いつ運転席へ？|什么时候我掌舵？
Bei 51 Prozent. Bis dahin gern die Karte halten.|At 51%. Until then, hold the map.|À 51 %. D’ici là, tenez la carte.|Al 51%. Intanto tenga la mappa.|Al 51 %. Mientras, sujete el mapa.|51％からです。それまでは地図を持っていてください。|持股达到51%就行。在那之前，劳您拿着地图。
Noch etwas abzugeben?|Anything else for sale?|Encore quelque chose à céder ?|Altro da cedere?|¿Algo más en venta?|まだ譲れるものは？|还能再让点吗？
Anteile ja. Rat auch, ungefragt.|Shares, yes. Also unsolicited advice.|Des parts, oui. Et des conseils non sollicités.|Quote sì. E consigli non richiesti.|Acciones sí. Y consejos no pedidos.|株なら。余計な助言も付けます。|股份可以。另送多余的忠告。
`)

rivalLinesFor('insult',`
Erinnern Sie sich an mein Gebot?|Remember my bid?|Vous vous rappelez mon offre ?|Ricorda la mia offerta?|¿Recuerda mi oferta?|あの買収額を覚えてますか？|记得我的出价吗？
Auf den Pfennig. Es waren ja so wenige.|To the penny. There were so few.|Au centime près. Il y en avait si peu.|Al centesimo. Erano così pochi.|Hasta el último céntimo. Eran tan pocos.|一銭まで。数えるほどでしたから。|一分不差。反正没几分。
Nehmen Sie mir das Gebot übel?|Still sore about my bid?|Vous m’en voulez pour mon offre ?|Se l’è presa per l’offerta?|¿Le molestó mi oferta?|あの値段を根に持ってます？|还介意上回的报价？
Die Zahl weniger als die ausgestreckte Hand dazu.|Less the figure than the handshake you offered with it.|Moins le chiffre que la main tendue avec.|Meno la cifra della mano che mi ha teso.|Menos la cifra que la mano que me tendió.|金額より、あれで握手を求めたことをね。|钱少还好，您居然还伸手要握手。
Haben Sie mein Gebot abgelegt?|Did you file my bid?|Mon offre est classée ?|Ha archiviato la mia offerta?|¿Archivó mi oferta?|あの金額、記録しましたか？|上次的报价归档了吗？
Unter Grundstücke. Für eine Halle fehlte einiges.|Under land. It fell short of even one hall.|Au foncier. Même pas de quoi payer un atelier.|Sotto terreni. Non bastava per un capannone.|En terrenos. No daba ni para una nave.|土地の欄に。工場一棟にも足りませんでした。|放地皮那栏了。连厂房都不够。
War mein erster Preis zu klein?|Was my opening figure too small?|J’ai proposé trop peu ?|Ho offerto troppo poco?|¿Ofrecí demasiado poco?|最初の額が低すぎました？|头回开价太低？
Wir haben ihn den Kindern als Taschengeld genannt.|We quoted it to the children as pocket money.|On l’a proposé aux enfants comme argent de poche.|L’abbiamo proposto ai bambini come paghetta.|Se lo propusimos a los niños como paga.|子供の小遣いの候補にしました。|拿它给孩子们定零花钱了。
`)

rivalLinesFor('control',`
Wer entscheidet hier jetzt?|Who decides here now?|Qui décide désormais ?|Chi decide adesso?|¿Quién decide ahora?|今は誰が決めますか？|现在谁说了算？
Sie. Ich suche den passenden Stempel.|You. I'll find the right stamp.|Vous. Je cherche le bon tampon.|Lei. Io cerco il timbro giusto.|Usted. Yo busco el sello adecuado.|あなたです。私は判子を探します。|您说了算。我去找章。
Darf ich den Kurs ändern?|Can I change course?|Je peux changer de cap ?|Posso cambiare rotta?|¿Puedo cambiar el rumbo?|方針を変えても？|我能改方向吗？
Mit Ihrer Mehrheit sogar zweimal.|With your majority, even twice.|Avec votre majorité, même deux fois.|Con la sua maggioranza anche due volte.|Con su mayoría, hasta dos veces.|過半数をお持ちなら二度でも。|有您的多数票，改两回都行。
Auf wen hört die Werkstatt?|Who does the shop listen to?|L’atelier obéit à qui ?|A chi dà retta l’officina?|¿A quién obedece el taller?|現場は誰の指示を？|车间听谁的？
Auf Ihre Weisung. Und auf die Pausenglocke.|Your orders. And the break bell.|À vos ordres. Et à la cloche de la pause.|Ai suoi ordini. E alla campana della pausa.|A sus órdenes. Y al timbre del descanso.|あなたの指示と休憩のベルです。|听您的指令。也听休息铃。
Brauche ich einen Antrag?|Do I need a motion?|Il faut une motion ?|Serve una mozione?|¿Hace falta una moción?|動議が要りますか？|要提议案吗？
Eine Ansage genügt. Sie haben die Mehrheit.|Just say the word. You hold the majority.|Un mot suffit. Vous avez la majorité.|Basta una parola. Ha la maggioranza.|Basta decirlo. Tiene la mayoría.|一言で結構。過半数をお持ちですから。|吩咐一句就行。您占多数。
`)

rivalLinesFor('bailout',`
Warum so schnell ein Termin?|Why the sudden opening?|Un rendez-vous si rapide ?|Un appuntamento così presto?|¿Una cita tan rápida?|ずいぶん早く会えましたね。|怎么这么快就约上了？
Die Bank hat mir den Kalender geleert.|The bank cleared my diary.|La banque a vidé mon agenda.|La banca mi ha liberato l’agenda.|El banco me vació la agenda.|銀行が予定を空にしてくれました。|银行替我清空了日程。
Womit kann ich dienen?|How can I help?|Que puis-je pour vous ?|Come posso aiutarla?|¿En qué puedo ayudar?|何かお力に？|能帮您什么？
Mit Kapital. Zuspruch gibt es schon auf Kredit.|Capital. We get encouragement on credit.|Du capital. Les encouragements sont déjà à crédit.|Capitale. Il conforto è già a credito.|Capital. Los ánimos ya nos los dan a crédito.|資本です。励ましはもうツケで。|资金。安慰已经能赊到了。
Wie dringend ist es?|How urgent is it?|C’est urgent à quel point ?|Quanto è urgente?|¿Cuánta prisa hay?|どれくらいお急ぎで？|急到什么程度？
Die Uhr gehört noch uns.|The clock is still ours.|La pendule est encore à nous.|L’orologio è ancora nostro.|El reloj todavía es nuestro.|時計はまだうちの物です。|这钟暂时还归我们。
Warum zwei Füller?|Why two pens?|Pourquoi deux stylos ?|Perché due penne?|¿Por qué dos plumas?|万年筆が二本？|怎么备了两支笔？
Eine Unterschrift soll nicht an Tinte scheitern.|I won't lose a signature for lack of ink.|Pas question de rater une signature faute d’encre.|Non perderò una firma per l’inchiostro.|No perderé una firma por falta de tinta.|インク切れで署名を逃せません。|不能因为没墨水错过签字。
`)

rivalLinesFor('counter',`
Noch ein Pfennig?|One more penny?|Un centime de plus ?|Ancora un centesimo?|¿Un céntimo más?|あと一銭？|再让一分？
Der nächste kommt aus meiner Tasche. Also nein.|The next penny comes out of my pocket. So no.|Le suivant sort de ma poche. Donc non.|Il prossimo ce lo metto io. Quindi no.|El siguiente sale de mi bolsillo. Así que no.|次は自腹です。お断りします。|再让就得我掏了。免谈。
Gilt Ihr Gegenangebot?|Does your counteroffer stand?|Votre contre-offre tient ?|Vale la controfferta?|¿Mantiene la contraoferta?|その対案で確定ですか？|还按您的还价算？
Mein Wort steht. Die Zahl auch.|My word stands. So does the figure.|Ma parole tient. Le chiffre aussi.|La parola resta. Anche la cifra.|Mi palabra se mantiene. La cifra también.|約束は変えません。数字もね。|说话算数。数字也不变。
Geht da noch mehr?|Can you go further?|Vous pouvez aller plus loin ?|Può fare di più?|¿Puede mejorarla?|もう一声は？|还有余地吗？
Nur in die Breite. Beim Preis ist Schluss.|Only in floor space. That’s my final price.|En superficie seulement. C’est mon dernier prix.|Solo in superficie. È l’ultimo prezzo.|Solo en superficie. Es mi precio final.|敷地なら。値段はここまでです。|厂房还可以往外扩，价格就到这儿了。
Das letzte Wort?|Your final word?|Votre dernier mot ?|L’ultima parola?|¿Su última palabra?|これが最後の一言？|最后一句？
Das der Familie. Mein eigenes war günstiger.|The family's. Mine was cheaper.|Celui de la famille. Le mien coûtait moins cher.|Della famiglia. Il mio costava meno.|De la familia. La mía era más barata.|家族のね。私の案はもっとお得でした。|全家的最后一句。我的那句还便宜些。
`)

rivalLinesFor('denied',`
Kein Abschluss also?|No deal, then?|Pas d’accord, alors ?|Nessun accordo, allora?|¿No hay trato, pues?|では不成立ですか？|那就不成交了？
Doch. Für heute schließen wir.|We're closing. For the day.|Si. On clôt la séance.|Chiudiamo. Per oggi.|Cerramos. Por hoy.|本日の営業は終了です。|成交没有，收工倒是有。
Wenigstens ein Handschlag?|At least a handshake?|Une poignée de main au moins ?|Almeno una stretta di mano?|¿Al menos un apretón de manos?|せめて握手を？|至少握个手？
Zum Abschied, ausdrücklich.|Strictly goodbye.|Pour se dire au revoir, rien de plus.|Solo per salutarci.|Solo para despedirnos.|お別れの握手に限ります。|说好，只为道别。
Noch eine Runde?|One more round?|Encore un tour ?|Un altro giro?|¿Otra ronda?|もう一回？|再来一轮？
Um den Hof zum Ausgang, ja.|Round the yard to the exit, yes.|Par la cour jusqu’à la sortie, oui.|Del cortile fino all’uscita, sì.|Por el patio hasta la salida, sí.|中庭を回って出口までなら。|可以，绕院子一圈到出口。
Soll ich die Familie fragen?|Shall I ask the family?|Je demande à la famille ?|Chiedo alla famiglia?|¿Pregunto a la familia?|ご家族に聞いてみますか？|要问问您家里吗？
Das Nein war einstimmig.|The no was unanimous.|Le non était unanime.|Il no era unanime.|El no fue unánime.|全員一致で否決でした。|已全票否决。
`)

rivalLinesFor('order',`
Wann kommt das Geld?|When do we get paid?|Le paiement, c’est pour quand ?|Quando arriva il pagamento?|¿Cuándo cobramos?|入金はいつですか？|什么时候收款？
Nach der Ware. Ich bin altmodisch.|After the goods. I'm old-fashioned.|Après la marchandise. Je suis de la vieille école.|Dopo la merce. Sono all’antica.|Después de la mercancía. Soy de la vieja escuela.|納品後です。古い人間でね。|先货后款。我这人守旧。
Ist der Auftrag fest?|Is this order firm?|La commande est ferme ?|L’ordine è confermato?|¿El pedido es firme?|正式な発注ですね？|订单定了吗？
Fester als die Klammer daran.|Firmer than the clip holding it.|Plus que le trombone qui la tient.|Più della graffetta che lo tiene.|Más que el clip que lo sujeta.|留めてあるクリップより確かです。|比这枚回形针夹得还牢。
Woran denken Sie jetzt?|What's on your mind now?|À quoi pensez-vous maintenant ?|A cosa pensa adesso?|¿En qué piensa ahora?|今は何をお考えで？|现在您在想什么？
An den Liefertermin. Bitte denken Sie mit.|The delivery date. I hope it’s on your mind too.|À la date de livraison. J’espère que vous y pensez aussi.|Alla scadenza. Ci pensi anche lei.|En la fecha de entrega. Espero que usted también la tenga presente.|納期です。そちらもお忘れなく。|交货日期。也请您惦记着。
Wofür die zweite Kopie?|Why the second copy?|Pourquoi ce deuxième exemplaire ?|A cosa serve la seconda copia?|¿Para qué la segunda copia?|二枚目の写しは何に？|第二份副本干什么用？
Die hängt über dem leeren Regal.|It goes above the empty shelf.|On l’accroche au-dessus de l’étagère vide.|La appendo sopra lo scaffale vuoto.|La colgamos sobre el estante vacío.|空の棚の上に貼ります。|挂在空货架上方。
`)

rivalLinesFor('goods',`
Ware gegen Geld?|Goods for cash?|Marchandise contre argent ?|Merce contro denaro?|¿Mercancía por dinero?|品物と引き換えに現金？|现货现款？
Ja. Fast schon eine Erfindung.|Yes. Practically an invention.|Oui. Presque une invention.|Sì. Quasi un’invenzione.|Sí. Casi un invento.|ええ。ほとんど発明ですね。|对。都算得上新发明了。
Wer zählt jetzt nach?|Who's counting now?|Qui recompte ?|Chi riconta?|¿Quién vuelve a contar?|数え直すのは？|谁来复点？
Sie das Geld, wir die Stücke.|You count the money, we count the pieces.|Vous l’argent, nous les pièces.|Lei i soldi, noi i pezzi.|Usted el dinero y nosotros las piezas.|そちらはお金、こちらは品物を。|您数钱，我们数货。
Ist die Kasse schon zu?|Till closed already?|La caisse est déjà fermée ?|Cassa già chiusa?|¿Ya cerró la caja?|レジはもう閉まりました？|柜台关了？
Ja. Ihr Geld ist draußen.|Yes. Your money’s already out of it.|Oui. Votre argent en est déjà sorti.|Sì. Il pagamento è già uscito.|Sí. Su dinero ya salió de la caja.|ええ。代金はもう出ました。|关了。您的货款已经付出去了。
Bleibt noch eine Rechnung offen?|Any balance still due?|Reste-t-il une facture à régler ?|Resta qualcosa da pagare?|¿Queda algo por pagar?|未払いは残っていますか？|还有尾款吗？
Für diese Ware nur die Kopfrechnung.|Only the mental arithmetic on this lot.|Pour ce lot, seulement le calcul mental.|Per questa partita solo il calcolo mentale.|Para este lote solo el cálculo mental.|この分は暗算だけ残っています。|这批只剩一道口算题。
`)

rivalLinesFor('materials',`
Wohin geht die Ware?|Where are the goods headed?|La marchandise va où ?|Dove va la merce?|¿Adónde va la mercancía?|届け先は？|货往哪儿送？
Zu Ihnen. Das Geld bleibt hier.|To you. The money stays here.|Chez vous. L’argent reste ici.|Da lei. I soldi restano qui.|A su fábrica. El dinero se queda aquí.|そちらへ。代金はこちらに。|送您那儿。钱留这儿。
Wer fährt die Tour?|Who's doing the run?|Qui assure la tournée ?|Chi fa il viaggio?|¿Quién hace el viaje?|運ぶのはどなた？|谁跑这趟？
Unser Wagen. Den dürfen Sie nicht behalten.|Our truck. You can't keep it.|Notre camion. Vous devrez le rendre.|Il nostro camion. Non se lo tenga.|Nuestro camión. No se lo quede.|うちのトラックです。車は返してくださいね。|我们的车。车可别留下。
Schon angekommen?|Has it arrived yet?|Déjà livré ?|È già arrivata?|¿Ya ha llegado?|もう着きました？|已经到了？
Ihre Zahlung ja. Die Ware muss fahren.|Your payment has. The goods have to travel.|Votre paiement, oui. La marchandise doit rouler.|Il pagamento sì. La merce deve viaggiare.|Su pago sí. La mercancía tiene que viajar.|お支払いはね。荷物は車で行きます。|您的款到了。货还得坐车。
Was melde ich dem Lager?|What shall I tell my stores?|Que dire au magasinier ?|Che dico al magazziniere?|¿Qué le digo al almacén?|倉庫への伝言は？|给仓库捎什么话？
Platz machen. Die Bestellung steht.|Make room. The order's in.|Faites de la place. C’est commandé.|Fate spazio. L’ordine è partito.|Hagan sitio. El pedido está hecho.|場所の確保を。ご注文は承りました。|腾地方。订单已确认。
`)

rivalLinesFor('minority',`
Gehört mir jetzt ein Teil der Firma?|So I’m a part owner now?|J’ai donc une part de l’affaire ?|Ora una parte della ditta è mia?|¿Ya tengo una parte de la empresa?|これで会社の一部は私のものですね？|现在公司有一部分归我了吧？
Ja. Die Betonung liegt auf „ein Teil“.|Yes. The emphasis is on “part”.|Oui. Soulignez le mot « part ».|Sì. Sottolinei «parte».|Sí. Con énfasis en «una parte».|ええ。「一部」のところに下線をどうぞ。|是。请在“一部分”下面画条线。
Darf ich schon bestimmen?|Can I give orders yet?|Je peux déjà commander ?|Posso già comandare?|¿Ya puedo mandar?|もう指示を出せますか？|现在能做主了吗？
Die Kaffeesorte. Die Stimmen reichen dafür.|The coffee blend. Enough votes for that.|Le café. Vous avez assez de voix pour ça.|La miscela del caffè. I voti bastano.|El tipo de café. Le llegan los votos.|珈琲の銘柄なら。票は足ります。|可以定咖啡口味。票数够了。
Was teilen wir zuerst?|What do we share first?|On partage quoi d’abord ?|Cosa dividiamo per primo?|¿Qué compartimos primero?|まず何を分けますか？|先分什么？
Die Hoffnung auf Gewinn.|The hope of profit.|L’espoir de bénéfices.|La speranza di un utile.|La esperanza de beneficios.|利益への期待です。|对盈利的盼头。
Ist mein Name schon am Tor?|My name on the gate yet?|Mon nom est déjà au portail ?|Il mio nome è già al cancello?|¿Mi nombre ya está en la puerta?|門に私の名はもう？|门上有我名字了吗？
Im Aktienbuch. Das Tor braucht die Mehrheit.|In the share register. The gate takes a majority.|Au registre. Pour le portail, il faut la majorité.|Sul libro soci. Per il cancello serve la maggioranza.|En el registro. La puerta exige mayoría.|株主名簿です。門には過半数が必要です。|在股东名册里。上门牌要过半。
`)

rivalLinesFor('acquired',`
Und jetzt die Schlüssel?|The keys now?|Et maintenant, les clés ?|E adesso le chiavi?|¿Y ahora las llaves?|では鍵を？|现在交钥匙？
Hier. Der schwergängige ist für die Zukunft.|Here. The stiff one's for the future.|Voilà. Celle qui coince ouvre l’avenir.|Ecco. Quella dura apre il futuro.|Aquí tiene. La que se atasca abre el futuro.|どうぞ。回りにくいのが未来の鍵です。|给。最难拧的那把开未来。
Was bleibt bei Ihnen?|What do you get to keep?|Que gardez-vous ?|Cosa le rimane?|¿Qué se queda usted?|そちらに残るのは？|您还留什么？
Die Erinnerung an meine Mehrheit.|The memory of my majority.|Le souvenir de ma majorité.|Il ricordo della mia maggioranza.|El recuerdo de mi mayoría.|過半数を持っていた思い出です。|曾经控股的回忆。
Wann gilt meine Mehrheit?|When does my majority take effect?|Ma majorité prend effet quand ?|Da quando vale la mia maggioranza?|¿Desde cuándo vale mi mayoría?|過半数の効力はいつから？|什么时候起我控股？
Seit dem Punkt hinter Ihrer Unterschrift.|Since the dot after your signature.|Depuis le point final de votre signature.|Dal punto dopo la firma.|Desde el punto tras su firma.|署名の最後の一画からです。|从您签名最后一笔开始。
Wer sagt es der Belegschaft?|Who tells the staff?|Qui prévient le personnel ?|Chi lo dice al personale?|¿Quién avisa a la plantilla?|従業員には誰が知らせます？|谁去告诉员工？
Sie. Ich übe gerade das Zuhören.|You. I’m practising listening.|Vous. Je m’exerce à écouter.|Lei. Io mi esercito ad ascoltare.|Usted. Yo practico escuchar.|あなたです。私は聞く練習中で。|您去说。我正在学着听人说话。
`)

rivalLinesFor('transfer',`
Jetzt hausinterne Post?|Internal mail now?|Courrier interne maintenant ?|Ora posta interna?|¿Ahora correo interno?|これからは社内便？|现在算内部邮件？
Ja. Diesmal mit Achsen.|Yes. With axles this time.|Oui. Sur essieux cette fois.|Sì. Con gli assi, stavolta.|Sí. Con ejes esta vez.|ええ。今回は車軸付きで。|对。这回带车轴。
Brauchen wir noch einen Preis?|Do we still need a price?|Il faut encore un prix ?|Serve ancora un prezzo?|¿Hace falta un precio?|まだ値段が必要ですか？|还得定价吗？
Nur für die Fahrt zwischen den Werken.|Only for the trip between plants.|Seulement pour le trajet entre usines.|Solo per il viaggio tra stabilimenti.|Solo para el viaje entre fábricas.|工場間の運賃だけです。|只算厂际运费。
Welches Formular gilt intern?|Which form for internal freight?|Quel formulaire en interne ?|Che modulo usiamo internamente?|¿Qué impreso se usa internamente?|社内輸送の用紙は？|内部运输用哪张表？
Das kurze. Die Straße bleibt gleich lang.|The short one. The road's just as long.|Le court. La route reste aussi longue.|Quello breve. La strada resta uguale.|El corto. La carretera mide lo mismo.|短い方です。道のりは同じです。|短的那张。路可没变短。
Handeln wir noch?|Do we still haggle?|On marchande encore ?|Si contratta ancora?|¿Seguimos regateando?|まだ値段交渉を？|还讨价还价吗？
Mit uns selbst? Das ginge unentschieden aus.|With ourselves? It'd be a draw.|Avec nous-mêmes ? Ce serait un match nul.|Con noi stessi? Finirebbe in parità.|¿Con nosotros mismos? Sería un empate.|自分とですか？引き分けですね。|跟自己？那得打平。
`)
