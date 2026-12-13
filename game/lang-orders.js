'use strict'

registerLocale(`
Finanzbedarf|Funding needed|Besoin de financement|Fabbisogno finanziario|Financiación necesaria|必要資金|所需资金
Die Lieferfrist läuft ab Annahme.|The deadline runs from acceptance.|Le délai court dès l’acceptation.|La scadenza decorre dall’accettazione.|El plazo empieza al aceptar.|納期は受注時から数えます。|交期从接单时开始计算。
Warteliste|Queue|File d’attente|Coda|Cola|待機中|等候队列
Warteliste zeigen|Show queue|Voir la file|Mostra coda|Ver cola|待機一覧|查看队列
Angebot ansehen|View offer|Voir l’offre|Vedi offerta|Ver oferta|依頼を見る|查看报价
In Warteliste aufnehmen|Add to queue|Ajouter à la file|Aggiungi alla coda|Añadir a la cola|待機一覧に追加|加入队列
Jetzt annehmen|Accept now|Accepter|Accetta ora|Aceptar ahora|今すぐ受注|立即接单
Produktion vorbereiten|Prepare production|Préparer la production|Prepara la produzione|Preparar producción|生産準備|准备生产
Konditionen geändert|Terms changed|Conditions modifiées|Condizioni cambiate|Condiciones modificadas|条件変更|条款已变更
Prüfen|Review|Vérifier|Controlla|Revisar|確認|检查
Suche|Search|Rechercher|Cerca|Buscar|検索|搜索
Produkte und Technik suchen|Search products and technology|Chercher produits et techniques|Cerca prodotti e tecnologie|Buscar productos y tecnología|製品や技術を検索|搜索产品和技术
Keine Treffer|No matches|Aucun résultat|Nessun risultato|Sin resultados|該当なし|没有匹配项
Filter zurücksetzen|Reset filters|Réinitialiser les filtres|Azzera filtri|Restablecer filtros|絞り込みを解除|重置筛选
Pflichtanschaffungen|Required purchases|Achats nécessaires|Acquisti necessari|Compras necesarias|必須の購入品|必购设备
Selbst herstellen|Make in-house|Produire en interne|Produci in proprio|Fabricar en planta|自社製造|自行生产
Zukaufen|Buy parts|Acheter|Acquista|Comprar|外部調達|外购
Forschung öffnen|Open research|Voir la recherche|Apri ricerca|Abrir investigación|研究室を開く|打开研发
Forschung fehlt|Research required|Recherche requise|Ricerca richiesta|Requiere investigación|研究が必要|需要研发
Schätzung|Estimate|Estimation|Stima|Estimación|概算|估计
Absaugung fehlt|Extractor missing|Aspiration absente|Aspiratore mancante|Falta el extractor|排気装置なし|缺少抽风机
Nicht vorhanden|Missing|Absent|Assente|Ausente|未設置|未配备
Ausgelastet|Busy|Occupé|Occupato|Ocupada|使用中|忙碌
Freie Kapazität|Spare capacity|Capacité disponible|Capacità disponibile|Capacidad libre|空き能力|闲置产能
Teilezukauf aus|Parts purchasing off|Achats de pièces désactivés|Acquisto parti disattivato|Compra de piezas desactivada|部品購入停止中|零件外购已关闭
Einkaufsautomatik aus|Auto-buy off|Achats auto désactivés|Acquisti automatici disattivati|Compra automática desactivada|自動仕入れ停止中|自动采购已关闭
Produktionsbeginn|Production starts|Début de production|Inizio produzione|Inicio de producción|生産開始|开工
Fertigstellung|Completion|Fin de production|Completamento|Finalización|完成|完工
Verladung|Loading|Chargement|Carico|Carga|積み込み|装货
Lieferfrist|Deadline|Échéance|Scadenza|Plazo|納期|交期
Zahlungseingang|Payment|Encaissement|Incasso|Cobro|入金|收款
Ausstehend|Outstanding|En attente|In sospeso|Pendiente|未入金|待收
Produktionskosten|Production costs|Coûts de production|Costi di produzione|Costes de producción|製造費|生产成本
Produktionszeit|Production time|Temps de production|Tempo di produzione|Tiempo de producción|生産期間|生产时间
Vorkalkulation|Quoted profit|Bénéfice prévu|Utile previsto|Beneficio previsto|予想利益|预计利润
Termin offen|Date unknown|Date indéterminée|Data incerta|Sin fecha|日程未定|日期未定
Theoretischer Takt|Design rate|Cadence théorique|Ritmo teorico|Ritmo teórico|理論生産量|理论产速
Gemessener Takt|Measured rate|Cadence mesurée|Ritmo rilevato|Ritmo medido|実測生産量|实测产速
`)

registerDialogHelp(`
panel:table0 panel:table1|Zeigt Belegung und Personal am ausgewählten Packtisch.|Check use and staffing at the selected packing table.|Consultez l’occupation et l’équipe de la table d’emballage choisie.|Mostra uso e personale del banco di imballaggio scelto.|Muestra la ocupación y el personal de la mesa de embalaje elegida.|選択した梱包台の稼働状況と担当者を確認します。|查看所选包装台的使用情况和人员。
prepare panel:prepare|Prüft Bestand, Personal und Maschinen für dieses Produkt, ohne etwas zu bestellen.|Check stock, staffing and machinery for this product without placing an order.|Vérifie les stocks, le personnel et les machines sans passer de commande.|Controlla scorte, personale e macchine senza ordinare.|Comprueba las existencias, el personal y las máquinas sin hacer pedidos.|発注せず、在庫、人員と設備を確認します。|检查库存、员工和机器，不下单。
returnProduct|Öffnet die vorherige Auswahl mit ihren Filtern und ihrem Kartenausschnitt.|Restore your last selection, filters and map view.|Rétablit la sélection, les filtres et la vue de carte.|Ripristina selezione, filtri e mappa.|Restaura la selección, los filtros y la vista del mapa.|前の選択、絞り込みと地図を復元します。|恢复之前的选择、筛选和地图视角。
reviewTerms|Prüfe Preis, Menge und Frist des neuen Monats. Erst der nächste Klick nimmt den Auftrag an.|Review this month’s price, volume and deadline before accepting.|Vérifiez le prix, le volume et le délai du mois avant d’accepter.|Verifica prezzo, quantità e scadenza del mese prima di accettare.|Revisa el precio, la cantidad y el plazo del mes antes de aceptar.|受注前に今月の単価、数量と納期を確認します。|接单前请检查本月的价格、数量和期限。
planAir|Zeigt die Quelle und öffnet die Abluftplanung. Vor dem Kauf erscheint der Gesamtpreis.|Locate the source and plan extraction. Review the total before paying.|Localisez la source et planifiez l’extraction. Le total est affiché avant achat.|Individua la fonte e pianifica lo scarico. Verifica il totale prima di pagare.|Localiza el origen y planifica la extracción. Verás el total antes de pagar.|発生源を確認し、排気を計画します。購入前に総額が表示されます。|定位源头并规划排风。购买前显示总价。
locateTool|Zeigt genau diese Maschine in der Halle.|Inspect this machine in the hall.|Affiche cette machine dans l’atelier.|Mostra questa macchina in officina.|Muestra esta máquina en la nave.|工場でこの機械を確認します。|查看车间里的这台机器。
queue:all queue:active queue:queued|Filtert das Auftragsbuch nach Produktionsstand.|Filter accepted orders by production stage.|Filtre les commandes selon l’avancement.|Filtra gli ordini per fase.|Filtra los pedidos por fase.|製造段階で受注を絞り込みます。|按生产阶段筛选订单。
`)

registerLocale(`
Stammkunde|Regular customer|Client fidèle|Cliente abituale|Cliente habitual|常連客|老客户
Zuverlässigkeit|Reliability|Fiabilité|Affidabilità|Fiabilidad|信頼度|可靠度
Reklamationen|Complaints|Réclamations|Reclami|Reclamaciones|苦情件数|投诉次数
Reklamation|Complaint|Réclamation|Reclamo|Reclamación|苦情|投诉
Letzte Geschäfte|Recent orders|Commandes récentes|Ultimi ordini|Últimos pedidos|最近の取引|近期交易
Liefervertrag|Supply agreement|Contrat de livraison|Contratto di fornitura|Contrato de suministro|供給契約|供货合同
Liefervertrag annehmen|Accept supply agreement|Accepter le contrat|Accetta il contratto|Aceptar contrato|供給契約を結ぶ|接受供货合同
Ab der zweiten Lieferung ist ein Liefervertrag möglich.|Supply agreements become available after the second delivery.|Un contrat devient possible après la deuxième livraison.|Dalla seconda consegna è possibile stipulare un contratto.|Se puede firmar un contrato tras la segunda entrega.|2回目の納品後に供給契約を結べます。|第二次交货后可签订供货合同。
Laufzeit|Term|Durée|Durata|Duración|契約期間|合同期限
Lieferrhythmus|Delivery interval|Fréquence de livraison|Intervallo di consegna|Frecuencia de entrega|納品間隔|供货间隔
Zahlungsziel|Payment term|Délai de paiement|Termine di pagamento|Plazo de pago|支払い期限|账期
Vertragsende|Contract expires|Fin du contrat|Scadenza del contratto|Fin del contrato|契約終了|合同到期
Vertrag verlängern|Renew contract|Renouveler le contrat|Rinnova contratto|Renovar contrato|契約を更新|续约
Neu verhandeln|Renegotiate|Renégocier|Rinegozia|Renegociar|再交渉|重新议价
Stammkunde gefährdet|Regular customer at risk|Client fidèle menacé|Cliente abituale a rischio|Cliente habitual en riesgo|常連客への納品に遅延の恐れ|老客户供货有风险
Lieferverträge gesichert|Supply agreements on track|Contrats dans les délais|Contratti nei tempi|Contratos en plazo|供給契約は予定通り|供货合同可按时履约
`)

registerDialogHelp(`
panel:clients|Zeigt bisherige Lieferungen, Reklamationen und Verträge. Öffne den Namen für die Konditionen.|Check orders, complaints and agreements. Select a name to review terms.|Consultez les commandes, les réclamations et les contrats. Choisissez un nom pour voir les conditions.|Consulta ordini, reclami e contratti. Seleziona un nome per le condizioni.|Consulta pedidos, reclamaciones y contratos. Selecciona un nombre para ver las condiciones.|取引履歴・苦情・契約を確認します。名前を選ぶと契約条件が表示されます。|查看历史订单、投诉和合同。选择客户名称查看条款。
standing|Unterschreibt vier verbindliche Lieferungen zum gezeigten Festpreis. Die Fristen gelten auch bei belegter Linie.|Sign for four binding deliveries at the displayed fixed price. Deadlines apply even on a busy line.|Signez quatre livraisons au prix fixe indiqué. Les délais s’appliquent même si la ligne est occupée.|Firma per quattro consegne vincolanti al prezzo fisso indicato. Le scadenze valgono anche a linea occupata.|Firma cuatro entregas vinculantes al precio fijo indicado. Los plazos rigen incluso con la línea ocupada.|表示された固定単価で4回の納品を確約します。ラインが稼働中でも納期は変わりません。|按所示固定价格签约四次交货。即使生产线繁忙也必须遵守交期。
`)
