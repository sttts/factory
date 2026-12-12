'use strict'

// Freight yard, the station sign and the purchasing desk.
registerLocale(`
Güterbahnhof|Freight station|Gare de marchandises|Scalo merci|Estación de mercancías|貨物駅|货运站
Güterzug|Freight train|Train de marchandises|Treno merci|Tren de mercancías|貨物列車|货运列车
Bahnfracht|Rail freight|Fret ferroviaire|Trasporto ferroviario|Carga ferroviaria|鉄道貨物|铁路货运
Bahnhof zeigen|Show station|Voir la gare|Mostra scalo|Ver estación|駅を表示|查看车站
Bauplatz zeigen|Show site|Voir le terrain|Mostra terreno|Ver terreno|建設予定地を表示|查看选址
Ein eigenes Ladegleis im Norden für bis zu 72 Einheiten pro Zug. Der Kran entlädt direkt ins Werkslager.|A private siding to the north takes up to 72 units per train. The crane unloads directly into the factory warehouse.|La voie privée au nord accueille jusqu’à 72 unités par train. La grue décharge directement dans l’entrepôt de l’usine.|Il raccordo a nord riceve fino a 72 unità per treno. La gru scarica direttamente nel magazzino di fabbrica.|La vía privada al norte admite hasta 72 unidades por tren. La grúa descarga directamente en el almacén de la fábrica.|北側に専用線を建設します。1編成につき最大72個を運び、クレーンで工場の倉庫に直接搬入します。|在北侧修建专用线，每列车最多运送 72 件货物。起重机直接卸货入库。
20 % Mengenrabatt, dazu 6 M Fracht je Zug.|20% bulk discount plus 6 M freight per train.|Remise de 20 % sur le volume, plus 6 M de fret par train.|Sconto quantità del 20% più 6 M di trasporto per treno.|Descuento del 20 % por volumen más 6 M de transporte por tren.|まとめ買いで20%引き。別途、1編成につき運賃6 M。|批量采购享八折，每列车另收运费 6 M。
Bahnhof bauen|Build station|Construire la gare|Costruisci scalo|Construir estación|駅を建設|建造车站
Labor ab 1960|Research from 1960|Recherche dès 1960|Ricerca dal 1960|Investigar desde 1960|1960年から研究可能|1960 年起可研发
Der Güterbahnhof ist eröffnet. Der erste Zug kann bestellt werden.|The freight station is open. You can order the first train.|La gare de marchandises est ouverte. Tu peux commander le premier train.|Lo scalo merci è aperto. Puoi ordinare il primo treno.|La estación de mercancías está abierta. Ya puedes pedir el primer tren.|貨物駅が開業しました。最初の列車を手配できます。|货运站开通了。可以预订第一列车了。
Gleis belegt|Track occupied|Voie occupée|Binario occupato|Vía ocupada|線路使用中|轨道占用中
Gleis frei|Track clear|Voie libre|Binario libero|Vía libre|線路空き|轨道空闲
Lieferant gesperrt|Supplier unavailable|Fournisseur indisponible|Fornitore non disponibile|Proveedor no disponible|仕入先が取引停止中|供应商暂停供货
Liefermenge zu klein|Insufficient supply|Quantité insuffisante|Fornitura insufficiente|Suministro insuficiente|供給量不足|供货量不足
Zu wenig Lagerplatz|Not enough storage|Entrepôt trop plein|Spazio insufficiente|Falta espacio en el almacén|倉庫の空き不足|仓储空间不足
Güterzug unterwegs|Train en route|Train en route|Treno in arrivo|Tren en camino|貨物列車が到着予定|货运列车在途
Güterzug entladen|Train unloaded|Train déchargé|Treno scaricato|Tren descargado|荷下ろし完了|列车卸货完毕
Kran entlädt|Crane unloading|Grue en déchargement|Gru in scarico|Grúa descargando|クレーン荷下ろし中|起重机正在卸货
Entladung unterbrochen|Unloading suspended|Déchargement suspendu|Scarico sospeso|Descarga suspendida|荷下ろし中断|卸货暂停
Leergut auf Rückfahrt|Empty cars returning|Retour des wagons vides|Rientro dei vagoni vuoti|Regreso de vagones vacíos|空車回送中|空车返程
{0} im Zug|{0} on board|{0} à bord|{0} a bordo|{0} a bordo|積載数 {0}|车上还有 {0} 件
Entladen|Cars unloaded|Wagons déchargés|Vagoni scaricati|Vagones descargados|荷下ろし済み車両|已卸车厢
Gleis frei in|Track clear in|Voie libre dans|Binario libero tra|Vía libre en|線路が空くまで|轨道空闲倒计时
Freie Lagerplätze|Free storage slots|Places libres|Posti liberi|Espacio libre|倉庫の空き|空余库位
Ersparnis gegenüber Lkw|Saving vs truck|Économie sur le camion|Risparmio sul camion|Ahorro frente al camión|トラックとの差額|比卡车节省
Zug bestellen|Order train|Commander un train|Ordina treno|Pedir tren|列車を手配|预订列车
Bei 24 nachbestellen|Reorder at 24|Réassort à 24|Riordina a 24|Reponer al llegar a 24|残り24個で再発注|剩 24 件时补货
Die Bahn bestellt das gewählte Material nach, sobald höchstens 24 Einheiten im Lager oder unterwegs sind.|Rail orders repeat when stock and incoming shipments of this material total 24 units or less.|La commande se répète quand le stock et les arrivages de cette matière totalisent 24 unités ou moins.|L’ordine si ripete quando le scorte di questo materiale, comprese le consegne in arrivo, scendono a 24 unità o meno.|El pedido se repite cuando quedan 24 unidades de este material o menos, sumando almacén y envíos en curso.|選択した資材の在庫と輸送中の合計が24個以下になると、鉄道で再発注します。|所选材料的库存和在途数量合计不超过 24 件时，自动通过铁路补货。
Per Bahn geliefert|Delivered by rail|Livré par train|Consegnato per ferrovia|Recibido por tren|鉄道での納入実績|铁路累计到货
`)
