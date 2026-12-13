'use strict'

registerLocale(`
Kiosk an der Hauptstraße|Main Street Newsstand|Kiosque de la rue principale|Edicola sul corso|Quiosco de la calle Mayor|大通りの売店|大街报亭
Kiosk|Newsstand|Kiosque|Edicola|Quiosco|売店|报亭
Lotto|Lotto|Loto|Lotto|Lotería|ロト|彩票
6 aus 49|6 out of 49|6 sur 49|6 su 49|6 de 49|49個から6個|49选6
Jahresendlotterie|Year-end raffle|Loterie de fin d’année|Lotteria di fine anno|Sorteo de fin de año|年末大抽選会|年终大抽奖
Gewinnchance|Odds|Chance de gagner|Probabilità|Probabilidad|当選確率|中奖概率
Hauptgewinn|Grand prize|Gros lot|Primo premio|Premio mayor|特賞|头奖
Gewinnlos|Winning ticket|Billet gagnant|Biglietto vincente|Número ganador|当選番号|中奖号码
Dein Los|Your ticket|Ton billet|Il tuo biglietto|Tu número|あなたの番号|你的彩票
Dein Tipp|Your pick|Tes numéros|I tuoi numeri|Tus números|選んだ番号|你的选号
Richtige|Matches|Bons numéros|Numeri indovinati|Aciertos|一致数|命中数
Los kaufen|Buy a ticket|Acheter un billet|Compra biglietto|Comprar boleto|くじを買う|购买彩票
Dieses Jahr aussetzen|Skip this year|Passer cette année|Salta quest’anno|Este año no|今年は見送る|今年跳过
Bis Ende November am Kiosk. Ziehung am 1. Dezember.|On sale until the end of November. Draw on 1 December.|En vente jusqu’à fin novembre. Tirage le 1er décembre.|In edicola fino a fine novembre. Estrazione il 1° dicembre.|A la venta hasta finales de noviembre. Sorteo el 1 de diciembre.|販売は11月末まで。抽選は12月1日。|售至11月底。12月1日开奖。
Bezahlt. Ziehung im Dezember.|Paid. Draw in December.|Payé. Tirage en décembre.|Pagato. Estrazione a dicembre.|Pagado. Sorteo en diciembre.|購入済み。12月に抽選。|已付款，12月开奖。
Lottogewinn|Lottery win|Gain au loto|Vincita alla lotteria|Premio de lotería|宝くじ当選|彩票中奖
Abo|Subscription|Abonnement|Abbonamento|Suscripción|定期購入|包月
Monat|month|mois|mese|mes|月|月
Ziehung|Draw|Tirage|Estrazione|Sorteo|抽選|开奖
Zufallstipp|Quick pick|Flash|Scelta casuale|Al azar|おまかせ|机选
Zahlen löschen|Clear numbers|Effacer|Cancella|Borrar|選び直す|清空
Einzeltipp|Play once|Jouer une fois|Una giocata|Jugar una vez|今回のみ|单次投注
Abo kündigen|Cancel subscription|Résilier|Disdici|Cancelar suscripción|定期購入を解約|取消包月
Kiosk zeigen|Show newsstand|Voir le kiosque|Mostra edicola|Ver quiosco|売店を表示|查看报亭
Bezahlt bis zur Ziehung|Paid for draw on|Tirage payé|Estrazione pagata|Sorteo pagado|購入済みの抽選|已购期次
Ab der nächsten Runde abonnieren|Subscribe from next draw|S’abonner dès le prochain tirage|Abbonati dalla prossima estrazione|Suscribirse desde el próximo sorteo|次回から定期購入する|下期起包月
Abo aktiv. Bei Geldmangel endet es automatisch.|Subscribed. Insufficient funds end the subscription.|Abonnement actif. Il prend fin si la caisse est vide.|Abbonamento attivo. Termina se mancano i fondi.|Suscripción activa. Termina si falta dinero.|定期購入中。残高不足で自動解約。|已包月，余额不足时自动取消。
Lotto-Abo beendet|Lottery subscription ended|Abonnement au loto terminé|Abbonamento al lotto terminato|Fin de la suscripción|ロト定期購入終了|彩票包月已终止
Sechs Zahlen wählen. Im Abo spielen dieselben Zahlen jeden Monat.|Pick six numbers. A subscription plays them every month.|Choisis six numéros. L’abonnement les rejoue chaque mois.|Scegli sei numeri. L’abbonamento li rigioca ogni mese.|Elige seis números. La suscripción los repite cada mes.|6個選択。定期購入では毎月同じ番号で参加します。|选6个号码。包月后每月使用同一组号码。
`)

registerDialogHelp(`
panel:kiosk|Öffnet den Kiosk mit Tippschein und Ziehung.|Open the newsstand for tickets and results.|Ouvre le kiosque pour jouer et voir les résultats.|Apri l’edicola per le giocate e i risultati.|Abre el quiosco para jugar y ver resultados.|売店で購入や結果の確認ができます。|打开报亭购票或查看开奖结果。
pickBall|Eine Zahl ankreuzen oder wieder streichen.|Select or remove one number.|Coche ou décoche un numéro.|Seleziona o togli un numero.|Marca o quita un número.|数字を選択または解除します。|选中或取消一个数字。
lotto:quick|Wählt kostenlos sechs verschiedene Zahlen aus.|Pick six different numbers for free.|Choisit six numéros différents gratuitement.|Sceglie gratis sei numeri diversi.|Elige seis números distintos gratis.|無料で異なる6個の数字を選びます。|免费随机选择6个不同的数字。
lotto:clear|Leert den noch unbezahlten Schein.|Clear the unpaid slip.|Efface la grille non payée.|Azzera la schedina non pagata.|Borra el boleto sin pagar.|未購入の番号を消します。|清空未付款的选号。
lotto:once|Bezahlt genau eine Ziehung. Ab vier Richtigen gibt es Geld.|Pay for one draw. Four matches or more win money.|Paie un tirage. Gain dès quatre bons numéros.|Paga una sola estrazione. Vinci da quattro numeri in su.|Paga un sorteo. Premio desde cuatro aciertos.|1回分を購入。4個以上一致で賞金。|只买一期，猜中4个及以上有奖。
lotto:subscribe|Bezahlt den ersten Tipp und verlängert ihn monatlich für 1 M.|Pay now and renew monthly for 1 M.|Paie la grille et la renouvelle chaque mois pour 1 M.|Paga ora e rinnova ogni mese per 1 M.|Paga ahora y renueva cada mes por 1 M.|今回分を支払い、毎月1 Mで自動更新します。|立即付款，以后每月花1 M自动续订。
lotto:renew|Spielt diese Zahlen nach der bezahlten Ziehung weiter.|Keep playing these numbers after the paid draw.|Rejoue ces numéros après le tirage payé.|Continua con questi numeri dopo l’estrazione pagata.|Sigue jugando estos números tras el sorteo pagado.|購入済みの抽選後も同じ番号で続けます。|本期结束后继续使用这些号码。
lotto:stop|Beendet die Verlängerung. Der bezahlte Tipp bleibt gültig.|Stop renewals. The paid ticket stays valid.|Arrête le renouvellement. La grille payée reste valable.|Ferma il rinnovo. La giocata pagata resta valida.|Detiene la renovación. El boleto pagado sigue siendo válido.|自動更新を解除。購入済みのくじは有効です。|停止续订，已购的彩票仍有效。
lotto:winter|Kauft einmalig ein Los für die Dezemberziehung.|Buy one ticket for the December draw.|Achète un billet pour le tirage de décembre.|Compra un biglietto per l’estrazione di dicembre.|Compra un boleto para el sorteo de diciembre.|12月の抽選券を1枚購入します。|购买一张12月抽奖券。
lotto:pass|Schließt das Angebot kostenlos. Bis Ende November bleibt der Kiosk offen.|Decline at no cost. Tickets are available until the end of November.|Refuse sans frais. Billets en vente jusqu’à fin novembre.|Rifiuta senza spese. Vendita fino a fine novembre.|Rechaza sin coste. Hay boletos hasta finales de noviembre.|無料で見送ります。11月末まで購入可能です。|关闭邀请，不扣钱。11月底前仍可购票。
lotto:locate|Zeigt den Kiosk an der Hauptstraße westlich vom Werkstor.|Find the newsstand on Main Street west of the factory gate.|Montre le kiosque sur la rue principale à l’ouest du portail.|Mostra l’edicola sul corso a ovest del cancello.|Muestra el quiosco de la calle Mayor al oeste del portón.|工場正門の西、大通り沿いの売店を表示します。|显示工厂大门以西街边的报亭。
`)
const lotteryCopy={}
lotteryCopy.local=officeSpeech(`
Wollte anonym bleiben. Wir haben deshalb die Schuhgröße weggelassen.|Asked to remain anonymous. We have withheld the shoe size.|Souhaitait garder l’anonymat. Nous taisons donc sa pointure.|Chiedeva l’anonimato. Abbiamo omesso il numero di scarpe.|Pidió anonimato. Omitimos la talla de calzado.|匿名希望につき、靴のサイズは伏せました。|应本人匿名要求，本报隐去鞋码。
Hat noch am Kiosk gekündigt. Der Kiosk sucht jetzt Personal.|Quit on the spot at the newsstand. The newsstand is now hiring.|A démissionné au kiosque. Le kiosque recrute.|Si è licenziato sul posto. L’edicola ora cerca personale.|Dimitió allí mismo. El quiosco busca personal.|売店で即退職。売店ではただいま店員募集中。|当场在报亭辞了职。报亭现招店员。
Zahlt Schulden alphabetisch zurück. Die Zeche meldet sich jetzt als Aachener Anthrazit.|Pays debts in alphabetical order. The mine has changed its name to AAA Coal.|Rembourse par ordre alphabétique. La mine se rebaptise AAA Charbon.|Paga i debiti in ordine alfabetico. La miniera si rinomina AAA Carbone.|Paga las deudas por orden alfabético. La mina pasa a llamarse AAA Carbón.|借金は五十音順に返すという。炭鉱が「あああ石炭」に改名。|按拼音顺序还债。煤矿急忙更名为阿阿阿煤业。
Kauft die Wohnung über der Kneipe. Das spart auf Dauer ein Vermögen an Taxigeld.|Buys the flat above the pub. Think of the cab fares.|Achète l’appartement au-dessus du bistrot. Quelle économie de taxi !|Compra la casa sopra il bar. Sai il risparmio di taxi!|Compra el piso encima del bar. Se ahorrará una fortuna en taxis.|酒場の真上に引っ越し。タクシー代だけで元が取れるそうだ。|买下酒馆楼上的房子。长远看能省下一大笔打车费。
Hat den Schein in der Wäsche gefunden. Die Polizei prüft den Verdacht auf Geldwäsche.|Found the ticket in the wash. Police suspect money laundering.|Billet trouvé dans la lessive. La police soupçonne un blanchiment.|Schedina trovata nel bucato. Si indaga per riciclaggio.|Encontró el boleto en la lavadora. La policía sospecha blanqueo.|洗濯物から当たり券を発見。警察は資金洗浄を疑う。|在洗衣机里发现彩票。警方怀疑有人洗钱。
Wollte nur Zigaretten holen. Nach acht Jahren endlich eine glaubhafte Erklärung.|Went out for cigarettes. Eight years on, finally a plausible explanation.|Parti acheter des cigarettes. Huit ans après, enfin une explication plausible.|Era uscito per le sigarette. Dopo otto anni, finalmente una scusa credibile.|Salió a comprar tabaco. Ocho años después, por fin una excusa creíble.|たばこを買いに出たきり8年。ようやく納得のいく言い訳ができた。|出门买烟八年未归，终于有了可信的说法。
Hat spontan 46 neue Verwandte. Drei davon sind älter als die eigene Großmutter.|Gained 46 relatives overnight. Three predate grandma.|A gagné 46 parents en une nuit. Trois sont plus âgés que mamie.|Ha 46 nuovi parenti. Tre più anziani della nonna.|Le han salido 46 parientes. Tres son mayores que su abuela.|突然親戚が46人増えた。うち3人は祖母より年上。|一夜间多了46个亲戚，其中3位比奶奶还年长。
Kauft dem Nachbarn ein Schlagzeug. Der zieht dafür ans andere Ende der Stadt.|Buys the neighbour a drum kit on condition he moves across town.|Offre une batterie au voisin. En échange, il déménage à l’autre bout de la ville.|Regala una batteria al vicino, che in cambio trasloca dall’altra parte della città.|Regala una batería al vecino a cambio de que se mude al otro extremo de la ciudad.|隣人にドラムを贈呈。交換条件は町の反対側への引っ越し。|送给邻居一套架子鼓，条件是搬到城的另一头。
`)
lotteryCopy.owner=officeSpeech(`
Die Belegschaft erhält die gute Nachricht. Der Rest bleibt in der Familie.|The staff get the good news. Everything else stays in the family.|Le personnel reçoit la bonne nouvelle. Le reste reste en famille.|Ai dipendenti la buona notizia. Il resto resta in famiglia.|La plantilla recibe la buena noticia. El resto queda en familia.|社員には吉報を分配。残りは一族で山分け。|员工分到好消息，其余都留在家里。
Will das Glück patentieren lassen. Die Rechtsabteilung hat bereits drei Kleeblätter verklagt.|Plans to patent luck. Legal has already sued three clovers.|Veut breveter la chance. Le service juridique a déjà poursuivi trois trèfles.|Vuole brevettare la fortuna. I legali hanno già denunciato tre quadrifogli.|Quiere patentar la suerte. Sus abogados ya han demandado a tres tréboles.|幸運の特許を申請予定。法務部はすでにクローバー3本を提訴。|打算为运气申请专利。法务部已起诉三株四叶草。
Nennt den Gewinn „langfristige Planung“. Seit Mittag leitet die Kioskfrau den Aufsichtsrat.|Calls it “long-term planning”. The newsagent now chairs the board.|Parle de « stratégie à long terme ». La kiosquière préside désormais le conseil.|Parla di «pianificazione a lungo termine». L’edicolante ora presiede il consiglio.|Lo llama «planificación a largo plazo». La quiosquera ya preside el consejo.|「長期計画の成果」と発表。正午から売店のおばちゃんが会長に就任。|称这是“长期规划”的成果。报亭老板娘中午就当上了董事长。
Spendiert allen eine Runde. Der Pförtner hat die Runde ums Werk schon hinter sich.|Treats everyone to a round. The gatekeeper has already finished his lap of the factory.|Paie une tournée. Le gardien a déjà fait le tour de l’usine.|Offre un giro a tutti. Il portiere ha già fatto il giro dello stabilimento.|Invita a una ronda. El portero ya ha dado la vuelta a la fábrica.|全員に一周おごると発表。守衛はもう工場を一周した。|请全厂来一轮。门卫已经绕厂跑完一圈了。
Der Betriebsrat fordert seinen Anteil. Die Direktion bietet die Hälfte der falschen Tipps.|Workers want a share. Management offers half the losing tickets.|Le personnel réclame sa part. La direction propose la moitié des billets perdants.|Gli operai chiedono la loro parte. La direzione offre metà delle schedine perdenti.|La plantilla pide su parte. Dirección ofrece la mitad de los boletos perdedores.|従業員が分け前を要求。経営陣は外れ券の半分を提示。|员工要求分成。管理层愿分出一半没中奖的彩票。
`)
lotteryCopy.player=officeSpeech(`
Die Bank gratuliert und verlangt aus alter Gewohnheit zwei Bürgen.|The bank sends its regards and, out of habit, requests two guarantors.|La banque félicite et exige, par habitude, deux garants.|La banca si congratula e, per abitudine, chiede due garanti.|El banco felicita y, por costumbre, pide dos avalistas.|銀行から祝電。いつもの癖で保証人を2名要求。|银行发来贺电，习惯性地要求两位担保人。
In der Chefetage knallen die Korken. Die Buchhaltung sammelt sie fürs Pfand.|The bosses pop the corks. Accounts collects them for the deposit.|Les bouchons sautent à la direction. La compta les ramasse pour la consigne.|La direzione stappa le bottiglie. La contabilità cerca di rendere i tappi.|En dirección saltan los corchos. Contabilidad los recoge para recuperar el depósito.|役員室でコルクが飛ぶ。経理は換金できないかと拾い集めている。|老板开香槟庆祝。财务忙着回收瓶塞换钱。
Erstmals schwarze Zahlen ganz ohne Überstunden. Die Belegschaft fordert eine zweite Lostrommel.|A profit without overtime at last. Staff demand a second lottery drum.|Enfin un bénéfice sans heures sup. Le personnel réclame un deuxième boulier.|Finalmente utili senza straordinari. Il personale chiede una seconda urna.|Por fin beneficios sin horas extra. La plantilla pide otro bombo.|残業なしで初の黒字。従業員は抽選機の増設を要求。|头一次不加班就能赚钱。员工要求再添一台摇奖机。
`)
lotteryCopy.pitch=officeSpeech(`
Ich hätte da noch ein Los. War für meinen Mann. Der hat gestern „Schatz“ zu seinem Auto gesagt.|I saved one for my husband. Yesterday he called his car “darling”.|J’en gardais un pour mon mari. Hier il a appelé sa voiture « chérie ».|Ne tenevo uno per mio marito. Ieri ha chiamato l’auto «amore».|Guardaba uno para mi marido. Ayer llamó «cariño» al coche.|夫の分が1枚あるよ。昨日、車に「愛してる」って言ってたからね。|给我丈夫留了一张。昨天他居然管汽车叫“宝贝”。
Bei uns gewinnt jedes Jahr jemand. Beim Finanzamt sogar immer derselbe.|Someone wins every year. At the tax office it’s always the same fellow.|Chez nous, quelqu’un gagne chaque année. Au fisc, c’est toujours le même.|Ogni anno vince qualcuno. Al fisco è sempre lo stesso.|Cada año gana alguien. En Hacienda siempre es el mismo.|毎年誰かが当たるよ。税務署じゃ毎年同じ人だけどね。|每年都有人中奖。税务局年年都是同一个赢家。
Ein Los für die Direktion? Die Niete können Sie immer noch befördern.|A ticket for management? You can always promote a dud.|Un billet pour la direction ? Les perdants, vous les promouvez comme d’habitude.|Un biglietto per la direzione? Gli incapaci si possono sempre promuovere.|¿Un boleto para dirección? A los inútiles siempre los puede ascender.|役員さんに1枚どう？ 外れなら昇進させればいいわ。|老板来一张？要是个废物，还能给它升职嘛。
`)
