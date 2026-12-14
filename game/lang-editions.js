'use strict'

// Register three original columns per catalogue ID in the order of the print runs.
const featureCopy=[]
function productFeatures(id,lines) {
  if(featureCopy[id]) throw Error('Duplicate edition '+id)
  const copy=registerLocale(lines)
  if(copy.length!==printRuns.length) throw Error('Incomplete edition '+id)
  featureCopy[id]=copy
}

registerLocale(`
Sonderblatt|Extra!|Édition spéciale|Edizione straordinaria|Extra|号外|号外
Sonderblätter|Special editions|Éditions spéciales|Edizioni straordinarie|Especiales|号外一覧|号外集
Weltpremiere|World first|Première mondiale|Prima mondiale|Primicia mundial|世界初|全球首创
Premiere im Werk|Factory debut|Première à l’usine|Debutto in fabbrica|Estreno en fábrica|工場初|本厂首件
Seit Archivbeginn|Since records began|Depuis le début du relevé|Dall’inizio del registro|Desde el primer registro|記録開始以来|自有记录以来
Die erste Dose rollt vom Band|The first tin rolls off the line|La première boîte sort de l’usine|La prima lattina esce dalla fabbrica|La primera lata sale de fábrica|最初の缶が完成|首个罐头下线
Stück Nr. {0}|Unit No. {0}|Exemplaire nº {0}|Pezzo n. {0}|Unidad n.º {0}|通算{0}個目|第{0}件
Produktionsjubiläum|Production milestone|Jubilé industriel|Traguardo di produzione|Hito de producción|生産記念日|生产里程碑
Neu in Betrieb|Now in service|Mise en service|Entra in servizio|Entra en servicio|稼働開始|投入使用
{0} geht in Betrieb|{0} starts up|{0} en service|{0} in funzione|{0} en marcha|{0}が稼働開始|{0}投产
Umbau geglückt|Refit complete|Transformation réussie|Modifica riuscita|Reforma terminada|改造成功|改装成功
Neue Linie läuft an|New line starts up|Nouvelle ligne en marche|Parte la nuova linea|Arranca la nueva línea|新ライン始動|新产线启动
Ein neues Werk öffnet|New works open|Une nouvelle usine ouvre|Apre un nuovo stabilimento|Se inaugura otra fábrica|新工場が開業|新工厂开业
Das Labor meldet Vollzug|The lab delivers|Le labo a réussi|Il laboratorio ce l’ha fatta|El laboratorio lo consigue|研究室から朗報|实验室报捷
Patentamt gibt grünes Licht|Patent office says yes|Brevet accordé|Via libera al brevetto|Patente concedida|特許庁が承認|专利获批
Richtfest im Werk|Factory opening|Inauguration à l’usine|Inaugurazione in fabbrica|Inauguración en la fábrica|工場の落成式|工厂落成典礼
Mehr Platz in der Halle|More room on the floor|L’atelier s’agrandit|Più spazio in officina|La nave se amplía|作業場が拡張|车间扩建
Zur ganzen Ausgabe|Read the full issue|Lire le numéro|Leggi il giornale|Leer la edición|本紙を読む|阅读整期
Weitere Meldungen|More stories|Autres articles|Altre notizie|Más noticias|ほかの記事|其他报道
`)

const buildingStories=registerLocale(`
Der Polier gab den Schlüssel ab. Hilde nahm ihn in Empfang. „Und jetzt brauche ich nur noch den, der weiß, wozu.“|The foreman handed over the key. Hilde took it. “Now I just need the man who knows what it opens.”|Le contremaître a remis la clé à Hilde. « Reste à trouver celui qui sait ce qu’elle ouvre. »|Il capocantiere ha dato la chiave a Hilde. «Ora mi serve solo quello che sa che cosa apre.»|El capataz entregó la llave a Hilde. «Solo me falta el que sabe qué abre».|現場監督から鍵を受け取ったヒルデ。「あとは何の鍵か知ってる人だけね」|工头把钥匙交给希尔德。她点点头。“现在就差一个知道它能开什么的人了。”
Das Band wurde dreimal durchschnitten. Beim ersten Mal fehlte die Presse, beim zweiten die Schere auf dem Foto.|They cut the ribbon three times. First the press was missing, then the scissors were out of shot.|On a coupé le ruban trois fois. D’abord sans la presse, ensuite avec les ciseaux hors champ.|Hanno tagliato il nastro tre volte. Prima mancava la stampa, poi le forbici erano fuori campo.|Cortaron la cinta tres veces. Primero faltó la prensa. Luego no salieron las tijeras.|テープカットは三度。一度目は記者が来ず、二度目ははさみが写らなかった。|剪了三次彩。第一次记者没到，第二次剪刀没入镜。
Die Direktion spendierte allen ein Glas. Die Kantine bittet um Rückgabe bis Freitag.|Management treated everyone to a glass. The canteen needs them back by Friday.|La direction a offert un verre à chacun. La cantine les réclame pour vendredi.|La direzione ha offerto un bicchiere a tutti. La mensa li rivuole entro venerdì.|La dirección invitó a todos a una copa. El comedor pide que las devuelvan el viernes.|重役が全員にグラスを振る舞った。食堂いわく「金曜までにご返却を」。|经理给每人发了一只酒杯。食堂请大家周五前归还。
Hilde verlas die Baukosten. Die Kapelle nahm von sich aus das Tempo raus.|Hilde read out the building costs. The band slowed down of its own accord.|Hilde a lu la facture des travaux. La fanfare a ralenti toute seule.|Hilde ha letto il costo dei lavori. La banda ha rallentato di sua iniziativa.|Hilde leyó el coste de la obra. La banda redujo el ritmo por su cuenta.|ヒルデが工費を読み上げると、楽団は指揮を待たずにテンポを落とした。|希尔德念起工程费用，乐队自觉放慢了节奏。
„Alles nach Plan“, sagte der Architekt. Den Plan hatte er heute früh noch einmal vom fertigen Bau abgezeichnet.|“Just as drawn,” said the architect. He had traced the finished building that morning.|« Conforme au plan », dit l’architecte. Ce matin, il l’avait redessiné d’après le chantier fini.|«Come da progetto», ha detto l’architetto. Stamattina l’aveva ricalcato dall’opera finita.|«Según los planos», dijo el arquitecto. Esta mañana los había calcado de la obra terminada.|「設計図通りです」と建築家。今朝、完成した建物を見て描き直しておいた。|“完全符合图纸。”建筑师说。今天早上他刚照着完工的样子重画了一遍。
Der Fotograf bat alle, die mit angepackt hatten, nach vorn. Die erste Reihe wurde plötzlich frei.|The photographer asked everyone who had helped to step forward. The front row cleared at once.|Le photographe a fait avancer ceux qui avaient mis la main à la pâte. Le premier rang s’est vidé.|Il fotografo ha chiamato avanti chi aveva dato una mano. La prima fila si è svuotata.|El fotógrafo llamó al frente a quienes habían echado una mano. La primera fila se vació.|写真家が「手を貸した方は前へ」と声をかけると、最前列が空いた。|摄影师请出过力的人往前站。第一排立刻空了。
`)

const lineStories=registerLocale(`
„Die läuft ganz von allein“, verkündete der Chef. Drei Leute hinter ihm hielten kurz die Hände hoch. „Weiter, bitte.“|“It runs itself,” the boss declared. Three people behind him put their hands up briefly. “Carry on, please.”|« Elle tourne toute seule », dit le patron. Trois employés ont levé les mains. « Continuez, s’il vous plaît. »|«Va da sola», ha detto il capo. Tre persone dietro di lui hanno alzato le mani. «Continuate, grazie.»|«Funciona sola», anunció el jefe. Tres empleados alzaron las manos. «Sigan, por favor».|「全自動だ」と社長。後ろの三人が両手を上げた。「続けてくれたまえ」|“它自己就能转。”老板说。身后三人举起双手。“请继续干活。”
Der erste Karton ging an die Direktion. Dort wird er bis heute von Abteilung zu Abteilung weitergereicht. Die Linie ist langsamer.|The first box went to head office. It still flies from desk to desk. Even the new line can’t keep up.|Le premier carton file encore de bureau en bureau à la direction. Même la nouvelle ligne ne suit pas.|Il primo pacco viaggia ancora da un ufficio all’altro in direzione. La linea non tiene quel ritmo.|La primera caja sigue volando de despacho en despacho. Ni la nueva línea le sigue el ritmo.|最初の箱は本社へ。今も部署から部署へ回っている。新ラインより速い。|第一箱送到了总部，至今还在各部门间飞转。新产线都赶不上。
Der Meister hat der Linie einen Namen gegeben. „So kann ich morgens schon mal jemanden freundlich begrüßen.“|The foreman named the line. “At least now there’s someone I can say good morning to.”|Le chef a baptisé la ligne. « Enfin quelqu’un à qui je peux souhaiter le bonjour. »|Il capo ha dato un nome alla linea. «Almeno ora posso augurare il buongiorno a qualcuno.»|El encargado bautizó la línea. «Ya tengo a quien darle los buenos días».|班長がラインに名前を付けた。「これで朝、気持ちよく挨拶できる相手がいる」|班长给产线取了名字。“早上总算有人能让我好好打个招呼了。”
`)
