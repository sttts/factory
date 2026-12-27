'use strict'

// Main controls, accessibility labels and the production catalogue.
registerLocale(`
Automatische Sprachwahl|Browser language|Langue du navigateur|Lingua del browser|Idioma del navegador|ブラウザーの言語|浏览器语言
Sprache|Language|Langue|Lingua|Idioma|言語|语言
Ein|On|Oui|Sì|Sí|オン|开
Aus|Off|Non|No|No|オフ|关
Umgebung|Surroundings|Environs|Dintorni|Entorno|周辺|周边
Bauen|Build|Construire|Costruisci|Construir|建設|建造
Mitarbeiter|Employees|Personnel de l’atelier|Dipendenti|Empleados|従業員|员工
Belegschaft|Staff|Personnel|Personale|Personal|従業員|员工
Auftrag|Order|Commande|Ordine|Pedido|受注|订单
Markt|Market|Marché|Mercato|Mercado|市場|市场
Bank|Bank|Banque|Banca|Banco|銀行|银行
Forschung|Research|Recherche|Ricerca|Investigación|研究|研究
Zeitung|News|Journal|Giornale|Prensa|新聞|报纸
Wann läuft die Schicht?|When does the shift run?|Quand l’usine tourne-t-elle ?|Quando è attivo il turno?|¿Cuándo sigue el turno?|シフトをいつ進める？|何时继续生产？
Nur bei Fokus|Only while focused|Fenêtre active uniquement|Solo con la finestra attiva|Solo con la ventana activa|操作中のみ|仅在游戏获得焦点时
Pause, sobald du das Fenster oder den Tab wechselst.|Pause as soon as you switch windows or tabs.|Le jeu se met en pause dès que tu changes de fenêtre ou d’onglet.|Il gioco si ferma se cambi finestra o scheda.|El juego se pausa si cambias de ventana o pestaña.|ウィンドウやタブを切り替えると一時停止します。|切换窗口或标签页时暂停。
Solange der Tab sichtbar ist|While the tab is visible|Tant que l’onglet est visible|Finché la scheda è visibile|Mientras la pestaña esté visible|タブが表示されている間|只要标签页可见
Die Schicht läuft weiter, wenn du in einem anderen Fenster arbeitest.|The shift continues while you work in another window.|L’usine continue de tourner si tu travailles dans une autre fenêtre.|Il turno continua mentre lavori in un’altra finestra.|El turno continúa mientras trabajas en otra ventana.|別のウィンドウで作業してもシフトは進みます。|在其他窗口工作时，工厂仍会继续生产。
Auch im Hintergrund|Even in the background|Même en arrière-plan|Anche in background|Incluso en segundo plano|バックグラウンドでも|在后台也继续
Auch beim Tabwechsel läuft die Schicht weiter. Der Browser kann sie drosseln.|Keep running when you switch tabs. The browser may slow the game down.|L’usine tourne même si tu changes d’onglet. Le navigateur peut ralentir le jeu.|Il turno continua se cambi scheda. Il browser può rallentare il gioco.|El turno sigue si cambias de pestaña. El navegador puede ralentizar el juego.|別のタブに移ってもシフトは進みます。ブラウザーの制限で遅くなることがあります。|切换标签页后仍继续生产。浏览器可能会限制游戏速度。
Pause gilt immer. Öffnest du dieselbe Firma in einem anderen Tab, übernimmt der aktive Tab.|Pause always wins. If the same company is open twice, the focused tab takes over.|La pause reste prioritaire. Si la même entreprise est ouverte deux fois, l’onglet actif prend la main.|La pausa ha sempre la precedenza. Se apri la stessa impresa due volte, comanda la scheda attiva.|La pausa tiene prioridad. Si abres la misma empresa dos veces, la pestaña activa toma el control.|手動の一時停止が優先されます。同じ会社を複数のタブで開くと、操作中のタブに引き継がれます。|手动暂停始终优先。同一家公司在多个标签页打开时，由当前操作的标签页接管。
Gedrückt halten oder ▼ wählen, um Tempo und Hintergrundbetrieb einzustellen.|Hold or select ▼ to set speed and background play.|Maintiens le bouton ou choisis ▼ pour régler la vitesse et le jeu en arrière-plan.|Tieni premuto o scegli ▼ per regolare velocità e gioco in background.|Mantén pulsado o elige ▼ para ajustar la velocidad y el juego en segundo plano.|長押しまたは▼で速度とバックグラウンド動作を設定します。|长按或选择 ▼ 设置速度和后台运行方式。
Wiedergabe|Playback|Lecture|Riproduzione|Reproducción|再生|播放
Wiedergabeeinstellungen|Playback settings|Réglages de lecture|Impostazioni di riproduzione|Ajustes de reproducción|再生設定|播放设置
Spieltempo|Game speed|Vitesse du jeu|Velocità di gioco|Velocidad del juego|ゲーム速度|游戏速度
Zeitsteuerung|Time controls|Vitesse du jeu|Velocità di gioco|Velocidad del juego|時間の操作|时间控制
Pause|Pause|Pause|Pausa|Pausa|一時停止|暂停
Pause (Leertaste)|Pause (Space)|Pause (espace)|Pausa (spazio)|Pausa (espacio)|一時停止（スペース）|暂停（空格键）
Normaltempo|Normal speed|Vitesse normale|Velocità normale|Velocidad normal|通常速度|正常速度
Doppeltes Tempo|Double speed|Vitesse double|Velocità doppia|Velocidad doble|2倍速|二倍速
Vierfaches Tempo|Quadruple speed|Vitesse quadruple|Velocità quadrupla|Velocidad cuádruple|4倍速|四倍速
Schicht|Shift|Service|Turno|Turno|シフト|班次
Cashflow|Cash flow|Flux net|Flusso netto|Flujo neto|資金収支|现金流
Letzte 30 Tage|Last 30 days|30 derniers jours|Ultimi 30 giorni|Últimos 30 días|直近30日間|最近30天
Vorherige 30 Tage|Previous 30 days|30 jours précédents|30 giorni precedenti|30 días anteriores|その前の30日間|此前30天
Ohne Kreditauszahlungen|Excludes new loans|Hors emprunts reçus|Esclusi i prestiti ricevuti|Sin préstamos recibidos|借入金の入金を除く|不含新增贷款
Mit Kreditauszahlungen|Including new loans|Emprunts reçus compris|Inclusi i prestiti ricevuti|Con préstamos recibidos|借入金の入金を含む|含新增贷款
Monatsverlauf|Monthly trend|Évolution mensuelle|Andamento mensile|Evolución mensual|月ごとの推移|月度趋势
Tag {0}|Day {0}|Jour {0}|Giorno {0}|Día {0}|{0}日目|第{0}天
Seit Beginn der Aufzeichnung|Since tracking began|Depuis le début du relevé|Dall’inizio del registro|Desde el inicio del registro|記録開始から|自记录开始
Alle Ein- und Auszahlungen einschließlich Investitionen und Krediten.|All cash received and paid, including investments and loans.|Toutes les entrées et sorties, investissements et emprunts compris.|Tutti gli incassi e i pagamenti, inclusi investimenti e prestiti.|Todos los cobros y pagos, incluidas las inversiones y los préstamos.|投資と借入を含むすべての入出金。|包含投资和贷款在内的全部现金收支。
Werk Blechstadt|Blechstadt works|Usine de Blechstadt|Fabbrica di Blechstadt|Fábrica de Blechstadt|ブレヒシュタット工場|布莱希施塔特工厂
Bauleiste|Building tools|Barre de construction|Strumenti di costruzione|Herramientas de construcción|建設ツール|建造工具栏
Vergrößern|Zoom in|Zoom avant|Ingrandisci|Acercar|拡大|放大
Zum Bauen antippen|Tap to build|Toucher pour construire|Tocca per costruire|Toca para construir|タップで建設|轻触建造
Drehen|Rotate|Tourner|Ruota|Girar|回転|旋转
Zum Werk|Center on factory|Centrer sur l’usine|Centra sulla fabbrica|Centrar en la fábrica|工場に戻る|回到工厂
Verkleinern|Zoom out|Zoom arrière|Riduci|Alejar|縮小|缩小
Ton aus|Sound off|Son coupé|Audio spento|Sin sonido|サウンド オフ|声音关
Ton an|Sound on|Son activé|Audio acceso|Con sonido|サウンド オン|声音开
Gesamtlautstärke|Master volume|Volume général|Volume generale|Volumen general|全体音量|主音量
Ziehen oder gedrückt halten, um die Lautstärke einzustellen.|Drag or hold to adjust the volume.|Fais glisser ou maintiens pour régler le volume.|Trascina o tieni premuto per regolare il volume.|Arrastra o mantén pulsado para ajustar el volumen.|ドラッグまたは長押しで音量を調整します。|拖动或长按可调节音量。
Hilfe|Help|Aide|Aiuto|Ayuda|ヘルプ|帮助
Schließen|Close|Fermer|Chiudi|Cerrar|閉じる|关闭
Neue Schicht|New shift|Nouveau service|Nuovo turno|Nuevo turno|新しいシフト|新班次
Auftrag erfüllt|Order complete|Commande livrée|Ordine evaso|Pedido completado|納品完了|订单已完成
Dieser Browser unterstützt keine Tonausgabe.|This browser cannot play audio.|Ce navigateur ne gère pas le son.|Questo browser non supporta l’audio.|Este navegador no admite audio.|このブラウザーでは音声を再生できません。|此浏览器不支持音频播放。
Blechdosen|Tin cans|Boîtes en fer|Barattoli|Latas|ブリキ缶|马口铁罐
Weißblech|Tinplate|Fer-blanc|Banda stagnata|Hojalata|ブリキ板|马口铁
Werkzeugkästen|Toolboxes|Boîtes à outils|Cassette degli attrezzi|Cajas de herramientas|工具箱|工具箱
Stahlblech|Sheet steel|Tôle d’acier|Lamiera d’acciaio|Chapa de acero|鋼板|钢板
Schmuckdosen|Decorative tins|Boîtes décorées|Scatole decorate|Latas decoradas|飾り缶|彩印铁盒
Lackblech|Coated sheet|Tôle laquée|Lamiera verniciata|Chapa lacada|塗装鋼板|涂漆钢板
Isolierkannen|Vacuum flasks|Bouteilles isothermes|Thermos|Termos|魔法瓶|保温壶
Kunststoff|Plastic|Plastique|Plastica|Plástico|プラスチック|塑料
Tischventilatoren|Desk fans|Ventilateurs de table|Ventilatori da tavolo|Ventiladores de mesa|卓上扇風機|台扇
Kleinmotoren|Small motors|Petits moteurs|Piccoli motori|Motores pequeños|小型モーター|小型电机
Radiowecker|Clock radios|Radios-réveils|Radiosveglie|Radiodespertadores|時計付きラジオ|收音闹钟
Bauelemente|Electronic parts|Composants|Componenti|Componentes|電子部品|电子元件
Messgeräte|Meters|Instruments de mesure|Strumenti di misura|Medidores|計測器|测量仪器
Sensoren|Sensors|Capteurs|Sensori|Sensores|センサー|传感器
Energiemessgeräte|Energy meters|Compteurs d’énergie|Contatori di energia|Medidores de energía|電力量計|电能表
Messmodule|Meter modules|Modules de mesure|Moduli di misura|Módulos de medida|計測モジュール|测量模块
Recyclingmodule|Recycling modules|Modules de recyclage|Moduli di riciclo|Módulos de reciclaje|再資源化ユニット|回收模块
Altgeräte|Old appliances|Appareils usagés|Apparecchi usati|Aparatos usados|廃家電|废旧电器
Blech pressen|Sheet pressing|Emboutissage|Stampaggio|Prensado|板金プレス|板材冲压
Biegen und Fügen|Bending & joining|Pliage et assemblage|Piegatura e giunzione|Doblado y unión|曲げ・接合|折弯与接合
Mehrfarblack|Color printing|Laque polychrome|Vernice multicolore|Pintura multicolor|多色塗装|多色涂装
Kunststofftechnik|Plastics|Plasturgie|Materie plastiche|Tecnología del plástico|樹脂加工|塑料加工
Elektromontage|Electrical assembly|Montage électrique|Montaggio elettrico|Montaje eléctrico|電気組立|电气装配
Elektronik|Electronics|Électronique|Elettronica|Electrónica|電子工学|电子技术
Präzisionstechnik|Precision engineering|Mécanique de précision|Meccanica di precisione|Ingeniería de precisión|精密工学|精密工程
Vernetzte Sensoren|Networked sensors|Capteurs en réseau|Sensori in rete|Sensores en red|センサーネットワーク|传感器网络
Materialrückgewinnung|Material recovery|Récupération|Recupero materiali|Recuperación|資源回収|材料回收
Keksfabrik Krümel|Krümel Biscuits|Biscuiterie Krümel|Biscottificio Krümel|Galletas Krümel|クリューメル製菓|克吕梅尔饼干厂
Kaufhaus Funk|Funk Department Store|Grands magasins Funk|Grandi magazzini Funk|Almacenes Funk|フンク百貨店|丰克百货
Vereinigte Handelskontore|United Trading Co.|Comptoirs réunis|Empori Riuniti|Comercial Unida|連合商事|联合商贸
Versandhaus Fix|Fix Mail Order|Vente par correspondance Fix|Vendite per corrispondenza Fix|Venta por correo Fix|フィックス通販|菲克斯邮购
Blechstädter Großmarkt|Blechstadt Wholesale|Marché de gros de Blechstadt|Mercato all’ingrosso di Blechstadt|Mayoristas de Blechstadt|ブレヒシュタット卸売市場|布莱希施塔特批发市场
Kaufhaus Soll & Haben|Debit & Credit Stores|Magasins Doit & Avoir|Magazzini Dare & Avere|Almacenes Debe y Haber|貸借百貨店|借贷百货
Handel Klein & Menge|Small & Bulk Trading|Négoce Petit & Gros|Commercio Poco & Tanto|Comercial Poco y Mucho|小口大口商会|小量大宗商行
Versandhaus Eil & Weile|Haste & Wait Mail Order|Expéditions Vite & Tard|Spedizioni Presto & Poi|Envíos Prisa y Pausa|急がば便|慢慢加急邮购
Großmarkt Winzig|Little’s Wholesale|Grossiste Petit|Ingrosso Piccini|Mayorista Menudo|小粒卸売市場|小小批发城
Meyer & Söhne|Meyer & Sons|Meyer et fils|Meyer e figli|Meyer e Hijos|マイヤー親子商会|迈耶父子公司
Westwerke|West Works|Usines de l’Ouest|Officine Ovest|Fábricas del Oeste|西部工業|西部工业
Nordhandel|Northern Trading|Comptoir du Nord|Commercio Nord|Comercial del Norte|北方商事|北方贸易
`)

// Occupations, traits and day-to-day events.
registerLocale(`
Fertigung|Production|Production|Produzione|Producción|製造|生产
Verpackung|Packing|Emballage|Imballaggio|Embalaje|梱包|包装
Transport|Transport|Transport|Trasporto|Transporte|運搬|运输
Instandhaltung|Maintenance|Maintenance|Manutenzione|Mantenimiento|保全|维修
Lager|Warehouse|Entrepôt|Magazzino|Almacén|倉庫|仓库
Anlieferung|Receiving|Réception|Ricevimento|Recepción|入荷|收货
Versand|Shipping|Expédition|Spedizioni|Envíos|出荷|发货
Einrichterin|Machine setter|Régleuse|Attrezzista|Preparadora|段取り担当|调机员
Maschinist|Machine operator|Conducteur de machine|Macchinista|Maquinista|機械工|机工
Staplerin|Forklift driver|Cariste|Carrellista|Carretillera|フォークリフト担当|叉车司机
Geschickt|Dexterous|Habile|Abile|Hábil|器用|手巧
Gesprächig|Chatty|Bavard|Chiacchierone|Hablador|おしゃべり|健谈
Raucher|Smoker|Fumeur|Fumatore|Fumador|喫煙者|吸烟者
Gewissenhaft|Meticulous|Méticuleux|Scrupoloso|Meticuloso|几帳面|认真
Schnell|Fast|Rapide|Veloce|Rápido|俊敏|敏捷
Hof|Yard|Cour|Cortile|Patio|中庭|厂院
Verbot|Ban|Interdit|Vietato|Prohibido|全面禁煙|禁止
{0} akzeptiert den niedrigeren Lohn.|{0} accepted the lower wage.|{0} accepte le salaire réduit.|{0} accetta la paga ridotta.|{0} acepta el sueldo más bajo.|{0}は低い賃金で了承しました。|{0} 接受了较低的工资。
{0} hat das Gegenangebot abgelehnt und die Bewerbung zurückgezogen.|{0} turned down the counteroffer and withdrew the application.|{0} a refusé la contre-offre et retiré sa candidature.|{0} ha rifiutato la controproposta e ritirato la candidatura.|{0} rechazó la contraoferta y retiró su candidatura.|{0}は条件に応じず、応募を取り下げました。|{0} 拒绝还价，撤回了申请。
Lehrgang|Training|Formation|Corso|Curso|研修|培训
{0} fängt heute an.|{0} starts today.|{0} commence aujourd’hui.|{0} comincia oggi.|{0} empieza hoy.|{0}は今日から勤務します。|{0} 今天入职。
Die Belegschaft hat eine Gewerkschaft gegründet. Sie fordert höhere Löhne.|The staff formed a union and want higher wages.|Le personnel a fondé un syndicat et réclame une hausse des salaires.|Il personale ha fondato un sindacato e chiede un aumento.|La plantilla ha formado un sindicato y exige un aumento.|従業員が労働組合を結成し、賃上げを求めています。|员工成立了工会，要求加薪。
Warnstreik am Werkstor. Die Gewerkschaft erwartet ein Angebot.|Warning strike at the gate. The union expects an offer.|Débrayage à l’entrée. Le syndicat attend une offre.|Sciopero di avvertimento al cancello. Il sindacato attende un’offerta.|Paro de advertencia en la entrada. El sindicato espera una oferta.|正門で警告スト。組合が会社の提案を待っています。|厂门口举行警告性罢工，工会在等资方开价。
{0} hat gekündigt.|{0} quit.|{0} a démissionné.|{0} si è dimesso.|{0} ha dimitido.|{0}は退職しました。|{0} 已辞职。
{0} hat den Lehrgang abgeschlossen.|{0} completed training.|{0} a terminé sa formation.|{0} ha concluso il corso.|{0} ha completado el curso.|{0}の研修が終わりました。|{0} 已完成培训。
{0} fällt vor Erschöpfung aus.|{0} is off sick with exhaustion.|{0} est en arrêt pour épuisement.|{0} è in malattia per esaurimento.|{0} está de baja por agotamiento.|{0}は過労のため休んでいます。|{0} 因过度疲劳而病休。
{0} geht in Rente.|{0} is retiring.|{0} part à la retraite.|{0} va in pensione.|{0} se jubila.|{0}は定年退職です。|{0} 退休了。
{0} übernimmt.|{0} takes over.|{0} prend la relève.|Subentra {0}.|{0} toma el relevo.|{0}が後任です。|{0} 接班。
{0} verlässt den Betrieb.|{0} has left the company.|{0} quitte l’entreprise.|{0} lascia l’azienda.|{0} deja la empresa.|{0}は退社しました。|{0} 已离职。
Posten unbesetzt|Vacancies|Postes vacants|Posti vacanti|Vacantes|欠員|岗位空缺
{0}. Bitte im Personalbüro nachbesetzen.|{0}. Hire replacements in Staff.|{0}. Recrutez dans Personnel.|{0}. Assumi dal menu Personale.|{0}. Contrata en Personal.|{0}。「従業員」で補充してください。|{0}。请在“员工”中招聘。
`)

// Building tools, parcel rules and operating clearances.
registerLocale(`
Fußweg|Walkway|Allée|Passaggio|Pasillo|歩道|人行道
Straße|Road|Route|Strada|Carretera|道路|公路
Schutzzaun|Safety fence|Barrière de sécurité|Barriera di sicurezza|Valla de seguridad|安全柵|安全围栏
Durchgang|Doorway|Passage|Varco|Paso|通用口|通道
Laderampe|Loading dock|Quai|Banchina di carico|Muelle de carga|搬入口|装卸月台
Zusatzpresse|Extra press|Presse supplémentaire|Pressa aggiuntiva|Prensa adicional|増設プレス|附加冲床
Absaugung|Extractor|Extracteur|Aspiratore|Extractor|排気装置|排风机
Luftleitung|Air duct|Conduit d’air|Condotto d’aria|Conducto de aire|ダクト|通风管
Schornstein|Chimney|Cheminée|Ciminiera|Chimenea|煙突|烟囱
Hallenboden|Factory floor|Sol d’atelier|Pavimento|Suelo de nave|工場の床|厂房地板
Materiallager|Material store|Stock de matières|Deposito materiali|Almacén de materiales|資材置き場|原料仓库
Packtisch|Packing table|Table d’emballage|Banco imballaggi|Mesa de embalaje|梱包台|包装台
Notstrom|Backup generator|Groupe électrogène|Generatore di riserva|Generador auxiliar|非常用電源|备用电源
Pausenbank|Break bench|Banc de repos|Panchina|Banco de descanso|休憩ベンチ|休息长椅
Zwischenlager|Buffer rack|Stock tampon|Scaffale di scorta|Estante intermedio|中間棚|缓冲货架
Für den Kauf muss die Parzelle an dein Werksgelände grenzen.|Buy a plot bordering your factory grounds.|Choisis une parcelle attenante à ton usine.|Acquista un lotto adiacente alla fabbrica.|Compra una parcela contigua a la fábrica.|工場敷地に隣接する区画を選んでください。|只能购买与厂区相邻的地块。
Zum Grundstückskauf fehlen {0}.|You need {0} more for this plot.|Il manque {0} pour cette parcelle.|Per il lotto mancano {0}.|Faltan {0} para comprar la parcela.|この土地の購入にはあと{0}必要です。|买地还差 {0}。
Grundstück|Plot|Parcelle|Lotto|Parcela|土地|地块
Neues Grundstück. Jetzt kannst du die Halle erweitern.|Land acquired. You can now extend the factory.|Terrain acquis. Tu peux agrandir l’atelier.|Terreno acquistato. Ora puoi ampliare il capannone.|Terreno adquirido. Ya puedes ampliar la nave.|土地を取得しました。工場を拡張できます。|已购入土地，可以扩建厂房了。
Zu wenig Geld|Not enough cash|Fonds insuffisants|Fondi insufficienti|Fondos insuficientes|資金不足|资金不足
Erst {0} erforschen|Research {0} first|Étudie d’abord {0}|Prima ricerca {0}|Investiga primero {0}|先に「{0}」を研究|请先研究{0}
Über die Zufahrt direkt vor der Laderampe setzen.|Place over the driveway directly in front of the loading dock.|Place le portique au-dessus de la voie juste devant le quai.|Posiziona il portale sopra la corsia davanti alla banchina.|Coloca el pórtico sobre el acceso justo delante del muelle.|積込場のすぐ前の進入路をまたぐように設置してください。|跨设在装卸月台正前方的车道上。
Erst eine Laderampe mit Zufahrt bauen.|Build a loading dock with road access first.|Construis d’abord un quai avec sa voie d’accès.|Costruisci prima una banchina con strada di accesso.|Construye primero un muelle con acceso por carretera.|まず進入路付きの積込場を建設してください。|请先建造带车道的装卸月台。
Erst den Portalkran versetzen oder verkaufen.|Move or sell the gantry crane first.|Déplace ou vends d’abord le portique.|Prima sposta o vendi la gru a portale.|Primero mueve o vende la grúa pórtico.|先に門型クレーンを移動または売却してください。|请先移动或出售门式起重机。
Neben den Packtischen platzieren|Place beside the packing tables|À placer près des tables d’emballage|Posiziona accanto ai banchi di imballaggio|Coloca junto a las mesas de embalaje|梱包台の横に設置|请放在包装台旁
Rampe quer am südlichen Hallenrand, Reihe 10|Dock across the south wall, row 10|Quai en travers du mur sud, rangée 10|Banchina lungo il bordo sud, fila 10|Muelle transversal en el borde sur, fila 10|南端の10列目に横向きで設置|在厂房南侧第10排横向放置月台
Zwei freie Bedienfelder nötig|Leave two operator tiles free|Laisse deux cases libres pour les opérateurs|Lascia due caselle libere per gli addetti|Deja dos casillas para el personal|作業用に空きマスが2つ必要|需留出两个操作位置
Nur in der Trennwand|Only in the partition|Uniquement dans la cloison|Solo nel tramezzo|Solo en el tabique|仕切り壁のみ|仅限隔墙
Grundstück kaufen|Buy land|Acheter le terrain|Compra terreno|Comprar terreno|土地を購入|购买地块
Parkplatz der Direktion|Director’s parking space|Parking de la direction|Posto del direttore|Aparcamiento del director|社長専用駐車場|厂长专用车位
Feld belegt|Tile occupied|Case occupée|Casella occupata|Casilla ocupada|使用中のマス|该格已被占用
Hier ist schon eine Halle|Already indoors|Déjà dans l’atelier|Qui c’è già un capannone|Ya hay una nave aquí|ここはすでに屋内です|此处已有厂房
Straßen gehören auf den Hof|Build roads outdoors|Les routes vont dans la cour|Le strade vanno nel cortile|Las carreteras van en el patio|道路は屋外に建設|道路应建在厂院里
{0} braucht Hallenboden|{0} needs a factory floor|{0} nécessite un sol d’atelier|{0} richiede il pavimento della fabbrica|{0} necesita suelo de nave|{0}には工場の床が必要|{0}需要厂房地板
Arbeitsplatz freihalten|Keep the workstation clear|Laisse le poste libre|Lascia libera la postazione|Deja libre el puesto|作業場所を空けてください|请留出工位
Lkw-Zufahrt freihalten|Keep truck access clear|Laisse l’accès aux camions|Lascia libero l’accesso ai camion|Deja libre el acceso de camiones|トラック入口を空けてください|请勿堵塞货车入口
Staplerweg freihalten|Keep the forklift lane clear|Laisse libre la voie du chariot|Lascia libera la corsia del muletto|Deja libre el carril de la carretilla|リフト通路を空けてください|请勿堵塞叉车道
Transportweg freihalten|Keep the transport aisle clear|Laisse le passage libre|Lascia libera la corsia di trasporto|Deja libre la vía de transporte|運搬通路を空けてください|请勿堵塞运输通道
Erst das Zwischenlager leeren.|Empty the buffer rack first.|Vide d’abord le stock tampon.|Prima svuota lo scaffale.|Vacía primero el estante intermedio.|先に中間棚を空にしてください。|请先清空缓冲货架。
Erst die Einrichtung verkaufen.|Sell the equipment first.|Vends d’abord les équipements.|Vendi prima le attrezzature.|Primero vende el equipo.|先に設備を売却してください。|请先出售设备。
Zuerst das Lager leeren.|Empty the warehouse first.|Vide d’abord l’entrepôt.|Svuota prima il magazzino.|Vacía primero el almacén.|先に倉庫を空にしてください。|请先清空仓库。
Schon gebaut|Already built|Déjà construit|Già costruito|Ya construido|建設済み|已建造
Kein Besitz|Not owned|Non acquis|Non di proprietà|Sin adquirir|未所有|未持有
Zu viele Beschäftigte|Too many employees|Trop de personnel|Troppi dipendenti|Demasiados empleados|従業員が多すぎます|员工人数过多
Die Fläche ist bebaut|Buildings on site|Terrain bâti|Terreno edificato|Terreno edificado|建物があります|地块上已有建筑
Zugang zu anderem Flurstück|Access to another plot|Accès à une autre parcelle|Accesso a un altro lotto|Acceso a otra parcela|別区画への通路|通往其他地块的道路
Grundstücksverkauf|Land sale|Vente de terrain|Vendita terreno|Venta de terreno|土地売却|出售地块
Grundstück anklicken|Click a plot|Clique sur une parcelle|Seleziona un lotto|Haz clic en una parcela|土地をクリック|点击地块
Kaufpreis {0}|Price {0}|Prix {0}|Prezzo {0}|Precio {0}|価格 {0}|价格 {0}
Esc beendet|Esc to finish|Échap pour quitter|Esc per uscire|Esc para salir|Escで終了|按 Esc 结束
Freien Durchgang anklicken|Click an available doorway|Clique sur un passage libre|Seleziona un varco libero|Elige un paso libre|空いている出入口をクリック|点击空闲通道
Vor {0}|Before {0}|En amont de {0}|A monte di {0}|Antes de {0}|{0}の手前|{0}前
+{0} Plätze|+{0} slots|+{0} places|+{0} posti|+{0} espacios|+{0}枠|增加{0}个位置
Kein Anschluss in vier Schritten|No station within four steps|Aucun poste à quatre pas|Nessuna postazione entro quattro passi|Sin conexión a cuatro pasos|4歩以内に接続先なし|四步内无连接点
Grün für {0}|Green for {0}|Vert pour {0}|Verde per {0}|Verde para {0}|緑は{0}用|绿色适用于{0}
Ziehen zum Bauen|Drag to build|Faire glisser pour construire|Trascina per costruire|Arrastra para construir|ドラッグで建設|拖动建造
Drehen mit Rechtsklick, R oder Leertaste|Rotate with right-click, R or Space|Pivoter avec clic droit, R ou Espace|Ruota con clic destro, R o Spazio|Gira con clic derecho, R o Espacio|右クリック・R・スペースで回転|右键、R 或空格键旋转
insgesamt {0}|total {0}|total {0}|totale {0}|total {0}|合計 {0}|总计 {0}
Anschluss fehlt|Disconnected|Déconnecté|Scollegato|Sin conexión|未接続|未连接
Frei|Free|Libre|Libero|Libre|空き|空闲
`)

// Inspections, emergencies and milestones.
registerLocale(`
Gewerbeaufsicht|Safety inspectorate|Inspection du travail|Ispettorato del lavoro|Inspección de trabajo|労働監督署|劳动监察部门
Umweltamt|Environment agency|Agence de l’environnement|Agenzia ambientale|Agencia ambiental|環境局|环保局
Qualitätsaudit|Quality audit|Audit qualité|Verifica qualità|Auditoría de calidad|品質監査|质量审核
Finanzamt|Tax office|Fisc|Fisco|Hacienda|税務署|税务局
Drei zusammenhängende Zaunfelder längs der markierten Staplerspur bauen.|Build three connected fence tiles along the marked forklift lane.|Pose trois barrières contiguës le long de la voie du chariot.|Installa tre recinzioni consecutive lungo la corsia del muletto.|Construye tres tramos seguidos de valla junto al carril de la carretilla.|リフト通路の印に沿って柵を3マス連続で設置してください。|沿叉车道标线连续建造三格围栏。
Absaugung über Leitungen an einen Schornstein anschließen.|Connect the extractor to a chimney with ducts.|Relie l’extracteur à une cheminée par des conduits.|Collega l’aspiratore alla ciminiera con i condotti.|Conecta el extractor a una chimenea con conductos.|排気装置をダクトで煙突につないでください。|用通风管将排风机连接到烟囱。
Maschinen unter 25 % warten.|Service machines below 25%.|Révise les machines sous 25 %.|Fai manutenzione alle macchine sotto il 25%.|Revisa las máquinas por debajo del 25 %.|状態が25%未満の機械を整備してください。|请维护状态低于 25% 的机器。
Nicht deklarierte Einnahmen.|Undeclared income.|Recettes non déclarées.|Entrate non dichiarate.|Ingresos sin declarar.|収入の申告漏れ。|收入未申报。
Nachzahlung und Strafe|Back taxes and fine|Rappel et pénalité|Arretrati e multa|Atrasos y multa|追徴税と罰金|补税及罚款
Finanzamt fordert {0} nach. Der Chef legt den Füller weg.|The tax office wants another {0}. The boss puts down his pen.|Le fisc réclame {0}. Le patron repose son stylo.|Il fisco chiede altri {0}. Il capo posa la penna.|Hacienda reclama {0}. El jefe deja la pluma.|税務署から{0}の追加請求。社長は万年筆を置いた。|税务局追缴 {0}。厂长默默放下了钢笔。
{0} setzt eine Frist von zwei Monaten. {1}|{0} gives you two months. {1}|{0} accorde deux mois. {1}|{0} concede due mesi. {1}|{0} da dos meses de plazo. {1}|{0}からの猶予は2か月です。{1}|{0}要求在两个月内整改。{1}
{0} hat nichts zu beanstanden.|{0} found no issues.|{0} n’a rien à signaler.|{0} non ha trovato irregolarità.|{0} no ha encontrado problemas.|{0}の検査は問題なし。|{0}未发现问题。
Wasserschaden|Water damage|Dégât des eaux|Allagamento|Inundación|浸水|水灾
Stromausfall|Power outage|Panne de courant|Blackout|Apagón|停電|停电
Feuer|Fire|Incendie|Incendio|Incendio|火災|火灾
Lieferantenpleite|Supplier bankruptcy|Faillite du fournisseur|Fornitore fallito|Quiebra del proveedor|仕入先倒産|供应商破产
Lieferengpass|Supply shortage|Pénurie de fournitures|Forniture scarse|Escasez de suministros|供給不足|供应短缺
Wirtschaftskrise|Recession|Crise économique|Crisi economica|Crisis económica|不況|经济危机
Arbeitsunfall|Workplace accident|Accident du travail|Infortunio sul lavoro|Accidente laboral|労災事故|工伤事故
{0} fällt nach einem Zusammenstoß mit dem Stapler zwei Monate aus.|{0} is off for two months after a collision with the forklift.|{0} sera en arrêt deux mois après un choc avec le chariot.|{0} resterà a casa due mesi dopo un urto con il muletto.|{0} estará dos meses de baja tras un choque con la carretilla.|{0}はリフトとの衝突で2か月休業します。|{0} 被叉车撞伤，需休养两个月。
Stromausfall. Das Notstromaggregat springt an.|Power cut. The backup generator kicks in.|Panne de courant. Le groupe électrogène démarre.|Blackout. Parte il generatore di riserva.|Apagón. Arranca el generador auxiliar.|停電。非常用電源が作動しました。|停电了，备用发电机已启动。
{0}! Einzelheiten in der Zeitung.|{0}! Read the paper for details.|{0} ! Les détails dans le journal.|{0}! I dettagli sul giornale.|¡{0}! Más información en la prensa.|{0}！詳しくは新聞で。|{0}！详情见报。
Bußgeld|Fine|Amende|Multa|Multa|罰金|罚款
Soforthilfe in der Zeitung|Emergency aid in the paper|Aide d’urgence dans le journal|Aiuto urgente sul giornale|Ayuda urgente en la prensa|新聞から緊急対応|在报纸中查看紧急援助
Soforthilfe am oberen Bildschirmrand|Emergency action at the top of the screen|Aide d’urgence en haut de l’écran|Intervento in alto sullo schermo|Ayuda urgente en la parte superior|画面上部から緊急対応|点击屏幕上方紧急处理
Prüfbericht lesen|Read audit report|Lire le rapport|Leggi il rapporto|Leer el informe|監査報告を読む|阅读检查报告
Verhandeln unter Belegschaft|Negotiate under Staff|Négocie dans Personnel|Tratta in Personale|Negocia en Personal|「従業員」で交渉|请前往“员工”协商
75 Jahre Blechstadt|75 years of Blechstadt|75 ans de Blechstadt|75 anni di Blechstadt|75 años de Blechstadt|ブレヒシュタット75周年|布莱希施塔特75周年
Der erste Deckel sitzt noch|The very first lid still fits|Le premier couvercle tient toujours|Il primo coperchio tiene ancora|La primera tapa aún encaja|最初のふたは今もぴったり|第一个罐盖依然严丝合缝
Eine Million! Direktor bestellt zweiten Tresor|One million! Director orders a second safe|Un million ! Le directeur commande un second coffre|Un milione! Il direttore ordina una seconda cassaforte|¡Un millón! El director encarga otra caja fuerte|100万達成！社長が金庫を追加注文|突破百万！厂长订购第二个保险柜
Erster Goldbarren dient als Briefbeschwerer|First gold bar put to work as a paperweight|Le premier lingot sert de presse-papier|Il primo lingotto fa da fermacarte|Primer lingote de oro usado como pisapapeles|初の金の延べ棒、文鎮に就任|第一根金条上岗当镇纸
Zehntausend Stück verlassen das Werk|Ten thousand units shipped|Dix mille articles livrés|Diecimila pezzi spediti|Diez mil unidades enviadas|出荷数が1万個に到達|出货量达一万件
Werk Nummer eins in Blechstadt beschäftigt 2.000 Menschen|Blechstadt’s leading factory employs 2,000|La première usine de Blechstadt emploie 2 000 personnes|La prima fabbrica di Blechstadt dà lavoro a 2.000 persone|La mayor fábrica de Blechstadt emplea a 2000 personas|ブレヒシュタット最大の工場、従業員2,000人に|布莱希施塔特第一大厂员工达两千人
`)

// Machine states, work orders and in-world information.
registerLocale(`
120 Dosen. Die ersten 24 bis Weihnachten bringen 32 M extra!|120 cans. Ship 24 by Christmas for a 32 M bonus!|120 boîtes. Livre les 24 premières avant Noël pour gagner 32 M de prime !|120 barattoli. Consegna i primi 24 entro Natale per un premio di 32 M!|120 latas. ¡Entrega las primeras 24 antes de Navidad para ganar 32 M extra!|缶120個の注文。クリスマスまでに24個出荷で32 Mのボーナス！|订单共120个罐头盒。圣诞节前发出首批24个，奖励32 M！
Neuer Durchgang für {0}. Der Transportweg wird neu berechnet.|New doorway for {0}. Recalculating the route.|Nouveau passage pour {0}. Recalcul du trajet.|Nuovo varco per {0}. Ricalcolo del percorso.|Nuevo paso por {0}. Recalculando la ruta.|{0}で通用口を新設。経路を再計算します。|新通道耗资 {0}。正在重新规划运输路线。
{0} wird gewartet. Kosten 12 M.|Servicing {0} for 12 M.|Révision de {0} pour 12 M.|Manutenzione di {0} per 12 M.|Mantenimiento de {0} por 12 M.|{0}を整備中。費用は12 Mです。|正在维护{0}，费用为12 M。
{0} ist wieder einsatzbereit.|Back in service — {0}.|Remise en service de {0}.|{0} di nuovo in servizio.|{0} vuelve a funcionar.|{0}が再び稼働可能になりました。|{0}已恢复使用。
Kein Auftrag|No order|Aucune commande|Nessun ordine|Sin pedido|受注なし|暂无订单
Los fertig|Batch complete|Lot terminé|Lotto finito|Lote terminado|ロット完了|批次完成
Wartet auf Personal|Awaiting operator|En attente de personnel|In attesa di personale|Esperando personal|作業員待ち|等待操作员
Abgase|Fumes|Fumées|Fumi|Gases|排気ガス|废气
Ausschuss|Scrap|Rebuts|Scarti|Rechazos|不良品|废品
Zwei Kollegen plaudern im Durchgang.|Two workers are chatting in the doorway.|Deux collègues bavardent dans le passage.|Due colleghi chiacchierano nel varco.|Dos compañeros charlan en el paso.|通用口で二人が立ち話中。|两人在通道里闲聊。
{0} steckt fest.|{0} is stuck.|{0} ne peut plus passer.|{0} non riesce a passare.|{0} no puede pasar.|{0}が通れません。|{0} 被堵住了。
Transportweg zum Packtisch blockiert.|Route to the packing table blocked.|Passage vers l’emballage bloqué.|Passaggio verso l’imballaggio bloccato.|Ruta a la mesa de embalaje bloqueada.|梱包台への通路が塞がっています。|通往包装台的路线被堵住。
{0} von {1} {2} verladen.|Loaded {0} of {1} {2}.|Chargement de {2} · {0} sur {1}.|Carico di {2} · {0} su {1}.|Carga de {2} · {0} de {1}.|{2}を{1}個中{0}個積み込み済み。|{2}已装车 {0} / {1}。
Die Störung ist behoben. Die Produktion läuft wieder an.|Problem resolved. Production is resuming.|Panne résolue. La production reprend.|Guasto risolto. La produzione riparte.|Avería resuelta. Se reanuda la producción.|問題が解決し、生産を再開します。|故障已排除，恢复生产。
Ersatz|Replacement|Remplacement|Sostituzione|Reposición|交換|更换
Verkauft|Sold|Vendu|Venduto|Vendido|売却済み|已售出
Die Ware ist bereits für die Produktion reserviert.|Stock already reserved for production.|Marchandise déjà réservée à la production.|Merce già riservata alla produzione.|Mercancía reservada para la producción.|生産用に確保済みです。|该批货物已预留给生产线。
Lagerverkauf|Stock sale|Vente de stock|Vendita scorte|Venta de existencias|在庫売却|出售库存
{0} Eingänge|{0} receipts|{0} encaissements|{0} incassi|{0} cobros|入金{0}件|{0}笔收入
{0} Ausgaben|{0} payments|{0} dépenses|{0} uscite|{0} pagos|支出{0}件|{0}笔支出
Zustand {0} %|Condition {0}%|État {0} %|Stato {0}%|Estado {0} %|状態 {0}%|状态 {0}%
Auslastung {0} %|Utilization {0}%|Utilisation {0} %|Utilizzo {0}%|Utilización {0} %|稼働率 {0}%|利用率 {0}%
Ausgabe {0}/{1}|Output {0}/{1}|Sortie {0}/{1}|Uscita {0}/{1}|Salida {0}/{1}|排出 {0}/{1}|出料 {0}/{1}
Wartet auf freien Weg|Waiting for a clear path|Attend que la voie se libère|Attende il passaggio libero|Espera a que se despeje el camino|通路が空くのを待機中|等待道路畅通
Lagerschuppen|Storage shed|Hangar|Deposito|Cobertizo|資材小屋|货棚
Fundament|Foundation|Fondations|Fondazione|Cimientos|土台|地基
Ersatz kaufen|Buy replacement|Remplacer|Sostituisci|Comprar repuesto|代替機を購入|购入替代设备
Wartet am Durchgang|Waiting at doorway|Attend au passage|Attende al varco|Espera en el paso|通用口で待機|在通道口等待
{0} Paar Teile auf dem Wagen|{0} pairs on the cart|{0} paires sur le chariot|{0} coppie sul carrello|{0} pares en el carro|台車に{0}組|推车上有{0}对零件
{0} Firmenvermögen|Net worth {0}|Patrimoine de {0}|Patrimonio di {0}|Patrimonio de {0}|純資産 {0}|公司净资产 {0}
Lkw|Truck|Camion|Camion|Camión|トラック|货车
{0} Stück verladen|{0} units loaded|{0} unités chargées|{0} pezzi caricati|{0} unidades cargadas|積込済み{0}個|已装车{0}件
{0} Stück auf der Gabel|{0} on the forks|{0} pièces sur la fourche|{0} pezzi sulle forche|{0} unidades en la horquilla|フォーク上に{0}個|货叉上有{0}件
Durchgang bauen|Build doorway|Créer un passage|Apri varco|Abrir paso|通用口を作る|开通道
hier klicken|click here|cliquer ici|clicca qui|haz clic aquí|ここをクリック|点击此处
Vorrat an den Pressen|Press supply|Stock des presses|Scorta alle presse|Reserva de las prensas|プレスの材料|冲床备料
Übergabe an den Stapler|Forklift pickup|Relais du chariot élévateur|Ritiro del muletto|Recogida de la carretilla|リフト受渡し場|叉车交接区
{0} Stück bereit|{0} units ready|{0} unités prêtes|{0} pezzi pronti|{0} unidades listas|準備済み{0}個|已备好{0}件
{0} unterwegs|{0} in transit|{0} en transit|{0} in transito|{0} en tránsito|運搬中{0}個|运输中{0}件
Packtisch {0}|Packing table {0}|Table d’emballage {0}|Banco imballaggi {0}|Mesa de embalaje {0}|梱包台{0}|包装台{0}
Packtisch zeigen|Show packing table|Voir la table d’emballage|Mostra banco imballaggi|Mostrar mesa de embalaje|梱包台を表示|查看包装台
{0} ungepackt|{0} unpacked|{0} à emballer|{0} da imballare|{0} sin embalar|未梱包{0}個|待包装{0}件
{0} zur Abholung|{0} for pickup|{0} à enlever|{0} da ritirare|{0} para recoger|集荷待ち{0}個|待取{0}件
Wareneingang|Receiving bay|Réception des marchandises|Entrata merci|Entrada de mercancías|荷受け場|收货区
STREIK|STRIKE|GRÈVE|SCIOPERO|HUELGA|スト中|罢工
CHEF|BOSS|PATRON|CAPO|JEFE|社長|厂长
TOR 1|GATE 1|PORTE 1|VARCO 1|PUERTA 1|第1門|1号门
Werk {0}|Plant {0}|Usine {0}|Stabilimento {0}|Fábrica {0}|第{0}工場|第{0}工厂
Ruht|Idle|À l’arrêt|Fermo|Inactiva|休止中|已停产
Werk ansehen|View plant|Voir l’usine|Visita lo stabilimento|Ver fábrica|工場を見る|查看工厂
`)

// Individual jobs and waiting places.
registerLocale(`
Material einlagern|Storing materials|Range les matières|Deposita materiali|Almacena materiales|資材を入庫|原料入库
Lkw an der Rampe annehmen|Receiving a truck at the dock|Réception du camion au quai|Riceve il camion alla banchina|Recibe al camión en el muelle|搬入口で荷受け|在月台接收货车
Lieferschein prüfen|Checking delivery note|Vérifie le bon de livraison|Verifica la bolla|Revisa el albarán|納品書を確認|核对送货单
Wareneingang prüfen|Checking deliveries|Vérifie les livraisons|Controlla le consegne|Comprueba las entregas|入荷確認|检查到货
Pressen bestücken|Feeding the presses|Approvisionne les presses|Alimenta le presse|Alimenta las prensas|プレスに給材|给冲床上料
Rohmaterial abholen|Fetching raw materials|Cherche les matières|Ritira le materie prime|Recoge materias primas|原料を取りに行く|领取原料
Vorrat an den Pressen prüfen|Checking press supplies|Vérifie le stock des presses|Verifica le scorte alle presse|Revisa las reservas de las prensas|プレスの材料確認|检查冲床备料
Palette zum Stapler bringen|Taking pallet to forklift|Porte la palette au chariot|Porta il pallet al muletto|Lleva el palé a la carretilla|リフトにパレットを運搬|运托盘到叉车旁
Verpackte Ware abholen|Collecting packed goods|Récupère les colis|Ritira la merce imballata|Recoge la mercancía embalada|梱包済み製品を回収|领取包装好的货物
Plaudert mit {0}|Chatting with {0}|Bavarde avec {0}|Chiacchiera con {0}|Charla con {0}|{0}と立ち話|与{0}闲聊
Beinaheunfall|Near miss|Accident évité|Quasi incidente|Casi un accidente|ヒヤリハット|险些出事
{0} kreuzt die Staplerspur. Schutzzaun bauen!|{0} crossed the forklift lane. Build a safety fence!|{0} traverse la voie du chariot. Installe une barrière !|{0} attraversa la corsia del muletto. Installa una barriera!|{0} cruza el carril de la carretilla. ¡Instala una valla!|{0}がリフト通路を横断。安全柵を設置しましょう！|{0} 横穿叉车道。请建造安全围栏！
Sammelplatz|Assembly point|Point de rassemblement|Punto di raccolta|Punto de reunión|集合場所|集合点
Raucherpause|Smoke break|Pause cigarette|Pausa sigaretta|Pausa para fumar|一服中|吸烟休息
Raucherpause im Hof|Smoke break in the yard|Pause cigarette dans la cour|Pausa sigaretta in cortile|Pausa para fumar en el patio|中庭で一服中|在厂院里抽烟
Wartet die Presse|Servicing the press|Révise la presse|Fa manutenzione alla pressa|Revisa la prensa|プレスを整備中|维护冲床
Entwickelt {0}|Researching {0}|Étudie {0}|Sviluppa {0}|Investiga {0}|{0}を研究中|研发{0}
Bedient die Presse|Operating the press|Conduit la presse|Aziona la pressa|Maneja la prensa|プレスを操作中|操作冲床
Kisten holen|Fetching boxes|Cherche des caisses|Prende le casse|Recoge cajas|箱を取りに行く|领取箱子
{0} verpacken|Packing {0}|Emballage de {0}|Imballaggio di {0}|Embalaje de {0}|{0}を梱包|包装{0}
Hilft beim Packen|Helping with packing|Aide à l’emballage|Aiuta a imballare|Ayuda a embalar|梱包を応援|协助包装
Lagergeräusch prüfen|Checking bearing noise|Écoute les roulements|Controlla i cuscinetti|Revisa el ruido del rodamiento|軸受の異音を確認|检查轴承异响
Auf freie Maschine warten|Waiting for a machine|Attend une machine libre|Attende una macchina libera|Espera una máquina libre|空き機械待ち|等待空闲机器
Werkzeugausgabe|Tool crib|Magasin d’outils|Banco attrezzi|Entrega de herramientas|工具貸出所|工具发放处
Rohlinge kontrollieren|Inspecting blanks|Vérifie les ébauches|Controlla i grezzi|Revisa las piezas en bruto|素材検査|检查毛坯
Verpackung in Bereitschaft|On packing standby|Prêt pour l’emballage|Pronto a imballare|En espera para embalar|梱包待機|包装待命
Etiketten prüfen|Checking labels|Vérifie les étiquettes|Controlla le etichette|Revisa las etiquetas|ラベル確認|检查标签
Auf Fahrauftrag warten|Awaiting transport job|Attend une course|Attende un incarico|Espera un viaje|運搬指示待ち|等待运输任务
Leerpaletten prüfen|Checking empty pallets|Vérifie les palettes vides|Controlla i pallet vuoti|Revisa los palés vacíos|空パレット確認|检查空托盘
Werkzeug prüfen|Checking tools|Vérifie les outils|Controlla gli attrezzi|Comprueba las herramientas|工具点検|检查工具
Wartungsbuch abgleichen|Checking service log|Vérifie le carnet d’entretien|Verifica il registro manutenzioni|Revisa el registro de mantenimiento|整備日誌を照合|核对维修记录
Versuchsreihe planen|Planning experiments|Prépare les essais|Pianifica gli esperimenti|Planifica experimentos|実験を計画|计划实验
Messwerte abgeben|Reporting measurements|Remet les relevés|Consegna le misure|Entrega las mediciones|測定値を提出|提交测量值
Zulauf kontrollieren|Checking incoming stock|Contrôle les arrivages|Controlla gli arrivi|Comprueba las entradas|入庫を確認|检查进料
Bestand zählen|Counting stock|Fait l’inventaire|Conta le scorte|Cuenta existencias|棚卸し中|盘点库存
Auf Lkw warten|Waiting for truck|Attend le camion|Attende il camion|Espera al camión|トラック待ち|等待货车
Frachtzettel schreiben|Writing waybill|Rédige le bordereau|Compila la lettera di vettura|Redacta la carta de porte|送り状を作成|填写货运单
Ausfahrt prüfen|Checking exit|Vérifie la sortie|Controlla l’uscita|Revisa la salida|出口を確認|检查出口
`)

// What the director can afford this year.
registerLocale(`
Zur Direktion|To the office|Voir la direction|Vai in direzione|Ir a dirección|社長室へ|前往厂长室
Kompaktwagen|Compact car|Compacte|Compatta|Compacto|コンパクトカー|紧凑型轿车
Sportkompakter|Hot hatch|Compacte sportive|Compatta sportiva|Compacto deportivo|スポーツコンパクト|运动型小钢炮
Mittelklasse-Limousine|Midsize saloon|Berline familiale|Berlina media|Berlina mediana|ミドルクラスセダン|中型轿车
Die Buchhaltung fragt, ob der Heckspoiler als Werbung zählt.|Accounting wants to know if the spoiler counts as advertising.|La compta demande si le becquet passe en frais de publicité.|La contabilità chiede se lo spoiler rientra nelle spese pubblicitarie.|Contabilidad pregunta si el alerón cuenta como publicidad.|経理から、リアスポイラーは広告費で落ちるかと聞かれた。|财务想知道尾翼能不能算广告费。
Alter VW Käfer|Old VW Beetle|Vieille Coccinelle VW|Vecchio Maggiolino VW|Viejo Escarabajo VW|年季の入ったVWビートル|老式大众甲壳虫
Käfer de Luxe|Beetle de Luxe|Coccinelle de luxe|Maggiolino de Luxe|Escarabajo de lujo|ビートル・デラックス|豪华版甲壳虫
Ponton-Limousine|Ponton sedan|Berline Ponton|Berlina Ponton|Berlina Ponton|ポントンセダン|庞通轿车
Direktionslimousine|Executive limousine|Limousine de direction|Limousine di rappresentanza|Limusina de dirección|重役用リムジン|厂长专用豪华轿车
Wenn er morgens anspringt, bekommt er den ganzen Tag frei.|If it starts in the morning, it gets the day off.|Si elle démarre le matin, on lui donne sa journée.|Se parte al mattino, gli diamo il resto della giornata libera.|Si arranca por la mañana, le damos el día libre.|朝エンジンがかかったら、その日はご褒美に休ませます。|早上能发动，就给它放一天假。
Derselbe Käfer. Nur der Rost hat jetzt Hausverbot.|Same Beetle. Rust is now banned from the premises.|La même Coccinelle. La rouille est désormais interdite de séjour.|Sempre il Maggiolino. Ora però la ruggine non può entrare.|El mismo Escarabajo. Ahora el óxido tiene la entrada prohibida.|いつものビートルです。ただし、サビは出入り禁止になりました。|还是那辆甲壳虫。现在锈斑被禁止入内了。
Vier Türen! Der Meister fragt, ob wir eine für die Halle übrig haben.|Four doors! The foreman wants to know if we can spare one for the factory.|Quatre portes ! Le contremaître en réclame une pour l’atelier.|Quattro porte! Il caporeparto chiede se ne avanza una per il capannone.|¡Cuatro puertas! El encargado pregunta si nos sobra una para la nave.|ドアが4枚！工場長が1枚くらい工場に回せないかと聞いています。|四个车门！车间主任问能不能匀一扇给厂房。
Zum ersten Mal hat der Chef hinten mehr Platz als vorn im Büro.|For once the boss has more room in the back seat than behind his desk.|Pour la première fois, le patron a plus de place à l’arrière que dans son bureau.|Per la prima volta il capo ha più spazio sul sedile posteriore che in ufficio.|Por primera vez, el jefe tiene más espacio en el asiento trasero que en su despacho.|社長室より広い後部座席はこれが初めてです。|头一回，厂长的后座比办公室还宽敞。
Der Aschenbecher ist voll. Der Chef lässt schon mal einen neuen Wagen kommen.|The ashtray is full. The boss has sent for a new car.|Le cendrier est plein. Le patron a commandé une nouvelle voiture.|Il posacenere è pieno. Il capo ha già ordinato un’altra auto.|El cenicero está lleno. El jefe ya ha encargado otro coche.|灰皿がいっぱいです。社長はさっそく新車を注文しました。|烟灰缸满了。厂长已经叫人送辆新车来。
Klapptisch|Folding table|Table pliante|Tavolo pieghevole|Mesa plegable|折り畳み机|折叠桌
Schreibtisch|Desk|Bureau|Scrivania|Escritorio|事務机|办公桌
Polsterstuhl|Padded chair|Chaise rembourrée|Sedia imbottita|Silla acolchada|クッション椅子|软垫椅
Gummibaum|Rubber plant|Ficus|Ficus|Ficus|ゴムの木|橡皮树
Perserteppich|Persian rug|Tapis persan|Tappeto persiano|Alfombra persa|ペルシャ絨毯|波斯地毯
Ledersessel|Leather armchair|Fauteuil en cuir|Poltrona in pelle|Sillón de cuero|革張りの椅子|真皮扶手椅
Maßanzug|Tailored suit|Costume sur mesure|Abito su misura|Traje a medida|仕立てのスーツ|定制西装
Monokel|Monocle|Monocle|Monocolo|Monóculo|片眼鏡|单片眼镜
Goldkette|Gold chain|Chaîne en or|Catena d’oro|Cadena de oro|金のネックレス|金项链
Tresor|Safe|Coffre-fort|Cassaforte|Caja fuerte|金庫|保险柜
Goldbarren|Gold bar|Lingot d’or|Lingotto d’oro|Lingote de oro|金の延べ棒|金条
Diamantring|Diamond ring|Bague en diamant|Anello di diamanti|Anillo de diamantes|ダイヤの指輪|钻戒
Zylinder|Top hat|Haut-de-forme|Cilindro|Sombrero de copa|シルクハット|高顶礼帽
Tigerfell|Tiger rug|Peau de tigre|Pelle di tigre|Piel de tigre|虎の毛皮|虎皮地毯
Zweiter Diamantring|Second diamond ring|Deuxième bague en diamant|Secondo anello di diamanti|Segundo anillo de diamantes|2つ目のダイヤの指輪|第二枚钻戒
Butler|Butler|Majordome|Maggiordomo|Mayordomo|執事|管家
Denkmal|Statue|Statue|Statua|Estatua|銅像|雕像
Vergoldetes Denkmal|Gilded statue|Statue dorée|Statua dorata|Estatua dorada|金箔の銅像|镀金雕像
Brunnen mit Goldregen|Gold coin fountain|Fontaine de pièces d’or|Fontana di monete d’oro|Fuente de monedas de oro|金貨の噴水|金币喷泉
`)
