'use strict'

// Repainting a quote, switching languages or reopening the same decision must not roll the simulation.
function passageLine(s,key,face,values=[],day=s.time) {
  const versions=passageLines[key]
  const index=Math.abs(Math.floor(day)+s.product+1+(s.network.district?.seed||0))%versions.length
  const line=tr(versions[index]).replace(/\{(\d+)\}/g,(_,n)=>values[n])
  return '<aside class="passage-note" data-line="'+key+'">'+hildePortrait(face)+
    '<div><b>'+tr('Hilde Band')+'</b> '+line+'</div></aside>'
}

function passageRemark(s,{picked,month,holiday},cost) {
  const gain=month[picked].delivered-month[0].delivered
  if(!picked) {
    if(holiday&&!holiday.some(m=>m.earned)) return passageLine(s,'late','phone')
    if(holiday&&!holiday[0].earned) return passageLine(s,'miss','worry')
    return passageLine(s,'wait','brow')
  }
  if(gain<=0) return passageLine(s,picked===1?'idleDoor':'idleBreak','brow')
  if(picked===1) return passageLine(s,'door','listen',[gain,tr(mark(cost))])
  return passageLine(s,month[2].mood<month[0].mood?'unhappy':'stagger','laugh',[gain])
}

function passageFollowup(s,result) {
  const f=s.lineLog.refit
  if(!f.passage||f.changed||s.product!==f.product||result.days+1e-6<MONTH||result.days>=2*MONTH) return ''
  const current=monthlyPace(s)
  if(current&&f.bottleneck&&current!==f.bottleneck) {
    return passageLine(s,'moved','phone',[tr(stages[current].name)],f.time)
  }
  const door=f.passage==='door'
  if(result.percent>0) return passageLine(s,door?'built':'breaks','proud',[result.loaded],f.time)
  if(result.percent!==null) return passageLine(s,door?'flatDoor':'flatBreak','ice',[],f.time)
  if(result.loaded) return passageLine(s,door?'firstDoor':'firstBreak','listen',[result.loaded],f.time)
  return ''
}

registerLocale(`
Kosten|Cost|Coût|Costo|Coste|費用|费用
Frist|Due|Échéance|Scadenza|Plazo|期限|期限
Betriebsgewinn · 30 Tage|Operating profit · 30 days|Résultat d’exploitation · 30 j|Utile operativo · 30 gg|Beneficio operativo · 30 días|30日間の営業利益|30天营业利润
Gewinn gegenüber Abwarten|Profit vs waiting|Gain par rapport à l’attente|Utile rispetto all’attesa|Beneficio frente a esperar|待つ場合との利益差|比等待多赚
Seit dem Pausenwechsel|Since changing breaks|Depuis le décalage des pauses|Dal cambio delle pause|Desde el cambio de pausas|休憩変更後|调整休息后
Ausführliche Kalkulation|Full calculation|Calcul détaillé|Calcolo dettagliato|Cálculo detallado|詳しい試算|详细核算
Monatsmittel · 90 Tage|Monthly average · 90 days|Moyenne mensuelle · 90 j|Media mensile · 90 gg|Media mensual · 90 días|90日間の月平均|90天月均
Kein Mehrgewinn im Probelauf. Prüfe die letzte Verladung.|No extra profit during the trial. Check the last load date.|Aucun gain pendant l’essai. Vérifie le dernier chargement.|Nessun utile in più nella prova. Verifica l’ultimo carico.|Sin beneficio adicional en la prueba. Revisa la última carga.|試算期間中は増益なし。最終積込日を確認。|试算期间利润未增加。请查看最后装车日期。
`)

const passageLines={
  door:registerLocale(`
{0} Stück mehr, Chef. Die {1} gehen heute noch durch die alte Tür.|{0} more units, boss. The {1} goes straight out the old door today.|{0} pièces de plus, patron. Les {1} sortent dès aujourd’hui par l’ancienne porte.|{0} pezzi in più, capo. I {1} escono oggi dalla vecchia porta.|{0} unidades más, jefe. Los {1} salen hoy por la puerta vieja.|社長、あと{0}個運べます。{1}は今日、古い扉から出ていきますけど。|老板，能多装{0}件。今天先从老门出去的是{1}。
{1} für ein Loch in der Wand. Der Maurer nennt es Tür. Der Versand nennt es +{0}.|{1} for a hole in the wall. The builder calls it a door. Shipping calls it +{0}.|{1} pour un trou dans le mur. Le maçon dit « porte ». L’expédition dit « +{0} ».|{1} per un buco nel muro. Il muratore lo chiama porta. Le spedizioni lo chiamano +{0}.|{1} por un agujero. El albañil lo llama puerta. En envíos lo llaman +{0}.|壁の穴に{1}。大工は「扉」、出荷係は「プラス{0}個」と呼んでいます。|墙上开个洞要{1}。泥瓦匠管它叫门，发货部管它叫多装{0}件。
Der kürzere Weg bringt uns {0} Stück mehr. Der Maurer hat den kürzesten. Direkt zur Kasse.|The shortcut gets us {0} more units. The builder takes the shortest route of all. Straight to the till.|Ce raccourci nous vaut {0} pièces de plus. Le maçon va encore plus vite. Droit à la caisse.|La scorciatoia vale {0} pezzi in più. Il muratore ne ha una migliore. Dritto alla cassa.|El atajo nos da {0} unidades más. El albañil tiene otro más corto. Directo a caja.|近道で{0}個増。大工さんはもっと近道です。会計へ一直線。|抄近路能多装{0}件。泥瓦匠的路更短，直奔收银台。
`),
  stagger:registerLocale(`
{0} Stück mehr, nur weil der Kaffee in zwei Schichten kommt. Befördern wir die Kanne?|{0} more units just by serving coffee in two shifts. Shall I promote the pot?|{0} pièces de plus avec le café en deux services. On donne une promotion à la cafetière ?|{0} pezzi in più col caffè su due turni. Promuoviamo la moka?|{0} unidades más sirviendo café en dos turnos. ¿Ascendemos a la cafetera?|コーヒーを二交代にしただけで{0}個増。ポットを昇進させます？|分两班喝咖啡就能多装{0}件。要不提拔一下咖啡壶？
{0} mehr verladen, ohne einen Pfennig auszugeben. Ich habe zur Sicherheit zweimal nachgerechnet.|{0} extra loaded without spending a penny. I did the sums twice, just in case.|{0} de plus sans dépenser un sou. Par prudence, j’ai refait le calcul.|{0} in più senza spendere una lira. Per prudenza ho rifatto i conti.|{0} más sin gastar un céntimo. Por si acaso, lo he calculado dos veces.|一銭も使わず積み込みが{0}個増。念のため二度計算しました。|一分钱不花就能多装{0}件。保险起见，我算了两遍。
`),
  unhappy:registerLocale(`
{0} Stück mehr. Kostenlos. Bis die Belegschaft herausfindet, wer die Idee hatte.|{0} more units. Free. Until the staff work out whose idea this was.|{0} pièces de plus. Gratuit. Jusqu’à ce que l’atelier sache qui a eu l’idée.|{0} pezzi in più. Gratis. Finché in reparto non scoprono di chi era l’idea.|{0} unidades más. Gratis. Hasta que la plantilla averigüe de quién fue la idea.|{0}個増、費用ゼロ。誰の案か現場にばれるまでは。|多装{0}件，分文不花。前提是大伙儿没查出这是谁的主意。
{0} mehr verladen. Dafür frühstückt die Frühschicht jetzt mit dem Pförtner. Er ist begeistert. Als Einziger.|{0} extra loaded. Early shift gets breakfast with the gatekeeper. He’s delighted. He’s the only one.|{0} de plus. L’équipe du matin déjeune avec le gardien. Il est ravi. Lui seul.|{0} in più. Il primo turno fa colazione col portiere. Lui è felicissimo. Solo lui.|{0} más. El primer turno desayuna con el portero. Está encantado. Solo él.|{0}個増。早番は守衛さんと朝食です。喜んでますよ。守衛さんだけ。|多装{0}件。早班得跟门卫吃早饭。他很开心。也只有他了。
`),
  wait:registerLocale(`
Ich trage „Abwarten“ als Maßnahme ein. „Nichts“ passte nicht ins Formular.|I’ll put down “wait”. The form won’t accept “nothing”.|Je note « attendre ». Le formulaire refuse « rien ».|Scrivo «attendere». Il modulo non accetta «niente».|Apunto «esperar». El formulario no admite «nada».|「様子見」と記入します。「何もしない」は受理されません。|我填了“静观其变”。表格不接受“什么也不做”。
Den Bauauftrag lege ich auf Wiedervorlage. Den Stau können wir liegen lassen, der bleibt von allein.|I’ll file a reminder about the door. The queue will remind us all by itself.|Je note un rappel pour la porte. La file, elle, se rappellera à nous toute seule.|Metto un promemoria per la porta. La coda si farà ricordare da sola.|Anoto un recordatorio para la puerta. La cola ya se encarga de recordárnoslo.|扉の件は備忘録に。行列は忘れようにも忘れられませんね。|门的事我记在备忘录上。至于堵车，它自己会提醒咱们的。
`),
  late:registerLocale(`
Die Prämie käme auch im Januar, sagt der Kunde. Wenn wir im Dezember liefern.|The customer will gladly pay the bonus in January. If we deliver in December.|Le client verserait la prime en janvier. Si on livre en décembre.|Il cliente pagherebbe il premio a gennaio. Se consegniamo a dicembre.|El cliente pagaría la prima en enero. Si entregamos en diciembre.|特別手当は1月払いでもいいそうです。12月に納品すれば、ですが。|客户说一月也能发奖金。前提是十二月交货。
Ich habe die Prämie aus dem Budget gestrichen. Und den Kaviar von der Weihnachtsfeier.|I’ve crossed the bonus out of the budget. And the caviar off the Christmas menu.|J’ai rayé la prime du budget. Et le caviar du menu de Noël.|Ho cancellato il premio dal bilancio. E il caviale dal pranzo di Natale.|He tachado la prima del presupuesto. Y el caviar del menú navideño.|予算から手当を消しました。忘年会の献立からキャビアも。|我把奖金从预算里划掉了。还有圣诞聚餐的鱼子酱。
`),
  miss:registerLocale(`
Der Kunde wartet gern. Die Prämie leider nur bis Silvester.|The customer can wait. The bonus can only wait till New Year’s Eve.|Le client peut attendre. La prime, seulement jusqu’au réveillon.|Il cliente aspetta. Il premio soltanto fino a San Silvestro.|El cliente espera. La prima, solo hasta Nochevieja.|お客様は待ってくれます。手当は大みそかまでですけど。|客户愿意等。奖金只等到年底。
`),
  idleDoor:registerLocale(`
Die Tür schafft einen kürzeren Weg. Mehr auf den Lkw schafft sie in diesen 30 Tagen nicht.|The door shortens the walk. It won’t put any more on the truck in these 30 days.|Le trajet sera plus court. Le camion ne sera pas plus rempli ces 30 jours.|La via si accorcia. In questi 30 giorni il camion non sarà più pieno.|La ruta se acorta. En estos 30 días no se llena más el camión.|近道にはなります。この30日間の積み荷は増えません。|路是短了。这30天车上可没多装一件。
`),
  idleBreak:registerLocale(`
Die Pause ist verschoben. Die Verladung hat die Mitteilung offenbar überlesen.|The break has moved. Shipping appears to have missed the memo.|La pause est décalée. L’expédition n’a visiblement pas lu la note.|La pausa è spostata. Le spedizioni non hanno letto la circolare.|La pausa ha cambiado. En envíos no han leído la circular.|休憩時間は変わりました。出荷係には回覧が届かなかったようです。|休息时间改了。发货部大概没看通知。
`),
  moved:registerLocale(`
Wir haben den Stau erfolgreich versetzt. Die neue Anschrift lautet „{0}“.|We’ve successfully relocated the queue. Its new address is “{0}”.|Nous avons déménagé la file d’attente. Nouvelle adresse « {0} ».|Abbiamo trasferito la coda. Il nuovo indirizzo è «{0}».|Hemos trasladado el atasco. Su nueva dirección es «{0}».|渋滞の引っ越しが完了しました。新住所は「{0}」です。|拥堵搬家成功。新地址是“{0}”。
„{0}“ gibt jetzt den Takt vor. Der Engpass macht Karriere, Chef.|“{0}” is holding us up now. The bottleneck is climbing the company ladder, boss.|« {0} » nous ralentit à présent. Le goulot fait carrière, patron.|Ora ci rallenta «{0}». Il collo di bottiglia fa carriera, capo.|Ahora nos frena «{0}». El cuello de botella está haciendo carrera, jefe.|今度は「{0}」で足止めです。ボトルネックも出世しますね。|这回卡在“{0}”。老板，瓶颈也升职了。
`),
  built:registerLocale(`
{0} Stück seit dem Umbau! Ich habe die Tür zur Mitarbeiterin des Monats vorgeschlagen.|{0} units since the refit! I nominated the door for employee of the month.|{0} pièces depuis les travaux ! J’ai proposé la porte comme employée du mois.|{0} pezzi dai lavori! Ho candidato la porta come dipendente del mese.|¡{0} unidades desde la obra! He propuesto a la puerta como empleada del mes.|改装後{0}個！ 今月の優秀社員に扉を推薦しました。|改造后装了{0}件！我提名那扇门当月度优秀员工。
{0} Stück verladen. Die Tür hat sich bewährt. Ich lasse den Maurer jetzt wieder ins Haus.|{0} loaded. The door works. I’ll let the builder back into the building.|{0} chargées. La porte a fait ses preuves. Le maçon peut revenir.|{0} pezzi caricati. La porta funziona. Il muratore può rientrare.|{0} cargadas. La puerta funciona. Ya dejo volver al albañil.|{0}個積み込みました。扉は合格です。大工さん、もう入っていいですよ。|装了{0}件。门挺管用。我这就让泥瓦匠进来。
`),
  breaks:registerLocale(`
{0} Stück verladen! Die neue Pausenordnung wirkt. Ich verteile den Dank in zwei Schichten.|{0} loaded! Staggered breaks work. I’ll hand out the thanks in two shifts.|{0} chargées ! Les pauses décalées marchent. Je remercierai en deux services.|{0} pezzi caricati! Le pause funzionano. Distribuirò i ringraziamenti su due turni.|¡{0} cargadas! Funcionan las pausas. Daré las gracias en dos turnos.|{0}個積み込み！ 時差休憩は成功です。お礼も二交代で。|装了{0}件！错峰休息真管用。我分两班去道谢。
{0} Stück seit dem Pausenwechsel. Die Kaffeekanne möchte jetzt am Gewinn beteiligt werden.|{0} since the break change. The coffee pot wants a share of the profits.|{0} depuis le décalage. La cafetière réclame sa part des bénéfices.|{0} dal cambio delle pause. La moka vuole una parte degli utili.|{0} desde el cambio de pausas. La cafetera pide parte de los beneficios.|休憩変更後{0}個。ポットが利益配分を要求しています。|调整休息后装了{0}件。咖啡壶要求分红了。
`),
  firstDoor:registerLocale(`
{0} Stück seit dem Umbau. Für ein „Hab ich doch gesagt“ fehlt mir noch der Vergleichsmonat.|{0} units since the refit. I’m one comparison month short of an “I told you so.”|{0} pièces depuis les travaux. Il me manque un mois de référence pour dire « Je vous l’avais dit ».|{0} pezzi dai lavori. Per dire «Gliel’avevo detto» mi manca un mese di confronto.|{0} unidades desde la obra. Me falta un mes de referencia para decir «Se lo dije».|改装後{0}個。「ほら、言った通り」と言うには比較用の一か月が足りません。|改造后装了{0}件。还差一个月的对照数据，我才好说“早跟您说了吧”。
`),
  firstBreak:registerLocale(`
{0} Stück seit dem Pausenwechsel. Für ein Urteil fehlt mir ein voller Monat davor. Der Belegschaft nicht.|{0} since the break change. I need a full month before it to judge. The staff don’t.|{0} depuis le décalage. Pour juger, il me manque un mois complet avant. Pas à l’atelier.|{0} dal cambio delle pause. Per giudicare mi manca un mese intero di prima. Al personale no.|{0} desde el cambio de pausas. Para opinar me falta un mes anterior completo. A la plantilla no.|休憩変更後{0}個。前月の記録が足りず私はまだ判断できません。現場はもう判断済みです。|调整休息后装了{0}件。我还缺之前整月的数据，没法下结论。大伙儿倒是早有结论了。
`),
  flatDoor:registerLocale(`
Der Versand hält sich mit Beifall zurück. Die Tür bleibt vorerst in der Probezeit.|Shipping is holding its applause. The door is still on probation.|L’expédition réserve ses applaudissements. La porte reste à l’essai.|Le spedizioni non applaudono ancora. La porta resta in prova.|En envíos se guardan los aplausos. La puerta sigue a prueba.|出荷係の拍手はまだです。扉は引き続き試用期間中です。|发货部还没鼓掌。那扇门继续试用。
`),
  flatBreak:registerLocale(`
Die Pausen sind jetzt besser verteilt. Den Versand hat das bislang kaltgelassen.|The breaks are more evenly spaced. Shipping remains unimpressed.|Les pauses sont mieux réparties. L’expédition reste de marbre.|Le pause sono distribuite meglio. Le spedizioni restano impassibili.|Las pausas están mejor repartidas. En envíos ni se han enterado.|休憩は分散しました。出荷実績はまだ知らん顔です。|休息时间分散了。发货量暂时还没领情。
`)
}
