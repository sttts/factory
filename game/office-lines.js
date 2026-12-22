'use strict'

// Only use a diary callback when the matching promise or payment was recorded.
function officeQuotes(...ids) {
  return ids.map(id=>hildeText(hildeLines.get('hilde.'+id)))
}

// Keep the first pass in its original order. Later hands depend only on the saved company and call number.
function officeDraw(lines,seed,index) {
  const n=lines.length
  if(n<=2||index<n) return lines[(seed%n+index%n)%n]
  function shuffle(round) {
    const stream=districtStream(seed,round),deck=lines.slice()
    for(let i=n-1;i>0;i--) {
      const j=Math.floor(random(stream)*(i+1))
      ;[deck[i],deck[j]]=[deck[j],deck[i]]
    }
    return deck
  }

  // Only swap the first two cards so the last card of the previous hand is always reproducible.
  const round=Math.floor(index/n),deck=shuffle(round)
  const last=round===1?lines[(seed+n-1)%n]:shuffle(round-1).at(-1)
  if(deck[0]===last) [deck[0],deck[1]]=[deck[1],deck[0]]
  return deck[index%n]
}

// A newline lets the existing translator resolve both sentences inside a single quotation.
function officeLine(s,topic,index,item) {
  if(item?.urgent&&item.race) return deadlineLine(item)
  if(item?.change) {
    if(item.change.season&&item.change.price<0) return tr('Die Weihnachtsgans ist gegessen, Chef. Den Festpreis für Dosen hat der Kunde gleich mitverputzt. Vergleichen Sie die neuen Anfragen.')
    return tr('Der Kunde würde sich über den Auftrag freuen. Wir zahlen schließlich drauf. Sehen wir uns die anderen Anfragen an.')
  }
  if(item?.role==='buying') {
    if(item.automation) return tr('Drei Lieferungen, Chef. Die Einkaufsautomatik bestellt bei Ihrem Lieferanten nach. Gehaltsforderung? Keine.')
    if(item.quote) return tr('Ihr Lieferant ist treu. Vor allem seinem Preis. Hier wäre eine pünktliche Alternative, die sogar das erste Gehalt deckt.')
  }
  if(topic==='supply'&&item?.follow) {
    if(item.pending) return tr('Die nächste Anfrage rechnet sich. Ohne Material rechnet sich das Team schon mal die Pause aus. Bitte Einkauf prüfen.')
    if(item.faster!=null) return tr('Der Lieferant wäre pünktlich, wenn wir gestern bestellt hätten. Vergleichen Sie die schnelleren Angebote.')
    if(item.margin<0) return tr('Der Folgeauftrag hat schon eine Pause eingeplant. Bestellen Sie jetzt, bevor es ein Urlaub wird.')
    return tr('Für diesen Auftrag reicht es genau. Für den nächsten genau gar nicht. Jetzt die Lieferzeiten vergleichen!')
  }
  const subject=item?officeSubject(s,item):topic
  const lines=officeLines[subject],moves=officeProposals[subject]
  if(!lines?.length) return callFallback
  const seed=s.network.district?.seed||0
  const line=officeDraw(lines,seed,index)
  return moves?.length?line+'\n'+officeDraw(moves,seed,index):line
}

const officeProposals={}
officeLines.firstAuto=registerLocale(`
Sie haben das letzte Wort, Chef. Schweigen stenografiere ich als »Machen Sie mal, Frau Band.«|You have the last word, boss. In shorthand, silence means “You handle it, Miss Band.”|Le dernier mot est à vous, patron. En sténo, votre silence donne « Je vous laisse faire, Mme Band. »|L’ultima parola è sua, capo. In stenografia il silenzio si scrive «Ci pensi lei, signora Band».|Usted tiene la última palabra, jefe. En taquigrafía, el silencio se escribe «Encárguese usted, señora Band».|社長、最後に決めるのは社長です。速記では、沈黙は「バント君、任せた」と書きます。|老板，您说了算。按我的速记法，沉默就是“班德女士，交给你了”。
Sie entscheiden, Chef. Falls Sie gerade sehr beschäftigt aussehen, unterschreibe ich für Sie.|You decide, boss. If you’re busy looking busy, I’ll sign for you.|C’est vous qui décidez, patron. Si vous êtes occupé à avoir l’air occupé, je signerai pour vous.|Decide lei, capo. Se è impegnato a sembrare impegnato, firmo io.|Usted decide, jefe. Si está ocupado pareciendo ocupado, firmo yo.|決めるのは社長です。お忙しいふりでお忙しければ、私が代わりに署名します。|老板，您来定。要是您正忙着装忙，我就替您签字。
Den nächsten Kunden wählen Sie, Chef. Falls Sie nichts sagen, gewinnt ausnahmsweise die Sekretärin die Abstimmung.|Pick our next customer, boss. If you abstain, the secretary wins the vote for once.|À vous de choisir le prochain client, patron. Si vous vous abstenez, pour une fois, la secrétaire gagne le vote.|Scelga lei il prossimo cliente, capo. Se si astiene, per una volta vince la segretaria.|Elija usted al próximo cliente, jefe. Si se abstiene, por una vez gana la secretaria.|次のお客様は社長がお選びください。棄権なら、今回ばかりは秘書の一票で決まります。|下一位客户您来挑，老板。您要是弃权，秘书这一票可算能赢一回了。
`)
officeLines.unprofitable=registerLocale(`
Der Kunde spart bei jedem Stück. Leider bei uns. Ich habe den Füller wieder zugeschraubt.|The customer saves on every unit. At our expense. I’ve put the cap back on your pen.|Le client économise sur chaque pièce. À nos frais. J’ai rebouché votre stylo.|Il cliente risparmia su ogni pezzo. A spese nostre. Ho rimesso il tappo alla penna.|El cliente ahorra en cada unidad. A nuestra costa. Le he puesto la tapa a la pluma.|先方は一個ごとに節約できます。うちの負担で。万年筆は閉めておきました。|客户每件都能省钱。省的是咱们的钱。我把钢笔盖上了。
Ich habe den Auftrag zweimal durchgerechnet. Beim zweiten Mal kam noch das Papier dazu.|I costed it twice. The second time we also lost the paper.|J’ai refait le calcul. La deuxième fois, on a perdu le papier en plus.|Ho rifatto i conti. La seconda volta ci abbiamo rimesso anche la carta.|Hice las cuentas dos veces. A la segunda también perdimos el papel.|二度計算しました。二度目は紙代まで赤字です。|我算了两遍。第二遍又赔上一张纸。
`)
officeLines.fundingGap=registerLocale(`
Der Auftrag bringt Geld, Chef. Leider möchte die Belegschaft bis dahin weiter essen.|The order pays, boss. Unfortunately the staff want to keep eating until then.|La commande rapporte, patron. Hélas, le personnel voudrait continuer à manger d’ici là.|La commessa rende, capo. Purtroppo il personale vorrebbe continuare a mangiare nel frattempo.|El pedido da dinero, jefe. Por desgracia, la plantilla quiere seguir comiendo hasta entonces.|利益は出ます、社長。困ったことに、入金までの間も従業員は食べたいそうです。|订单能赚钱，老板。可惜在钱到账以前，员工还打算照常吃饭。
Auf dem Papier sind wir im Plus. Der Lieferant hätte es gern auf seinem Konto.|We’re in the black on paper. The supplier would prefer it in the bank.|Sur le papier, on gagne de l’argent. Le fournisseur le préférerait sur son compte.|Sulla carta siamo in attivo. Il fornitore preferisce i soldi sul conto.|Sobre el papel hay ganancias. El proveedor las prefiere en su cuenta.|紙の上では黒字です。仕入れ先は口座の上でお願いしたいそうです。|账面上我们是盈利的。供应商倒是更喜欢钱在他的账户上。
`)
officeLines.deliveryRisk=registerLocale(`
Der Kunde hat einen sehr schönen Liefertermin ausgesucht. Jetzt fehlt uns nur noch eine schnellere Fabrik.|The customer picked a lovely deadline. Now all we need is a faster factory.|Belle date de livraison. Il ne nous manque qu’une usine plus rapide.|Bella data di consegna. Ci manca solo una fabbrica più veloce.|Bonita fecha de entrega. Solo nos falta una fábrica más rápida.|素敵な納期です。あとはもっと速い工場が要りますね。|客户选的交货日期真好。咱们就差一座更快的工厂了。
Den Termin schaffen wir. Wenn ich den Kalender zwei Wochen im Schrank einschließe.|We’ll make the deadline. If I lock the calendar away for two weeks.|On tiendra le délai. Si j’enferme le calendrier deux semaines au placard.|Ce la faremo. Se chiudo il calendario nell’armadio per due settimane.|Llegaremos a tiempo. Si encierro el calendario dos semanas en el armario.|間に合いますよ。カレンダーを二週間しまっておけば。|能按时交货。只要我把日历锁进柜子里两个星期。
`)
officeLines.order=registerLocale(`
Hier winkt Gewinn. Noch winkt er mit Bleistift.|A profit beckons. In pencil.|Un bénéfice se dessine. Au crayon.|Si profila un utile. A matita.|Asoma un beneficio. A lápiz.|黒字が見えます。鉛筆書きですが。|看见利润了。铅笔写的。
So hübsch sieht ein Auftrag vor der Unterschrift aus.|Orders look lovely before you sign.|Qu’il est beau, ce contrat, avant signature.|Che bello un ordine prima della firma.|Qué bonito es un pedido antes de firmar.|署名前の注文はいつも美人ですね。|签字前的订单总是眉清目秀。
Ein Kunde mit Arbeit für uns. Sehr entgegenkommend.|A customer offering us work. How thoughtful.|Un client nous propose du travail. Délicat de sa part.|Un cliente ci offre lavoro. Che premura.|Un cliente nos ofrece trabajo. Qué detalle.|仕事をくださるお客様です。ご親切に。|客户给咱们送活儿了。真体贴。
Ihr Füller wirkt entschlossen. Ich weniger.|Your pen looks keen. I have questions.|Votre stylo a l’air décidé. Moi, moins.|La penna è decisa. Io meno.|Su pluma lo tiene claro. Yo menos.|万年筆はやる気満々。私は保留です。|您的钢笔很有把握。我可得想想。
Ich habe die Nullen gezählt. Nun die Haken.|I’ve counted the zeros. Now for the catches.|J’ai compté les zéros. Reste les pièges.|Contati gli zeri. Ora le clausole.|Ya conté los ceros. Ahora las pegas.|ゼロの数は確認済み。次は落とし穴です。|零数完了，该数条款里的坑了。
Der Kunde hätte gern ein Ja. Ich hätte gern eine Zahl.|They want a yes. I want a figure.|Le client veut un oui. Moi, un chiffre.|Il cliente vuole un sì. Io un numero.|El cliente quiere un sí. Yo una cifra.|先方はお返事を。私は数字を。|客户等您点头，我等您算账。
Eine Anfrage. Den Jubel buche ich erst bei Zahlung.|An enquiry. I book applause on payment.|Une demande. J’inscris les vivats à l’encaissement.|Una richiesta. Gli applausi all’incasso.|Una consulta. Los aplausos se anotan al cobrar.|引き合いです。拍手は入金時に計上します。|来了个询价。掌声等收款再入账。
Unsere Preisliste hat einen Leser gefunden.|Our price list has found a reader.|Notre tarif a trouvé un lecteur.|Il listino ha trovato un lettore.|Nuestra tarifa ha encontrado lector.|価格表にも読者がつきました。|价目表终于有读者了。
`)
officeProposals.order=registerLocale(`
Vergleichen Sie die Angebote.|Compare the offers.|Comparez les offres.|Confronti le offerte.|Compare las ofertas.|見積もりを比べましょう。|比比别家的报价。
Prüfen Sie den Liefertermin.|Check the deadline.|Vérifiez le délai.|Controlli la scadenza.|Revise el plazo.|納期を確認しましょう。|先看交期。
Sehen Sie sich die Marge an.|Look at the margin.|Voyez la marge.|Guardi il margine.|Mire el margen.|利幅をご確認ください。|看看利润率。
Rechnen wir die Kosten nach.|Let’s check the costs.|Refaisons les comptes.|Rivediamo i costi.|Repasemos los costes.|原価を確認しましょう。|咱们再核算一下成本。
`)
officeLines.due=officeQuotes('orders.due.deadline','orders.due.sign')
officeLines.late=officeQuotes('orders.late.call','orders.late.bill')

officeLines.supply=registerLocale(`
Unsere Reserve hat eine sehr schlanke Linie.|Our reserves are on a strict diet.|Notre réserve garde la ligne.|La scorta è a dieta ferrea.|Las reservas están a dieta.|在庫はずいぶん身軽です。|库存瘦得很成功。
Der Einkauf wünscht eine Entscheidung. Möglichst vor dem Verbrauch.|Purchasing wants a decision. Preferably before we run out.|Les achats aimeraient une réponse avant la rupture.|Gli acquisti gradirebbero risposta prima di restare a secco.|Compras quiere respuesta antes de agotar existencias.|仕入係が決裁を。できれば在庫のあるうちに。|采购等您批示，最好赶在断货前。
Platz im Regal hätten wir.|We certainly have shelf space.|Pour la place en rayon, ça va.|Di posto sugli scaffali ne abbiamo.|Hueco en la estantería sí hay.|棚の空きには困りませんね。|货架倒是不缺空位。
Den Restbedarf kann ich Ihnen vorlesen. Verarbeiten lässt er sich so schlecht.|I can read out the shortfall. Hard to make goods out of it.|Je peux lire le manque à voix haute. Dur de l’usiner.|Posso leggere il fabbisogno. Lavorare le parole è dura.|Puedo leer lo que falta. Las palabras se mecanizan mal.|不足分は読み上げられます。加工は難しいですね。|缺多少我能念出来，就是念不出原料。
Ein günstiger Preis hält keine Maschine am Laufen.|A bargain alone won’t keep a machine running.|Un bon prix ne fait pas tourner la machine.|Un affare da solo non fa girare la macchina.|Una ganga no mueve una máquina.|安いというだけでは機械は回りません。|光靠便宜可开不动机器。
Hier fehlen uns ein paar handfeste Argumente fürs Lager.|The stockroom needs a more substantial argument.|Le magasin réclame des arguments de poids.|Il magazzino chiede argomenti di peso.|Al almacén le faltan argumentos de peso.|倉庫にはもっと重みのある材料が必要です。|仓库需要点有分量的理由。
Der Mindestbestand ist als Ziel nach unten ungeeignet.|Minimum stock makes a poor target to undershoot.|Le stock minimum n’est pas un record à battre.|La scorta minima non è un record al ribasso.|El mínimo de existencias no es un récord que batir.|最低在庫の記録更新はご遠慮ください。|最低库存纪录就别再破了。
Man kann auch zu sparsam einkaufen.|Even thrift has a shelf life.|On peut trop économiser sur les achats.|Anche il risparmio ha un limite.|Hasta el ahorro tiene fecha de caducidad.|仕入れの節約もほどほどに。|采购也有省过头的时候。
`)
officeProposals.supply=registerLocale(`
Vergleichen Sie die Lieferzeiten.|Compare lead times.|Comparez les délais.|Confronti i tempi.|Compare los plazos.|所要日数を比べましょう。|比比到货速度。
Was kostet die kürzere Wartezeit?|What would a shorter wait cost?|Quel prix pour gagner du temps ?|Quanto costa aspettare meno?|¿Cuánto cuesta esperar menos?|時間を買うといくらでしょう。|少等一会儿值多少钱？
Prüfen Sie Bedarf und Kassenstand.|Check demand and cash.|Vérifiez besoins et caisse.|Verifichi fabbisogno e cassa.|Revise necesidades y caja.|必要量と手元資金を照合しましょう。|核对需求和现金。
Wen können wir uns leisten?|Which supplier can we afford?|Qui est dans nos moyens ?|Chi possiamo permetterci?|¿A quién podemos pagar?|予算に合う仕入先はどこでしょう。|哪家的价钱咱付得起？
`)
officeLines.incoming=officeQuotes('orders.truck.space','orders.truck.empty','orders.truck.gate')
officeLines.gap=registerLocale(`
Vorrat und Nachschub verpassen einander. Prüfen Sie die Ankunft.|Stock and supplies miss their date. Check the arrival.|Le stock rate son rendez-vous avec la livraison. Vérifiez l’arrivée.|Scorta e consegna si mancano. Verifichi l’arrivo.|Las existencias y el envío no coinciden. Revise la llegada.|在庫と補充がすれ違います。到着時刻を確認しましょう。|库存和补货要错过了。看看何时到货。
Die Lieferung kommt. Die Pause womöglich früher. Vergleichen Sie die Anbieter.|Supplies are coming. A break may come first. Compare suppliers.|La livraison arrive. La pause risque de la devancer. Comparez les fournisseurs.|La consegna arriva. Forse la pausa arriva prima. Confronti i fornitori.|El envío llegará. Quizá el parón llegue antes. Compare proveedores.|入荷予定です。先に休憩になりそうですね。仕入先を比べましょう。|货会到，停工可能先到。比比供应商。
`)

officeLines.invoice=officeQuotes('orders.invoice.wait','orders.invoice.ink','orders.invoice.due')
officeLines.invoice.push(...registerLocale(`
Die Rechnung ist raus. Soll ich der Bank den Umschlag ankündigen oder das Geld?|The invoice is out. Shall I tell the bank to expect the envelope or the money?|Facture envoyée. J’annonce à la banque l’enveloppe ou l’argent ?|Fattura spedita. Alla banca annuncio la busta o i soldi?|Factura enviada. ¿Le anuncio al banco el sobre o el dinero?|請求書を送りました。銀行に届くのは封筒とお金、どちらと伝えましょう。|发票寄出了。让银行等信封，还是等钱？
`))

officeLines.payment=registerLocale(`
Der Kunde hat bezahlt. Ich erkenne ihn kaum wieder.|The customer paid. I hardly recognise them.|Le client a payé. Je le reconnais à peine.|Il cliente ha pagato. Quasi non lo riconosco.|El cliente ha pagado. Casi no lo reconozco.|入金です。お客様を見直しました。|客户付款了。真得刮目相看。
Einnahmen! Der Stempel ging noch.|Income! The stamp still works.|Une recette ! Le tampon marche encore.|Un incasso! Il timbro funziona ancora.|¡Ingresos! El sello todavía funciona.|入金！ はんこはまだ使えました。|有进账！收款章还好使。
Das Geld ist da. Die Ausgaben rücken schon zusammen.|The money’s here. The expenses are making room.|L’argent arrive. Les dépenses se serrent pour lui faire une place.|I soldi sono qui. Le spese fanno spazio.|Llegó el dinero. Los gastos le hacen sitio.|お金が来ました。経費一同がお出迎えです。|钱到了。各项开支正列队欢迎。
Hier ist der Betrag. Vom Gewinn reden wir nach Abzug der Kosten.|Here’s the payment. Profit gets its turn after costs.|Voici le règlement. Pour le bénéfice, déduisons les frais.|Ecco il pagamento. Per l’utile togliamo le spese.|Aquí está el pago. Para el beneficio faltan los costes.|入金額です。利益の話は経費を引いてから。|这是收款额。扣完成本再聊利润。
Sie dürfen lächeln. Den Scheck schreiben Sie bitte später.|You may smile. The cheque can wait.|Souriez. Le chèque attendra.|Può sorridere. L’assegno può aspettare.|Puede sonreír. El cheque puede esperar.|笑顔は結構。小切手は後で。|您可以笑了。支票先别开。
Der Kontoauszug hat heute eine Schokoladenseite.|Our bank statement has a good side today.|Le relevé nous montre son bon profil.|Oggi l’estratto conto è fotogenico.|Hoy el extracto sale guapo.|今日の通帳は写真映えします。|今天的对账单挺上镜。
Das Werk liefert, der Kunde zahlt. So stand’s tatsächlich im Vertrag.|We deliver, they pay. It really was in the contract.|On livre, le client paie. C’était bien au contrat.|Noi consegniamo, loro pagano. Era proprio nel contratto.|Entregamos, pagan. Sí que lo decía el contrato.|納品して入金。契約書どおりの展開です。|我们交货，客户付款。合同还真是这么写的。
Ein Geldeingang. Ich lasse die Zahl kurz auf Sie wirken.|A payment. I’ll let you savour the figure.|Un versement. Je vous laisse admirer le chiffre.|Un incasso. Le lascio ammirare la cifra.|Un ingreso. Le dejo saborear la cifra.|入金です。しばし数字をご堪能ください。|钱到账了。给您几秒钟欣赏这个数。
`)
officeProposals.payment=registerLocale(`
Was wird als Nächstes fällig?|What’s due next?|Quelle est la prochaine échéance ?|Cosa scade ora?|¿Qué vence ahora?|次の支払いはいつでしょう。|下一笔该付什么？
Schauen wir ins Kassenbuch.|Let’s check the ledger.|Ouvrons le livre de caisse.|Apriamo il libro cassa.|Abramos el libro de caja.|出納帳を確認しましょう。|翻翻现金账吧。
Vergleichen Sie die nächsten Angebote.|Compare the next offers.|Comparez les offres suivantes.|Confronti le prossime offerte.|Compare las próximas ofertas.|次の案件を見比べましょう。|比比接下来的报价。
Wie viel bleibt übrig?|How much is left?|Combien reste-t-il ?|Quanto resta?|¿Cuánto queda?|手元にいくら残りますか。|还剩多少？
`)

officeLines.cash=registerLocale(`
Ich werde den roten Stift wohl anspitzen müssen.|I’d better sharpen the red pencil.|Je vais tailler le crayon rouge.|Mi tocca temperare la matita rossa.|Voy a sacar punta al lápiz rojo.|赤鉛筆を削っておきます。|我得削削红铅笔了。
Die Zahlen wären hübscher, wenn ich sie umdrehen dürfte.|The figures look better upside down.|Les chiffres seraient plus jolis à l’envers.|Le cifre sarebbero più belle al contrario.|Las cifras lucirían más al revés.|数字を逆にしてよければ見栄えもしますが。|数字要是能倒过来写就好看了。
Der Sparstrumpf braucht eine Stopfnadel.|Our money sock needs darning.|Le bas de laine est à repriser.|La calza dei risparmi va rammendata.|Hay que zurcir el calcetín del ahorro.|へそくり袋に繕い物が要ります。|钱袋子该补补了。
Die Bank hat Öffnungszeiten. Unsere Lücke leider keine.|The bank keeps office hours. Our shortfall works nights.|La banque ferme le soir. Notre trou fait les trois-huit.|La banca ha orari. Il buco fa i turni di notte.|El banco tiene horario. El agujero hace guardias.|銀行には閉店時間があります。資金不足は年中無休です。|银行按时下班，资金缺口通宵值班。
Ich habe zweimal gerechnet. Beim zweiten Mal langsamer.|I ran it twice. More slowly the second time.|J’ai refait le calcul. Plus lentement.|Ho rifatto i conti. Più piano.|Lo calculé dos veces. La segunda, más despacio.|二度計算しました。二度目はゆっくり。|算了两遍。第二遍算得慢了点。
Für Optimismus fehlt mir im Kassenbuch die Spalte.|There’s no column for optimism in my ledger.|Mon livre de caisse n’a pas de colonne optimisme.|Nel libro cassa manca la colonna ottimismo.|Mi libro de caja no tiene columna para el optimismo.|出納帳には楽観という欄がありません。|现金账里没有“乐观”这一栏。
Für diesen Saldo würde ich keinen Rahmen bestellen.|I wouldn’t frame this balance.|Je ne ferais pas encadrer ce solde.|Questo saldo non lo incornicerei.|Este saldo no lo enmarcaría.|この残高に額縁は要りませんね。|这个余额就别装裱了。
Ich verschiebe die Anschaffung der goldenen Büroklammer.|I’ll put off buying the gold paper clip.|Je reporte l’achat du trombone en or.|Rimando l’acquisto della graffetta d’oro.|Pospongo la compra del clip de oro.|金のクリップの購入は延期します。|金回形针先不买了。
Die Kasse stimmt, Chef. Ich hatte so auf einen Rechenfehler gehofft.|The till balances, boss. I was so hoping for a mistake.|La caisse est juste, chef. J’espérais tellement une erreur de calcul.|I conti tornano, capo. Speravo tanto in un errore.|La caja cuadra, jefe. Con la ilusión que me hacía un error de cálculo.|社長、計算は合っています。計算違いならよかったのに。|老板，账算对了。我还指望是自己算错了呢。
Ich habe die Rechnungen nach Dringlichkeit sortiert. Jetzt liegen alle oben.|I sorted the bills by urgency. They’re all on top now.|J’ai classé les factures par ordre d’urgence. Elles sont toutes dessus.|Ho ordinato le fatture per urgenza. Ora sono tutte in cima.|He ordenado las facturas por urgencia. Ahora están todas encima.|請求書を急ぎ順に並べました。全部いちばん上です。|我把账单按紧急程度排了序。现在全在最上面。
Wenn ich die Ausgaben auf morgen verschiebe, fehlt uns morgen Geld. Ich bin schon bei Donnerstag.|If I put spending off till tomorrow, we’re short tomorrow. I’m up to Thursday now.|Si je reporte les dépenses à demain, il manquera de l’argent demain. J’en suis déjà à jeudi.|Se rinvio le spese a domani, domani mancheranno i soldi. Sono già a giovedì.|Si aplazo los gastos hasta mañana, mañana faltará dinero. Ya voy por el jueves.|支払いを明日に回すと明日足りません。もう木曜まで試しました。|支出挪到明天，明天就缺钱。我已经试到星期四了。
Die Einnahmen sind noch unterwegs. Die Ausgaben haben schon die Mäntel ausgezogen.|Income’s still on its way. Expenses have taken their coats off.|Les recettes sont en route. Les dépenses ont déjà enlevé leur manteau.|Le entrate sono per strada. Le uscite si sono già tolte il cappotto.|Los ingresos vienen de camino. Los gastos ya se han quitado el abrigo.|入金はまだ道中です。出費のほうはもう上着を脱いでくつろいでいます。|进账还在路上，开支倒是连大衣都脱了。
Für den Rotstift beantrage ich jetzt eine Planstelle. Der arbeitet hier Vollzeit.|I’m putting the red pencil on the payroll. It works full time.|Je demande un poste pour le crayon rouge. Il travaille à plein temps.|Chiedo l’assunzione della matita rossa. Lavora a tempo pieno.|Voy a pedir una plaza para el lápiz rojo. Trabaja a jornada completa.|赤鉛筆を正社員にしましょう。もうフルタイムで働いています。|我打算给红笔申请个编制。它都干上全职了。
Im Kassenbuch ist noch Platz für Einnahmen. Ich halte die Seite auf.|There’s room for receipts in the ledger. I’m holding the page open.|Il reste de la place pour les recettes. Je garde le livre de caisse ouvert.|Nel libro di cassa c’è spazio per le entrate. Tengo aperta la pagina.|En el libro de caja queda sitio para ingresos. Le tengo abierta la página.|出納帳の入金欄にまだ空きがあります。開けておきますね。|现金账上还留着进账的空位。我先把这页摊着。
Ich habe das Minus eingekreist. Jetzt haben wir wenigstens eine Null drumherum.|I circled the minus sign. At least there’s a zero round it now.|J’ai entouré le moins. Ça nous fait au moins un zéro autour.|Ho cerchiato il meno. Almeno adesso ci gira uno zero intorno.|He rodeado el signo menos. Al menos ahora tiene un cero alrededor.|マイナスを丸で囲みました。これで周りだけはゼロです。|我把负号圈起来了。好歹外面有个零。
Der schönste Posten im Kassenbuch ist immer noch der Übertrag. Von ganz früher.|The nicest entry in the cashbook is still the balance brought forward. From way back.|La plus belle ligne du livre de caisse reste le solde reporté. Celui d’autrefois.|La voce più bella del registro è ancora il saldo riportato. Di tanti anni fa.|Lo mejor del libro de caja sigue siendo el saldo anterior. El de hace mucho.|出納帳でいちばん立派なのは繰越残高です。ずいぶん昔の。|账上最好看的一笔还是上期结余。很久很久以前的上期。
Die Bank möchte wissen, wie lange wir das Geld brauchen. Ich habe das Wort »behalten« gestrichen.|The bank wants to know how long we need the money. I crossed out “for keeps”.|La banque demande pour combien de temps on veut l’argent. J’ai rayé « pour toujours ».|La banca chiede per quanto ci servono i soldi. Ho cancellato «per sempre».|El banco pregunta cuánto tiempo necesitamos el dinero. He tachado «para siempre».|銀行がいつまでお金が要るのかと。「ずっと」は消しておきました。|银行问这钱要用多久。我把“永远”划掉了。
Sie wollten wissen, was wir flüssig haben. Kaffee. Sonst wird es eng.|You asked about liquid assets. Coffee. That’s about it.|Vous vouliez des liquidités. J’ai du café. Pour le reste, c’est juste.|Chiedeva quanta liquidità abbiamo. Caffè. Per il resto siamo stretti.|Preguntaba por la liquidez. Hay café. Poco más.|流動資産ですか？ 液体ならコーヒーが。ほかは厳しいです。|您问流动资金？能流动的就剩咖啡了。
Beim Wort »Zahlungsziel« hatte ich an etwas gedacht, das der Kunde treffen soll.|I thought a payment target was something the customer was meant to hit.|Je croyais que la date de règlement était un rendez-vous avec le client.|Pensavo che la scadenza fosse un appuntamento anche per il cliente.|Creía que la fecha de pago también figuraba en el calendario del cliente.|支払期日って、お客様の手帳にも載っているものかと。|我还以为付款日期也写在客户的日历上呢。
Chef, wie schreibt man »vorübergehend«? Die Bank fragt vor allem nach dem Ende.|How do you spell “temporary”, boss? The bank’s keen on the ending.|Comment écrit-on « provisoire », chef ? La banque s’intéresse surtout à la fin.|Come si scrive «temporaneo», capo? Alla banca interessa soprattutto la fine.|¿Cómo se escribe «temporal», jefe? Al banco le interesa sobre todo el final.|社長、「一時的」ってどう書くんでしたっけ。銀行はいつ終わるかが気になるようです。|老板，“暂时”怎么写来着？银行尤其关心这个“时”有多长。
Ich habe »voraussichtlicher Überschuss« in der Vorlage gelassen. Man hängt ja an alten Bräuchen.|I’ve left “projected surplus” on the form. I do like the old traditions.|J’ai laissé « excédent prévu » sur le formulaire. Je tiens aux traditions.|Ho lasciato «avanzo previsto» sul modulo. Sono affezionata alle tradizioni.|He dejado «superávit previsto» en el impreso. Me gustan las tradiciones.|用紙の「黒字見込み」は残しました。昔ながらの習慣は大事ですから。|表格上的“预计盈余”我没删。老传统嘛，舍不得。
Wir könnten die Ausgaben halbieren. Die linke Hälfte der Rechnung behält dann der Lieferant.|We could split the bill. The supplier can keep the left half.|On pourrait couper la facture en deux. Le fournisseur garderait la moitié gauche.|Potremmo dividere la fattura a metà. Al fornitore lasciamo quella di sinistra.|Podemos partir la factura en dos. Que el proveedor se quede con la mitad izquierda.|請求額を半分にしましょうか。請求書の左半分は先方にお返しして。|账单可以对半分。左半张留给供货商。
Ich habe den Saldo in Pfennige umgerechnet. Das war ein Fehler.|I converted the balance into pennies. That was a mistake.|J’ai converti le solde en centimes. Mauvaise idée.|Ho convertito il saldo in centesimi. Pessima idea.|He pasado el saldo a céntimos. Mala idea.|残高を補助通貨の単位に直しました。桁が増えただけでした。|我把余额换算成分了。早知道就不算了。
Den Kontoauszug habe ich gefaltet. Fangen Sie ruhig mit dem Briefkopf an.|I’ve folded the statement. Ease yourself in with the letterhead.|Je vous tends le relevé plié. Commencez donc par l’en-tête.|Le porgo l’estratto conto piegato. Cominci pure dall’intestazione.|Le dejo el extracto doblado. Empiece por el membrete.|明細書は折っておきました。まずは銀行名からご覧ください。|对账单我折好了。您先看看抬头，缓一缓。
Die Kasse hat jetzt einen doppelten Boden. Ich habe noch einmal drunter nachgesehen.|I gave the cashbox a false bottom. Just so I could check under it again.|J’ai ajouté un double fond à la caisse. Pour pouvoir encore regarder dessous.|Ho messo un doppio fondo alla cassa. Così ho potuto guardarci sotto un’altra volta.|He puesto un doble fondo en la caja. Así he podido volver a mirar debajo.|金庫を二重底にしました。もう一度、底の下を探せるように。|钱箱改成双层底了。这样还能再翻一次。
Wenn wir mit guten Aussichten zahlen dürften, könnte der Lieferant sogar rausgeben.|If we could pay in bright prospects, the supplier would owe us change.|Si on payait en belles perspectives, le fournisseur nous rendrait la monnaie.|Se pagassimo in belle prospettive, il fornitore ci darebbe perfino il resto.|Si pagáramos con buenas perspectivas, el proveedor hasta nos daría cambio.|明るい見通しで払えるなら、仕入先からお釣りが来ますよ。|要是能拿美好前景付账，供应商还得找零呢。
Ihr Füller schreibt wieder, Chef. Bei Schecks würde ich ihn noch etwas schonen.|Your pen works again, boss. I’d go easy on the cheques for now.|Votre stylo remarche, chef. Pour les chèques, je le ménagerais encore un peu.|La penna scrive di nuovo, capo. Per gli assegni la terrei ancora a riposo.|Su pluma ya escribe, jefe. Para los cheques yo le daría un poco más de descanso.|社長、万年筆は直りました。小切手を書くのはもう少し休ませましょう。|老板，钢笔修好了。签支票这事，还让它多歇几天吧。
Im Zahlungsplan habe ich eine Lücke gefunden. Sie ist genau so groß wie das fehlende Geld.|I found an opening in the payment schedule. Just the size of the shortfall.|J’ai trouvé un trou dans l’échéancier. Il a la taille exacte de ce qui nous manque.|Ho trovato un buco nello scadenzario. È grande quanto la somma che manca.|He encontrado un hueco en el calendario de pagos. Cabe justo el dinero que nos falta.|支払予定表に空きがありました。不足額がぴったり収まる大きさです。|付款计划里有个空当。正好能塞下咱们缺的那笔钱。
Ich habe die Belege gegen das Licht gehalten. Leider sind die Beträge echt.|I held the receipts up to the light. The figures are genuine, I’m afraid.|J’ai regardé les justificatifs par transparence. Hélas, les montants sont vrais.|Ho guardato le ricevute in controluce. Purtroppo le cifre sono autentiche.|He mirado los recibos al trasluz. Por desgracia, los importes son auténticos.|領収書を光に透かしてみました。残念ながら金額は本物です。|我把收据对着光看了看。很遗憾，金额是真的。
In der Spalte »verfügbar« steht noch Ihr Name. Hätten Sie kurz Zeit?|Your name’s still under “available”. Got a minute?|Il reste votre nom dans la colonne « disponible ». Vous avez une minute ?|Nella colonna «disponibile» resta il suo nome. Ha un minuto?|En la columna «disponible» aún figura su nombre. ¿Tiene un minuto?|「余裕あり」の欄に社長のお名前が。ちょっとお時間いいですか？|“可用”那栏还剩您的名字。您现在有空吗？
Ich habe den Gürtel schon enger geschnallt. Die nächste Lochung wäre kostenpflichtig.|I’ve tightened the belt. The next hole costs extra.|J’ai serré la ceinture. Le trou suivant est payant.|Ho già stretto la cinghia. Il prossimo buco si paga.|Ya me he apretado el cinturón. El siguiente agujero se cobra aparte.|もうベルトは締めました。次の穴を開けるのは有料です。|腰带已经勒紧了。再打一个眼得另收费。
Der Bankdirektor liebt klare Verhältnisse. Ich nehme ihm besser die Brille ab.|The bank manager likes a clear picture. I’d better take his glasses off.|Le directeur de la banque aime y voir clair. Je vais lui enlever ses lunettes.|Al direttore di banca piace vederci chiaro. Meglio togliergli gli occhiali.|Al director del banco le gusta verlo todo claro. Mejor le quito las gafas.|銀行の支店長は見通しの良さを大切にしています。眼鏡は外していただきましょう。|银行经理喜欢看得一清二楚。我还是先摘了他的眼镜吧。
`)
officeProposals.cash=registerLocale(`
Vergleichen Sie die Kreditkonditionen.|Compare loan terms.|Comparez les conditions de prêt.|Confronti le condizioni di credito.|Compare las condiciones del crédito.|融資条件を比べましょう。|比比贷款条件。
Wann kommt Geld herein?|When is money due in?|Quand encaisse-t-on ?|Quando incassiamo?|¿Cuándo cobramos?|入金予定はいつですか。|什么时候有进账？
Prüfen wir die nächsten Zahlungen.|Let’s check upcoming payments.|Vérifions les prochains paiements.|Verifichiamo le prossime scadenze.|Revisemos los próximos pagos.|直近の支払いを確認しましょう。|核对近期收支吧。
Was würde ein Kredit kosten?|What would a loan cost?|Combien coûterait un prêt ?|Quanto costerebbe un prestito?|¿Cuánto costaría un préstamo?|借りたらいくらかかるでしょう。|借钱要付多少利息？
Welche Rechnung wird zuerst fällig?|Which bill comes due first?|Quelle facture arrive à échéance en premier ?|Quale fattura scade per prima?|¿Qué factura vence primero?|最初に支払う請求書はどれですか？|哪张账单最先到期？
Reicht der nächste Zahlungseingang, um die Lücke zu schließen?|Will the next payment in cover the gap?|La prochaine rentrée suffira-t-elle à combler le trou ?|Il prossimo incasso basterà a coprire il buco?|¿Bastará el próximo cobro para cubrir el déficit?|次の入金で不足分を補えますか？|下一笔进账够补上缺口吗？
Prüfen Sie vor dem Bankgespräch, wie viel uns fehlt.|Check how much we’re short before you talk to the bank.|Avant de voir la banque, vérifiez combien il nous manque.|Prima di parlare con la banca, controlli quanto ci manca.|Antes de hablar con el banco, mire cuánto nos falta.|銀行に相談する前に、不足額をご確認ください。|先查清差多少钱，再找银行谈。
Schauen Sie im Zahlungskalender nach, ob das Geld rechtzeitig kommt.|Check the payment calendar to see if the money will arrive in time.|Vérifiez sur l’échéancier si l’argent arrivera à temps.|Controlli sullo scadenzario se i soldi arriveranno in tempo.|Mire en el calendario de pagos si el dinero llegará a tiempo.|支払カレンダーで入金が間に合うか確認しましょう。|看看收付款日历，钱能及时到账吗？
`)
officeLines.arrears=officeQuotes('staff.arrears.ramp','staff.arrears.landlord')
officeLines.paid=officeQuotes('staff.paid.stairs')
officeLines.paid.push(...registerLocale(`
Die Lohnlücke ist zu. Auf dem Kalender steht der nächste Zahltag schon in Rot.|The pay gap is covered. Next payday is already circled in red.|Les salaires sont couverts. La prochaine paie est déjà entourée en rouge.|Stipendi coperti. La prossima paga è già cerchiata in rosso.|Nóminas cubiertas. El próximo día de pago ya está marcado en rojo.|未払い給与の穴は埋まりました。次の給料日には赤丸を。|工资窟窿补上了。我已用红笔圈出下个发薪日。
`))
officeLines.broken=officeQuotes('cash.broken.diary')
officeLines.broken.push(...registerLocale(`
Ihre Zusage steht im Buch. Der passende Betrag lässt noch auf sich warten.|Your promise is on the books. The matching sum is taking its time.|Votre promesse figure au registre. La somme se fait attendre.|La promessa è a libro. La cifra si fa attendere.|Su promesa está anotada. El dinero se hace esperar.|お約束は記帳済みです。金額のほうが遅刻しています。|您的承诺已入账。说好的钱倒是迟到了。
`))
officeLines.kept=officeQuotes('cash.kept.ink')
officeLines.kept.push(...registerLocale(`
Ihr Wort ist gedeckt. Ich lege es zu den Wertpapieren.|Your word is good. I’ll file it with the securities.|Votre parole a de la valeur. Je la classe avec les titres.|La sua parola vale. La archivio con i titoli.|Su palabra tiene valor. La guardaré con los títulos.|お約束に裏付けがつきました。有価証券と一緒に保管します。|您的承诺兑现了。我把它和有价证券放一起。
`))
officeLines.recovery=officeQuotes('cash.recovered.voice')
officeLines.recovery.push(...registerLocale(`
Wir sind aus dem Minus. Den roten Stift lege ich in die Schublade. Vorne.|We’re out of the red. I’ll put the red pencil away. Within reach.|Le découvert est comblé. Je range le crayon rouge. Juste devant.|Siamo fuori dal rosso. Ripongo la matita rossa. A portata di mano.|Salimos del rojo. Guardo el lápiz rojo. Bien a mano.|赤字脱出です。赤鉛筆は引き出しへ。手前です。|走出赤字了。红铅笔放回抽屉，就放最顺手的地方。
`))

officeLines.research=registerLocale(`
Vorsprung gibt es gegen Aufpreis.|Getting ahead costs extra.|L’avance est en supplément.|Il vantaggio si paga a parte.|La ventaja lleva suplemento.|一歩先は別料金です。|想抢先得加钱。
Die Zukunft hat uns einen Kostenvoranschlag geschickt.|The future sent an estimate.|L’avenir nous envoie un devis.|Il futuro ci manda un preventivo.|El futuro nos manda presupuesto.|未来から見積書が届きました。|未来寄来了报价单。
Ein früher Einfall ist teurer als eine späte Einsicht.|Early inspiration costs more than hindsight.|L’idée de génie coûte moins cher après coup.|Il senno di poi costa meno del genio.|El ingenio sale más barato a toro pasado.|先見の明は後知恵より高くつきます。|先见之明比事后诸葛亮贵。
Das Labor nimmt Geld. Der Kalender nimmt sich Zeit.|The lab takes money. The calendar takes its time.|Le labo prend des sous. Le calendrier prend son temps.|Il laboratorio vuole soldi. Il calendario si prende tempo.|El laboratorio cobra. El calendario se toma su tiempo.|研究所はお金を、暦は時間を取ります。|实验室费钱，日历费时间。
Die preiswerteste Abteilung heißt Geduld.|Patience is our cheapest department.|La patience est notre service le moins cher.|La pazienza è il reparto meno caro.|Paciencia es el departamento más barato.|一番安上がりなのは辛抱課です。|最省钱的部门叫耐心科。
Unsere Konkurrenz hat auch einen Kalender.|Our competitors have calendars too.|La concurrence a aussi un calendrier.|Anche la concorrenza ha un calendario.|La competencia también tiene calendario.|競合の机にも暦があります。|对手也有日历。
Ich habe die Idee mit einem Preisschild versehen.|I’ve put a price tag on the idea.|J’ai mis une étiquette de prix sur l’idée.|Ho messo il cartellino del prezzo all’idea.|Le puse precio a la idea.|アイデアに値札を付けました。|我给这个点子挂上了价签。
Wer später klug wird, spart am Lehrgeld.|Late learners save on tuition.|Les retardataires économisent les frais de scolarité.|Chi impara tardi risparmia sulla retta.|Quien aprende tarde ahorra matrícula.|遅く学べば授業料は浮きます。|晚点学能省学费。
`)
officeProposals.research=registerLocale(`
Wie viel Zeit gewinnen wir?|How much time do we gain?|Combien de temps gagne-t-on ?|Quanto tempo guadagniamo?|¿Cuánto tiempo ganamos?|どれほど先行できますか。|能提前多久？
Vergleichen Sie beide Termine.|Compare the two dates.|Comparez les deux dates.|Confronti le due date.|Compare ambas fechas.|二つの日付を比べましょう。|比比这两个日期。
Lohnt sich der frühe Start?|Is the head start worth it?|Faut-il prendre de l’avance ?|Conviene partire prima?|¿Compensa adelantarse?|先行する価値はありますか。|抢先一步划算吗？
Prüfen Sie den Forschungsplan.|Review the research plan.|Examinez le projet de recherche.|Esamini il piano di ricerca.|Revise el plan de investigación.|研究計画を確認しましょう。|看看研发计划。
`)

officeLines.expansion=registerLocale(`
Noch ein Auftrag parallel? Dafür brauchen wir mehr als einen breiten Schreibtisch.|Another order in parallel? We’ll need more than a wider desk.|Une commande de plus en parallèle ? Un bureau plus large ne suffira pas.|Un altro ordine in parallelo? Non basta una scrivania più larga.|¿Otro pedido en paralelo? No basta un escritorio más ancho.|並行してもう一件？ 机を広げるだけでは足りません。|同时再做一单？光换张大办公桌可不够。
Zeichnen kostet weniger als Umziehen. Planen wir eine weitere Linie.|Drawing is cheaper than moving. Let’s plan another line.|Un croquis coûte moins qu’un déménagement. Dessinons une ligne de plus.|Disegnare costa meno di un trasloco. Progettiamo un’altra linea.|Un dibujo cuesta menos que una mudanza. Tracemos otra línea.|引っ越しより図面のほうが安上がりです。もう一列描きましょう。|画图比搬家省钱。再规划一条线吧。
`)
officeLines.delegate=registerLocale(`
Sie müssen nicht alles selbst tun. Sogar das Delegieren würde ich Ihnen abnehmen.|You needn’t do everything. I’d even delegate for you.|Vous pouvez déléguer. Je peux même m’en charger pour vous.|Può delegare. Potrei perfino delegare per lei.|Puede delegar. Hasta podría delegar por usted.|全部なさらずに。仕事を任せる仕事もお任せください。|您不用事事亲为。连分工这事都能交给我。
Was darf künftig ohne Ihren Segen passieren? Die Zuständigkeiten liegen hier.|What may happen without your blessing? Here are the duties.|Qu’autorisez-vous sans votre bénédiction ? Voici les tâches.|Cosa si può fare senza la sua benedizione? Ecco gli incarichi.|¿Qué se permite sin su bendición? Aquí tiene las tareas.|どこまで社長の決裁を省きますか。分担表はこちらです。|哪些事不用您点头？分工表在这儿。
`)
officeLines.upgrade=registerLocale(`
Die Maschine könnte mehr. Das Angebot auch, wenn es billiger wäre.|The machine could do more. So could the offer, at a lower price.|La machine pourrait faire mieux. Le devis aussi, en baissant le prix.|La macchina può migliorare. Anche il preventivo, se cala.|La máquina podría mejorar. El precio también, si bajara.|機械は性能向上の余地あり。見積もりは値下げの余地あり。|机器有提升空间。报价也有下降空间。
Der Umbau braucht eine Pause. Prüfen Sie, ob der Auftrag mitpausieren kann.|A refit needs downtime. Can the order take a break too?|L’installation impose un arrêt. La commande peut-elle attendre ?|La modifica richiede una pausa. L’ordine può aspettare?|La mejora requiere una pausa. ¿Puede esperar el pedido?|改造には休止が必要です。注文も待ってくれるでしょうか。|改装得停机。订单也能跟着休息吗？
`)
officeLines.stake=registerLocale(`
Die Nachbarn verkaufen Anteile. Wie viel Mitsprache passt in unsere Kasse?|Shares next door. How much say can we afford?|Des parts chez les voisins. Quel poids pouvons-nous nous offrir ?|Quote dei vicini. Quanta voce in capitolo possiamo permetterci?|Acciones de los vecinos. ¿Cuánta voz podemos permitirnos?|お隣の株です。発言権はいくら分買えますか。|隔壁的股份。咱们买得起多少话语权？
Darf ich den Preis für ein Wörtchen nebenan vorlesen?|Shall I read out the price of a say next door?|Vous voulez le tarif pour avoir votre mot à dire chez le voisin ?|Le leggo il prezzo per dire la sua dai vicini?|¿Le leo el precio de opinar en casa del vecino?|お隣で口を出すお値段、読み上げますか。|想在隔壁说上话？我给您报个价。
`)
officeLines.board=officeQuotes('memory.board.chair')
officeLines.board.push(...registerLocale(`
Letzte Warnung. Ich lasse das Namensschild vorerst angeschraubt. Prüfen Sie den Bericht.|Final warning. I’ll leave your nameplate up for now. Read the report.|Dernier avis. Je laisse votre plaque en place pour l’instant. Lisez le rapport.|Ultimo avviso. Lascio la targhetta al suo posto per ora. Legga il rapporto.|Último aviso. De momento dejo su placa puesta. Lea el informe.|最後通告です。表札は今のところ外しません。報告書をご覧ください。|最后警告。您的名牌暂时不拆，先看看报告。
`))
