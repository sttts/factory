'use strict'

registerLocale(`
Endbestand|Closing stock|Stock final|Scorte finali|Existencias finales|終了時在庫|期末库存
Produkt gewechselt|Product changed|Produit modifié|Prodotto cambiato|Cambio de producto|製品の変更あり|产品已更换
Keine Vergleichslieferung|No earlier shipment|Aucune livraison de référence|Nessuna consegna precedente|Sin envíos de referencia|比較用の出荷なし|没有可比较的发货记录
Messzeit zu kurz|Too little time measured|Mesure trop courte|Periodo troppo breve|Periodo muy corto|測定期間不足|测量时间不足
Seit dem Umbau|Since refit|Depuis les travaux|Dopo le modifiche|Desde la reforma|改装後|改造以来
Tür und Pausen vergleichen|Compare door and breaks|Comparer passage et pauses|Confronta porta e pause|Comparar puerta y descansos|通路と休憩を比較|比较通道和休息方案
Nur bestätigte Aufträge. Monatswerte bei 1×. Bestand und Stimmung am Ende.|Confirmed orders only. Monthly figures at 1×. Final inventory and morale.|Commandes confirmées uniquement. Valeurs mensuelles à 1×. Stock et moral finaux.|Solo ordini confermati. Valori mensili a 1×. Scorte e morale finali.|Solo pedidos confirmados. Valores mensuales a 1×. Existencias y ánimo finales.|受注済みのみ。等速での月間値。在庫と士気は終了時。|仅计算已接订单。按原速统计月度数据，库存和士气取期末值。
Nur Pausen versetzen|Only stagger breaks|Décaler uniquement les pauses|Scagliona solo le pause|Solo escalonar pausas|休憩だけずらす|仅错峰休息
`)

registerDialogHelp(`
compareDoor|Vergleiche eine zweite Tür mit versetzten Pausen im Probelauf. Bezahlt wird erst beim Bau.|Compare a second door with staggered breaks in a test run. Pay only when ordering construction.|Compare un second passage avec des pauses décalées. Paiement à la commande des travaux.|Confronta un secondo varco con le pause scaglionate. Paghi solo se ordini i lavori.|Compara una segunda puerta con descansos escalonados. Pagas al encargar la obra.|通路の追加と休憩の時差制を試運転で比較。工事発注時に支払います。|试运行比较增设通道与错峰休息。确认施工后才付款。
edit:stagger|Versetzt sofort die Pausen. Die Tür wird nicht gebaut. Die Stimmung kann sinken.|Stagger breaks now and leave the door unbuilt. Morale may fall.|Décale les pauses sans créer de passage. Le moral peut baisser.|Scagliona le pause senza aggiungere il varco. Il morale può calare.|Escalona los descansos sin construir la puerta. Puede bajar el ánimo.|通路は増設せず休憩をずらします。士気が低下する場合があります。|立即错峰休息，不建通道。士气可能下降。
`)
