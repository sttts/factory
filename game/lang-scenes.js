'use strict'

registerLocale(`
{0} × {1} ausgeliefert|{0} × {1} delivered|Livraison de {0} × {1}|Consegna di {0} × {1}|Entrega de {0} × {1}|{1} × {0} 出荷済み|已交付 {0} × {1}
Zahlung ausstehend|Payment pending|Paiement en attente|Pagamento in sospeso|Pago pendiente|入金待ち|等待付款
{0} Rechnungen offen|{0} unpaid invoices|{0} factures en attente|{0} fatture in sospeso|{0} facturas pendientes|未入金の請求書 {0} 件|{0} 笔待收款
Nächster Eingang|Next payment|Prochain versement|Prossimo incasso|Próximo cobro|次の入金|下笔收款
+{0} in {1}|+{0} in {1}|+{0} dans {1}|+{0} tra {1}|+{0} en {1}|あと {1} で +{0}|{1} 后到账 +{0}
+{0} eingegangen|+{0} received|+{0} reçus|+{0} incassati|+{0} recibidos|+{0} 入金済み|已到账 +{0}
{0} hat bezahlt.|{0} paid.|Paiement de {0}.|Pagamento da {0}.|Pago de {0}.|{0} から入金。|{0} 已付款。
{0} Rechnungen bezahlt|{0} invoices paid|{0} factures réglées|{0} fatture saldate|{0} facturas cobradas|請求書 {0} 件が入金済み|{0} 笔款项已付清
{0} % Maschinentakt|{0}% machine rate|Cadence machine {0} %|Ritmo macchina {0}%|Ritmo de máquina {0} %|機械の生産速度 {0}%|机器节拍 {0}%
Erster Auftrag ausgeliefert|First order delivered|Première commande livrée|Primo ordine consegnato|Primer pedido entregado|初受注分を出荷|首笔订单交付
Das Werk am Tag der Auslieferung|The works on dispatch day|L’usine le jour de l’expédition|Lo stabilimento il giorno della spedizione|La fábrica el día del envío|出荷当日の工場|发货当天的工厂
Die letzte Kiste ging an {0}. Für die Rechnung über {1} genügte ein Umschlag.|The last crate went to {0}. The invoice for {1} took just one envelope.|La dernière caisse est partie chez {0}. Pour la facture de {1}, une enveloppe a suffi.|L’ultima cassa è partita per {0}. Per la fattura di {1} è bastata una busta.|La última caja salió para {0}. Para la factura de {1} bastó un sobre.|最後の一箱を{0}に出荷した。{1}の請求書は封筒一通に収まった。|最后一箱货发往{0}。金额为{1}的发票倒是一个信封就装下了。
Zahlungstermin|Payment due|Échéance|Scadenza|Vencimiento|支払期日|付款日
Dankesbrief zum Fest|Christmas thank-you|Remerciements de Noël|Ringraziamenti di Natale|Carta de agradecimiento navideña|クリスマスのお礼状|圣诞感谢信
An die Belegschaft von {0}|To the team at {0}|À toute l’équipe de {0}|A tutto il personale di {0}|Al equipo de {0}|{0}の皆様へ|致{0}全体员工
Erste Rechnung beglichen|First invoice paid|Première facture réglée|Prima fattura saldata|Primera factura cobrada|初の売上入金|首笔货款到账
Gebucht|Posted|Comptabilisé|Registrato|Registrado|記帳済|已入账
Rechnung vom|Invoice date|Date de facture|Data fattura|Fecha de factura|請求日|开票日期
{0} neue Mehrheiten|Control of {0} plants|{0} prises de contrôle|Controllo di {0} fabbriche|Control de {0} fábricas|{0}社の経営権を獲得|新控股{0}家工厂
Stück Nr. 1.000 und Platz eins!|1,000 sold and in first place!|1 000 pièces et la première place !|Mille pezzi e il primo posto!|¡Mil unidades y el primer puesto!|販売千個で市場首位！|售出千件，跃居第一！
Geliefert und bezahlt!|Delivered and paid for!|Livré et payé !|Consegnato e pagato!|¡Entregado y cobrado!|納品も入金も完了！|货已送达，款已到账！
Erste Lieferung unter eigener Marke|First own-brand delivery|Première livraison sous notre marque|Prima consegna a marchio nostro|Primer envío con marca propia|自社ブランドで初出荷|首次交付自有品牌产品
{0} Erfolge auf einmal|{0} wins at once|{0} succès d’un coup|{0} successi in un colpo|{0} logros de golpe|一度に{0}件達成！|一下子达成{0}项成就
`)

// A different buyer wrote to each founding trade.
const [tinsThanks,toolsThanks,timberThanks,textileThanks]=registerLocale(`
Danke für die Dosen. Der Lebkuchen ist unterwegs. Bitte die Dose behalten. Wir wissen, wo wir neue bekommen.|Thank you for the tins. The gingerbread is on its way. Keep the tin. We know where to get more.|Merci pour les boîtes. Le pain d’épices est en route. Gardez la boîte. On sait où en trouver d’autres.|Grazie per le scatole. I biscotti di pan di zenzero sono in viaggio. Tenete la scatola. Sappiamo dove trovarne altre.|Gracias por las latas. Las galletas de jengibre van de camino. Quédense con la lata. Sabemos dónde conseguir más.|缶をありがとうございます。お礼のジンジャーブレッドを送りました。缶はお返しにならずに。仕入れ先なら存じております。|谢谢你们送来的铁盒。姜饼已经寄出，盒子就留着吧。我们知道去哪儿再订。
Danke für die Kästen. Der Hausmeister hat schon einen. Jetzt sucht er den Schraubenschlüssel für den Verschluss.|Thank you for the toolboxes. The caretaker has one already. Now he’s looking for the spanner to undo the latch.|Merci pour les caisses à outils. Le gardien en a déjà une. Il cherche la clé pour dévisser le fermoir.|Grazie per le cassette. Il custode ne ha già una. Adesso cerca la chiave inglese per smontare il fermo.|Gracias por las cajas de herramientas. El conserje ya tiene una. Ahora busca la llave inglesa para desmontar el cierre.|工具箱をありがとうございます。用務員が早速ひとつ持っていきました。今は留め金を外すスパナを探しています。|谢谢你们送来的工具箱。管理员已经领了一个。眼下他正在找扳手，好把搭扣拧开。
Danke für das Holz. Die Regale stehen. Wir haben sogar noch Platz für Ihre Rechnung.|Thank you for the timber. The shelves are up. We even have room for your invoice.|Merci pour le bois. Les étagères sont montées. Il reste même une place pour votre facture.|Grazie per il legname. Gli scaffali sono montati. C’è persino posto per la vostra fattura.|Gracias por la madera. Ya hemos montado las estanterías. Hasta nos queda sitio para su factura.|木材をありがとうございます。棚ができました。御社の請求書を置く場所もございます。|感谢你们送来的木料。架子搭好了，连放贵厂发票的地方都留出来了。
Danke für den Stoff. Der Vorhang hängt. Die Inventur kann dahinter in aller Ruhe verschwinden.|Thank you for the fabric. The curtain is up. That should keep the stock sheets out of sight until after Christmas.|Merci pour le tissu. Le rideau est posé. Derrière, on peut cacher l’inventaire jusqu’après Noël.|Grazie per la stoffa. La tenda è appesa. Dietro la tenda possiamo nascondere l’inventario fino a dopo Natale.|Gracias por la tela. Ya colgamos la cortina. Podemos esconder el inventario detrás hasta después de Navidad.|生地をありがとうございます。カーテンを掛けました。クリスマス明けまで棚卸しの書類を隠せます。|谢谢你们送来的布料。帘子挂好了，盘点表可以藏在后面，等过了圣诞节再说。
`)
const thanksFromBuyer={0:tinsThanks,1:toolsThanks,9:timberThanks,16:textileThanks}

// Each milestone pairs the crew's scene with a spoken toast, in the same order in every language.
const partyStories={
  profit:registerLocale(`
Als Hilde den ersten Gewinn vorliest, wird es mucksmäuschenstill. Dann knallt in der Buchhaltung ein Korken.|Hilde reads out the first profit. You could hear a pin drop. Then a cork pops in Accounts.|Hilde annonce le premier bénéfice. Silence de mort. Puis un bouchon saute à la comptabilité.|Hilde annuncia il primo utile. Cala il silenzio. Poi in contabilità salta un tappo.|Hilde anuncia el primer beneficio. Se hace el silencio. En contabilidad salta un corcho.|ヒルデが初の黒字を読み上げると、工場はしんと静まった。経理室でポンと栓が飛ぶ。|希尔德念出第一笔利润，全厂鸦雀无声。突然，财务室里砰的一声，瓶塞飞了。
Chef, der rote Stift ist leer. Zum ersten Mal macht das nichts.|Boss, the red pen’s run dry. For once, that’s fine.|Patron, le stylo rouge est à sec. Pour une fois, ça tombe bien.|Capo, è finito l’inchiostro rosso. Per una volta non serve.|Jefe, se acabó la tinta roja. Por una vez, no nos hace falta.|社長、赤ペンのインクが切れました。初めて困らずに済みます。|老板，红笔没水了。头一回用不着它了。
`),
  product:registerLocale(`
Das erste Stück wandert von Hand zu Hand. Beim Gruppenfoto hält jeder noch einen Zipfel fest.|The first piece goes from hand to hand. In the group photo everyone’s still holding on to a corner.|La première pièce passe de main en main. Sur la photo de groupe, chacun en tient encore un bout.|Il primo pezzo passa di mano in mano. Nella foto di gruppo ne tengono tutti un pezzetto.|La primera pieza pasa de mano en mano. En la foto de grupo todos siguen agarrando una esquina.|記念の第一号がみんなの手を回る。集合写真でも全員がどこかしら端をつかんでいる。|第一件产品在大家手里传了一圈。拍合影时，人人都还捏着一角。
Das erste Stück kommt in die Vitrine. Sobald der Kunde es zurückgibt.|The first one goes in the display case. As soon as the customer returns it.|Le premier ira en vitrine. Dès que le client le rendra.|Il primo va in vetrina. Appena il cliente lo restituisce.|El primero irá a la vitrina. En cuanto lo devuelva el cliente.|第1号は展示ケースに。お客様が返品したらね。|第一件要摆进展示柜。等客户退回来就摆。
`),
  pallet:registerLocale(`
Die erste Palette rollt zum Lkw. Beim Rückweg bringt der Stapler ein Tablett mit, und die ganze Schicht läuft hinterher.|The first pallet rolls out to the lorry. The forklift comes back with a tray and the whole shift in tow.|La première palette part au camion. Le chariot revient avec un plateau, suivi de toute l’équipe.|Il primo bancale va al camion. Il muletto torna con un vassoio e tutto il turno al seguito.|El primer palé sale hacia el camión. La carretilla vuelve con una bandeja y todo el turno detrás.|最初のパレットがトラックへ向かう。帰りのフォークリフトにはごちそうが載り、班のみんなが後をついてくる。|第一托货送上了卡车。叉车回来时载着一盘点心，身后跟着整个班组。
Die Rampe ist frei. Die Schnittchen haben Vorfahrt.|The loading bay is clear. Canapés have right of way.|Quai dégagé. Priorité aux petits fours.|Rampa libera. Precedenza alle tartine.|Muelle libre. Los canapés tienen prioridad.|荷台を空けて。カナッペ優先です。|月台已清空。小点心优先通行。
`),
  relief:registerLocale(`
Am alten Engpass ist endlich Platz. Die Schicht stellt den Festtisch genau dorthin.|There’s finally room at the old bottleneck. The crew put the party table right there.|Le passage est enfin dégagé. L’équipe y installe aussitôt la table du banquet.|L’ingorgo è sparito. La squadra piazza il tavolo della festa proprio lì.|Por fin hay sitio donde se formaba el atasco. El turno coloca allí la mesa de la fiesta.|渋滞していた場所がやっと空いた。そこへ早速、みんなで宴会用の机を運び込む。|老堵点终于腾出了地方。大伙儿当即把宴席摆在了原地。
Wer an die Torte will, muss sich leider anstellen.|I’m afraid there’s a queue for cake.|Pour le gâteau, il va falloir faire la queue.|Per la torta purtroppo c’è la fila.|Para la tarta hay que hacer cola, me temo.|ケーキの方は、恐れ入りますが一列に。|想吃蛋糕的各位，麻烦排一下队。
`),
  invoice:registerLocale(`
Die erste Rechnung ist unterwegs. Auf den Durchschlag setzt die ganze Schicht ihre Unterschrift.|The first invoice is in the post. The entire shift signs the carbon copy.|La première facture est partie. Toute l’équipe signe le double.|La prima fattura è partita. Tutto il turno firma la copia.|La primera factura ya va de camino. Todo el turno firma la copia.|最初の請求書を発送した。控えには班の全員が署名した。|第一张发票寄出去了。全班人在底单上都签了名。
Den Sekt schreiben wir erst mal an.|Put the bubbly on our tab for now.|Le champagne, mettez-le sur notre ardoise.|Per lo spumante, segni pure sul conto.|De momento, apunte el cava en la cuenta.|シャンパンはとりあえずツケで。|香槟先记账吧。
`),
  receipt:registerLocale(`
Hilde stempelt die erste Rechnung als bezahlt. Beim dritten Jubelruf trägt auch der Chef einen Stempel auf der Stirn.|Hilde stamps the first invoice paid. By the third cheer, the boss has a stamp on his forehead too.|Hilde tamponne la première facture acquittée. Au troisième hourra, le patron a le même tampon sur le front.|Hilde timbra la prima fattura pagata. Al terzo evviva anche il capo ha il timbro in fronte.|Hilde sella la primera factura pagada. Al tercer hurra, el jefe también lleva el sello en la frente.|ヒルデが最初の請求書に入金済みの印を押す。三度目の万歳で、社長のおでこにも同じ印が。|希尔德给第一张发票盖上了收讫章。欢呼到第三声，老板脑门上也多了个章。
Bei Ihnen war ich mir mit dem Gegenwert nicht ganz sicher.|In your case, sir, I wasn’t quite sure we got value for money.|Pour vous, patron, j’ai un doute sur le rapport qualité-prix.|Per lei, capo, ho qualche dubbio sul rapporto qualità-prezzo.|En su caso, jefe, tengo mis dudas sobre la relación calidad-precio.|社長の分は、元が取れたかどうか微妙ですけどね。|至于您，老板，这钱花得值不值我还拿不准。
`),
  premium:registerLocale(`
Noch vor dem Fest ist die Eillieferung verladen. Der Versand singt, bis der Fahrer mit der Hupe einsteigt.|The rush order is loaded in time for Christmas. Dispatch sings carols until the driver joins in on the horn.|La commande urgente est chargée avant Noël. Le chauffeur accompagne au klaxon les chants du quai.|L’ordine urgente è a bordo prima di Natale. Il camionista accompagna col clacson il coro del magazzino.|El pedido urgente está cargado antes de Navidad. El chófer acompaña los villancicos con el claxon.|クリスマスの急ぎの荷物が間に合った。出荷係の聖歌にトラックのクラクションが加わる。|圣诞急单按时装好了车。发货组唱起了圣诞歌，司机按着喇叭伴奏。
Der Kunde hat den Zuschlag bezahlt. Der Korken hängt noch im Lametta.|The customer paid the bonus. The cork is still in the tinsel.|Le client a payé la prime. Le bouchon est encore dans les guirlandes.|Il cliente ha pagato il premio. Il tappo è ancora nei festoni.|El cliente pagó el extra. El corcho sigue en el espumillón.|追加代金が入金されました。コルクはまだツリーに。|客户付了加急费。瓶塞还挂在彩带上。
`),
  thousand:registerLocale(`
Beim tausendsten Verkauf wirft der Versand die Mützen hoch. Eine davon geht mit auf die Reise.|On the thousandth sale, Dispatch tosses its caps in the air. One goes out with the goods.|À la millième vente, les casquettes volent sur le quai. L’une d’elles part avec la marchandise.|Alla millesima vendita volano i berretti. Uno parte con la merce.|En la venta número mil vuelan las gorras. Una se va con la mercancía.|千個目が売れて出荷係が帽子を投げ上げた。一つはそのまま出荷された。|卖出第一千件时，发货组把帽子抛上了天。有一顶跟着货走了。
Schreiben Sie »Jubiläumsgeschenk« auf den Lieferschein.|Put “anniversary gift” on the delivery note.|Mettez « cadeau souvenir » sur le bon de livraison.|Scriva «omaggio» sulla bolla.|Ponga «regalo conmemorativo» en el albarán.|納品書には記念品と書いといて。|送货单上添一行，纪念赠品。
`),
  anniversary:registerLocale(`
Zum Firmengeburtstag kommt das alte Belegschaftsfoto auf den Tisch. Alle erkennen sofort die Werkbank.|The old staff photo comes out for the company birthday. Everyone recognises the workbench at once.|Pour l’anniversaire, on ressort la photo du personnel. Tout le monde reconnaît aussitôt l’établi.|Per la festa si tira fuori la vecchia foto del personale. Tutti riconoscono subito il banco da lavoro.|En el aniversario sale a la luz la vieja foto de la plantilla. Todos reconocen enseguida el banco de trabajo.|創業記念に昔の集合写真を広げた。みんな一目で作業台がわかった。|厂庆时，大家翻出当年的集体照。一眼就认出了那张工作台。
Die hat sich in zwanzig Jahren wirklich gut gehalten.|It’s aged remarkably well in twenty years.|Il a plutôt bien vieilli en vingt ans.|Si è conservato benissimo in vent’anni.|Se ha conservado de maravilla en veinte años.|二十年たっても若々しいねえ。|二十年了，它倒是一点儿没老。
`),
  buying:registerLocale(`
Zur Feier der dritten eigenen Bestellung stapelt der Einkauf die Lieferscheine unter der Torte.|Purchasing celebrates its third order by stacking the delivery slips under the cake.|Les achats fêtent leur troisième commande. Les bons de livraison tiennent lieu de napperon.|Per festeggiare il terzo ordine, l’ufficio acquisti mette le bolle sotto la torta.|Compras celebra su tercer pedido poniendo los albaranes bajo la tarta.|三度目の自前の発注を祝って、購買係は納品書を重ねてケーキの下に敷いた。|为庆祝第三次亲自订货，采购员把送货单叠在一起，垫在蛋糕下。
Die Sahne war pünktlich. Die Gabeln kommen morgen.|The cream was on time. Forks are due tomorrow.|La crème était à l’heure. Les fourchettes arrivent demain.|La panna è puntuale. Le forchette arrivano domani.|La nata llegó a tiempo. Los tenedores llegan mañana.|クリームは予定どおり。フォークは明日です。|奶油准时到了。叉子明天到。
`),
  quarter:registerLocale(`
Hilde legt die letzten Monatsabschlüsse nebeneinander. Als sie das Plus im Quartal bestätigt, klirren die Gläser.|Hilde lays out the monthly statements. The moment she confirms the quarter ended in the black, glasses clink.|Hilde étale les relevés mensuels. Dès qu’elle confirme le trimestre positif, les verres s’entrechoquent.|Hilde allinea i conti mensili. Appena conferma il trimestre in attivo, tintinnano i bicchieri.|Hilde extiende las cuentas mensuales. En cuanto confirma el trimestre en positivo, chocan las copas.|ヒルデが月ごとの帳簿を並べた。四半期の収支はプラス。その一言でグラスが鳴る。|希尔德排开几个月的账单。刚确认本季度现金有结余，碰杯声就响成一片。
Unterm Strich ein Plus, Chef. Ich habe vorsichtshalber nachgerechnet. Zweimal.|We’re in the black, boss. I checked just in case. Twice.|On est dans le vert, chef. J’ai refait le calcul par prudence. Deux fois.|Siamo in attivo, capo. Per prudenza ho rifatto i conti. Due volte.|Saldamos en positivo, jefe. Lo comprobé por si acaso. Dos veces.|社長、差し引き黒字です。念のため計算し直しました。二度も。|老板，总算是正数。我谨慎起见又算了两遍。
`),
  reserve:registerLocale(`
Die Rücklage ist beisammen. Beim Anstoßen schiebt Hilde dem Chef vorsichtig die Preisliste unter dem Glas weg.|The reserve is in place. As they toast, Hilde gently slips the price list from under the boss’s glass.|La réserve est constituée. En trinquant, Hilde retire discrètement le tarif de sous le verre du patron.|La riserva è pronta. Al brindisi Hilde sfila il listino da sotto il bicchiere del capo.|Ya hay un colchón de caja. Al brindar, Hilde retira la tarifa de debajo de la copa del jefe.|蓄えができた。乾杯の隙にヒルデは社長のグラスの下からそっと価格表を抜き取った。|备用金攒够了。趁着碰杯，希尔德悄悄抽走了老板杯底下的价目表。
Drei Monate reicht die Kasse, Chef. Wenn Sie den Katalog weglegen.|Cash for three months, boss. If you put that catalogue down.|Trois mois de trésorerie, patron. Si vous reposez ce catalogue.|Siamo coperti per tre mesi, capo. Se posa quel catalogo.|Hay caja para tres meses, jefe. Si suelta ese catálogo.|社長、資金はあと三か月もちます。そのカタログを閉じれば。|老板，钱够撑三个月。前提是您把那本目录放下。
`),
  stable:registerLocale(`
Ein halbes Jahr Arbeit hat sich bezahlt gemacht. Sogar der Bankdirektor schickt Blumen zum Fest.|Half a year’s work has paid off. Even the bank manager sends flowers to the party.|Six mois de travail ont porté leurs fruits. Même le banquier envoie des fleurs à la fête.|Sei mesi di lavoro hanno dato frutto. Persino il direttore di banca manda dei fiori.|Medio año de trabajo ha dado fruto. Hasta el director del banco manda flores.|半年の苦労が実った。お祝いに銀行の支店長からも花が届く。|半年的辛苦有了回报。连银行行长都送来了花篮。
Auf der Karte steht »Liebe Hilde«. Bisher stand da »Letzte Mahnung«.|The card says “Dear Hilde”. It used to say “Final notice”.|Sur la carte, « Chère Hilde ». D’habitude, c’est « Dernier rappel ».|Sul biglietto c’è scritto «Cara Hilde». Di solito è «Ultimo sollecito».|En la tarjeta pone «Querida Hilde». Antes ponía «Último aviso».|今度は「親愛なるヒルデ様」ですって。いつもは「最終通告」なのに。|卡片上写着“亲爱的希尔德”。以前都是“最后催款通知”。
`),
  employer:registerLocale(`
Die Stimmung im Werk ist bestens. Beim Fest lässt Hilde noch einmal abstimmen, diesmal per Handzeichen.|Morale is high. At the party Hilde calls for one more vote, this time by a show of hands.|Le moral est au beau fixe. À la fête, Hilde organise un dernier vote à main levée.|Il morale è alle stelle. Alla festa Hilde chiede un ultimo voto per alzata di mano.|La moral está por las nubes. En la fiesta Hilde propone una última votación a mano alzada.|職場の満足度は上々。宴会でもう一度、今度は挙手で採決を取るヒルデ。|全厂士气高涨。庆功会上，希尔德提议再投一次票，这回举手表决。
Die Belegschaft hat abgestimmt. Die Feier wird verlängert.|The staff have voted. The party gets overtime.|Le personnel a voté. La fête joue les prolongations.|Il personale ha votato. La festa fa gli straordinari.|La plantilla ha votado. La fiesta hace horas extra.|社員投票の結果、宴会の残業が決定しました。|员工投票通过。庆祝会加班。
`),
  gain:registerLocale(`
Seit der Verbesserung schafft die Schicht mehr als zuvor. Die Kantine kommt mit dem Nachschub kaum durch die Tür.|The crew is turning out more than before. The canteen can barely get the next tray through the door.|Depuis les travaux, la production grimpe. La cantine a du mal à faire passer les plateaux.|Dopo le modifiche il turno produce di più. Dalla mensa arrivano vassoi a fatica.|Tras los cambios el turno produce más. En la cantina no dan abasto con las bandejas.|改善で生産量が増えた。食堂から次の大皿が届く前にもう空っぽだ。|改进后，班组的产量上去了。食堂的下一盘点心还没进门，上一盘就空了。
Jetzt kommen wir mit dem Belegen der Brötchen nicht mehr hinterher.|Now the sandwich line can’t keep up.|Maintenant, c’est la chaîne des petits fours qui ne suit plus.|Ora non stiamo più dietro alle tartine.|Ahora la línea de canapés no da abasto.|今度はサンドイッチの生産が追いつきません。|现在跟不上的是三明治生产线了。
`),
  capital:registerLocale(`
Die Firma ist um ihre erste Tausend gewachsen. Beim Anstoßen blättert der Chef schon wieder in den Sonderangeboten.|The firm has gained its first thousand in value. During the toast the boss is already browsing special offers.|La société vaut mille de plus. En plein toast, le patron feuillette déjà les promotions.|L’azienda vale mille in più. Al brindisi il capo sfoglia già le offerte speciali.|La empresa vale mil más. En pleno brindis el jefe ya hojea las ofertas.|会社の財産が千も増えた。乾杯の最中に社長はもう特売品を眺めている。|公司净资产头一回涨了一千。大家正举杯，老板又在翻特价广告了。
Wer hat dem Chef den Maschinenkatalog gegeben?|Who gave the boss the machinery catalogue?|Qui a donné le catalogue des machines au patron ?|Chi ha dato il catalogo dei macchinari al capo?|¿Quién le dio al jefe el catálogo de máquinas?|社長に機械カタログを渡したのは誰？|谁把机器目录递给老板了？
`),
  car:registerLocale(`
Zur Taufe des neuen Dienstwagens strömen alle auf den Hof. Hilde fängt den Schlüsselbund mitten im Flug.|Everyone heads outside to christen the new company car. Hilde catches the keys in mid-air.|On sort baptiser la nouvelle voiture de fonction. Hilde attrape les clés au vol.|Tutti in cortile per il battesimo dell’auto aziendale. Hilde afferra le chiavi al volo.|Todos salen al patio a estrenar el coche de empresa. Hilde caza las llaves al vuelo.|新しい社用車のお披露目に全員が庭へ。ヒルデが宙を舞う鍵をキャッチした。|全厂人都到院里看新配的车。希尔德一伸手，接住了抛过来的车钥匙。
Den Schlüssel nehme ich, Chef. Sie hatten schon zwei Gläser.|I’ll take the keys, boss. You’ve had two glasses already.|Je garde les clés, chef. Vous en êtes à deux verres.|Le chiavi le tengo io, capo. Lei ha già bevuto due bicchieri.|Las llaves me las quedo yo, jefe. Ya lleva dos copas.|社長、鍵は預かります。もう2杯飲みましたよ。|钥匙我保管，老板。您已经喝了两杯。
`),
  estate:registerLocale(`
Zur Einweihung des neuen Heims bringt die Belegschaft Brot und Salz. Hilde bringt den Grundriss mit.|The crew brings bread and salt to the housewarming. Hilde brings the floor plan.|Le personnel apporte du pain et du sel à la crémaillère. Hilde apporte le plan.|Per la casa nuova il personale porta pane e sale. Hilde porta la planimetria.|La plantilla lleva pan y sal a la inauguración. Hilde lleva el plano.|新居祝いにみんなはパンと塩を持参。ヒルデは間取り図を持ってきた。|乔迁之喜，工人们带来了面包和盐。希尔德带来了平面图。
Nur damit wir nachher wieder rausfinden.|Just so we can find our way out later.|C’est pour retrouver la sortie tout à l’heure.|Giusto per ritrovare l’uscita più tardi.|Por si luego no encontramos la salida.|帰りに迷うといけませんからね。|免得散席时找不到出口。
`),
  regular:registerLocale(`
Der erste Stammkunde schickt Blumen. Im Versand wird der Strauß herumgereicht, bis das Telefon klingelt.|Our first regular sends flowers. Dispatch passes the bouquet around until the phone rings.|Notre premier habitué envoie des fleurs. Le bouquet fait le tour du quai quand le téléphone sonne.|Il primo cliente fisso manda dei fiori. Il mazzo fa il giro del magazzino finché squilla il telefono.|El primer cliente fijo manda flores. El ramo da la vuelta al almacén hasta que suena el teléfono.|初めての常連さんから花が届いた。出荷係が花束を回していると電話が鳴る。|第一位老主顾送来了花。发货组正传着花束欣赏，电话响了。
Der Kunde hat wieder angerufen. Diesmal wollte er die Bestellnummer.|The customer called again. This time they wanted the order number.|Le client a rappelé. Cette fois pour le numéro de commande.|Ha richiamato il cliente. Stavolta voleva il numero d’ordine.|Volvió a llamar el cliente. Esta vez pedía el número de pedido.|お客様からまた電話です。今回は注文番号の件でした。|客户又来电话了。这回要的是订单号。
`),
  loyal:registerLocale(`
Für den treuen Kunden deckt die Kantine inzwischen mit. Kaum ist die Suppe da, kommt die nächste Bestellung.|The canteen now sets a place for our faithful customer. The next order arrives with the soup.|La cantine met le couvert pour notre fidèle client. La commande suivante arrive avec la soupe.|In mensa apparecchiano anche per il cliente affezionato. Il nuovo ordine arriva con la zuppa.|En la cantina ya ponen cubierto para el cliente de siempre. El siguiente pedido llega con la sopa.|食堂ではお得意さんの席も用意した。スープと一緒に次の注文が届く。|食堂已经给老主顾留了座。汤刚端上来，下一张订单也到了。
Er nimmt wieder das Übliche.|He’ll have the usual.|Comme d’habitude pour monsieur.|Per lui il solito.|Para él, lo de siempre.|いつもの、だそうです。|他说，照旧。
`),
  punctual:registerLocale(`
Alle Liefertermine gehalten! Der Versand eröffnet das Fest auf den Glockenschlag. Der Chef kommt zu spät.|Every deadline met! Dispatch starts the party on the dot. The boss is late.|Tous les délais tenus ! La fête commence à l’heure pile. Le patron est en retard.|Consegne tutte puntuali! La festa comincia in perfetto orario. Il capo è in ritardo.|¡Todo a tiempo! La fiesta empieza en punto. El jefe llega tarde.|納期を守り抜いた！ 出荷係は時間ぴったりに開宴。社長が遅刻した。|交货回回准时！发货组踩着钟声开席。老板迟到了。
Gut, dass wir den nicht ausliefern müssen.|Good thing we don’t have to deliver him.|Heureusement qu’on ne livre pas le patron.|Meno male che non dobbiamo consegnare lui.|Menos mal que no hay que entregarlo a él.|社長が納品物じゃなくてよかった。|幸亏不用给客户送老板。
`),
  parallel:registerLocale(`
Die zweite Linie läuft. Zum ersten gemeinsamen Fest bringt jede Mannschaft ihren eigenen Kartoffelsalat mit.|The second line is running. Each crew brings its own potato salad to their first joint party.|La deuxième ligne tourne. Pour la fête commune, chaque équipe apporte sa salade de pommes de terre.|La seconda linea è in moto. Alla prima festa insieme ogni squadra porta la sua insalata di patate.|La segunda línea está en marcha. Cada equipo trae su ensaladilla a la primera fiesta conjunta.|第二ラインが稼働。初の合同宴会に両班がそれぞれポテトサラダを持ってきた。|第二条线开动了。头一回联欢，两个班组各自带了一盆土豆沙拉。
Zwei Schlangen am Büfett, Chef. Wir haben das Prinzip verstanden.|Two lines at the buffet, boss. We got the idea.|Deux files au buffet, chef. On a compris le principe.|Due file al buffet, capo. Abbiamo capito il principio.|Dos colas en el bufé, jefe. Entendimos la idea.|社長、ビュッフェも2列です。要領はつかみました。|老板，自助餐也排了两条线。我们学会了。
`),
  third:registerLocale(`
Zur dritten Linie spendiert der Chef eine dreistöckige Torte. Der Anschnitt ist Sache der Arbeitsvorbereitung.|The boss orders a three-tier cake for the third line. Production planning is in charge of slicing.|Pour la troisième ligne, le patron offre une pièce montée à trois étages. Le bureau des méthodes prépare la découpe.|Per la terza linea il capo offre una torta a tre piani. Il taglio spetta alla pianificazione.|Para la tercera línea el jefe encarga una tarta de tres pisos. Planificación se ocupa del corte.|第三ラインのお祝いは社長おごりの三段ケーキ。切り分けは生産計画係の担当だ。|第三条线投产，老板请大家吃三层蛋糕。切分工作交给了生产计划组。
Wer hat das Obergeschoss schon abgenommen?|Who’s already removed the top floor?|Qui a déjà démonté le dernier étage ?|Chi ha già smontato l’ultimo piano?|¿Quién ha desmontado ya el último piso?|最上階を先に解体したのは誰だ？|谁先把顶层拆了？
`),
  duo:registerLocale(`
Am Packtisch liegen zum ersten Mal zwei verschiedene Produkte nebeneinander. Hilde holt die Etiketten und zwei Gläser.|Two different products sit side by side for the first time. Hilde fetches the labels and two glasses.|Deux produits différents côte à côte pour la première fois ! Hilde apporte les étiquettes et deux verres.|Per la prima volta sul tavolo ci sono due prodotti diversi. Hilde porta le etichette e due bicchieri.|Por primera vez hay dos productos distintos en la mesa. Hilde trae las etiquetas y dos copas.|初めて違う製品が二つ並んだ。ヒルデがラベルとグラスを二つ持ってくる。|两种不同的产品头一次并排摆在桌上。希尔德拿来了标签和两只杯子。
Auf die Vielfalt! Und wehe, einer vertauscht die Schildchen.|Here’s to variety! Now don’t mix up those labels.|Vive la diversité ! Et gare à qui inverse les étiquettes.|Viva la varietà! E guai a chi scambia le etichette.|¡Por la variedad! Y que nadie cambie las etiquetas.|多品種生産に乾杯！ ラベルは貼り間違えないでね。|为花样多了干杯！谁也别把标签贴反了。
`),
  series:registerLocale(`
Die neue Serie ist fertig. Für das Erinnerungsfoto sortiert Hilde die Mannschaft nach Größe.|The new batch is ready. Hilde lines the crew up by height for the souvenir photo.|La nouvelle série est prête. Hilde range l’équipe par taille pour la photo souvenir.|La nuova serie è pronta. Hilde mette la squadra in ordine di altezza per la foto ricordo.|La nueva serie está lista. Hilde coloca a la plantilla por estatura para la foto.|新シリーズが完成。ヒルデが記念写真のために一同を背の順に並べた。|新系列完工了。希尔德让大家按身高排队拍合影。
Bei der Ware sind die Toleranzen erheblich kleiner.|The tolerances on the goods are much tighter.|Pour les produits, les tolérances sont bien plus strictes.|Sul prodotto le tolleranze sono molto più strette.|En el producto las tolerancias son mucho menores.|製品の寸法はもう少し揃ってます。|产品的尺寸公差可比这小多了。
`),
  brand:registerLocale(`
Zum ersten Mal steht der eigene Name auf der Ware. Beim Fest klebt das neue Etikett schon auf jeder Flasche.|Our own name is on the goods at last. At the party every bottle already bears the new label.|Notre nom figure enfin sur les produits. À la fête, chaque bouteille porte déjà la nouvelle étiquette.|Finalmente c’è il nostro nome sulla merce. Alla festa ogni bottiglia ha già la nuova etichetta.|Por fin la mercancía lleva nuestro nombre. En la fiesta cada botella luce ya la nueva etiqueta.|初めて商品に自社の名前が載った。宴会ではもうすべての瓶に新しいラベルが貼られている。|货上头一回印了自家的名字。庆功会上，每个瓶子都已经贴上了新商标。
Und woran erkenne ich jetzt das Mineralwasser?|So how do I spot the sparkling water now?|Et je la reconnais comment, l’eau minérale ?|E adesso come riconosco l’acqua minerale?|¿Y ahora cómo distingo el agua mineral?|それで、どれがミネラルウォーター？|那我怎么认出哪瓶是矿泉水？
`),
  automatic:registerLocale(`
Die Verpackung läuft von allein. Die Packerei nutzt die freien Hände zum Klatschen, bis die Torte fehlt.|Packing runs by itself. The crew put their free hands to work clapping until the cake goes missing.|L’emballage tourne tout seul. L’équipe a les mains libres pour applaudir, puis le gâteau disparaît.|L’imballaggio va da solo. A mani libere tutti applaudono, finché sparisce la torta.|El embalaje ya va solo. Con las manos libres todos aplauden, hasta que desaparece la tarta.|包装が自動になり、空いた両手で拍手喝采。そこへケーキが消えた。|包装自动化了。大伙儿腾出双手正鼓掌，蛋糕却不见了。
Schaut mal in den Karton mit der Schleife.|Try the box with the bow.|Regardez dans le carton avec le ruban.|Guardate nella scatola col fiocco.|Mirad en la caja con el lazo.|リボンの付いた箱を開けてみて。|看看那个系蝴蝶结的箱子。
`),
  invention:registerLocale(`
Der Durchbruch ist geschafft. Das Labor rückt mit einem Tablett an. Auf jedem Glas klebt eine Probennummer.|A breakthrough at last! The lab arrives with a tray. Every glass has a sample number.|Enfin une découverte ! Le labo arrive avec un plateau. Chaque verre porte un numéro d’échantillon.|La scoperta è fatta! Dal laboratorio arriva un vassoio. Ogni bicchiere ha un numero di campione.|¡Lo conseguimos! El laboratorio trae una bandeja. Cada copa lleva un número de muestra.|ついに研究が実った。研究班が運ぶお盆のグラスには、一つずつ試料番号が付いている。|研究终于有了突破！实验室端来一盘酒，每只杯子上都贴着样品编号。
Die Versuchsreihe ist beendet. Jetzt testen wir den Sekt.|Trials complete. Next up, testing the bubbly.|Essais terminés. On teste les bulles.|Prove finite. Ora testiamo lo spumante.|Ensayos terminados. Ahora probamos el cava.|実験終了。次はスパークリングワインの試験です。|试验结束。现在测试气泡酒。
`),
  retrofit:registerLocale(`
Die neue Technik sitzt. Nach der letzten Schraube reicht der Monteur feierlich sein Werkzeug weiter.|The new kit is in. After the last bolt, the fitter solemnly hands over the tools.|Le nouveau matériel est en place. Dernière vis serrée, le monteur passe solennellement ses outils.|La modifica è pronta. Stretta l’ultima vite, il tecnico passa solennemente gli attrezzi.|La mejora está lista. Tras el último tornillo, el mecánico entrega solemnemente sus herramientas.|改造完了。最後のねじを締めた整備士が、おごそかに工具を手渡した。|升级完工。拧紧最后一颗螺丝，机修师傅郑重地交出了工具。
Jetzt brauchen wir nur noch den Korkenzieher.|All we need now is the corkscrew.|Il ne manque plus que le tire-bouchon.|Ora manca solo il cavatappi.|Ya solo falta el sacacorchos.|あとはコルク抜きだけです。|现在就差一把开瓶器。
`),
  link:registerLocale(`
Die Werke tauschen endlich Waren aus. Zum Einstand schickt die eine Kantine Würstchen, die andere Senf.|The plants are trading goods at last. To celebrate, one canteen sends sausages, the other mustard.|Les usines échangent enfin leurs produits. Pour fêter ça, une cantine envoie des saucisses, l’autre la moutarde.|Finalmente le fabbriche si scambiano merci. Per festeggiare, una mensa manda salsicce e l’altra senape.|Las fábricas ya intercambian mercancías. Para celebrarlo, una cantina envía salchichas y la otra mostaza.|工場間の輸送が始まった。お祝いに片方の食堂からソーセージ、もう片方からマスタードが届く。|厂际运输开通了。为了庆祝，一边食堂送香肠，另一边送芥末。
Treffpunkt auf halber Strecke. Jeder bringt ein Brötchen mit.|Meet halfway. Bring your own bread roll.|Rendez-vous à mi-chemin. Chacun apporte son pain.|Appuntamento a metà strada. Portate il pane.|Nos vemos a medio camino. Que cada uno traiga pan.|集合は中間地点。パンは各自持参で。|半路会合，面包自备。
`),
  branch:registerLocale(`
Das Band vor dem neuen Werk ist durchgeschnitten. Die Mannschaft zieht mit der Blaskapelle in die Halle ein.|The ribbon at the new plant is cut. The crew march into the hall with the brass band.|Le ruban de la nouvelle usine est coupé. L’équipe entre dans l’atelier avec la fanfare.|Tagliato il nastro del nuovo stabilimento, la squadra entra in officina con la banda.|Cortada la cinta de la nueva fábrica, la plantilla entra en la nave con la banda.|新工場のテープカットが済み、みんなが楽団と一緒に工場へ行進する。|新厂剪彩完毕。大伙儿跟着铜管乐队走进车间。
Die Tuba passt nur durchs Rolltor.|The tuba has to go through the loading bay.|Pour le tuba, passez par le quai.|La tuba passa solo dal portone.|La tuba solo cabe por el portón.|チューバは搬入口からお願いします。|大号得走货运门。
`),
  lead:registerLocale(`
Der Vertrieb hängt die neue Rangliste auf. Die ganze Halle singt, bis das Telefon der Konkurrenz durchklingelt.|Sales pins up the rankings. The whole shop sings until a rival calls.|Les ventes affichent le classement. Tout l’atelier chante jusqu’au coup de fil du concurrent.|Le vendite appendono la classifica. Tutti cantano finché telefona la concorrenza.|Ventas cuelga la clasificación. Toda la fábrica canta hasta que llama la competencia.|営業が順位表を貼り出した。工場中が歌い出し、そこにライバル社から電話が入る。|销售部贴出了排行榜。全厂齐声高歌，直到对手打来电话。
Hilde, lesen Sie ihm ruhig auch die zweite Zeile vor.|Hilde, go on, read them the second line too.|Hilde, lisez-lui aussi la deuxième ligne.|Hilde, gli legga pure la seconda riga.|Hilde, léale también la segunda línea.|ヒルデ、二位のところも読んであげて。|希尔德，把第二名也念给他听听。
`),
  stake:registerLocale(`
Der erste Anteil am Nachbarwerk ist gekauft. Hilde schneidet dem Chef ein passendes Stück vom Festkuchen ab.|We’ve bought a stake in the neighbouring plant. Hilde cuts the boss a matching slice of cake.|Nous voilà actionnaires de l’usine voisine. Hilde coupe au patron sa part du gâteau, à l’échelle.|Abbiamo una quota della fabbrica vicina. Hilde taglia al capo una fetta di torta in proporzione.|Ya tenemos acciones de la fábrica vecina. Hilde corta al jefe una porción de tarta proporcional.|隣の工場の株を手に入れた。ヒルデが持ち分に合わせて社長のケーキを切る。|隔壁厂的股份到手了。希尔德照着持股比例给老板切了块蛋糕。
Für die Kirsche reichen die Stimmrechte noch nicht.|You don’t have the votes for the cherry yet.|Pour la cerise, il vous manque encore des voix.|Per la ciliegina le mancano ancora dei voti.|Para la guinda aún le faltan votos.|サクランボにはまだ票が足りません。|想拿樱桃，票数还差点儿。
`),
  control:registerLocale(`
Die erste Mehrheit ist sicher. Auf der Feier im Nachbarwerk lässt der Chef gleich über die Musik abstimmen.|Our first majority! At the other plant’s party the boss calls a vote on the music.|Première majorité ! À la fête de l’usine voisine, le patron met aussitôt la musique aux voix.|Prima maggioranza! Alla festa dell’altra fabbrica il capo mette subito ai voti la musica.|¡Primera mayoría! En la fiesta de la otra fábrica el jefe somete la música a votación.|初めて過半数を取った。先方の祝賀会で社長はさっそく選曲を投票にかけた。|头一次拿到控股权。到了对方厂里的庆功会，老板马上提议投票选曲。
Hier gilt eine Stimme pro Nase, Chef. Sie tanzen jetzt Polka.|One vote per head here, boss. You’re dancing the polka.|Ici, c’est une voix par tête, patron. À vous la polka.|Qui si vota per testa, capo. Adesso balla la polka.|Aquí toca un voto por persona, jefe. A bailar la polca.|ここは一人一票です、社長。さあ、ポルカをどうぞ。|这儿一人一票，老板。您得跳波尔卡了。
`),
  director:registerLocale(`
Beim Einstand der neuen Werksleitung bestellt der Chef ein Glas und wartet. Hilde sieht auf die Uhr.|At the new manager’s welcome party the boss orders a drink and waits. Hilde checks her watch.|À la fête de la nouvelle direction, le patron commande un verre et attend. Hilde regarde l’heure.|Alla festa per la nuova direzione il capo ordina da bere e aspetta. Hilde guarda l’ora.|En la fiesta de la nueva dirección el jefe pide una copa y espera. Hilde mira el reloj.|新工場長の歓迎会で社長が飲み物を頼んで待っている。ヒルデは時計を見た。|新厂长的欢迎会上，老板点了一杯酒，坐等人送来。希尔德看了看表。
Chef, Sie dürfen sich trotzdem noch selbst einschenken.|Boss, you’re still allowed to pour your own drink.|Patron, vous avez encore le droit de vous servir.|Capo, può ancora servirsi da solo.|Jefe, todavía puede servirse usted mismo.|社長、ご自分で注ぐのは禁止されてませんよ。|老板，您还是可以自己倒酒的。
`),
  magnate:registerLocale(`
Aus allen Werken kommen Gratulanten. Für das Gruppenfoto muss der Fotograf bis auf die andere Straßenseite.|Well-wishers arrive from every plant. The photographer has to cross the street to fit everyone in.|Tous les sites ont envoyé du monde. Pour la photo, le photographe doit traverser la rue.|Arrivano da tutti gli stabilimenti. Per farli entrare nella foto il fotografo attraversa la strada.|Llegan de todas las fábricas. El fotógrafo cruza la calle para que todos salgan en la foto.|全工場からお祝いに駆けつけた。全員を一枚に収めるため、写真屋は通りの向こうまで下がる。|各厂都来道贺。为了把大家都拍进去，摄影师一直退到马路对面。
Auf unseren Erfolg! Die Rede der Direktion fällt auf Wunsch der Belegschaft aus.|To our success! At the crew’s request, management’s speech has been cancelled.|À notre succès ! À la demande du personnel, le discours de la direction est annulé.|Al nostro successo! Su richiesta del personale, niente discorso della direzione.|¡Por nuestro éxito! A petición de la plantilla se cancela el discurso de la dirección.|成功に乾杯！社員の希望により社長の挨拶は中止です。|为成功干杯！应员工要求，取消领导讲话。
`)
}
