'use strict'

// Construction toolbar, land and district map.
registerLocale(`
Infrastruktur|Infrastructure|Infrastructures|Infrastrutture|Infraestructura|インフラ|基础设施
Stammwerk erweitern|Expand home plant|Agrandir l’usine principale|Amplia lo stabilimento principale|Ampliar la planta principal|本工場を拡張|扩建总厂
Bauland|Land|Terrains|Terreni|Terrenos|用地|地块
Maschinen|Machines|Machines|Macchine|Máquinas|機械|机器
Wege|Paths|Voies|Percorsi|Vías|通路|道路
Logistik|Logistics|Logistique|Logistica|Logística|物流|物流
Schutz|Safety|Sécurité|Sicurezza|Seguridad|安全|安全
Erst {0} schließen.|Close {0} first.|Ferme d’abord « {0} ».|Prima chiudi «{0}».|Primero cierra «{0}».|先に「{0}」を閉じてください。|请先关闭“{0}”。
Fuhrpark|Fleet|Flotte|Flotta|Flota|車両|车队
Gewerbegebiet Blechstadt|Blechstadt Industrial Park|Zone industrielle de Blechstadt|Zona industriale di Blechstadt|Polígono industrial de Blechstadt|ブレヒシュタット工業団地|布莱希施塔特工业园
Betriebsbesuch|Plant visit|Visite d’usine|Visita in fabbrica|Visita a la fábrica|工場訪問|参观工厂
Werksverkehr|Plant routes|Liaisons entre usines|Trasporti tra stabilimenti|Rutas entre fábricas|工場間輸送|厂际运输
Ausschreibungen|Tenders|Appels d’offres|Gare d’appalto|Licitaciones|入札|招标
{0} × {1} Felder|{0} × {1} tiles|{0} × {1} cases|{0} × {1} caselle|{0} × {1} casillas|{0} × {1}マス|{0} × {1} 格
Kein Anschluss|Not adjacent|Non adjacent|Non adiacente|No colinda|隣接地なし|未相邻
Eigene Flurstücke|Plots owned|Parcelles acquises|Lotti di proprietà|Parcelas en propiedad|所有区画|自有地块
{0} von {1}|{0} of {1}|{0} sur {1}|{0} su {1}|{0} de {1}|{1}中{0}|{0} / {1}
Das Bauamt verkauft angrenzende Wiesen. Die Maulwürfe ziehen auf eigene Kosten um.|City Hall is selling the adjoining meadows. The moles will cover their own moving costs.|La mairie vend les prés voisins. Les taupes déménagent à leurs frais.|Il comune vende i prati confinanti. Le talpe traslocano a proprie spese.|El ayuntamiento vende los prados colindantes. Los topos se pagan la mudanza.|市が隣の牧草地を売り出しました。モグラの引っ越し費用は自己負担です。|市政厅出售相邻的草地。鼹鼠搬家，费用自理。
Auf der Karte kaufen|Buy on map|Acheter sur la carte|Acquista sulla mappa|Comprar en el mapa|地図で購入|在地图上购买
Hallenboden ziehen|Drag to lay floor|Tracer le sol|Traccia pavimento|Trazar suelo|床をドラッグで敷く|拖动铺设地板
Nachbarwerke|Nearby plants|Usines voisines|Fabbriche vicine|Fábricas vecinas|近隣の工場|附近工厂
Industrieatlas|Industry atlas|Atlas industriel|Atlante industriale|Atlas industrial|工業地図|工业地图
{0} von 3 Betrieben übernommen|{0} of 3 plants acquired|{0} usines sur 3 acquises|{0} stabilimenti su 3 acquisiti|{0} de 3 fábricas adquiridas|3工場中{0}工場を買収|已收购 {0} 家，共 3 家
Übersicht|Overview|Vue d’ensemble|Panoramica|Vista general|全体図|总览
Eigenes Werk|Owned|Acquise|Di proprietà|Propia|自社工場|自有工厂
Ruhend|Idle|À l’arrêt|In pausa|Inactiva|休止中|已停产
Prüft Gebot|Reviewing bid|Offre à l’étude|Offerta in esame|Estudiando oferta|入札審査中|报价审核中
Zeigen|Locate|Localiser|Mostra|Mostrar|場所を表示|定位
Verwalten|Manage|Gérer|Gestisci|Gestionar|管理|管理
Blechstadt|Blechstadt|Blechstadt|Blechstadt|Blechstadt|ブレヒシュタット|布莱希施塔特
Westhafen|West Harbour|Port ouest|Porto ovest|Puerto oeste|西港|西港
Ostpark|East Park|Parc est|Parco est|Parque este|東公園|东园
Südbahnhof|South Station|Gare du Sud|Stazione sud|Estación sur|南駅|南站
Kroll & Söhne|Kroll & Sons|Kroll et Fils|Kroll e Figli|Kroll e Hijos|クロル親子商会|克罗尔父子公司
Schön & Färber|Gloss & Coats|Joly & Teint|Bella & Tinta|Bello y Tinte|美彩塗料|粉饰涂料
Motoren Ruhiglauf|Hush Motors|Moteurs Silence|Motori Silenzio|Motores Silencio|静音モーター|静音电机
`)

// A visit to the owner, offers and operating costs.
registerLocale(`
Die Söhne? Hab ich ausgezahlt. Wissen Sie, was es kostet, so ein Schild neu vergolden zu lassen?|The sons? I bought them out. Have you priced gold leaf for a sign that size?|Les fils ? J’ai racheté leurs parts. Vous savez ce que ça coûte, de redorer une enseigne pareille ?|I figli? Ho comprato le loro quote. Sa quanto costa far dorare di nuovo un’insegna così?|¿Los hijos? Les compré su parte. ¿Sabe lo que cuesta volver a dorar un letrero así?|息子たち？ 株は私が全部買い取りました。あの看板、金箔を張り直すといくらかかるとお思いで？|儿子们？他们的股份我都买下来了。您知道这么大的招牌重新贴金得花多少钱吗？
Über den Preis können wir reden. Über das Rot am Eingang nicht. Das hat meine Frau ausgesucht.|The price is negotiable. The red at the entrance stays. My wife picked it.|Le prix se discute. Le rouge à l’entrée, non. C’est ma femme qui l’a choisi.|Sul prezzo possiamo trattare. Sul rosso all’ingresso no. L’ha scelto mia moglie.|El precio es negociable. El rojo de la entrada, no. Lo eligió mi mujer.|値段の相談はできます。玄関の赤だけは譲れません。妻が選んだ色ですから。|价钱好商量。门口那抹红可不能改，那是我太太挑的。
Bei uns läuft jeder Motor Probe. Die Nachbarn kennen die Seriennummern am Geräusch.|We test every motor. The neighbours can tell the serial number by ear.|On essaie chaque moteur. Les voisins reconnaissent les numéros de série à l’oreille.|Collaudiamo ogni motore. I vicini riconoscono i numeri di serie a orecchio.|Probamos cada motor. Los vecinos reconocen el número de serie de oído.|モーターは全台試運転します。ご近所さんは音だけで製造番号まで分かるんですよ。|每台电机都要试转。邻居光听声音就能报出序列号。
Die Schlüssel hängen beim Pförtner. Die Bücher habe ich Ihnen hier hingelegt.|The keys are at the gatehouse. I’ve left the books here for you.|Les clés sont chez le gardien. Je vous ai posé les comptes ici.|Le chiavi sono in portineria. Le ho lasciato qui i registri.|Las llaves están en portería. Le he dejado aquí los libros de cuentas.|鍵は守衛室に。帳簿はこちらに置いておきました。|钥匙在门卫那儿，账本给您放这儿了。
Ich rechne das kurz nach. Hat jemand den Bleistift gesehen?|Let me check the figures. Has anyone seen my pencil?|Je refais le calcul. Quelqu’un a vu mon crayon ?|Rifaccio i conti. Qualcuno ha visto la mia matita?|Voy a comprobar las cifras. ¿Alguien ha visto mi lápiz?|ちょっと計算してみます。誰か鉛筆を見ませんでしたか？|我再算算。谁看见我的铅笔了？
Für {0} gehört Ihnen die ganze Firma. Den Bleistift behalte ich.|For {0} the whole company is yours. I’m keeping the pencil.|Pour {0}, toute la société est à vous. Je garde le crayon.|Per {0} l’intera azienda è sua. La matita me la tengo.|Por {0}, la empresa entera es suya. El lápiz me lo quedo.|{0}なら会社ごとお譲りします。鉛筆は私がもらいます。|出 {0}，整家公司就归您了。铅笔我留着。
Produkt|Product|Produit|Prodotto|Producto|製品|产品
Monatliche Kapazität|Monthly capacity|Capacité mensuelle|Capacità mensile|Capacidad mensual|月間生産能力|月产能
Fixkosten|Fixed costs|Coûts fixes|Costi fissi|Gastos fijos|固定費|固定成本
Zuletzt gefertigt|Last output|Dernière production|Ultima produzione|Última producción|前回生産数|上期产量
Seit Übernahme|Since acquisition|Depuis le rachat|Dall’acquisizione|Desde la compra|買収後の収支|收购以来
Transport planen|Plan shipment|Planifier le transport|Pianifica trasporto|Planificar envío|輸送計画|安排运输
Stilllegen|Shut down|Arrêter|Ferma|Parar|操業停止|停产
Anfahren|Start up|Démarrer|Avvia|Arrancar|操業開始|开工
Überschüsse verkaufen|Sell surplus|Vendre le surplus|Vendi eccedenze|Vender excedentes|余剰分を売却|出售余货
Automatik verkauft den Bestand über {0} Stück.|Auto-sale keeps {0} units and sells the rest.|La vente automatique garde {0} unités et vend le reste.|La vendita automatica tiene {0} pezzi e vende il resto.|La venta automática guarda {0} unidades y vende el resto.|在庫が{0}個を超えた分は自動で売却します。|自动保留 {0} 件库存，多余部分出售。
Automatik verkauft den Bestand über {0} Stück. Angeliefertes Weißblech spart je 0,92 M.|Stock above {0} units sells automatically. Each sheet of tinplate you supply saves 0.92 M.|Le stock au-delà de {0} unités est vendu automatiquement. Chaque feuille de fer-blanc livrée économise 0,92 M.|Le scorte oltre {0} pezzi sono vendute in automatico. Ogni foglio di banda stagnata fornito fa risparmiare 0,92 M.|Se venden automáticamente las existencias que superen las {0} unidades. Cada hoja de hojalata recibida ahorra 0,92 M.|在庫が{0}個を超えた分は自動売却。ブリキ板を届けると1枚につき0.92 M節約できます。|超过 {0} 件的库存自动出售。每运来一张马口铁可节省 0.92 M。
Das Lager ist leer.|The warehouse is empty.|L’entrepôt est vide.|Il magazzino è vuoto.|El almacén está vacío.|倉庫は空です。|仓库是空的。
Halle {0} bauen|Build hall {0}|Construire l’atelier {0}|Costruisci capannone {0}|Construir nave {0}|第{0}工場棟を建設|建造 {0} 号厂房
Voll ausgebaut.|Fully expanded.|Extension maximale.|Espansione completa.|Ampliación completa.|拡張完了。|已扩建至上限。
Werk zeigen|Locate plant|Voir l’usine|Mostra fabbrica|Ver fábrica|工場を表示|查看工厂
Richtpreis|Asking price|Prix demandé|Prezzo richiesto|Precio pedido|希望価格|要价
Materialkosten pro Stück|Material cost per unit|Matières par pièce|Materiali per pezzo|Material por unidad|製品1個の材料費|单位材料成本
Angebot liegt vor|Offer pending|Offre en attente|Offerta in attesa|Oferta pendiente|回答待ち|等待答复
Dein Angebot|Your offer|Ton offre|La tua offerta|Tu oferta|提示額|你的报价
Gegenangebot annehmen|Accept counteroffer|Accepter la contre-offre|Accetta controfferta|Aceptar contraoferta|対案を受諾|接受还价
Verbindlich bieten|Place binding bid|Faire une offre ferme|Fai offerta vincolante|Hacer oferta firme|正式に入札|提交正式报价
Bei Zusage gehen Kaufpreis und Werk sofort über. Die Antwort kommt nach vier Spieltagen.|If accepted, payment and ownership transfer immediately. Expect a reply in four game days.|Si l’offre est acceptée, paiement et transfert sont immédiats. Réponse dans quatre jours de jeu.|Se l’offerta è accettata, pagamento e passaggio di proprietà sono immediati. Risposta tra quattro giorni di gioco.|Si aceptan, el pago y el traspaso son inmediatos. Responderán en cuatro días de juego.|合意すると即座に代金が引き落とされ、工場は自社のものになります。回答はゲーム内で4日後です。|对方同意后立即付款并接收工厂。游戏内 4 天后答复。
{0} prüft dein Angebot über {1}.|{0} is reviewing your offer of {1}.|{0} étudie ton offre de {1}.|{0} sta valutando la tua offerta di {1}.|{0} estudia tu oferta de {1}.|{0}が{1}の提示額を検討中です。|{0} 正在考虑你提出的 {1} 报价。
{0} bietet dir {1} für {2} an.|{0} offers you {1} for {2}.|{0} te propose {1} pour {2}.|{0} ti propone {1} per {2}.|{0} te ofrece {1} por {2}.|{0}が{1}を{2}で売りたいそうです。|{0} 愿以 {2} 将 {1} 卖给你。
Übernahme gescheitert. Für {0} fehlen {1}.|Acquisition failed. You’re {1} short for {0}.|Rachat impossible. Il manque {1} pour {0}.|Acquisizione fallita. Mancano {1} per {0}.|Compra fallida. Faltan {1} para adquirir {0}.|買収失敗。{0}の購入には{1}足りません。|收购失败。买下 {0} 还差 {1}。
Übernahme|Acquisition|Rachat|Acquisizione|Adquisición|買収|收购
{0} gehört uns. {1} übergibt die Schlüssel. Jetzt Werksverkehr einrichten.|We own {0}. {1} hands over the keys. Set up a transport route now.|{0} est à nous. {1} remet les clés. Organise le transport entre usines.|{0} è nostra. {1} consegna le chiavi. Organizza i trasporti tra stabilimenti.|{0} ya es nuestra. {1} entrega las llaves. Configura las rutas entre fábricas.|{0}の買収完了。{1}から鍵を受け取りました。工場間輸送を設定しましょう。|{0} 归我们了。{1} 交出了钥匙。现在可以安排厂际运输了。
Neue Halle|New hall|Nouvel atelier|Nuovo capannone|Nueva nave|新工場棟|新厂房
{0} eröffnet Halle {1}.|{0} opens hall {1}.|{0} ouvre l’atelier {1}.|{0} apre il capannone {1}.|{0} abre la nave {1}.|{0}の第{1}工場棟が稼働開始。|{0} 的 {1} 号厂房投产了。
Löhne und Material|Wages and materials|Salaires et matières|Salari e materiali|Sueldos y materiales|賃金・材料費|工资和材料
`)

// The award letter, its point breakdown and the buyer's own delivery record.
registerLocale(`
ZUSCHLAG|WON|RETENU|VINTA|GANADA|落札|中标
ABSAGE|LOST|REFUSÉ|PERSA|PERDIDA|落選|未中标
Abteilung Einkauf|Purchasing|Service achats|Ufficio acquisti|Compras|購買部|采购部
Unsere Liefertreue|Our delivery record|Nos livraisons|Le nostre consegne|Nuestras entregas|納期の実績|我们的交货记录
Bei diesem Kunden|For this customer|Chez ce client|Per questo cliente|Con este cliente|この顧客への納品|对此客户的交货
Stand bei Angebotsabgabe|At the time of our bid|Lors de notre offre|Al momento dell’offerta|Al presentar la oferta|入札時の実績|投标时的数据
Du startest mit 40 von 100 Punkten. Jeder Rufpunkt zählt bei der Vergabe.|You start with 40 out of 100 points. Each reputation point counts towards your bid.|Tu démarres avec 40 points sur 100. Chaque point de réputation compte pour ton offre.|Parti da 40 punti su 100. Ogni punto di reputazione conta nella gara.|Empiezas con 40 puntos de 100. Cada punto de reputación cuenta para tu oferta.|スタート時の評判は100点中40点。評判が1点上がると入札の評価も1点上がります。|初始声誉为 40 分，满分 100 分。每一点声誉都计入投标得分。
Lieferfrist verpasst|Missed deadline|Livraison en retard|Consegna in ritardo|Entrega tardía|納期を過ぎる|逾期交货
Zurzeit passt keine Ausschreibung zu deinen Anlagen.|No current tender matches your equipment.|Aucun appel d’offres ne correspond à ton équipement pour le moment.|Al momento nessuna gara è adatta ai tuoi impianti.|Ahora mismo ninguna licitación se ajusta a tus instalaciones.|今の設備で対応できる入札案件はありません。|目前没有适合你现有设备的招标项目。
Nächste Ausschreibung|Next tender|Prochain appel d’offres|Prossima gara|Próxima licitación|次の入札|下次招标
Zum Auftrag|View order|Voir la commande|Vedi ordine|Ver pedido|注文を見る|查看订单
Auswärtiger Anbieter|Outside bidder|Concurrent extérieur|Offerente esterno|Licitador externo|市外の業者|外地供应商
Unser Gebot|Our bid|Notre offre|La nostra offerta|Nuestra oferta|当社の入札|我方投标
Warum haben wir gewonnen?|Why did we win?|Pourquoi avons-nous gagné ?|Perché abbiamo vinto?|¿Por qué hemos ganado?|なぜ落札できた？|我们为什么中标？
Warum gewann {0}?|Why did {0} win?|Pourquoi {0} a gagné ?|Perché ha vinto {0}?|¿Por qué ganó {0}?|なぜ{0}が落札した？|为什么是{0}中标？
{0} Punkte|{0} points|{0} points|{0} punti|{0} puntos|{0}点|{0} 分
{0} Ruf|Reputation {0}|Réputation {0}|Reputazione {0}|Reputación {0}|評判 {0}|声誉 {0}
{0} Kundenbindung|Repeat business {0}|Fidélité {0}|Fedeltà {0}|Fidelidad {0}|取引実績 {0}|合作记录 {0}
{0} Nachlass|Discount {0}|Remise {0}|Sconto {0}|Descuento {0}|値引き {0}|折扣 {0}
Jeder frühere Auftrag bei diesem Kunden bringt 2 Punkte, höchstens 12. Pro Prozent Nachlass gibt es 3 Punkte.|Each past order for this customer adds 2 points, up to 12. Each percent off adds 3 points.|Chaque commande passée avec ce client rapporte 2 points, jusqu’à 12. Chaque pour cent de remise en rapporte 3.|Ogni ordine precedente di questo cliente vale 2 punti, fino a 12. Ogni punto percentuale di sconto ne vale 3.|Cada pedido previo de este cliente suma 2 puntos, hasta 12. Cada punto porcentual de descuento suma 3.|この顧客の過去の注文1件につき2点、最大12点。値引き1％につき3点です。|这位客户以往的每笔订单加 2 分，最多加 12 分。每让利 1% 再加 3 分。
`)

// Hilde only suggests a discount that would really have won this tender.
registerLocale(`
Der Einkauf möchte einen guten Preis. Am liebsten unseren Einkaufspreis.|Their buyer wants a good price. Preferably the one we pay.|Les achats veulent un bon prix. De préférence notre prix d’achat.|L’ufficio acquisti vuole un buon prezzo. Magari quello che paghiamo noi.|Compras quiere un buen precio. A ser posible, el que pagamos nosotros.|先方の購買部はお得な値段をご希望です。できれば、うちの仕入れ値で。|对方采购部想要个好价钱。最好是咱们的进货价。
Selbst mit zehn Prozent hätten wir verloren. Unser Ruf braucht ein paar pünktliche Lieferungen.|Even ten percent off wouldn’t have won it. Our reputation could use a few punctual deliveries.|Même avec dix pour cent, on aurait perdu. Quelques livraisons à l’heure feraient du bien à notre réputation.|Avremmo perso anche con il dieci per cento. Alla nostra reputazione servirebbe qualche consegna puntuale.|Habríamos perdido incluso con un diez por ciento. A nuestra reputación le vendrían bien unas entregas puntuales.|一割引きでも負けでしたよ。評判を立て直すには、まず何件か納期を守りましょう。|打九折也赢不了。想挽回点声誉，咱们得先按时交几笔货。
{0} % Nachlass hätten gereicht. So reicht es nur für ein Dankeschön.|A {0}% discount would have done it. As it is, we get a thank-you note.|Avec {0} % de remise, on décrochait le marché. Là, on décroche un merci.|Con il {0}% di sconto ci davano l’ordine. Così ci danno solo un grazie.|Con un {0} % de descuento nos daban el pedido. Así solo nos dan las gracias.|{0}％引きなら注文が来ました。届いたのはお礼状だけです。|让利 {0}% 就能拿到订单。现在拿到的只有一句谢谢。
Den Zuschlag gab es auch zum vollen Preis. Den Rabatt verbuche ich unter Geschenke.|We’d have won at full price. I’ll put the discount down as a gift.|Même au prix fort, on gagnait. Je passe la remise en cadeaux.|Avremmo vinto anche a prezzo pieno. Registro lo sconto alla voce regali.|Habríamos ganado al precio completo. Apuntaré el descuento en regalos.|定価でも落札できましたよ。お値引き分は贈答費にしておきます。|原价也能中标。这笔折扣我就记在礼品费里了。
Voller Preis und trotzdem gewonnen. Soll ich den Rabattstempel einmotten?|Full price and we still won. Shall I mothball the discount stamp?|On gagne au prix fort. Je range le tampon des remises au grenier ?|Abbiamo vinto a prezzo pieno. Metto in naftalina il timbro degli sconti?|Ganamos al precio completo. ¿Guardo el sello de descuentos en el desván?|定価で落札です。値引きのハンコはお蔵入りでよろしいですか？|原价中标。打折的印章可以收起来了吧？
Fünf Prozent hätten gereicht. Soll ich für die übrigen fünf eine Spendenquittung anfordern?|Five percent would have done it. Shall I ask for a donation receipt for the other five?|Cinq pour cent suffisaient. Je demande un reçu de don pour les cinq autres ?|Bastava il cinque per cento. Chiedo una ricevuta di beneficenza per l’altro cinque?|Bastaba con un cinco por ciento. ¿Pido un recibo de donación por el otro cinco?|5％引きで十分でしたよ。残りの5％は寄付の領収書をいただきますか？|让利 5% 就够了。另外 5% 要不要请他们开张捐款收据？
Genau der nötige Nachlass. Den Rotstift können wir jetzt wieder wegschließen.|Just enough of a discount. We can lock up the red pencil again.|Juste ce qu’il fallait de remise. On peut remettre le crayon rouge sous clé.|Lo sconto giusto giusto. Ora possiamo rimettere sotto chiave la matita rossa.|El descuento justo. Ya podemos volver a guardar el lápiz rojo bajo llave.|値引きは必要最低限。赤鉛筆はまた金庫にしまっておきます。|折扣给得刚刚好。红笔又可以锁回保险柜了。
`)

// Fleet, customer tenders and Christmas delivery.
registerLocale(`
Fahrbereitschaft|Motor pool|Parc automobile|Parco mezzi|Parque móvil|配車係|车队调度
Der Kombi ist vollgetankt. Jetzt fehlt uns nur noch ein zweites Werk. Das Walzwerk im Westhafen liefert Weißblech für die Dosen.|The wagon has a full tank. All we need now is a second plant. The West Harbour rolling mill supplies tinplate for tins.|Le break a le plein. Il ne manque plus qu’une seconde usine. Le laminoir du port ouest fournit le fer-blanc pour les boîtes.|La familiare ha il pieno. Ci manca solo un secondo stabilimento. Il laminatoio del porto ovest fornisce la banda stagnata per le scatole.|El familiar tiene el depósito lleno. Solo nos falta otra fábrica. El tren de laminación del puerto oeste suministra hojalata para las latas.|ワゴンは満タン。あとは2つ目の工場だけです。西港の圧延工場で缶用のブリキ板が手に入ります。|旅行车加满油了，现在只缺第二家工厂。西港的轧钢厂能为制罐提供马口铁。
Kroll & Söhne besuchen|Visit Kroll & Sons|Visiter Kroll et Fils|Visita Kroll e Figli|Visitar Kroll e Hijos|クロル親子商会を訪問|拜访克罗尔父子公司
Alle Werke|All plants|Toutes les usines|Tutti gli stabilimenti|Todas las fábricas|全工場|全部工厂
Ziellager voll|Destination full|Entrepôt d’arrivée plein|Magazzino di arrivo pieno|Almacén de destino lleno|配送先が満杯|目的地仓库已满
Keine freie Ware|No free stock|Aucun stock disponible|Scorte esaurite|Sin existencias libres|空き在庫なし|无可用库存
{0} Lieferungen angekommen|{0} deliveries completed|{0} livraisons reçues|{0} consegne ricevute|{0} entregas recibidas|到着済み {0}便|已送达 {0} 批
Abfahrt|Origin|Départ|Partenza|Salida|出発地|出发地
Freier Bestand|Available stock|Stock disponible|Scorte disponibili|Existencias libres|利用可能な在庫|可用库存
Kombi|Station wagon|Break|Familiare|Familiar|ワゴン車|旅行车
Lastwagen|Truck|Camion|Camion|Camión|トラック|卡车
max. {0}|max. {0}|max. {0}|max {0}|máx. {0}|最大{0}|最多 {0}
{0} je Fahrt|{0} per trip|{0} par trajet|{0} a viaggio|{0} por viaje|1便 {0}|每趟 {0}
Unterwegs|En route|En route|In viaggio|En ruta|輸送中|在途
Jetzt losschicken|Dispatch now|Expédier|Invia ora|Enviar ahora|今すぐ出発|立即发车
Monatlich fahren|Run monthly|Trajet mensuel|Viaggio mensile|Viaje mensual|毎月運行|每月发车
Jeden Monat per {0} bis zu {1} × {2}, solange Vorrat und Platz reichen.|Each month, {0} carries up to {1} × {2}, subject to stock and storage space.|Chaque mois par {0}, jusqu’à {1} × {2} selon le stock et la place disponible.|Ogni mese con {0}, fino a {1} × {2} se scorte e spazio bastano.|Cada mes en {0}, hasta {1} × {2} si hay existencias y espacio.|毎月{0}で{2}を最大{1}個輸送。在庫と空き容量に応じて調整します。|每月由{0}运输最多 {1} 件{2}，视库存和仓储空间而定。
Leerfahrt|Empty return|Retour à vide|Ritorno a vuoto|Regreso de vacío|空車回送|空车返程
Folge Fahrt|Following|Suivi en cours|Al seguito|Siguiendo|追跡中|跟随中
Mitfahren|Ride along|Monter à bord|Sali a bordo|Subir a bordo|同乗|随车查看
{0} bringt {1} × {2} nach {3}.|{0} is taking {1} × {2} to {3}.|{0} transporte {1} × {2} vers {3}.|{0} trasporta {1} × {2} a {3}.|{0} lleva {1} × {2} a {3}.|{0}が{2}を{1}個、{3}へ輸送中です。|{0}正将 {1} 件{2}运往{3}。
{0} hat {1} × {2} erhalten.|{0} received {1} × {2}.|{0} a reçu {1} × {2}.|{0} ha ricevuto {1} × {2}.|{0} ha recibido {1} × {2}.|{0}に{2}が{1}個到着しました。|{0} 已收到 {1} 件{2}。
Blechstadt nach {0}|Blechstadt to {0}|Blechstadt vers {0}|Da Blechstadt a {0}|De Blechstadt a {0}|ブレヒシュタット発{0}行き|布莱希施塔特 至 {0}
Westhafen nach {0}|West Harbour to {0}|Port ouest vers {0}|Da Porto ovest a {0}|De Puerto oeste a {0}|西港発{0}行き|西港 至 {0}
Ostpark nach {0}|East Park to {0}|Parc est vers {0}|Da Parco est a {0}|De Parque este a {0}|東公園発{0}行き|东园 至 {0}
Südbahnhof nach {0}|South Station to {0}|Gare du Sud vers {0}|Da Stazione sud a {0}|De Estación sur a {0}|南駅発{0}行き|南站 至 {0}
Weihnachtslos|Christmas batch|Lot de Noël|Lotto di Natale|Lote navideño|クリスマス分|圣诞批次
{0} / 24 bis Dezember|{0} / 24 by December|{0} / 24 d’ici décembre|{0} / 24 entro dicembre|{0} / 24 para diciembre|12月までに {0} / 24|12 月前 {0} / 24
offen|pending|en attente|in sospeso|pendiente|未達|待完成
geliefert|delivered|livré|consegnato|entregado|納品済み|已交付
verpasst|missed|manqué|scaduto|fuera de plazo|期限切れ|已逾期
Weihnachtsprämie|Christmas bonus|Prime de Noël|Premio di Natale|Prima de Navidad|クリスマス手当|圣诞奖金
Die Weihnachtskekse gehen in Papiertüten. Der Restauftrag bleibt bestehen.|The Christmas biscuits are going in paper bags. The rest of the order stands.|Les biscuits de Noël finiront dans des sachets en papier. Le reste de la commande tient toujours.|I biscotti di Natale finiranno nei sacchetti di carta. Il resto dell’ordine è confermato.|Las galletas de Navidad irán en bolsas de papel. El resto del pedido sigue en pie.|クリスマスのお菓子は紙袋入りに。残りの注文はそのままです。|圣诞饼干只好装纸袋了。剩余订单仍然有效。
24 Dosen zum Fest! Die Keksfabrik schickt 32 M und ein Päckchen Lebkuchen.|24 tins for Christmas! The biscuit factory sends 32 M and a packet of gingerbread.|24 boîtes pour Noël ! La biscuiterie envoie 32 M et du pain d’épices.|24 scatole per Natale! Il biscottificio manda 32 M e un pacchetto di pan di zenzero.|¡24 latas para Navidad! La fábrica de galletas envía 32 M y un paquete de pan de jengibre.|クリスマスに缶が24個間に合いました！製菓工場から32 Mとジンジャーブレッドが届きました。|圣诞节前送到 24 个罐子！饼干厂送来 32 M 和一包姜饼。
Firmenruf|Reputation|Réputation|Reputazione|Reputación|会社の評判|企业声誉
{0} von {1} pünktlich|{0} of {1} on time|{0} sur {1} à temps|{0} su {1} puntuali|{0} de {1} a tiempo|{1}件中{0}件が納期内|{1} 单中有 {0} 单准时
Zuschlag an {0}.|Contract awarded to {0}.|Marché attribué à {0}.|Appalto assegnato a {0}.|Contrato adjudicado a {0}.|{0}が落札しました。|{0} 中标。
einen auswärtigen Anbieter|an outside bidder|un concurrent extérieur|un’impresa esterna|un proveedor de fuera|市外の業者|外地供应商
{0} nimmt unser Angebot über {1} je Stück an.|{0} accepts our bid of {1} per unit.|{0} accepte notre offre de {1} la pièce.|{0} accetta la nostra offerta di {1} al pezzo.|{0} acepta nuestra oferta de {1} por unidad.|{0}が単価{1}で合意しました。|{0} 接受了我们每件 {1} 的报价。
{0} Nächste Ausschreibung im {1}.|{0} Next tender in {1}.|{0} Prochain appel d’offres en {1}.|{0} Prossima gara a {1}.|{0} Próxima licitación en {1}.|{0} 次の入札は{1}です。|{0} 下次招标时间为 {1}。
Wir benötigen {0} {1} bis {2}. Wer uns pünktlich beliefert, ist auch bei der nächsten Vergabe gern gesehen.|We need {0} {1} by {2}. Deliver on time and we’ll be glad to see you at the next tender.|Il nous faut {0} {1} pour {2}. Livrez à temps et nous vous accueillerons volontiers au prochain appel d’offres.|Ci servono {0} {1} entro {2}. Chi consegna in tempo sarà il benvenuto anche alla prossima gara.|Necesitamos {0} {1} para {2}. Quienes entreguen a tiempo serán bienvenidos en la próxima licitación.|{2}までに{1}を{0}個お願いします。納期を守っていただければ、次の入札も歓迎します。|我们需要在 {2} 前收到 {0} 件{1}。准时交货的供应商，欢迎下次再来投标。
Preis pro Stück|Unit price|Prix unitaire|Prezzo unitario|Precio unitario|単価|单价
{0} % Nachlass|{0}% off|Remise de {0} %|Sconto {0}%|Descuento del {0} %|{0}%引き|优惠 {0}%
Voller Preis|Full price|Plein tarif|Prezzo pieno|Precio completo|定価|原价
Der nächste Produktionsplatz ist bereits vergeben.|The next production slot is taken.|Le prochain créneau est réservé.|Il prossimo turno di produzione è già prenotato.|El siguiente turno de producción ya está reservado.|次の生産枠は予約済みです。|下一个生产时段已被预订。
Lokale Mitbieter konkurrieren um den Auftrag. Bei Zuschlag ist das Angebot verbindlich.|Local firms are bidding too. If you win, your bid is binding.|Les entreprises locales sont en lice. Si tu gagnes, ton offre t’engage.|Anche le imprese locali sono in gara. Se vinci, l’offerta è vincolante.|Las empresas locales también compiten. Si ganas, tu oferta será vinculante.|地元企業も参加します。落札した場合は提示条件での契約が確定します。|本地企业也会投标。中标后须按报价履约。
Kundenkartei|Customer files|Fichier clients|Schedario clienti|Fichero de clientes|顧客台帳|客户档案
Noch keine Aufträge abgerechnet.|No orders invoiced yet.|Aucune commande facturée.|Nessun ordine fatturato.|Aún no se han facturado pedidos.|請求済みの注文はありません。|暂无已结算订单。
Zum Auftragsbuch|Order book|Carnet de commandes|Registro ordini|Libro de pedidos|受注台帳へ|查看订单簿
`)

// Research tree, upgrades and machinery.
registerLocale(`
Entwicklungsbüro|R&D office|Bureau d’études|Ufficio tecnico|Oficina de I+D|開発室|研发部
Forschung einstellen|Hire researchers|Recruter des chercheurs|Assumi ricercatori|Contratar investigadores|研究員を雇う|招聘研究员
Gelb markierte Verfahren können jetzt erforscht werden. Alle Verbindungen von oben müssen grün sein.|Yellow projects are ready to research. All incoming links must be green.|Les procédés en jaune sont accessibles. Tous les liens entrants doivent être verts.|Puoi studiare i processi in giallo. Tutti i collegamenti in entrata devono essere verdi.|Ya puedes investigar los procesos en amarillo. Todos los enlaces superiores deben estar en verde.|黄色の技術は研究可能です。上からの線がすべて緑になると解放されます。|黄色工艺现可研发。上方的连线必须全部变绿。
{0} in Arbeit|Researching {0}|Étude de {0}|Ricerca in corso per {0}|Investigando {0}|{0}を研究中|正在研发{0}
noch {0} Monate|{0} months left|encore {0} mois|ancora {0} mesi|quedan {0} meses|残り{0}か月|还需 {0} 个月
Noch {0} Mon.|{0} mo. left|Encore {0} mois|Ancora {0} mesi|Faltan {0} meses|残り{0}か月|还需 {0} 个月
1 Mon.|1 mo.|1 mois|1 mese|1 mes|1か月|1 个月
{0} Mon.|{0} mo.|{0} mois|{0} mesi|{0} meses|{0}か月|{0} 个月
Erforschen|Research|Étudier|Ricerca|Investigar|研究開始|开始研发
Serienreif|Ready|Au point|Pronto|Listo|量産可能|可量产
In Arbeit|In progress|En cours|In corso|En curso|開発中|研发中
Braucht {0} und {1}|Needs {0} and {1}|Requiert {0} et {1}|Richiede {0} e {1}|Requiere {0} y {1}|{0}と{1}が必要|需要{0}和{1}
Braucht Biegen und Fügen|Needs Bending & joining|Requiert Pliage et assemblage|Richiede Piegatura e giunzione|Requiere Doblado y unión|曲げ・接合が必要|需要折弯与接合
Braucht {0}|Needs {0}|Requiert {0}|Richiede {0}|Requiere {0}|{0}が必要|需要{0}
Labor belegt|Lab busy|Labo occupé|Laboratorio occupato|Laboratorio ocupado|研究所は使用中|实验室忙碌
Es fehlen {0}|Short by {0}|Il manque {0}|Mancano {0}|Faltan {0}|{0}不足|还差 {0}
Ausbau & Forschung|Upgrades & research|Améliorations et recherche|Migliorie e ricerca|Mejoras e investigación|改良と研究|升级与研究
Neues Produkt|New product|Nouveau produit|Nuovo prodotto|Nuevo producto|新製品|新产品
Vorstufen fehlen|Prerequisites needed|Prérequis manquants|Requisiti mancanti|Faltan requisitos|前提未達成|缺少前置研究
Forschungsweg|Research path|Parcours de recherche|Percorso di ricerca|Ruta de investigación|研究ルート|研究路线
Nächster Schritt|Next step|Prochaine étape|Prossimo passo|Siguiente paso|次のステップ|下一步
Wartung in {0} statt {1} Sekunden bei 1×|Service in {0} s instead of {1} s at 1×|Entretien en {0} s au lieu de {1} s à 1×|Manutenzione in {0} anziché {1} secondi a 1×|Mantenimiento en {0} s en vez de {1} s a 1×|等速での整備が{1}秒から{0}秒に短縮|原速维护从{1}秒缩短至{0}秒
Kein Ausschuss im Schnelllauf|No scrap at high speed|Aucun rebut à grande vitesse|Niente scarti ad alta velocità|Sin defectos a alta velocidad|高速運転時の不良を解消|高速运行时无废品
30 % schneller abladen und verpacken|Unload and pack 30% faster|Déchargement et emballage 30 % plus rapides|Scarico e imballaggio più veloci del 30%|Descarga y embalaje un 30 % más rápidos|荷下ろしと梱包の速度が30%上昇|卸货和包装速度提高30%
Direktverladung oder 20 % kürzere Staplerfahrt|Direct loading or 20% shorter forklift trips|Chargement direct ou trajets du chariot réduits de 20 %|Carico diretto o tempi del carrello ridotti del 20%|Carga directa o viajes de carretilla un 20 % más breves|直接積載またはフォークリフトの所要時間を20%短縮|直接装车或叉车运输时间缩短20%
Kranfahrer|Crane operator|Grutier|Gruista|Gruista|クレーン運転手|起重机司机
Direktverladung|Direct loading|Chargement direct|Carico diretto|Carga directa|直接積載|直接装车
Kranfahrer fehlt|No crane operator|Grutier manquant|Manca il gruista|Falta gruista|クレーン運転手不在|缺少起重机司机
Zwischen Kran und Nachbarrampe ein Feld frei lassen.|Leave one tile between the crane and the next dock.|Laissez une case entre la grue et le quai voisin.|Lascia una casella tra la gru e la banchina vicina.|Deja una casilla entre la grúa y el muelle contiguo.|クレーンと隣の荷台の間を1マス空けてください。|起重机与相邻月台之间需留出一格。
Überbrückt Stromausfälle|Keeps machines running during outages|Prend le relais en cas de panne|Interviene in caso di blackout|Cubre los cortes de luz|停電中も稼働を維持|停电时继续供电
Rollenbahnen|Roller conveyors|Convoyeurs à rouleaux|Rulliere|Transportadores de rodillos|ローラー搬送|滚筒输送
Förderbänder am Packtisch|Packing conveyors|Tapis d’emballage|Nastri all’imballaggio|Cintas de embalaje|梱包台にベルトコンベア|包装台输送带
Hebetechnik|Lifting systems|Levage|Sollevamento|Elevación|昇降技術|起重技术
Portalkran an der Rampe|Gantry crane at dock|Portique au quai|Gru a portale alla baia|Grúa pórtico en el muelle|積込場の門型クレーン|月台安装龙门吊
Werkzeugbau|Toolmaking|Outillage|Utensileria|Fabricación de útiles|工具製作|工具制造
Ersatzteillager und schnellere Wartung|Spare parts speed up servicing|Pièces en stock, entretien accéléré|Ricambi e manutenzione rapida|Repuestos y revisión rápida|部品庫で整備時間を短縮|备件库缩短检修时间
Tourenplanung|Route planning|Plan des tournées|Piano viaggi|Planificación de rutas|配車計画|路线规划
1 M weniger pro Fahrt|Save 1 M per trip|1 M de moins par trajet|1 M in meno a viaggio|Ahorra 1 M por viaje|1便につき1 M節約|每趟节省 1 M
Prüfstand|Test bench|Banc d’essai|Banco di prova|Banco de pruebas|試験台|试验台
Automatische Qualitätsprüfung|Automatic quality checks|Contrôle qualité automatique|Controllo qualità automatico|Control de calidad automático|自動品質検査|自动质检
Leitstand|Control room|Poste de commande|Sala di controllo|Sala de control|中央制御室|中控室
15 % schnellerer Werkstransport|Plant transport 15% faster|Transport interne +15 %|Trasporti interni +15%|Transporte interno +15 %|構内搬送速度が15%向上|厂内运输提速 15%
Feinmechanik|Fine mechanics|Micromécanique|Meccanica fine|Mecánica fina|微細加工|精密机械
20 % schnellere Vorfertigung|Parts production 20% faster|Fabrication de pièces +20 %|Produzione componenti +20%|Fabricación de piezas +20 %|部品製造速度が20%向上|零件生产提速 20%
Robotik|Robotics|Robotique|Robotica|Robótica|ロボット工学|机器人技术
25 % mehr Leistung am Packtisch|Packing output +25%|Emballage +25 %|Imballaggio +25%|Embalaje +25 %|梱包能力が25%向上|包装产能提高 25%
Just-in-Time|Just in time|Juste-à-temps|Just in time|Justo a tiempo|ジャストインタイム|准时制生产
Kleine Lose nach Verbrauch|Small batches on demand|Petits lots à la demande|Piccoli lotti su richiesta|Lotes pequeños a demanda|消費に応じて小ロット生産|按消耗量小批生产
Stanzerei|Stamping shop|Découpage|Tranciatura|Troquelado|打ち抜き工場|冲裁车间
Gehäuse|Casings|Boîtiers|Involucri|Carcasas|筐体|外壳
Schweißerei|Welding shop|Soudage|Saldatura|Soldadura|溶接工場|焊接车间
Schweißrahmen|Welded frames|Cadres soudés|Telai saldati|Bastidores soldados|溶接フレーム|焊接框架
Lackiererei|Paint shop|Peinture|Verniciatura|Pintura|塗装工場|喷漆车间
Lackhülsen|Coated sleeves|Manchons laqués|Manicotti verniciati|Manguitos pintados|塗装スリーブ|漆面套筒
Spritzguss|Injection moulding|Moulage par injection|Stampaggio a iniezione|Moldeo por inyección|射出成形|注塑
Kunststoffgriffe|Plastic handles|Poignées en plastique|Manici di plastica|Asas de plástico|樹脂製取っ手|塑料手柄
Dreherei|Lathe shop|Tournage|Tornitura|Torneado|旋盤工場|车削车间
Rotoren|Rotors|Rotors|Rotori|Rotores|回転子|转子
Antriebe|Drives|Entraînements|Azionamenti|Accionamientos|駆動装置|驱动装置
Platinenwerk|Circuit board plant|Atelier de circuits|Circuiti stampati|Planta de circuitos|基板工場|电路板厂
Steuerplatinen|Control boards|Cartes de commande|Schede di controllo|Placas de control|制御基板|控制板
Messlabor|Metrology lab|Labo de mesure|Laboratorio misure|Laboratorio de medición|計測室|计量实验室
Messköpfe|Measuring heads|Têtes de mesure|Teste di misura|Cabezales de medición|測定ヘッド|测量头
Sensorik|Sensor shop|Capteurs|Sensoristica|Sensores|センサー工場|传感器车间
Sensormodule|Sensor modules|Modules capteurs|Moduli sensore|Módulos sensores|センサーモジュール|传感器模块
Aufbereitung|Reprocessing|Retraitement|Ritrattamento|Reprocesado|再生処理|再加工
Rezyklat|Recycled material|Matière recyclée|Materiale riciclato|Material reciclado|再生原料|再生料
Förderband|Conveyor|Tapis roulant|Nastro trasportatore|Cinta transportadora|ベルトコンベア|输送带
Zufahrt|Driveway|Accès|Accesso|Acceso|進入路|车道
Portalkran|Gantry crane|Portique|Gru a portale|Grúa pórtico|門型クレーン|龙门吊
Ersatzteillager|Spare parts store|Magasin de pièces|Magazzino ricambi|Almacén de repuestos|予備部品庫|备件库
Qualitätsprüfung|Quality control|Contrôle qualité|Controllo qualità|Control de calidad|品質検査|质量检查
Bis zu zwei Felder vom Packtisch entfernt. 30 % schneller abladen und verpacken.|Place within two tiles of the packing table to unload and pack 30% faster.|À deux cases au plus de la table, le déchargement et l’emballage sont 30 % plus rapides.|Entro due caselle dal banco, scarico e imballaggio più veloci del 30%.|A dos casillas o menos de la mesa, la descarga y el embalaje son un 30 % más rápidos.|梱包台から2マス以内に設置すると荷下ろしと梱包の速度が30%上がります。|放在包装台两格以内，卸货和包装速度提高30%。
Eine zweite Versandkraft bedient den Kran. Direkt an der Rollenbahn lädt er ohne Stapler. Sonst übernimmt er die Palette vom Stapler.|A second dispatch worker operates the crane. Beside the rollers it loads directly. Elsewhere the forklift brings it the pallet.|Un deuxième agent d’expédition manœuvre le portique. À côté des rouleaux, il charge directement. Sinon, le chariot lui apporte la palette.|Un secondo addetto alle spedizioni manovra la gru. Accanto alla rulliera carica direttamente. Altrimenti il carrello le porta il pallet.|Un segundo empleado de envíos maneja la grúa. Junto a los rodillos carga directamente. En otro lugar recibe el palé de la carretilla.|出荷担当をもう1人配置するとクレーンを操作します。ローラーの隣では直接積み込み、それ以外ではフォークリフトからパレットを受け取ります。|第二名发货员操作龙门吊。紧邻滚筒输送线时可直接装车，否则由叉车送来托盘。
Ein Lager verkürzt jede laufende Wartung.|A spare parts store cuts servicing time.|Le magasin de pièces accélère chaque entretien.|Il magazzino ricambi riduce i tempi di manutenzione.|Un almacén de repuestos acorta cada revisión.|予備部品庫があると整備時間が短縮されます。|有备件库就能缩短每次检修时间。
Erkannte Fehler vermeiden Ausschuss beim Schnelllauf.|Detects faults to prevent rejects at high speed.|Détecte les défauts et évite les rebuts à grande vitesse.|Rileva i difetti ed evita scarti ad alta velocità.|Detecta fallos para evitar descartes a alta velocidad.|高速運転時の異常を検知し、不良品の発生を防ぎます。|检测高速运转时的故障，避免产生废品。
`)

// Component suppliers and department controls.
registerLocale(`
Einrichtung|Setup|Installation|Preparazione|Preparación|準備中|设置
Freie Kraft benötigt|Worker needed|Poste à pourvoir|Serve un addetto|Falta personal|担当者が必要|需要空闲员工
Materialkosten|Material costs|Coût des matières|Costo materiali|Coste de materiales|材料費|材料成本
Einschalten|Switch on|Allumer|Accendi|Encender|電源を入れる|开机
Anhalten|Stop|Arrêter|Ferma|Detener|停止|停止
Warten|Service|Entretenir|Manutenzione|Revisar|整備|检修
Personal|Staff|Personnel|Personale|Personal|人員|人员
Aktiv|Active|Actif|Attivo|Activo|稼働中|运行中
Je Stück wird ein Teil jeder genannten Sorte gebraucht. Fehlende Teile liefert der Großhandel, solange der Zukauf an ist.|Each unit needs one of every listed part. With purchasing on, wholesalers supply anything missing.|Il faut un exemplaire de chaque pièce indiquée par unité. Si l’achat est activé, le grossiste fournit les pièces manquantes.|Serve un componente di ogni tipo per pezzo. Con l’acquisto attivo, il grossista fornisce quelli mancanti.|Cada unidad requiere una pieza de cada tipo indicado. Si la compra está activa, el mayorista suministra lo que falte.|製品1個につき各部品が1個ずつ必要です。購入を有効にすると、不足分を問屋から仕入れます。|每件产品需要所列零件各一个。开启外购后，缺少的零件由批发商供应。
Keine Vorprodukte nötig|No components needed|Aucun composant nécessaire|Nessun componente necessario|No hacen falta componentes|部品は不要|无需零部件
Blechdosen werden direkt aus Weißblech hergestellt.|Tins are made directly from tinplate.|Les boîtes sont fabriquées directement à partir de fer-blanc.|Le scatole si producono direttamente dalla banda stagnata.|Las latas se fabrican directamente con hojalata.|缶はブリキ板から直接作ります。|罐头盒直接用马口铁制成。
Zukauf je Stück|Bought parts per unit|Achats par unité|Acquisti per pezzo|Compras por unidad|製品1個の調達費|每件外购成本
Fehlende Teile zukaufen|Buy missing parts|Acheter les pièces manquantes|Compra i pezzi mancanti|Comprar piezas que falten|不足部品を購入|外购缺少的零件
{0} + {1} je Stück|{0} + {1} per unit|{0} + {1} par pièce|{0} + {1} al pezzo|{0} + {1} por unidad|1個につき{0}＋{1}|每件需{0} + {1}
{0} je Stück|{0} per unit|{0} la pièce|{0} al pezzo|{0} por unidad|1個 {0}|每件 {0}
{0} / Stück|{0} / unit|{0} / pièce|{0} / pezzo|{0} / unidad|{0} / 個|{0} / 件
Jede Abteilung braucht eine freie Kraft in der Fertigung und einen freien Zugang.|Each department needs one free production worker and a clear entrance.|Chaque atelier demande un agent de production disponible et un accès libre.|Ogni reparto richiede un addetto di produzione libero e un accesso sgombro.|Cada sección necesita un operario disponible y un acceso despejado.|各部門には手の空いた製造担当者1人と通行可能な出入口が必要です。|每个车间都需要一名空闲的生产员工和畅通的出入口。
Zulieferer wartet auf Geld|Supplier awaiting payment|Fournisseur en attente de paiement|Fornitore in attesa di pagamento|Proveedor pendiente de cobro|仕入先への支払い待ち|供应商等待收款
Zulieferteile|Purchased parts|Pièces achetées|Componenti acquistati|Piezas compradas|購入部品|外购零件
Fehlt|Missing|Manque|Manca|Falta|不足|缺少
Ausgeschaltet|Switched off|Hors tension|Spento|Apagada|電源切|已关机
Zugang fehlt|No access|Accès bloqué|Accesso bloccato|Sin acceso|通路なし|无通道
Bedienung unterwegs|Operator on the way|Opérateur en route|Operatore in arrivo|Operario en camino|担当者が移動中|操作员在路上
{0} fertigen|Making {0}|Fabrication de {0}|Produzione di {0}|Fabricando {0}|{0}を製造|生产{0}
Wartet auf Abruf|Awaiting demand|En attente de demande|In attesa di richiesta|Esperando demanda|需要待ち|等待需求
Fach voll|Bin full|Bac plein|Vano pieno|Cajón lleno|部品箱が満杯|料箱已满
Betriebsmittel fehlen|Insufficient funds|Fonds insuffisants|Fondi insufficienti|Faltan fondos|運転資金不足|流动资金不足
Wartung nötig|Service needed|Entretien requis|Serve manutenzione|Revisión necesaria|要整備|需要检修
Wartung < {0} %|Service < {0}%|Entretien < {0} %|Manut. < {0}%|Revisión < {0} %|{0}%未満で整備|低于 {0}% 维护
`)

// Additional production lines and deliveries.
registerLocale(`
Teile zum Packtisch|Taking parts to packing|Pièces vers l’emballage|Pezzi all’imballaggio|Llevar piezas a embalaje|部品を梱包台へ運ぶ|把零件送到包装台
Wartet auf Teilewagen|Waiting for a parts cart|En attente d’un chariot|In attesa di un carrello|Esperando un carro de piezas|部品台車待ち|等待零件推车
Teile abholen|Collecting parts|Collecte de pièces|Ritiro pezzi|Recoger piezas|部品を回収|领取零件
Teile unterwegs|Parts on the way|Pièces en route|Pezzi in arrivo|Piezas en camino|部品を輸送中|零件运送中
Lkw unterwegs|Truck en route|Camion en route|Camion in arrivo|Camión en ruta|トラック移動中|卡车在途
Wartet auf Abholung|Awaiting pickup|En attente d’enlèvement|In attesa di ritiro|Pendiente de recogida|集荷待ち|等待提货
Bedienung fehlt|No operator|Opérateur absent|Operatore assente|Sin operario|担当者不在|缺少操作员
Wartet auf Freigabe|Awaiting release|En attente du feu vert|In attesa del via|Esperando autorización|生産指示待ち|等待放行
Großhandel|Wholesale|Commerce de gros|Ingrosso|Mayorista|卸売|批发商
Linie {0} ist fertig. Abholung am Seitentor.|Line {0} is done. Pickup at the side gate.|Ligne {0} terminée. Enlèvement à la porte latérale.|Linea {0} pronta. Ritiro al cancello laterale.|Línea {0} lista. Recogida en la puerta lateral.|第{0}ラインが完了。通用門で集荷します。|{0} 号线已完工。在侧门提货。
Linie {0} hat {1} Stück ausgeliefert. 20 % Abzug wegen Verspätung.|Line {0} shipped {1} units. Late delivery cost us 20%.|La ligne {0} a livré {1} pièces. Retenue de 20 % pour retard.|La linea {0} ha spedito {1} pezzi. Penale del 20% per il ritardo.|La línea {0} entregó {1} unidades. Penalización del 20 % por retraso.|第{0}ラインから{1}個出荷。納期遅れで20%減額されました。|{0} 号线已交付 {1} 件。因延误扣款 20%。
Linie {0} hat {1} Stück ausgeliefert.|Line {0} shipped {1} units.|La ligne {0} a livré {1} pièces.|La linea {0} ha spedito {1} pezzi.|La línea {0} entregó {1} unidades.|第{0}ラインから{1}個出荷しました。|{0} 号线已交付 {1} 件。
Mit freiem Packtisch verbinden|Link to a free packing table|Relier à une table libre|Collega a un banco libero|Conectar a una mesa libre|空いている梱包台に接続|连接空闲包装台
Öffne die Maschine und verbinde sie mit dem freien Packtisch.|Open the machine and link it to the free packing table.|Ouvre la machine et relie-la à la table d’emballage libre.|Apri la macchina e collegala al banco di imballaggio libero.|Abre la máquina y conéctala a la mesa de embalaje libre.|機械の画面を開き、空いている梱包台に接続してください。|打开机器界面，将机器连接到空闲的包装台。
Besetzung|Staffing|Effectif|Addetti|Dotación|配置人数|配备人数
Vor dem Packtisch|Waiting for packing|Avant l’emballage|In attesa d’imballaggio|Antes del embalaje|梱包待ち|等待包装
{0} gefertigt|{0} made|{0} fabriqués|{0} prodotti|{0} fabricados|{0}個製造済み|已生产 {0} 件
Nächstes Los|Next batch|Prochain lot|Prossimo lotto|Próximo lote|次のロット|下一批
Beschleunigen|Speed up|Accélérer|Accelera|Acelerar|加速|加速
Linie trennen|Disconnect line|Dissocier la ligne|Scollega linea|Desconectar línea|ライン接続を解除|断开生产线
Drei zusätzliche Kräfte nötig|Three more workers needed|Trois personnes de plus nécessaires|Servono altri tre addetti|Se necesitan tres personas más|あと3人必要|还需 3 名员工
`)

// Buffer racks, bottlenecks and production control.
registerLocale(`
Belegung|Occupancy|Occupation|Occupazione|Ocupación|使用状況|占用
Puffer vor|Buffer before|Réserve en amont de|Scorta a monte di|Reserva antes de|手前のバッファ|缓冲区下游
Ausgang|Output|Sortie|Uscita|Salida|出力|出料
Anschluss|Connection|Raccordement|Collegamento|Conexión|接続|连接
Gesamtbestand an der Station|Total at station|Total au poste|Totale alla postazione|Total en la estación|工程内の合計在庫|工位总库存
Kein Anschluss. Die Übergabe muss über höchstens vier begehbare Felder erreichbar sein.|Not connected. The handover point must be within four walkable tiles.|Pas de liaison. Le point de transfert doit être accessible en quatre cases au plus.|Nessun collegamento. Il punto di consegna deve distare al massimo quattro caselle percorribili.|Sin conexión. El punto de entrega debe estar a cuatro casillas transitables como máximo.|未接続。受け渡し地点まで歩いて4マス以内に設置してください。|未连接。步行至交接点的距离不能超过 4 格。
Vor dem Wechsel oder Verkauf wird das Regal automatisch geräumt.|The rack empties automatically before switching or selling.|Le rayonnage se vide automatiquement avant le changement ou la vente.|Lo scaffale si svuota automaticamente prima del cambio o della vendita.|La estantería se vacía automáticamente antes del cambio o la venta.|切り替えや売却の前に棚が自動的に空になります。|改接或出售前会自动清空货架。
Wird geräumt|Clearing|Vidage en cours|Svuotamento|Vaciando|搬出中|正在清空
Räumen und verkaufen|Clear and sell|Vider et vendre|Svuota e vendi|Vaciar y vender|空にして売却|清空并出售
Das Regal wird zuerst geräumt. Danach erhältst du den dann gültigen Verkaufswert.|The rack will be cleared first. You will then receive its resale value at that time.|Le rayonnage sera vidé avant la vente. Tu recevras sa valeur à la date de la vente.|Lo scaffale verrà svuotato prima della vendita. Riceverai il valore al momento della vendita.|Primero se vaciará la estantería. Recibirás su valor en el momento de la venta.|まず棚を空にします。売却時の価格で代金を受け取ります。|先清空货架，再按出售时的价格收款。
Kein Auftrag. Die Belegschaft hätte Zeit für eine zweite Frühstückspause.|No orders. The crew has time for a second breakfast.|Pas de commande. L’équipe a le temps de prendre un deuxième petit-déjeuner.|Nessun ordine. La squadra ha tempo per una seconda colazione.|Sin pedidos. A la plantilla le da tiempo a desayunar otra vez.|注文なし。従業員は2回目の朝食を取れそうです。|没有订单。大家有时间再吃顿早饭了。
{0}. Eine zweite Tür verkürzt den Umweg.|{0}. A second door cuts the detour.|{0}. Une deuxième porte raccourcit le détour.|{0}. Una seconda porta accorcia il percorso.|{0}. Una segunda puerta acorta el rodeo.|{0}。もう1つドアを付けると近道になります。|{0}。再开一道门就能少绕路。
{0}. Prüfe Bestand und Wareneingang.|{0}. Check stock and incoming deliveries.|{0}. Vérifie le stock et les arrivages.|{0}. Controlla scorte e merce in arrivo.|{0}. Revisa las existencias y las entregas.|{0}。在庫と入荷を確認してください。|{0}。检查库存和到货情况。
{0}. Behebe zuerst den Stillstand.|{0}. Resolve the stoppage first.|{0}. Il faut d’abord relancer la production.|{0}. Prima risolvi il fermo.|{0}. Resuelve primero la parada.|{0}。まず停止原因を取り除いてください。|{0}。请先解决停工问题。
Die erste Schicht läuft an. Wir messen, wo sich die Arbeit staut.|The first shift is starting. We’re checking where work piles up.|La première équipe démarre. On repère les points d’engorgement.|Inizia il primo turno. Vediamo dove si accumula il lavoro.|Empieza el primer turno. Estamos midiendo dónde se acumula el trabajo.|最初のシフトが始まりました。作業が滞る場所を調べています。|第一班开工了。正在查看哪里会积压。
Halte Rohlinge vor beiden Pressen bereit. Die langsamere Presse bestimmt die Zahl der Paare.|Keep blanks ready at both presses. The slower press sets the pace for pairs.|Garde des ébauches aux deux presses. La plus lente fixe le nombre de paires.|Tieni i grezzi pronti a entrambe le presse. La più lenta determina il numero di coppie.|Prepara piezas en bruto para ambas prensas. La más lenta determina cuántos pares salen.|両方のプレス機に素材を用意しましょう。遅い方の生産数で完成する組数が決まります。|两台冲床前都要备好坯料。成对零件的产量取决于较慢的那台。
Halte Teilepaare vor dem Wagen bereit. Eine freie Tür spart bei jeder Fahrt Zeit.|Keep paired parts ready for the cart. A clear doorway saves time on every trip.|Prépare les paires pour le chariot. Un passage libre fait gagner du temps à chaque trajet.|Prepara le coppie per il carrello. Un passaggio libero fa risparmiare tempo a ogni viaggio.|Ten listos los pares para el carro. Una puerta despejada ahorra tiempo en cada viaje.|台車に積む部品をペアで用意しましょう。ドアを空けておくと毎回の運搬が速くなります。|给推车备好成对的零件。门口畅通，每趟都能省时间。
Halte Teile vor den Packtischen bereit. Eine zusätzliche Packkraft hilft, wenn sie sich dort stapeln.|Keep parts ready at the packing tables. If they pile up, add another packer.|Garde des pièces devant les tables. Si elles s’accumulent, renforce l’équipe d’emballage.|Tieni i pezzi pronti ai banchi. Se si accumulano, aggiungi un addetto all’imballaggio.|Prepara piezas en las mesas de embalaje. Si se amontonan, añade otro operario.|梱包台の前に部品を用意します。積み上がってきたら梱包担当を増やしましょう。|在包装台前备好零件。出现积压时可增派一名包装工。
Halte fertige Paletten vor dem Stapler bereit. Ein zweiter Versandanschluss verkürzt die Fahrzeit.|Stage full pallets for the forklift. A second shipping dock shortens the trip.|Prépare les palettes pour le chariot élévateur. Un second quai d’expédition réduit le trajet.|Prepara i pallet per il muletto. Una seconda baia di spedizione accorcia il tragitto.|Prepara los palés para la carretilla. Un segundo muelle de expedición acorta el recorrido.|フォークリフト用に出荷パレットを用意します。出荷口を増やすと移動時間を短縮できます。|为叉车备好装满货的托盘。增设发货月台可缩短行程。
◆ Engpass|◆ Bottleneck|◆ Goulot|◆ Collo di bottiglia|◆ Cuello de botella|◆ ボトルネック|◆ 瓶颈
Engpass|Bottleneck|Goulot|Collo di bottiglia|Cuello de botella|ボトルネック|瓶颈
Kein laufender Auftrag|No active order|Aucune commande en cours|Nessun ordine in corso|Sin pedido en curso|受注なし|暂无进行中的订单
Takt und Puffer|Pace and buffers|Cadence et stocks tampons|Ritmo e scorte|Ritmo y reservas|生産ペースとバッファー|节拍与缓冲
Taktgeber wählen|Set the pace|Choisir le poste pilote|Scegli il ritmo|Fijar el ritmo|基準工程を選択|选择节拍工位
Puffer davor|Input buffer|Réserve amont|Scorta a monte|Reserva previa|手前の在庫|前置缓冲
{0} zeigen|Show {0}|Voir {0}|Mostra {0}|Mostrar {0}|{0}を表示|查看{0}
Auftragsfreigabe|Order release|Lancement des ordres|Rilascio ordini|Liberación de pedidos|生産指示|订单投放
Jede Station arbeitet, bis der nächste Platz voll ist. Im Engpasstakt bestimmt der Taktgeber, wann die Fertigung neues Material verbraucht.|Each station works until the next is full. In bottleneck mode, the chosen station sets the pace for new material.|Chaque poste travaille jusqu’à saturation du suivant. En mode goulot, le poste pilote donne le signal de départ.|Ogni postazione lavora finché la successiva è piena. In modalità vincolo, la postazione scelta dà il via alla lavorazione.|Cada estación trabaja hasta llenar la siguiente. En modo cuello de botella, la estación elegida da la salida a los materiales.|次の工程が満杯になるまで各工程は動きます。制約工程に合わせる場合は、基準工程の状況に応じて材料を投入します。|每道工序持续生产，直到下道工序满载。按瓶颈节拍生产时，由选定工位决定何时投入新材料。
Rohlinge am Taktgeber|Blanks at pacing station|Ébauches au poste pilote|Grezzi alla postazione guida|Piezas en la estación guía|基準工程の素材|节拍工位坯料
Das Lager füllt den Vorrat nach Verbrauch wieder auf.|The warehouse replaces stock as it’s used.|Le magasin remplace les pièces consommées.|Il magazzino reintegra le scorte in base al consumo.|El almacén repone lo consumido.|倉庫から消費した分を補充します。|仓库按消耗量补货。
Teile bis zum Taktgeber|Parts before pacing station|Pièces avant le poste pilote|Pezzi a monte del punto guida|Piezas antes de la estación guía|基準工程までの部品|节拍工位前的零件
Freigabe pausiert. Sobald am Taktgeber Platz frei wird, geht die Fertigung weiter.|Release paused. Production restarts once the pacing station has room.|Lancement suspendu. La production reprend dès qu’une place se libère au poste pilote.|Rilascio sospeso. La produzione riparte quando si libera spazio alla postazione guida.|Lanzamiento en pausa. La producción se reanuda cuando hay sitio en la estación guía.|投入を一時停止中。基準工程に空きができると生産が再開します。|暂停投料。节拍工位腾出空间后，即可继续投料。
Sobald am Taktgeber Platz frei wird, geht die Fertigung weiter.|Production restarts once the pacing station has room.|La production reprend dès qu’une place se libère au poste pilote.|La produzione riparte quando si libera spazio alla postazione guida.|La producción se reanuda cuando hay sitio en la estación guía.|基準工程に空きができると生産が再開します。|节拍工位腾出空间后，即可继续投料。
Labor ab 1990|Lab from 1990|Labo dès 1990|Laboratorio dal 1990|Laboratorio desde 1990|1990年から研究可能|1990 年起可研发
Kleine Lose nach Verbrauch. Die Vorfertigung baut nur benötigte Teile. Die Bestellung berücksichtigt die Lieferzeit.|Small batches match consumption. Only needed parts are made. Orders allow for delivery time.|Petits lots selon la consommation. Seules les pièces utiles sont fabriquées. Les achats tiennent compte des délais.|Piccoli lotti in base al consumo. Si producono solo i componenti necessari. Gli ordini tengono conto dei tempi di consegna.|Lotes pequeños según el consumo. Solo se fabrican las piezas necesarias. Los pedidos tienen en cuenta el plazo de entrega.|消費に応じて小ロットで生産し、必要な部品だけ作ります。納期を考慮して発注します。|按消耗量小批生产，只做需要的零件。下单时会考虑交货时间。
Kleine Lose nach Verbrauch. Die Vorfertigung baut nur benötigte Teile. Die Einkaufsautomatik ist aus.|Small batches match consumption. Only needed parts are made. Automatic purchasing is off.|Petits lots selon la consommation. Seules les pièces utiles sont fabriquées. L’achat automatique est désactivé.|Piccoli lotti in base al consumo. Si producono solo i componenti necessari. Acquisti automatici disattivati.|Lotes pequeños según el consumo. Solo se fabrican las piezas necesarias. Las compras automáticas están desactivadas.|消費に応じて小ロットで生産し、必要な部品だけ作ります。自動仕入れはオフです。|按消耗量小批生产，只做需要的零件。自动采购已关闭。
Zwölf Plätze pro Regal, höchstens vier Schritte entfernt. Halte den Puffer vor dem Engpass gefüllt.|Each rack holds twelve units within four steps. Keep the buffer before the bottleneck full.|Douze places par étagère, à quatre pas au plus. Maintiens la réserve pleine avant le goulot.|Dodici posti per scaffale, a quattro passi al massimo. Tieni piena la scorta a monte del vincolo.|Doce plazas por estante, a cuatro pasos como máximo. Mantén llena la reserva antes del cuello de botella.|棚は1台12個まで、4歩以内に設置。ボトルネックの手前は常に補充しておきましょう。|每个货架可放 12 件，距离不能超过 4 步。保持瓶颈前的缓冲区满载。
Pressen|Presses|Presses|Presse|Prensas|プレス機|冲床
Rohlinge|Blanks|Ébauches|Grezzi|Piezas en bruto|素材|坯料
Teilewagen|Parts cart|Chariot à pièces|Carrello pezzi|Carro de piezas|部品台車|零件推车
Pressenteile|Pressed parts|Pièces embouties|Pezzi stampati|Piezas prensadas|プレス部品|冲压件
Unverpackt|Unpacked|À emballer|Da imballare|Sin embalar|未梱包|未包装
Stapler|Forklift|Chariot élévateur|Muletto|Carretilla|フォークリフト|叉车
Versandbereit|Ready to ship|Prêt à expédier|Pronto per spedire|Listo para enviar|出荷可能|待发货
Auf Vorrat|Make to stock|Sur stock|A scorta|Para almacén|見込生産|备货生产
Engpasstakt|Bottleneck pace|Rythme du goulot|Ritmo del vincolo|Ritmo del cuello de botella|制約工程に同期|瓶颈节拍
Durchgang blockiert|Passage blocked|Passage bloqué|Passaggio bloccato|Paso bloqueado|通路が塞がれています|通道受阻
Fahrer fehlt|No driver|Conducteur absent|Manca l’autista|Falta conductor|運転手不在|缺少司机
Verpackung unbesetzt|No packers|Emballage sans personnel|Imballaggio senza addetti|Embalaje sin personal|梱包担当不在|包装工位空缺
Versand unbesetzt|Dispatch unstaffed|Expédition sans personnel|Spedizioni senza addetti|Envíos sin personal|出荷担当不在|发货工位空缺
verkauft|sold|vendue|venduta|vendida|売却済み|已出售
defekt|broken|en panne|guasta|averiada|故障中|故障
unbesetzt|unstaffed|sans personnel|senza addetti|sin personal|担当者不在|无人值守
Nachschub aus dem Lager fehlt|Waiting for warehouse stock|Réapprovisionnement en attente|In attesa del rifornimento|Falta reposición del almacén|倉庫からの補充待ち|等待仓库补货
Rohmaterial fehlt|No raw material|Matière première manquante|Materia prima esaurita|Falta materia prima|原料不足|缺少原料
`)

// Idle-time animations and staff remarks.
registerLocale(`
Wartet die Maschine|Servicing the machine|Entretient la machine|Fa manutenzione|Revisa la máquina|機械を整備中|正在检修机器
Jeden Tropfen Öl trage ich persönlich ins Wartungsbuch ein.|I log every drop of oil in the service book myself.|Chaque goutte d’huile, je la note moi-même dans le carnet d’entretien.|Segno di persona ogni goccia d’olio sul registro di manutenzione.|Apunto personalmente cada gota de aceite en el libro de mantenimiento.|油の一滴まで、私が整備記録に書き込んでいます。|每一滴油，都是我亲手记在检修簿上的。
Putzt den Arbeitsplatz|Cleaning up|Nettoie son poste|Pulisce la postazione|Limpia su puesto|作業場を清掃中|正在打扫工位
Noch einmal drüber und man kann sich in der Werkbank rasieren.|One more polish and I could shave in the reflection.|Encore un coup de chiffon et je me rase dans le reflet de l’établi.|Un’altra passata e posso farmi la barba a specchio sul banco.|Una pasada más y podré afeitarme mirando mi reflejo en el banco.|もうひと磨きで、作業台を鏡にしてひげが剃れそうです。|再擦一遍，就能对着工作台刮胡子了。
Liest das Tageblatt|Reading the daily|Lit le journal|Legge il quotidiano|Lee el diario|新聞を読んでいる|正在读报
Ich prüfe die Auftragslage. Hinten, gleich neben dem Kreuzworträtsel.|I’m checking the order outlook. Back page, right next to the crossword.|J’étudie les perspectives de commandes. Au dos, à côté des mots croisés.|Controllo le prospettive degli ordini. In ultima pagina, accanto alle parole crociate.|Estoy estudiando la cartera de pedidos. En la última página, junto al crucigrama.|受注の見通しを調べてるんです。裏面のクロスワードの隣です。|我在研究订单走势。就在背面，紧挨着填字游戏。
Nickt ein|Nodding off|Somnole|Sonnecchia|Da cabezadas|居眠り中|正在打盹
Ich habe die Augen zu, damit ich den nächsten Auftrag besser höre.|I close my eyes so I can hear the next order coming.|Je ferme les yeux pour mieux entendre arriver la prochaine commande.|Tengo gli occhi chiusi per sentire meglio il prossimo ordine in arrivo.|Cierro los ojos para oír mejor cómo llega el próximo pedido.|次の注文がよく聞こえるように目を閉じてるんです。|我闭上眼睛，是为了听清下一张订单的动静。
Schläft auf dem Feldbett|Asleep on a camp bed|Dort sur un lit de camp|Dorme sulla branda|Duerme en un catre|簡易ベッドで睡眠中|正在行军床上睡觉
Das Bett ist geliehen. Die Matratze gehört schon zum Anlagevermögen.|The bed is borrowed. The mattress is already on the books as a fixed asset.|Le lit est prêté. Le matelas figure déjà à l’actif immobilisé.|La branda è in prestito. Il materasso è già tra le immobilizzazioni.|El catre es prestado. El colchón ya figura en el activo fijo.|ベッドは借り物です。マットレスはもう固定資産に計上されてます。|床是借的。床垫已经列入固定资产了。
`)

// Station status labels also used in the material flow view.
registerLocale(`
Kaufen|Buy|Acheter|Compra|Comprar|購入|购买
Bereit|Ready|Prête|Pronta|Lista|準備完了|就绪
Läuft|Running|En marche|In funzione|En marcha|稼働中|运行中
Defekt|Broken|En panne|Guasta|Averiada|故障中|故障
Ausgabe voll|Output full|Sortie pleine|Uscita piena|Salida llena|排出口が満杯|出料口已满
Material fehlt|Out of material|Matière épuisée|Materiale esaurito|Falta material|材料不足|缺少材料
Wartet auf Lager|Waiting for stock|En attente de stock|In attesa di scorte|Esperando existencias|倉庫からの補充待ち|等待仓库补货
`)

// The owner and firm share the wordplay in each market.
registerLocale(`
Frieda Kroll|Frieda Kroll|Frida Kroll|Frida Kroll|Frida Kroll|フリーダ・クロル|弗里达·克罗尔
Rudolf Färber|Roy Coats|René Teint|Rodolfo Tinta|Rodolfo Tinte|染谷 彩人|冯润色
Hedwig Ratter|Hettie Rattle|Hélène Cliquet|Ada Fracasso|Inés Ruido|轟 静香|雷静
Wilhelm Rein|Will Knot|Guillaume Dubois|Guglielmo Bosco|Guillermo Robles|木下 節男|林有节
Leni Lange|Lena Long|Léonie Longbanc|Lina Banchi|Elena Largo|長井 マチ|常等
Ernst Flink|Ernest Swift|Ernest Rapide|Ernesto Veloce|Ernesto Veloz|速水 慎一|迟迅
Inge Wunsch|Ivy Extra|Inès Mesure|Ines Misura|Inés Medida|望月 叶|许如愿
Otto von Fall|Otto Downes|Otto Ladescente|Ottavio Basso|Otto del Valle|落合 翼|陆平
Käthe Schott|Kate Hull|Catherine Coque|Caterina Scafo|Catalina Casco|船戸 渚|江舱
Mina Kurz|Mina Short|Mina Court|Mina Corto|Mina Corto|早川 接子|段路
Theo Abend|Theo Knight|Théo Lenoir|Teo Sera|Teo Noche|日暮 光太|向晚
Ilse Reich|Iris Miles|Irène Loin|Ilaria Volta|Irene Largo|遠野 充|程远
`)

// Families, factory signs and introductions in newly founded districts.
registerLocale(`
Walzwerk Glatt|Smooth Rolling Mills|Laminoirs Lisse|Laminatoi Lisci|Laminados Liso|平田圧延|平顺轧钢
Konrad Glatt|Conrad Smooth|Conrad Lisse|Corrado Lisci|Conrado Liso|平田 均|罗平顺
Lacke Matt & Glanz|Matt & Gloss Paints|Peintures Mat & Brillant|Vernici Opaco & Brillante|Pinturas Mate y Brillo|艶消塗料|哑光亮漆
Clara Matt|Clara Matt|Claire Mat|Chiara Opaca|Clara Mate|艶野 光|白亚光
Motoren Drehmoment|Torque Works|Moteurs Plein Couple|Motori Coppia|Motores Par|廻田発動機|劲力引擎
Erich Kolben|Eric Piston|Éric Piston|Enrico Pistoni|Erico Pistón|廻田 力|马力
Holzweg & Sohn|Wood & Wrongturn|Dubois & Fils|Legno & Figlio|Madero e Hijo|木路親子製材|林氏父子木业
Otto Holzweg|Otto Wood|Otto Dubois|Ottavio Legno|Otto Madero|木路 太郎|林木生
Möbel Sitzfest|Sit Tight Furniture|Meubles Bienassis|Mobili Ben Seduti|Muebles Asiento Firme|腰据家具|坐稳家具
Henriette Lehne|Harriet Backrest|Henriette Dossier|Enrica Schienali|Enriqueta Respaldo|椅子田 安子|安靠
Motorräder Kurvenreich|Bend Brothers Motorcycles|Motos Virage|Moto Tornante|Motos Curvas|曲坂二輪|弯道摩托
Fritz Speiche|Fred Spoke|Frédéric Rayon|Federico Raggi|Federico Radio|曲坂 輪太|车飞轮
Automobile Aufpreis|Premium Extra Motors|Autos Supplément|Auto Sovrapprezzo|Autos Suplemento|別料金自動車|加价汽车
Heinz Extra|Henry Extra|Henri Supplément|Enzo Extra|Enrique Extra|加納 増|贾加
Flugwerke Bodenhaftung|Grounded Aviation|Aviation Terre Ferme|Aeronautica Piedi a Terra|Aviación Tierra Firme|地道航空|脚踏实地航空
Karla Flügel|Carla Wing|Carla Aile|Carla Ali|Carla Alas|羽田 翼|翟羽
Werft Tiefgang|Deep Draft Shipyard|Chantiers Grand Tirant|Cantieri Pescaggio|Astilleros Gran Calado|深水造船所|深水船厂
Heinrich Kiel|Henry Keel|Henri Quille|Enrico Chiglia|Enrique Quilla|深水 航|江龙骨
Leiterplatten Umweg|Detour Circuits|Circuits Détour|Circuiti Deviazione|Circuitos Desvío|迂回回路|绕路电路
Lotte Zinn|Lottie Tin|Charlotte Étain|Carlotta Stagno|Carlota Estaño|錫木 線子|田小锡
Solarwerk Feierabend|Sundown Solar|Solaire Couchant|Solare Tramonto|Solar Ocaso|夕日太陽光|日落光伏
Claus Schatten|Claude Shade|Claude Ombre|Claudio Ombra|Claudio Sombra|日陰 昇|夏荫
Stromwagen Kurzstrecke|Short Hop Electric|Électriques Petit Trajet|Elettriche Breve Tratta|Eléctricos Corto Recorrido|近場電動車|短途电动汽车
Ruth Ladung|Ruth Charge|Ruth Charge|Rita Carica|Ruth Carga|蓄田 充美|储小电
Weberei Fadenlauf|Straight Grain Weaving|Tissage Droit Fil|Tessitura Drittofilo|Tejidos Al Hilo|糸筋織物|经纬织造
Hanna Spule|Hannah Spool|Anne Bobine|Anna Spola|Ana Bobina|糸巻 花|苏纱
Hemden Knopf & Kragen|Button & Collar Shirts|Chemises Bouton & Col|Camicie Bottone & Collo|Camisas Botón y Cuello|襟元シャツ|扣领衬衫
Otto Knopf|Otto Button|Otto Bouton|Ottavio Bottone|Otto Botón|留目 襟夫|钮正
Radwerke Rücktritt|Backpedal Cycles|Cycles Rétropédale|Cicli Contropedale|Bicicletas Contrapedal|逆回転自転車|回踏自行车
Kurt Felge|Curt Rim|Curt Jante|Corrado Cerchi|Curro Llanta|輪島 進|车轮
Büromöbel Dienstweg|Red Tape Office Furniture|Mobilier Voie Hiérarchique|Mobili Pratica d’Ufficio|Muebles Conducto Oficial|決裁事務家具|流程办公家具
Ida Platte|Ida Board|Ida Plateau|Ida Tavola|Ida Tablero|板野 文|文平
Werkzeug Gutgriff|Firm Grip Tools|Outillage Bonne Prise|Utensili Presa Sicura|Herramientas Buen Agarre|握手工具|顺手工具
Wera Griff|Vera Grip|Véra Poignée|Vera Presa|Vera Mango|取手 妙|钱巧手
Reifen Profil|Tread Tyres|Pneus Profil|Pneumatici Battistrada|Neumáticos Perfil|溝口タイヤ|深纹轮胎
Axel Rund|Axel Round|Axel Rond|Axel Tondo|Axel Redondo|丸山 軸|袁周
Rechner Übertrag|Carry One Computers|Ordinateurs Retenue|Calcolatori Riporto|Ordenadores Acarreo|繰上計算機|进位电脑
Ada Bitz|Ada Bits|Ada Octet|Ada Bit|Ada Bits|桁田 数美|艾达毕
Frästechnik Genau|Spot On Milling|Fraisage Juste|Fresatura Esatta|Fresado Exacto|精密切削|准点铣削
Justus Maß|Justin Gauge|Juste Mesure|Giusto Misura|Justo Medida|目盛 正|程准
Windwerke Flaute|Still Air Wind Power|Éoliennes Calme Plat|Eolico Bonaccia|Eólica Calma Chicha|凪風力|无风风电
Willi Böe|Will Gale|Gustave Rafale|Guglielmo Folata|Guillermo Ráfaga|風間 強|杜劲风
Robotik Feierabend|Clock Out Robotics|Robotique Fin de Poste|Robotica Fine Turno|Robótica Fin de Turno|定時退社ロボット|准点下班机器人
Eva Takt|Eve Pace|Ève Cadence|Eva Ritmo|Eva Ritmo|時田 歩|齐步
Räder Rückenwind|Tailwind Cycles|Cycles Vent Arrière|Cicli Vento in Poppa|Bicis Viento a Favor|追風自転車|顺风单车
Rita Volt|Rita Watts|Rita Volt|Rita Watt|Rita Voltios|電野 光|傅小电
Wärmewerk Frost|Frost Heating|Chauffage Gelée|Calore Gelo|Calefacción Escarcha|霜田熱工|严寒供暖
Bruno Grad|Bruno Degrees|Bruno Degré|Bruno Gradi|Bruno Grados|霜田 温|温度
Verhandelt um jeden Pfennig. Der letzte Lieferant brachte das Wechselgeld gleich mit.|Haggles over every penny. The last supplier brought exact change.|Négocie au centime près. Le dernier fournisseur est venu avec la monnaie.|Tratta fino all’ultimo centesimo. L’ultimo fornitore si è portato il resto.|Regatea hasta el último céntimo. El último proveedor ya traía el cambio.|一円まで値切る。前の業者は釣り銭持参で来た。|一分钱都要谈。上一个供货商来时就备好了零钱。
Ein Handschlag gilt hier noch. Die Bank hätte ihn trotzdem gern in dreifacher Ausfertigung.|A handshake still counts here. The bank wants it in triplicate.|Ici une poignée de main suffit. La banque l’exige tout de même en trois exemplaires.|Qui basta una stretta di mano. La banca la vuole in triplice copia.|Aquí aún vale un apretón de manos. El banco lo quiere por triplicado.|握手で契約が決まる。ただし銀行には三部提出する。|这里握个手就能成交。不过银行要一式三份。
Die neue Halle ist schon bestellt. Jetzt fehlt nur noch ein Kunde für die alte.|The new hall is on order. All that’s missing is a customer for the old one.|Le nouveau hall est commandé. Il reste à trouver un client pour l’ancien.|Il capannone nuovo è ordinato. Manca solo un cliente per quello vecchio.|La nave nueva ya está encargada. Solo falta un cliente para la vieja.|新棟は発注済み。あとは旧棟で作る品の買い手だけだ。|新厂房已经订了。现在就差给老厂房找个客户。
Hat den Betrieb geerbt und verhandelt seitdem über den Wert der Familientradition.|Inherited the business and has been negotiating the value of family tradition ever since.|Depuis son héritage, négocie le prix de la tradition familiale.|Da quando ha ereditato l’impresa, tratta sul prezzo della tradizione di famiglia.|Desde que heredó el negocio negocia el precio de la tradición familiar.|工場を相続して以来、家業の伝統にいくらの値をつけるか交渉中。|继承家业以后，一直在谈家族传统值多少钱。
Die erste Walze läuft noch. Der Kredit dafür übrigens auch.|Our first roller is still running. So is the loan.|Notre premier laminoir tourne toujours. Le crédit aussi.|Il primo laminatoio gira ancora. Anche il prestito.|El primer rodillo sigue en marcha. El préstamo también.|一号圧延機は今も現役です。借金もです。|第一台轧机还在转。贷款也还在还。
Wir verkaufen nach Metern. Für einen Rest melden Sie sich bitte beim Einkauf. Dort nennen sie das Reserve.|We sell by the metre. Ask purchasing for offcuts. They call them reserves.|Nous vendons au mètre. Les chutes sont aux achats. Ils appellent ça la réserve.|Vendiamo a metri. Per gli scampoli chieda agli acquisti. Li chiamano riserva.|Vendemos por metros. Los retales están en compras. Allí los llaman reservas.|メートル売りです。端切れは購買部へ。あそこでは予備と呼びます。|按米卖。零头去问采购，他们管那个叫储备。
Ein Ersatzknopf ist immer dabei. Den zweiten nennen wir Kundendienst.|One spare button is included. The second is after-sales service.|Un bouton de rechange est fourni. Le second relève du service après-vente.|Il primo bottone di scorta è incluso. Il secondo è assistenza clienti.|Incluimos un botón de repuesto. El segundo es servicio posventa.|予備のボタンは一つ付きます。二つ目からはアフターサービスです。|随衬衫送一颗备用扣。第二颗归售后管。
Der Rücktritt war der Wunsch des Aufsichtsrats. Ich habe ihn erst mal einbauen lassen.|The board wanted me to backpedal. We fitted a brake instead.|Le conseil réclamait un rétropédalage. J’ai fait monter le frein.|Il consiglio chiedeva di fare marcia indietro. Ho fatto montare il contropedale.|El consejo quería que diera marcha atrás. Mandé montar el freno de contrapedal.|取締役会に少し引けと言われたので、ブレーキを引いてみました。|董事会要我退一步。我先给车装了个倒刹。
Drei Schubladen reichen. Eingang, Ausgang und der Vorgang, für den sich keiner zuständig fühlt.|Three drawers are enough. Incoming, outgoing and nobody’s responsibility.|Trois tiroirs suffisent. Arrivées, départs et dossiers sans responsable.|Bastano tre cassetti. Entrata, uscita e pratiche di nessuno.|Bastan tres cajones. Entrada, salida y asuntos que no le corresponden a nadie.|引き出しは三つで十分。受信、送信、担当者不明です。|三个抽屉就够了。收件、发件、谁也不管的事。
Unsere Kästen haben ein Schloss. Seitdem kauft die Firma nebenan eigenes Werkzeug.|Our boxes lock. Since then the firm next door buys its own tools.|Nos coffres ferment à clé. Depuis, les voisins achètent leurs propres outils.|Le nostre cassette hanno la serratura. Da allora i vicini comprano i propri attrezzi.|Nuestras cajas tienen cerradura. Desde entonces los vecinos compran sus propias herramientas.|箱に鍵を付けたら、隣の会社も工具を買い始めました。|工具箱加了锁，隔壁厂总算开始自己买工具了。
Unser bester Testfahrer ist der Mann, der jeden Tag die Straße zum Werk ausbessert.|Our best test driver is the man who patches the road to the factory every day.|Notre meilleur essayeur répare chaque jour la route de l’usine.|Il nostro miglior collaudatore ripara ogni giorno la strada dello stabilimento.|Nuestro mejor piloto de pruebas arregla a diario la carretera de la fábrica.|最高のテストドライバーは毎日工場前の道を直している人です。|我们最好的试车员就是每天来补厂门口那条路的人。
Die Buchhaltung rechnet jetzt in Sekunden. Auf eine Antwort warten wir weiterhin bis Freitag.|Accounts now does the sums in seconds. We still wait until Friday for a reply.|La comptabilité calcule en quelques secondes. Elle répond toujours le vendredi.|La contabilità ora calcola in pochi secondi. Per la risposta aspettiamo sempre venerdì.|Contabilidad calcula en segundos. La respuesta sigue llegando el viernes.|経理の計算は数秒です。返事は相変わらず金曜まで来ません。|财务几秒钟就能算好。答复照例要等到星期五。
Die Maschine hält ein Hundertstel. Beim Liefertermin rechnen Sie besser in Wochen.|The machine holds a hundredth of a millimetre. Allow a few weeks on the delivery date.|La machine tient le centième. Pour la livraison, comptez en semaines.|La macchina tiene il centesimo. Per la consegna ragioniamo in settimane.|La máquina respeta la centésima. Para la entrega cuente por semanas.|機械は百分の一ミリの精度です。納期は週単位でお願いします。|机器准到百分之一毫米。交货日期请按周算。
Der Wind kostet nichts. Das Grundstück, auf dem er am besten weht, gehört dem Bürgermeister.|Wind is free. The mayor owns the windiest plot.|Le vent est gratuit. Le terrain le mieux exposé appartient au maire.|Il vento è gratis. Il terreno più ventoso è del sindaco.|El viento es gratis. La parcela más ventosa es del alcalde.|風はただです。一番風の吹く土地は市長のものです。|风是免费的。风最大的那块地是市长的。
Der erste Roboter hat uns zwei Schichten gespart. Die dritte schult jetzt die Kundschaft.|Our first robot saved two shifts. The third now trains the customers.|Le premier robot nous a économisé deux équipes. La troisième forme les clients.|Il primo robot ci ha risparmiato due turni. Il terzo forma i clienti.|El primer robot nos ahorró dos turnos. El tercero forma a los clientes.|最初のロボットで二交替分が浮きました。三交替目はお客さんの研修です。|第一台机器人省了两个班。第三个班现在负责培训客户。
Die Probefahrt beginnt bergauf. Wer zuerst bergab fährt, bestellt das billigere Rad.|Test rides start uphill. Start downhill and people order the cheaper bike.|Les essais commencent en côte. En descente on commande le vélo moins cher.|La prova inizia in salita. In discesa scelgono la bici più economica.|Las pruebas empiezan cuesta arriba. Cuesta abajo todos piden la bici más barata.|試乗は上り坂からです。下りからだと安い方が売れるので。|试骑先上坡。先下坡的都买了便宜那款。
Wir heizen mit der Abwärme der Produktion. Im Januar nehmen wir deshalb jeden Auftrag an.|We heat with waste heat from production. In January we take every order.|On se chauffe avec la chaleur de l’atelier. En janvier on accepte toutes les commandes.|Ci scaldiamo col calore della produzione. A gennaio accettiamo ogni ordine.|Nos calentamos con el calor de la fábrica. En enero aceptamos cualquier encargo.|工場の排熱で暖房しています。一月はどんな注文でも受けます。|我们用生产余热取暖。所以一月份什么订单都接。
`)

registerLocale(`
Walzwerk Glatt besuchen|Visit Smooth Rolling Mills|Visiter les Laminoirs Lisse|Visita Laminatoi Lisci|Visitar Laminados Liso|平田圧延を訪問|拜访平顺轧钢
Walzwerk Glatt • Bei uns ist nur das Blech dünn. Fragen Sie unsere Buchhaltung.|Smooth Rolling Mills • Only our metal is thin. Ask our accountants.|Laminoirs Lisse • Seules nos tôles sont minces. Demandez à la comptabilité.|Laminatoi Lisci • Solo le nostre lamiere sono sottili. Chiedete alla contabilità.|Laminados Liso • Solo la chapa es fina. Pregunten en contabilidad.|平田圧延 • 薄いのは鋼板だけです。経理にお尋ねください。|平顺轧钢 • 薄的只有钢板。不信问财务。
Lacke Matt & Glanz • Der erste Anstrich ist im Preis. Den zweiten empfiehlt der Gutachter.|Matt & Gloss Paints • The first coat is included. The second comes recommended by the inspector.|Peintures Mat & Brillant • Première couche comprise. Deuxième conseillée par l’expert.|Vernici Opaco & Brillante • La prima mano è inclusa. La seconda la consiglia il perito.|Pinturas Mate y Brillo • La primera capa está incluida. La segunda la recomienda el perito.|艶消塗料 • 一度塗りは料金込み。二度塗りは検査官のおすすめです。|哑光亮漆 • 报价含第一遍。第二遍由验收员推荐。
`)

registerLocale(`
Verhandlungsstil|Negotiating style|Négociation|Stile negoziale|Negociación|交渉姿勢|谈判风格
Hart im Preis|Firm on price|Prix ferme|Prezzo rigido|Precio firme|値引きに厳しい|寸价不让
Handschlag zählt|A handshake counts|Sur parole|Sulla parola|De palabra|約束重視|一诺千金
Auf Expansionskurs|Keen to expand|En expansion|In espansione|En expansión|拡大志向|积极扩张
Familienerbe|Family heir|Héritage familial|Eredità di famiglia|Herencia familiar|家業を継承|家业传承
`)

// Freight planning and the industrial register.
registerLocale(`
Eigene Werke|Owned plants|Usines du groupe|Stabilimenti propri|Fábricas propias|自社工場|自有工厂
Fahrplan|Schedule|Horaire|Orario|Horario|運行予定|班次表
Liefermöglichkeiten|Suggested routes|Liaisons possibles|Tratte suggerite|Rutas sugeridas|輸送の候補|建议路线
Alle zwei Monate|Every two months|Tous les deux mois|Ogni due mesi|Cada dos meses|2か月ごと|每两个月
Vierteljährlich|Quarterly|Tous les trois mois|Ogni tre mesi|Cada trimestre|3か月ごと|每季度
Ladegrenze|Load limit|Chargement maximal|Limite di carico|Carga máxima|積載上限|载量上限
Vorrang|Priority|Prioritaire|Prioritario|Prioritaria|優先|优先
Automatische Wahl|Automatic choice|Choix automatique|Scelta automatica|Elección automática|自動選択|自动选择
Fahrplan ändern|Update schedule|Modifier l’horaire|Modifica orario|Actualizar horario|運行予定を変更|更新班次
Nächste Fahrt|Next departure|Prochain départ|Prossima partenza|Próxima salida|次回の出発|下次发车
Einzelfahrt|Single trip|Trajet unique|Corsa singola|Viaje único|単発便|单次运输
Regelmäßige Linie|Regular service|Ligne régulière|Linea regolare|Línea regular|定期便|定期运输
Fahrzeug wählen|Choose vehicle|Choisir le véhicule|Scegli veicolo|Elegir vehículo|車両を選択|选择车辆
Linie beenden|Stop service|Arrêter la ligne|Disattiva linea|Cancelar ruta|定期便を廃止|取消路线
Linie einrichten|Schedule service|Créer la liaison|Attiva tratta|Crear ruta|定期便を設定|开通线路
Jetzt starten|Start now|Démarrer|Avvia ora|Iniciar ahora|今すぐ開始|立即启动
Werk nicht erreichbar|Plant unavailable|Usine inaccessible|Stabilimento irraggiungibile|Fábrica inaccesible|工場に到達できません|无法到达工厂
Anschluss verpasst|Missed departure|Départ manqué|Partenza persa|Salida perdida|出発に遅れました|错过发车
`)

registerLocale(`
Rollenbahn|Roller conveyor|Convoyeur à rouleaux|Rulliera|Transportador de rodillos|ローラーコンベヤー|滚筒输送机
Fahrzeug|Vehicle|Véhicule|Veicolo|Vehículo|車両|车辆
Fahrzeug kaufen|Buy vehicle|Acheter un véhicule|Compra veicolo|Comprar vehículo|車両購入|购买车辆
Fahrzeug verkauft|Vehicle sold|Véhicule vendu|Veicolo venduto|Vehículo vendido|売却済み|车辆已售
Strecke|Route|Trajet|Percorso|Ruta|路線|路线
Regeln|Rules|Règles|Regole|Reglas|条件|规则
Einmal|Once|Une fois|Una volta|Una vez|一度だけ|一次
Einzelfahrt anfordern|Request one trip|Demander un trajet|Richiedi una corsa|Solicitar un viaje|単発便を依頼|申请单次运输
Wartet auf Fahrzeug|Waiting for a vehicle|En attente d’un véhicule|In attesa di un veicolo|Esperando vehículo|車両待ち|等待车辆
Keine wartende Fahrt|No trip waiting|Aucun trajet en attente|Nessuna corsa in attesa|Ningún viaje pendiente|待機便なし|暂无待发车次
Fahrzeit|Travel time|Durée du trajet|Tempo di viaggio|Duración del viaje|所要時間|行驶时间
Wird beladen|Loading|Chargement|In carico|Cargando|積込中|装货中
Zur Laderampe|To the loading dock|Vers le quai|Alla banchina|Al muelle|積込場へ|前往装货台
Aktuelle Palette|Current pallet|Palette actuelle|Pallet attuale|Palé actual|現在のパレット|当前托盘
Kasse nach Kauf|Cash after purchase|Solde après achat|Cassa dopo l’acquisto|Caja tras la compra|購入後の残金|购买后余额
Verkauf bestätigen|Confirm sale|Confirmer la vente|Conferma vendita|Confirmar venta|売却確定|确认出售
je Fahrt|per trip|par trajet|per corsa|por viaje|1便あたり|每趟
auf Lager|in stock|en stock|in scorta|en stock|在庫|库存
Lieferungen angekommen|deliveries received|livraisons reçues|consegne ricevute|entregas recibidas|便到着|次送达
`)

registerLocale(`
Versorgt|Supplies|Alimente|Rifornisce|Abastece a|供給先|供货对象
Nimmt Ware an von|Receives goods from|Reçoit les pièces de|Riceve merce da|Recibe mercancía de|受入元|收货来源
1 Schritt|1 step|1 pas|1 passo|1 paso|1 歩|1 步
Anschluss lösen|Disconnect|Déconnecter|Scollega|Desconectar|接続を解除|断开连接
Benötigt {0}|Needs {0}|Nécessite {0}|Richiede {0}|Necesita {0}|必要品：{0}|需要{0}
Gibt {0} aus|Outputs {0}|Produit {0}|Produce {0}|Entrega {0}|生産品：{0}|产出{0}
Abgeholt|Picked up|Enlevé|Ritirato|Recogido|引取済み|已取货
Gemeinsamer Puffer|Shared buffer|Stock tampon partagé|Scorta condivisa|Reserva compartida|共用バッファ|共享缓冲区
{0} Schritte|{0} steps|{0} pas|{0} passi|{0} pasos|{0} 歩|{0} 步
`)
