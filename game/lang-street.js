'use strict'

registerLocale(`
Klicke auf einen Passanten, ein Fahrrad oder ein Auto.|Select a pedestrian, bicycle or car.|Sélectionne un passant, un vélo ou une voiture.|Scegli un passante, una bici o un’auto.|Selecciona un peatón, una bici o un coche.|歩行者、自転車、車を選択してください。|请选择行人、自行车或汽车。
Straßenumfrage|Street survey|Micro-trottoir|Sondaggio in strada|Encuesta en la calle|街頭調査|街头调查
Im Auto|Driving|En voiture|In auto|En coche|車で移動中|开车
Mit dem Rad|Cycling|À vélo|In bici|En bici|自転車で移動中|骑自行车
Mit dem E-Roller|On a scooter|En trottinette|In monopattino|En patinete|電動キックボードで移動中|骑电动滑板车
Zu Fuß|On foot|À pied|A piedi|A pie|徒歩|步行
Kennen Sie unsere Firma?|Heard of our company?|Vous nous connaissez ?|Conosce la nostra ditta?|¿Conoce nuestra empresa?|うちの会社をご存じですか？|听说过我们公司吗？
Würden Sie das kaufen?|Would you buy it?|Vous achèteriez ça ?|Lo comprerebbe?|¿Lo compraría?|買いたいと思いますか？|您愿意买吗？
Haben wir der Stadt geholfen?|Have we helped the town?|Avons-nous aidé la ville ?|Abbiamo aiutato la città?|¿Hemos ayudado al pueblo?|町への貢献をご存じですか？|我们为本地做过什么？
Firma bekannt|Know the firm|Connaissent la société|Conoscono la ditta|Conocen la empresa|会社の認知度|知道公司
Kaufinteresse|Would buy|Prêts à acheter|Comprerebbero|Comprarían|購入意向|愿意购买
Spende in Erinnerung|Recall a donation|Se souviennent d’un don|Ricordano una donazione|Recuerdan un donativo|寄付を覚えている人|记得捐款
Ja-Stimmen pro Frage|Yes votes per question|« Oui » par question|Sì per domanda|Sí por pregunta|各質問の「はい」|每题肯定答复
Letzte 12 Monate|Last 12 months|12 derniers mois|Ultimi 12 mesi|Últimos 12 meses|過去12か月|过去12个月
Bis zu 48 Interviews|Up to 48 interviews|48 entretiens maxi|Fino a 48 interviste|Hasta 48 entrevistas|最大48件|最多48次访谈
`)

registerDialogHelp(`
askStreet:brand|Frage nach dem Ruf der Firma. Jede Person zählt je Produkt nur einmal.|Ask about your reputation. Each person counts once per product.|Demande ton image de marque. Une voix par personne et par produit.|Chiedi della tua reputazione. Un voto a testa per prodotto.|Pregunta por tu reputación. Un voto por persona y producto.|評判を聞きます。製品ごとに一人一票です。|询问公司口碑。每人每种产品只计一票。
askStreet:goods|Erfahre, ob Preis und Verfügbarkeit zum Kauf einladen.|Find out if price and availability encourage a purchase.|Le prix et la disponibilité incitent-ils à acheter ?|Scopri se prezzo e disponibilità invogliano a comprare.|Averigua si el precio y la disponibilidad animan a comprar.|価格や品ぞろえが購買意欲にどう響くか聞きます。|了解价格和供货情况对购买意愿的影响。
askStreet:town|Frage, welche deiner Spenden in der Stadt Gesprächsstoff ist.|Ask which donation people still talk about.|Demande de quel don on parle encore en ville.|Chiedi quali donazioni fanno ancora parlare di te.|Pregunta de qué donativo se sigue hablando.|どの寄付が今も話題か尋ねます。|问问大家还记得哪笔捐款。
`)

// A headline stays short enough for a moving target. Its second line completes the story on click.
const streetTales=[
  registerLocale(`
Auf dem Weg zur Arbeit. Der Wecker hat gekündigt.|Off to work. The alarm clock quit.|Au travail. Le réveil a démissionné.|Al lavoro. La sveglia si è licenziata.|Al trabajo. Dimitió el despertador.|出勤中。目覚まし時計は退職した。|去上班。闹钟辞职了。
Dreißig Jahre hat er mich geweckt. Heute hab ich ihn geschüttelt und dabei ist ein Zettel rausgefallen. „Mach deinen Krach doch selber.“|It woke me up for thirty years. Today I shook it and a note fell out. “Make your own racket.”|Trente ans de service. Ce matin, je le secoue et un mot tombe. « Fais ton boucan toi-même. »|Trent’anni di servizio. Oggi la scuoto e cade un biglietto. «Fattelo tu il baccano.»|Treinta años de servicio. Hoy lo sacudo y cae una nota. «Haz tú el ruido».|三十年も起こしてくれたんです。今朝振ったら紙切れが。「自分で鳴れ」って。|它叫了我三十年。今早我一摇，掉出来一张字条。「自己吵去吧。」
`),
  registerLocale(`
Zum Angeln. Die Würmer wissen von nichts.|Going fishing. The worms have no idea.|À la pêche. Les vers ne savent rien.|A pesca. I vermi non lo sanno.|A pescar. Los gusanos no saben nada.|釣りへ。ミミズには内緒。|去钓鱼。蚯蚓还蒙在鼓里。
Letzte Woche hab ich denselben Karpfen dreimal gefangen. Heute bring ich ihm die Zeitung mit. Wir kennen uns ja jetzt.|Caught the same carp three times last week. Brought him the paper today. We’re on first-name terms.|Trois fois la même carpe la semaine dernière. Je lui apporte le journal, on se tutoie maintenant.|La settimana scorsa ho preso la stessa carpa tre volte. Le porto il giornale, ormai ci diamo del tu.|Pesqué la misma carpa tres veces la semana pasada. Hoy le llevo el diario. Ya somos de la familia.|先週は同じ鯉を三度釣りました。今日は新聞を届けます。もう顔見知りですから。|上周钓上来三次，都是同一条鲤鱼。今天给它捎份报纸，都是熟人了。
`),
  registerLocale(`
Zum Amt. Hat vorsorglich ein Butterbrot dabei.|Off to town hall. Packed a lunch.|À la mairie, casse-croûte en poche.|In municipio con un panino di scorta.|Al ayuntamiento con bocadillo de reserva.|市役所へ。念のため弁当持参。|去市政厅。保险起见带了干粮。
Ich wollte nur fragen, wo man hier eine Nummer zieht. Dafür brauche ich jetzt eine Nummer.|I only asked where to take a number. Turns out you need a number for that.|Je voulais juste savoir où prendre un ticket. Pour ça, il me faut un ticket.|Volevo solo sapere dove prendere il numero. Serve un numero anche per quello.|Solo pregunté dónde se coge número. Hace falta número para eso.|整理券をどこでもらうか聞きたいだけなのに、そのための整理券が要るんです。|我只是想问上哪儿取号。他们说，问这个也得先取号。
`),
  registerLocale(`
Zur Bank. Das Sparschwein verlangt einen Anwalt.|Off to the bank. The piggy bank wants a lawyer.|À la banque. La tirelire exige un avocat.|In banca. Il salvadanaio vuole un avvocato.|Al banco. La hucha exige un abogado.|銀行へ。貯金箱が弁護士を呼んでいる。|去银行。存钱罐要求请律师。
Mein Sohn spart für ein Pony. Ich hab ihm die Zinsen ausgerechnet. Er hat gefragt, ob es auch gebrauchte Ponys gibt.|My boy’s saving for a pony. I showed him the interest. He asked if they sell used ponies.|Mon fils économise pour un poney. Vu les intérêts, il en cherche un d’occasion.|Mio figlio risparmia per un pony. Visti gli interessi, ne cerca uno usato.|Mi hijo ahorra para un poni. Al ver los intereses preguntó si los vendían de segunda mano.|息子がポニーを買うために貯金中。利息を計算したら「中古のポニーもある？」って。|儿子在攒钱买小马。我给他算了利息，他问有没有二手小马。
`),
  registerLocale(`
Zum Chor. Singt die zweite Meinung.|Choir practice. Sings second opinion.|À la chorale. Chante la contradiction.|Al coro. Canta fuori dal coro.|Al coro. Canta la nota discordante.|合唱団へ。担当は反対意見。|去合唱团。负责唱反调。
Der Dirigent hat mir eine Solostelle angeboten. Donnerstag um vier. Die anderen proben mittwochs.|The conductor gave me a solo. Thursday at four. Everyone else rehearses on Wednesday.|Le chef m’a offert un solo le jeudi à quatre heures. Les autres répètent le mercredi.|Ho un assolo il giovedì alle quattro. Gli altri provano il mercoledì.|Me dieron un solo el jueves a las cuatro. Los demás ensayan el miércoles.|指揮者がソロをくれました。木曜の四時です。みんなの練習は水曜です。|指挥让我独唱，周四四点。其他人周三排练。
`),
  registerLocale(`
Zum Bäcker. Verhandelt über das letzte Hörnchen.|To the bakery. Bidding for the last croissant.|À la boulangerie. Le dernier croissant est en jeu.|Al forno. Si tratta per l’ultimo cornetto.|A la panadería. Negocia el último cruasán.|パン屋へ。最後の一個を交渉中。|去面包房。争取最后一个牛角包。
Seit ich die Brötchen fürs Büro hole, grüßt mich sogar der Prokurist. Aber nur auf dem Hinweg.|Since I started getting rolls for the office, even the director says hello. Only on the way in, though.|Depuis que je rapporte le pain au bureau, même le directeur me salue. Seulement à l’aller.|Da quando porto i panini in ufficio mi saluta perfino il direttore. Solo all’andata.|Desde que llevo pan a la oficina me saluda hasta el director. Solo a la ida.|職場にパンを買っていくと部長まで挨拶してくれます。朝だけですが。|自从我负责给办公室买面包，连经理都跟我打招呼。只限早上。
`),
  registerLocale(`
Zum Standesamt. Nur mal Preise gucken.|At the registry office. Just checking prices.|Au bureau des mariages. On compare les prix.|In comune per le nozze. Solo un preventivo.|Al registro civil. Solo mira precios.|婚姻届の窓口へ。まずは見積もり。|去婚姻登记处。先问问价。
Wir wollten ganz klein heiraten. Meine Mutter hat das verstanden. Sie hat nur die kleine Blaskapelle bestellt.|We wanted a tiny wedding. Mother understands. She booked the small brass band.|On voulait un tout petit mariage. Maman a compris. Elle a réservé la petite fanfare.|Volevamo nozze intime. Mamma ha capito. Ha prenotato la banda piccola.|Queríamos una boda pequeña. Mamá lo entendió. Contrató la banda pequeña.|ささやかな結婚式がいいと言ったら、母が小さいほうの楽団を呼んでくれました。|我们说婚礼要从简。妈妈听懂了，订了小号的铜管乐队。
`),
  registerLocale(`
Zur Post. Schickt sich selbst gute Nachrichten.|Off to mail some good news home.|À la poste pour s’envoyer de bonnes nouvelles.|Alla posta per spedirsi buone notizie.|A Correos para enviarse buenas noticias.|郵便局へ。自分に朗報を送る。|去邮局。给自己寄点好消息。
Zwischen all den Rechnungen liegt morgen ein Brief, in dem steht, dass ich eine Reise gewonnen habe. Die Briefmarke war schon das halbe Reisegeld.|Tomorrow, among the bills, I’ll win a holiday by post. The stamp cost half my travel budget.|Demain parmi les factures, une lettre m’annonce un voyage gagné. Le timbre a mangé la moitié du budget.|Domani fra le bollette troverò un viaggio premio. Il francobollo è già costato metà del viaggio.|Mañana entre las facturas ganaré un viaje por carta. El sello ya costó la mitad del viaje.|明日は請求書に混じって旅行当選の手紙が来ます。切手代で旅費の半分が飛びましたけど。|明天一堆账单里会有封信，说我抽中了旅行大奖。邮票花掉了我一半旅费。
`),
  registerLocale(`
Ins Kino. Der Schurke schuldet noch Geld.|Off to the cinema. The villain owes money.|Au cinéma. Le méchant a des dettes.|Al cinema. Il cattivo ha dei debiti.|Al cine. El malo debe dinero.|映画館へ。悪役に貸しがある。|去电影院。反派还欠着钱。
Mein Bruder spielt im Krimi die Leiche. Seit der Premiere verlangt er für jedes Stillhalten Gage. Sogar beim Friseur.|My brother plays the corpse. Since opening night he charges for sitting still. Even at the barber’s.|Mon frère joue le cadavre. Depuis la première il se fait payer pour rester immobile, même chez le coiffeur.|Mio fratello fa il morto. Dalla prima si fa pagare per stare fermo. Anche dal barbiere.|Mi hermano hace de cadáver. Desde el estreno cobra por quedarse quieto. Hasta en la peluquería.|弟は死体役。初日以来、じっとしているだけで出演料を請求します。床屋でも。|我弟演尸体。首映之后，只要坐着不动就要片酬。理发时也要。
`),
  registerLocale(`
Zum Schachclub. Flieht vor der eigenen Dame.|Off to chess club. The queen is in pursuit.|Aux échecs. La dame est à ses trousses.|Agli scacchi. La regina è alle calcagna.|Al ajedrez. Le persigue su propia dama.|チェスへ。自分の女王から逃走中。|去棋社。正被己方皇后追赶。
Unser Vereinsmeister denkt seit Dienstag über seinen nächsten Zug nach. Wir haben ihm die Miete fürs Brett erhöht.|Our champion’s been thinking since Tuesday. We raised the rent on his board.|Notre champion réfléchit depuis mardi. On lui a augmenté le loyer de l’échiquier.|Il campione pensa da martedì. Gli abbiamo aumentato l’affitto della scacchiera.|El campeón lleva desde el martes pensando. Le subimos el alquiler del tablero.|名人が火曜からずっと長考中なので、盤の家賃を上げました。|冠军从周二就开始长考。我们给他的棋盘涨了房租。
`),
  registerLocale(`
Zum Zahnarzt. Die Knie klappern schon vor.|At the dentist’s. Knees chattering in advance.|Chez le dentiste. Les genoux claquent déjà.|Dal dentista. Battono già le ginocchia.|Al dentista. Ya le castañetean las rodillas.|歯医者へ。膝が先にガタガタ。|去看牙。膝盖先打起了颤。
Er hat gesagt, ich soll den Mund aufmachen. Ich hab nach dem Preis gefragt. Jetzt redet er von einer zweiten Sitzung.|He told me to open my mouth. I asked how much. Now he says we’ll need a second visit.|Il m’a dit d’ouvrir la bouche. J’ai demandé le prix. Là il parle d’une deuxième séance.|Mi ha detto di aprire la bocca. Ho chiesto il prezzo. Adesso parla di una seconda seduta.|Me dijo que abriera la boca. Pregunté el precio. Ahora habla de otra visita.|口を開けてと言われて料金を聞いたら、続きは次回だそうです。|他让我张嘴。我问了价钱，现在他说还要再来一趟。
`),
  registerLocale(`
Zum Bahnhof. Holt den falschen Onkel ab.|To the station. Picking up the wrong uncle.|À la gare. Va chercher le mauvais oncle.|In stazione. Va a prendere lo zio sbagliato.|A la estación. Espera al tío equivocado.|駅へ。迎えるのは別の叔父さん。|去车站。要接的是别人家的叔叔。
Letztes Mal hab ich einen fremden Herrn mitgebracht. Er hat den Abwasch gemacht. Wir hoffen alle, dass er wiederkommt.|Last time I brought home a stranger. He did the dishes. We’re all hoping he comes back.|La dernière fois j’ai ramené un inconnu. Il a fait la vaisselle. On espère tous le revoir.|L’altra volta ho portato a casa uno sconosciuto. Ha lavato i piatti. Speriamo che torni.|La última vez traje a un desconocido. Lavó los platos. Todos esperamos que vuelva.|前回は知らない人を連れて帰ったら、お皿を洗ってくれてね。また来てほしいなあ。|上次接回来一个陌生人。他把碗洗了。全家都盼着他再来。
`),
  registerLocale(`
Zur Probe bei der Feuerwehr. Bringt Kerzen mit.|Fire drill. Bringing candles.|Exercice incendie. Apporte des bougies.|Prova antincendio. Porta candele.|Simulacro de incendios. Lleva velas.|消防訓練へ。ろうそく持参。|去消防演习。自带蜡烛。
Unser Hauptmann wird sechzig. Letztes Jahr haben sie ihm die Torte mit Schaum gelöscht. Diesmal gibt’s Blechkuchen.|Our captain is sixty. Last year they put his cake out with foam. This time we’ve got a sheet cake.|Notre capitaine a soixante ans. L’an dernier on a éteint son gâteau à la mousse. Cette fois, une tarte plate.|Il capitano fa sessant’anni. L’anno scorso spensero la torta con la schiuma. Stavolta crostata.|El capitán cumple sesenta. El año pasado apagaron la tarta con espuma. Esta vez toca bizcocho.|隊長が還暦でね。去年はケーキに消火剤をかけられたから今年は薄焼きです。|队长六十大寿。去年他们用泡沫灭了蛋糕上的火。今年改吃薄饼。
`),
  registerLocale(`
Zum Flohmarkt. Kauft den eigenen Krempel zurück.|To the flea market. Buying it all back.|Aux puces. Rachète ses vieilleries.|Al mercatino. Ricompra le sue cianfrusaglie.|Al mercadillo. Recompra sus trastos.|蚤の市へ。自分のガラクタを買い戻す。|去跳蚤市场赎回自己的破烂。
Gestern war das noch unser kaputter Stuhl. Heute heißt er „frühes Einzelstück“ und ich darf ihn in Raten zahlen.|Yesterday it was our broken chair. Today it’s an “early original” and I can pay in instalments.|Hier c’était notre chaise cassée. Aujourd’hui c’est une « pièce unique » payable à crédit.|Ieri era la nostra sedia rotta. Oggi è un «pezzo unico» e posso pagare a rate.|Ayer era nuestra silla rota. Hoy es una «pieza única» y puedo pagar a plazos.|昨日までうちの壊れた椅子でした。今日は「初期の一点物」で分割払いもできますって。|昨天还是我家的破椅子。今天叫「早期孤品」，可以分期付款。
`),
  registerLocale(`
Zur Tanzstunde. Beide linken Füße sind dabei.|To dance class. Both left feet present.|Au bal avec deux pieds gauches.|A ballo con due piedi sinistri.|A bailar con los dos pies izquierdos.|ダンス教室へ。左足が二本。|去学跳舞。两只左脚都到齐了。
Die Lehrerin hat uns heute freie Partnerwahl versprochen. Der Besen steht schon wieder neben meinem Stuhl.|Teacher said we could choose partners today. The broom’s by my chair again.|On choisit son partenaire ce soir. Le balai est déjà à côté de ma chaise.|Oggi scegliamo con chi ballare. La scopa è di nuovo accanto alla mia sedia.|Hoy elegimos pareja. La escoba ya está otra vez junto a mi silla.|今日は相手を選べるそうです。私の椅子の隣にはまたほうきが。|老师说今天自由选舞伴。扫帚又靠在我椅子旁了。
`),
  registerLocale(`
Zur Bücherei. Der Krimi ist seit Mai überfällig.|To the library. Mystery overdue since May.|À la bibliothèque. Polar en retard depuis mai.|In biblioteca. Giallo in ritardo da maggio.|A la biblioteca. Debe el libro desde mayo.|図書館へ。推理小説は五月から延滞中。|去图书馆。侦探小说五月就该还了。
Jetzt weiß ich endlich, wer der Täter ist. Laut Mahnung bin ich’s.|At last I know who did it. According to the overdue notice, I did.|Je sais enfin qui est coupable. D’après le rappel, c’est moi.|Ora so chi è il colpevole. Secondo il sollecito sono io.|Ya sé quién es culpable. Según el aviso, yo.|やっと犯人が分かりました。督促状によると私です。|终于知道凶手是谁了。催还单上写着，是我。
`),
  registerLocale(`
Zum Tierarzt. Der Papagei braucht ein Alibi.|Off to the vet. The parrot needs an alibi.|Chez le vétérinaire. Le perroquet cherche un alibi.|Dal veterinario. Il pappagallo cerca un alibi.|Al veterinario. El loro necesita coartada.|動物病院へ。オウムにアリバイが必要。|去兽医那儿。鹦鹉需要不在场证明。
Er ruft den ganzen Tag „Herein!“. Wir wohnen neben der Sparkasse. Gestern hatten wir drei Beratungsgespräche.|All day he shouts “Come in!” We live next to the bank. We gave three consultations yesterday.|Il crie « Entrez ! » toute la journée. On habite à côté de la banque. Hier, trois rendez-vous.|Urla «Avanti!» tutto il giorno. Viviamo accanto alla banca. Ieri tre consulenze.|Grita «¡Adelante!» todo el día. Vivimos al lado del banco. Ayer dimos tres consultas.|一日中「どうぞ！」と叫ぶんです。うちは銀行の隣でね、昨日は三件も相談に乗りました。|它整天喊「请进！」我家在银行隔壁。昨天接了三拨业务咨询。
`),
  registerLocale(`
Zum Kegeln. Hat die Ausreden frisch gebügelt.|Going bowling with freshly pressed excuses.|Au bowling, excuses bien repassées.|Al bowling con le scuse stirate.|A los bolos con las excusas planchadas.|ボウリングへ。言い訳の準備は万全。|去打保龄球。借口都熨平了。
Wir spielen um einen Schinken. Seit der Metzger die Bahn vermessen hat, gewinnt immer der Metzger.|We play for a ham. Ever since the butcher measured the lane the butcher always wins.|On joue un jambon. Depuis que le boucher a mesuré la piste, il gagne toujours.|Ci giochiamo un prosciutto. Da quando il macellaio ha misurato la pista vince sempre lui.|Nos jugamos un jamón. Desde que el carnicero midió la pista gana siempre él.|賞品はハムです。肉屋がレーンの寸法を測って以来、優勝はいつも肉屋です。|奖品是一只火腿。自从肉铺老板量过球道，每回都是他赢。
`),
  registerLocale(`
Zum Friseur. Nur die Schulden bleiben lang.|To the barber. Only the debts stay long.|Chez le coiffeur. Seules les dettes restent longues.|Dal parrucchiere. Solo i debiti restano lunghi.|A la peluquería. Solo las deudas siguen largas.|散髪へ。長いままなのは借金だけ。|去理发。只有账单越留越长。
Ich gehe wegen der Neuigkeiten hin. Wenn es nichts zu erzählen gibt, lässt er mich mit nassen Haaren warten, bis was passiert.|I go for the gossip. On slow days he leaves me there with wet hair until something happens.|J’y vais pour les potins. Les jours calmes, il me laisse les cheveux mouillés en attendant un scandale.|Ci vado per i pettegolezzi. Nei giorni tranquilli aspetto coi capelli bagnati finché succede qualcosa.|Voy por los chismes. Si no hay, me deja con el pelo mojado hasta que pasa algo.|お目当ては噂話。何もない日は事件が起きるまで髪がぬれたまま待たされます。|我去听八卦。没新闻时，他就让我顶着湿头发等，直到城里出点事。
`),
  registerLocale(`
Zur Fahrschule. Übt den Schulterblick aufs Leben.|Driving school. Looking back on life.|À l’auto-école. Coup d’œil sur le passé.|A scuola guida. Uno sguardo al passato.|A la autoescuela. Mira al pasado.|教習所へ。人生を振り返る。|去驾校。练习回首人生。
Ich unterrichte seit zwanzig Jahren. Meine beste Schülerin hat gleich beim ersten Versuch eingeparkt. In meinem Wohnzimmer.|I’ve taught for twenty years. My best student parked on her first try. In my living room.|J’enseigne depuis vingt ans. Ma meilleure élève a réussi son premier créneau. Dans mon salon.|Insegno da vent’anni. La mia allieva migliore ha parcheggiato al primo colpo. Nel mio salotto.|Llevo veinte años enseñando. Mi mejor alumna aparcó a la primera. En mi salón.|教官歴二十年。一番の生徒は一発で駐車を決めました。うちの居間に。|我教了二十年车。最好的学生一次就停进去了。停在我家客厅。
`),
  registerLocale(`
Zum Wochenmarkt. Sucht eine ehrliche Waage.|At the market. Looking for honest scales.|Au marché. Cherche une balance honnête.|Al mercato. Cerca una bilancia onesta.|Al mercado. Busca una balanza honrada.|朝市へ。正直なはかりを探す。|去集市。寻找一杆诚实的秤。
Ein Pfund Kirschen hat gestern vierhundert Gramm gewogen. Der Händler sagt, die anderen hundert seien für die Kerne.|Bought a pound of cherries, got twelve ounces. Apparently the stones are extra.|Une livre de cerises pesait quatre cents grammes hier. Les cent autres, c’est pour les noyaux.|Mezzo chilo di ciliegie pesava quattro etti. Il resto, dice lui, è per i noccioli.|Medio kilo de cerezas pesaba cuatrocientos gramos. Dice que el resto es por los huesos.|五百グラムのサクランボが四百しかない。百グラムは種の分だそうです。|昨天买一斤樱桃只有八两。摊主说，剩下二两算核。
`),
  registerLocale(`
Ins Fundbüro. Vermisst den roten Faden.|Lost property. Looking for the plot.|Aux objets trouvés. A perdu le fil.|Agli oggetti smarriti. Cerca il filo del discorso.|A objetos perdidos. Perdió el hilo.|遺失物係へ。話の筋を見失った。|去失物招领处。丢了头绪。
Ich wollte meinen Schirm abholen. Jetzt leite ich die Abteilung. Keiner weiß mehr, wo der vorige Leiter ist.|I went to collect my umbrella. Now I run the place. Nobody can find the last manager.|Je venais récupérer mon parapluie. Je dirige le service à présent. On a perdu le directeur.|Cercavo il mio ombrello. Ora dirigo l’ufficio. Non si trova il vecchio direttore.|Fui a recoger mi paraguas. Ahora dirijo la oficina. Se ha perdido el director anterior.|傘を引き取りに行ったら係長になりました。前任者が行方不明なんです。|本来是去领伞的。现在我是主任了。上任主任找不着了。
`),
  registerLocale(`
Zur Zeitung. Hat ein Dementi vorbestellt.|Off to the paper. Pre-ordered a denial.|Au journal. A réservé un démenti.|Al giornale. Ha prenotato una smentita.|Al periódico. Encargó un desmentido.|新聞社へ。訂正記事を予約済み。|去报社。提前订了辟谣版面。
Meine Schwester schreibt die Horoskope. Seit unserem Streit habe ich dreimal pro Woche Schwierigkeiten am Arbeitsplatz.|My sister writes the horoscopes. Since we fell out I have trouble at work three times a week.|Ma sœur écrit les horoscopes. Depuis notre dispute, j’ai des ennuis au travail trois fois par semaine.|Mia sorella scrive l’oroscopo. Da quando litighiamo ho problemi al lavoro tre volte a settimana.|Mi hermana escribe el horóscopo. Desde nuestra pelea tengo problemas laborales tres veces por semana.|姉が星占いを書いています。けんかしてから週に三度は仕事運が最悪です。|我姐写星座运势。自从吵了一架，我每周都有三天事业不顺。
`),
  registerLocale(`
Nach Hause. Der Sonntagsbraten ist auf Bewährung.|Heading home. The roast is on probation.|À la maison. Le rôti est en sursis.|A casa. L’arrosto è in libertà vigilata.|A casa. El asado está en libertad condicional.|帰宅中。ローストは執行猶予中。|回家。烤肉还在缓刑期。
Mein Vater kocht nach Gehör. Wenn der Rauchmelder singt, sollen wir uns schon mal hinsetzen.|Dad cooks by ear. When the smoke alarm sings, it’s time to sit down.|Papa cuisine à l’oreille. Quand l’alarme chante, on passe à table.|Papà cucina a orecchio. Quando canta l’allarme, tutti a tavola.|Papá cocina de oído. Cuando canta la alarma, a la mesa.|父は音で料理します。警報器が歌い始めたら食卓に着く合図です。|爸爸做饭全靠听。烟雾报警器一唱歌，我们就该入座了。
`)
]

const streetReplies={
  support:registerLocale(`
Durch die Spende bin ich auf Ihre Firma gekommen. Der Preis passt auch. Das probiere ich aus.|I heard about your company through the donation. The price is right too. I’ll try it.|Votre don m’a fait connaître votre entreprise. Le prix me va aussi. Je vais essayer.|Ho scoperto la vostra azienda grazie alla donazione. Anche il prezzo va bene. Proverò.|Conocí su empresa por la donación. El precio también me convence. Lo probaré.|寄付がきっかけで御社を知りました。値段も手ごろだし、試してみます。|我从捐款的事知道了你们公司。价格也合适，我想试试。
Wer hier im Ort hilft, kommt bei mir auf den Einkaufszettel. Gleich unter die Butter.|If you help the town, you’re on my shopping list. Right below the butter.|Vous aidez la ville, je vous ajoute à ma liste de courses. Juste sous le beurre.|Chi aiuta il paese entra nella mia lista della spesa. Subito sotto il burro.|Si ayudan al pueblo, entran en mi lista de la compra. Justo debajo de la mantequilla.|町を助けてくれる会社なら買い物リストに入れます。バターのすぐ下に。|你们为镇上出了力，我就把你们写进购物清单。排在黄油下面。
`),
  donate:registerLocale(`
Die Feuerwehrspende! Mein Schwager ist da. Er hat Ihren Namen sogar richtig auf die Dankeskarte geschrieben.|The fire brigade donation! My brother-in-law even spelled your name right on the thank-you card.|Le don aux pompiers ! Mon beau-frère y est. Il a même bien écrit votre nom sur la carte.|La donazione ai pompieri! Mio cognato ha perfino scritto bene il vostro nome sui ringraziamenti.|¡La donación a los bomberos! Mi cuñado hasta escribió bien su nombre en la tarjeta.|消防団への寄付ですね！義兄がお礼状に御社の名前を間違えずに書きましたよ。|给消防队的捐款！我姐夫这回连感谢卡上贵公司的名字都写对了。
Die Feuerwehr redet noch von Ihrem Geld. Beim letzten Fest fiel Ihr Name öfter als das Wort Bier.|The brigade still talks about your gift. At their last party your name came up more often than beer.|Les pompiers parlent encore de votre don. À la fête on citait votre nom plus souvent que la bière.|I pompieri parlano ancora del vostro dono. Alla festa vi hanno nominato più spesso della birra.|Los bomberos aún hablan de su donación. En la fiesta se oyó más su nombre que la palabra cerveza.|消防団で今も寄付の話が出ます。宴会ではビールより御社の名前をよく聞きました。|消防队还在说那笔捐款。上次聚会上，提贵公司的次数比提啤酒还多。
`),
  shelter:registerLocale(`
Die Futterspende fürs Tierheim! Seitdem rennt der Dackel jedem Ihrer Laster hinterher. Der hält Sie für einen Lieferservice.|The food for the shelter! Now the dachshund chases your trucks. He thinks you deliver.|La nourriture pour le refuge ! Depuis, le teckel suit vos camions. Il croit que vous livrez à domicile.|Il cibo per il rifugio! Ora il bassotto rincorre i vostri camion. Pensa che facciate consegne a domicilio.|¡La comida para la protectora! El perro salchicha persigue sus camiones. Cree que reparten a domicilio.|保護施設への餌の寄付ね！あれからダックスフントが御社のトラックを追いかけるんです。出前だと思って。|给动物收容所捐的饲料！从那以后腊肠犬见到你们的卡车就追，以为是送餐的。
`),
  pond:registerLocale(`
Sie haben für den Badeteich gespendet! Der Bademeister hat sogar die Enten zum Unterschreiben geholt.|You gave to the pond fund! The lifeguard got the ducks to sign the card.|Vous avez donné pour l’étang ! Le maître-nageur a même fait signer les canards.|Avete donato per lo stagno! Il bagnino ha fatto firmare pure le anatre.|¡Donaron para el estanque! El socorrista hasta puso a firmar a los patos.|池への寄付ですね！監視員がアヒルにまでお礼状の署名を頼んでました。|给池塘捐过钱！救生员连鸭子都拉来签感谢卡了。
`),
  school:registerLocale(`
Die Berufsschule hat von Ihrem Geld erzählt. Mein Neffe möchte jetzt etwas drehen. Hoffentlich Metall.|The trade school mentioned your gift. My nephew’s eager to turn something. Metal, I hope.|L’école pro a parlé de votre don. Mon neveu veut tourner quelque chose. Du métal, j’espère.|La scuola ha parlato della donazione. Mio nipote vuole lavorare al tornio. Spero usi il metallo.|La escuela de oficios habló de su donación. Mi sobrino quiere tornear algo. Espero que sea metal.|職業学校への寄付でしょう。甥が何か削りたいそうです。金属だといいけど。|技校说了你们捐款的事。外甥想上车床削点东西。希望是金属。
`),
  road:registerLocale(`
Ihre Spende für die Straße! Wir hatten dem Schlagloch schon einen Namen gegeben. Herbert.|Your road donation! We’d already named the pothole. Herbert.|Votre don pour la route ! Le nid-de-poule avait déjà un prénom. Herbert.|Il vostro contributo per la strada! La buca aveva già un nome. Herbert.|¡Su donativo para la carretera! Ya le habíamos puesto nombre al bache. Herbert.|道路に寄付しましたね！あの穴にはもう名前を付けてたんですよ。ヘルベルト。|修路的捐款！那个大坑我们都起好名字了，叫赫伯特。
`),
  election:registerLocale(`
An das Wahlkampfgeld erinnere ich mich. Ob das der Stadt hilft, fragen Sie besser nach der Wahl.|I remember that campaign contribution. Ask me after the election if it helped the town.|Je me souviens du don électoral. Pour savoir si ça aide la ville, revenez après le scrutin.|Ricordo il contributo elettorale. Per sapere se aiuta la città ripassi dopo il voto.|Recuerdo el aporte a la campaña. Pregunte después de las elecciones si ayudó al pueblo.|選挙資金の寄付ね。町の役に立ったかは選挙後に聞いてください。|记得那笔竞选捐款。对本地有没有好处，选后再来问吧。
`),
  none:registerLocale(`
Die Feuerwehr sammelt noch. Soll ich Ihren Namen mit Bleistift eintragen?|The fire brigade takes donations. Shall I pencil you in?|Les pompiers acceptent les dons. Je vous inscris au crayon ?|I pompieri raccolgono fondi. Vi segno a matita?|Los bomberos aceptan donativos. ¿Les apunto a lápiz?|消防団が寄付を募集中です。鉛筆でお名前を書いておきます？|消防队还在募捐。要我先用铅笔写上贵公司的名字吗？
Mir fällt keine Spende ein. Überraschen Sie mich beim nächsten Aufruf im Rathaus.|Can’t think of a donation. Surprise me next time town hall puts out an appeal.|Aucun don en tête. Surprenez-moi à la prochaine collecte de la mairie.|Non ricordo donazioni. Stupitemi alla prossima raccolta del comune.|No recuerdo donaciones. Sorpréndanme en la próxima colecta municipal.|寄付は思い当たりませんね。次の市役所の募金に期待します。|想不起有什么捐款。下回市政厅募捐时给我个惊喜吧。
Ich kenn Ihre Spenden so gut wie den Rückweg meiner verliehenen Bücher.|I’ve seen as many of your donations as I’ve had borrowed books returned.|J’ai vu autant de dons de votre part que de livres prêtés revenir chez moi.|Ho visto tanti vostri doni quanti libri prestati mi sono tornati indietro.|He visto tantas donaciones suyas como libros prestados me han devuelto.|寄付は見たことがないです。貸した本が戻ってきたことも。|你们的捐款跟我借出去的书一样，没见着。
`),
  unknown:registerLocale(`
Nie gehört. Steht der Name auch auf der Ware oder nur auf dem Chefparkplatz?|Never heard of you. Is the name on the goods too or just the boss’s parking spot?|Jamais entendu. Le nom est aussi sur les produits ou juste sur le parking du patron ?|Mai sentita. Il nome è anche sui prodotti o solo sul posto auto del capo?|Ni idea. ¿El nombre sale en los productos o solo en la plaza del jefe?|初耳です。社名は社長の駐車場以外に製品にも出てますか？|没听过。除了老板的车位，产品上也写着公司名吗？
Ich kenn hier jeden Hund beim Namen. Ihre Firma bellt wohl zu leise.|I know every dog in town by name. Your firm needs a louder bark.|Je connais tous les chiens du coin. Votre entreprise n’aboie pas assez fort.|Conosco ogni cane per nome. La vostra ditta abbaia troppo piano.|Conozco a todos los perros por su nombre. Su empresa ladra muy bajito.|町の犬の名前なら全部知ってます。御社は吠え方が足りませんね。|城里的狗我都叫得出名字。你们公司的叫声轻了点。
Sagt mir nichts. Versuchen Sie’s mal mit einer Lieferung an die Läden hier.|Doesn’t ring a bell. Try supplying some local shops.|Ça ne me dit rien. Essayez de livrer les boutiques du coin.|Non mi dice nulla. Provate a rifornire i negozi qui vicino.|No me suena. Prueben a surtir las tiendas del barrio.|知りませんね。地元の店に卸してみたら？|没印象。试试给本地商店供货吧。
`),
  strike:registerLocale(`
Ja, Ihre Leute streiken. Der Chor vor dem Tor klingt jeden Tag besser. Reden Sie mal mit denen.|Yes, your staff are on strike. The gate choir improves daily. Talk to them.|Oui, vos salariés sont en grève. La chorale du portail progresse. Allez leur parler.|Sì, i dipendenti scioperano. Il coro al cancello migliora ogni giorno. Parlateci.|Sí, su plantilla está en huelga. El coro de la puerta mejora cada día. Hablen con ellos.|スト中でしょう。門の前の合唱が日に日に上達してますよ。話し合ってみては。|知道，员工在罢工。大门口的合唱越来越好了。去跟他们谈谈吧。
`),
  water:registerLocale(`
Vom Kanal her kenne ich Sie. Die Fische hätten gern eine Kläranlage. Ich übrigens auch.|I know you from the canal. The fish would like a treatment plant. So would I.|Je vous connais par le canal. Les poissons aimeraient une station d’épuration. Moi aussi.|Vi conosco dal canale. I pesci vorrebbero un depuratore. Anch’io.|Les conozco por el canal. Los peces quieren una depuradora. Yo también.|運河で知りました。魚が浄水設備を欲しがってます。私もです。|在运河边认识的。鱼盼着污水处理厂。我也是。
`),
  bad:registerLocale(`
Kennen schon. Ich würde erst mal ein paar Versprechen einlösen, ehe ich neue drucke.|I know you. Try keeping a few promises before printing new ones.|Je vous connais. Tenez quelques promesses avant d’en imprimer d’autres.|Vi conosco. Mantenete qualche promessa prima di stamparne altre.|Les conozco. Cumplan alguna promesa antes de imprimir más.|知ってますよ。次の公約を印刷する前に今の約束を守っては。|知道。印新承诺之前，先兑现几条旧的吧。
`),
  good:registerLocale(`
Die Nachbarn empfehlen Sie schon ungefragt. Normalerweise empfehlen die nur Ruhe nach zehn.|The neighbours recommend you unprompted. Usually they only recommend quiet after ten.|Les voisins vous recommandent spontanément. D’habitude ils conseillent juste le silence après dix heures.|I vicini vi raccomandano. Di solito raccomandano solo silenzio dopo le dieci.|Los vecinos les recomiendan. Normalmente solo recomiendan silencio después de las diez.|ご近所で評判ですよ。普段は夜十時から静かにしろとしか言わない人たちが。|邻居们主动推荐你们。他们平时只建议十点后保持安静。
Sogar meine Schwiegermutter sagt Gutes über Sie. Wie haben Sie das gemacht?|Even my mother-in-law praises you. How did you do that?|Même ma belle-mère dit du bien de vous. Comment faites-vous ?|Persino mia suocera parla bene di voi. Come avete fatto?|Hasta mi suegra habla bien de ustedes. ¿Cómo lo hicieron?|義母まで褒めてました。どうやったんです？|连我岳母都夸你们。怎么做到的？
`),
  familiar:registerLocale(`
Klar. Bei uns heißt es immer „hinter der Fabrik links“. Sie sind praktisch eine Hausnummer.|Sure. We always say “turn left after the factory”. You’re a local landmark.|Bien sûr. On dit toujours « à gauche après l’usine ». Vous êtes un repère.|Certo. Si dice sempre «a sinistra dopo la fabbrica». Siete un punto di riferimento.|Claro. Siempre decimos «a la izquierda tras la fábrica». Son un punto de referencia.|ええ。「工場の先を左」って道案内します。町の目印ですよ。|当然。我们指路都说「过了工厂往左」。你们算是地标了。
Ja. Mein Friseur kennt sogar Ihre Bilanz. Woher, wissen Sie vermutlich besser als ich.|Yes. Even my barber knows your balance sheet. You may know why.|Oui. Mon coiffeur connaît même votre bilan. Vous savez sans doute pourquoi.|Sì. Il barbiere conosce pure il vostro bilancio. Forse sapete come mai.|Sí. Hasta mi peluquero conoce su balance. Sabrán ustedes por qué.|ええ。床屋は御社の決算まで知ってます。心当たりは？|知道。我的理发师连你们的资产负债表都清楚。你们知道怎么回事吗？
Den Namen kenne ich vom Stammtisch. Da werden Sie jeden Donnerstag neu organisiert.|I know the name from the pub. They reorganise your company every Thursday.|J’ai entendu le nom au café. On y réorganise votre usine tous les jeudis.|Ho sentito il nome al bar. Vi riorganizzano ogni giovedì.|Me suena del bar. Allí reorganizan su empresa cada jueves.|酒場で聞きます。毎週木曜は御社の組織再編ごっこです。|酒馆里听过。每周四大家都会替你们重组一次公司。
`),
  missing:registerLocale(`
Von Ihnen ist hier noch nichts angekommen. Liefern Sie erst mal, dann reden wir übers Kaufen.|Nothing from you has arrived. Ship some first, then we can talk.|On n’a encore rien reçu de vous. Livrez d’abord, on verra après.|Non è arrivato nulla di vostro. Prima consegnate, poi ne parliamo.|No ha llegado nada suyo. Entreguen primero y luego hablamos.|まだ届いてませんね。まず出荷してからの話です。|还没见你们的货。先发货，再谈买卖。
Ihr Regal wäre groß genug. Es müsste nur noch Ware rein.|Your shelf is big enough. Now it just needs stock.|Le rayon est assez grand. Manquent juste les produits.|Lo scaffale è grande. Manca solo la merce.|La estantería es grande. Solo falta el género.|棚は十分大きいです。あとは品物だけ。|货架够大了，就差商品。
`),
  unseen:registerLocale(`
Im Laden seh ich immer nur die Konkurrenz. Schaffen Sie größere Lieferungen?|I only see the competition in shops. Can you ship more?|Je ne vois que la concurrence en rayon. Vous pouvez livrer davantage ?|In negozio vedo solo la concorrenza. Potete consegnare di più?|En la tienda solo veo a la competencia. ¿Pueden enviar más?|店で見るのは他社の物ばかり。もっと出荷できますか？|店里只见过别家的货。能多送些来吗？
Erst mal sehen, dann kaufen. Bei uns im Viertel hat das noch Seltenheitswert.|I’d like to see it first. It’s a rarity in my neighbourhood.|Je veux d’abord voir. Dans mon quartier c’est une rareté.|Prima vorrei vederlo. Da noi è una rarità.|Primero quiero verlo. En mi barrio es una rareza.|まず実物を見たいです。うちの辺りでは珍しいので。|想先看看实物。我们那片很少见。
`),
  price:registerLocale(`
Bei dem Preis frage ich erst die Bank. Und die fragt dann, ob ich sitze.|At that price I’ll ask the bank. They’ll ask if I’m sitting down.|À ce prix je demande à la banque. Elle me demandera si je suis assis.|A quel prezzo sento la banca. Mi diranno di mettermi a sedere.|A ese precio preguntaré al banco. Me pedirán que tome asiento.|この値段なら銀行に相談です。まずは椅子に座れと言われそう。|这个价得先问银行。银行大概要劝我先坐下。
Für das Geld erwarte ich, dass der Chef persönlich liefert und noch die Treppe fegt.|For that money I expect the boss to deliver it and sweep the stairs.|À ce prix le patron devrait livrer et balayer l’escalier.|A quel prezzo deve consegnare il capo e spazzare le scale.|Por ese precio que lo traiga el jefe y barra la escalera.|その値段なら社長が配達して階段も掃いてほしいです。|这个价得老板亲自送货，顺便扫一扫楼梯。
`),
  doubt:registerLocale(`
Ihr Ruf macht mir Bauchweh. Ich warte, bis mein Nachbar es ausprobiert hat.|Your reputation worries me. My neighbour can try it first.|Votre réputation m’inquiète. Mon voisin essaiera avant moi.|La vostra fama mi preoccupa. Prima lo prova il vicino.|Su fama me inquieta. Que lo pruebe mi vecino primero.|評判が気になります。隣の人が試すまで待ちます。|你们的口碑让我担心。先让邻居试试。
`),
  buy:registerLocale(`
Ja, zu dem Preis gern. Legen Sie mir eins zurück, bevor mein Bruder wieder alle nimmt.|Yes, at that price. Save me one before my brother buys the lot.|Oui, à ce prix. Gardez-m’en un avant que mon frère prenne tout.|Sì, a quel prezzo. Tenetemene uno prima che mio fratello compri tutto.|Sí, a ese precio. Guárdenme uno antes de que mi hermano se los lleve todos.|その値段なら。弟が買い占める前に一つ取り置きしてください。|这个价可以。趁我弟还没包圆，给我留一个。
Steht schon auf meinem Einkaufszettel. Direkt unter „Zettel mitnehmen“.|Already on my list. Right under “bring list”.|Déjà sur ma liste, sous « prendre la liste ».|Già sulla lista, sotto «portare la lista».|Ya está en mi lista, debajo de «llevar la lista».|買い物メモに書きました。「メモを持って出る」の下です。|早写在购物单上了，就在「记得带购物单」下面。
Ja. Ich hab’s im Schaufenster gesehen und bin extra noch mal langsam dran vorbei.|Yes. I saw it in the window and made a second, slower pass.|Oui. J’ai refait un tour devant la vitrine, au ralenti.|Sì. Sono ripassato apposta davanti alla vetrina più lentamente.|Sí. Volví a pasar despacio frente al escaparate.|はい。ショーウィンドウでもう一度じっくり見てきました。|买。在橱窗里看到了，我还特意慢慢走回去又看了一遍。
`)
}
