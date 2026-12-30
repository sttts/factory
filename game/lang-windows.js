'use strict'

registerLocale(`
Alle Maschinen|All machines|Toutes les machines|Tutte le macchine|Todas las máquinas|全機械|所有机器
Beide Wege|Both routes|Les deux trajets|Entrambi i percorsi|Ambos trayectos|両方の経路|两种路线
Neue Wege automatisch übernehmen|Automatically include new routes|Inclure automatiquement les nouveaux trajets|Includi automaticamente i nuovi percorsi|Incluir automáticamente las rutas nuevas|新しい経路も自動で担当|自动接手新路线
Je Linie mindestens einen Weg auswählen|Select at least one route per line|Sélectionnez au moins un trajet par ligne|Seleziona almeno un percorso per linea|Elige al menos una ruta por línea|ラインごとに経路を1つ以上選択|每条产线至少选择一条路线
Fertigungsstation|Production station|Poste de production|Postazione di produzione|Puesto de producción|製造工程|生产工位
Packtische|Packing tables|Tables d’emballage|Banchi di imballaggio|Mesas de embalaje|梱包台|包装台
Vor der Maschine|Machine input|Entrée machine|Ingresso macchina|Entrada de máquina|機械の入口|机器入口
Hinter der Maschine|Machine output|Sortie machine|Uscita macchina|Salida de máquina|機械の出口|机器出口
Material bringen und Teile abholen|Deliver materials and pick up parts|Apporter les matières et récupérer les pièces|Porta materiali e ritira i pezzi|Llevar material y recoger piezas|材料を届けて部品を回収|运送材料并回收零件
Material zur Maschine bringen|Deliver materials to the machine|Apporter les matières à la machine|Porta materiali alla macchina|Llevar material a la máquina|機械に材料を届ける|将材料送到机器
Teile von der Maschine abholen|Pick up parts from the machine|Récupérer les pièces à la machine|Ritira i pezzi dalla macchina|Recoger piezas de la máquina|機械から部品を回収|从机器回收零件
Beide Pressen teilen sich den Transport.|Both presses share the same cart route.|Les deux presses partagent le même trajet.|Le due presse condividono il percorso del carrello.|Las dos prensas comparten el trayecto del carro.|2台のプレスは台車の経路を共有します。|两台冲压机共用同一条推车路线。
Erlernter Beruf|Original trade|Métier appris|Mestiere di formazione|Oficio aprendido|専門職種|原专业
Aktueller Einsatz|Current role|Poste actuel|Mansione attuale|Puesto actual|現在の担当|当前岗位
Praxis im Einsatz|Time in this assignment|Expérience à ce poste|Tempo in questa mansione|Experiencia en esta tarea|担当期間|在岗经验
Lehrgang {0}|Training in {0}|Formation en {0}|Corso di {0}|Curso de {0}|{0}の研修|{0}培训
1 Monat abwesend|Away for 1 month|1 mois d’absence|Assente per 1 mese|1 mes de ausencia|1か月不在|离岗 1 个月
Versetzung|Reassignment|Mutation|Trasferimento|Cambio de puesto|配置転換|调岗
Versetzung bisher|Reassignment to date|Mutation, cumul|Totale cambio|Cambio acumulado|異動の累計|调岗累计
Versetzung bisher −{0}|Reassignment to date −{0}|Mutation, cumul −{0}|Totale cambio −{0}|Cambio acumulado −{0}|異動の累計 −{0}|调岗累计 −{0}
Noch +{0} Pkt.|+{0} pts left|Encore +{0} pts|Ancora +{0} pt|Faltan +{0} pts|残り +{0} 点|还差 +{0} 点
Kündigung droht. Zurück in die {0}!|About to resign. Move back to {0}!|Démission imminente. Retour au poste de {0} !|Rischio di dimissioni. Riporta la persona in {0}!|Renuncia inminente. ¡Vuelve a asignar a {0}!|退職の恐れあり。{0}に戻してください！|即将辞职，请调回{0}！
Laborausbildung erforderlich.|Lab training required.|Formation en laboratoire requise.|Serve una formazione di laboratorio.|Se requiere formación de laboratorio.|研究職の資格が必要です。|需要实验室专业资质。
Ausbildung in Instandhaltung erforderlich.|Maintenance training required.|Formation en maintenance requise.|Serve una qualifica in manutenzione.|Se requiere formación en mantenimiento.|保全の資格が必要です。|需要维修专业资质。
Maschinenkenntnisse aus Fertigung oder Instandhaltung erforderlich.|Only production and maintenance staff are trained to run machines.|Seuls les métiers de production et de maintenance permettent de conduire les machines.|Solo chi ha una qualifica in produzione o manutenzione può usare le macchine.|Solo el personal formado en producción o mantenimiento puede manejar máquinas.|機械の操作には製造または保全の資格が必要です。|操作机器需要生产或维修专业资质。
Der Versetzungsmalus sinkt um bis zu 20 Punkte pro Monat.|The reassignment penalty falls by up to 20 points per month.|La pénalité de mutation diminue de 20 points maximum par mois.|La penalità del cambio di mansione cala fino a 20 punti al mese.|La penalización por traslado baja hasta 20 puntos al mes.|異動による士気の低下が月に最大20ポイント回復します。|调岗造成的士气损失每月最多恢复 20 点。
Kein Stimmungsverlust.|No morale loss.|Aucune baisse de moral.|Nessun calo del morale.|Sin pérdida de ánimo.|士気は下がりません。|不损失士气。
Mein Zeugnis gehört an die Wand. Ich gehöre an meinen alten Arbeitsplatz.|My certificate belongs on the wall. I belong at my old post.|Mon diplôme a sa place au mur. Moi, à mon ancien poste.|Il mio diploma sta bene al muro. Io stavo bene al mio vecchio posto.|Mi título va en la pared. Yo, en mi antiguo puesto.|資格証は壁に、私は元の持ち場に戻してください。|证书该挂回墙上，我该回原岗位。
Ich habe meine Kündigung schon getippt. Noch fehlt die Unterschrift.|I’ve typed my resignation. All it needs is a signature.|Ma lettre de démission est tapée. Il y manque encore la signature.|Ho già scritto le dimissioni. Manca solo la firma.|Ya he escrito mi renuncia. Solo falta la firma.|辞表はもう打ちました。あとは署名だけです。|辞职信已经打好了，就差签字了。
Sie wollten mich vielseitig einsetzen. Jetzt bewerbe ich mich vielseitig.|You wanted me to try different jobs. I’ve applied for quite a few.|Vous vouliez que je sois polyvalent. Mes candidatures le sont aussi.|Voleva che provassi più mestieri. Ho già mandato parecchie candidature.|Quería que probara varios puestos. Ya he enviado bastantes solicitudes.|いろんな仕事をしろとおっしゃるので、いろんな会社に応募しました。|您让我多试几个岗位，我就多投了几份简历。
Ohne Vorstufe|No prior step|Sans étape préalable|Nessuna fase precedente|Sin etapa previa|前工程なし|无需前道工序
Kein Abnehmer im Werk|No user in this plant|Aucun débouché dans l’usine|Nessun utilizzo in fabbrica|Sin uso en esta fábrica|工場内に供給先なし|厂内无下游工序
Störung|Fault|Panne|Guasto|Fallo|異常|故障
Die Maschine verlässt das Werk. Fertige Teile bleiben im Lager.|The machine leaves the factory. Finished parts stay in stock.|La machine quitte l’usine. Les pièces finies restent en stock.|La macchina lascia la fabbrica. I pezzi finiti restano in magazzino.|La máquina sale de la fábrica. Las piezas terminadas se quedan en el almacén.|機械は工場から撤去されます。完成した部品は倉庫に残ります。|机器将移出工厂，已生产的零件仍留在仓库。
{0} × {1} verkaufen|Sell {0} × {1}|Vendre {0} × {1}|Vendi {0} × {1}|Vender {0} × {1}|{1} × {0} を売却|出售 {0} × {1}
{0} verkaufen|Sell {0}|Vendre {0}|Vendi {0}|Vender {0}|{0}を売却|出售{0}
{0} wirklich verkaufen?|Really sell {0}?|Vendre vraiment {0} ?|Vendere davvero {0}?|¿Vender {0} de verdad?|{0}を売却しますか？|确定出售{0}吗？
Die Produktionslinie wird getrennt.|This disconnects the production line.|La ligne de production sera dissociée.|La linea di produzione verrà scollegata.|Se desconectará la línea de producción.|生産ラインの接続が解除されます。|这将断开生产线。
Verkauf oder Weiterverarbeitung schafft Platz.|Sell the parts or process them to free up space.|Vendez ou transformez les pièces pour libérer de la place.|Vendi o lavora i pezzi per fare spazio.|Vende o procesa las piezas para hacer sitio.|部品を売却するか次の工程で使うと空きができます。|出售或加工零件以腾出空间。
Für {0} wird dieses Teil nicht benötigt.|{0} do not use this part.|La fabrication de {0} ne nécessite pas cette pièce.|Questo pezzo non serve per produrre {0}.|Esta pieza no se usa para fabricar {0}.|{0}の生産にこの部品は不要です。|生产{0}用不到这个零件。
Stelle ausschreiben|Advertise job|Publier une offre|Pubblica annuncio|Publicar vacante|求人を出す|发布招聘
Stelle ausgeschrieben|Job advertised|Offre publiée|Annuncio pubblicato|Vacante publicada|求人掲載中|招聘已发布
Bewerbung ansehen|View application|Voir la candidature|Vedi candidatura|Ver candidatura|応募書類を見る|查看申请
Initiativbewerbungen|Unsolicited applications|Candidatures spontanées|Candidature spontanee|Candidaturas espontáneas|自由応募|自荐申请
Neue Bewerbung|New application|Nouvelle candidature|Nuova candidatura|Nueva candidatura|新しい応募|新申请
Bewerbung|Application|Candidature|Candidatura|Solicitud|応募|申请
{0} neue Initiativbewerbungen|{0} new unsolicited applications|{0} candidatures spontanées|{0} nuove candidature spontanee|{0} candidaturas espontáneas|新しい自由応募{0}件|{0}份新自荐申请
Öffnen|Open|Ouvrir|Apri|Abrir|開く|打开
Stellenangebote|Job openings|Offres d’emploi|Offerte di lavoro|Ofertas de empleo|求人情報|招聘启事
Auf deine Ausschreibung|In reply to your ad|En réponse à ton annonce|In risposta al tuo annuncio|En respuesta a tu oferta|求人への応募|应聘你的职位
Antwortfrist|Reply deadline|Délai de réponse|Tempo per rispondere|Plazo de respuesta|回答期限|答复期限
Bewerbung zurückgezogen.|Application withdrawn.|Candidature retirée.|Candidatura ritirata.|Solicitud retirada.|応募は取り下げられました。|申请已撤回。
Zurück|Back|Retour|Indietro|Volver|戻る|返回
Materialfluss|Material flow|Flux de matières|Flusso dei materiali|Flujo de materiales|資材の流れ|物料流向
Stammwerk|Main plant|Usine principale|Stabilimento principale|Fábrica principal|本工場|总厂
Betriebsstatistik|Factory stats|Statistiques de l’usine|Statistiche di fabbrica|Estadísticas de fábrica|操業統計|经营统计
Maschine verkaufen|Sell machine|Vendre la machine|Vendi macchina|Vender máquina|機械を売却|出售机器
Zahlungskalender|Payment calendar|Échéancier|Scadenziario|Calendario de pagos|入出金予定|收支日历
Kalkulation|Cost estimate|Devis|Preventivo|Presupuesto|原価見積もり|成本估算
Auftragsbuch|Order book|Carnet de commandes|Registro ordini|Libro de pedidos|受注台帳|订单簿
Firmenkasse|Company funds|Caisse de l’entreprise|Cassa aziendale|Caja de la empresa|会社の金庫|公司账房
Zurück im Werk|Back at the factory|Retour à l’usine|Di nuovo in fabbrica|De vuelta en la fábrica|工場へおかえり|重返工厂
Bodenpresse|Base press|Presse à fonds|Pressa per fondi|Prensa de fondos|底板プレス機|罐底冲床
Deckelpresse|Lid press|Presse à couvercles|Pressa per coperchi|Prensa de tapas|ふたプレス機|罐盖冲床
Personalakte|Staff file|Dossier du personnel|Scheda personale|Ficha de personal|人事記録|人事档案
Transportwagen|Handcart|Chariot|Carrello|Carretilla|運搬台車|手推车
Morgenausgabe|Morning edition|Édition du matin|Edizione del mattino|Edición de la mañana|朝刊|早报
Factory · Bedienung|Factory · Controls|Factory · Commandes|Factory · Comandi|Factory · Controles|Factory · 操作方法|Factory · 操作指南
Einkauf und Absatz|Purchasing & sales|Achats et ventes|Acquisti e vendite|Compras y ventas|仕入れと販売|采购与销售
Hausbank Blechstadt|Bank of Blechstadt|Banque de Blechstadt|Banca di Blechstadt|Banco de Blechstadt|ブレヒシュタット銀行|布莱希施塔特银行
Steuererklärung|Tax return|Déclaration fiscale|Dichiarazione dei redditi|Declaración fiscal|税務申告|纳税申报
Betriebsprüfung|Inspection|Contrôle de l’usine|Ispezione|Inspección|工場検査|工厂检查
Eigenschaften|Properties|Propriétés|Proprietà|Propiedades|詳細|属性
Spielmenü|Game menu|Menu|Menù|Menú|メニュー|游戏菜单
Spielstände|Saved games|Parties sauvegardées|Partite salvate|Partidas guardadas|セーブデータ|游戏存档
Gerade eben|Just now|À l’instant|Adesso|Ahora mismo|たった今|刚刚
Älterer Spielstand|Older save|Ancienne sauvegarde|Vecchio salvataggio|Partida anterior|以前のセーブ|旧存档
Die bisherige Firma bleibt unter Spielstände erhalten.|Your current company stays in Saved games.|Ton entreprise reste dans les parties sauvegardées.|La tua azienda rimane nelle partite salvate.|Tu empresa se conserva en las partidas guardadas.|今の会社はセーブデータに残ります。|当前公司会保留在游戏存档中。
Neue Firma|New company|Nouvelle société|Nuova impresa|Nueva empresa|新会社を設立|新建公司
Insolvenz|Bankruptcy|Faillite|Fallimento|Quiebra|倒産|破产
INSOLVENT|BANKRUPT|FAILLITE|FALLIMENTO|QUIEBRA|倒産|破产
ABBERUFEN|DISMISSED|RÉVOCATION|REVOCA|DESTITUCIÓN|解任|罢免
Das Feld vor der Bürotreppe freihalten.|Clear the tile at the foot of the office stairs.|Libérez la case au pied de l’escalier des bureaux.|Libera la casella ai piedi della scala degli uffici.|Despeja la casilla al pie de la escalera de la oficina.|事務所の階段の下を1マス空けてください。|请空出办公室楼梯口的一格。
Einen Weg vom Hallengang zur Bürotreppe öffnen.|Open a path from the shop aisle to the office stairs.|Dégagez le passage entre l’allée de l’atelier et l’escalier des bureaux.|Apri un passaggio dal corridoio del reparto alla scala degli uffici.|Abre un paso desde el pasillo de la nave hasta la escalera de la oficina.|工場の通路から事務所の階段へ通れるようにしてください。|请打通车间过道到办公室楼梯的通路。
Erst die Treppe räumen lassen. Nach dem Besuch umbauen.|Wait for the visit to end before moving the stairs.|Attendez la fin de la visite avant de déplacer l’escalier.|Aspetta la fine della visita prima di spostare la scala.|Espera a que termine la visita antes de mover la escalera.|訪問が終わってから階段を移設してください。|请等会面结束后再移动楼梯。
Direktion|Boss’s office|Direction|Direzione|Dirección|社長室|老板办公室
Chronik|Company log|Chronique|Cronaca|Historial|社史|大事记
Betriebsansichten|Factory views|Vues de l’usine|Viste di fabbrica|Vistas de fábrica|工場の表示切替|工厂视图
Produkte|Products|Produits|Prodotti|Productos|製品|产品
Grundstücke|Plots|Terrains|Lotti|Parcelas|用地|地块
Arbeitsbedingungen|Working conditions|Conditions de travail|Condizioni di lavoro|Condiciones laborales|労働条件|工作条件
Der Auftrag wartet auf eine Ersatzmaschine.|The order needs a replacement machine.|La commande attend une machine de remplacement.|L’ordine attende una macchina sostitutiva.|El pedido espera una máquina de repuesto.|代わりの機械が届くまで受注分の生産は中断中。|订单停工了，就等替换设备。
Neue Presse|New press|Nouvelle presse|Nuova pressa|Prensa nueva|新品のプレス機|新冲床
Zustand|Condition|État|Stato|Estado|状態|设备状况
Auslastung|Utilization|Taux d’utilisation|Utilizzo|Uso|稼働率|利用率
Ausgabe|Output|Sortie|Uscita|Salida|排出口|出料口
Bedienung|Operator|Opérateur|Addetto|Operario|担当者|操作员
Unbesetzt|Vacant|Poste vacant|Posto vacante|Vacante|空席|缺人
Vorfertigung|Components|Préfabrication|Semilavorati|Componentes|部品製造|零件预制
{0} Zukauf je Stück|Buy in at {0} each|Achat à {0} l’unité|Acquisto a {0} al pezzo|Compra a {0} por unidad|外注単価 {0}|外购单价 {0}
Zur Belegschaft|View staff|Voir le personnel|Vai al personale|Ver plantilla|従業員を見る|查看员工
Der Transport|The cart|Le chariot|Il carrello|La carretilla|台車|手推车
{0} kommt nicht durch die Tür.|{0} can’t get through the door.|{0} ne passe pas la porte.|{0} non riesce a passare dalla porta.|{0} no puede pasar por la puerta.|{0}が出入口を通れません。|{0}过不了门。
Zum Einkauf|Buy supplies|Aux achats|Vai agli acquisti|Ir a compras|仕入れへ|前往采购
Wartung|Maintenance|Entretien|Manutenzione|Mantenimiento|整備|维护
mehr Verschleiß|more wear|usure accrue|più usura|más desgaste|摩耗が加速|磨损加快
Automatik|Automatic|Auto|Automatico|Automático|自動|自动
Wagen zeigen|Show cart|Voir le chariot|Mostra carrello|Ver carretilla|台車を表示|查看手推车
Automatisch warten unter|Auto-service below|Entretien auto sous|Manutenzione auto sotto|Revisar por debajo de|自動整備の基準値|低于此值自动维护
Verkauf prüfen|Review sale|Étudier la vente|Valuta vendita|Revisar venta|売却を検討|查看出售条件
Die ausgefallenen Raten kosten Sie Punkte. Jede Sondertilgung senkt Ihre Zinslast.|Missed payments cost you points. Every extra payment saves you interest.|Les impayés vous coûtent des points. Chaque remboursement anticipé réduit vos intérêts.|Le rate saltate le costano punti. Ogni rimborso extra riduce gli interessi.|Los impagos le restan puntos. Cada pago extra le ahorra intereses.|返済が滞ると信用が落ちますよ。繰り上げ返済で利息を減らせます。|逾期还款会扣信用分。多还一笔本金，就少付一笔利息。
Erst die Löhne sichern. Dann reden wir über den goldenen Wasserhahn.|Payroll first. Then we can talk about that gold tap.|Payez d’abord les salaires. On reparlera du robinet en or.|Prima gli stipendi. Poi parliamo del rubinetto d’oro.|Primero las nóminas. Luego hablamos del grifo de oro.|まずは給料の確保です。純金の蛇口の話はそれから。|先把工资备齐，再谈您那只金水龙头。
Für Zinsen bekommen Sie von uns jeden Monat eine Quittung. Für Vertrauen leider keinen Rabatt.|You get a receipt for interest every month. Trust, alas, earns no discount.|Pour les intérêts, un reçu chaque mois. Pour la confiance, hélas, pas de remise.|Per gli interessi le diamo una ricevuta al mese. Per la fiducia, ahimè, nessuno sconto.|Por los intereses le damos un recibo al mes. Por la confianza, ni un descuento.|利息の領収書は毎月お出しします。信用割引はあいにくございません。|利息我们每月开收据。至于信任，抱歉，不能打折。
Die Kasse ist gut gefüllt. Ich nehme Ihnen gern ein wenig von der Sorge ab.|Your coffers look heavy. Do let me lighten the load.|Votre caisse déborde. Je peux vous soulager d’un peu de ce poids.|Vedo che la cassa è pesante. Se vuole, gliela alleggerisco.|La caja pesa bastante. Permítame aligerarle la carga.|金庫がずいぶん重そうですな。少し軽くして差し上げましょう。|您的金库沉甸甸的。我很乐意替您减轻负担。
Bankdirektor Zinsfuß|Mr. Rate, bank manager|M. Dutaux, directeur|Direttore Tassi|Director Interés|リソク支店長|金利行长
Bonität|Credit rating|Solvabilité|Affidabilità|Solvencia|信用度|信用评分
Marktzins + Aufschlag|Market rate + premium|Taux du marché + marge|Tasso di mercato + margine|Tipo de mercado + margen|市場金利＋上乗せ|市场利率＋加点
{0} % + {1} Punkte|{0}% + {1} points|{0} % + {1} points|{0}% + {1} punti|{0} % + {1} puntos|{0}%＋{1}ポイント|{0}%＋{1}个百分点
Neuer Jahreszins|New annual rate|Nouveau taux annuel|Nuovo tasso annuo|Nuevo interés anual|新しい年利|新年利率
Restschuld|Balance owed|Capital restant dû|Debito residuo|Deuda pendiente|借入残高|剩余本金
Festzins|Fixed rate|Taux fixe|Tasso fisso|Tipo fijo|固定金利|固定利率
Variabler Zins|Variable rate|Taux variable|Tasso variabile|Tipo variable|変動金利|浮动利率
Rate im {0}|Payment in {0}|Échéance de {0}|Rata di {0}|Cuota de {0}|{0}の返済額|{0}应还
Davon Zinsen|Of which interest|Dont intérêts|Di cui interessi|De ello, intereses|うち利息|其中利息
Ausgefallene Raten|Missed payments|Échéances impayées|Rate saltate|Cuotas impagadas|滞納回数|逾期期数
Nächste Anpassung im {0}. Die Rate ist bis dahin eine Schätzung.|Next rate review in {0}. Payments are estimates until then.|Révision en {0}. D’ici là, la mensualité est estimée.|Prossima revisione a {0}. Fino ad allora la rata è una stima.|Próxima revisión en {0}. Hasta entonces la cuota es estimada.|次の金利改定は{0}。それまでは概算です。|下次调息在{0}，此前月供为估算值。
Tilgen|Repay|Rembourser|Rimborsa|Amortizar|返済|还本
Umschulden|Refinance|Renégocier|Rifinanzia|Refinanciar|借り換え|转贷
Dein Festkredit läuft bereits zu gleichen oder besseren Konditionen.|Your fixed loan already has the same or better terms.|Ton prêt fixe est déjà aussi avantageux ou meilleur.|Il tuo prestito a tasso fisso ha già condizioni uguali o migliori.|Tu crédito fijo ya tiene condiciones iguales o mejores.|今の固定金利の条件は同等か、それ以上に有利です。|当前固定利率贷款的条件相同或更好。
Nächste Rate|Next payment|Prochaine échéance|Prossima rata|Próxima cuota|次回返済額|下期还款
Restzinsen|Interest left|Intérêts restants|Interessi residui|Intereses pendientes|残りの利息|剩余利息
Gebühr jetzt|Fee today|Frais immédiats|Spese immediate|Comisión hoy|即時手数料|即时手续费
Insgesamt fällig|Total due|Total à payer|Totale dovuto|Total a pagar|支払総額|应付总额
Schätzung bei gleichbleibenden Zinsen.|Estimate at unchanged rates.|Estimation à taux constants.|Stima a tassi invariati.|Estimación con tipos constantes.|金利が変わらない場合の試算です。|按利率不变估算。
Änderung der nächsten Rate|Next payment change|Écart sur la prochaine échéance|Differenza sulla prossima rata|Cambio en la próxima cuota|次回返済額の差|下期还款差额
Kostenunterschied insgesamt|Total cost difference|Écart de coût total|Differenza di costo totale|Diferencia de coste total|総費用の差|总费用差额
{0} % fest|{0}% fixed|{0} % fixe|{0}% fisso|{0} % fijo|固定{0}%|固定{0}%
Neuer Tilgungsplan über bis zu 36 Monate. Die Gebühr kann die Bonität verändern.|New repayment plan of up to 36 months. The fee may affect your credit rating.|Nouvel échéancier sur 36 mois maximum. Les frais peuvent modifier votre solvabilité.|Nuovo piano fino a 36 mesi. La commissione può incidere sulla solvibilità.|Nuevo plan de hasta 36 meses. La comisión puede afectar a tu solvencia.|最長36か月の新しい返済計画です。手数料で信用度が変わる場合があります。|新还款计划最长36个月。手续费可能影响信用评分。
Nach Fixkosten und Löhnen|After bills and payroll|Après frais fixes et salaires|Dopo spese fisse e salari|Tras gastos fijos y nóminas|固定費・給与支払後|扣除固定开销和工资后
Kasse danach|Cash left|Caisse après opération|Cassa residua|Saldo resultante|取引後の現金|交易后现金
Automatische Erklärung|Automatic tax return|Déclaration automatique|Dichiarazione automatica|Declaración automática|自動申告|自动申报
Nächste Abbuchung|Next debit|Prochain prélèvement|Prossimo addebito|Próximo cargo|次の引き落とし|下次扣款
Verfügbarer Kreditrahmen|Available credit|Crédit disponible|Credito disponibile|Crédito disponible|融資可能額|可用额度
Bis zu 36 Monate. Festzins bleibt gleich, variabler Zins ändert sich vierteljährlich.|Up to 36 months. A fixed rate stays put. A variable rate changes quarterly.|Jusqu’à 36 mois. Le taux fixe reste stable, le taux variable est révisé chaque trimestre.|Fino a 36 mesi. Il tasso fisso resta invariato, quello variabile cambia ogni trimestre.|Hasta 36 meses. El tipo fijo se mantiene y el variable se revisa cada trimestre.|最長36か月。固定金利は一定、変動金利は3か月ごとに変わります。|最长36个月。固定利率不变，浮动利率每季度调整。
Erste Rate {0}|First payment {0}|1ʳᵉ échéance {0}|Prima rata {0}|Primera cuota {0}|初回返済 {0}|首期 {0}
Gesamtzins {0}|Total interest {0}|Intérêts totaux {0}|Interessi totali {0}|Interés total {0}|利息総額 {0}|总利息 {0}
Fest|Fixed|Fixe|Fisso|Fijo|固定|固定
Variabel|Variable|Variable|Variabile|Variable|変動|浮动
Erste Rate im {0}. Alle Beispiele bei gleichbleibendem Zinssatz.|First payment in {0}. Examples assume an unchanged rate.|Première échéance en {0}. Les exemples supposent un taux constant.|Prima rata a {0}. Gli esempi presuppongono un tasso invariato.|Primera cuota en {0}. Los ejemplos suponen un tipo constante.|初回返済は{0}。試算では金利を一定としています。|首期还款在{0}。示例均按利率不变计算。
Rücklagen stärken die Bonität. Schulden und verpasste Raten erhöhen den Aufschlag.|Reserves improve your credit rating. Debt and missed payments raise the premium.|Les réserves améliorent votre solvabilité. Dettes et impayés augmentent la marge.|Le riserve migliorano l’affidabilità. Debiti e rate saltate aumentano il margine.|Las reservas mejoran tu solvencia. Las deudas y los impagos aumentan el margen.|蓄えが増えると信用度が上がります。借金や滞納で上乗せ金利が増えます。|储备金能提高信用评分，债务和逾期会增加利率加点。
Statistik|Statistics|Statistiques|Statistiche|Estadísticas|統計|统计
Firmenregister|Company register|Registre des entreprises|Registro delle imprese|Registro mercantil|会社登記簿|企业登记簿
Firmengründung|Found a company|Créer une entreprise|Fonda un’impresa|Fundar una empresa|会社設立|创办公司
Namen ändern|Change names|Modifier les noms|Modifica i nomi|Cambiar nombres|名前の変更|修改名称
Namen eintragen|Enter names|Saisir les noms|Inserisci i nomi|Introducir nombres|名前の登録|登记名称
Dein Name|Your name|Ton nom|Il tuo nome|Tu nombre|あなたの名前|你的姓名
Firmenname|Company name|Nom de l’entreprise|Nome dell’impresa|Nombre de la empresa|会社名|公司名称
z. B. {0}|e.g. {0}|p. ex. {0}|es. {0}|p. ej. {0}|例：{0}|例如：{0}
Bitte gib deinen Namen ein.|Enter your name.|Indique ton nom.|Inserisci il tuo nome.|Escribe tu nombre.|あなたの名前を入力してください。|请输入你的姓名。
Bitte gib einen Firmennamen ein.|Enter a company name.|Indique un nom d’entreprise.|Inserisci il nome dell’impresa.|Escribe el nombre de la empresa.|会社名を入力してください。|请输入公司名称。
Firma gründen|Start company|Créer l’entreprise|Crea l’impresa|Crear empresa|会社を設立|成立公司
Beide Namen kannst du später in der Direktion ändern.|You can change both names later in the boss’s office.|Tu pourras changer les deux noms plus tard dans le bureau de la direction.|Puoi cambiare entrambi i nomi in seguito in direzione.|Puedes cambiar los dos nombres más tarde en la dirección.|どちらの名前も後から社長室で変更できます。|以后可以在老板办公室修改这两个名称。
Die bisherigen Zeitungsausgaben behalten die alten Namen.|Past newspaper issues keep the original names.|Les anciens numéros du journal conservent les noms d’origine.|I vecchi numeri del giornale mantengono i nomi originali.|Los números anteriores del periódico conservan los nombres originales.|過去の新聞には当時の名前が残ります。|往期报纸保留原来的名称。
Bitte beide Namen ausfüllen. Spitze Klammern sind nicht erlaubt.|Enter both names. Angle brackets are not allowed.|Renseigne les deux noms sans chevrons.|Inserisci entrambi i nomi senza parentesi angolari.|Introduce ambos nombres sin corchetes angulares.|両方の名前を入力してください。山かっこは使えません。|请填写两个名称，不可使用尖括号。
`)

registerLocale(`
Der erste Monatsabschluss erscheint im {0}.|Your first monthly report arrives in {0}.|Le premier bilan mensuel paraîtra en {0}.|Il primo bilancio mensile arriverà a {0}.|El primer informe mensual llegará en {0}.|最初の月次報告は{0}に届きます。|首份月报将在{0}出炉。
Zur Kasse|View funds|Voir la caisse|Vai alla cassa|Ver caja|金庫へ|查看账房
Keine Produktion|No production|Aucune production|Nessuna produzione|Sin producción|生産なし|未生产
Monatsabschlüsse|Monthly reports|Bilans mensuels|Bilanci mensili|Informes mensuales|月次決算|月度结算
Gewinn vor Steuern|Pre-tax profit|Bénéfice avant impôt|Utile ante imposte|Beneficio antes de impuestos|税引前利益|税前利润
Ausgaben je Stück|Cost per unit|Coût unitaire|Costo unitario|Coste unitario|製品1個あたりの費用|单位成本
Stück je Beschäftigten|Units per worker|Pièces par salarié|Pezzi per addetto|Unidades por empleado|従業員1人あたり生産数|人均产量
Stillstand der Hauptlinie|Main line downtime|Arrêt de la ligne principale|Fermo linea principale|Paro de la línea principal|主ライン停止時間|主线停机时间
Zuletzt verpackt|Last packed|Dernier lot emballé|Ultimo imballaggio|Último lote envasado|直近の梱包数|上月包装量
1 Stück|1 unit|1 pièce|1 pezzo|1 unidad|1個|1 件
{0} Stück|{0} units|{0} pièces|{0} pezzi|{0} unidades|{0}個|{0} 件
Verbuchte Einnahmen minus Ausgaben. Stückkosten beziehen sich auf die im Monat verpackte Menge. Vorkäufe und spätere Zahlungen verschieben das Ergebnis.|Profit is recorded income less expenses. Unit costs use the number packed that month. Advance purchases and late payments shift the result.|Le bénéfice correspond aux recettes comptabilisées moins les dépenses. Le coût unitaire dépend du volume emballé ce mois-ci. Achats anticipés et paiements différés décalent le résultat.|Entrate registrate meno uscite. Il costo unitario dipende dai pezzi imballati nel mese. Acquisti anticipati e pagamenti differiti spostano il risultato.|Ingresos registrados menos gastos. El coste unitario se calcula sobre las unidades envasadas ese mes. Las compras anticipadas y los pagos diferidos alteran el resultado.|帳簿上の収入から支出を引いた額です。単位原価はその月の梱包数から計算します。先行購入や後払いで月ごとの利益が変わります。|利润为入账收入减去支出。单位成本按当月包装量计算，提前采购和延期付款会影响各月结果。
Stillstand zählt pro Sekunde einmal, wenn eine benötigte Presse wartet, ausfällt oder gewartet wird.|Downtime counts once per second while any required press is waiting, broken or being serviced.|Chaque seconde où au moins une presse nécessaire attend, tombe en panne ou passe en entretien ne compte qu’une fois.|Ogni secondo in cui una o più presse necessarie sono in attesa, guaste o in manutenzione si conta una volta sola.|Cada segundo con alguna prensa necesaria en espera, averiada o en revisión cuenta una sola vez.|必要なプレス機が待機中、故障中、整備中の時間を計上します。同時に複数台が止まっても重複しません。|只要有需要使用的冲床在等待、故障或维护，便计入停机时间。多台同时停机也只计一次。
Der Preisverlauf erscheint im nächsten Monat.|Price history starts next month.|L’historique des prix sera disponible le mois prochain.|Lo storico prezzi sarà disponibile il mese prossimo.|El historial de precios aparecerá el mes que viene.|価格の推移は来月から表示されます。|下月起可查看价格走势。
Absatzpreis und Materialpreis im Monatsvergleich|Monthly selling and material prices|Prix de vente et des matières par mois|Prezzi mensili di vendita e dei materiali|Precios mensuales de venta y material|販売価格と材料価格の月別比較|月度售价和原料价格对比
● Verkauf|● Sales|● Vente|● Vendita|● Venta|● 販売|● 销售
● Einkauf|● Purchases|● Achat|● Acquisto|● Compra|● 仕入れ|● 采购
{0} Monate|{0} months|{0} mois|{0} mesi|{0} meses|{0}か月|{0} 个月
Lagerplätze frei|Free storage slots|Places libres|Posti liberi|Huecos libres|倉庫の空き|空余库位
Einkauf|Purchases|Achats|Acquisti|Compras|仕入れ|采购
Rest|Left|Reste|Residuo|Queda|残り|剩余
Vorrat|Stock|Réserve|Scorta|Existencias|在庫|库存
Angebot|Supply|Offre|Offerta|Oferta|供給量|供应量
Stückpreis|Unit price|Prix unitaire|Prezzo unitario|Precio unitario|単価|单价
Lieferant|Supplier|Fournisseur|Fornitore|Proveedor|仕入先|供应商
pleite|bankrupt|en faillite|fallito|en quiebra|倒産|破产
{0} × {1} unterwegs. Lieferung in {2} s.|{0} × {1} on the way. Due in {2} s.|{0} × {1} en route. Livraison dans {2} s.|{0} × {1} in arrivo tra {2} s.|{0} × {1} en camino. Llegada en {2} s.|{1} × {0}を輸送中。あと{2}秒で到着。|{0} 份{1}正在运输，{2} 秒后到达。
{0} × {1} wartet an der Rampe.|{0} × {1} waiting at the dock.|{0} × {1} en attente au quai.|{0} × {1} in attesa alla banchina.|{0} × {1} en espera en el muelle.|{1} × {0}が荷受け場で待機中。|{0} 份{1}在装卸台等候。
Anlieferung prüfen|Check delivery|Vérifier la réception|Verifica consegna|Revisar entrega|荷受けを確認|检查收货
{0} für {1}|{0} for {1}|{0} pour {1}|{0} per {1}|{0} por {1}|{0}個で{1}|{0} 件共 {1}
Einkaufsautomatik|Auto-buy|Achats auto|Acquisto auto|Compra automática|自動仕入れ|自动采购
Nachfrage|Demand|Demande|Domanda|Demanda|需要|需求
Tagespreis|Today’s price|Prix du jour|Prezzo del giorno|Precio del día|本日価格|当日价格
Aufträge|Orders|Commandes|Ordini|Pedidos|受注|订单
Verkauf|Sales|Vente|Vendita|Venta|販売|销售
Sofortverkauf|Spot sale|Vente immédiate|Vendita immediata|Venta inmediata|即売|现货销售
Vorgemerkt|Queued|En attente|In coda|En cola|予約済み|已预订
Der Zuschlag aus der Ausschreibung ist verbindlich.|Winning the tender commits you to the order.|Le marché remporté vous engage.|L’aggiudicazione della gara è vincolante.|La adjudicación de la licitación es vinculante.|落札した注文は取り消せません。|中标的订单必须履行。
Ein neues Angebot ersetzt die Vormerkung.|A new offer replaces the queued order.|Une nouvelle offre remplace la commande en attente.|Una nuova offerta sostituisce l’ordine in coda.|Una oferta nueva sustituye al pedido en cola.|新しい依頼を選ぶと予約が入れ替わります。|接受新报价将替换预订订单。
Der laufende Auftrag hat Vorrang. Wähle schon jetzt den Folgeauftrag.|The current order comes first. You can pick the next one now.|La commande en cours reste prioritaire. Choisis déjà la suivante.|Prima si completa l’ordine in corso. Puoi già scegliere il prossimo.|El pedido en curso tiene prioridad. Ya puedes elegir el siguiente.|現在の注文が優先です。次の注文も今から選べます。|先完成当前订单。现在就能挑选下一单。
Wähle ein freigeschaltetes Produkt.|Choose an unlocked product.|Choisis un produit débloqué.|Scegli un prodotto sbloccato.|Elige un producto desbloqueado.|解禁済みの製品を選んでください。|请选择已解锁的产品。
Marktangebote|Market offers|Offres du marché|Offerte di mercato|Ofertas del mercado|市場の依頼|市场报价
Alle Branchen|All industries|Tous les secteurs|Tutti i settori|Todos los sectores|全業種|所有行业
Geschätzter Gewinn|Estimated profit|Bénéfice estimé|Utile stimato|Beneficio estimado|予想利益|预计利润
Kurze Laufzeit|Shortest first|Durée courte|Durata breve|Menor plazo|短期順|工期最短
Vormerken|Queue|Réserver|Prenota|Reservar|予約する|预订
Belegt|Taken|Réservé|Occupato|Ocupado|確定済み|已占用
Ersetzen|Replace|Remplacer|Sostituisci|Sustituir|入れ替え|替换
Annehmen|Accept|Accepter|Accetta|Aceptar|受注|接受
Sofort|Spot|Immédiat|Subito|Al contado|即売|现货
Sofortverkauf liefert 24 Stück zum Marktpreis. Zahlung bei Abholung.|Sell 24 units at market price. Payment on pickup.|Vends 24 pièces au prix du marché. Paiement à l’enlèvement.|Vendi 24 pezzi al prezzo di mercato. Pagamento al ritiro.|Vende 24 unidades a precio de mercado. Cobro en la recogida.|即売では市場価格で24個を販売。引き取り時に入金されます。|按市价出售 24 件，提货时付款。
Folgeaufträge automatisch|Auto-accept orders|Commandes auto|Ordini automatici|Pedidos automáticos|次の注文を自動受注|自动接续订单
Blechstädter Tageblatt|The Blechstadt Daily|Le Quotidien de Blechstadt|Il Giornale di Blechstadt|El Diario de Blechstadt|ブレヒシュタット日報|布莱希施塔特日报
Nr. {0}|No. {0}|N° {0}|N. {0}|N.º {0}|第{0}号|第 {0} 期
‹ Älter|‹ Older|‹ Précédent|‹ Precedente|‹ Anterior|‹ 前の号|‹ 上一期
Heute|Today|Aujourd’hui|Oggi|Hoy|今日|今天
Neuer ›|Newer ›|Suivant ›|Successivo ›|Siguiente ›|次の号 ›|下一期 ›
Aus dem Werk|On the shop floor|À l’atelier|In fabbrica|En la fábrica|工場だより|车间来信
Grundlohn {0}|Base pay {0}|Salaire de base {0}|Paga base {0}|Salario base {0}|基本給 {0}|底薪 {0}
Lokales|Local news|Vie locale|Cronaca locale|Noticias locales|地元の話題|本地新闻
Geld & Handel|Money & trade|Finance et commerce|Finanza e commercio|Dinero y comercio|金融と商業|财经商贸
Marktzins|Market rate|Taux du marché|Tasso di mercato|Tipo de mercado|市場金利|市场利率
Hausbank|Our bank|Banque|Banca|Banco|取引銀行|开户银行
Technik|Technology|Technique|Tecnologia|Tecnología|技術|技术
Die Technik für {0} ist in Reichweite. {1} veranschlagt das Labor.|The technology for {0} is within reach. The lab puts the cost at {1}.|La technique de fabrication de « {0} » est à portée de main. Le labo chiffre le projet à {1}.|La tecnologia per produrre «{0}» è a portata di mano. Il laboratorio stima un costo di {1}.|La tecnología para fabricar «{0}» está al alcance. El laboratorio calcula que costará {1}.|「{0}」の製造技術まであと一歩。研究所の見積もりは{1}。|生产“{0}”的技术已近在咫尺。实验室估价 {1}。
Zum Labor|Visit lab|Au labo|Al laboratorio|Ir al laboratorio|研究所へ|前往实验室
Aus dem Labor|Lab notes|Échos du labo|Dal laboratorio|Desde el laboratorio|研究所だより|实验室快讯
ANZEIGE|ADVERT|PUBLICITÉ|PUBBLICITÀ|ANUNCIO|広告|广告
Werbung|Advertisement|Publicité|Pubblicità|Publicidad|広告|广告
Musteranzeige|Sample ad|Exemple de publicité|Annuncio di esempio|Anuncio de ejemplo|広告サンプル|示例广告
Prüfbericht|Inspection report|Rapport de contrôle|Rapporto d’ispezione|Informe de inspección|検査報告|检查报告
`)

registerLocale(`
‹ Zurück|‹ Back|‹ Retour|‹ Indietro|‹ Atrás|‹ 戻る|‹ 上一页
Weiter ›|Next ›|Suite ›|Avanti ›|Siguiente ›|次へ ›|下一页 ›
{0} Beschäftigte|{0} employees|{0} salariés|{0} dipendenti|{0} empleados|従業員{0}人|员工 {0} 人
{0} im Dienst|{0} on shift|{0} en service|{0} in turno|{0} de turno|勤務中{0}人|在岗 {0} 人
Stimmung {0} %|Morale {0}%|Moral {0} %|Morale {0}%|Ánimo {0} %|士気 {0}%|士气 {0}%
Bewerbungen|Applications|Candidatures|Candidature|Candidaturas|応募者|求职信
Schicht & Pausen|Shifts & breaks|Horaires et pauses|Turni e pause|Turnos y descansos|勤務と休憩|班次与休息
Löhne & Gehälter|Pay & salaries|Salaires|Retribuzioni|Sueldos y salarios|賃金・給与|工资与薪酬
Tarifessen|Lunch included|Repas inclus|Pasto incluso|Comida incluida|昼食付き|含工作餐
Neu|New|Nouveau|Nuovo|Nuevo|新着|新消息
Pausenplan|Break schedule|Organisation des pauses|Orario delle pause|Horario de descansos|休憩の取り方|休息安排
Versetzte Pausen|Staggered breaks|Pauses décalées|Pause scaglionate|Descansos escalonados|交代で休憩|错峰休息
Schicht & Lohn|Shifts & pay|Horaires et paie|Turni e paga|Turnos y sueldos|勤務と賃金|班次与工资
Hier steht die Arbeit|Work has stopped here|Travail à l’arrêt|Lavoro fermo qui|Trabajo detenido|ここで作業停止中|这里停工了
Öffne eine Akte und ändere den Arbeitsplatz.|Open a staff file to reassign someone.|Ouvre un dossier et change l’affectation.|Apri una scheda e cambia mansione.|Abre una ficha y cambia el puesto.|人事記録を開いて担当を変えましょう。|打开员工档案，调整岗位。
Alle|All|Tous|Tutti|Todos|全員|全部
Eintritt|Hire date|Embauche|Assunzione|Ingreso|入社日|入职时间
Name|Name|Nom|Nome|Nombre|名前|姓名
Können|Skill|Niveau|Abilità|Destreza|技能|技能
Zufriedenheit|Satisfaction|Satisfaction|Soddisfazione|Satisfacción|満足度|满意度
Wartezeit|Wait time|Attente|Attesa|Espera|待ち時間|等待时间
Akte|File|Dossier|Scheda|Ficha|記録|档案
In dieser Abteilung arbeitet noch niemand.|Nobody works in this department yet.|Ce service n’a encore personne.|Questo reparto è ancora vuoto.|Aún no trabaja nadie en este departamento.|この部署にはまだ誰もいません。|这个部门还没有人。
Tarifvertrag|Union agreement|Accord collectif|Contratto collettivo|Convenio colectivo|労働協約|集体合同
Abgemacht. Bis {0} gilt ein Mindestlohn von {1} % und ein warmes Mittagessen.|Deal. Until {0}, pay stays at or above {1}% and lunch is hot.|Marché conclu. Jusqu’en {0}, salaire minimum de {1} % et repas chaud à midi.|Affare fatto. Fino a {0}, paga minima del {1}% e pranzo caldo.|Trato hecho. Hasta {0}, sueldo mínimo del {1} % y comida caliente.|交渉成立。{0}まで最低賃金は{1}%、温かい昼食付きです。|成交。到{0}为止，工资不低于 {1}%，还管一顿热午饭。
Abgemacht. Bis {0} gilt ein Mindestlohn von {1} %.|Deal. Until {0}, pay stays at or above {1}%.|Marché conclu. Jusqu’en {0}, salaire minimum de {1} %.|Affare fatto. Fino a {0}, paga minima del {1}%.|Trato hecho. Hasta {0}, sueldo mínimo del {1} %.|交渉成立。{0}まで最低賃金は{1}%です。|成交。到{0}为止，工资不低于 {1}%。
Gewerkschaft|Union|Syndicat|Sindacato|Sindicato|労働組合|工会
Noch bis {0}. Dann steht die Presse.|You have until {0}. Then the presses stop.|Vous avez jusqu’en {0}. Ensuite, les presses s’arrêtent.|Avete tempo fino a {0}. Poi le presse si fermano.|Tienen hasta {0}. Luego se paran las prensas.|待てるのは{0}まで。それを過ぎたらプレスを止めます。|只等到{0}。到时候冲床就停。
4 % mehr + Mittagessen|4% raise + lunch|+4 % et repas|+4% e pranzo|+4 % y comida|4%昇給＋昼食|加薪 4%＋午餐
{0} einmalig|{0} once|{0} en une fois|{0} una tantum|{0} una sola vez|初回のみ{0}|一次性 {0}
8 % mehr Lohn|8% raise|+8 % de salaire|+8% di paga|+8 % de sueldo|8%昇給|加薪 8%
{0}/Monat|{0}/month|{0}/mois|{0}/mese|{0}/mes|月額{0}|{0}/月
Streik!|Strike!|Grève !|Sciopero!|¡Huelga!|スト決行！|罢工！
{0} Stunden am Stück schafft hier nur die Stechuhr.|Only the time clock can manage {0} hours straight around here.|Ici, seule la pointeuse tient {0} heures d’affilée.|Qui solo la timbratrice regge {0} ore di fila.|Aquí solo el reloj de fichar aguanta {0} horas seguidas.|ここで{0}時間ぶっ通しで働けるのはタイムレコーダーだけですよ。|这里能一口气干 {0} 小时的，只有打卡钟。
Die Dosen werden voller. Wann sind unsere Lohntüten dran?|The tins keep filling up. When’s it our pay packets’ turn?|Les boîtes se remplissent. À quand le tour de nos enveloppes de paie ?|Le scatole si riempiono. Quando tocca alle nostre buste paga?|Las latas se llenan. ¿Cuándo les toca a nuestros sobres de paga?|缶はどんどんいっぱいになる。うちの給料袋はいつですか？|罐头越装越满，啥时候轮到我们的工资袋？
Sechs Monate Lohnbindung und Arbeitsfrieden. Mit Essen steigt die Stimmung stärker.|Six months of guaranteed pay rates and no strikes. Lunch gives morale a bigger boost.|Six mois de salaires garantis sans grève. Le repas remonte encore plus le moral.|Sei mesi di paga garantita e niente scioperi. Il pranzo migliora di più il morale.|Seis meses de salario garantizado y sin huelgas. La comida sube más el ánimo.|6か月間は賃金を保証し、ストもありません。昼食付きなら士気がさらに上がります。|工资水平锁定六个月，期间不会罢工。提供午餐能进一步提高士气。
Einen Monat vertagen|Delay one month|Reporter d’un mois|Rinvia di un mese|Aplazar un mes|1か月延期|推迟一个月
−8 Stimmung, dann Streik|−8 morale, then strike|−8 de moral, puis grève|−8 morale, poi sciopero|−8 de ánimo, luego huelga|士気−8、その後スト|士气 −8，随后罢工
Lohnniveau|Pay level|Niveau de salaire|Livello salariale|Nivel salarial|賃金水準|工资水平
{0} / Monat|{0} / month|{0} / mois|{0} / mese|{0} / mes|月額{0}|{0} / 月
Schichtlänge|Shift length|Durée du poste|Durata turno|Duración del turno|勤務時間|班次时长
Stunden|Hours|Heures|Ore|Horas|時間|小时
Rauchen|Smoking|Tabac|Fumo|Tabaco|喫煙|吸烟
Halle|Workshop|Atelier|Reparto|Nave|工場内|车间
Pausen versetzen|Stagger breaks|Décaler les pauses|Scagliona le pause|Escalonar pausas|休憩をずらす|错峰休息
Gemeinsame Pause|Shared break|Pause commune|Pausa comune|Pausa conjunta|一斉休憩|一起休息
Bei Rente nachbesetzen|Replace retirees|Remplacer les retraités|Sostituisci i pensionati|Cubrir jubilaciones|退職時に補充|退休自动补员
Stimmung|Morale|Moral|Morale|Ánimo|士気|士气
Überstunden erhöhen Lohnkosten und Erschöpfung. Versetzte Pausen entlasten die Wege, kosten aber Stimmung.|Overtime raises wage costs and fatigue. Staggered breaks ease congestion but lower morale.|Les heures sup augmentent les salaires et la fatigue. Les pauses décalées désengorgent les allées mais sapent le moral.|Gli straordinari aumentano il costo del lavoro e la stanchezza. Le pause scaglionate liberano i passaggi ma abbassano il morale.|Las horas extra aumentan los costes salariales y el cansancio. Escalonar las pausas despeja los pasillos pero baja el ánimo.|残業すると人件費と疲労が増えます。休憩をずらすと通路の混雑が減りますが、士気が下がります。|加班会增加工资支出和疲劳。错峰休息能缓解拥堵，但会降低士气。
Plätze im Werk|Staff capacity|Capacité d’accueil|Posti in fabbrica|Plazas de plantilla|雇用枠|员工名额
Ich komme aus der Abteilung {0}. {1}|I work in {0}. {1}|Je viens du service « {0} ». {1}|Vengo dal reparto «{0}». {1}|Vengo del departamento de «{0}». {1}|{0}部門の出身です。{1}|我来自{0}部门。{1}
Mit der Werkzeugkiste reise ich grundsätzlich erster Klasse.|My toolbox and I always travel first class.|Ma boîte à outils et moi voyageons toujours en première.|Io e la mia cassetta degli attrezzi viaggiamo sempre in prima classe.|Mi caja de herramientas y yo siempre viajamos en primera.|工具箱を連れて旅するときは必ず一等車です。|我和工具箱出门一向坐头等舱。
Ich kenne die halbe Belegschaft. Für den Rest reichen mir zwei Pausen.|I know half the staff. Give me two breaks for the rest.|Je connais la moitié du personnel. Deux pauses me suffiront pour le reste.|Conosco metà del personale. Per il resto mi bastano due pause.|Conozco a media plantilla. Para el resto me bastan dos descansos.|従業員の半分とは顔なじみです。残りは休憩2回で十分です。|我认识一半的员工。剩下的，休息两次就熟了。
Ein trockener Platz im Hof genügt mir als Pausenraum.|A dry spot in the yard is all the break room I need.|Un coin sec dans la cour me suffit comme salle de pause.|Come sala pausa mi basta un angolo asciutto in cortile.|Para descansar me basta un rincón seco del patio.|休憩室は中庭で雨の当たらない場所があれば十分です。|院子里有块淋不着雨的地方，就算我的休息室了。
Mein Zeugnis ist alphabetisch sortiert.|My references are in alphabetical order.|Mes références sont classées par ordre alphabétique.|Le mie referenze sono in ordine alfabetico.|Mis referencias están ordenadas alfabéticamente.|推薦状は五十音順に並べてあります。|我的评语已按拼音排好序。
Ich bringe zur Sicherheit schon den unterschriebenen Vertrag mit.|I’ll bring the signed contract along, just in case.|Par précaution, j’apporte déjà le contrat signé.|Per sicurezza porto già il contratto firmato.|Por si acaso, llevaré el contrato ya firmado.|念のため、署名済みの契約書を持参します。|以防万一，我会把签好的合同带来。
Bitte prüfen Sie meine Bewerbung unter der Nummer {0}. Ich habe mir vorsichtshalber schon eine Personalnummer zugeteilt.|Please file my application under number {0}. I’ve taken the liberty of assigning myself a staff number.|Merci d’examiner ma candidature sous le numéro {0}. Par précaution, je me suis déjà attribué un matricule.|Valuti la mia candidatura al numero {0}. Per sicurezza mi sono già assegnato un numero di matricola.|Revise mi solicitud con el número {0}. Por si acaso, ya me he asignado un número de empleado.|応募番号{0}でご確認ください。念のため社員番号を自分で取っておきました。|请查阅第 {0} 号申请。为保险起见，我已经给自己分配了工号。
Erfahrung {0}/5|Experience {0}/5|Expérience {0}/5|Esperienza {0}/5|Experiencia {0}/5|経験 {0}/5|经验 {0}/5
Grundlohn pro Monat|Monthly base pay|Salaire mensuel de base|Paga base mensile|Sueldo base mensual|月額基本給|每月底薪
Einstellen|Hire|Embaucher|Assumi|Contratar|採用|录用
0,50 M weniger|Offer 0.50 M less|−0,50 M|−0,50 M|−0,50 M|0.50 M減額交渉|少给 0.50 M
Absage|Decline|Refuser|Rifiuta|Rechazar|不採用|婉拒
Akte geschlossen. Diese Person hat den Betrieb verlassen.|File closed. This person has left the company.|Dossier clos. Cette personne a quitté l’entreprise.|Scheda chiusa. La persona ha lasciato l’azienda.|Ficha cerrada. Esta persona ha dejado la empresa.|記録は閉じられました。この人は退職しました。|档案已封存，该员工已离职。
PERSONALAKTE|STAFF FILE|DOSSIER DU PERSONNEL|SCHEDA PERSONALE|FICHA DE PERSONAL|人事記録|人事档案
NR. {0}|NO. {0}|N° {0}|N. {0}|N.º {0}|番号 {0}|编号 {0}
Bewerbungsakte|Application file|Dossier de candidature|Scheda di candidatura|Expediente de candidatura|応募書類|应聘档案
Personalakte öffnen|Open staff file|Ouvrir le dossier du personnel|Apri la scheda personale|Abrir ficha de personal|人事記録を開く|打开人事档案
Personaleinsatz öffnen|Open staffing assignment|Ouvrir l’affectation|Apri l’assegnazione|Abrir asignación|人員配置を開く|打开人员调度
Bewerbungsakte öffnen|Open application file|Ouvrir le dossier de candidature|Apri la scheda di candidatura|Abrir expediente de candidatura|応募書類を開く|打开应聘档案
Je höher das Können im Team, desto schneller arbeiten die Pressen.|The more skilled the team, the faster the presses run.|Plus l’équipe est qualifiée, plus les presses tournent vite.|Più la squadra è qualificata, più veloci sono le presse.|Cuanto más capacitado esté el equipo, más rápido funcionarán las prensas.|チームの技能が高いほど、プレス機が速く動きます。|团队技能越高，冲压机运转越快。
Im Labor bis zu {0} % mehr Forschungstempo.|Up to {0}% faster research when working in the lab.|Au laboratoire, la recherche avance jusqu’à {0} % plus vite.|In laboratorio la ricerca accelera fino al {0}%.|En el laboratorio, la investigación avanza hasta un {0} % más rápido.|研究所での勤務中、研究速度が最大{0}%上がります。|在实验室工作时，研究速度最多提升{0}%。
1 Jahr|1 year|1 an|1 anno|1 año|1年|1年
Packtempo am Tisch|Packing speed at the table|Cadence à la table d’emballage|Velocità al banco di imballaggio|Ritmo en la mesa de embalaje|梱包台での作業速度|包装台作业速度
Praxis im Beruf|Time in this role|Expérience dans ce métier|Esperienza nel ruolo|Experiencia en el puesto|この職種の経験|本岗位经验
Lehrgänge|Courses completed|Formations suivies|Corsi completati|Cursos completados|研修修了数|已完成培训
Lernt schneller|Learns faster|Apprend plus vite|Impara più in fretta|Aprende más rápido|習得が早い|学得快
1 Monat bis zum nächsten Stern|1 month to the next star|Encore 1 mois avant la prochaine étoile|1 mese alla prossima stella|Falta 1 mes para la siguiente estrella|次の星まであと1か月|还需 1 个月即可升星
{0} Monate bis zum nächsten Stern|{0} months to the next star|Encore {0} mois avant la prochaine étoile|{0} mesi alla prossima stella|Faltan {0} meses para la siguiente estrella|次の星まであと{0}か月|还需 {0} 个月即可升星
Höchste Stufe erreicht|Top level reached|Niveau maximal atteint|Livello massimo raggiunto|Nivel máximo alcanzado|最高レベルに到達|已达最高等级
Berufswechsel nach dem Lehrgang.|Change roles after training.|Changement de poste possible après la formation.|Cambio di ruolo possibile dopo il corso.|Puedes cambiar de puesto al terminar el curso.|研修修了後に職種を変更できます。|培训结束后可调岗。
Beim Wechsel bleibt das Können für diesen Beruf gespeichert.|Skill in this role is saved when switching jobs.|Le niveau acquis dans ce métier est conservé en cas de changement de poste.|Cambiando mansione si conserva il livello raggiunto in questo ruolo.|Al cambiar de puesto se conserva el nivel alcanzado en este oficio.|転職してもこの職種の技能は保持されます。|调岗后仍会保留这个岗位的技能水平。
Früheres Können bleibt erhalten.|Previous skill in this role is restored.|Le niveau acquis dans ce métier est conservé.|Riprende il livello già raggiunto in questo ruolo.|Se recupera el nivel anterior en este puesto.|以前の職種で得た技能はそのまま残ります。|恢复之前在这个岗位的技能水平。
Die ersten zwei Sterne zählen voll, weitere Fortschritte zur Hälfte.|The first two stars carry over in full, further progress at half value.|Les deux premières étoiles sont conservées, puis la moitié des progrès suivants.|Le prime due stelle si mantengono per intero, i progressi ulteriori per metà.|Se conservan las dos primeras estrellas y la mitad del progreso adicional.|星2つまではそのまま、それ以降の成長は半分引き継ぎます。|前两颗星全部保留，之后的进度保留一半。
Fähigkeit {0}/5|Skill {0}/5|Compétence {0}/5|Abilità {0}/5|Habilidad {0}/5|技能 {0}/5|技能 {0}/5
Grundlohn|Base pay|Salaire de base|Paga base|Sueldo base|基本給|底薪
{0} s Leerlauf|{0} s idle|{0} s d’inactivité|{0} s di inattività|{0} s de inactividad|手待ち{0}秒|空闲 {0} 秒
Tätigkeit|Task|Activité|Attività|Tarea|作業中|当前工作
Ziel|Destination|Destination|Destinazione|Destino|目的地|目的地
Krankgeschrieben|On sick leave|En arrêt maladie|In malattia|De baja médica|病欠|病假
Im Lehrgang|In training|En formation|In formazione|En formación|研修中|培训中
Schichtfrei|Off shift|En repos|Fuori turno|Fuera de turno|非番|轮休
Am Wagen|At the cart|Au chariot|Al carrello|En la carretilla|台車担当|在手推车旁
Auf dem Stapler|On the forklift|Au chariot élévateur|Sul muletto|En la carretilla elevadora|フォークリフト乗務中|驾驶叉车
In der Halle zeigen|Show on floor|Voir dans l’atelier|Mostra in reparto|Ver en la nave|工場内で表示|在车间中查看
Verkehr|Traffic|Circulation|Traffico|Tráfico|通行状況|交通
Arbeitsplatz|Assignment|Poste|Mansione|Puesto|配属先|岗位
1 Monat|1 month|1 mois|1 mese|1 mes|1か月|1 个月
{0} wirklich entlassen? Der Arbeitsplatz muss neu besetzt werden.|Dismiss {0}? You’ll need to fill the position again.|Licencier {0} ? Il faudra pourvoir le poste à nouveau.|Licenziare davvero {0}? Dovrai coprire il posto vacante.|¿Despedir a {0}? Tendrás que cubrir la vacante.|{0}を解雇しますか？後任が必要になります。|确定解雇{0}吗？这个岗位需要另找人接替。
Ja, entlassen|Yes, dismiss|Oui, licencier|Sì, licenzia|Sí, despedir|解雇する|确认解雇
Abbrechen|Cancel|Annuler|Annulla|Cancelar|キャンセル|取消
Kündigung prüfen|Review dismissal|Étudier le renvoi|Valuta licenziamento|Revisar despido|解雇を検討|考虑解雇
`)

registerLocale(`
{0} verkaufen? Der laufende Auftrag benötigt beide Maschinen. Das Fundament und vorhandene Teile bleiben erhalten.|Sell {0}? The current order needs both machines. You’ll keep the foundation and all existing parts.|Vendre « {0} » ? La commande en cours exige les deux machines. Les fondations et les pièces produites resteront sur place.|Vendere «{0}»? L’ordine in corso richiede entrambe le macchine. Restano le fondamenta e i pezzi già prodotti.|¿Vender «{0}»? El pedido actual necesita ambas máquinas. Conservarás los cimientos y las piezas existentes.|{0}を売却しますか？現在の注文には両方の機械が必要です。土台と加工済みの部品は残ります。|确定出售{0}吗？当前订单需要两台机器。地基和现有零件将会保留。
Jetzt verkaufen|Sell now|Vendre|Vendi ora|Vender ahora|今すぐ売却|立即出售
Ladung|Load|Chargement|Carico|Carga|積み荷|载货
{0} Paar|{0} pairs|{0} paires|{0} paia|{0} pares|{0}組|{0} 对
Der Durchgang ist blockiert.|The passage is blocked.|Le passage est bloqué.|Il passaggio è bloccato.|El paso está bloqueado.|通路がふさがっています。|通道堵住了。
Teile am Packtisch abladen|Unloading parts at the packing table|Déchargement des pièces à la table d’emballage|Scarico dei pezzi al banco d’imballaggio|Descargando piezas en la mesa de embalaje|梱包台に部品を降ろしています|正在包装台卸下零件
Unterwegs zum Packtisch|Heading to the packing table|Vers la table d’emballage|Verso il banco d’imballaggio|Hacia la mesa de embalaje|梱包台へ移動中|正前往包装台
Unterwegs zur Fertigung|Heading to production|Vers l’atelier|Verso la produzione|Hacia producción|生産ラインへ移動中|正前往生产区
Pausen regeln|Set breaks|Régler les pauses|Gestisci pause|Fijar descansos|休憩の設定|安排休息
Ansichten|Views|Vues|Viste|Vistas|表示|视图
Labor|Lab|Labo|Laboratorio|Laboratorio|研究所|实验室
Ziehe Wege, Zäune, Leitungen und Hallenflächen mit der Maus. R dreht. Esc beendet den Bau. Zum Verkauf auf das Objekt klicken.|Drag to lay paths, fences, ducts and factory floors. R rotates. Esc exits build mode. Click an object to sell it.|Trace allées, clôtures, conduits et sols à la souris. R fait pivoter. Échap quitte le mode construction. Clique sur un objet pour le vendre.|Trascina per posare percorsi, recinzioni, condotti e pavimenti. R ruota. Esc termina la costruzione. Per vendere un oggetto, cliccaci sopra.|Arrastra para trazar caminos, vallas, conductos y suelos. R gira. Esc sale del modo de construcción. Pulsa un objeto para venderlo.|ドラッグで通路、柵、配管、工場の床を敷きます。Rで回転、Escで建設終了。売却するには対象をクリック。|拖动鼠标铺设道路、围栏、管道和厂房地面。按 R 旋转，按 Esc 结束建造。点击物件可出售。
Keine|None|Aucune|Nessuna|Ninguna|なし|无
Gefahren|Hazards|Risques|Pericoli|Peligros|危険箇所|危险区域
Abluft|Ventilation|Extraction|Aspirazione|Extracción|換気|排风
Hitze|Heat|Chaleur|Calore|Calor|熱|高温
Materialfluss & Engpässe|Material flow & bottlenecks|Flux et goulots|Flusso e colli di bottiglia|Flujo y cuellos de botella|物流とボトルネック|物流与瓶颈
Oben am Gerät steht der Zustand, unter 20 % rot. Der blaue Balken zeigt die zuletzt gemessene Auslastung.|Condition appears above each machine, in red below 20%. The blue bar shows the last recorded utilization.|L’état s’affiche au-dessus de la machine, en rouge sous 20 %. La barre bleue indique le dernier taux d’utilisation mesuré.|Lo stato appare sopra la macchina, in rosso sotto il 20%. La barra blu indica l’ultimo dato di utilizzo.|El estado aparece encima de la máquina, en rojo por debajo del 20 %. La barra azul muestra el último nivel de uso medido.|機械の上に状態を表示します。20%未満は赤色です。青い棒は直近の稼働率です。|设备上方显示状况，低于 20% 时变红。蓝条显示上次测得的利用率。
Angeschlossene Absaugungen|Connected extractors|Extracteurs raccordés|Aspiratori collegati|Extractores conectados|接続済みの排気装置|已连接的抽风机
Ohne Abzug|No extraction|Sans extraction|Senza aspirazione|Sin extracción|排気装置なし|未装排风
Zaunfelder in einer Reihe|Fence tiles in a row|Clôtures consécutives|Tratti di recinto consecutivi|Tramos de valla seguidos|連続した柵のマス数|连续围栏格数
Mindestens drei zusammenhängende Zaunfelder entlang der markierten Staplerspur bauen.|Build at least three connected fence tiles along the marked forklift lane.|Pose au moins trois sections de clôture d’affilée le long de la voie du chariot élévateur.|Posa almeno tre tratti di recinto consecutivi lungo la corsia segnata del muletto.|Coloca al menos tres tramos seguidos de valla junto al carril marcado de la carretilla elevadora.|表示されたフォークリフト通路に沿って、柵を3マス以上続けて設置してください。|沿叉车专用道标线连续建造至少三格围栏。
Pro Abgasquelle eine Absaugung im Umkreis von fünf Feldern. Leitungen müssen bis zum Schornstein reichen.|Place an extractor within five tiles of each fume source. Run ducts all the way to the chimney.|Place un extracteur à cinq cases maximum de chaque source de fumée. Relie les conduits à la cheminée.|Installa un aspiratore entro cinque caselle da ogni fonte di fumi. I condotti devono arrivare al camino.|Instala un extractor a cinco casillas o menos de cada foco de gases. Lleva los conductos hasta la chimenea.|排ガスの発生源ごとに5マス以内に排気装置を置き、配管を煙突までつないでください。|在每个废气源五格内放置一台抽风机，用管道接到烟囱。
Objekt verkauft.|Object sold.|Objet vendu.|Oggetto venduto.|Objeto vendido.|売却済みです。|物件已售出。
Eingang|Incoming|Réception|Entrata|Entrada|受け取り|接收
Beides|Both|Les deux|Entrambi|Ambos|両方|两者
Straße angeschlossen.|Road connected.|Route raccordée.|Strada collegata.|Carretera conectada.|道路に接続済み。|道路已接通。
Ziehe eine Straße vom linken Rampenfeld bis zum unteren Straßenrand.|Drag a road from the left dock tile to the road at the bottom.|Trace une route depuis la case gauche du quai jusqu’à la route du bas.|Traccia una strada dalla casella sinistra della banchina fino alla strada in basso.|Traza una carretera desde la casilla izquierda del muelle hasta la carretera de abajo.|荷台の左側のマスから下の道路までドラッグして道をつないでください。|从装卸台左侧格子拖到下方道路边缘，铺设一条道路。
Zusätzlicher Platz|Extra capacity|Espace supplémentaire|Spazio extra|Espacio adicional|追加容量|额外容量
120 Einheiten|120 units|120 unités|120 unità|120 unidades|120個分|120 单位
Der Verkauf entfernt die Funktion für alle folgenden Aufträge.|Selling removes this function for all future orders.|La vente supprime cette fonction pour toutes les commandes à venir.|Vendendo perderai questa funzione per tutti gli ordini successivi.|Al vender, perderás esta función en todos los pedidos futuros.|売却すると今後の注文でこの機能が使えなくなります。|出售后，所有后续订单都将失去这项功能。
Verkaufen|Sell|Vendre|Vendi|Vender|売却|出售
Lagerbelegung|Storage used|Espace occupé|Spazio occupato|Espacio ocupado|倉庫使用量|已用库位
Der Materialvorrat ist aufgebraucht.|You’re out of materials.|Le stock de matières est épuisé.|Le scorte di materiali sono esaurite.|Se han agotado los materiales.|材料の在庫が尽きました。|原料用光了。
Noch keine Meldungen.|No news yet.|Aucune nouvelle pour l’instant.|Ancora nessuna notizia.|Aún no hay noticias.|まだお知らせはありません。|暂无消息。
Wie viel der Einnahmen meldest du am Jahresende? Falsche Angaben können zu Nachzahlungen und einer Geldstrafe führen.|How much of your revenue will you report at year-end? A false return can mean back taxes and a fine.|Quelle part des recettes déclareras-tu en fin d’année ? Une fausse déclaration peut entraîner un rappel d’impôt et une amende.|Quante entrate dichiarerai a fine anno? Una dichiarazione falsa può costarti imposte arretrate e una multa.|¿Qué parte de los ingresos declararás a final de año? Una declaración falsa puede acarrear pagos atrasados y una multa.|年末に収入の何割を申告しますか？虚偽の申告には追徴課税や罰金の可能性があります。|年底打算申报多少收入？虚假申报可能导致补税和罚款。
Jahresumsatz|Annual sales|Chiffre d’affaires annuel|Fatturato annuo|Ventas anuales|年間売上|年营业额
Steuer bei vollen Angaben|Tax if fully reported|Impôt si tout est déclaré|Imposta dichiarando tutto|Impuesto al declarar todo|全額申告時の税額|如实申报税额
Laut Erklärung|As declared|Selon déclaration|Come dichiarato|Según declaración|申告税額|申报税额
offen {0}|outstanding {0}|reste dû {0}|da pagare {0}|pendiente {0}|未納 {0}|未缴 {0}
Prüfer Ernst Recht|Inspector Ernest Wright|Inspecteur Justin Droit|Ispettore Giusto Diritto|Inspector Justo Ley|キッチリ検査官|严正检查员
Ihre Frist läuft. Der Kalender kennt keine Überstunden.|Your deadline is ticking. The calendar doesn’t work overtime.|Le délai court. Le calendrier ne fait pas d’heures sup.|Il tempo stringe. Il calendario non fa straordinari.|El plazo corre. El calendario no hace horas extra.|期限が迫っていますよ。カレンダーは残業してくれません。|期限可不等人。日历从不加班。
Ich sehe mir die Halle an. Die Schnittchen können warten.|I’ll inspect the floor first. The sandwiches can wait.|Je vais voir l’atelier. Les petits fours attendront.|Prima ispeziono il reparto. Le tartine possono aspettare.|Primero echaré un vistazo a la nave. Los canapés pueden esperar.|まず工場を拝見します。サンドイッチは後で結構。|我先看看车间。茶点可以等等。
Ohne Beanstandung.|No issues found.|Rien à signaler.|Nessuna irregolarità.|Sin objeciones.|指摘なし。|未发现问题。
Noch keine Prüfung.|No inspection yet.|Aucun contrôle à ce jour.|Ancora nessuna ispezione.|Aún no ha habido inspecciones.|まだ検査はありません。|尚未检查。
Frist bis {0}|Due by {0}|Échéance en {0}|Scadenza {0}|Plazo hasta {0}|期限 {0}|截止 {0}
Behoben|Resolved|Corrigé|Risolto|Resuelto|対応済み|已解决
In Ordnung|All clear|En règle|In regola|En orden|問題なし|正常
Sicherheit|Safety|Sécurité|Sicurezza|Seguridad|安全|安全
Stand heute|Balance today|Solde du jour|Saldo attuale|Saldo actual|本日の残高|今日余额
Fälligkeiten|Due payments|Échéances|Scadenze|Vencimientos|支払予定|到期款项
Zahlungseingänge|Incoming payments|Encaissements|Incassi|Cobros|入金|收款
Löhne|Wages|Salaires|Salari|Salarios|賃金|工资
Energie und Unterhalt|Energy & upkeep|Énergie et entretien|Energia e gestione|Energía y mantenimiento|光熱費と維持費|能源与维护
Kreditzinsen|Loan interest|Intérêts du prêt|Interessi sul prestito|Intereses del préstamo|借入利息|贷款利息
Tilgung|Principal repayment|Capital remboursé|Quota capitale|Amortización|元金返済|偿还本金
Steuern und offene Rechnungen|Tax & unpaid bills|Impôts et factures à régler|Imposte e fatture da pagare|Impuestos y facturas pendientes|税金と未払い請求|税款与未付账单
Voraussichtlich verfügbar|Projected balance|Solde prévu|Saldo previsto|Saldo previsto|予想残高|预计可用资金
Vor weiteren Einkäufen und laufenden Aufträgen.|Excludes further purchases and orders in progress.|Hors nouveaux achats et commandes en cours.|Esclusi ulteriori acquisti e ordini in corso.|Sin incluir nuevas compras ni pedidos en curso.|追加の仕入れと進行中の注文は含みません。|未计入后续采购及进行中的订单。
Kasse|Cash|Caisse|Cassa|Caja|金庫|账房
Kalkulation bei {0} Monaten|Estimate over {0} months|Estimation sur {0} mois|Stima su {0} mesi|Estimación a {0} meses|{0}か月での見積もり|按 {0} 个月估算
Material zum Tagespreis|Materials at today’s price|Matières au prix du jour|Materiali al prezzo odierno|Material al precio de hoy|本日価格での材料費|按当日价格计材料费
Lohnanteil|Labor costs|Part des salaires|Costo del lavoro|Coste de personal|人件費|人工成本
Energieanteil|Energy costs|Part de l’énergie|Costo dell’energia|Coste de energía|エネルギー費|能源成本
Fracht und Wartung|Freight & maintenance|Fret et entretien|Trasporto e manutenzione|Transporte y mantenimiento|運送費と整備費|运费与维护
Vor Zinsen und Steuern|Before interest and tax|Avant intérêts et impôts|Prima di interessi e imposte|Antes de intereses e impuestos|利払い前・税引前利益|息税前利润
Letzte Lieferung|Last delivery|Dernière livraison|Ultima consegna|Última entrega|前回の納品|上次交货
Rechnungsbetrag|Invoice amount|Montant facturé|Importo fattura|Importe facturado|請求額|发票金额
Verzugsabzug|Late penalty|Pénalité de retard|Penale di ritardo|Penalización por retraso|遅延違約金|逾期扣款
Betriebsausgaben seit voriger Lieferung|Operating costs since previous delivery|Frais depuis la livraison précédente|Spese dall’ultima consegna|Gastos desde la entrega anterior|前回の納品以降の経費|上次交货以来的开支
Verladen|Loaded|Chargé|Caricato|Cargado|積み込み済み|已装车
Liefertermin|Delivery due|Date de livraison|Data di consegna|Fecha de entrega|納期|交货日期
Offen|Open|À définir|Da definire|Sin fijar|未定|待定
Frist +3 Monate|Deadline +3 months|Délai +3 mois|Scadenza +3 mesi|Plazo +3 meses|納期＋3か月|交期延长 3 个月
Preis −8 %|Price −8%|Prix −8 %|Prezzo −8%|Precio −8 %|価格−8%|价格 −8%
Wartet am Packtisch|Awaiting packing|À emballer|Da imballare|Por embalar|梱包待ち|待包装
Fertig im Werk|Finished at plant|Produits finis à l’usine|Finiti in fabbrica|Terminados en fábrica|工場内の完成品|厂内成品
Davon auf dem Weg zum Stapler|In transit to forklift|Dont vers le chariot élévateur|Di cui verso il muletto|En camino a la carretilla|うちフォークリフトへ運搬中|其中送往叉车途中
Davon am Stapler|At the forklift|Dont au chariot élévateur|Di cui al muletto|En la carretilla|うちフォークリフト側|其中已到叉车处
Personal fehlt|Short-staffed|Manque de personnel|Manca personale|Falta personal|人手不足|缺人
Alle Stücke verladen. Der nächste Auftrag kann beginnen.|All units loaded. Ready for the next order.|Tout est chargé. La commande suivante peut commencer.|Carico completo. Via al prossimo ordine.|Todo cargado. Ya puede empezar el siguiente pedido.|全数積み込み完了。次の注文に取りかかれます。|全部装车完毕，可以开始下一单了。
Seitentor|Side gate|Portail latéral|Cancello laterale|Puerta lateral|通用門|侧门
Linie {0}|Line {0}|Ligne {0}|Linea {0}|Línea {0}|第{0}ライン|{0} 号线
Angebote|Offers|Offres|Offerte|Ofertas|依頼一覧|报价
Material|Materials|Matières|Materiali|Material|材料|原料
Wagen|Cart|Chariot|Carrello|Carretilla|台車|手推车
Bisher verkauft|Sold so far|Ventes cumulées|Venduti finora|Ventas acumuladas|累計販売数|累计销量
Werkskarte|Factory map|Carte des usines|Mappa stabilimenti|Mapa de fábricas|工場マップ|工厂地图
Verfügbar|Available|Disponible|Disponibile|Disponible|利用可能額|可用资金
Monatliche Löhne|Monthly wages|Salaires mensuels|Salari mensili|Salarios mensuales|月間賃金|每月工资
Steuern|Taxes|Impôts|Imposte|Impuestos|税金|税款
Eingang {0}|Incoming {0}|Encaissement en {0}|Incasso a {0}|Cobro en {0}|{0}入金|{0} 收款
Sportwagen|Sports cars|Voitures de sport|Auto sportive|Deportivos|スポーツカー|跑车
Dienstwagen|Company car|Voiture de fonction|Auto aziendale|Coche de empresa|社用車|公务车
Ab {0}|From {0}|Dès {0}|Da {0}|Desde {0}|{0}から|达到 {0}
Auto zeigen|Show car|Voir la voiture|Mostra auto|Ver coche|車を表示|查看车辆
Chef aus der Nähe|Boss close-up|Voir le patron|Zoom sul capo|Ver al jefe|社長を拡大|近看老板
Im Tresor ist kein Platz mehr.|The safe is bursting at the seams.|Le coffre déborde.|La cassaforte scoppia.|La caja fuerte está a reventar.|金庫はもう満杯です。|保险柜再也塞不下了。
Firmenvermögen|Company wealth|Patrimoine de l’entreprise|Patrimonio aziendale|Patrimonio de la empresa|会社の純資産|公司净资产
Gebundene Werte|Tied-up capital|Capital immobilisé|Capitale immobilizzato|Capital inmovilizado|固定資産|占用资金
Schulden|Debt|Dettes|Debiti|Deudas|負債|债务
`)

registerLocale(`
Ein früherer Spielstand liegt bereit.|A saved game is ready to resume.|Une partie sauvegardée t’attend.|C’è una partita salvata pronta da riprendere.|Hay una partida guardada lista para continuar.|以前のセーブデータがあります。|有一份存档可以继续游玩。
Letzte Automatik|Last autosave|Dernière sauvegarde auto|Ultimo salvataggio auto|Último autoguardado|最新の自動セーブ|最近自动存档
Manueller Stand|Manual save|Sauvegarde manuelle|Salvataggio manuale|Guardado manual|手動セーブ|手动存档
Spielzeit|Game date|Date de jeu|Data di gioco|Fecha de juego|ゲーム内の日付|游戏日期
Tempo|Speed|Vitesse|Velocità|Velocidad|速度|速度
Speichern|Save|Sauvegarder|Salva|Guardar|セーブ|保存
Laden|Load|Charger|Carica|Cargar|ロード|读取
Drei Monate in den roten Zahlen. Die Gläubiger haben das Werk übernommen.|Three months in the red. Your creditors have taken over the plant.|Trois mois dans le rouge. Les créanciers ont repris l’usine.|Tre mesi in rosso. I creditori hanno rilevato la fabbrica.|Tres meses en números rojos. Los acreedores se han quedado con la fábrica.|3か月連続の資金不足で、債権者に工場を接収されました。|连续三个月余额为负。债权人接管了工厂。
Neu beginnen|Start over|Recommencer|Ricomincia|Empezar de nuevo|やり直す|重新开始
Dein Ziel ist, stinkreich zu werden. Karl braucht freie Bahn zum Packtisch. Baue einen zweiten Durchgang oder versetze die Pausen.|Your goal is to get filthy rich. Karl needs a clear route to the packing table. Build a second door or stagger breaks.|Ton but est de devenir très riche. Karl doit atteindre la table d’emballage. Ouvre un autre passage ou décale les pauses.|Il tuo obiettivo è diventare ricchissimo. A Karl serve un percorso libero fino al banco di imballaggio. Apri un secondo varco o sfasa le pause.|Tu objetivo es hacerte de oro. Karl necesita paso libre hasta la mesa de embalaje. Abre otra puerta o escalona las pausas.|大金持ちを目指しましょう。カールが梱包台まで行けるように、通路を増やすか休憩時間をずらしましょう。|你的目标是成为大富翁。卡尔需要畅通的道路前往包装台。再开一道门，或错开休息时间。
Links unter „Umgebung“ findest du die Nachbarwerke. „Konzernübersicht“ zeigt deine eigenen Werke. Nach einer Übernahme richtest du Fahrten unter „Transport“ ein.|Open Surroundings on the left to find nearby plants. Group overview lists your plants. After a takeover, set up trips under Transport.|À gauche, ouvrez Environs pour trouver les usines voisines. Vue du groupe liste vos usines. Après un rachat, organisez les trajets dans Transport.|Apri Dintorni a sinistra per trovare le fabbriche vicine. Quadro del gruppo elenca i tuoi stabilimenti. Dopo un’acquisizione, organizza i viaggi in Trasporto.|Abre Entorno a la izquierda para ver las fábricas vecinas. Resumen del grupo muestra las tuyas. Tras una compra, organiza los viajes en Transporte.|左の「周辺」で近隣の工場を探せます。自社工場は「グループ一覧」で確認できます。買収後は「運搬」で工場間の便を設定できます。|从左侧的“周边”查看附近工厂，在“集团概览”查看自有工厂。收购后可在“运输”中安排厂际运输。
Ziehe die Karte oder benutze die Pfeiltasten. Das Mausrad zoomt. Klicke Pressen, Wagen, Lkw oder Büro an.|Drag the map or use the arrow keys. Zoom with the mouse wheel. Click a press, cart, truck or office.|Fais glisser la carte ou utilise les flèches. Zoome avec la molette. Clique sur une presse, un chariot, un camion ou le bureau.|Trascina la mappa o usa le frecce. La rotella regola lo zoom. Clicca su presse, carrelli, camion o ufficio.|Arrastra el mapa o usa las flechas. La rueda controla el zoom. Pulsa una prensa, una carretilla, un camión o la oficina.|地図をドラッグするか、矢印キーで移動します。ホイールで拡大縮小。プレス機、台車、トラック、社長室をクリックしてみましょう。|拖动地图或使用方向键来移动视角。滚轮可以缩放。试试点击冲床、手推车、卡车或办公室。
Finanzen|Finances|Finances|Finanze|Finanzas|財務|财务
Werke|Plants|Usines|Stabilimenti|Fábricas|工場|工厂
Streik|Strike|Grève|Sciopero|Huelga|ストライキ|罢工
Stillstand|Downtime|Arrêt|Fermo|Parada|稼働停止|停工
noch {0} s|{0} s left|Encore {0} s|Ancora {0} s|Quedan {0} s|残り{0}秒|还剩 {0} 秒
{0} wartet|{0} is waiting|{0} attend|{0} aspetta|{0} espera|{0}が待機中|{0}正在等候
Soforthilfe|Urgent aid|Secours|Soccorsi|Auxilio|緊急対応|紧急救援
Verhandeln|Negotiate|Négocier|Negozia|Negociar|交渉|谈判
`)

registerLocale(`
Neuer Kredit|New loan|Nouveau prêt|Nuovo prestito|Nuevo préstamo|新規借入|新增贷款
Kredit {0}|Loan {0}|Prêt {0}|Prestito {0}|Préstamo {0}|借入 {0}|贷款 {0}
Restlaufzeit|Time left|Durée restante|Durata residua|Plazo restante|残り期間|剩余期限
Aufstocken|Top up|Augmenter|Aumenta|Ampliar|増額|追加贷款
Der heutige Zins gilt danach für die gesamte Restschuld.|The new rate will apply to the entire balance of this loan.|Le nouveau taux s’appliquera à tout le solde de ce prêt.|Il nuovo tasso si applicherà all’intero debito di questo prestito.|El tipo actual se aplicará a todo el saldo del préstamo.|増額後はこの借入の残額全体に現在の金利が適用されます。|追加后，此笔贷款的全部余额将按当前利率计息。
Kreditrahmen ausgeschöpft. Tilge Schulden oder erhöhe deine Rücklagen.|No credit left. Repay debt or build up reserves.|Crédit épuisé. Rembourse tes dettes ou renforce tes réserves.|Credito esaurito. Riduci i debiti o aumenta le riserve.|Sin crédito disponible. Amortiza deuda o aumenta las reservas.|融資枠を使い切りました。借入を返済するか、手元資金を増やしましょう。|额度已用完。请偿还债务或增加储备金。
Keine laufenden Ratenkredite.|No outstanding term loans.|Aucun prêt en cours.|Nessun prestito in corso.|No hay préstamos a plazos.|返済中の分割ローンはありません。|没有未结清的分期贷款。
Kredite zusammenlegen|Combine loans|Regrouper les prêts|Unisci prestiti|Unificar préstamos|借入を一本化|合并贷款
Dispo|Overdraft|Découvert|Fido|Descubierto|当座貸越|透支
Dispo genutzt|Overdraft used|Découvert utilisé|Fido utilizzato|Descubierto utilizado|貸越利用額|已透支
Dispo abgerufen|Overdraft draw|Tirage sur découvert|Utilizzo del fido|Uso del descubierto|貸越実行|动用透支
Dispo getilgt|Overdraft repayment|Remboursement du découvert|Rimborso del fido|Pago del descubierto|貸越返済|偿还透支
Dispo einrichten|Enable overdraft|Activer le découvert|Attiva fido|Activar descubierto|貸越を設定|开通透支
Dispo schließen|Close overdraft|Clôturer le découvert|Chiudi fido|Cancelar descubierto|貸越を解除|关闭透支
Der Dispo deckt ein Minus automatisch. Eingänge zahlen ihn zuerst zurück. Zinsen fallen nur auf den genutzten Betrag an.|An overdraft covers a negative balance automatically. Incoming payments repay it first. Only the amount used incurs interest.|Le découvert couvre automatiquement un solde négatif. Les rentrées le remboursent en priorité. Seul le montant utilisé porte intérêt.|Il fido copre automaticamente il saldo negativo. Gli incassi lo rimborsano per primi. Paghi interessi solo sulla somma usata.|El descubierto cubre automáticamente el saldo negativo. Los ingresos lo amortizan primero. Solo pagas intereses por lo utilizado.|口座が赤字になると自動で補い、次の入金から優先して返済します。利息は利用額にのみかかります。|透支会自动弥补负余额。入账时优先偿还，仅对已使用的金额计息。
Die Bank reserviert den Betrag im Kreditrahmen.|The bank reserves this amount from your credit limit.|La banque réserve ce montant sur ton plafond de crédit.|La banca riserva questo importo dal limite di credito.|El banco reserva este importe de tu límite de crédito.|この金額は融資枠から確保されます。|银行会从授信额度中预留这笔金额。
`)

// Each trade introduces its difficulty before the practical tip.
registerLocale(`
Branche wählen|Choose an industry|Choisir un secteur|Scegli il settore|Elige un sector|業種を選ぶ|选择行业
Leicht|Easy|Facile|Facile|Fácil|やさしい|简单
Mittel|Moderate|Intermédiaire|Medio|Media|ふつう|中等
Fortgeschritten|Advanced|Avancé|Avanzato|Avanzada|上級|进阶
Schwer|Hard|Difficile|Difficile|Difícil|難しい|困难
Chefsekretärin|Executive assistant|Secrétaire de direction|Segretaria di direzione|Secretaria de dirección|社長秘書|总经理秘书
Holz? Leicht.|Timber? Easy.|Le bois ? Facile.|Legno? Facile.|¿Madera? Fácil.|木材ですか？ 初心者向きです。|木材？简单。
Verpackung? Mittelschwer.|Packaging? Moderate.|L’emballage ? Niveau intermédiaire.|Imballaggi? Difficoltà media.|¿Envases? Dificultad media.|容器ですか？ 難しさは中くらいです。|包装？中等难度。
Textilien? Für Fortgeschrittene.|Textiles? For experienced hands.|Le textile ? Pour les habitués.|Tessili? Da esperti.|¿Textil? Para gente con experiencia.|繊維ですか？ 上級者向きです。|纺织？得有些经验。
Metallbau? Schwer.|Metalwork? Hard.|La métallurgie ? Difficile.|Metallo? Difficile.|¿Metal? Difícil.|金属加工ですか？ 難しいですよ。|金属加工？难。
`)

// Every tip introduces the person behind the advice, including after a trade or language change.
const foundingIntroductions=registerLocale(`
Ich bin Hilde, Ihre Chefsekretärin. Ich prüfe die Folgeaufträge. Wenn Sie nicht selbst wählen, übernehme ich.|I’m Hilde, your executive assistant. I check repeat orders. If you don’t pick one, I will.|Je suis Hilde, votre secrétaire de direction. J’examine les commandes à venir. Si vous ne choisissez pas, je m’en charge.|Sono Hilde, la sua segretaria di direzione. Controllo i prossimi ordini. Se non sceglie lei, ci penso io.|Soy Hilde, su secretaria de dirección. Reviso los próximos pedidos. Si no elige usted, lo haré yo.|社長秘書のヒルデです。次の注文を吟味します。社長がお選びにならなければ、私がお引き受けします。|我是您的秘书希尔德。后续订单由我把关。您不亲自挑，我就帮您选。
Ich bin Hilde, Ihre Chefsekretärin. Ich habe schon einige Firmen kommen und gehen sehen. Ich helfe Ihnen, dass Ihre bleibt.|I’m Hilde, your executive assistant. I’ve seen companies come and go. I’ll help yours stay.|Je suis Hilde, votre secrétaire de direction. J’ai vu bien des sociétés naître et disparaître. Je vous aiderai à garder la vôtre.|Sono Hilde, la sua segretaria di direzione. Ho visto nascere e sparire molte ditte. L’aiuterò a tenere in piedi la sua.|Soy Hilde, su secretaria de dirección. He visto llegar y desaparecer muchas empresas. Le ayudaré a que la suya se quede.|社長秘書のヒルデです。会社ができては消えるのを何度も見てきました。ここは残せるよう、お手伝いします。|我是您的秘书希尔德。我见过不少公司开张又关门。我会帮您把这家开下去。
Hilde Band, Ihre Chefsekretärin. Ich rechne nach, bevor Sie unterschreiben. Auf Ihren Wunsch auch danach.|Hilde Bell, your executive assistant. I check the sums before you sign. After, too, if you insist.|Hilde Allô, votre secrétaire de direction. Je vérifie les chiffres avant votre signature. Après aussi, si vous insistez.|Hilde Pronto, la sua segretaria di direzione. Controllo i conti prima che firmi. Se insiste, anche dopo.|Hilde Llama, su secretaria de dirección. Hago las cuentas antes de que firme. Si insiste, también después.|社長秘書のヒルデです。署名の前に私が計算します。ご希望なら、署名の後でも。|我是您的秘书希尔德。我在您签字前算账。您要是坚持，签完我也能再算一遍。
Hilde Band, Ihre Chefsekretärin. Sie wählen die Aufträge. Schweigen notiere ich als »Frau Band übernimmt«.|Hilde Bell, your executive assistant. You decide. If you say nothing, I put down “Miss Bell to handle it.”|Hilde Allô, votre secrétaire de direction. Vous décidez. Si vous vous taisez, je note « Mlle Allô s’en charge ».|Hilde Pronto, la sua segretaria di direzione. Decide lei. Se tace, scrivo «se ne occupa la signorina Pronto».|Hilde Llama, su secretaria de dirección. Usted decide. Si no dice nada, anoto «Se encarga la señorita Llama».|社長秘書のヒルデです。決めるのは社長です。ご発言がなければ「秘書に一任」と記録します。|我是您的秘书希尔德。您拍板。您要是不说话，会议记录就写“交希尔德办理”。
Ich bin Hilde, Ihre Chefsekretärin. Ich sage Ihnen, wann das Geld knapp wird. Mein letzter Chef wollte es schriftlich. Vom Gericht.|I’m Hilde, your executive assistant. I’ll warn you when cash gets tight. My last boss wanted it in writing. From the court.|Je suis Hilde, votre secrétaire de direction. Je préviens quand la caisse se vide. Mon ancien patron voulait un écrit. Du tribunal.|Sono Hilde, la sua segretaria di direzione. L’avverto se scarseggiano i soldi. L’ultimo capo lo voleva per iscritto. Dal tribunale.|Soy Hilde, su secretaria de dirección. Aviso si falta dinero. Mi anterior jefe lo quería por escrito. Del juzgado.|社長秘書のヒルデです。資金が苦しくなったらお知らせします。前の社長は書面をご希望でした。裁判所からの。|我是您的秘书希尔德。钱快用光时我会提醒您。上任老板非要看书面通知。法院寄的那种。
`)

const foundingLines={
  0:registerLocale(`
Bezahlt wird erst nach dem Versand. Ich mache Druck beim Kunden. Sie bitte beim Versand. Die Dosen zahlen hier keine Miete.|Payment comes after dispatch. I’ll chase the customer. You chase dispatch. Those tins aren’t paying rent.|On est payé après l’envoi. Je relance le client. À vous de relancer les expéditions. Les boîtes ne paient pas de loyer.|Incassiamo dopo la spedizione. Io sollecito il cliente. Lei solleciti le spedizioni. Qui le scatolette non pagano l’affitto.|Cobramos tras el envío. Yo aprieto al cliente. Usted apriete a expediciones. Las latas no pagan alquiler.|入金は出荷後です。お客さまは私が急かします。社長は出荷係を。缶詰からは家賃を取れませんから。|发货后才收款。我催客户，您催发货。罐头盒堆在这儿可不交房租。
Die Pressen liefern pünktlich. Die Kunden zahlen später. Ich habe schon drei Dosenfabriken durch. Bei Nummer vier führe ich den Kalender.|The presses deliver on time. The customers pay later. I’ve been through three tin factories. At number four, I’m keeping the diary.|Les presses livrent à l’heure. Les clients paient plus tard. J’ai connu trois fabriques de boîtes. À la quatrième, je tiens l’agenda.|Le presse consegnano in orario. I clienti pagano dopo. Ho visto passare tre fabbriche di scatolette. Alla quarta l’agenda la tengo io.|Las prensas cumplen los plazos. Los clientes pagan más tarde. Ya pasé por tres fábricas de latas. En la cuarta llevo yo la agenda.|プレスは時間を守りますが、支払いは後日です。缶の工場はここで四社目。今度こそ日程は私が管理します。|冲床按时交货，客户过后才付款。我待过三家制罐厂了。到了第四家，日程表得由我来管。
Mein letzter Chef ließ die Pressen schneller laufen. Die Dosen standen dann früher im Weg. Ich zeige Ihnen, wo es beim Versand klemmt.|My last boss sped up the presses. The tins got in the way sooner. I’ll show you what’s holding up dispatch.|Mon dernier patron a accéléré les presses. Les boîtes ont encombré le passage plus tôt. Je vous montrerai où ça coince à l’expédition.|Il mio ultimo capo accelerò le presse. Le scatolette furono d’intralcio prima. Le mostrerò dove si bloccano le spedizioni.|Mi último jefe aceleró las prensas. Las latas estorbaron antes. Le enseñaré dónde se atascan los envíos.|前の社長はプレスを速くしました。缶が通路をふさぐのも早まりました。出荷がどこで詰まるか、お見せしますね。|上任老板让冲床提速了。结果罐子更早就堵住了过道。我来带您看看发货卡在哪儿。
Die Pressen schaffen das. Bei 120 Dosen muss der Versand mithalten. Der Kunde hat keine Selbstabholung im Lager gebucht.|The presses can cope. Dispatch has to keep up with 120 tins. The customer hasn’t booked a warehouse tour.|Les presses suivront. Pour 120 boîtes, l’expédition aussi doit suivre. Le client n’a pas réservé de visite de l’entrepôt.|Le presse ce la fanno. Per 120 scatole le spedizioni devono stare al passo. Il cliente non ha prenotato una visita al magazzino.|Las prensas pueden con 120 latas. Expediciones tiene que seguirles el ritmo. El cliente no ha reservado una visita al almacén.|プレスなら120缶は平気です。出荷が追いつくかどうか。お客さまは倉庫見学を申し込んだわけではありません。|冲床做120个罐子不难，发货可得跟上。客户没预约来仓库参观。
Der erste Auftrag ist da, das Blech unterwegs. Sie dürfen erst mal zusehen. Mein voriger Chef hat dafür eine ganze Abteilung gebraucht.|Order in, tinplate on its way. You can watch for a bit. My last boss needed a whole department for that.|La commande est là, le fer-blanc arrive. Vous pouvez observer. Mon ancien patron avait tout un service pour ça.|L’ordine c’è, la latta è in viaggio. Per ora osservi pure. Al mio vecchio capo serviva un reparto intero per quello.|Ya hay pedido y la hojalata está en camino. De momento puede observar. Mi anterior jefe necesitaba un departamento entero para eso.|初注文は受けてあります。ブリキも輸送中。まずは見守ってください。前の社長はそのために部署を一つ作りました。|第一单接好了，马口铁正在路上。您先看看就行。我上任老板专门设了个部门干这事。
`),
  9:registerLocale(`
Der Kunde zahlt früh. Was davon Gewinn ist, zeige ich Ihnen. Mein letzter Chef hielt das für dieselbe Zahl.|The customer pays early. I’ll show you how much is profit. My last boss thought those were the same figure.|Le client paie vite. Je vous montrerai ce qu’il reste en bénéfice. Mon dernier patron croyait que c’était le même chiffre.|Il cliente paga presto. Le mostrerò quanto resta di utile. Il mio ultimo capo pensava fosse la stessa cifra.|El cliente paga pronto. Le enseñaré cuánto queda de beneficio. Mi último jefe creía que era la misma cifra.|入金が早いんです。いくらが利益かは私がご説明します。前の社長は同じ金額だと思っていました。|客户回款早。我会给您算算其中多少是利润。上任老板一直以为这是同一个数。
Sie haben Geld zum Üben. Ich behalte die Aufträge im Blick. Sie behalten die Finger.|There’s cash to learn on. I’ll keep an eye on orders. You keep your fingers.|On a de quoi apprendre. Je garde un œil sur les commandes. Vous gardez vos doigts.|C’è margine per imparare. Io tengo d’occhio gli ordini. Lei si tenga le dita.|Hay margen para aprender. Yo vigilo los pedidos. Usted vigile los dedos.|資金には余裕があります。私が注文を、社長は指を守ってください。|钱够您练手。我盯着订单，您留神手指。
Frühe Zahlung, reichlich Luft. Wenn Ihnen die Zahlen spanisch vorkommen, fragen Sie mich. Ich spreche fließend Buchhaltung.|Early payment, room to breathe. If the figures look like Greek, ask me. I’m fluent in bookkeeping.|Le client paie vite, on respire. Si les chiffres vous semblent du chinois, demandez-moi. Je parle couramment comptabilité.|Il cliente paga presto e si respira. Se i conti le sembrano arabo, chieda a me. Parlo correntemente contabilità.|El cliente paga pronto y hay margen. Si las cifras le suenan a chino, pregúnteme. Hablo contabilidad con fluidez.|入金が早くて余裕があります。数字が外国語に見えたら私にどうぞ。経理語なら母国語です。|回款早，手头宽裕。数字看着像天书，您就问我。我说得一口流利的会计话。
Der erste Kunde zahlt früh. Für den zweiten sorge ich, bevor uns nur noch der schöne Schreibtisch bleibt.|The first customer pays early. I’ll find the second before all we have left is the lovely desk.|Le premier client paie vite. Je trouverai le deuxième avant qu’il ne nous reste que ce joli bureau.|Il primo cliente paga presto. Troverò il secondo prima che resti solo la bella scrivania.|El primer cliente paga pronto. Buscaré al segundo antes de que solo nos quede este bonito escritorio.|最初のお客さまは支払いが早いんです。立派な机しか残らなくなる前に、次のお客さまを探します。|第一位客户回款快。我会早点找好第二位，免得最后只剩一张气派的办公桌。
Der erste Scheck kommt früh genug, um in Ruhe zu lernen. Vorzugsweise aus den Fehlern der anderen.|The first cheque comes early enough to learn at leisure. Ideally from someone else’s mistakes.|Le premier chèque arrive assez tôt pour apprendre tranquillement. De préférence des erreurs des autres.|Il primo assegno arriva presto. Può imparare con calma. Meglio se dagli errori altrui.|El primer cheque llega pronto y podrá aprender con calma. A ser posible, de los errores ajenos.|最初の小切手が早いので、ゆっくり失敗から学べます。できれば他人の失敗から。|第一张支票来得早，您有空慢慢吸取教训。最好是别人的教训。
`),
  16:registerLocale(`
Lassen Sie nach dem Baumwollkauf was für die Löhne übrig. Den Leuten steht Bargeld besser.|Leave some cash for wages after buying the cotton. Money suits the staff better.|Après le coton, gardez de quoi payer les salaires. L’argent va mieux au personnel.|Dopo il cotone lasci qualcosa per le paghe. Ai dipendenti dona di più il contante.|Tras comprar algodón, reserve algo para sueldos. A la plantilla le sienta mejor el dinero.|綿を買った後もお給料の分は残してください。みなさん、現金のほうがお似合いです。|买完棉花记得留点钱发工资。比起棉布，工人们还是觉得现金更合身。
Drei Stationen pro Stoffballen. Fehlt hinten der Nachschub, sehen wir vorne nach. Der Webstuhl ist laut genug, um für alle verdächtig zu sein.|Three stations per bolt. If the last runs dry, check the first. The loom makes enough noise to take the blame for all three.|Trois postes par rouleau. Si le dernier attend, regardez le premier. Le métier à tisser fait assez de bruit pour être accusé de tout.|Tre postazioni per rotolo. Se l’ultima aspetta, guardi la prima. Il telaio fa abbastanza rumore da prendersi tutte le colpe.|Tres puestos por rollo. Si el último espera, mire el primero. El telar hace ruido suficiente para cargar con todas las culpas.|生地は三工程です。最後で品切れなら先頭を確認。織機は音が大きいので、何でもあれのせいにされます。|一卷布要过三道工序。后面断料，先去前面看看。织机动静那么大，什么事大家都先怀疑它。
Bei Textilien rechne ich vor der Unterschrift nach. Mein letzter Chef verkaufte unter Preis. Seine einzige Maßanfertigung war der Schuldenberg.|In textiles I check the sums before you sign. My last boss sold below cost. His only bespoke item was the debt.|Dans le textile, je vérifie les comptes avant signature. Mon ancien patron vendait à perte. Sa seule création sur mesure, c’était sa dette.|Nel tessile faccio i conti prima della firma. Il mio ultimo capo vendeva sottocosto. L’unica cosa su misura erano i debiti.|En el textil hago cuentas antes de firmar. Mi último jefe vendía a pérdida. Lo único que se hizo a medida fueron las deudas.|繊維の契約は署名の前に私が計算します。前の社長は原価割れで売って、借金だけは特注サイズでした。|做纺织，我会在签字前先算账。上任老板总赔本卖货。他唯一量身定做的就是一身债。
Wenn die Stoffschau wartet, schauen Sie zuerst zum Webstuhl. Ich warte seit Jahren auf einen Chef, der das vor dem Maschinenkauf tut.|If inspection is waiting, look at the loom first. I’ve waited years for a boss who does that before buying another machine.|Si le contrôle attend, regardez d’abord le métier à tisser. J’attends depuis des années un patron qui le fasse avant d’acheter une machine.|Se il controllo tessuti aspetta, guardi prima il telaio. Aspetto da anni un capo che lo faccia prima di comprare una macchina.|Si la inspección espera, mire primero el telar. Llevo años esperando a un jefe que lo haga antes de comprar otra máquina.|検反機が待っていたら、まず織機を確認してください。機械を買う前にそうする社長を、私は何年も待っています。|验布机在等料，您先去看看织机。我等一位肯在买机器之前先去看一眼的老板，已经好多年了。
Baumwolle kaufen wir heute. Der Kunde zahlt später. Ich halte die Löhne zurück. In der Kasse, Chef. Nicht auf der Abrechnung.|Cotton today, payment later. I’ll hold back the wages. In the till, boss. Not on the payslips.|On achète le coton aujourd’hui, le client paie plus tard. Je retiens les salaires. Dans la caisse, patron. Pas sur la fiche de paie.|Oggi il cotone, più avanti l’incasso. Trattengo gli stipendi. In cassa, capo. Non in busta paga.|Compramos algodón hoy y cobramos después. Retendré los sueldos. En caja, jefe. No en la nómina.|綿は今日買って、売掛金は後日。お給料は確保しておきます。金庫にですよ。天引きじゃありません。|今天买棉花，客户过些日子才付款。我会把工资扣下来。老板，我说的是留在账上，可不是从工资单上扣。
`),
  1:registerLocale(`
Den Stahl bezahlen wir sofort. Dann warten wir aufs Geld. Ich stelle Sie schon mal der Bank vor.|We pay for steel up front. Then we wait to get paid. I’ll introduce you to the bank now.|L’acier, on le paie comptant. Ensuite on attend le règlement. Je vais déjà vous présenter à la banque.|L’acciaio si paga subito. Poi aspettiamo l’incasso. Intanto le presento il direttore di banca.|El acero lo pagamos al contado. Luego esperamos a cobrar. Le iré presentando al banco.|鋼材は即払いです。それから入金を待ちます。先に銀行にご紹介しておきますね。|钢材要现付。然后我们就等着收款。我先带您去银行认认门。
Vier Stationen für einen Werkzeugkasten. Schauen Sie, wo er liegen bleibt. Wenn Sie überall ausbauen, bleibt nur noch die Bank in Bewegung.|Four stations for a toolbox. See where it gets stuck. Upgrade all four and only the bank will be doing brisk business.|Quatre postes pour une boîte à outils. Voyez où elle s’arrête. Si vous agrandissez tout, seule la banque fera des affaires.|Quattro postazioni per una cassetta. Veda dove si ferma. Se amplia tutto, a lavorare di più sarà solo la banca.|Cuatro puestos por caja de herramientas. Mire dónde se atasca. Si amplía los cuatro, solo el banco hará negocio.|工具箱は四工程です。どこで止まるかを見てください。全部増設すると、忙しくなるのは銀行だけです。|一个工具箱要过四道工序。先看它停在哪儿。要是全都扩建，最忙的就只剩银行了。
Erst Stahl, dann Löhne, dann lange nichts. Und dann zahlt der Kunde. Den Teil mit dem Nichts rechnen wir lieber vorher durch.|First steel, then wages, then a long spell of nothing. Then the customer pays. Let’s cost the nothing first.|D’abord l’acier, puis les salaires, puis longtemps rien. Et enfin le règlement. Calculons d’abord le prix du rien.|Prima l’acciaio, poi le paghe, poi un bel po’ di niente. Infine il cliente paga. Facciamo prima i conti di quel niente.|Primero acero, luego sueldos y después un buen rato de nada. Por fin paga el cliente. Calculemos antes cuánto cuesta esa nada.|まず鋼材、次に給料、しばらく何もなし。やっと入金です。その「何もなし」がいくらか、先に計算しましょう。|先付钢材钱，再发工资，然后好一阵子什么都没有。最后客户才付款。我们先算算这段“什么都没有”值多少钱。
Stahlblech im Lager ist gebundenes Geld. Versuchen Sie mal, am Zahltag ein Stück davon in die Lohntüte zu falten.|Steel sheets in stock tie up cash. Try folding one into a pay envelope on Friday.|La tôle en stock immobilise l’argent. Essayez donc de la plier pour la glisser dans une enveloppe de paie.|La lamiera in magazzino blocca i contanti. Provi a piegarne un foglio per infilarlo in una busta paga.|La chapa almacenada inmoviliza dinero. Pruebe a doblarla para meterla en un sobre de paga.|鋼板の在庫は寝かせたお金です。給料日に一枚折り畳んで、給料袋に入れてみてください。|仓库里的钢板就是压住的资金。发薪日您试试，能不能把它折起来塞进工资袋。
Bevor Sie den zweiten Auftrag unterschreiben, rechne ich das Material durch. Unser Stahlhändler nimmt leider keine guten Aussichten in Zahlung.|Before you sign the second order, I’ll cost the materials. Our steel merchant won’t accept bright prospects as payment.|Avant votre deuxième signature, je chiffre la matière. Notre marchand d’acier refuse les belles perspectives en règlement.|Prima che firmi il secondo ordine faccio i conti del materiale. Il nostro fornitore d’acciaio non accetta buone prospettive in pagamento.|Antes de que firme el segundo pedido calcularé el coste del material. El proveedor de acero no acepta buenas perspectivas como pago.|二件目の契約前に材料費を計算します。鋼材屋さんは明るい見通しでのお支払いを受け付けませんので。|签第二单前我先算算材料费。钢材商说了，光明的前景不能拿来抵货款。
`)
}

registerLocale(`
Versand-Lkw|Delivery truck|Camion d’expédition|Camion spedizioni|Camión de reparto|出荷トラック|发货卡车
Fahrzeuglimit|Vehicle capacity|Capacité du véhicule|Capacità del veicolo|Capacidad del vehículo|車両の積載量|车辆载量
Werks-Lkw|Inter-plant truck|Camion intersites|Camion tra impianti|Camión entre plantas|工場間トラック|厂际卡车
Im Einsatz {0}|In use {0}|En service {0}|In uso {0}|En uso {0}|使用中 {0}|在用 {0}
Modell {0}|Model {0}|Modèle {0}|Modello {0}|Modelo {0}|新モデル {0}|车型 {0}
{0} Stück je Fahrt|{0} units per trip|{0} unités par trajet|{0} pezzi per viaggio|{0} unidades por viaje|1往復{0}個|每趟 {0} 件
{0} Fahrten|{0} trips|{0} trajets|{0} viaggi|{0} viajes|{0}往復|{0} 趟
Ladung je Fahrt|Load per trip|Charge par trajet|Carico per viaggio|Carga por viaje|1回の積載量|每趟载量
{0} % kürzere Fahrzeit|{0}% less travel time|Trajet réduit de {0} %|Viaggio più breve del {0}%|Viaje un {0} % más corto|走行時間が{0}%短縮|行驶时间缩短 {0}%
Gleiche Fahrzeit|Same travel time|Même durée|Stessa durata|Misma duración|走行時間は同じ|行驶时间不变
Versand / Monat|Dispatch / month|Expéditions / mois|Spedizioni / mese|Envíos / mes|月間出荷|每月发货
Ersparnis|Savings|Économie|Risparmio|Ahorro|節約額|节省费用
Gleiche Fahrtkosten bei dieser Ladung.|Same fare for this load.|Même coût pour cette charge.|Stessi costi per questo carico.|Mismo coste para esta carga.|この積荷の運賃は変わりません。|这批货的运费不变。
Keine laufende Fertigung für dieses Fahrzeug.|No active production uses this vehicle.|Aucune production en cours pour ce véhicule.|Nessuna produzione attiva per questo veicolo.|Ninguna producción en curso para este vehículo.|この車両を使う生産はありません。|目前没有使用此车的生产任务。
Schätzung bei voller Beladung.|Estimate at full loads.|Estimation à pleine charge.|Stima a pieno carico.|Estimación a plena carga.|満載時の予測です。|按满载估算。
Bei diesem Tempo bringt mehr Platz keinen höheren Durchsatz.|At this pace, extra space will not increase output.|À ce rythme, plus de place n’augmente pas la cadence.|A questo ritmo, più spazio non aumenta la resa.|A este ritmo, más espacio no aumenta la producción.|このペースでは積載量を増やしても出荷量は変わりません。|按当前速度，增加载量无法提高产量。
Preis|Price|Prix|Prezzo|Precio|価格|价格
Inzahlungnahme|Trade-in|Reprise|Permuta|Valor de entrega|下取り|旧车折价
Bereits im Einsatz|Already in use|Déjà en service|Già in uso|Ya en servicio|使用中|已在使用
`)
