'use strict'

// The first two lines of each shop report describe the problem and the proposed remedy.
const briefingLines={}
function officeSpeech(rows) {
  registerLocale(rows)
  return rows.trim().split('\n').map(line=>line.split('|')[0])
}

briefingLines.door=officeSpeech(`
Chef, kurz Zeit?|A minute, boss?|Une minute, chef ?|Un minuto, capo?|¿Un minuto, jefe?|社長、今いいですか？|老板，有空吗？
Ich bin der Freiwillige. Sagt die Schicht.|I volunteered. So they tell me.|Volontaire, paraît-il.|Volontario, dicono.|Dicen que soy voluntario.|志願したことになってます。|大家说我是自愿来的。
Ich hab da eine Idee.|I’ve got an idea.|J’ai une idée.|Ho un’idea.|Tengo una idea.|提案があります。|我有个主意。
Darf ich kurz stören?|Can I interrupt?|Je peux entrer ?|Posso disturbare?|¿Puedo pasar?|少しよろしいですか？|打扰一下？
Ich bin’s noch mal.|It’s me again.|Encore moi.|Ancora io.|Otra vez yo.|また私です。|又是我。
`)

briefingLines.chat=officeSpeech(`
Zwei plaudern im Durchgang. Der Wagen hört zu.|Two chatting in the doorway. The cart’s listening.|Deux bavardent dans la porte. Le chariot écoute.|Due chiacchierano sulla porta. Il carrello ascolta.|Dos charlan en la puerta. El carro escucha.|通路で二人が雑談中。台車も立ち聞きです。|两人在门口聊天。推车也在旁听。
Eine zweite Tür lässt die Teile durch.|A second door lets parts through.|Une deuxième porte pour les pièces.|Una seconda porta per i pezzi.|Otra puerta para las piezas.|もう一つ扉があれば通れます。|再开扇门就能过了。
Der Klatsch kommt durch. Die Teile nicht.|Gossip gets through. Parts don’t.|Les ragots passent, les pièces attendent.|Passano le voci ma non i pezzi.|Pasan los chismes, las piezas no.|通れるのは噂だけです。|八卦传得过来，零件过不来。
`)

briefingLines.credit=officeSpeech(`
Der Lieferant will Geld. Wir auch.|The supplier wants cash. So do we.|Le fournisseur veut de l’argent. Nous aussi.|Il fornitore vuole soldi. Anche noi.|El proveedor quiere cobrar. Nosotros también.|仕入先も私たちも現金待ちです。|供应商想收钱。我们也是。
Bei der Bank die Zahlungslücke überbrücken.|Bridge the shortfall at the bank.|Couvrez le manque à la banque.|Copra il deficit in banca.|Cubra el déficit en el banco.|不足分を銀行で補いましょう。|向银行借钱周转。
Kein Geld, keine Teile, kein Umsatz.|No cash, no parts, no sales.|Pas d’argent, pas de pièces, pas de ventes.|Niente soldi, niente pezzi, niente vendite.|Sin dinero ni piezas no hay ventas.|お金がなければ部品も売上もなしです。|没钱就没零件，也就没收入。
`)

briefingLines.road=officeSpeech(`
Der kürzeste Weg ist leider dicht.|The shortcut is blocked.|Le raccourci est bouché.|La scorciatoia è bloccata.|El atajo está bloqueado.|近道が塞がっています。|近路堵住了。
Den Weg zum Arbeitsplatz freimachen.|Clear the path to the station.|Libérez le passage vers le poste.|Liberi il passaggio alla postazione.|Despeje el acceso al puesto.|作業場までの経路を空けましょう。|清理通往工位的道路。
Sackgasse. Rückwärts liefern zählt nicht.|Dead end. Reverse deliveries don’t count.|Impasse. Livrer à reculons ne compte pas.|Vicolo cieco. Le consegne al contrario non valgono.|Sin salida. Entregar marcha atrás no cuenta.|行き止まりです。逆走は配達になりません。|死胡同。倒着送可不算。
`)

briefingLines.part=officeSpeech(`
Ein Teil fehlt. Der Rest ist eine Ausstellung.|One part short. The rest is an exhibition.|Une pièce manque. Le reste est une exposition.|Manca un pezzo. Il resto è una mostra.|Falta una pieza. Lo demás es una exposición.|一点不足。残りは展示品です。|差一个零件。其余的成了展品。
Das leere Fach nachfüllen oder zukaufen.|Refill the empty bin or buy parts.|Remplissez le bac ou achetez les pièces.|Riempia il contenitore o acquisti i pezzi.|Reponga o compre las piezas.|空の棚に補充するか外注を。|补满空料箱或外购。
`)

briefingLines.cash=officeSpeech(`
Der Lohn ist pünktlich. Die Kunden üben noch.|Payroll is punctual. Customers are learning.|La paie est à l’heure. Les clients apprennent.|Paghe puntuali. I clienti si allenano.|Nómina puntual. Los clientes practican.|給料は定刻。入金は練習中です。|工资很准时，客户还在学。
Erst die nächsten Zahlungen prüfen.|Check upcoming payments first.|Vérifiez les échéances.|Controlli le scadenze.|Revise los próximos pagos.|次の入出金を確認しましょう。|先查下期收支。
Die Kasse braucht Erste Hilfe.|The till needs first aid.|La caisse réclame les secours.|La cassa chiede soccorso.|La caja pide auxilio.|金庫に応急手当が必要です。|钱箱需要急救。
`)

briefingLines.staff=officeSpeech(`
Der Dienstplan hat ein Loch.|There’s a hole in the rota.|Un trou dans le planning.|C’è un buco nei turni.|Hay un hueco en el turno.|勤務表に穴があります。|排班表有个空缺。
Den freien Posten neu besetzen.|Fill the vacancy.|Pourvoyez le poste.|Copra il posto vacante.|Cubra la vacante.|空きに人を配置しましょう。|补上空岗。
`)

briefingLines.repair=officeSpeech(`
Die Maschine schweigt. Der Meister flucht.|Silent machine. Swearing foreman.|La machine se tait. Le chef jure.|Macchina muta. Il capo impreca.|La máquina calla. El encargado maldice.|機械は沈黙。班長は大声。|机器沉默，工长骂街。
Die Maschine reparieren lassen.|Repair the machine.|Faites réparer la machine.|Faccia riparare la macchina.|Repare la máquina.|機械の修理を。|安排修理机器。
`)

briefingLines.wear=officeSpeech(`
Die Maschine kann jetzt Walzer.|The machine can waltz now.|La machine danse la valse.|La macchina balla il valzer.|La máquina baila el vals.|機械がワルツを覚えました。|机器会跳华尔兹了。
Jetzt warten, bevor sie ausfällt.|Service it before it fails.|Entretenez-la avant la panne.|Faccia manutenzione prima del guasto.|Revísela antes de que falle.|故障する前に整備を。|趁没坏赶紧保养。
Die Maschine klopft lauter als ich.|The machine knocks louder than I do.|La machine frappe plus fort que moi.|La macchina bussa più forte di me.|La máquina llama más fuerte que yo.|機械のノックは私より大きいです。|机器敲得比我还响。
`)

briefingLines.delivery=officeSpeech(`
Die Ware ist unterwegs. Wir warten.|Goods in transit. We’re waiting.|Marchandise en route. On attend.|Merce in viaggio. Aspettiamo.|En tránsito. Esperamos.|荷物は輸送中。こちらは待機中です。|货在路上。我们还在等。
Ankunft prüfen, bevor wir doppelt bestellen.|Check arrival before ordering twice.|Vérifiez l’arrivée avant de recommander.|Controlli l’arrivo prima di riordinare.|Revise la llegada antes de duplicar el pedido.|二重発注の前に到着時刻を確認。|先查到货时间，别重复下单。
`)

briefingLines.material=officeSpeech(`
Die Maschine hat Hunger.|The machine is hungry.|La machine a faim.|La macchina ha fame.|La máquina tiene hambre.|機械は腹ぺこです。|机器饿了。
Bestand prüfen und Nachschub besorgen.|Check stock and arrange supply.|Vérifiez le stock et ravitaillez.|Verifichi le scorte e rifornisca.|Revise existencias y reponga.|在庫を確認し補充を。|查库存并补货。
Der Nachschub macht Mittagspause.|Supplies are on lunch break.|Le ravitaillement déjeune.|Le scorte sono in pausa pranzo.|El suministro está comiendo.|補給は昼休みです。|补给在午休。
`)

briefingLines.out=officeSpeech(`
Wir stapeln Ware statt Geld.|We’re stacking goods instead of cash.|On empile des colis au lieu de billets.|Accatastiamo merce invece di soldi.|Apilamos mercancía en vez de billetes.|現金の代わりに荷物が山積みです。|堆起来的是货，不是钱。
Abholung und Stapler prüfen.|Check pickup and forklift.|Vérifiez enlèvement et chariot.|Controlli ritiro e muletto.|Revise recogida y carretilla.|集荷とフォークリフトを確認。|查提货和叉车。
`)

briefingLines.busy=officeSpeech(`
Alle warten auf denselben Arbeitsplatz.|Everyone’s waiting on one station.|Tous attendent le même poste.|Tutti aspettano la stessa postazione.|Todos esperan el mismo puesto.|皆が同じ工程を待っています。|大家都在等同一个工位。
Hier entlasten und davor einen Puffer anlegen.|Help here and add a buffer upstream.|Renforcez ce poste et ajoutez un tampon en amont.|Dia aiuto qui e aggiunga una scorta a monte.|Refuerce este puesto y añada un colchón antes.|ここに応援を。手前に在庫を置きましょう。|增援这里，前面设缓冲。
Hier wird der Takt geschlagen. Sehr gemütlich.|This sets the pace. A leisurely one.|Ici on donne le rythme. Tout doucement.|Qui si dà il ritmo. Con calma.|Aquí se marca el ritmo. Sin prisas.|ここがペースメーカーです。のんびりと。|这里掌握节奏。慢悠悠的。
`)

briefingLines.patent=officeSpeech(`
Die Erfindung liegt noch in der Schublade.|Our invention is still in a drawer.|L’invention dort au tiroir.|L’invenzione è nel cassetto.|El invento sigue en el cajón.|発明はまだ引き出しの中です。|发明还在抽屉里。
Patent vor Fristablauf beantragen.|File before the deadline.|Déposez le brevet à temps.|Depositi il brevetto in tempo.|Solicite la patente a tiempo.|期限内に特許申請を。|在截止前申请专利。
`)

briefingLines.make=officeSpeech(`
Wir kaufen {0} für {1} im Großhandel. Ein Stück kostet {2}.|We buy {0} for {1} from the wholesaler at {2} each.|Pour les {1}, nous achetons des {0} au grossiste à {2} pièce.|Per {1} compriamo {0} dal grossista a {2} al pezzo.|Para fabricar {1} compramos {0} al mayorista a {2} por unidad.|{1}用の{0}は卸売業者から1個{2}で仕入れています。|我们为生产{1}从批发商采购{0}，每件{2}。
Sollen wir {0} für {1} selbst fertigen? Ich habe Lohn und Maschinen mitgerechnet.|Should we make {0} for {1} ourselves? I’ve included wages and equipment.|Et si on fabriquait les {0} pour les {1} ici ? J’ai compté les salaires et les machines.|Produciamo noi {0} per {1}? Ho incluso salari e macchinari.|¿Fabricamos aquí los componentes de {1} ({0})? He incluido los salarios y las máquinas.|{1}用の{0}を内製しませんか？ 人件費と設備費も計算しました。|要自己生产{1}所需的{0}吗？我把工资和机器费用都算进去了。
`)

briefingLines.air=officeSpeech(`
Wir finden uns am Husten.|We find each other by the coughing.|On se repère à la toux.|Ci troviamo dalla tosse.|Nos ubicamos por la tos.|せきで仲間を探せます。|我们靠咳嗽声找人。
Abluft bis zum Schornstein prüfen.|Check exhaust up to the chimney.|Vérifiez l’extraction jusqu’à la cheminée.|Controlli lo scarico fino al camino.|Revise la extracción hasta la chimenea.|煙突までの排気管を確認。|查到烟囱的排气管。
`)

briefingLines.heat=officeSpeech(`
Das Thermometer will Gefahrenzulage.|The thermometer wants hazard pay.|Le thermomètre réclame une prime de risque.|Il termometro chiede l’indennità di rischio.|El termómetro pide un plus de riesgo.|温度計が危険手当を要求中です。|温度计都要高温补贴了。
Tempo senken und heiße Luft absaugen.|Slow down and extract hot air.|Ralentissez et aspirez l’air chaud.|Rallenti e aspiri l’aria calda.|Baje el ritmo y extraiga el aire caliente.|減速して熱気を排出しましょう。|减速并排出热气。
`)

briefingLines.shift=officeSpeech(`
Die Schicht ist mit der Schicht unzufrieden.|Our shift dislikes this shift.|L’équipe en a assez des horaires.|Il turno non sopporta il turno.|Al turno no le gusta el turno.|勤務条件に不満が出ています。|大伙对班次不满意。
Arbeitszeit und Lohnniveau prüfen.|Review hours and pay.|Vérifiez horaires et salaires.|Verifichi orari e paghe.|Revise horario y sueldos.|勤務時間と賃金の確認を。|查看工时和工资。
`)

registerLocale(`
Besuch in der Direktion|At the office door|Visite à la direction|Visita in direzione|Visita a dirección|社長室への来客|经理室来访
Klopf, klopf!|Knock, knock!|Toc, toc !|Toc toc!|¡Toc, toc!|コンコン！|咚咚！
Reinlassen|Come in|Entrez|Avanti|Adelante|どうぞ|请进
Abwimmeln|Send away|Renvoyer|Mandalo via|Despachar|追い返す|打发走
Zeig mir das!|Show me!|Montrez-moi !|Fammi vedere!|¡Enséñame!|見せて！|带我看看！
Was schlägst du vor?|What do you suggest?|Que proposez-vous ?|Cosa proponi?|¿Qué propones?|提案は？|有什么建议？
Danke!|Thanks!|Merci !|Grazie!|¡Gracias!|ありがとう！|谢谢！
Weg planen|Plan route|Tracer le passage|Pianifica percorso|Trazar ruta|経路を計画|规划路线
Beauftragt|Ordered|Commandé|Ordinato|Encargado|手配済み|已安排
Kurzen Bericht anhören, dann direkt handeln oder eine Prämie geben.|Hear the report, then act or give a bonus.|Écoutez, puis agissez ou offrez une prime.|Ascolta, poi intervieni o dai un premio.|Escucha y actúa o da una prima.|報告を聞き、対応や報奨を選べます。|听汇报后可直接处理或发奖金。
Öffnet das passende Fenster. Der Vorschlag bleibt sichtbar.|Open the relevant window. The suggestion stays visible.|Ouvre la fenêtre utile et garde le conseil visible.|Apri il pannello e mantieni visibile il consiglio.|Abre el panel y conserva el consejo.|提案を残したまま関連画面を開きます。|保留建议并打开相关窗口。
Tür für den angezeigten Preis in Auftrag geben.|Order the door at the displayed price.|Commander la porte au prix indiqué.|Ordina la porta al prezzo indicato.|Encargar la puerta al precio indicado.|表示価格で扉を発注。|按标价下单建门。
Wartung zum angezeigten Preis beauftragen.|Order service at the displayed price.|Commander la maintenance au prix indiqué.|Ordina la manutenzione al prezzo indicato.|Encargar mantenimiento al precio indicado.|表示価格で整備を依頼。|按标价安排保养。
Den Bericht anhören. Das Spiel bleibt pausiert.|Hear the report. Play stays paused.|Écouter le rapport en pause.|Ascolta il rapporto in pausa.|Escuchar sin reanudar.|一時停止のまま報告を聞く。|暂停听取汇报。
Bei anhaltendem Problem noch einmal anklopfen lassen.|Allow one reminder if the issue persists.|Autoriser un rappel si le problème persiste.|Un solo promemoria se il problema persiste.|Un aviso más si persiste el problema.|問題が続けば一度だけ再訪。|问题持续时再提醒一次。
Fortschicken. Das kostet Vertrauen.|Send away at a cost to trust.|Renvoyer et perdre de la confiance.|Manda via e perdi fiducia.|Despachar y perder confianza.|追い返すと信頼が下がる。|打发走会降低信任。
Den Engpass in der Halle zeigen.|Highlight the bottleneck in the hall.|Montrer le goulot dans l’atelier.|Mostra il collo di bottiglia.|Mostrar el cuello de botella.|工場のボトルネックを表示。|标出车间瓶颈。
Zurück zum Gespräch.|Return to the conversation.|Revenir à la discussion.|Torna al colloquio.|Volver a la conversación.|会話に戻る。|返回谈话。
Lösung anhören und über eine Prämie entscheiden.|Hear the proposal and decide on a bonus.|Écouter la solution et décider de la prime.|Ascolta la proposta e decidi il premio.|Escuchar y decidir la prima.|提案を聞いて報奨を決める。|听取建议并决定奖金。
Loben stärkt das Vertrauen und kostet nichts.|Praise builds trust for free.|Féliciter renforce la confiance gratuitement.|Lodare aumenta la fiducia gratis.|Agradecer mejora la confianza gratis.|無料で褒めて信頼を高める。|表扬能增进信任，无需花钱。
Sofort auszahlen. Das stärkt Vertrauen und Stimmung.|Pay now to improve trust and morale.|Payer pour renforcer confiance et moral.|Paga ora per migliorare fiducia e umore.|Pagar para subir confianza y ánimo.|即時支給で信頼と士気が上がる。|立即发放，提高信任和士气。
`)

briefingLines.grateful=officeSpeech(`
Das kommt in die Kaffeekasse. Unter strengster Bewachung.|Coffee fund. Under armed guard.|Pour le café. Sous haute surveillance.|Fondo caffè. Sorvegliatissimo.|Para el café. Bajo máxima vigilancia.|コーヒー代です。厳重に保管します。|存进咖啡基金。严加看管。
Die Idee hatte ich beim Frühstück. Morgen frühstücke ich zweimal.|I had the idea over breakfast. Tomorrow I’ll have two.|L’idée m’est venue au petit déjeuner. Demain j’en prends deux.|L’idea è nata a colazione. Domani ne faccio due.|Se me ocurrió desayunando. Mañana desayuno dos veces.|朝食中の思いつきです。明日は二回食べます。|早饭时想到的。明天吃两顿早饭。
Jetzt glaubt mir die Buchhaltung sogar den Hinweg.|Now accounts will believe I walked up here.|La comptabilité va enfin croire à mon déplacement.|Ora la contabilità crederà alla trasferta.|Ahora contabilidad se creerá el viaje.|これで経理も出張を信じてくれます。|这回财务总该信我跑了这趟了。
Ich geh die Treppe runter. Schweben fällt auf.|I’ll take the stairs. Floating would draw attention.|Je prends l’escalier. Flotter, ça se voit.|Prendo le scale. Volare darebbe nell’occhio.|Bajaré por las escaleras. Flotar se nota.|階段で戻ります。浮かれて飛ぶと目立つので。|还是走楼梯吧。飘下去太显眼了。
`)

registerLocale(`
Die anderen schulden mir jetzt einen Kaffee. Sie haben zugehört!|They owe me a coffee now. You listened!|On me doit un café. Vous avez écouté !|Mi devono un caffè. Mi ha ascoltato!|Me deben un café. ¡Me escuchó!|話を聞いてくれたので賭けに勝ちました！|您真听了！大伙欠我杯咖啡了。
Dann sag ich unten, die Tür geht in beide Richtungen auf.|I’ll tell them the door opens both ways.|Je leur dirai que la porte s’ouvre dans les deux sens.|Dirò che la porta si apre in entrambi i sensi.|Les diré que la puerta abre en ambos sentidos.|この扉は両方に開くって伝えます。|我去告诉大伙，这门两边都能开。
Ich richte es der Schicht aus. Auch der Nachtschicht im Pausenraum.|I’ll tell the shift. Even the night shift in the break room.|Je le dirai à l’équipe. Même à celle qui dort en salle de pause.|Lo dirò al turno. Anche a chi dorme in sala pausa.|Avisaré al turno. Hasta a los que duermen en la sala de descanso.|皆に伝えます。休憩室で寝ている夜勤組にも。|我会转告全班。包括休息室里睡觉的夜班。
`)

briefingLines.snubbed=officeSpeech(`
Beim nächsten Mal schicke ich eine Ansichtskarte.|Next time I’ll send a postcard.|La prochaine fois, une carte postale.|La prossima volta mando una cartolina.|La próxima vez mandaré una postal.|今度は絵はがきにします。|下次寄明信片吧。
Gut. Dann weiß ich jetzt, wofür die Tür da ist.|Right. Now I know what the door is for.|Bon. Je sais à quoi sert la porte.|Bene. Ora so a cosa serve la porta.|Bien. Ya sé para qué sirve la puerta.|なるほど。扉の意味が分かりました。|好吧。现在知道这门是干什么的了。
Das nächste Problem kommt allein hoch.|The next problem can walk up on its own.|Le prochain problème montera seul.|Il prossimo problema salirà da solo.|El próximo problema subirá solo.|次の問題には自分で来てもらいます。|下个问题让它自己上楼吧。
`)

/* Personal requests have two ordinary readings and one for someone at the end of their tether. */
briefingLines.raise=officeSpeech(`
Was ich heute kann, kostet auf dem Arbeitsmarkt mehr. Ich hätte gern eine Lohnerhöhung.|My skills are worth more on the job market now. I’d like a raise.|Avec mon savoir-faire, je gagnerais plus ailleurs. Je voudrais une augmentation.|Con quello che so fare oggi guadagnerei di più altrove. Vorrei un aumento.|Con lo que sé hacer hoy ganaría más en otra parte. Quiero un aumento.|今の腕なら、よそでもっと稼げます。昇給をお願いします。|凭我现在的手艺，换个厂能挣更多。我想加薪。
Ich hab die Stellenanzeigen gelesen. Könnten wir meinen Lohn auch mal auf den neuesten Stand bringen?|I read the job ads. Could we bring my pay up to date too?|J’ai lu les offres d’emploi. On pourrait actualiser mon salaire aussi ?|Ho letto gli annunci. Possiamo aggiornare anche la mia paga?|He leído los anuncios de empleo. ¿Podemos poner al día también mi sueldo?|求人欄を読みました。私の給料もそろそろ改訂しませんか？|我看了招聘广告。我的工资是不是也该更新一下了？
Für den Lohn finden Sie nicht mal meinen Ersatz. Ich will mehr Geld!|You couldn’t even replace me at this rate. I want a raise!|À ce tarif, vous ne trouverez même pas qui me remplacer. Je veux une augmentation !|Con questa paga non trova nemmeno chi mi sostituisce. Voglio un aumento!|Por este sueldo ni siquiera encontrará quien me sustituya. ¡Quiero un aumento!|この給料じゃ代わりの人も来ませんよ。賃上げしてください！|这点工资，您连个顶替我的人都招不到。我要加薪！
`)

const payReasons={
  newcomer:'Gleiche Arbeit, gleiche Sterne. Nur bei der Einstellung hätte ich wohl später kommen sollen.',
  promotion:'Den Lehrgang habe ich bestanden. Mein Lohn muss ihn wohl wiederholen.',
  rival:'Die Konkurrenz hat mir ein Angebot gemacht. Ich wäre lieber hier mehr wert.'
}
registerLocale(`
Gleiche Arbeit, gleiche Sterne. Nur bei der Einstellung hätte ich wohl später kommen sollen.|Same job, same stars. Looks like I should’ve been late for my first day.|Même travail, mêmes étoiles. J’aurais dû arriver en retard le jour de l’embauche.|Stesso lavoro, stesse stelle. Dovevo presentarmi più tardi al colloquio.|Mismo trabajo, mismas estrellas. Debí llegar tarde a la entrevista.|仕事も星の数も同じ。入社は遅い方が得だったんですね。|活儿一样，星级一样。早知道我也晚点来报到了。
Den Lehrgang habe ich bestanden. Mein Lohn muss ihn wohl wiederholen.|I passed the course. My pay seems to be repeating it.|J’ai réussi la formation. Mon salaire redouble.|Io ho passato il corso. La mia paga è stata rimandata.|Yo aprobé el curso. Mi sueldo repite.|研修は合格です。給料の方は追試らしいです。|培训我过了，工资还得补考。
Die Konkurrenz hat mir ein Angebot gemacht. Ich wäre lieber hier mehr wert.|The competition made me an offer. I’d rather be worth more here.|La concurrence m’a fait une offre. Je préférerais valoir plus ici.|La concorrenza mi ha fatto un’offerta. Preferirei valere di più qui.|La competencia me ha hecho una oferta. Preferiría valer más aquí.|よそから話が来ましてね。できれば、ここで高く買ってほしいんです。|对家给我开了价。我更愿意在这儿涨点身价。
Lohn erhöhen|Grant raise|Accorder la hausse|Concedi l’aumento|Conceder aumento|昇給を決定|确认加薪
Gehaltserhöhung|Pay raise|Augmentation|Aumento di stipendio|Aumento de sueldo|昇給|加薪
Letzte Erhöhung|Last raise|Dernière hausse|Ultimo aumento|Último aumento|前回の昇給|上次加薪
Nur diesen Grundlohn erhöhen. Die erste Zahlung erfolgt am nächsten Zahltag.|Raise this person’s base pay only. It starts with the next payday.|Seul ce salaire de base augmente, dès la prochaine paie.|Aumenta solo questa paga base, dalla prossima busta paga.|Sube solo este sueldo base a partir de la próxima nómina.|この人の基本給だけを上げます。次の給料日から反映されます。|只提高此人的基本工资，从下个发薪日起生效。
Zurück zu den Beträgen. Der Lohn bleibt unverändert.|Go back to the amounts without changing pay.|Revoir les montants sans modifier le salaire.|Torna agli importi senza cambiare la paga.|Volver a los importes sin cambiar el sueldo.|昇給額の選択に戻ります。給与は変わりません。|返回金额选择，工资保持不变。
Ohne Lohnänderung zurück an die Arbeit.|Return to work without changing pay.|Reprendre le travail sans modifier le salaire.|Torna al lavoro senza cambiare la paga.|Volver al trabajo sin cambiar el sueldo.|給与を変えずに仕事に戻ります。|工资不变，返回岗位。
`)

briefingLines.relief=officeSpeech(`
Der zweite Platz ist leer. Ich springe ständig hin und her. Können wir jemanden dazuholen?|The other station’s empty. I keep running between the two. Can we get someone in?|L’autre poste est vide. Je fais la navette sans arrêt. On peut embaucher ?|L’altra postazione è vuota. Faccio la spola tutto il giorno. Possiamo assumere qualcuno?|El otro puesto está vacío. No paro de ir y venir. ¿Podemos contratar a alguien?|隣の持ち場に誰もいなくて、行ったり来たりです。一人増やせませんか？|旁边的岗位空着，我一直两头跑。能再招个人吗？
Mein Schatten besetzt jetzt den zweiten Platz. Er packt nur leider nicht mit an. Ich brauche Verstärkung.|My shadow’s covering the other station. It’s all thumbs. I need a hand.|Mon ombre tient l’autre poste. Elle ne lève pas le petit doigt. Il me faut du renfort.|All’altra postazione ho messo la mia ombra. Non muove un dito. Mi serve aiuto.|Mi sombra cubre el otro puesto. No mueve ni un dedo. Necesito ayuda.|隣は私の影に任せました。指一本動かしてくれません。助っ人をください。|我让影子去顶旁边的岗了。它一根手指都不动。得给我加个人手。
Ich schaffe die Arbeit für zwei nicht mehr! Besetzen Sie endlich die freie Stelle!|I can’t keep doing two jobs! Fill that vacancy already!|Je n’en peux plus de travailler pour deux ! Pourvoyez enfin ce poste !|Non ce la faccio più a lavorare per due! Copra quel posto vacante!|¡No puedo seguir trabajando por dos! ¡Cubra ya la vacante!|もう二人分は働けません！早く空いた持ち場に人を入れてください！|我干不动两个人的活了！赶紧把空缺补上！
`)

briefingLines.mentor=officeSpeech(`
Nebenan fehlt noch Übung. Ich erkläre jeden Handgriff und komme selbst kaum hinterher. Ein Lehrgang würde uns beiden helfen.|My neighbour needs practice. I explain every step and can barely keep up. Training would help us both.|À côté, il manque de la pratique. J’explique chaque geste et je prends du retard. Une formation nous aiderait tous les deux.|Alla postazione accanto manca pratica. Spiego ogni gesto e resto indietro. Un corso aiuterebbe entrambi.|Al lado falta práctica. Explico cada paso y apenas doy abasto. Un curso nos ayudaría a los dos.|隣の人はまだ不慣れで、一つずつ教えると自分の仕事が遅れます。研修があれば二人とも助かります。|旁边的同事还不熟练。每一步都得我教，自己的活快跟不上了。安排一次培训对我们俩都有好处。
Ich geb nebenbei Unterricht. Die Arbeit hat sich leider nicht vom Unterricht freistellen lassen. Wie wär’s mit einem Lehrgang?|I’m teaching on the side. My work hasn’t been excused from class. How about a training course?|Je donne des cours en plus de mon travail. Lui n’a pas de mot d’excuse. On prévoit une formation ?|Faccio anche da insegnante. Il lavoro però non ha portato la giustificazione. Che ne dice di un corso?|También doy clases. Por desgracia, mi trabajo no tiene justificante para faltar. ¿Qué tal un curso?|仕事の合間に先生もしています。でも仕事のほうは休んでくれません。研修はどうです？|我还兼着教员，可我的活儿又不会请假。安排个培训班怎么样？
Ich kann nicht dauernd nebenan nachbessern und meine Arbeit schaffen! Wir brauchen endlich einen Lehrgang!|I can’t keep fixing the work next door and doing mine! Send my teammate for training!|Je ne peux pas tout reprendre à côté et faire mon travail ! Envoyez mon collègue en formation !|Non posso rifare il lavoro accanto e finire il mio! Mandate il collega a un corso!|¡No puedo corregir todo lo de al lado y hacer mi trabajo! ¡Mande a mi compañero a un curso!|隣の手直しばかりで自分の仕事が終わりません！相棒を研修に出してください！|我总得替旁边的人返工，自己的活还怎么干！让同事去培训吧！
`)

registerLocale(`
Kündigung|Dismissal|Licenciement|Licenziamento|Despido|解雇予告|解雇通知
Eigenkündigung|Resignation|Démission|Dimissioni|Dimisión|退職届|辞职通知
Kündigungsfrist|Notice period|Préavis|Preavviso|Preaviso|予告期間|通知期
Ja, kündigen|Give notice|Notifier le départ|Conferma licenziamento|Confirmar despido|解雇を予告|确认通知
Aktueller Monatslohn|Current monthly pay|Salaire mensuel actuel|Paga mensile attuale|Sueldo mensual actual|現在の月給|当前月薪
Üblicher Monatslohn|Typical monthly pay|Salaire mensuel usuel|Paga mensile di riferimento|Sueldo mensual habitual|月給の相場|通常月薪
Monatslohn erhöhen|Raise monthly pay|Augmenter le salaire mensuel|Aumenta la paga mensile|Subir el sueldo mensual|月給を上げる|提高月薪
Forderung ablehnen|Decline request|Refuser la demande|Respingi la richiesta|Rechazar petición|要求を断る|拒绝要求
100 % entsprechen dem üblichen Monatslohn bei gleicher Qualifikation und Schichtlänge.|100% is the usual monthly pay for the same skill level and shift length.|100 % correspond au salaire mensuel habituel à qualification et durée de travail égales.|Il 100% è la paga mensile abituale a parità di qualifica e durata del turno.|El 100 % es el sueldo mensual habitual para el mismo nivel de cualificación y la misma duración de turno.|同じ技能レベルと勤務時間での標準月給を100%とします。|100% 表示技能水平和班次时长相同的员工的通常月薪。
Kündigungsrisiko unverändert. Teamstimmung {0} %, kritisch unter {1} %.|Resignation risk unchanged. Team morale is {0}%. Below {1}% is critical.|Risque de démission inchangé. Moral de l’équipe à {0} %, seuil critique sous {1} %.|Rischio di dimissioni invariato. Morale del gruppo al {0}%, critico sotto il {1}%.|Riesgo de renuncia sin cambios. Ánimo del equipo al {0} %, crítico por debajo del {1} %.|離職リスクは変わりません。チームの士気は{0}%です。{1}%を下回ると危険です。|辞职风险不变。团队士气为 {0}%，低于 {1}% 时有辞职风险。
Die Forderung ablehnen. Das kostet Vertrauen.|Turn down the request at a cost to trust.|Refuser la demande réduit la confiance.|Respingere la richiesta riduce la fiducia.|Rechazar la petición reduce la confianza.|要求を断ると信頼が下がります。|拒绝要求会降低信任。
`)

// Older journals still contain the original, longer lines.
registerLocale(`
Das sieht auf dem Lohnzettel gleich viel besser aus.|That’ll look much better on my payslip.|Voilà qui sera plus joli sur ma fiche de paie.|Così la busta paga avrà un aspetto migliore.|Eso quedará mucho mejor en mi nómina.|給料明細を見るのが楽しみです。|这下工资条好看多了。
Gut. Dann kann ich bald wieder meine eigene Arbeit machen.|Good. Soon I’ll be able to get back to my own work.|Bien. Je vais bientôt pouvoir me consacrer à mon travail.|Bene. Presto potrò tornare al mio lavoro.|Bien. Pronto podré volver a lo mío.|よかった。もうすぐ自分の仕事に専念できます。|好，我很快就能专心干自己的活了。
Endlich sind wir wieder zu zweit!|There are two of us again at last!|Enfin, on est de nouveau deux !|Finalmente siamo di nuovo in due!|¡Por fin volvemos a ser dos!|やっと二人に戻れます！|终于又是两个人了！
Danke. Ich halte die Augen nach der Bewerbung offen.|Thanks. I’ll watch for the application.|Merci. Je vais guetter la candidature.|Grazie. Terrò d’occhio le candidature.|Gracias. Estaré pendiente de la solicitud.|ありがとう。応募を楽しみにしています。|谢谢。我会留意应聘信的。
Aha. Dann weiß ich, woran ich bin.|Right. Now I know where I stand.|Bon. Je sais à quoi m’en tenir.|Ah. Ora so come stanno le cose.|Ya veo. Ahora sé a qué atenerme.|そうですか。よくわかりました。|好吧。我心里有数了。
`)

const briefingOutcomes={
  thanks:'Für den Tipp gelobt',dismiss:'Abgewimmelt',decline:'Bitte abgelehnt',coach:'Lehrgang bewilligt',
  recruit:'Verstärkung eingestellt',advert:'Stelle ausgeschrieben'
}
registerLocale(`
{0} Prämie erhalten|Received a {0} bonus|Prime de {0} reçue|Premio di {0} ricevuto|Prima de {0} recibida|報奨金 {0} を受領|收到 {0} 奖金
Monatslohn +{0}|Monthly pay +{0}|Salaire mensuel +{0}|Paga mensile +{0}|Sueldo mensual +{0}|月給 +{0}|月薪 +{0}
Für den Tipp gelobt|Praised for the tip|Merci pour le conseil|Elogio per l’idea|Elogio por la idea|提案を称賛|建议获表扬
Abgewimmelt|Turned away|Porte close|Porta in faccia|Sin audiencia|門前払い|吃了闭门羹
Bitte abgelehnt|Request denied|Demande refusée|Richiesta respinta|Petición rechazada|要望を却下|请求未获批准
Lehrgang bewilligt|Training approved|Formation accordée|Corso approvato|Curso aprobado|研修を承認|培训获批
Verstärkung eingestellt|Extra help hired|Renfort recruté|Rinforzo assunto|Refuerzo contratado|増員決定|已聘帮手
`)

// A decision and its reaction each get one line on the shelf.
const briefingRemarks={
  five:officeSpeech(`
Fünf Mark! Die Idee hat sich rentiert.|Five marks! That idea paid off.|Cinq marks ! Idée rentable.|Cinque marchi! Bella idea.|¡Cinco marcos! Buena idea.|ひらめき一つで五マルク！|五马克！这主意值了。
Das macht zwei Ideen pro Zehner.|Two ideas to the tenner.|Deux idées pour dix marks.|Due idee ogni dieci marchi.|Dos ideas por diez marcos.|十マルクで案が二つか。|十马克就能买两条主意。
Kaffee für alle. Kleine Tassen.|Coffee for all. Small cups.|Café pour tous. Petites tasses.|Caffè per tutti. Tazze piccole.|Café para todos. Tazas pequeñas.|全員にコーヒー。小さいカップで。|大家都喝咖啡。用小杯。
Die nächste Idee gibt’s im Sechserpack.|Next time I’ll sell a six-pack.|La prochaine fois, par six.|La prossima volta, confezione da sei.|La próxima vez, media docena.|次は六個入りです。|下回六个一包。
Jetzt hat die Kaffeekasse Eigenkapital.|The coffee fund has equity.|Le café a ses fonds propres.|Il caffè ha capitale proprio.|El café ya tiene capital propio.|コーヒー基金に自己資本が！|咖啡基金有本金了。
`),
  twenty:[briefingLines.grateful.at(-1),...officeSpeech(`
Für zwanzig hab ich noch eine Idee.|For twenty I have another idea.|Pour vingt, j’ai une autre idée.|Per venti ho un’altra idea.|Por veinte tengo otra idea.|二十ならもう一案あります。|给二十，我还有个主意。
Die Schicht kriegt Kuchen. Mit Sahne.|Cake for the shift. With cream.|Gâteau pour l’équipe. Avec crème.|Torta per il turno. Con panna.|Tarta para el turno. Con nata.|班のみんなにケーキ。クリーム付きで。|全班吃蛋糕。加奶油。
Bitte noch mal. Hilde war gerade raus.|Again? Hilde just stepped out.|Bis ! Hilde vient de sortir.|Bis! Hilde è appena uscita.|Otra vez. Hilde acaba de salir.|もう一度。ヒルデが席を外してた。|再说一遍吧，希尔德刚出去。
Ich nehm den Zettel mit. Als Beweis.|I’ll keep the slip. As proof.|Je garde le reçu. Comme preuve.|Tengo la ricevuta. Come prova.|Me llevo el recibo. Como prueba.|伝票をもらいます。証拠に。|单子我带走了。留个证据。
Jetzt lohnt sich sogar der Aufstieg.|Even the climb was worth it.|Même la montée valait le coup.|Valeva la pena fare le scale.|Hasta valió la pena subir.|階段を上った甲斐がありました。|这趟楼梯爬得值。
`)],
  thanks:officeSpeech(`
Hilde, das Lob bitte in zweifacher Form.|Hilde, two copies of that praise.|Hilde, le compliment en double.|Hilde, l’elogio in duplice copia.|Hilde, el elogio por duplicado.|ヒルデ、そのお褒めの言葉を二部。|希尔德，表扬信请印两份。
Die Schicht schuldet mir einen Kaffee.|The shift owes me a coffee.|L’équipe me doit un café.|Il turno mi deve un caffè.|El turno me debe un café.|班のみんな、コーヒー一杯ね。|全班欠我一杯咖啡。
Das rahm ich mir ein.|I’ll frame that.|Je vais l’encadrer.|Lo incornicio.|Lo voy a enmarcar.|額に入れて飾ります。|我要把它裱起来。
Ich richte es der Nachtschicht aus.|I’ll tell the night shift.|Je le dirai à l’équipe de nuit.|Lo dico al turno di notte.|Se lo diré al turno de noche.|夜勤組にも伝えます。|我转告夜班。
`),
  dismiss:[briefingLines.snubbed.at(-1),...officeSpeech(`
Dann eben per Rohrpost.|Pneumatic post it is.|Alors, par pneumatique.|Allora per posta pneumatica.|Pues por correo neumático.|では気送管で。|那就用气动管道寄吧。
Beim nächsten Mal klopft die Presse.|Next time the press can knock.|La presse frappera elle-même.|La prossima volta bussa la pressa.|La próxima vez llama la prensa.|次はプレス機にノックさせます。|下次让冲床来敲门。
`)],
  raise:officeSpeech(`
Endlich lohnt sich der Zahltag.|Payday is worth the wait now.|Enfin une paie qui vaut le coup.|Ora vale la pena aspettare la paga.|Ahora sí compensa esperar la paga.|給料日が楽しみになりました。|发薪日终于有盼头了。
Die Stellenanzeigen können warten.|The job ads can wait.|Les offres d’emploi attendront.|Gli annunci possono aspettare.|Los anuncios pueden esperar.|求人欄は後回しでいいや。|招聘广告先不看了。
Den Lohnzettel les ich jetzt zweimal.|I’ll read my payslip twice.|Je lirai ma fiche de paie deux fois.|Leggerò la busta paga due volte.|Leeré la nómina dos veces.|明細を二度読みします。|工资条我要读两遍。
`),
  coach:officeSpeech(`
Dann hab ich bald wieder Feierabend.|Soon I’ll get to clock out too.|Je vais pouvoir finir à l’heure.|Presto stacco anch’io.|Pronto podré fichar la salida.|私もそろそろ定時で帰れます。|我也快能准点下班了。
Ich leg den Spickzettel schon mal hin.|I’ll leave a cheat sheet.|Je prépare l’antisèche.|Preparo un bigliettino.|Voy preparando la chuleta.|カンペを置いておきます。|我先把小抄准备好。
`),
  recruit:officeSpeech(`
Jetzt kann ich die zweite Hand abgeben.|Now I can hand over my spare hand.|J’ai enfin une main de libre.|Ora ho una mano libera.|Ya tengo una mano libre.|ようやく片手が空きます。|终于能腾出一只手了。
Dann hol ich einen zweiten Hocker.|I’ll get another stool.|Je vais chercher un autre tabouret.|Prendo un altro sgabello.|Voy por otro taburete.|もう一脚持ってきます。|我去再搬把凳子。
`),
  advert:officeSpeech(`
Die Zeitung kauf ich morgen zweimal.|I’ll buy two papers tomorrow.|Demain, j’achète deux journaux.|Domani compro due giornali.|Mañana compro dos periódicos.|明日は新聞を二部買います。|明天我买两份报纸。
Hoffentlich liest sie noch jemand.|Hope somebody else reads it too.|Pourvu que d’autres la lisent.|Spero che la legga qualcun altro.|Espero que la lea alguien más.|私以外にも読んでくれるといいな。|希望除了我还有人看。
`),
  decline:officeSpeech(`
Das war die kurze Fassung, oder?|That was the short version, right?|C’était la version courte ?|Era la versione breve, vero?|¿Esa era la versión corta?|今のは要約ですよね？|这算简短答复吧？
Dann bleibt ja alles beim Alten.|Business as usual, then.|Alors, rien ne change.|Allora tutto come prima.|Todo sigue igual, entonces.|それじゃ、いつもどおりですね。|那就一切照旧吧。
Gut. Ich weiß, woran ich bin.|Right. That settles that.|Bon, au moins c’est clair.|Bene. Ora è chiaro.|Bien. Ya lo tengo claro.|なるほど。よく分かりました。|好吧。我心里有数了。
`)
}

registerLocale(`
Dringend|Urgent|Urgent|Urgente|Urgente|至急|紧急
Anruf annehmen|Answer call|Décrocher|Rispondi|Contestar|電話に出る|接听电话
Anruf|Phone call|Appel|Telefonata|Llamada|電話|来电
Eine zweite Tür planen|Plan a second door|Prévoir une seconde porte|Progetta una seconda porta|Planear otra puerta|二つ目の扉を計画|规划第二扇门
Der Wagen kommt durch. Getrennte Pausen drücken die Stimmung.|The cart gets through. Split breaks hurt morale.|Le chariot passe. Les pauses séparées pèsent sur le moral.|Il carrello passa. Le pause separate abbassano il morale.|El carro pasa. Las pausas por separado bajan la moral.|台車は通れますが、休憩が別々だと士気が下がります。|推车能通过，分开休息影响士气。
`)
