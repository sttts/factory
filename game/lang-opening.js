'use strict'

registerLocale(`
Bereits in Arbeit|Already in production|Déjà en production|Già in produzione|Ya en producción|生産中|正在生产
Weitere Serie|Another batch|Autre lot|Altro lotto|Otro lote|追加ロット|再做一批
Weitere Serie prüfen|Review another batch|Étudier un autre lot|Valuta un altro lotto|Evaluar otro lote|追加ロットを検討|评估再做一批的成本
Zeigt den Wareneingang für die bezahlte Lieferung.|Show where the prepaid load arrives.|Montre où arrive la livraison déjà payée.|Mostra dove arriva la merce già pagata.|Muestra dónde llega el material ya pagado.|支払い済みの資材の搬入口を表示します。|查看已付款物资的收货地点。
Zeigt die erste Maschine dieser Serie.|Show the first machine for this batch.|Montre la première machine utilisée pour ce lot.|Mostra la prima macchina di questo lotto.|Muestra la primera máquina de este lote.|このロットの最初の機械を表示します。|查看这批货的第一台加工设备。
Zeigt den Wagen auf dem Weg zum Packtisch.|Find the cart on its way to packing.|Montre le chariot en route vers l’emballage.|Mostra il carrello diretto all’imballaggio.|Muestra la carretilla camino del embalaje.|梱包台に向かう台車を表示します。|查看送货到包装台的推车。
Zeigt die Übergabe am Packtisch.|Show where the cart unloads at the packing table.|Montre où le chariot dépose sa charge à l’emballage.|Mostra dove si scarica il carrello al banco di imballaggio.|Muestra dónde descarga la carretilla en la mesa de embalaje.|梱包台での荷下ろし場所を表示します。|查看推车在包装台的卸货点。
Zeigt den Verladeplatz.|Show where the truck is loaded.|Montre où le camion est chargé.|Mostra dove viene caricato il camion.|Muestra dónde se carga el camión.|トラックの積込場所を表示します。|查看卡车装货点。
{0} und {1} plaudern im Durchgang. Der Wagen kommt nicht zum Packtisch.|{0} and {1} are chatting in the doorway. The cart can’t reach the packing table.|{0} et {1} bavardent dans le passage. Le chariot ne peut pas atteindre la table d’emballage.|{0} e {1} chiacchierano nel passaggio. Il carrello non arriva al banco di imballaggio.|{0} y {1} charlan en el paso. La carretilla no llega a la mesa de embalaje.|{0}と{1}が通路で立ち話中。台車が梱包台に行けません。|{0}和{1}在门口聊天，推车到不了包装台。
Bis Ende Dezember|By the end of December|Avant fin décembre|Entro fine dicembre|Hasta finales de diciembre|12月末まで|12月底前
Abwarten|Wait|Attendre|Aspetta|Esperar|様子を見る|等一等
Eilauftrag in Gefahr|Rush order at risk|Commande express en danger|Ordine urgente a rischio|Pedido urgente en riesgo|特急注文が危ない|加急订单面临风险
Stimmung kann sinken|Morale may drop|Le moral peut baisser|Il morale può calare|Puede bajar el ánimo|士気が下がる可能性あり|士气可能下降
Pausen versetzt|Breaks staggered|Pauses décalées|Pause scaglionate|Pausas escalonadas|休憩を時差制に変更|已错峰休息
Zweiter Durchgang|Second door|Second passage|Secondo varco|Segundo paso|2本目の通路|第二条通道
Durchgang im Bau|Door under construction|Passage en chantier|Varco in costruzione|Paso en obras|通路を工事中|通道施工中
Noch zu verladen|Left to load|Reste à charger|Da caricare|Falta cargar|残りの積込数|尚待装车
Zahlung nach der letzten Palette|Payment after the last pallet|Paiement après la dernière palette|Pagamento dopo l’ultimo pallet|Pago tras el último palé|最終パレット出荷後の入金|最后一托盘发货后收款
Rechnung gestellt|Invoiced|Facture émise|Fattura emessa|Factura emitida|請求書発行|已开票
Nach Löhnen und Fälligkeiten|After payroll and bills|Après salaires et échéances|Dopo stipendi e scadenze|Tras nóminas y pagos|給与・支払い後|结清工资和账单后
Rest nach Rohstoffkauf|Left after raw materials|Solde après achat des matières|Saldo dopo le materie prime|Saldo tras comprar material|原材料購入後の残金|购买原料后余额
Rest nach Forschung|Left after research|Solde après recherche|Saldo dopo la ricerca|Saldo tras investigar|研究費支払い後の残金|支付研发费后余额
Material für {0} Stück|Materials for {0} units|Matières premières pour {0} pièces|Materiali per {0} pezzi|Materiales para {0} unidades|{0}個分の材料費|{0} 件产品的材料费
Löhne bis zur Zahlung|Wages until payment|Salaires jusqu’à l’encaissement|Stipendi fino all’incasso|Salarios hasta el cobro|入金までの賃金|收款前的工资
Rest nach Materialkauf|Cash left after buying materials|Solde après achat des matières premières|Saldo dopo l’acquisto dei materiali|Saldo tras comprar materiales|材料購入後の残高|购买材料后余额
Schätzung zu heutigen Preisen. Käufe sind sofort abgezogen.|Estimate at today’s prices. Purchases are deducted up front.|Estimation aux prix du jour. Les achats sont déduits d’avance.|Stima ai prezzi di oggi. Gli acquisti sono detratti subito.|Estimación a precios de hoy. Las compras se descuentan por adelantado.|今日の価格で試算。購入費は先に差し引きます。|按今日价格估算。采购款提前扣除。
Der Käufer zahlt bei Abholung.|The buyer pays on pickup.|Le client paie à l’enlèvement.|Il cliente paga al ritiro.|El cliente paga al recoger el pedido.|代金は引き取り時に受け取ります。|买家提货时付款。
Offene Rechnungen zählen erst am erwarteten Zahlungstag.|Outstanding invoices count only on the expected payment date.|Les factures en attente ne comptent qu’à la date de règlement prévue.|Le fatture in sospeso contano solo alla data di pagamento prevista.|Las facturas pendientes solo se cuentan en la fecha de cobro prevista.|未入金の請求額は入金予定日に計上します。|未收款的账单只在预计收款日计入。
Warte den Zahlungseingang ab. Dann rechne die neue Serie noch einmal durch.|Wait for the payment, then check the cost of the new batch again.|Attends le paiement, puis refais le calcul pour le nouveau lot.|Aspetta l’incasso, poi rifai i conti per il nuovo lotto.|Espera a cobrar y vuelve a calcular el coste del nuevo lote.|入金を待ってから、新しいロットの費用をもう一度計算しましょう。|先等货款到账，再算算新一批产品的成本。
Prüfe erst eine weitere Serie auf der vorhandenen Anlage.|Consider another batch on the existing line first.|Envisage d’abord un autre lot sur la ligne actuelle.|Valuta prima un altro lotto sulla linea attuale.|Valora primero otro lote en la línea actual.|まずは今の設備でもう1ロット作る案を検討しましょう。|先考虑用现有生产线再做一批。
Vergleiche eine weitere Serie mit dem nächsten Forschungsprojekt.|Compare another batch with the next research project.|Compare le coût d’un autre lot à celui du prochain projet de recherche.|Confronta un altro lotto con il prossimo progetto di ricerca.|Compara otro lote con el siguiente proyecto de investigación.|追加生産と次の研究計画を比べてみましょう。|再做一批，还是启动下一个研发项目？先算算各要花多少钱。
`)
