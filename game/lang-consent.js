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
Auswahl übernehmen|Keep selection|Reprendre la sélection|Mantieni la selezione|Conservar selección|選択を反映|保留所选项
Auswahl akzeptieren|Accept selection|Accepter la sélection|Accetta la selezione|Aceptar selección|選択した項目に同意|接受所选项
Alle akzeptieren|Accept all|Tout accepter|Accetta tutto|Aceptar todo|すべてに同意|全部接受
Ausgelassen|Omitted|Non sélectionné|Escluso|Excluido|選択なし|未选择
Datenschutz bei {Anbieter}|Privacy at {Anbieter}|Confidentialité chez {Anbieter}|Privacy di {Anbieter}|Privacidad de {Anbieter}|{Anbieter}のプライバシーポリシー|{Anbieter}的隐私声明
Außerhalb des IAB TCF|Outside the IAB TCF|En dehors de l’IAB TCF|Al di fuori dello IAB TCF|Fuera del IAB TCF|IAB TCF 対象外|不属于 IAB TCF
„Alle akzeptieren“ gilt für alle drei Zwecke.|“Accept all” applies to all three purposes.|« Tout accepter » s’applique aux trois finalités.|«Accetta tutto» vale per tutte e tre le finalità.|«Aceptar todo» se aplica a los tres fines.|「すべてに同意」は3つすべての目的に適用されます。|“全部接受”适用于全部三项用途。
„Auswahl akzeptieren“ bestätigt deine Auswahl.|“Accept selection” confirms your choices.|« Accepter la sélection » confirme vos choix.|«Accetta la selezione» conferma le tue scelte.|«Aceptar selección» confirma tus opciones.|「選択した項目に同意」で選択を確定します。|“接受所选项”将确认你的选择。
Ein|On|Oui|Sì|Sí|オン|开
Aus|Off|Non|No|No|オフ|关
Webstatistik, Spielstatistik und Anzeigen in der Zeitung kannst du einzeln ein- oder ausschalten.|You can turn website statistics, game statistics and newspaper ads on or off separately.|Vous pouvez activer ou désactiver séparément les statistiques web, les statistiques de jeu et les annonces du journal.|Puoi attivare o disattivare separatamente statistiche web, statistiche di gioco e annunci sul giornale.|Puedes activar o desactivar por separado las estadísticas web, las del juego y los anuncios del periódico.|ウェブ統計、ゲーム統計、新聞広告は個別に設定できます。|你可以分别开启或关闭网站统计、游戏统计和报纸广告。
`)

// A reaction is about the department, never an opinion on the player's choice.
const [privacyIntro,privacyOptions,...privacyReplies]=registerLocale(`
Hilde Band, Chef. Ich kümmere mich um Ihren Papierkram. Dem Stapel nach sehen wir uns noch öfter. Die Rechtsabteilung hat alles geprüft. Schauen Sie noch mal drüber?|Hilde Band, boss. I handle your paperwork. Judging by this pile, you’ll see plenty of me. Legal has checked everything. Care to give it one last look?|Hilde Band, patron. Je m’occupe de vos papiers. À en juger par la pile, on se reverra souvent. Le service juridique a tout vérifié. Un dernier coup d’œil ?|Hilde Band, capo. Mi occupo delle sue scartoffie. A giudicare dalla pila, ci vedremo spesso. L’ufficio legale ha controllato tutto. Dà un’ultima occhiata?|Hilde Band, jefe. Me encargo de su papeleo. A juzgar por la pila, nos veremos a menudo. Legal ya lo ha revisado todo. ¿Le echa un último vistazo?|社長、書類担当のヒルデ・バントです。この山を見ると、これから何度もお会いしそうですね。法務部の確認は済んでいます。最後に目を通していただけますか？|老板，我是希尔德·班德，替您打理文书。看这摞文件，咱们以后得常见面了。法务部已经审过，您再过目一下？
Hier sind die Einzelanträge. Ich habe sie schon gelocht. Das ist bei uns die erste Stufe der Digitalisierung.|Here are the individual forms. I’ve punched the holes. That’s phase one of going paperless.|Voici les trois formulaires. J’ai déjà fait les trous. Chez nous, c’est la première étape de la numérisation.|Ecco i singoli moduli. Ho già fatto i buchi. Da noi è la prima fase della digitalizzazione.|Aquí tiene las solicitudes por separado. Ya las he perforado. Es la primera fase de nuestra digitalización.|個別の申請書です。もう穴を開けておきました。当社のデジタル化はまずそこからです。|申请都分开了，孔也打好了。这是咱们数字化的第一步。
Die Stoppuhr für die Ladezeiten ist bestellt. Lieferzeit acht bis zwölf Wochen.|I ordered a stopwatch to time loading. Delivery in eight to twelve weeks.|J’ai commandé le chronomètre pour le chargement. Livraison sous huit à douze semaines.|Ho ordinato il cronometro per i tempi di caricamento. Consegna tra otto e dodici settimane.|He pedido un cronómetro para medir la carga. Tarda de ocho a doce semanas en llegar.|読み込み時間を測るストップウォッチを発注しました。納期は八〜十二週間です。|测加载时间的秒表已经订了。八到十二周到货。
Neulich haben alle denselben Fehler gemacht. Die EDV hat ihn zum Lernziel erklärt.|Everyone made the same mistake last week. Computing made it a learning objective.|L’autre jour, tout le monde a fait la même erreur. L’informatique en a fait un objectif pédagogique.|L’altro giorno tutti hanno fatto lo stesso errore. L’informatica l’ha promosso a obiettivo didattico.|El otro día todos cometieron el mismo error. Informática lo ha convertido en objetivo didáctico.|先日は全員が同じ間違いをしました。電算室がそれを学習目標にしてしまいました。|上回所有人都犯了同一个错。电脑部决定把它列为学习目标。
Die erste Kleinanzeige kam vom Verleger. »Suche unabhängige Redaktion. Weisungsgebunden.«|The publisher placed the first classified. “Independent editor wanted. Must follow orders.”|Première annonce de l’éditeur. « Cherche rédaction indépendante sachant obéir. »|Primo annuncio dell’editore. «Cercasi redazione indipendente. Obbedienza richiesta.»|El editor puso el primer anuncio. «Se busca redacción independiente. Imprescindible obedecer».|最初の三行広告は発行人から。「独立した編集部を求む。指示厳守」|第一条分类广告是社长登的。“诚聘独立编辑。须服从指挥。”
`)

const privacyRequests=registerLocale(`
Die EDV möchte Seitenaufrufe und Ladezeiten nach Land, Gerät und Browser vergleichen.|Computing wants to compare visits and load times by country, device and browser.|L’informatique veut comparer les visites et les temps de chargement par pays, appareil et navigateur.|L’informatica vorrebbe confrontare visite e tempi di caricamento per paese, dispositivo e browser.|Informática quiere comparar visitas y tiempos de carga por país, dispositivo y navegador.|電算室が国、端末、ブラウザー別に閲覧数と読み込み時間を比べたいそうです。|电脑部想按国家或地区、设备和浏览器比较访问量与加载时间。
Ab acht Stunden zählt das Laden als Schicht.|After eight hours, loading counts as a shift.|Au bout de huit heures, le chargement compte pour une journée de travail.|Dopo otto ore il caricamento vale un turno di lavoro.|A partir de ocho horas, la carga cuenta como turno de trabajo.|読み込みも八時間を超えれば一日分の勤務です。|加载满八小时，算上了一个班。
Die Entwickler möchten an Stichproben zu Spielzeit, Kapiteln und Zielen sehen, wo es hakt.|The developers want to sample play time, chapters and goals reached to spot where players get stuck.|Les développeurs veulent repérer les difficultés à partir d’un échantillon de temps de jeu, de chapitres et d’objectifs atteints.|Gli sviluppatori vorrebbero capire dove ci si blocca esaminando a campione tempi di gioco, capitoli e obiettivi raggiunti.|Desarrollo quiere detectar atascos con una muestra del tiempo de juego, capítulos y objetivos alcanzados.|開発部がプレイ時間や到達した章、達成した目標を一部集計して、つまずきやすい所を調べたいそうです。|开发部想抽样分析游戏时长、章节和已完成的目标，看看玩家在哪里卡住了。
Steht ein Werk, rufen wir den Meister. Stehen alle, den Programmierer.|One factory stops, we call the foreman. They all stop, we call the programmer.|Une usine à l’arrêt, on appelle le contremaître. Toutes à l’arrêt, le programmeur.|Se si ferma una fabbrica chiamiamo il caporeparto. Se si fermano tutte, il programmatore.|Si para una fábrica, llamamos al encargado. Si paran todas, al programador.|一工場が止まれば現場監督。全部止まればプログラマーを呼びます。|一家厂停工，找车间主任。全都停工，找程序员。
Darf die Anzeigenabteilung Werbung passend zu deinen Interessen zeigen und die Aufrufe zählen?|The ad desk asks to show ads based on your interests and count views.|La régie souhaite afficher des annonces adaptées à vos centres d’intérêt et compter les affichages.|La pubblicità chiede di mostrare annunci legati ai tuoi interessi e contare le visualizzazioni.|Publicidad pide mostrar anuncios según tus intereses y contar las visualizaciones.|広告部から、興味に合わせた広告を表示して回数を数えたいとの申請です。|广告部申请按你的兴趣展示广告并统计展示次数。
Unter „Verwendungszweck“ steht „Gehälter der Anzeigenabteilung“.|Under “Purpose” they’ve written “Ad desk salaries”.|À la rubrique « Motif », elle a écrit « Salaires de la régie ».|Alla voce «Finalità» si legge «Stipendi dell’ufficio pubblicità».|En «Finalidad» pone «Sueldos de Publicidad».|「用途」の欄には「広告部の給料」とあります。|“用途”一栏填着“广告部的工资”。
`)

registerDialogHelp(`
privacySettings|Webstatistik, Spielstatistik und Werbung getrennt erlauben oder widerrufen.|Allow or withdraw website statistics, game statistics and ads separately.|Accepter ou retirer séparément les statistiques web, les statistiques du jeu et la publicité.|Consenti o revoca separatamente statistiche del sito, del gioco e pubblicità.|Autoriza o revoca por separado las estadísticas web, las del juego y los anuncios.|ウェブ統計、ゲーム統計、広告の設定を個別に変更または撤回します。|分别允许网站统计、游戏统计和广告或撤回同意。
`)
