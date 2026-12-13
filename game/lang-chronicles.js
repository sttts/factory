'use strict'

// One page per encounter. Each language keeps the entry and both endings together for editing.
const diaryPages=new Map()
function readDiary(rows) {
  for(const block of rows.trim().split('\n\n')) {
    const [id,...versions]=block.split('\n'),parts=versions.map(row=>row.split('|'))
    if(diaryPages.has(id)||parts.some(v=>v.length!==3)) throw Error('Invalid diary page '+id)
    const keys=registerLocale([0,1,2].map(n=>parts.map(row=>row[n]).join('|')).join('\n'))
    diaryPages.set(id,keys)
  }
}

registerLocale(`
Am Rand des Schichtbuchs|In the margin of the shift log|En marge du registre|A margine del registro|Al margen del parte|交替日誌の余白|交接班日志旁注
Nachtrag|Postscript|Post-scriptum|Postilla|Posdata|追記|后记
Vorgang beendet. Der Bezug zur ursprünglichen Situation ist entfallen.|Filed away. The original circumstances no longer apply.|Dossier clos. La situation a changé.|Pratica chiusa. La situazione è cambiata.|Caso cerrado. Las circunstancias han cambiado.|状況が変わったため記録を閉じました。|情况有变，此事已归档。
Wiedervorlage|Review date|À revoir le|Da riesaminare|Revisar el|再確認|复查日期
Werkstattbuch|Workshop log|Journal de l’atelier|Diario d’officina|Diario del taller|作業日誌|车间日志
Stimmen aus der Stadt|Around town|Paroles de la ville|Voci dalla città|Voces de la ciudad|町の声|街坊心声
`)

readDiary(`
evening
Mein Junge hebt mir den letzten Pfannkuchen auf. Ich möchte ihn mal warm essen.|Acht Stunden. Der Pfannkuchen war warm. Der Junge auch noch wach.|Wir essen jetzt zusammen Frühstück. Er nimmt meinen Pfannkuchen.
My boy saves me the last pancake. I’d like to eat it hot once.|Eight hours. A hot pancake. And he was still up.|We share breakfast now. He gets my pancake.
Mon fils me garde la dernière crêpe. J’aimerais la manger chaude.|Huit heures. La crêpe était chaude et lui encore debout.|On déjeune ensemble le matin. Il prend ma crêpe.
Mio figlio mi lascia l’ultima frittella. Vorrei mangiarla calda.|Otto ore. Frittella calda e bimbo ancora sveglio.|Ora facciamo colazione insieme. La frittella è sua.
Mi hijo me guarda la última tortita. Quisiera probarla caliente.|Ocho horas. La tortita caliente y el niño aún despierto.|Ahora desayunamos juntos. Él se come mi tortita.
息子が最後の一枚を残してくれる。たまには温かいホットケーキが食べたい。|八時間勤務。まだ温かくて、息子も起きていた。|朝食を一緒にすることにした。あの一枚は息子の分だ。
儿子总把最后一张饼留给我。真想趁热吃一回。|八小时班。饼还热，儿子也没睡。|改成一起吃早饭了。那张饼归他。

envelope
Der Bäcker hat meinen früheren Lohn noch in guter Erinnerung.|Wieder voller Lohn. Er grüßt mich jetzt mit beiden Händen.|Beim Bäcker werde ich inzwischen mit Bleistift geführt.
The baker remembers my old pay fondly.|Full pay again. He waves with both hands now.|At the bakery I’m in the ledger in pencil.
Mon boulanger regrette mon ancien salaire.|Salaire rétabli. Il me salue des deux mains.|À la boulangerie, j’ai une ligne au crayon.
Il fornaio rimpiange il mio vecchio stipendio.|Paga piena. Ora saluta con due mani.|Dal fornaio ho una riga a matita sul registro.
El panadero añora mi antiguo sueldo.|Vuelve el sueldo entero. Me saluda con ambas manos.|En la panadería ya figuro a lápiz.
パン屋さんが前の給料を懐かしがる。|給料が戻った。両手であいさつされた。|パン屋の帳面に鉛筆で名前が載った。
面包师很怀念我以前的工资。|工资恢复了。他现在用两只手打招呼。|面包店的赊账簿上多了我的铅笔字。

course
In der ersten Woche habe ich mir jede Handbewegung aufgeschrieben.|Heute wollte jemand meine Notizen ausleihen.|Das Heft ist voll. Auf dem Umschlag ist noch Platz für Fragen.
I wrote down every movement my first week.|Someone asked to borrow my notes today.|The notebook is full. Questions go on the cover.
La première semaine, j’ai noté chaque geste.|On m’a demandé mes notes aujourd’hui.|Carnet plein. Les questions vont sur la couverture.
La prima settimana ho annotato ogni gesto.|Oggi mi hanno chiesto gli appunti.|Quaderno pieno. Le domande vanno in copertina.
La primera semana apunté cada movimiento.|Hoy me han pedido los apuntes.|Libreta llena. Las dudas van en la tapa.
最初の週は手の動きを全部メモした。|今日、そのノートを貸してと言われた。|ノートが埋まった。質問は表紙に書こう。
第一周把每个动作都记了下来。|今天有人来借笔记。|本子写满了。问题还能记在封面上。

coat
Seit dem Rauchverbot hängt mein Mantel schon morgens am Ausgang.|Die Raucherpause ist zurück. Der Mantel hängt wieder am Haken.|Der Mantel kennt nun den Weg bis vor das Werkstor.
Since the smoking ban my coat waits by the exit all morning.|Smoke breaks are back. So is my coat on its peg.|The coat knows the way beyond the gate now.
Depuis l’interdiction de fumer, mon manteau attend à la sortie.|La pause cigarette revient, le manteau retrouve sa patère.|Mon manteau connaît le chemin jusqu’au portail.
Dal divieto di fumo il cappotto aspetta all’uscita.|È tornata la pausa sigaretta. Il cappotto è di nuovo sull’attaccapanni.|Il cappotto conosce la strada oltre il cancello.
Desde que se prohibió fumar, mi abrigo espera en la salida.|Vuelve la pausa para fumar. El abrigo vuelve al perchero.|El abrigo ya sabe salir del recinto.
禁煙になってからコートは朝から出口で待っている。|一服できる。コートも定位置に戻った。|コートが門の外までの道を覚えた。
禁烟以来，外套一早就在出口等我。|又能歇下来抽根烟了。外套回到了衣钩上。|外套已经认得去大门外的路了。

bench
Leerkisten sind prima Sitzmöbel. Bis der Versand sie abholt.|Eine Bank! Die erste Sitzgelegenheit ohne Lieferschein.|Wir sitzen jetzt abwechselnd. Die Kisten müssen weiter.
Empty crates make fine seats until dispatch takes them.|A bench! Our first seat without a delivery note.|We take turns sitting. The crates have places to go.
Les caisses font de bons sièges jusqu’à l’expédition.|Un banc ! Notre premier siège sans bon de livraison.|On s’assoit à tour de rôle. Les caisses voyagent.
Belle sedie le casse vuote, finché non partono.|Una panca! Il primo sedile senza bolla.|Ci sediamo a turno. Le casse devono partire.
Las cajas son buenos asientos hasta que se las llevan.|¡Un banco! El primer asiento sin albarán.|Nos sentamos por turnos. Las cajas tienen prisa.
空箱はいい椅子だ。出荷係が来るまでは。|ベンチだ！納品書のない椅子は初めてだ。|交代で座ることにした。箱には行き先がある。
空箱坐着挺好，直到发货员来搬走。|长凳！头一回有座位不用附送货单。|轮流坐吧。箱子还得赶路。

lunch
Beim Essen hätten wir im Lager gern mal beide Hände frei.|Gemeinsames Essen. Endlich kenne ich auch die andere Schicht beim Namen.|Meine Brotdose hat jetzt einen Tragegriff.
In stores we’d like both hands free for lunch.|A meal together. Now I know the other shift by name.|My lunch box has a handle now.
Au dépôt on aimerait avoir les deux mains libres à midi.|Un repas ensemble. Je connais enfin les prénoms de l’autre équipe.|Ma gamelle a une poignée désormais.
In magazzino vorremmo pranzare a mani libere.|A tavola insieme. Ora conosco per nome l’altro turno.|Il portapranzo ora ha un manico.
En el almacén nos gustaría comer con las dos manos libres.|Comimos juntos. Ya sé los nombres del otro turno.|Mi fiambrera ya tiene asa.
倉庫でも昼くらいは両手で食べたい。|一緒に食事。別の班のみんなの名前も覚えた。|弁当箱に取っ手を付けた。
仓库里的人也想腾出两只手吃饭。|一起吃了顿饭。终于叫得出另一班同事的名字了。|饭盒上装了个提手。

veteran
Fünf Jahre hier. Für den nächsten Lehrgang habe ich eigenes Anschauungsmaterial.|Mein altes Werkstück ist jetzt das gute Beispiel.|Ich zeige das Stück weiter in der Pause.
Five years here. I have my own exhibit for the next course.|My old workpiece is now the good example.|I still show it on breaks.
Cinq ans ici. J’ai ma pièce de démonstration pour le prochain cours.|Ma pièce sert de bon exemple.|Je continue à la montrer pendant la pause.
Cinque anni qui. Ho il mio campione per il prossimo corso.|Il mio pezzo è diventato il buon esempio.|Continuo a mostrarlo in pausa.
Cinco años aquí. Tengo mi propia muestra para el próximo curso.|Mi pieza se ha convertido en el buen ejemplo.|La sigo enseñando en el descanso.
勤続五年。次の講習用に自前の見本がある。|昔の作品が良い例に採用された。|休憩中に見せることにした。
干了五年，下次培训的样件我自己就有。|老工件成了正面教材。|还是趁休息时给大家看吧。

union
In der Sitzung fehlt nur noch eine Unterschrift. Ihre.|Die Vereinbarung hängt aus. Heute wurde die Sitzung pünktlich beendet.|Wir haben inzwischen feste Plätze am Verhandlungstisch.
Just one signature missing at the meeting. Yours.|Agreement posted. Today’s meeting finished on time.|We now have assigned seats at negotiations.
Il manque une signature. La vôtre.|Accord affiché. La réunion a fini à l’heure.|On a nos places attitrées à la table des négociations.
Manca una firma. La sua.|Accordo affisso. Oggi la riunione è finita in orario.|Abbiamo posti fissi al tavolo delle trattative.
Falta una firma. La suya.|Acuerdo publicado. La reunión acabó a tiempo.|Ya tenemos sitios fijos en la negociación.
署名が一つ足りません。社長のです。|協定が掲示され、会議は時間どおり終わった。|交渉の席が指定席になった。
会上只差一个签名。您的。|协议贴出来了。今天会议准时结束。|谈判桌旁都有固定座位了。

listening
Für mein Anliegen habe ich vorsichtshalber zwei Durchschläge gemacht.|Sie haben sich gekümmert. Der zweite Durchschlag wird ein Papierflieger.|Auf dem zweiten Durchschlag steht jetzt „Erinnerung“.
I made two carbon copies of my request, just in case.|You saw to it. Copy two will be a paper plane.|The second copy now says “Reminder”.
Deux doubles de ma requête, par prudence.|Vous avez réglé ça. Le second double fera un avion.|Le second double porte la mention « Rappel ».
Due copie della mia richiesta, per prudenza.|Se n’è occupato. La seconda diventa un aeroplanino.|Sulla seconda ora c’è scritto «Sollecito».
Hice dos copias de mi petición por si acaso.|Se ocupó del asunto. La segunda será un avioncito.|La segunda ahora dice «Recordatorio».
念のため要望書の控えを二枚取った。|対応してくれた。二枚目は紙飛行機にしよう。|二枚目に「再度のお願い」と書いた。
提的意见特意多印了两份。|您处理好了。第二份拿来折纸飞机。|第二份上加了两个字：催办。

apprentice
Im Vorstellungsgespräch hatten Sie zwei Fragen. Jetzt bin ich dran.|Ich darf schon etwas erklären. Ausgerechnet den ersten Handgriff.|Die Fragen sammle ich noch. Eine pro Arbeitstag.
You asked two questions at my interview. My turn.|I get to explain something already. The very first step.|I’m saving my questions. One per working day.
Deux questions à l’entretien. À mon tour.|On me laisse expliquer le tout premier geste.|Je garde mes questions. Une par jour de travail.
Due domande al colloquio. Ora tocca a me.|Posso già spiegare il primo gesto.|Raccolgo le domande. Una per giornata di lavoro.
Dos preguntas en la entrevista. Ahora me toca.|Ya puedo explicar el primer paso.|Guardo mis preguntas. Una por día de trabajo.
面接では質問が二つ。次は私の番。|最初の動作を教える側になった。|質問をためている。出勤日ごとに一つ。
面试时您问了两个问题。现在轮到我了。|已经能给别人讲第一步了。|问题先攒着。每个工作日一个。
`)

readDiary(`
knock
Presse eins klopft öfter als der Meister an meiner Tür.|Nach der Wartung höre ich wieder den Meister.|Der Meister bestellt vorsorglich Ohrstöpsel fürs Büro.
Press one knocks more often than the foreman at my door.|After service I can hear the foreman again.|The foreman has requested office earplugs.
La première presse frappe plus souvent que le contremaître à ma porte.|Après la révision, j’entends de nouveau le contremaître.|Par précaution, le contremaître commande des bouchons d’oreilles pour son bureau.
La prima pressa bussa più spesso del caporeparto alla mia porta.|Dopo la manutenzione risento il caporeparto.|Per prudenza il caporeparto ordina dei tappi da usare in ufficio.
La primera prensa llama más veces que el encargado a mi puerta.|Tras la revisión vuelvo a oír al encargado.|Por si acaso, el encargado pide tapones para los oídos para su despacho.
一号機は職長よりよくノックする。|整備したら職長のノックが聞こえた。|職長が事務所用の耳栓を頼んだ。
一号机比工头敲门还勤。|保养后又能听见工头敲门了。|工头申请给办公室配耳塞。

gauge
Presse zwei wartet auf Wartung von Hand. Wer erinnert den Meister?|Die Automatik. Der Knoten im Taschentuch ist gelöst.|Im Taschentuch ist jetzt ein zweiter Knoten.
Press two is on manual maintenance. Who reminds the foreman?|The automatic schedule does. He untied his reminder knot.|His handkerchief now has two knots.
Entretien manuel sur la deuxième presse. Qui le rappelle au contremaître ?|Le programme automatique. Le contremaître défait le nœud de son mouchoir.|Le mouchoir a deux nœuds.
Manutenzione manuale sulla seconda pressa. Chi lo ricorda al caporeparto?|Il programma automatico. Il caporeparto scioglie il nodo al fazzoletto.|Il fazzoletto ha due nodi.
Mantenimiento manual en la segunda prensa. ¿Quién se lo recuerda al encargado?|El sistema automático. El encargado deshace el nudo del pañuelo.|El pañuelo ya lleva dos nudos.
二号機の整備は手動だ。職長に誰が声をかける？|自動化した。職長が覚え書きを外した。|覚え書きが二枚になった。
二号机靠手动保养。谁来提醒工头？|改自动了。工头摘掉了提醒条。|提醒条变成两张了。

delay
Eine Tür für Wagen und Gesprächskreis. Der Wagen kommt selten zu Wort.|Der Durchgang ist entlastet. Der Wagen rollt.|Der Fahrer kennt nun beide Seiten des Streits.
One doorway for a cart and a debate. The cart rarely gets a word in.|Less competition for the doorway. The cart rolls.|The driver now knows both sides of the argument.
Une porte pour le chariot et le débat. Le chariot a rarement la parole.|Le passage se dégage. Le chariot roule.|Le conducteur connaît les deux avis.
Una porta per carrello e dibattito. Il carrello parla poco.|Passaggio più libero. Il carrello va.|Il conducente conosce entrambe le versioni.
Una puerta para carro y tertulia. El carro apenas interviene.|Paso despejado. El carro rueda.|El conductor conoce ambas versiones.
台車と議論が一つの扉を共用。台車の発言は少ない。|通りやすくなった。台車が進む。|運転手は双方の言い分を覚えた。
推车和辩论共用一道门。推车很少插得上话。|门口松快了，推车能走了。|司机熟悉了双方的论点。

empty
Mit Auftrag, ohne Material. Der Einkauf blättert nervös.|Die Beschaffung läuft. Der Einkauf hat die Seite markiert.|Aus dem Katalog wurde vorerst ein Sitzkissen.
Order in hand, no material in stock. Purchasing leafs nervously through the catalogue.|Supply arranged. Purchasing bookmarked the page.|For now the catalogue serves as a cushion.
Commande en main, matière épuisée. Les achats feuillettent le catalogue.|Approvisionnement lancé. La page est marquée.|Le catalogue sert de coussin.
Ordine in mano, materiale finito. Gli acquisti sfogliano il catalogo.|Rifornimento avviato. Pagina segnata.|Il catalogo fa da cuscino.
Pedido en mano, sin material. Compras hojea el catálogo.|Suministro en marcha. Página marcada.|El catálogo sirve de cojín.
受注済み、材料切れ。購買が慌ててページをめくる。|調達のめどが立った。しおりを挟んだ。|カタログは当面座布団になった。
有订单没原料。采购员急着翻目录。|有着落了。采购员夹好了书签。|目录暂时当坐垫。

cushion
Vor der Verpackung wächst ein Stapel ohne eigene Adresse.|Der Puffer gibt ihm endlich einen Platz.|Die Packerei zählt den Stapel weiter von Hand.
An ever-growing pile outside the packing room, and no address to send it to.|The buffer gives it a home.|Packing still counts the pile by hand.
Devant l’atelier d’emballage, une pile sans adresse monte à vue d’œil.|Le stock tampon lui donne un toit.|L’équipe d’emballage compte encore les pièces à la main.
Davanti al reparto imballaggio cresce una pila senza indirizzo.|Il deposito intermedio le dà casa.|In reparto contano ancora i pezzi a mano.
Junto a la sección de embalaje crece una pila sin domicilio.|El almacén intermedio le da hogar.|Siguen contando la pila a mano.
梱包前に住所のない山が育っている。|中間倉庫に住所ができた。|梱包係は今も手で数えている。
包装处堆出了一座没有地址的小山。|缓冲库给了它一个家。|包装员还在手工清点。

night
Stromausfall. Der Elektriker findet die Taschenlampe am Geräusch.|Das Notstromaggregat darf die nächste Nachtwache übernehmen.|Die Taschenlampe hängt jetzt direkt an der Tür.
Blackout. The electrician finds the torch by sound.|The backup generator can take the next night watch.|The torch now hangs by the door.
Panne. L’électricien trouve la lampe au bruit.|Le groupe de secours prendra la garde.|La lampe est accrochée à la porte.
Blackout. L’elettricista trova la torcia a orecchio.|Il generatore farà la prossima guardia.|La torcia è appesa alla porta.
Apagón. El electricista encuentra la linterna de oído.|El generador hará la próxima guardia.|La linterna cuelga de la puerta.
停電。電気係が音で懐中電灯を探す。|次の夜番は非常用発電機だ。|懐中電灯を扉に掛けた。
停电。电工靠听声找到了手电筒。|下次由备用发电机值夜。|手电筒挂在门边了。

red
Die Buchhaltung bittet um rote Tinte. Der Kontostand erklärt die Menge.|Das Konto ist wieder gedeckt. Die Tinte geht an die Schule.|Die Buchhaltung bestellt die große Flasche.
The accounts team needs red ink. One look at our balance tells you how much.|Back in credit. The school gets the ink.|The accounts team orders the big bottle.
La compta demande de l’encre rouge. Le solde explique la quantité.|Compte renfloué. L’encre va à l’école.|La compta commande le grand flacon.
La contabilità chiede inchiostro rosso. Il saldo spiega quanto.|Saldo risanato. L’inchiostro va alla scuola.|Ordinano il flacone grande.
Contabilidad pide tinta roja. El saldo explica la cantidad.|Saldo recuperado. La tinta va al colegio.|Piden el frasco grande.
経理が赤インクを希望。残高を見れば量に納得。|残高が戻り、インクは学校へ。|経理が大瓶を注文した。
会计要红墨水。看余额就知道为何要这么多。|余额回正，墨水送给学校。|会计订了大瓶装。

ink
Der Bankier schickt einen Tilgungsplan auf schwerem Papier.|Die Restschuld ist gesunken. Ein Blatt weniger im Ordner.|Der Ordner braucht einen breiteren Rücken.
The banker sent a repayment plan on heavy paper.|Less debt. One page out of the binder.|The binder needs a wider spine.
Le banquier envoie un échéancier sur papier épais.|Dette réduite. Une page de moins au classeur.|Le classeur doit être plus large.
Il banchiere manda il piano di rimborso su carta spessa.|Debito ridotto. Una pagina in meno.|Serve un raccoglitore più largo.
El banquero manda el plan de pagos en papel grueso.|Menos deuda. Una hoja menos.|Hace falta un archivador más ancho.
銀行が厚紙で返済計画を送ってきた。|借金が減った。ファイルも一枚薄くなった。|もっと厚いファイルが要る。
银行用厚纸寄来了还款计划。|欠款少了，文件夹薄了一页。|得换个厚文件夹。

drawing
Das Labor hat die erste Skizze eingerahmt. Der Rahmen war sofort fertig.|Die Technik ist verfügbar. Jetzt darf die Zeichnung ins Werk.|Der Rahmen bleibt im Labor. Darin ist noch Platz.
The lab framed its first sketch. The frame was ready at once.|Technology available. The drawing can go downstairs.|The frame stays in the lab. There’s room in it yet.
Le labo encadre son croquis. Le cadre était prêt tout de suite.|Technique disponible. Le dessin peut descendre.|Le cadre reste au labo. Il y a de la place.
Il laboratorio incornicia lo schizzo. La cornice era subito pronta.|Tecnica disponibile. Il disegno va in officina.|La cornice resta in laboratorio. C’è spazio.
El laboratorio enmarcó el boceto. El marco estuvo listo enseguida.|Tecnología disponible. El dibujo pasa al taller.|El marco sigue en el laboratorio. Queda espacio.
研究室が最初の図を額に入れた。額はすぐできた。|技術が使える。図を現場へ。|額は研究室に残る。まだ余白がある。
实验室裱起了第一张草图。画框倒是立刻做好了。|技术可用了。图纸送进车间。|画框留在实验室。还有空白。

lawyer
Eine Erfindung sucht juristischen Beistand. Der Erfinder kann nur zeichnen.|Ein Patentanwalt ist da. Er kann den Pfeil in drei Absätzen erklären.|Der Erfinder beschriftet die Pfeile vorerst selbst.
An invention seeks counsel. Its inventor can only draw.|Patent counsel arrived. One arrow takes three paragraphs.|The inventor labels the arrows personally for now.
Une invention cherche conseil. Son auteur dessine seulement.|Le juriste décrit la flèche en trois paragraphes.|L’inventeur légende les flèches lui-même.
Un’invenzione cerca assistenza legale. L’autore sa disegnare.|Il legale spiega la freccia in tre paragrafi.|L’inventore annota le frecce di persona.
Un invento busca asesoría. El inventor solo dibuja.|El abogado explica la flecha en tres párrafos.|El inventor rotula las flechas él mismo.
発明に法律家が必要だ。発明者は絵しか描けない。|弁理士が矢印一本を三段落で説明した。|発明者が自分で矢印に注釈を付けた。
发明需要法律顾问。发明人只会画图。|专利律师用三段话解释了一个箭头。|发明人暂时自己给箭头加注。
`)

readDiary(`
sample
Die erste Rechnung liegt hier unter „Muster“. Darf sie Gesellschaft bekommen?|Zweite Rechnung da. Wir haben einen Ordner angelegt.|Das Einzelstück darf im Musterbuch bleiben.
First invoice filed under samples. May we have another?|Second invoice in. We bought a binder.|The single copy stays in the sample book.
Première facture classée comme échantillon. Une autre ?|Deuxième facture. On ouvre un classeur.|L’unique exemplaire reste au nuancier.
Prima fattura tra i campioni. Ne arriva un’altra?|Seconda fattura. Apriamo un raccoglitore.|La copia unica resta nel campionario.
Primera factura en el muestrario. ¿Otra más?|Segunda factura. Abrimos un archivador.|La única queda en el muestrario.
初回の請求書は見本扱い。もう一枚どうです？|二枚目が来た。ファイルを買った。|一枚だけなので見本帳に残す。
第一张发票当作样品收着。再来一张？|第二张到了。买了文件夹。|孤本留在样品册。

second
Wir bestellen schon wieder einzeln. Gibt es dafür ein Abonnement?|Der Liefervertrag spart uns drei Anreden.|Wir üben weiter die höfliche Einzelbestellung.
Another single order. Do you offer subscriptions?|A supply agreement saves three salutations.|We keep practising polite one-off orders.
Encore une commande isolée. Un abonnement existe ?|Le contrat économise trois formules de politesse.|On peaufine les commandes à l’unité.
Altro ordine singolo. Fate abbonamenti?|Il contratto risparmia tre saluti.|Continuiamo a ordinare con tanti saluti.
Otro pedido suelto. ¿Hay abono?|El contrato ahorra tres saludos.|Seguimos practicando pedidos corteses.
また単発の発注です。定期便はありますか？|定期契約であいさつ文が三通減った。|単発注文のあいさつが上達した。
又是单次订单。可以订长期的吗？|长期合同省了三次寒暄。|继续练习单次订货的客套话。

watch
Nach der Verspätung hat der Pförtner den Kalender ans Tor gehängt.|Pünktlicher Nachschub. Der Kalender hängt wieder drinnen.|Am Tor wird weiterhin das Datum kontrolliert.
After the delay our porter hung the calendar on the gate.|On time this time. The calendar is back inside.|They still check the date at the gate.
Après le retard, le gardien a sorti le calendrier.|Livraison ponctuelle. Le calendrier est rentré.|On vérifie encore la date au portail.
Dopo il ritardo il portiere ha appeso il calendario al cancello.|Consegna puntuale. Calendario di nuovo dentro.|Al cancello controllano ancora la data.
Tras el retraso el portero colgó el calendario en la entrada.|Puntualidad. El calendario vuelve dentro.|Siguen revisando la fecha en la puerta.
遅配以来、門にカレンダーが掛かった。|今度は時間どおり。カレンダーは屋内へ。|門では今も日付を確認する。
上次迟到后，门卫把日历挂到了门上。|这回准时。日历搬回了屋。|门口还在核对日期。

crate
Die kleine Partie passte auf einen Tisch. Wir haben noch einen.|Die größere Lieferung hat ihren Platz gefunden.|Der zweite Tisch dient wieder der Mittagspause.
The small lot fit on one table. We have another.|The larger shipment found its place.|Table two is for lunch again.
Le petit lot tenait sur une table. On en a deux.|Le gros lot a trouvé sa place.|La seconde table sert au déjeuner.
Il lotto stava su un tavolo. Ne abbiamo due.|La partita maggiore ha trovato posto.|Il secondo tavolo torna alla mensa.
El lote cabía en una mesa. Tenemos dos.|El lote mayor encontró su sitio.|La segunda mesa vuelve al comedor.
小口の荷は机一つに収まった。もう一つある。|大口の荷にも場所ができた。|二つ目はまた昼食用に。
小批货一张桌子就够。还有一张。|大批货有地方放了。|另一张又成了饭桌。

returns
Für diese große Serie haben wir eigens ein Fach beschriftet.|Dasselbe Produkt wieder da. Das Schild hält.|Das Schild hängt jetzt an einem freien Fach.
We labelled a shelf for that big run.|Same product again. The label stays.|The label now marks a vacant shelf.
Une étagère étiquetée pour la grande série.|Même produit. L’étiquette reste.|L’étiquette indique une place libre.
Uno scaffale etichettato per la grande serie.|Stesso prodotto. Etichetta confermata.|L’etichetta indica un posto libero.
Una balda rotulada para la gran serie.|Mismo producto. Se queda el rótulo.|El rótulo señala un hueco libre.
大ロット用に棚札を作った。|同じ製品が届いた。札はそのまま。|札の下に空きがある。
为大单专门做了货架标签。|又是同一种产品。标签留着。|标签下面是空位。

colour
Könnten Ihre Dosen künftig Farbe bekennen? Wir hätten ein Motiv.|Mehrfarblack verfügbar. Wir schicken die Vorlage.|Unser Zeichner schraffiert das Motiv vorläufig.
Could your tins show some colour? We have a design.|Multicolour coating available. Artwork on its way.|Our artist will shade it in pencil for now.
Un peu de couleur sur vos boîtes ? On a un dessin.|Laque multicolore disponible. On envoie le modèle.|Notre artiste travaille au crayon en attendant.
Scatole a colori? Abbiamo un disegno.|Vernice multicolore disponibile. Spediamo il modello.|Per ora il disegnatore tratteggia a matita.
¿Latas en color? Tenemos un diseño.|Laca multicolor disponible. Enviamos el modelo.|De momento el artista sombrea a lápiz.
缶に色を付けられますか。絵柄があります。|多色塗装が可能に。原画を送ります。|当面は鉛筆で陰を付けます。
罐子能上彩色吗？我们有图案。|可以多色上漆了。寄出原稿。|画师暂时用铅笔打阴影。

catalogue
Ihr Katalog hat inzwischen mehrere Seiten. Wir kennen eine auswendig.|Ein anderes Produkt geliefert. Jetzt lesen wir weiter.|Das Lesezeichen bleibt an seinem Platz.
Your catalogue has several pages now. We know one by heart.|Another product delivered. We’re reading on.|The bookmark hasn’t moved.
Votre catalogue s’étoffe. On sait une page par cœur.|Autre produit livré. On poursuit la lecture.|Le marque-page reste en place.
Il catalogo cresce. Una pagina la sappiamo a memoria.|Prodotto diverso. Proseguiamo la lettura.|Il segnalibro resta fermo.
El catálogo crece. Una página nos la sabemos de memoria.|Otro producto entregado. Seguimos leyendo.|El marcapáginas sigue igual.
カタログが厚くなった。一ページは暗記した。|別の品が届いた。続きを読もう。|しおりは動かなかった。
目录厚了。有一页我们能背下来。|收到了新品种。接着读。|书签还在原处。

season
Der Vertrag läuft aus. Unser Einkauf hält den Bleistift schon bereit.|Verlängert. Diesmal nehmen wir Tinte.|Keine Verlängerung im Buch. Der Radiergummi war schneller.
Contract nearly up. Our buyer has a pencil ready.|Renewed. This time we’ll use ink.|No renewal on file. The eraser got there first.
Contrat à échéance. Le crayon est prêt.|Renouvelé. Cette fois à l’encre.|Aucun renouvellement. La gomme a gagné.
Contratto in scadenza. Matita pronta.|Rinnovato. Stavolta a penna.|Nessun rinnovo. Ha vinto la gomma.
Vence el contrato. Lápiz preparado.|Renovado. Esta vez con tinta.|Sin renovación. Ganó la goma.
契約満了間近。購買が鉛筆を用意した。|更新した。今度はペンで書く。|更新の記録なし。消しゴムが先だった。
合同将到期。采购拿好了铅笔。|续约了。这次用钢笔。|没查到续约。橡皮抢先了。

depot
Bei so vielen Bestellungen fragt unser Lager nach Ihrem Gleisanschluss.|Die erste Bahnfracht ist im Werk. Wir kleben den Fahrplan auf.|Der Lagerist faltet den Fahrplan wieder ein.
With all these orders our depot asks about your siding.|Rail freight has arrived at your works. We’ll pin up the timetable.|The clerk folds the timetable away.
Avec ces commandes, le dépôt demande votre raccordement ferroviaire.|Le fret est arrivé chez vous. On affiche les horaires.|Le magasinier replie les horaires.
Con tanti ordini chiediamo del raccordo ferroviario.|Merci arrivate in treno da voi. Appendiamo l’orario.|Il magazziniere ripiega l’orario.
Con tantos pedidos preguntamos por su vía férrea.|Llegó carga por tren a su fábrica. Colgamos el horario.|El mozo guarda el horario.
発注が増えたので専用線の有無を知りたい。|そちらに鉄道貨物が到着。時刻表を貼ります。|倉庫係が時刻表を畳んだ。
订单多了，仓库想问问贵厂的铁路专线。|铁路货物到厂了。贴上时刻表。|仓管把时刻表收起来了。

yearbook
Ihre letzte Rechnung hatte Geburtstag. Wir haben sie noch gefunden.|Neue Lieferung. Willkommen zurück im laufenden Jahrgang.|Die Rechnung zieht ins historische Archiv.
Your last invoice had a birthday. We found it eventually.|New shipment. Welcome back to the current volume.|The invoice joins the historical archive.
Votre dernière facture a fêté son anniversaire. On l’a retrouvée.|Nouvelle livraison. Retour au volume courant.|La facture rejoint les archives historiques.
Ultima fattura in festa di compleanno. L’abbiamo ritrovata.|Nuova consegna. Bentornati nel volume corrente.|La fattura passa all’archivio storico.
Su última factura cumplió años. La encontramos.|Nueva entrega. Bienvenidos al tomo actual.|La factura pasa al archivo histórico.
前回の請求書が誕生日を迎えた。ようやく見つけた。|新しい納品。今年の巻にお帰りなさい。|請求書は歴史資料室へ。
上张发票过生日了。总算找到了它。|又到货了。欢迎回到今年这册。|发票转入历史档案。
`)

readDiary(`
chair
Für ein Treffen war keine Zeit. Den Besucherstuhl lassen wir stehen.|Mit der Übernahme wechselt auch die Sitzordnung. Sie sitzen vorn.|Der Stuhl bleibt für Gäste. Die Firma ist noch unabhängig.
No time to meet. We’ll keep the visitor’s chair.|The takeover changed the seating plan. You sit at the head.|The chair stays for guests. Still independent.
Pas le temps de vous recevoir. On garde la chaise.|Après le rachat, vous présidez la table.|La chaise reste aux invités. Toujours indépendants.
Niente tempo per riceverla. La sedia resta.|Dopo l’acquisto lei siede a capotavola.|La sedia resta agli ospiti. Ancora indipendenti.
No hay tiempo para visitas. Guardamos la silla.|Tras la compra, usted preside la mesa.|La silla sigue para visitas. Seguimos independientes.
面会の時間はない。来客用の椅子は取っておく。|買収で席替え。あなたが上座だ。|椅子は来客用のまま。独立を保った。
没空会面。客椅先留着。|收购后换了座次。您坐主位。|椅子仍然留给客人。公司依旧独立。

bid
Ihr Angebot liegt zwischen Kaufvertrag und Familienfoto.|Besitzerwechsel. Das Familienfoto nehme ich mit.|Kein Abschluss. Das Foto steht wieder vorn.
Your bid sits between the deed and a family photo.|A change of hands. I’ll take the photo.|No deal. The photo goes back in front.
Votre offre est entre l’acte et la photo de famille.|Nouveau propriétaire. J’emporte la photo.|Pas d’accord. La photo reprend sa place.
Offerta tra atto e foto di famiglia.|Cambio di proprietà. Porto via la foto.|Niente accordo. Foto di nuovo davanti.
Oferta entre la escritura y la foto familiar.|Cambio de dueño. Me llevo la foto.|Sin acuerdo. La foto vuelve delante.
買収提案は権利書と家族写真の間だ。|経営が移った。写真は持ち帰る。|成立せず。写真を手前に戻した。
报价放在契约和全家福之间。|易主了。照片我带走。|没成交。照片重新摆在前面。

vote
Mit Ihren Anteilen haben Sie eine Stimme. Ich habe noch den Vorsitz.|Die Mehrheit gehört Ihnen. Ich reiche das Wort weiter.|Für eine Mehrheit reicht es weiter nicht.
Your shares give you a voice. I still chair the meeting.|You have the majority. The floor is yours.|Still short of a majority.
Vos parts vous donnent la parole. Je préside encore.|Vous avez la majorité. À vous la parole.|Toujours pas de majorité.
Le quote le danno voce. Presiedo ancora io.|Ha la maggioranza. A lei la parola.|Manca ancora la maggioranza.
Tiene voz por sus acciones. Yo aún presido.|Tiene mayoría. Le cedo la palabra.|Todavía falta la mayoría.
株で発言権はある。議長はまだ私だ。|過半数を獲得。発言を譲ります。|まだ過半数に届かない。
股份让您有发言权。我还在主持会议。|您已控股。请您发言。|仍未达到控股比例。

keys
Nach dem Kauf fehlt hier ein Name auf dem Schlüsselbrett.|Eine Werksleitung ist bestellt. Der Schlüssel ist weg.|Der Schlüssel hängt weiter bei der Zentrale.
One name missing on the key rack after the purchase.|Site director appointed. Key collected.|Head office still holds the key.
Après le rachat, il manque un nom au tableau des clés.|Direction nommée. Clé retirée.|La clé reste au siège.
Dopo l’acquisto manca un nome sul pannello delle chiavi.|Direzione nominata. Chiave ritirata.|La chiave resta in sede.
Falta un nombre en el tablero de llaves tras la compra.|Dirección nombrada. Llave retirada.|La llave sigue en la central.
買収後、鍵掛けに名前が一つ足りない。|工場長が決まって鍵が渡った。|鍵はまだ本社だ。
收购后钥匙板缺个名字。|厂长上任，钥匙领走了。|钥匙仍由总部保管。

roof
Die Werkleitung zeichnet eine weitere Halle in den Lageplan. Mit Bleistift.|Eine Halle mehr in Betrieb. Jetzt wird getuscht.|Beim alten Grundriss bleibt Platz für Anmerkungen.
Management pencilled in another hall on the plan.|Another hall in use. Time for ink.|The old plan leaves room for notes.
La direction ajoute un atelier sur le plan. Au crayon.|Un atelier de plus en service. On peut repasser à l’encre.|Le plan laisse de la place aux notes.
La direzione aggiunge un capannone alla pianta. A matita.|Un capannone in più attivo. Si ripassa a penna.|Resta spazio per le note.
La dirección dibuja otra nave a lápiz.|Una nave más en uso. Pasamos a tinta.|Queda sitio para notas.
図面に鉛筆で工場棟を描き足した。|新棟が稼働。ペンでなぞる。|元の図面にメモの余白が残った。
厂方用铅笔在图上添了一座厂房。|新厂房投产。可以描墨了。|老图纸留着写批注的地方。

handshake
Wir kennen uns schon. Für eine Führung möchte ich Sie noch besser kennen.|Das Vertrauen reicht jetzt für eine Einladung.|Wir bleiben vorerst an der Pforte beim Händedruck.
We’ve met. A tour calls for a little more trust.|There’s enough trust now to ask for a tour.|For now we shake hands at the gate.
On se connaît. Une visite demande plus de confiance.|La confiance permet enfin de demander une visite.|On se serre encore la main au portail.
Ci conosciamo. Per la visita serve più fiducia.|Ora c’è fiducia per chiedere una visita.|Per ora ci salutiamo al cancello.
Nos conocemos. La visita requiere más confianza.|Ya hay confianza para pedir una visita.|Por ahora nos saludamos en la puerta.
面識はある。見学にはもう少し信頼が要る。|見学を頼める間柄になった。|今は門で握手する仲だ。
已经认识了。参观还需多些信任。|现在可以开口要求参观了。|暂时还在门口握手。

tour
Der Besucherausweis liegt bereit. Fragen Sie beim nächsten Gespräch.|Die Führung wurde gewährt. Der Ausweis trägt ein Datum.|Der unbeschriftete Ausweis kommt in die Schublade.
A visitor pass is ready. Ask at our next meeting.|Tour granted. The pass got a date.|The blank pass goes back in the drawer.
Badge prêt. Demandez la visite au prochain entretien.|Visite accordée. Le badge est daté.|Le badge vierge retourne au tiroir.
Pass pronto. Chieda al prossimo incontro.|Visita concessa. Pass datato.|Il pass bianco torna nel cassetto.
Pase preparado. Pregunte en la próxima reunión.|Visita concedida. Pase fechado.|El pase en blanco vuelve al cajón.
入館証は用意した。次の面談でご相談を。|見学が許可され、日付が入った。|白紙の証は引き出しへ。
访客证备好了。下次见面时提吧。|批准参观，证上填了日期。|空白证放回抽屉。

rescue
Neulich hatten wir keine Zeit für Sie. Heute hätten wir Zeit für ein Geschäft.|Die Kasse hat sich erholt. Den Termin lassen wir im Kalender.|Der Engpass hält an. Jetzt ruft die Direktion selbst an.
We had no time for you then. Today we have time for a deal.|Cash recovered. We’ll keep the appointment pencilled in.|Still short. The director calls in person now.
Pas de temps pour vous hier. Aujourd’hui on en a pour une affaire.|Trésorerie rétablie. On garde votre nom.|Toujours à court. La direction appelle en personne.
Ieri niente tempo per lei. Oggi ne abbiamo per un affare.|Cassa ripresa. Teniamo il suo nome.|Ancora a corto. Telefona la direzione.
Ayer no había tiempo. Hoy lo hay para hacer negocios.|Caja recuperada. Guardamos su nombre.|Seguimos apurados. Llama la dirección.
先日はお時間がなくて。今なら商談できます。|資金は回復。お名前は残します。|まだ苦しい。社長が直接電話する。
上回没空见您。今天有空谈生意了。|资金恢复。名字留着。|手头还紧。老板亲自来电。

nameplate
Das Werk gegenüber hat noch keinen Anteil von Ihnen im Register.|Nun stehen Sie im Register. Das Schild am Tor bleibt.|Nach drei Jahren sind wir immer noch einfach Nachbarn.
No shares in your name across the road yet.|You’re on the register now. The sign stays.|Three years on we’re still just neighbours.
Aucune part à votre nom en face.|Vous êtes au registre. L’enseigne reste.|Trois ans après, simples voisins.
Nessuna quota a suo nome qui di fronte.|Nome registrato. L’insegna resta.|Tre anni dopo, ancora semplici vicini.
Ninguna acción suya aquí enfrente.|Ya figura en el registro. Se queda el letrero.|Tres años después seguimos siendo vecinos.
向かいの株主名簿にまだお名前はない。|名簿に載った。看板はそのまま。|三年後も普通のご近所だ。
对面工厂的股东名册还没有您。|名册上有了名字。招牌不变。|三年过去，依然只是邻居。

sister
Sie bestimmen bereits. Beim Gewinn sitzen noch andere mit am Tisch.|Alle Anteile in einer Hand. Die Teilung entfällt.|Die Minderheit liest den Jahresbericht weiterhin genau.
You’re in charge. Others still share the profits.|All shares in one hand. No split required.|The minority still reads the annual report closely.
Vous décidez. D’autres partagent les bénéfices.|Toutes les parts réunies. Plus de partage.|Les minoritaires lisent toujours le bilan de près.
Lei decide. Altri dividono gli utili.|Quote riunite. Niente divisione.|La minoranza legge con cura il bilancio.
Usted manda. Otros comparten las ganancias.|Todas las acciones en una mano. Sin reparto.|La minoría sigue leyendo las cuentas con lupa.
経営権はあなたに。利益はほかの株主にも。|全株取得。分配不要。|少数株主は決算を熟読している。
您说了算，利润还得分。|全部持股。不用再分。|小股东仍在细读年报。
`)

readDiary(`
fence
Der Sicherheitsbeauftragte sucht drei Zaunfelder am Stück an der Staplerspur.|Er hat die drei gefunden und das Maßband eingerollt.|Das Maßband bleibt griffbereit. Die Schutzreihe fehlt.
Safety wants three consecutive fence panels on the forklift lane.|Three found. The tape measure rolls up.|The tape stays out. The barrier is still incomplete.
La sécurité cherche trois clôtures contiguës le long de la voie.|Trois trouvées. Le mètre s’enroule.|Le mètre reste sorti. Protection incomplète.
La sicurezza cerca tre recinzioni consecutive sulla corsia.|Tre trovate. Il metro si riavvolge.|Metro ancora fuori. Barriera incompleta.
Seguridad busca tres vallas contiguas en el carril.|Encontró tres. Recoge la cinta.|La cinta sigue fuera. Barrera incompleta.
安全係がフォークリフト通路沿いに連続した柵三枚を探している。|三枚確認。巻尺をしまった。|柵は未完成。巻尺は出したまま。
安全员沿叉车道找连续三段护栏。|找齐三段，收起卷尺。|护栏还没齐。卷尺留着。

wind
Die Nachbarin kennt unsere Schichtzeiten am Geruch der Wäsche.|Weniger Abgase. Sie fragt wieder nach der Uhrzeit.|Sie hängt die Wäsche weiter nach Windrichtung auf.
Our neighbour can tell the shift times by the smell of her laundry.|Fewer fumes. She’s asking the time again.|Wash day still depends on the wind.
La voisine devine nos horaires à l’odeur du linge.|Moins de fumées. Elle redemande l’heure.|Elle étend toujours selon le vent.
La vicina riconosce i turni dall’odore del bucato.|Meno fumi. Chiede di nuovo l’ora.|Stende ancora secondo il vento.
La vecina sabe nuestros turnos por el olor de la colada.|Menos humos. Vuelve a preguntar la hora.|Aún tiende según el viento.
お隣は洗濯物の匂いで勤務時間が分かるそうだ。|排気が減って時刻を聞かれた。|今も風向きで干す日を決める。
邻居闻衣服就知道我们何时换班。|废气少了，她又来问时间了。|晾衣服仍要看风向。

river
Der Ruderverein prüft die Wasserfarbe an weißen Booten.|Die Belastung sinkt. Ein weißer Anstrich lohnt wieder.|Die Boote bleiben vorerst an Land.
The rowing club tests water colour with white boats.|Pollution is down. White paint is worth it again.|The boats stay ashore for now.
Les rameurs testent l’eau avec des coques blanches.|La pollution baisse. Le blanc en vaut la peine.|Les bateaux restent à terre.
I canottieri testano il colore con scafi bianchi.|Inquinamento in calo. Conviene ridipingere.|Gli scafi restano a terra.
El club de remo comprueba el color con botes blancos.|Baja la contaminación. Compensa pintar de blanco.|Los botes siguen en tierra.
ボート部が白い船で水の色を調べている。|汚れが減った。白く塗るかいがある。|船はしばらく陸に置く。
赛艇队用白船测水色。|污染减轻。值得刷白漆了。|船暂时留在岸上。

well
Das Wasseramt bittet bei niedrigem Pegel um eine Brunnenpause.|Die Pumpe ruht. Das Amt misst weiter.|Der Brunnen bleibt in Betrieb. Das Amt misst häufiger.
Low groundwater. The water office asks for a break in pumping.|Pump at rest. Monitoring continues.|Well still in use. More frequent readings.
Nappe basse. Le service des eaux demande une pause.|Pompe au repos. Les mesures continuent.|Puits actif. Mesures plus fréquentes.
Falda bassa. L’ufficio chiede una pausa.|Pompa a riposo. Misure in corso.|Pozzo attivo. Misure più frequenti.
Nivel bajo. Aguas pide una pausa en el bombeo.|Bomba parada. Siguen las mediciones.|Pozo activo. Mediciones más frecuentes.
地下水位低下。水道局が揚水の休止を求めた。|ポンプ休止。測定は続く。|井戸は稼働。測定回数が増えた。
地下水位偏低，水务局建议暂停抽水。|泵停了，监测继续。|井仍在用，测量更勤了。

filter
Der Schornsteinfeger bringt den Rauchfilterkatalog persönlich.|Ein Filter ist eingebaut. Er nimmt den Katalog wieder mit.|Der Katalog liegt weiter aufgeschlagen auf Seite eins.
The sweep delivers the smoke filter catalogue in person.|Filter installed. He takes the catalogue back.|The catalogue stays open at page one.
Le ramoneur livre lui-même le catalogue de filtres.|Filtre posé. Il reprend le catalogue.|Catalogue toujours ouvert à la première page.
Lo spazzacamino porta il catalogo dei filtri.|Filtro montato. Si riprende il catalogo.|Catalogo aperto alla prima pagina.
El deshollinador trae el catálogo de filtros.|Filtro instalado. Se lleva el catálogo.|El catálogo sigue en la primera página.
煙突掃除人がフィルターの冊子を届けた。|設置済み。冊子を持ち帰った。|冊子は一ページ目のまま。
烟囱清洁工亲自送来过滤器目录。|装好了，他收回目录。|目录还翻在第一页。

return
Die Buchhalterin lässt unter dem gemeldeten Umsatz eine Zeile frei.|Jetzt wird alles angegeben. Die alte Akte bleibt im Schrank.|Die Lücke bleibt. Die Buchhalterin hebt die Belege auf.
The accountant leaves a blank under declared sales.|Full disclosure from now on. Old files stay on record.|The gap remains. She keeps the receipts.
La comptable laisse une ligne sous les ventes déclarées.|Tout est déclaré désormais. Les archives restent.|Écart maintenu. Elle garde les justificatifs.
La contabile lascia uno spazio sotto le vendite dichiarate.|Ora si dichiara tutto. Restano gli atti precedenti.|Resta lo scarto. Conserva le ricevute.
La contable deja espacio bajo las ventas declaradas.|Ahora se declara todo. Se guardan los archivos.|Sigue la diferencia. Guarda los recibos.
経理が申告売上の下に一行空けた。|今後は全額申告。過去の記録は残る。|差額は残った。領収書は保管する。
会计在申报收入下空了一行。|今后全额申报。旧档仍保留。|差额仍在。会计收好了凭证。

fire
Nach dem Brand geht im Gerätehaus die Spendenbüchse herum.|Die Feuerwehr bedankt sich für die Spende aus dem Werk.|Die Büchse bleibt für den nächsten Übungsabend stehen.
After the fire the brigade passes a collection tin.|The brigade thanks the factory for its donation.|The tin stays out until the next drill.
Après le feu, les pompiers font une collecte.|Ils remercient l’usine pour son don.|La boîte attend le prochain exercice.
Dopo l’incendio i pompieri raccolgono fondi.|Ringraziano lo stabilimento per il dono.|La scatola aspetta la prossima prova.
Tras el fuego los bomberos recaudan fondos.|Agradecen el donativo de la fábrica.|La hucha espera el próximo simulacro.
火災のあと消防団が募金箱を回した。|消防団から工場の寄付にお礼が届いた。|募金箱は次の訓練まで置いておく。
火灾后消防队传起了募捐箱。|消防队感谢工厂捐款。|箱子留到下次演习。

paws
Das Tierheim hat nach Ihrer Spende den Futternapf beschriftet.|Noch eine Futterspende. Jetzt hat auch die Katze einen eigenen Napf.|Der Hund bewacht sein Namensschild weiter allein.
After your donation the shelter put a name on a bowl.|Another donation. The cat gets a bowl too.|The dog still guards the nameplate alone.
Après votre don le refuge a gravé une gamelle.|Nouveau don de nourriture. Le chat a sa propre gamelle, lui aussi.|Le chien garde seul sa plaque.
Dopo il dono il rifugio ha inciso una ciotola.|Altra donazione di cibo. Ora anche il gatto ha la sua ciotola.|Il cane sorveglia da solo la targhetta.
Tras su donativo el refugio grabó un cuenco.|Otro donativo de comida. El gato también tiene su propio cuenco.|El perro vigila solo su placa.
寄付のあと保護施設が餌皿に名前を付けた。|再び寄付。猫も専用の皿をもらった。|犬が一匹で名札を守っている。
捐助后收容所给食盆刻了名字。|又捐了一次。猫也有自己的碗了。|狗还在独自守着名牌。

balcony
Im Rathaus zählt man nach dem Ärger lieber Taten als Entschuldigungen.|Die Spende ist vermerkt. Vertrauen braucht länger.|Der Platz im Spendenbuch bleibt vorerst frei.
After the trouble, town hall counts deeds over apologies.|Donation recorded. Trust takes longer.|Your line in the donors’ book stays blank for now.
Après les ennuis la mairie attend des actes.|Don enregistré. La confiance demande du temps.|Votre ligne au registre des dons reste vide.
Dopo i guai il comune aspetta fatti.|Dono registrato. La fiducia richiede tempo.|La riga dei donatori resta vuota.
Tras el lío el ayuntamiento espera hechos.|Donativo anotado. La confianza lleva tiempo.|Su línea en el libro sigue vacía.
騒動のあと市役所は行動を見ている。|寄付を記録。信用の回復には時間が要る。|寄付者名簿の欄は当分空いたまま。
风波后市政厅更看重行动。|捐款已登记。重获信任还要时间。|捐赠簿上那一栏仍空着。

launch
Die Werftpläne sind da. Der Hafenmeister sucht noch das Dock.|Dock vorhanden. Der Hafenmeister bestellt eine Taufflasche.|Die Flasche bleibt beim Weinhändler.
Shipyard plans in hand. The harbourmaster is looking for a dock.|Dock secured. The harbourmaster orders a christening bottle.|The bottle stays at the wine merchant’s.
Plans prêts. Le capitaine du port cherche le bassin.|Bassin trouvé. Il commande une bouteille pour le baptême.|La bouteille reste chez le caviste.
Piani pronti. Il capitano cerca il bacino.|Bacino disponibile. Ordina una bottiglia per il varo.|La bottiglia resta in enoteca.
Planos listos. El capitán busca el dique.|Dique listo. Encarga una botella para la botadura.|La botella sigue en la bodega.
造船の計画はある。港長がドックを探す。|ドックを確保。進水式の瓶を注文した。|瓶は酒屋に預けたまま。
造船计划有了。港长在找船坞。|船坞有了。港长订了下水仪式用的酒。|酒还在店里。
`)
