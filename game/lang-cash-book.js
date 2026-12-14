'use strict'

registerLocale(`
Quartal|Quarter|Trimestre|Trimestre|Trimestre|四半期|季度
Jahr|Year|Année|Anno|Año|年|年
Voriger Zeitraum|Previous period|Période précédente|Periodo precedente|Periodo anterior|前の期間|上一期
Nächster Zeitraum|Next period|Période suivante|Periodo successivo|Periodo siguiente|次の期間|下一期
Verglichen mit|Compared with|Par rapport à|Rispetto a|Respecto a|比較対象|对比
Kein vollständiger Vergleich|No comparable period yet|Pas encore de période comparable|Nessun periodo confrontabile|Aún sin período comparable|比較できる記録なし|暂无可比记录
Teilzeitraum|Partial period|Période partielle|Periodo parziale|Período parcial|期間の一部|部分时段
Erfasst ab|Recorded from|Suivi depuis le|Dati dal|Datos desde|記録開始|记录始于
Seit Gründung|Since founding|Depuis la création|Dalla fondazione|Desde la fundación|創業以来|自创立以来
Vorperiode|Previous period|Période précédente|Periodo precedente|Período anterior|前期|上期
Verkaufserlöse|Sales receipts|Ventes encaissées|Incassi da vendite|Cobros por ventas|売上入金|销售回款
Dividenden|Dividends|Dividendes|Dividendi|Dividendos|配当金|股息
Rohstoffe und Zukauf|Materials and parts|Matières et pièces|Materie e componenti|Materiales y piezas|原材料・購入部品|原料与外购件
Wartung und Umbau|Upkeep and refits|Entretien et travaux|Manutenzione e lavori|Mantenimiento y obras|保守・改装|维护与改建
Forschung und Patente|Research and patents|Recherche et brevets|Ricerca e brevetti|Investigación y patentes|研究・特許|研究与专利
Wasser und Umwelt|Water and environment|Eau et environnement|Acqua e ambiente|Agua y medio ambiente|水道・環境|水务与环保
Weitere Werke|Other plants|Autres usines|Altri stabilimenti|Otras fábricas|他の工場|其他工厂
Zinsen und Gebühren|Interest and fees|Intérêts et frais|Interessi e spese|Intereses y comisiones|利息・手数料|利息与手续费
Strafen|Fines|Amendes|Sanzioni|Multas|罰金|罚款
Sonstiger Betrieb|Other operations|Autres frais courants|Altre spese correnti|Otros gastos operativos|その他の営業支出|其他经营支出
Investitionen|Investments|Investissements|Investimenti|Inversiones|設備投資|投资
Anlagenverkäufe|Asset sales|Cessions d’actifs|Vendite di beni|Venta de activos|資産売却|资产出售
Kreditaufnahme|Borrowing|Emprunts|Prestiti ricevuti|Préstamos recibidos|借入金|借款
Beteiligungen|Shareholdings|Participations|Partecipazioni|Participaciones|出資|股权投资
Eigenkapital|Equity|Fonds propres|Capitale proprio|Capital propio|自己資本|股本
Sonstige Zahlungen|Other payments|Autres paiements|Altri pagamenti|Otros pagos|その他の入出金|其他收支
Betriebsausgaben|Operating payments|Dépenses courantes|Spese operative|Gastos operativos|営業支出|经营支出
Betriebssaldo|Net operating cash|Solde d’exploitation|Saldo operativo|Saldo operativo|営業収支|经营净额
Kassenänderung|Change in cash|Variation de caisse|Variazione di cassa|Variación de caja|現金増減|现金变动
Noch keine Zahlungen in diesem Zeitraum.|No payments in this period yet.|Aucun paiement sur cette période.|Nessun pagamento nel periodo.|Aún no hay pagos en este período.|この期間の入出金はまだありません。|本期暂无收支。
Kassenbuch|Cash book|Livre de caisse|Libro cassa|Libro de caja|出納帳|现金日记账
Letzte Buchungen|Recent transactions|Dernières écritures|Ultime operazioni|Últimos movimientos|直近の取引|最近记录
Größter Abfluss|Largest outflow|Première dépense|Uscita maggiore|Mayor salida|最大の支出|最大支出
Weniger eingegangen|Drop in receipts|Baisse des recettes|Calo degli incassi|Caída de los cobros|入金減少|收入减少
Mehr ausgegeben|Extra spending|Hausse des dépenses|Spesa in più|Aumento del gasto|支出増加|支出增加
Offene Kundenrechnungen|Unpaid customer invoices|Factures clients en attente|Fatture da incassare|Facturas pendientes de cobro|未回収の売掛金|客户未付款
Was davon liegt noch im Lager?|How much of that is still in storage?|Quelle part dort encore en stock ?|Quanto ne rimane in magazzino?|¿Cuánto sigue en el almacén?|そのうち、倉庫に残っているのはどれだけ？|其中还有多少躺在仓库里？
Passt die Schicht zum Auftragsbuch?|Does the shift match the order book?|L’équipe est-elle adaptée aux commandes ?|Il turno è adeguato agli ordini?|¿Se ajusta el turno a los pedidos?|シフトは受注量に合っていますか？|排班和订单量匹配吗？
Wann kommt die nächste Zahlung?|When is the next payment due?|Quand arrive le prochain règlement ?|Quando arriva il prossimo pagamento?|¿Cuándo llega el próximo cobro?|次の入金はいつですか？|下一笔款什么时候到账？
Das Geld steckt im Werk. In der Kasse fehlt es trotzdem.|The money is at work in the factory. The till misses it.|L’argent travaille à l’usine. La caisse le réclame.|I soldi lavorano in fabbrica. Alla cassa mancano.|El dinero trabaja en la fábrica. La caja lo echa de menos.|お金は工場で働いています。金庫は寂しがっています。|钱在厂里上班。钱箱倒是很想它。
Lager ansehen|Check stock|Voir le stock|Vedi scorte|Ver existencias|在庫を見る|查看库存
`)

registerDialogHelp(`
cashSpan|Fasst alle Zahlungen nach Monat, Kalenderquartal oder Jahr zusammen. Laufende Zeiträume werden bis zum gleichen Tag verglichen.|Group payments by month, calendar quarter or year. Compare a period in progress up to the same day.|Regroupe les paiements par mois, trimestre civil ou année. La comparaison s’arrête au même jour.|Raggruppa i pagamenti per mese, trimestre o anno e confronta fino allo stesso giorno.|Agrupa los pagos por mes, trimestre natural o año y compara hasta el mismo día.|月、四半期、年ごとに入出金をまとめ、進行中の期間は同じ日までで比較します。|按月、自然季度或年汇总收支，未结束的周期只比较到同一天。
cashPage:back|Zeigt die Abrechnung davor.|Show the preceding statement.|Affiche le relevé précédent.|Mostra il rendiconto precedente.|Muestra el informe anterior.|前の明細に移ります。|查看上一期报表。
cashPage:next|Blättert zur folgenden Abrechnung.|Show the following statement.|Affiche le relevé suivant.|Mostra il rendiconto successivo.|Muestra el informe siguiente.|次の明細に移ります。|查看下一期报表。
cashPage:live|Springt zur laufenden Abrechnung und folgt dem Kalender.|Return to the current statement and follow the calendar.|Revient au relevé en cours et suit le calendrier.|Torna al periodo in corso e segui il calendario.|Vuelve al período actual y sigue el calendario.|現在の明細に戻り、暦に合わせて更新します。|回到本期报表，随日历自动更新。
`)
