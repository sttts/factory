'use strict'

registerLocale(`
Gründe 1950 deine erste Fabrik und baue im Browser ein Industrieimperium auf.|Open your first factory in 1950 and build an industrial empire in your browser.|Ouvre ta première usine en 1950 et bâtis un empire industriel dans ton navigateur.|Apri la tua prima fabbrica nel 1950 e crea un impero industriale nel browser.|Abre tu primera fábrica en 1950 y crea un imperio industrial en tu navegador.|1950年に最初の工場を開き、ブラウザーで一大産業帝国を築こう。|从 1950 年的第一家工厂起步，在浏览器里打造你的工业帝国。
Fehler melden|Report a bug|Signaler un bug|Segnala un errore|Informar de un error|不具合を報告|报告问题
Protokoll kopiert|Log copied|Journal copié|Registro copiato|Registro copiado|コピーしました|日志已复制
Kopieren fehlgeschlagen|Copy failed|Échec de la copie|Copia non riuscita|Error al copiar|コピーできませんでした|复制失败
Protokoll kopieren|Copy log|Copier le journal|Copia registro|Copiar registro|ログをコピー|复制日志
Spielstand speichern|Save game|Sauvegarder la partie|Salva partita|Guardar partida|ゲームを保存|保存游戏
Herunterladen|Download|Télécharger|Scarica|Descargar|ダウンロード|下载
Senden…|Share…|Partager…|Condividi…|Compartir…|共有…|分享…
Spielstand öffnen|Open save|Ouvrir une partie|Apri salvataggio|Abrir partida|セーブを開く|打开存档
Anonymisieren|Anonymize|Anonymiser|Anonimizza|Anonimizar|匿名化|匿名化
Namen und Spielstand-ID in der Kopie ersetzen.|Replace names and the save ID in the copy.|Remplacer les noms et l’identifiant dans la copie.|Sostituisci i nomi e l’identificativo nella copia.|Sustituye los nombres y el identificador en la copia.|コピーの名前とセーブIDを置き換えます。|替换副本中的姓名、公司名和存档 ID。
Spielstand kopiert. Du kannst ihn in deine Nachricht einfügen.|Save copied. You can paste it into your message.|Partie copiée. Vous pouvez la coller dans votre message.|Salvataggio copiato. Puoi incollarlo nel tuo messaggio.|Partida copiada. Puedes pegarla en tu mensaje.|セーブをコピーしました。メッセージに貼り付けられます。|存档已复制，可以粘贴到消息中。
Senden fehlgeschlagen. Du kannst den Spielstand herunterladen.|Sharing failed. You can download the save.|Le partage a échoué. Vous pouvez télécharger la partie.|Condivisione non riuscita. Puoi scaricare il salvataggio.|No se pudo compartir. Puedes descargar la partida.|共有できませんでした。セーブをダウンロードできます。|分享失败，你仍可下载存档。
Der Spielstand wird als eigene Firma geöffnet.|The save opens as a separate company.|La partie s’ouvre comme une entreprise distincte.|Il salvataggio si apre come azienda separata.|La partida se abre como empresa independiente.|セーブは別の会社として開きます。|将存档作为独立公司打开。
Titelbild vergrößern|Enlarge cover|Agrandir l’affiche|Ingrandisci la copertina|Ampliar portada|タイトル画像を拡大|放大封面
Die erste Million ist schon verplant.|Your first million is already spoken for.|Ton premier million est déjà dépensé.|Il primo milione ha già una destinazione.|Tu primer millón ya está gastado.|最初の100万の使い道はもう決まっている。|第一桶金还没挣到，就想好怎么花了。
Über das Spiel|About the game|À propos du jeu|Info sul gioco|Acerca del juego|このゲームについて|关于游戏
Über|About|À propos|Info|Acerca de|情報|关于
Impressum|Legal notice|Mentions légales|Note legali|Aviso legal|運営者情報|法律声明
30 Jahre nichts getan?|You did nothing for 30 years?|Vous n’avez rien fait pendant 30 ans ?|Non ha fatto niente per 30 anni?|¿30 años sin hacer nada?|30年間、何もせずに？|30年什么都没干？
Ich hab auf dieses Spiel gewartet!|I was waiting for this game!|J’attendais ce jeu !|Aspettavo questo gioco!|¡Estaba esperando este juego!|このゲームを待ってたんです！|我一直在等这款游戏！
Ich schreib mal Führungserfahrung.|I’ll put down management experience.|Je note « expérience de direction ».|Scriviamo «esperienza dirigenziale».|Pondré «experiencia en dirección».|では、管理職経験あり、と。|那我就填“有管理经验”吧。
Ein Spiel von Stefan Schimanski|A game by Stefan Schimanski|Un jeu de Stefan Schimanski|Un gioco di Stefan Schimanski|Un juego de Stefan Schimanski|制作 Stefan Schimanski|游戏作者 Stefan Schimanski
Quellcode auf GitHub|Source code on GitHub|Code source sur GitHub|Codice sorgente su GitHub|Código fuente en GitHub|GitHub でソースコードを見る|在 GitHub 上查看源代码
Der Chef|The boss|Le patron|Il capo|El jefe|社長|老板
Nächste Frage|Next question|Question suivante|Prossima domanda|Siguiente pregunta|次の質問|下一个问题
`)

// Translate saved diagnostic entries at export so the same trace can be read in any language.
registerLocale(`
Diagnose 1|Diagnostics 1|Diagnostic 1|Diagnostica 1|Diagnóstico 1|診断 1|诊断 1
Spielstand|Save|Sauvegarde|Salvataggio|Partida guardada|セーブデータ|存档
Monatsabschluss im Minus seit|Negative month-end balance since|Solde mensuel négatif depuis|Saldo di fine mese negativo da|Saldo de fin de mes negativo desde|月末残高の赤字開始|月末余额为负始于
versäumte Raten|missed payments|échéances impayées|rate insolute|cuotas impagadas|未払い回数|逾期未还期数
Zinsen|Interest|Intérêts|Interessi|Intereses|利息|利息
offene Forderungen|outstanding receivables|créances en attente|crediti da incassare|cobros pendientes|売掛金|应收账款
{0} verladen bis {1}|{0} loaded, due {1}|{0} chargés, échéance {1}|{0} caricati, scadenza {1}|{0} cargados, plazo {1}|積込済み {0}、期限 {1}|已装车 {0}，期限 {1}
Gesamt/Rampe/Lager/Eingang/Reserviert|Total/Dock/Warehouse/Input/Reserved|Total/Quai/Entrepôt/Entrée/Réservé|Totale/Banchina/Magazzino/Ingresso/Riservato|Total/Muelle/Almacén/Entrada/Reservado|合計/荷受場/倉庫/投入口/確保済み|总量/卸货区/仓库/进料口/已预留
Eingangsziel|Target input stock|Stock cible à l’entrée|Scorta obiettivo in ingresso|Existencias objetivo en la entrada|投入待ちの目標在庫|目标进料库存
automatisch|automatic|automatique|automatico|automático|自動|自动
manuell|manual|manuel|manuale|manual|手動|手动
gesperrt|blocked|bloqué|bloccato|bloqueado|取引停止|已冻结
{0} bereit|{0} ready|{0} prêts|{0} pronti|{0} listos|準備済み {0}|已备好 {0}
{0} wartet auf Abholung|Awaiting pickup: {0}|En attente d’enlèvement : {0}|In attesa di ritiro: {0}|Pendiente de recogida: {0}|引き取り待ち {0}|待取货 {0}
am Packtisch|at packing table|à la table d’emballage|al banco di imballaggio|en la mesa de embalaje|梱包台|包装台上
verpackt|packed|emballés|imballati|embalados|梱包済み|已包装
Änderungen bei 1× in Sekunden|Changes in seconds at 1× speed|Changements en secondes à vitesse 1×|Variazioni in secondi a velocità 1×|Cambios en segundos a velocidad 1×|等速時の経過秒数と変化|1 倍速下的变化（秒）
Noch keine Beobachtungen.|No observations yet.|Aucune observation pour l’instant.|Ancora nessuna osservazione.|Aún no hay observaciones.|まだ記録はありません。|暂无记录。
Kassenentwicklung|Cash balance history|Évolution de la trésorerie|Andamento di cassa|Evolución de caja|現金残高の推移|现金余额变化
letzte sechs Monate mit laufendem Monat|last six months including this month|six derniers mois, mois en cours inclus|ultimi sei mesi, mese in corso incluso|últimos seis meses incluido el actual|今月を含む直近6か月|含本月在内的最近六个月
Betrag und Kontostand|Amount and balance|Montant et solde|Importo e saldo|Importe y saldo|金額と残高|金额和余额
ab Protokollbeginn|since logging began|depuis le début du journal|dall’inizio del registro|desde el inicio del registro|記録開始時点から|自开始记录以来
ohne Laufauftrag|no task assigned|aucune mission|nessun incarico|sin tarea asignada|作業指示なし|暂无任务
wartet auf freien Weg|waiting for a clear path|attend que la voie se libère|attende il passaggio libero|espera a que se despeje el paso|通路が空くのを待機中|等待通道畅通
wartet|wait time|attente|attesa|espera|待ち時間|等待时间
Keine Bestellung unterwegs|No order in transit|Aucune commande en route|Nessun ordine in viaggio|Ningún pedido en camino|配送中の注文なし|没有在途订单
Ankunft fällig, noch nicht angenommen|Delivery due, not yet received|Livraison attendue, pas encore réceptionnée|Consegna prevista, non ancora ricevuta|Entrega prevista, aún sin recibir|到着予定時刻を過ぎても未受領|已到预计时间，尚未收货
erwartet {0} Tag {1}|expected {0} day {1}|prévu en {0}, jour {1}|arrivo previsto {0}, giorno {1}|llegada prevista en {0}, día {1}|到着予定 {0} {1}日|预计到达 {0}{1}日
keine Störung|no disruption|aucun incident|nessun guasto|sin incidencias|異常なし|无异常
{0} × {1} bis {2}|{0} × {1} due {2}|{0} × {1} pour {2}|{0} × {1} entro {2}|{0} × {1} para {2}|{0} × {1}、期限 {2}|{0} × {1}，期限 {2}
vorgemerkt|queued|en attente|in coda|en cola|予約済み|已排队
{0} × {1} an der Rampe|{0} × {1} at the dock|{0} × {1} sur le quai|{0} × {1} alla banchina|{0} × {1} en el muelle|荷受場に {0} × {1}|卸货区有 {0} × {1}
Nachschub unterwegs|Resupply in transit|Réapprovisionnement en route|Rifornimento in viaggio|Suministros en camino|補給品を運搬中|补给在途
Station {0}|Station {0}|Poste {0}|Postazione {0}|Puesto {0}|工程 {0}|工位 {0}
{0} Lieferungen|Deliveries: {0}|Livraisons : {0}|Consegne: {0}|Entregas: {0}|配送 {0}件|已交付 {0} 批
frei|clear|libre|libero|libre|通行可|畅通
`)

registerDialogHelp(`
reportToggle|Öffnet das Menü für Fehlermeldungen, Diagnoseprotokoll und Spielversion.|Open the menu for bug reports, diagnostics and the game version.|Ouvrir le menu des signalements, du journal de diagnostic et de la version du jeu.|Apri il menù per errori, diagnostica e versione del gioco.|Abre el menú de errores, diagnóstico y versión del juego.|不具合報告、診断ログ、ゲームのバージョンを確認するメニューを開きます。|打开问题报告、诊断日志和游戏版本菜单。
reportLink|Öffnet das öffentliche GitHub-Formular in einem neuen Tab. Das Protokoll wird nicht mitgeschickt.|Open the public GitHub issue form in a new tab. The log stays here.|Ouvrir le formulaire public de GitHub dans un nouvel onglet. Le journal reste ici.|Apri il modulo pubblico di GitHub in una nuova scheda. Il registro non viene inviato.|Abre el formulario público de GitHub en otra pestaña. No se envía el registro.|新しいタブで GitHub の公開報告フォームを開きます。ログは送信されません。|在新标签页中打开 GitHub 的公开反馈表单。不会发送日志。
reportCopy|Kopiert Materialwege, Stillstände und Buchungen dieses Spiels. Es wird nichts verschickt.|Copy this game's material movements, stoppages and payments. Nothing is sent.|Copie les flux de matières, arrêts et paiements de cette partie. Aucun envoi.|Copia flussi di materiali, fermi e pagamenti della partita. Nessun invio.|Copia los movimientos de material, paradas y pagos de la partida. No se envía nada.|このゲームの資材の流れ、操業停止、入出金をコピーします。外部には送信しません。|复制本局的物料流转、停工和收支记录。不会发送任何数据。
saveGame|Öffnet den Dialog zum Herunterladen oder Senden des Spielstands.|Open the dialog to download or share the save.|Ouvrir la fenêtre pour télécharger ou partager la partie.|Apri la finestra per scaricare o condividere il salvataggio.|Abre la ventana para descargar o compartir la partida.|セーブのダウンロードと共有の画面を開きます。|打开下载或分享存档的窗口。
downloadGame|Lädt den Spielstand als Datei herunter.|Download the save as a file.|Télécharger la partie dans un fichier.|Scarica il salvataggio in un file.|Descarga la partida como archivo.|セーブをファイルとしてダウンロードします。|将存档下载为文件。
sendGame|Öffnet das Teilen-Menü des Geräts. Kann dein Browser keine Dateien teilen, kopiert er den Spielstand.|Open your device’s share menu. If the browser cannot share files, it copies the save.|Ouvrir le menu de partage de l’appareil. Si le navigateur ne peut pas partager de fichier, il copie la partie.|Apri il menù di condivisione del dispositivo. Se il browser non può condividere file, copia il salvataggio.|Abre el menú de compartir del dispositivo. Si el navegador no puede compartir archivos, copia la partida.|端末の共有メニューを開きます。ファイルを共有できないブラウザーではセーブをコピーします。|打开设备的分享菜单。浏览器无法分享文件时会复制存档。
importGame|Öffnet einen Spielstand aus einer Datei als eigene Firma.|Open a saved file as a separate company.|Ouvrir un fichier de sauvegarde comme entreprise distincte.|Apri un file di salvataggio come azienda separata.|Abre un archivo guardado como empresa independiente.|ファイルを別の会社として開きます。|将存档文件作为独立公司打开。
aboutPoster menuPoster|Zeigt das ganze Titelbild in Fenstergröße. Mit Esc oder einem Klick kommst du zurück.|See the full cover in the window. Press Esc or click to return.|Affiche l’image en grand. Échap ou un clic pour revenir.|Mostra la copertina a tutto schermo. Premi Esc o fai clic per tornare.|Amplía la portada. Pulsa Esc o haz clic para volver.|タイトル画像を画面いっぱいに表示します。Escキーかクリックで戻ります。|全屏查看封面。按 Esc 键或点击返回。
closePoster|Schließt das Titelbild und kehrt zum vorherigen Fenster zurück.|Close the cover and return to the previous window.|Fermer l’affiche et revenir à la fenêtre précédente.|Chiude la copertina e torna alla finestra precedente.|Cierra la portada y vuelve a la ventana anterior.|タイトル画像を閉じて前の画面に戻ります。|关闭封面并返回上一窗口。
showAbout|Zeigt die Spielinfo und das Interview mit dem Chef und Erna.|See the credits and meet the boss and Erna in the local paper.|Découvrez le jeu et l’interview du patron et d’Erna.|Leggi i crediti e l’intervista al capo e a Erna.|Consulta los créditos y la entrevista con el jefe y Erna.|ゲームの情報と、社長とエルナのインタビューを読みます。|查看游戏信息，读一读老板和埃尔娜的专访。
showImprint|Zeigt Anschrift und E-Mail des Betreibers.|Show the publisher’s address and email.|Afficher l’adresse postale et l’adresse mail de l’éditeur.|Mostra l’indirizzo e l’email del gestore.|Muestra la dirección y el correo del responsable.|運営者の住所とメールアドレスを表示します。|查看运营者的地址和电子邮箱。
closeAbout backToMenu closeImprint closeSave|Zurück zum Menü. Die Schicht bleibt angehalten.|Return to the menu. The shift stays on hold.|Retour au menu. La production reste en pause.|Torna al menu. Il turno resta in pausa.|Vuelve al menú. El turno sigue en pausa.|メニューに戻ります。操業は一時停止のままです。|返回菜单，生产仍处于暂停状态。
nextQuestion|Blättere zur nächsten Frage. Nach der letzten geht es von vorn los.|Read the next question. The interview loops back to the start.|Passez à la question suivante. Après la dernière, on revient au début.|Leggi la domanda successiva. Dopo l’ultima si ricomincia.|Pasa a la siguiente pregunta. Tras la última vuelves al principio.|次の質問へ。最後まで読むと最初に戻ります。|阅读下一问。最后一问之后会回到开头。
`)

// Each exchange is a question, the official answer and Erna’s correction.
const pressInterviews=[]
function interview(lines) {
  registerLocale(lines)
  pressInterviews.push(lines.trim().split('\n').map(line=>line.split('|')[0]))
}

interview(`
30 Jahre in der Schublade. Wer hat die Spielidee gerettet?|Thirty years in a drawer. Who rescued the idea for the game?|Trente ans dans un tiroir. Qui a sauvé cette idée de jeu ?|Trent’anni in un cassetto. Chi ha salvato l’idea del gioco?|Treinta años en un cajón. ¿Quién rescató la idea del juego?|引き出しの中で30年。このゲームの企画を救ったのは誰ですか？|游戏创意在抽屉里躺了30年。是谁救了它？
Ich natürlich! Seinen Jugendtraum gibt man doch nicht auf!|I did, of course! You don’t give up on a boyhood dream!|Moi, bien sûr ! On ne renonce pas à un rêve de jeunesse !|Io, ovviamente! Mica si rinuncia a un sogno di gioventù!|¡Yo, claro! ¡Uno no renuncia a un sueño de juventud!|もちろん私です！ 若い頃の夢を諦めるわけにはいきませんからね！|当然是我！年轻时的梦想，哪能说放弃就放弃！
Die hat sich selbst gerettet. Erst hat sie leise von innen geklopft. Dann im Dreischichtbetrieb.|It rescued itself. First it knocked softly from inside the drawer. Then it started working three shifts.|Elle s’est sauvée toute seule. Au début, elle tapotait dans le tiroir. Puis elle est passée aux trois-huit.|Si è salvata da sola. Prima bussava piano da dentro. Poi ha cominciato a bussare su tre turni.|Se rescató sola. Primero daba golpecitos desde dentro. Luego pasó a trabajar en tres turnos.|自力で出てきたのよ。最初は中から小さくトントン。そのうち三交代でトントン。|它自己救了自己。起初只在抽屉里轻轻敲两下。后来就三班倒地敲。
`)

interview(`
Wie haben Sie das Werk aufgebaut?|How did you build this factory?|Comment avez-vous bâti cette usine ?|Come ha costruito questa fabbrica?|¿Cómo levantó esta fábrica?|この工場をどうやって築いたのですか？|这座工厂是怎么建起来的？
Mit diesen beiden Händen!|With my own two hands!|De mes deux mains !|Con queste due mani!|¡Con estas dos manos!|この両手で、ですよ！|就靠我这双手！
Mit der einen hat er auf mich gezeigt. Mit der anderen auf die Presse.|He pointed one at me. The other at the press.|De l’une, il m’a montrée du doigt. De l’autre, il a montré la presse.|Con una ha indicato me. Con l’altra la pressa.|Con una me señaló a mí. Con la otra, a la prensa.|片手で私を指して、もう片方でプレス機を指したのよ。|一只手指着我，另一只指着冲床。
`)

interview(`
Was ist Ihr nächster großer Wurf?|What’s your next big idea?|Quelle sera votre prochaine invention ?|Qual è la sua prossima grande idea?|¿Cuál será su próximo gran invento?|次の大発明は何ですか？|下一项重大发明是什么？
Unsere Dose ist fertig. Die Forschung arbeitet schon am Nachfolgemodell.|Our tin can is finished. Research is already working on its successor.|Notre boîte de conserve est prête. Le labo planche déjà sur la suivante.|La nostra lattina è pronta. La ricerca lavora già al prossimo modello.|Ya tenemos la lata. Investigación está trabajando en el siguiente modelo.|缶は完成しました。研究所ではもう次のモデルを開発中です。|罐头盒已经研制成功。研发部正在开发下一代。
Mit Deckel.|With a lid.|Avec un couvercle.|Con il coperchio.|Con tapa.|今度はふた付き。|这回带盖。
`)

interview(`
Wie stehen Sie zur Lohnforderung?|Your thoughts on the pay claim?|Et les revendications salariales ?|Che ne pensa della richiesta di aumento?|¿Qué opina de la subida salarial que piden?|賃上げの要求については？|您怎么看加薪要求？
Meine Leute verdienen das Doppelte!|My people deserve twice as much!|Mes employés méritent le double !|I miei dipendenti meritano il doppio!|¡Mi gente se merece el doble!|うちの社員には今の倍の価値があります！|我的员工值得拿双倍工资！
Das hätten wir jetzt gern noch mal schriftlich.|Could we get that in writing?|On pourrait avoir ça par écrit ?|Ora lo vorremmo per iscritto.|¿Nos lo pone por escrito?|今の、書面でいただけます？|麻烦您把这句话写下来，签个字。
`)

interview(`
Und wer bezahlt die Statue?|And who’s paying for the statue?|Et qui paie la statue ?|E chi paga la statua?|¿Y quién paga la estatua?|社長像の費用は誰が？|那雕像的钱谁出？
Ein freiwilliges Geschenk der Belegschaft.|A voluntary gift from the staff.|Un cadeau spontané du personnel.|Un dono spontaneo del personale.|Un regalo voluntario de la plantilla.|社員一同からの自発的な贈り物ですよ。|全体员工自愿送的礼物。
Wir durften sogar aussuchen, von welchem Monatslohn.|We even got to pick which month’s pay it came out of.|On a même pu choisir le mois de la retenue sur salaire.|Ci hanno persino lasciato scegliere da quale stipendio scalarla.|Hasta nos dejaron elegir de qué nómina descontarla.|何月の給料から引くかは選ばせてくれたわ。|连从哪个月的工资里扣都让我们自己选。
`)

interview(`
Was tun Sie für die Umwelt?|What are you doing for the environment?|Et pour l’environnement ?|Cosa fate per l’ambiente?|¿Qué hacen por el medio ambiente?|環境対策は？|环保方面有什么举措？
Wir haben die Abwassermenge halbiert.|We’ve cut our wastewater in half.|Nous avons réduit de moitié nos eaux usées.|Abbiamo dimezzato le acque di scarico.|Hemos reducido a la mitad las aguas residuales.|廃水の量を半分にしました。|我们的废水减半了。
Die andere Hälfte heißt jetzt Werkssee.|The other half is now called the company lake.|L’autre moitié s’appelle désormais le lac de l’usine.|L’altra metà ora si chiama laghetto aziendale.|La otra mitad ahora se llama lago de la empresa.|残り半分は「社内の湖」と呼ぶことになりました。|另一半现在叫厂区景观湖。
`)

interview(`
Sind Sie für Ihre Leute erreichbar?|Can your staff reach you?|Êtes-vous à l’écoute de vos employés ?|È disponibile per i suoi dipendenti?|¿Es usted accesible para su plantilla?|社員の相談には乗っていますか？|员工能随时找您谈心吗？
Meine Tür steht allen offen.|My door is always open.|Ma porte est toujours ouverte.|La mia porta è sempre aperta.|Mi puerta siempre está abierta.|社長室のドアはいつでも開いています。|我的大门永远敞开。
Seit der Gerichtsvollzieher sie mitgenommen hat.|Ever since the bailiff took it away.|Depuis que l’huissier l’a emportée.|Da quando l’ufficiale giudiziario se l’è portata via.|Desde que se la llevó el agente judicial.|執行官がドアを持っていってからね。|自从法院把门搬走以后。
`)
