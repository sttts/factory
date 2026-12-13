'use strict'

registerLocale(`
Wunschzettel|Wish list|Liste de souhaits|Lista dei desideri|Lista de deseos|欲しいものリスト|心愿单
Mein Wunsch|My goal|Mon souhait|Il mio desiderio|Mi deseo|私の目標|我的心愿
Nächstes Ziel automatisch|Pick the next goal for me|Choix automatique du prochain objectif|Scegli il prossimo obiettivo per me|Elegir automáticamente el próximo objetivo|次の目標を自動で選ぶ|自动选择下一个目标
Garderobe|Wardrobe|Garde-robe|Guardaroba|Vestuario|身だしなみ|衣饰
Nettovermögen|Net worth|Patrimoine net|Patrimonio netto|Patrimonio neto|純資産|净资产
Weitere Vermögenswerte|Other assets|Autres actifs|Altre attività|Otros activos|その他の資産|其他资产
Auch Vorräte und offene Rechnungen zählen. Ein Kredit erhöht Kasse und Schulden zugleich.|Stock and outstanding invoices count too. Borrowing increases both cash and debt.|Stocks et factures en attente comptent aussi. Un prêt augmente à la fois la trésorerie et la dette.|Contano anche le scorte e le fatture aperte. Un prestito aumenta sia la cassa sia i debiti.|También cuentan las existencias y las facturas pendientes. Un préstamo aumenta tanto la caja como la deuda.|在庫や未決済の請求書も含みます。借入金は現金と負債の両方を増やします。|库存和未结清的账款也计入净资产。贷款会同时增加现金和债务。
Es fehlen noch {0}|{0} to go|Il manque encore {0}|Mancano {0}|Faltan {0}|あと{0}|还差{0}
Erstmals erreicht|First reached|Première fois|Prima volta|Primera vez|初達成|首次达成
Schon früher erreicht|Reached before|Déjà atteint|Già raggiunto|Ya alcanzado|達成済み|曾经达成
Ziel erreicht|Goal reached|Objectif atteint|Obiettivo raggiunto|Objetivo logrado|目標達成|目标已达成
Vermögen erreicht|Net worth target reached|Patrimoine suffisant|Patrimonio sufficiente|Patrimonio suficiente|必要な純資産に到達|净资产已达标
Heute im Werk|At the works today|Aujourd’hui à l’usine|Oggi in fabbrica|Hoy en la fábrica|現在の工場|厂区现状
Im Werk ansehen|Show in factory|Voir à l’usine|Vedi in fabbrica|Ver en la fábrica|工場で見る|在厂区查看
Auf Geschäftsbesuch|Away on business|En déplacement|In trasferta|De viaje de negocios|出張中|出差中
Zur alten Ansicht|Return to previous view|Revenir à la vue précédente|Torna alla vista precedente|Volver a la vista anterior|元の視点に戻る|返回原视角
Die Belegschaft stiftet zum Monatswechsel höchstens ein Denkmal.|At month end, staff chip in for at most one monument.|À la fin du mois, les salariés offrent au plus un monument.|A fine mese i dipendenti offrono al massimo un monumento.|A fin de mes, la plantilla dona como máximo un monumento.|月末に従業員が寄贈する記念碑は一つまでです。|每逢月底，员工最多捐建一座纪念碑。
Nächste Sammlung|Next collection|Prochaine collecte|Prossima colletta|Próxima colecta|次の募金|下次集资
Kein Streik|No strike|Pas de grève|Nessuno sciopero|Sin huelga|ストライキなし|没有罢工
Den Schlüssel habe ich schon mal zeichnen lassen.|I’ve had the key drawn up. It’s a start.|J’ai déjà fait dessiner la clé.|Intanto ho fatto disegnare la chiave.|De momento he encargado el dibujo de la llave.|ひとまず鍵の絵だけは描いてもらいました。|我先让人把钥匙画好了。
Der Druck war günstiger als das Original.|The print cost less than the original.|L’impression a coûté moins cher que l’original.|La stampa costava meno dell’originale.|La impresión salía más barata que el original.|印刷するほうが本物より安上がりでした。|印出来比买真的便宜。
`)

registerDialogHelp(`
wealthPick:book|Öffnet oder schließt die Wunschliste und die Vermögensrechnung.|Open or close your wish list and net worth breakdown.|Ouvre ou ferme la liste de souhaits et le détail du patrimoine.|Apri o chiudi la lista dei desideri e il calcolo del patrimonio.|Abre o cierra la lista de deseos y el desglose del patrimonio.|欲しいものリストと純資産の内訳を開閉します。|打开或关闭心愿单和净资产明细。
wealthPick:car wealthPick:house wealthPick:office wealthPick:suit wealthPick:fence wealthPick:gift|Zeigt die Wünsche dieser Rubrik mit den nötigen Vermögenswerten.|See the goals in this section and the net worth each needs.|Affiche les souhaits de cette rubrique et le patrimoine nécessaire.|Mostra i desideri di questa categoria e il patrimonio richiesto.|Muestra los deseos de esta categoría y el patrimonio necesario.|この分類の目標と必要な純資産を表示します。|查看这类心愿和各自所需的净资产。
wealthPick|Merkt das Ziel für diese Firma. Der Aufstieg geschieht automatisch und kostet nichts extra.|Remember the goal for this company. Upgrades happen automatically at no extra cost.|Mémorise l’objectif de cette entreprise. Les améliorations sont automatiques et gratuites.|Salva l’obiettivo per questa azienda. Le migliorie sono automatiche e senza costi aggiuntivi.|Guarda el objetivo para esta empresa. Las mejoras son automáticas y sin coste adicional.|この会社の目標を記録します。ランクアップは自動で、追加料金はかかりません。|为这家公司记住目标。升级自动进行，无需额外付费。
wealthShow|Zeigt den heutigen Standort und merkt die bisherige Ansicht.|See the current location and remember this view.|Montre l’emplacement actuel et mémorise la vue précédente.|Mostra il luogo attuale e conserva questa vista.|Muestra la ubicación actual y guarda esta vista.|現在の場所を表示し、元の視点を記録します。|查看当前位置并记住原视角。
wealthReturn|Stellt Kartenausschnitt und Zoom vor dem Besuch wieder her.|Restore the map position and zoom from before your visit.|Rétablit la position et le zoom d’avant la visite.|Ripristina posizione e zoom precedenti alla visita.|Recupera la posición y el zoom anteriores a la visita.|見に行く前の位置と倍率に戻します。|恢复参观前的地图位置和缩放比例。
`)
