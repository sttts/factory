'use strict'

// Repeated names in a model family and earlier desk notes point at the original dictionary rows.
for(const card of modelCards.values()) for(const row of card.rows) {
  if(row.length===1) {
    if(!messages.has(row[0])) throw Error('Unknown maker or founder '+row[0])
  } else registerLocale(row.join('|'))
}
for(const note of buyerNotes.values()) {
  const de=note.copy[0]
  note.text=de.startsWith('@')?asides[de.slice(1)]:de
  if(!note.text) throw Error('Missing customer text '+note.id)
  if(note.copy.length>1) registerLocale(note.copy.join('|'))
}
function tradeText(text) {
  for(const line of text.trim().split('\n')) {
    if(!line) continue
    const [key,...row]=line.split('|')
    if(tradeCopy[key]) throw Error('Duplicate letter '+key)
    tradeCopy[key]=row[0]
    registerLocale(row.join('|'))
  }
}
tradeText(`
mail|Kundenpost|Customer letters|Courrier client|Posta clienti|Correo de clientes|顧客便り|客户来信
aside|Randnotiz · unverbindlich|Margin note · optional|Note sans engagement|Nota non vincolante|Nota no vinculante|余白の希望・任意|边注 · 非强制
terms|Es zählen Stückzahl und Termin. Bei Verspätung sinkt der Erlös um 20 %.|Quantity and deadline count. Late delivery reduces revenue by 20%.|Seuls comptent quantité et délai. Retard, recette réduite de 20 %.|Contano quantità e scadenza. In ritardo si incassa il 20% in meno.|Cuentan cantidad y fecha. El retraso reduce el ingreso un 20 %.|数量と納期で判定。遅延時は売上が20％減ります。|只看数量和交期。迟交扣减收入的20%。
decline|Monatsangebot ablehnen|Decline monthly quote|Décliner l'offre du mois|Rifiuta offerta del mese|Rechazar oferta mensual|今月の提示を断る|拒绝本月报价
repeat|Folgeauftrag annehmen|Accept repeat order|Accepter la suite|Accetta nuovo lotto|Aceptar pedido adicional|追加注文を受ける|接下追加订单
more|Größere Folgeserie|Larger follow-up batch|Série supplémentaire élargie|Nuovo lotto maggiore|Nueva serie mayor|追加の増産分|追加大单
late|Zu spät geliefert|Delivered late|Livré en retard|Consegnato in ritardo|Entrega fuera de plazo|納期遅延|逾期交付
met|Pünktlich geliefert|Delivered on time|Livré à temps|Consegnato in tempo|Entrega puntual|納期厳守|准时交货
failed|Aus Warteliste zurückgezogen|Withdrawn from queue|Retiré de la file|Ritirato dalla coda|Retirado de la cola|待ち行列から取り下げ|已撤回排队订单
declined|Angebot abgelehnt|Quote declined|Offre refusée|Offerta respinta|Oferta rechazada|見積もり辞退|已拒绝报价
feature|Aus dem Warenhaus|Department store picks|Au grand magasin|Dai grandi magazzini|En los grandes almacenes|百貨店だより|百货橱窗
test|Auf dem Prüfstand|On the test bench|Au banc d'essai|Al banco di prova|En el banco de pruebas|商品試用記|商品实测
founder|Gegründet von|Founded by|Fondé par|Fondata da|Fundada por|創業者|创办人
missing|Reklamation bei EIKÅ. Das Papier ist da, der Beschlag fehlt. Die Anleitung empfiehlt, zuerst den Beschlag zu suchen.|Complaint at EIKÅ. Paper present, fitting missing. The instructions say to start by finding the fitting.|Réclamation chez EIKÅ. Papier reçu, ferrure absente. La notice recommande de chercher la ferrure pour commencer.|Reclamo da EIKÅ. Carta arrivata, ferramenta assente. Le istruzioni consigliano per prima cosa di cercarla.|Reclamación en EIKÅ. Llegó el papel, falta el herraje. El manual recomienda empezar buscándolo.|エイコーに苦情。紙は届いたのに金具がない。説明書の第一歩は金具を探すこと。|宜咔收到投诉。纸到了，五金件不见了。说明书第一步就是先找到五金件。
trace|Packanleitung prüfen|Check packing sheet|Vérifier la notice|Verifica istruzioni|Revisar instrucciones|梱包説明を確認|核对包装说明
found|Gefunden. EIKÅ hatte den Beutel an die Rückseite der Anleitung geheftet. Unsere Lieferung war vollständig.|Found it. EIKÅ stapled the bag to the back of the instructions. Our delivery was complete.|Trouvé. EIKÅ avait agrafé le sachet au dos de la notice. Livraison complète.|Trovato. EIKÅ aveva spillato il sacchetto dietro le istruzioni. Consegna completa.|Apareció. EIKÅ grapó la bolsa detrás del manual. La entrega estaba completa.|発見。エイコーが説明書の裏に袋を留めていました。納品は完全でした。|找到了。宜咔把小袋钉在说明书背后。我们交货齐全。
shelf|Kleinanzeige. Ein einzelner Regalboden abzugeben. Aufbau laut Anleitung erfolgreich. Bücher freuen sich über Hinweise.|Classified. One spare shelf available. Assembly successful according to instructions. Books await advice.|Petite annonce. Une tablette en trop à céder. Montage réussi selon la notice. Les livres attendent des idées.|Annuncio. Cedesi un ripiano avanzato. Montaggio riuscito da istruzioni. I libri attendono consigli.|Anuncio. Sobra una balda. Montaje correcto según el manual. Los libros esperan sugerencias.|譲ります。棚板一枚。説明書どおり組み立て成功。本の置き場求む。|分类广告。转让多出的一块搁板。按说明已装好，书等着安家。
mirror|Der Nachfolger ist da. Ein Kunde aus der ersten Serie fragt nach Rückspiegeln. Die alte Flotte fährt noch.|The successor is here. A first-series buyer asks for mirrors. The old fleet is still on the road.|La relève est là. Un client de la première série demande des rétroviseurs. La flotte roule encore.|È arrivata la nuova serie. Un cliente della prima serie chiede specchietti retrovisori. La sua flotta è ancora in strada.|Llegó el sucesor. Un cliente de la primera serie pide retrovisores. La flota sigue en marcha.|後継車発売。初代の購入者からミラーの引き合い。旧車はまだ現役です。|新款上市。首代客户求购后视镜。老车队还在跑。
sign1|Meine Brüder bekommen jetzt jedes Jahr ein Foto vom Schild. Von den Zinsen hätten sie es längst neu vergolden lassen können.|My brothers get a photo of the sign every year. The interest alone would have paid for new gold leaf by now.|Mes frères reçoivent une photo de l'enseigne chaque année. Les intérêts auraient déjà payé la dorure.|Mando ai fratelli una foto dell'insegna ogni anno. Coi soli interessi avrebbero pagato la doratura.|Mis hermanos reciben cada año una foto del cartel. Con los intereses ya podrían haberlo dorado de nuevo.|毎年兄弟に看板の写真を送っています。利息だけで金箔を張り直せた頃です。|每年我都寄招牌照片给兄弟们。光利息都够重新镀金了。
sign3|Seit dem letzten Probelauf führt der Nachbar unser Schichtbuch. Er erkennt sogar, wenn wir den Meister vertreten.|Since our last test run the neighbour keeps our shift log. He can even tell when the foreman is away.|Depuis les essais, le voisin tient notre registre. Il reconnaît même le remplaçant du chef.|Dall'ultima prova il vicino tiene il registro turni. Riconosce perfino il sostituto del capo.|Desde la última prueba el vecino lleva el registro. Hasta reconoce al sustituto del encargado.|前の試運転以来、お隣が勤務記録をつけています。職長の代役まで聞き分けます。|上回试车后，邻居替我们记了排班表。连工头换班都听得出来。
finishMet|Die Ware ist da. Das Schaufenster haben wir schon freigeräumt.|The goods are here. We've cleared the window display.|Marchandise reçue. La vitrine est prête.|Merce arrivata. La vetrina è libera.|Llegó la mercancía. Escaparate despejado.|届きました。ショーウィンドーを空けてあります。|货到了，橱窗也腾好了。
packingMet|Pünktlich am Tor. Unsere Packerei lässt grüßen.|At the gate on time. Regards from our packers.|À temps au portail. Salutations de l'emballage.|Puntuali al cancello. Saluti dall'imballaggio.|Puntuales en la puerta. Saludos de embalaje.|門に時間どおり。梱包係からよろしく。|准时到门。包装班问好。
timeMet|Sie haben den Tag getroffen. Ich nehme das zweite Datum aus meinem Kalender.|You made the date. I can erase the backup one.|Délai tenu. J'efface la date de secours.|In tempo. Cancello la data di riserva.|A tiempo. Borro la fecha de reserva.|間に合いました。予備日を消します。|赶上了。我把备用日期划掉。
volumeMet|Nachgezählt. Wir trauen Ihnen jetzt auch die größere Serie zu.|Counted. We trust you with a bigger batch now.|Compté. On vous confierait une série plus grande.|Contati. Ora ci fidiamo per lotti maggiori.|Contado. Ya le confiamos una serie mayor.|数えました。もっと多くてもお願いできそうです。|数过了。大批量也敢托付了。
partsMet|Die Lieferung ist da. Jetzt wird in der Werkstatt ausgepackt.|Delivery received. The shop is unpacking now.|Livraison reçue. L'atelier déballe.|Consegna ricevuta. In officina aprono i colli.|Recibido. El taller está desembalando.|届きました。工場で開梱中です。|交货收到。车间正在拆箱。
toleranceMet|Gut getaktet. Der Prüfer hatte gerade sein Lineal ausgepackt.|Good timing. The inspector had just unpacked the ruler.|Bien synchronisé. Le contrôleur sortait sa règle.|Che tempismo. Il collaudatore aveva appena preso il righello.|Justo a tiempo. El inspector acababa de sacar la regla.|ちょうど検査員が定規を出したところです。|时机刚好。检验员刚掏出尺子。
useMet|Pünktlich. Den Kollegen habe ich schon erzählt, wofür wir das alles brauchen.|On time. I've already told the team what it's all for.|À temps. J'ai déjà dit aux collègues à quoi tout cela servira.|Puntuali. Ai colleghi ho già detto a cosa serve tutto.|A tiempo. Ya expliqué al equipo para qué sirve todo.|時間どおり。用途はもう仲間に話しました。|准时。我已告诉同事这些东西拿来做什么了。
lateReply|Die Lieferung kam nach dem Termin. Wir behalten die Verspätung für den nächsten Abschluss im Kopf.|The shipment was late. We'll remember the delay next time.|Livraison tardive. On s'en souviendra au prochain contrat.|Consegna tardiva. Ce ne ricorderemo al prossimo contratto.|Entrega tardía. Lo recordaremos al volver a contratar.|納期を過ぎました。次回の契約まで覚えておきます。|交货迟了。下次签单我们会记得。
failedReply|Sie hatten uns vorgemerkt. Wir streichen Ihren Namen jetzt auch aus unserem Plan.|You had us pencilled in. We'll cross your name off our schedule too.|Vous nous aviez inscrits. Nous vous rayons aussi du planning.|Ci avevate in lista. Anche noi vi togliamo dal piano.|Nos tenían en la lista. También les borramos del plan.|予約されていたはずです。こちらの予定からも消します。|您原本给我们排了队。我们也把您从计划上划掉了。
declinedReply|Danke für die Absage. So können wir noch rechtzeitig anderswo fragen.|Thanks for declining promptly. We can still ask elsewhere.|Merci pour le refus rapide. On peut encore demander ailleurs.|Grazie della risposta. Siamo in tempo per chiedere altrove.|Gracias por avisar. Aún podemos preguntar en otro sitio.|早めのご辞退で他を当たる時間ができました。|谢谢及时回绝。我们还来得及另找供应商。
history|Beim letzten Mal war es zu spät. Bitte zuerst die Verladung prüfen.|Last time it was late. Please check the loading date first.|En retard la dernière fois. Vérifiez d'abord le chargement.|L'ultima volta in ritardo. Controllate il carico prima.|La última vez hubo retraso. Revisen antes la carga.|前回は遅れました。先に積込日をご確認ください。|上回晚了。先核对装车日期。
`)
registerDialogHelp(`
declineQuote|Lehnt nur dieses Monatsangebot ab. Es entstehen keine Kosten. Automatik nutzt bei Bedarf den freien Markt.|Decline only this month's quote at no cost. Automation can still use the spot market.|Refuse cette offre du mois sans frais. Le marché libre reste disponible en automatique.|Rifiuta solo questa offerta senza costi. Resta il mercato libero in automatico.|Rechaza esta oferta mensual sin coste. El modo automático aún usa el mercado libre.|今月の提示のみ無料で辞退。自動運転は自由市場を使えます。|只拒绝本月这份报价，不收费。自动模式仍可用现货市场。
repeatSale|Nimmt die größere Serie zum angezeigten Preis und Termin an. Die Randnotiz bleibt unverbindlich.|Accept the larger batch at the price and date shown. The note stays optional.|Accepte la série au prix et délai indiqués. La note reste facultative.|Accetta il lotto maggiore al prezzo e termine indicati. Nota facoltativa.|Acepta la serie mayor al precio y fecha indicados. La nota sigue siendo opcional.|表示の価格と納期で増産分を受注。余白の希望は任意です。|按所示价格和交期接下追加订单。边注意见不强制。
findFitting|Prüft die WILLI-Anleitung kostenlos. Weder Rechnung noch Lagerbestand ändern sich.|Check the WILLI instructions for free. Invoice and stock stay unchanged.|Vérifie gratuitement la notice WILLI. Facture et stock inchangés.|Verifica gratis le istruzioni WILLI. Fattura e scorte invariate.|Revisa gratis las instrucciones de WILLI. Factura y existencias no cambian.|ウィリーの説明書を無料で確認。請求と在庫は変わりません。|免费检查威利说明书，不改账单和库存。
`)
