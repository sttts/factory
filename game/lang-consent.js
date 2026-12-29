'use strict'

registerLocale(`
Impressum & Datenschutz|Legal notice & privacy|Mentions légales et confidentialité|Note legali e privacy|Aviso legal y privacidad|運営者情報とプライバシー|法律声明与隐私
Datenschutzerklärung|Privacy notice|Politique de confidentialité|Informativa sulla privacy|Aviso de privacidad|プライバシーポリシー|隐私声明
Einstellungen|Settings|Réglages|Impostazioni|Ajustes|設定|设置
Datenschutzeinstellungen|Privacy settings|Paramètres de confidentialité|Impostazioni privacy|Configuración de privacidad|プライバシー設定|隐私设置
Zurück zum Spielmenü|Back to game menu|Retour au menu du jeu|Torna al menù di gioco|Volver al menú del juego|ゲームメニューに戻る|返回游戏菜单
Datenschutz|Privacy|Confidentialité|Privacy|Privacidad|プライバシー|隐私
An die Direktion|To the board|À la direction|Alla direzione|A la dirección|社長室 御中|致总经理
Hauspost|Internal mail|Courrier interne|Posta interna|Correo interno|社内便|内部信件
Nur notwendige|Necessary only|Strictement nécessaires|Solo necessari|Solo necesarios|必要なもののみ|仅必要项
Einzeln auswählen|Choose individually|Choisir séparément|Scegli singolarmente|Elegir por separado|個別に選ぶ|逐项选择
Einzelauswahl abbrechen|Cancel individual choices|Annuler les choix individuels|Annulla le scelte individuali|Cancelar selección individual|個別の選択を取り消す|取消逐项选择
Bisherige Auswahl behalten|Keep previous choices|Conserver les choix précédents|Mantieni le scelte precedenti|Conservar las opciones anteriores|これまでの選択を維持|保留之前的选择
Auswahl übernehmen|Keep selection|Reprendre la sélection|Mantieni la selezione|Conservar selección|選択を反映|保留所选项
Auswahl akzeptieren|Accept selection|Accepter la sélection|Accetta la selezione|Aceptar selección|選択した項目に同意|接受所选项
Alle akzeptieren|Accept all|Tout accepter|Accetta tutto|Aceptar todo|すべてに同意|全部接受
Ausgelassen|Omitted|Non sélectionné|Escluso|Excluido|選択なし|未选择
Datenschutz bei {Anbieter}|Privacy at {Anbieter}|Confidentialité chez {Anbieter}|Privacy di {Anbieter}|Privacidad de {Anbieter}|{Anbieter}のプライバシーポリシー|{Anbieter}的隐私声明
Außerhalb des IAB TCF|Outside the IAB TCF|En dehors de l’IAB TCF|Al di fuori dello IAB TCF|Fuera del IAB TCF|IAB TCF 対象外|不属于 IAB TCF
„Alle akzeptieren“ gilt für alle Zwecke.|“Accept all” applies to all purposes.|« Tout accepter » s’applique à toutes les finalités.|«Accetta tutto» vale per tutte le finalità.|«Aceptar todo» se aplica a todos los fines.|「すべてに同意」はすべての目的に適用されます。|“全部接受”适用于所有用途。
„Auswahl akzeptieren“ bestätigt deine Auswahl.|“Accept selection” confirms your choices.|« Accepter la sélection » confirme vos choix.|«Accetta la selezione» conferma le tue scelte.|«Aceptar selección» confirma tus opciones.|「選択した項目に同意」で選択を確定します。|“接受所选项”将确认你的选择。
Webstatistik, Spielstatistik und Anzeigen in der Zeitung kannst du einzeln ein- oder ausschalten.|You can turn website statistics, game statistics and newspaper ads on or off separately.|Vous pouvez activer ou désactiver séparément les statistiques web, les statistiques de jeu et les annonces du journal.|Puoi attivare o disattivare separatamente statistiche web, statistiche di gioco e annunci sul giornale.|Puedes activar o desactivar por separado las estadísticas web, las del juego y los anuncios del periódico.|ウェブ統計、ゲーム統計、新聞広告は個別に設定できます。|你可以分别开启或关闭网站统计、游戏统计和报纸广告。
`)

// A reaction is about the department, never an opinion on the player's choice.
const [privacyIntro,privacyOptions,...privacyReplies]=registerLocale(`
Hilde Band, Chef. Ich kümmere mich um Ihren Papierkram. Dem Stapel nach sehen wir uns noch öfter. Die Rechtsabteilung hat alles geprüft. Schauen Sie noch mal drüber?|Hilde Band, boss. I handle your paperwork. Judging by this pile, you’ll see plenty of me. Legal has checked everything. Care to give it one last look?|Hilde Band, patron. Je m’occupe de vos papiers. À en juger par la pile, on se reverra souvent. Le service juridique a tout vérifié. Un dernier coup d’œil ?|Hilde Band, capo. Mi occupo delle sue scartoffie. A giudicare dalla pila, ci vedremo spesso. L’ufficio legale ha controllato tutto. Dà un’ultima occhiata?|Hilde Band, jefe. Me encargo de su papeleo. A juzgar por la pila, nos veremos a menudo. Legal ya lo ha revisado todo. ¿Le echa un último vistazo?|社長、書類担当のヒルデ・バントです。この山を見ると、これから何度もお会いしそうですね。法務部の確認は済んでいます。最後に目を通していただけますか？|老板，我是希尔德·班德，替您打理文书。看这摞文件，咱们以后得常见面了。法务部已经审过，您再过目一下？
Hier sind die Einzelanträge. Ich habe sie schon gelocht. Das ist bei uns die erste Stufe der Digitalisierung.|Here are the individual forms. I’ve punched the holes. That’s phase one of going paperless.|Voici les formulaires. J’ai déjà fait les trous. Chez nous, c’est la première étape de la numérisation.|Ecco i singoli moduli. Ho già fatto i buchi. Da noi è la prima fase della digitalizzazione.|Aquí tiene las solicitudes por separado. Ya las he perforado. Es la primera fase de nuestra digitalización.|個別の申請書です。もう穴を開けておきました。当社のデジタル化はまずそこからです。|申请都分开了，孔也打好了。这是咱们数字化的第一步。
Die Stoppuhr für die Ladezeiten ist bestellt. Lieferzeit acht bis zwölf Wochen.|I ordered a stopwatch to time loading. Delivery in eight to twelve weeks.|J’ai commandé le chronomètre pour le chargement. Livraison sous huit à douze semaines.|Ho ordinato il cronometro per i tempi di caricamento. Consegna tra otto e dodici settimane.|He pedido un cronómetro para medir la carga. Tarda de ocho a doce semanas en llegar.|読み込み時間を測るストップウォッチを発注しました。納期は八〜十二週間です。|测加载时间的秒表已经订了。八到十二周到货。
Neulich haben alle denselben Fehler gemacht. Die EDV hat ihn zum Lernziel erklärt.|Everyone made the same mistake last week. Computing made it a learning objective.|L’autre jour, tout le monde a fait la même erreur. L’informatique en a fait un objectif pédagogique.|L’altro giorno tutti hanno fatto lo stesso errore. L’informatica l’ha promosso a obiettivo didattico.|El otro día todos cometieron el mismo error. Informática lo ha convertido en objetivo didáctico.|先日は全員が同じ間違いをしました。電算室がそれを学習目標にしてしまいました。|上回所有人都犯了同一个错。电脑部决定把它列为学习目标。
Die erste Kleinanzeige kam vom Verleger. »Suche unabhängige Redaktion. Weisungsgebunden.«|The publisher placed the first classified. “Independent editor wanted. Must follow orders.”|Première annonce de l’éditeur. « Cherche rédaction indépendante sachant obéir. »|Primo annuncio dell’editore. «Cercasi redazione indipendente. Obbedienza richiesta.»|El editor puso el primer anuncio. «Se busca redacción independiente. Imprescindible obedecer».|最初の三行広告は発行人から。「独立した編集部を求む。指示厳守」|第一条分类广告是社长登的。“诚聘独立编辑。须服从指挥。”
Die Zeitung tauscht Anzeigen. Das Finanzamt fragt schon, wo wir die anderen Spiele verbucht haben.|The paper swaps ads. The tax office wants to know where we booked the other games.|Le journal échange des annonces. Le fisc demande déjà où nous avons comptabilisé les autres jeux.|Il giornale scambia annunci. Il fisco chiede già dove abbiamo contabilizzato gli altri giochi.|El periódico intercambia anuncios. Hacienda ya pregunta dónde hemos contabilizado los otros juegos.|新聞で広告を交換しています。税務署から、ほかのゲームはどの勘定科目かと聞かれました。|报社拿广告换广告。税务局已经在问，其他游戏记在哪个科目下了。
`)

const [privacyResume,privacyReload,privacyManage,privacyOmitted]=registerLocale(`
Da wären wir wieder, Chef. Ihre Fabrik hat auf Sie gewartet. Die Anträge leider auch.|Welcome back, boss. Your factory has been waiting for you. So have the forms, I’m afraid.|Vous revoilà, patron. L’usine vous attendait. Les formulaires aussi, hélas.|Bentornato, capo. La fabbrica la aspettava. Purtroppo anche i moduli.|Ya está de vuelta, jefe. La fábrica lo esperaba. Los formularios también, por desgracia.|お帰りなさい、社長。工場がお待ちでした。あいにく、書類の山もです。|老板，您回来了。工厂一直等着您。可惜，这些申请表也是。
Ihre Fabrik ist wieder da, Chef. Die Hauspost hat den Neustart ebenfalls überlebt.|Your factory is back, boss. The internal mail survived the restart, too.|Votre usine est de retour, patron. Le courrier interne a lui aussi survécu au redémarrage.|La fabbrica è di nuovo qui, capo. Anche la posta interna è sopravvissuta al riavvio.|Su fábrica ya está de vuelta, jefe. El correo interno también ha sobrevivido al reinicio.|工場は元どおりです、社長。社内便も再起動を生き延びました。|老板，工厂已经恢复了。内部邮件也熬过了这次重启。
Die Mappe ist wieder offen, Chef. Die Anträge haben ihren Platz behalten.|The folder is open again, boss. The forms are right where you left them.|Le dossier est rouvert, patron. Les formulaires sont toujours à leur place.|Il fascicolo è di nuovo aperto, capo. I moduli sono rimasti al loro posto.|La carpeta vuelve a estar abierta, jefe. Los formularios siguen en su sitio.|社長、ファイルを開き直しました。申請書は前と同じ所です。|老板，文件夹打开了。申请表都还在原来的位置。
Aye, aye, Chef. Die durchgestrichenen Anträge habe ich zur Kenntnis genommen. Für die bleibt der Stempel in der Schublade.|Aye aye, boss. I’ve noted the applications you crossed out. For those, the stamp stays in the drawer.|Bien reçu, patron. J’ai pris note des demandes barrées. Pour celles-ci, le tampon reste dans le tiroir.|Agli ordini, capo. Ho preso nota delle richieste barrate. Per quelle il timbro resta nel cassetto.|A sus órdenes, jefe. He tomado nota de las solicitudes tachadas. Para esas, el sello se queda en el cajón.|承知しました、社長。取り消し線のある申請は確認しました。その分の承認印は引き出しにしまっておきます。|收到，老板。划掉的申请我都记下了。这几份的章就留在抽屉里。
`)

const privacyRequests=registerLocale(`
Die EDV möchte Seitenaufrufe und Ladezeiten nach Land, Gerät und Browser vergleichen.|Computing wants to compare visits and load times by country, device and browser.|L’informatique veut comparer les visites et les temps de chargement par pays, appareil et navigateur.|L’informatica vorrebbe confrontare visite e tempi di caricamento per paese, dispositivo e browser.|Informática quiere comparar visitas y tiempos de carga por país, dispositivo y navegador.|電算室が国、端末、ブラウザー別に閲覧数と読み込み時間を比べたいそうです。|电脑部想按国家或地区、设备和浏览器比较访问量与加载时间。
Ab acht Stunden zählt das Laden als Schicht.|After eight hours, loading counts as a shift.|Au bout de huit heures, le chargement compte pour une journée de travail.|Dopo otto ore il caricamento vale un turno di lavoro.|A partir de ocho horas, la carga cuenta como turno de trabajo.|読み込みも八時間を超えれば一日分の勤務です。|加载满八小时，算上了一个班。
Die Entwickler möchten an Stichproben zu Spielzeit, Kapiteln und Zielen sehen, wo es hakt.|The developers want to sample play time, chapters and goals reached to spot where players get stuck.|Les développeurs veulent repérer les difficultés à partir d’un échantillon de temps de jeu, de chapitres et d’objectifs atteints.|Gli sviluppatori vorrebbero capire dove ci si blocca esaminando a campione tempi di gioco, capitoli e obiettivi raggiunti.|Desarrollo quiere detectar atascos con una muestra del tiempo de juego, capítulos y objetivos alcanzados.|開発部がプレイ時間や到達した章、達成した目標を一部集計して、つまずきやすい所を調べたいそうです。|开发部想抽样分析游戏时长、章节和已完成的目标，看看玩家在哪里卡住了。
Steht ein Werk, rufen wir den Meister. Stehen alle, den Programmierer.|One factory stops, we call the foreman. They all stop, we call the programmer.|Une usine à l’arrêt, on appelle le contremaître. Toutes à l’arrêt, le programmeur.|Se si ferma una fabbrica chiamiamo il caporeparto. Se si fermano tutte, il programmatore.|Si para una fábrica, llamamos al encargado. Si paran todas, al programador.|一工場が止まれば現場監督。全部止まればプログラマーを呼びます。|一家厂停工，找车间主任。全都停工，找程序员。
Darf die Anzeigenabteilung Werbung passend zu deinen Interessen zeigen und die Aufrufe zählen?|The ad desk asks to show ads based on your interests and count views.|La régie souhaite afficher des annonces adaptées à vos centres d’intérêt et compter les affichages.|La pubblicità chiede di mostrare annunci legati ai tuoi interessi e contare le visualizzazioni.|Publicidad pide mostrar anuncios según tus intereses y contar las visualizaciones.|広告部から、興味に合わせた広告を表示して回数を数えたいとの申請です。|广告部申请按你的兴趣展示广告并统计展示次数。
Unter „Verwendungszweck“ steht „Gehälter der Anzeigenabteilung“.|Under “Purpose” they’ve written “Ad desk salaries”.|À la rubrique « Motif », elle a écrit « Salaires de la régie ».|Alla voce «Finalità» si legge «Stipendi dell’ufficio pubblicità».|En «Finalidad» pone «Sueldos de Publicidad».|「用途」の欄には「広告部の給料」とあります。|“用途”一栏填着“广告部的工资”。
Wenn die Anzeigenabteilung Platz übrig hat, darf sie dann andere Indie-Spiele empfehlen und Aufrufe zählen?|If there’s room left in the ad section, may we recommend other indie games and count views?|S’il reste de la place dans les annonces, pouvons-nous recommander d’autres jeux indépendants et compter les affichages ?|Se resta spazio tra gli annunci, possiamo consigliare altri giochi indie e contare le visualizzazioni?|Si queda espacio en los anuncios, ¿podemos recomendar otros juegos independientes y contar las visualizaciones?|広告欄に空きがあれば、ほかのインディーゲームを紹介し、表示回数を数えてもよろしいですか？|如果广告栏有空位，可以推荐其他独立游戏并统计展示次数吗？
`)

// Only the hosted edition can report a newspaper ad request.
registerLocale(`
Zeitungswerbung|Newspaper ads|Publicité du journal|Pubblicità sul giornale|Publicidad del periódico|新聞広告|报纸广告
SDK konnte nicht geladen werden|SDK failed to load|Chargement du SDK impossible|Impossibile caricare l’SDK|No se pudo cargar el SDK|SDK を読み込めませんでした|无法加载 SDK
Keine Empfehlung verfügbar|No recommendation available|Aucune recommandation disponible|Nessun suggerimento disponibile|No hay recomendaciones disponibles|おすすめなし|暂无推荐
Zeitlimit für Gebote erreicht|Bid timeout|Délai d’enchère dépassé|Tempo per le offerte scaduto|Tiempo de puja agotado|入札時間切れ|竞价超时
Verbindungsfehler|Connection error|Erreur de connexion|Errore di connessione|Error de conexión|接続エラー|连接错误
Prebid hat das Gebot verworfen|Prebid rejected the bid|Prebid a rejeté l’enchère|Prebid ha rifiutato l’offerta|Prebid rechazó la puja|Prebid が入札を却下|Prebid 已拒绝出价
Keine Gebotsanfrage gestartet|No bid request sent|Aucune demande d’enchère envoyée|Nessuna richiesta di offerta inviata|No se envió ninguna solicitud de puja|入札リクエスト未送信|未发送竞价请求
Kein Gebot|No bid|Aucune enchère|Nessuna offerta|Sin puja|入札なし|无人出价
Anfrage läuft|Request in progress|Demande en cours|Richiesta in corso|Solicitud en curso|リクエスト中|正在请求
Ladezeit überschritten|Loading timed out|Délai de chargement dépassé|Tempo di caricamento scaduto|Tiempo de carga agotado|読み込み時間切れ|加载超时
Gebotsanfrage fehlgeschlagen|Bid request failed|Échec de la demande d’enchère|Richiesta di offerta non riuscita|Falló la solicitud de puja|入札リクエスト失敗|竞价请求失败
Prebid konnte nicht geladen werden|Prebid failed to load|Impossible de charger Prebid|Impossibile caricare Prebid|No se pudo cargar Prebid|Prebid を読み込めませんでした|无法加载 Prebid
Anzeigenplatz nicht mehr sichtbar|Ad slot no longer visible|Emplacement publicitaire hors champ|Spazio pubblicitario non più visibile|El espacio publicitario ya no está visible|広告枠が表示範囲外|广告位已不可见
Kein Gebot im passenden Format|No bid in a matching format|Aucune enchère au bon format|Nessuna offerta nel formato adatto|Sin pujas en el formato adecuado|適合する形式の入札なし|没有格式匹配的出价
Darstellung fehlgeschlagen|Display failed|Échec de l’affichage|Visualizzazione non riuscita|Error de visualización|表示に失敗|显示失败
Banner eingeblendet|Banner displayed|Bannière affichée|Banner visualizzato|Anuncio mostrado|バナー表示済み|已显示横幅
Banner aus Archiv|Archived banner|Bannière archivée|Banner dall’archivio|Anuncio del archivo|保存済みバナー|来自存档的横幅
Eigenanzeige|House ad|Annonce maison|Annuncio interno|Anuncio propio|自社広告|自家广告
Anfrage abgebrochen|Request cancelled|Demande annulée|Richiesta annullata|Solicitud cancelada|リクエスト中止|请求已取消
`)

registerDialogHelp(`
privacySettings|Webstatistik, Spielstatistik und Werbung getrennt erlauben oder widerrufen.|Allow or withdraw website statistics, game statistics and ads separately.|Accepter ou retirer séparément les statistiques web, les statistiques du jeu et la publicité.|Consenti o revoca separatamente statistiche del sito, del gioco e pubblicità.|Autoriza o revoca por separado las estadísticas web, las del juego y los anuncios.|ウェブ統計、ゲーム統計、広告の設定を個別に変更または撤回します。|分别允许网站统计、游戏统计和广告或撤回同意。
`)
