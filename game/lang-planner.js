'use strict'

registerLocale(`
Konstruktion|Construction|Construction|Costruzione|Construcción|設計|建设
Konstruktionsmodus|Construction mode|Mode construction|Modalità costruzione|Modo construcción|設計モード|建设模式
Bauteile|Parts|Éléments|Elementi|Elementos|パーツ|构件
Kartonlager|Carton rack|Cartons|Cartoni|Cartones|箱棚|纸箱架
Versandlager|Dispatch stock|Expédition|Spedizioni|Expedición|出荷倉庫|发货仓
Baum|Tree|Arbre|Albero|Árbol|木|树
Baum fällen|Fell tree|Abattre|Abbatti albero|Talar árbol|伐採|砍树
Fenster|Window|Fenêtre|Finestra|Ventana|窓|窗户
Tür|Door|Porte|Porta|Puerta|扉|门
Versetzen|Move|Déplacer|Sposta|Mover|移動|移动
Abreißen|Demolish|Démolir|Demolisci|Demoler|撤去|拆除
Markieren|Select|Sélectionner|Seleziona|Seleccionar|選択|选择
Probelauf|Test run|Essai|Simula|Simular|試運転|试运行
Verwerfen|Discard|Abandonner|Scarta|Descartar|破棄|放弃
Rückgängig|Undo|Annuler|Annulla|Deshacer|元に戻す|撤销
Umbau beauftragen|Order refit|Lancer les travaux|Avvia lavori|Encargar reforma|改装を発注|确认改造
In den Plan|Add to plan|Ajouter au plan|Aggiungi al piano|Añadir al plano|設計に追加|加入方案
Vorher|Before|Avant|Prima|Antes|改装前|之前
Nachher|After|Après|Dopo|Después|改装後|之后
Stück / Monat|Units / month|Pièces / mois|Pezzi / mese|Piezas / mes|月産|月产量
Weg des Wagens|Cart distance|Trajet du chariot|Tragitto carrello|Recorrido del carro|台車の移動距離|推车行程
Personalbedarf|Staff needed|Effectif requis|Personale richiesto|Personal necesario|必要人員|所需员工
Gewinn / Monat|Profit / month|Bénéfice / mois|Utile / mese|Beneficio / mes|月間利益|月利润
Neuen Standort wählen|Pick a new position|Choisis un nouvel emplacement|Scegli una nuova posizione|Elige otra posición|移動先を選択|选择新位置
Objekt markieren oder links ein Bauteil wählen.|Select an object or choose a part on the left.|Sélectionne un objet ou un élément à gauche.|Seleziona un oggetto o un elemento a sinistra.|Selecciona un objeto o una pieza a la izquierda.|対象を選択するか、左からパーツを選んでください。|选中物体或在左侧选择构件。
Bauteil zum Abreißen wählen|Select a part to remove|Choisis un élément à démolir|Seleziona un elemento da demolire|Elige una pieza para demoler|撤去するパーツを選択|选择待拆构件
`)

registerDialogHelp(`
planToggle blueprint|Pausiert das Werk. Plane Umbauten auf dem Raster und bezahle erst bei Freigabe.|Pause the factory. Plan on the grid and pay when you confirm.|Mets l’usine en pause. Planifie sur la grille et paie à la commande.|Metti in pausa, progetta sulla griglia e paga alla conferma.|Pausa la fábrica, planifica en la cuadrícula y paga al confirmar.|工場を一時停止し、マス上で計画。確定時に支払います。|暂停工厂，在网格上规划，确认后付款。
construct:tree|Pflanze einen Baum im Hof. Bäume lassen sich nur fällen.|Plant a tree outside. Trees can only be cut down.|Plante un arbre dehors. On peut seulement l’abattre.|Pianta un albero fuori. Puoi solo abbatterlo.|Planta un árbol fuera. Solo puedes talarlo.|屋外に植えます。移植はできず伐採のみです。|在室外种树。树木只能砍伐，不能移动。
construct:pane|Setze ein Fenster anstelle eines Wandstücks.|Replace a wall segment with a window.|Remplace un pan de mur par une fenêtre.|Sostituisci un tratto di muro con una finestra.|Sustituye una pared por una ventana.|壁の一部を窓にします。|用窗户替换一段墙。
construct:gate|Öffne einen Weg durch eine Wand.|Make a passage through a wall.|Ouvre un passage dans le mur.|Apri un passaggio nella parete.|Abre un paso en la pared.|壁に通路を作ります。|在墙上开一扇门。
relocate edit:move|Wähle den neuen Standort auf dem Raster. Auch ein vorübergehend belegtes Feld ist möglich.|Choose a new spot on the grid. Temporary overlaps are allowed.|Choisis une case, même provisoirement occupée.|Scegli una casella anche se occupata per ora.|Elige una casilla aunque esté ocupada temporalmente.|一時的に重なっても移動できます。|可暂时重叠，选择网格上的新位置。
edit:select|Markiere ein Objekt im Bauplan. Ziehen bewegt die Karte.|Select an object. Drag to pan the map.|Sélectionne un objet. Glisse pour déplacer la carte.|Seleziona un oggetto. Trascina per muovere la mappa.|Selecciona un objeto. Arrastra para mover el mapa.|対象を選択。ドラッグで地図移動。|选择物体，拖动平移地图。
edit:cut edit:remove|Entferne ein Teil aus dem Plan. Der Erlös steht in der Kalkulation.|Remove a part. The quote shows any resale value.|Retire un élément. Le devis indique la valeur de revente.|Rimuovi un pezzo. Il preventivo indica il ricavo.|Retira una pieza. El presupuesto indica el ingreso.|部品を撤去。売却額は見積もりに表示されます。|移除构件，报价中显示回收金额。
edit:undo|Macht den letzten Bauschritt rückgängig.|Undo the last construction step.|Annule la dernière modification.|Annulla l’ultima modifica.|Deshaz el último cambio.|直前の操作を取り消します。|撤销上一步操作。
edit:order|Prüft das gesamte Werk, bucht die Kosten und schickt die Handwerker los.|Check the whole site, pay and dispatch the builders.|Vérifie tout le site, paie et envoie les ouvriers.|Verifica il sito, paga e avvia i lavori.|Revisa todo, paga y envía a los operarios.|工場全体を確認し、支払いと工事を開始します。|检查整个厂区，付款并派出施工队。
edit:discard|Verlasse den Entwurf ohne Kosten und ohne Umbau.|Leave without changing the factory or paying.|Quitte sans travaux ni frais.|Esci senza lavori né costi.|Sal sin obras ni gastos.|費用も変更もなく終了します。|退出，不扣款也不改造。
edit:compare|Simuliert vor und nach dem Umbau getrennt. Mit Leitstand über drei Monate.|Simulate both layouts, for three months with a control room.|Compare les plans sur trois mois avec le poste de contrôle.|Simula i layout, per tre mesi con la sala controllo.|Simula ambos diseños, tres meses con centro de control.|改装前後を比較。制御室があれば3か月分です。|比较改造前后。拥有控制室可模拟三个月。
edit:plot|Nimm angrenzendes Bauland in den Entwurf auf.|Add an adjacent plot to the plan.|Ajoute une parcelle voisine au plan.|Aggiungi un lotto adiacente.|Añade una parcela contigua.|隣の土地を追加します。|将相邻地块加入方案。
edit:rail|Plane einen Bahnhof mit Gleisanschluss im Norden.|Plan a rail yard in the north.|Prévois une gare au nord.|Progetta uno scalo a nord.|Planifica una estación al norte.|北側に貨物駅を計画します。|在北面规划货站。
edit:harbor|Plane ein Baudock am Fluss.|Plan a dry dock by the river.|Prévois une cale sur le fleuve.|Progetta un bacino sul fiume.|Planifica un astillero junto al río.|川岸に造船ドックを設計。|在河边规划船坞。
edit:matrix|Öffne oder schließe die Bauteilauswahl.|Show or hide the parts catalogue.|Affiche ou masque le catalogue.|Mostra o nascondi il catalogo.|Abre o cierra el catálogo.|パーツ一覧を開閉します。|打开或关闭构件目录。
edit:fold|Klappt die Kalkulation ein oder aus.|Show or hide the cost breakdown.|Affiche ou masque le devis.|Mostra o nascondi i costi.|Muestra u oculta el presupuesto.|見積もりを開閉します。|展开或收起报价。
edit:add|Übernimmt alle Teile in den Entwurf. Die Bestellung bleibt offen.|Add all parts to the draft for later confirmation.|Ajoute au plan pour confirmation ultérieure.|Aggiungi al piano senza ordinare.|Añade al plano sin encargar.|発注前の設計に追加します。|将全部构件加入方案，暂不下单。
`)
