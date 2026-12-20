'use strict'

registerLocale(`
Trennwand|Partition|Cloison|Parete divisoria|Tabique|間仕切り|隔墙
Umbau|Refit|Travaux|Ristrutturazione|Reforma|改装|改造
Umbau abgeschlossen.|Refit complete.|Travaux terminés.|Lavori terminati.|Reforma terminada.|改装が完了しました。|改造完成。
Maschine wählen|Choose a machine|Choisir une machine|Scegli una macchina|Elige una máquina|機械を選択|选择机器
Bauteil wählen|Select a component|Choisir un élément|Seleziona un elemento|Elige un componente|部品を選択|选择部件
Abluftanlage planen|Plan exhaust system|Planifier l’extraction|Progetta l’aspirazione|Planificar extracción|排気設備を計画|规划排气系统
Fertigungslinie planen|Plan production line|Planifier la ligne|Progetta la linea|Planificar línea|生産ラインを計画|规划生产线
Im Bauplan|In plan|Au plan|In progetto|En el plano|計画済み|已规划
In Bauplan übernehmen|Add to build plan|Ajouter au plan de travaux|Aggiungi al progetto|Añadir al plano de obra|工事計画に追加|加入施工方案
Nur der Packtisch wird neu gebaut.|Only the packing table will be built.|Seule la table d’emballage sera ajoutée.|Si aggiunge solo il banco di imballaggio.|Solo se añadirá la mesa de embalaje.|新設するのは梱包台だけです。|只需新建包装台。
Planen|Plan|Planifier|Progetta|Planificar|計画|规划
Angeschlossen|Connected|Raccordé|Collegato|Conectado|接続済み|已连接
Absaugung in der Halle setzen|Place an extractor indoors|Place l’extracteur dans l’atelier|Posiziona l’aspiratore all’interno|Coloca el extractor dentro de la nave|屋内に排気装置を配置|在厂房内放置抽风机
Schornstein im Freien setzen|Place a chimney outdoors|Place la cheminée à l’extérieur|Posiziona il camino all’esterno|Coloca la chimenea al aire libre|屋外に煙突を配置|在室外放置烟囱
Die Absaugung gehört in die Halle.|Place the extractor inside the hall.|L’extracteur se place dans l’atelier.|L’aspiratore va dentro il capannone.|El extractor va dentro de la nave.|排気装置は工場内に置いてください。|抽风机须放在厂房内。
Der Schornstein gehört ins Freie.|Place the chimney outside.|La cheminée se place à l’extérieur.|Il camino va all’esterno.|La chimenea va fuera de la nave.|煙突は屋外に置いてください。|烟囱须放在室外。
Kein Weg zum Schornstein.|No route to the chimney.|Aucun tracé possible vers la cheminée.|Nessun percorso per il camino.|Sin conexión posible a la chimenea.|煙突まで配管できません。|没有通向烟囱的路径。
Keine Maschine in Reichweite.|No machine within reach.|Aucune machine à portée.|Nessuna macchina nel raggio.|Sin máquinas al alcance.|範囲内に機械がありません。|附近没有机器。
Kein Platz im Werk.|No space in the plant.|Usine pleine.|Fabbrica piena.|Sin espacio en la planta.|工場に空きがありません。|厂区空间不足。
Wanddurchführung|Wall sleeve|Traversée de mur|Passaggio a muro|Paso de pared|壁貫通口|穿墙套管
Presse platzieren|Place press|Place la presse|Posiziona la pressa|Coloca la prensa|プレス機を配置|放置冲压机
Packtisch platzieren|Place packing table|Place la table d’emballage|Posiziona il banco|Coloca la mesa de embalaje|梱包台を配置|放置包装台
Leitung prüfen und bestätigen|Check the duct and confirm|Vérifie la conduite et confirme|Controlla il condotto e conferma|Revisa el conducto y confirma|配管を確認して発注|核对管道后确认
Verbindung prüfen und bestätigen|Check the link and confirm|Vérifie la liaison et confirme|Verifica il collegamento e conferma|Revisa la conexión y confirma|接続を確認して発注|核对连接后确认
Bis zur Bestätigung ist der Plan kostenlos.|Planning is free until you confirm.|Le plan est gratuit jusqu’à confirmation.|Nessun costo fino alla conferma.|No pagas hasta confirmar.|発注するまで費用はかかりません。|确认前无需付款。
Schritt zurück|Back one step|Étape précédente|Passo indietro|Paso anterior|一つ戻る|上一步
Auftrag erteilen|Place order|Commander|Ordina|Encargar|発注する|确认下单
`)

registerDialogHelp(`
construct:wall|Ziehe eine Trennwand. Lass eine Lücke für den Durchgang.|Drag to build a partition. Leave a gap to walk through.|Trace une cloison en laissant un passage.|Traccia una parete lasciando un passaggio.|Traza un tabique dejando un paso.|ドラッグで壁を作り、通路を空けます。|拖动建造隔墙，记得留出通道。
revisePlan|Nimmt die letzte Platzierung aus dem Entwurf.|Remove the last item from the draft.|Retire le dernier élément du plan.|Rimuovi l’ultimo elemento dal progetto.|Quita el último elemento del plano.|直前の配置を取り消します。|撤回上一次放置。
orderPlan|Übernimmt die Verbindung in den Bauplan. Bezahlt wird erst beim Bauauftrag.|Add the connection to the plan. You pay only when ordering construction.|Ajoute le raccordement au plan. Le paiement se fait à la commande des travaux.|Aggiunge il collegamento al progetto. Paghi solo quando ordini i lavori.|Añade la conexión al plano. Solo pagas al encargar la obra.|接続を計画に追加します。支払いは工事発注時です。|将连接加入方案，确认施工时才付款。
`)
