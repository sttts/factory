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
