'use strict'

registerLocale(`
Gründe 1950 deine erste Fabrik und baue im Browser ein Industrieimperium auf.|Open your first factory in 1950 and build an industrial empire in your browser.|Ouvre ta première usine en 1950 et bâtis un empire industriel dans ton navigateur.|Apri la tua prima fabbrica nel 1950 e crea un impero industriale nel browser.|Abre tu primera fábrica en 1950 y crea un imperio industrial en tu navegador.|1950年に最初の工場を開き、ブラウザーで一大産業帝国を築こう。|从 1950 年的第一家工厂起步，在浏览器里打造你的工业帝国。
Fehler melden|Report a bug|Signaler un bug|Segnala un errore|Informar de un error|不具合を報告|报告问题
Protokoll kopiert|Log copied|Journal copié|Registro copiato|Registro copiado|コピーしました|日志已复制
Kopieren fehlgeschlagen|Copy failed|Échec de la copie|Copia non riuscita|Error al copiar|コピーできませんでした|复制失败
Protokoll kopieren|Copy log|Copier le journal|Copia registro|Copiar registro|ログをコピー|复制日志
Diagnoseprotokoll|Diagnostic log|Journal de diagnostic|Registro diagnostico|Registro de diagnóstico|診断ログ|诊断日志
Protokoll kopiert.|Log copied.|Journal copié.|Registro copiato.|Registro copiado.|コピーしました。|日志已复制。
Bitte den markierten Text kopieren.|Please copy the selected text.|Copiez le texte sélectionné.|Copia il testo selezionato.|Copia el texto seleccionado.|選択されたテキストをコピーしてください。|请复制选中的文本。
Titelbild vergrößern|Enlarge cover|Agrandir l’affiche|Ingrandisci la copertina|Ampliar portada|タイトル画像を拡大|放大封面
Die erste Million ist schon verplant.|Your first million is already spoken for.|Ton premier million est déjà dépensé.|Il primo milione ha già una destinazione.|Tu primer millón ya está gastado.|最初の100万の使い道はもう決まっている。|第一桶金还没挣到，就想好怎么花了。
Über das Spiel|About the game|À propos du jeu|Info sul gioco|Acerca del juego|このゲームについて|关于游戏
Impressum|Legal notice|Mentions légales|Note legali|Aviso legal|運営者情報|法律声明
Impressum & Datenschutz|Legal notice & privacy|Mentions légales et confidentialité|Note legali e privacy|Aviso legal y privacidad|運営者情報とプライバシー|法律声明与隐私
Datenschutzerklärung|Privacy notice|Politique de confidentialité|Informativa sulla privacy|Aviso de privacidad|プライバシーポリシー|隐私声明
Vorschriften|Compliance|Règlement|Regolamento|Normativa|規則担当|规章制度
Datenschutzeinstellungen|Privacy settings|Paramètres de confidentialité|Impostazioni privacy|Configuración de privacidad|プライバシー設定|隐私设置
Zurück zum Spielmenü|Back to game menu|Retour au menu du jeu|Torna al menù di gioco|Volver al menú del juego|ゲームメニューに戻る|返回游戏菜单
Webstatistik von Cloudflare und Zeitungswerbung von InMobi brauchen jeweils deine Zustimmung. Du kannst ohne beides spielen.|Cloudflare web analytics and InMobi newspaper ads each require your consent. You can play without either.|Les statistiques web Cloudflare et les publicités InMobi du journal exigent chacune ton accord. Tu peux jouer sans les deux.|Le statistiche web Cloudflare e gli annunci InMobi sul giornale richiedono consensi separati. Puoi giocare senza entrambi.|Las estadísticas web de Cloudflare y los anuncios de InMobi en el periódico requieren permisos separados. Puedes jugar sin ambos.|Cloudflare のウェブ統計と InMobi の新聞広告にはそれぞれ同意が必要です。どちらに同意しなくても遊べます。|Cloudflare 网站统计和 InMobi 报纸广告分别需要你的同意。两项都拒绝也能玩游戏。
30 Jahre nichts getan?|You did nothing for 30 years?|Vous n’avez rien fait pendant 30 ans ?|Non ha fatto niente per 30 anni?|¿30 años sin hacer nada?|30年間、何もせずに？|30年什么都没干？
Ich hab auf dieses Spiel gewartet!|I was waiting for this game!|J’attendais ce jeu !|Aspettavo questo gioco!|¡Estaba esperando este juego!|このゲームを待ってたんです！|我一直在等这款游戏！
Ich schreib mal Führungserfahrung.|I’ll put down management experience.|Je note « expérience de direction ».|Scriviamo «esperienza dirigenziale».|Pondré «experiencia en dirección».|では、管理職経験あり、と。|那我就填“有管理经验”吧。
Ein Spiel von Stefan Schimanski|A game by Stefan Schimanski|Un jeu de Stefan Schimanski|Un gioco di Stefan Schimanski|Un juego de Stefan Schimanski|制作 Stefan Schimanski|游戏作者 Stefan Schimanski
Quellcode auf GitHub|Source code on GitHub|Code source sur GitHub|Codice sorgente su GitHub|Código fuente en GitHub|GitHub でソースコードを見る|在 GitHub 上查看源代码
Der Chef|The boss|Le patron|Il capo|El jefe|社長|老板
Nächste Frage|Next question|Question suivante|Prossima domanda|Siguiente pregunta|次の質問|下一个问题
`)

// Pair each aside with Hilde’s expression without changing the provider’s consent text.
const [privacyIntro,...privacyQuips]=registerLocale(`
Ich mach hier den Papierkram im Spiel. Wir sehen uns noch öfter.|I do the paperwork around here. You’ll be seeing plenty of me.|Je m’occupe de la paperasse du jeu. On va se revoir souvent.|Qui nel gioco sbrigo le scartoffie. Ci vedremo spesso.|Yo llevo el papeleo del juego. Nos veremos a menudo.|ゲームの書類係です。これからよく会いますよ。|游戏里的文书工作归我管。往后咱们常见面。
Erst die Werbefrage. Der Chef hat schon für Sie unterschrieben. Ungültig.|Ads first. The boss signed for you. I tore it up.|D’abord la pub. Le patron a signé pour vous. J’ai déchiré la feuille.|Prima la pubblicità. Il capo ha firmato per lei. Firma nulla.|Primero la publicidad. El jefe ya firmó por usted. Firma nula.|まずは広告の件。社長が代わりに署名しましたが、無効です。|先说广告。老板替您签过字了。我盖了个「无效」。
Erst die Werbung. Die zahlt mein Gehalt mit. Der Chef meint, er wär’s.|First, ads. They help pay my wages. The boss thinks he does.|D’abord la pub. Elle paie une part de mon salaire. Le patron croit que c’est lui.|Prima la pubblicità. Paga parte del mio stipendio. Il capo crede di farlo lui.|Primero la publicidad. Paga parte de mi sueldo. El jefe cree que es él.|まずは広告。私の給料の一部を払ってくれます。社長は自分だと思ってます。|先谈广告。它养活了半个我。老板一直以为是他。
Werbung ist freiwillig. Dem Chef hab ich das Wort unterstrichen.|Ads are optional. I underlined “optional” for the boss.|La pub, c’est facultatif. J’ai souligné le mot pour le patron.|La pubblicità è facoltativa. Per il capo ho sottolineato «facoltativa».|La publicidad es opcional. Al jefe le subrayé «opcional».|広告への同意は任意です。社長用には「任意」に下線を引きました。|广告自愿选择。「自愿」两个字，我特地给老板画了线。
Erst der EU-Bogen. Zweck der Werbung laut Chef „Umsatz“, laut mir „Miete“.|EU form first. Purpose of ads? The boss put “revenue”. I put “rent”.|Formulaire de l’UE. But de la pub ? Le patron a mis « recettes ». Moi, « loyer ».|Modulo UE. Scopo della pubblicità? Il capo ha scritto «incassi». Io «affitto».|Formulario de la UE. ¿Para qué la publicidad? El jefe puso «ingresos». Yo, «alquiler».|まずEUの書類です。広告の目的に社長は「売上」、私は「家賃」と書きました。|先填欧盟表格。广告用途那栏，老板写「营收」，我写「房租」。
„Alle ablehnen“ kennt der Chef. Von den Lohnanträgen.|Privacy first. The boss knows “Reject all” from pay rise requests.|D’abord la vie privée. « Tout refuser », le patron connaît. Les augmentations.|Prima la privacy. «Rifiuta tutto» il capo lo usa già per gli aumenti.|Primero la privacidad. El jefe ya usa «Rechazar todo» con las subidas de sueldo.|まずは個人情報の確認です。「すべて拒否」は社長が昇給申請でおなじみのボタン。|先谈隐私。「全部拒绝」老板可熟了，每次有人申请加薪就按。
Ohne Werbe-Ja läuft’s auch. Im Dienst getestet.|You can play without agreeing to ads. I tested it on company time.|On peut jouer sans accepter la pub. J’ai testé au bureau.|Si gioca anche senza accettare la pubblicità. Ho provato in orario d’ufficio.|Se puede jugar sin aceptar publicidad. Lo probé en horas de trabajo.|広告に同意しなくても遊べます。勤務時間中に確認しました。|不同意广告也能玩。我上班时亲自试过了。
`)
const privacyRemarks=privacyQuips.map((line,i)=>[['brow','ice','phone','proud','laugh','listen'][i],line])

registerDialogHelp(`
reportToggle|Öffnet das Menü für Fehlermeldungen auf GitHub und das Diagnoseprotokoll.|Open the menu for GitHub bug reports and the diagnostic log.|Ouvrir le menu de signalement sur GitHub et le journal de diagnostic.|Apri il menu per le segnalazioni su GitHub e il registro diagnostico.|Abre el menú de informes de errores en GitHub y el registro de diagnóstico.|GitHub への不具合報告と診断ログのメニューを開きます。|打开 GitHub 问题报告和诊断日志菜单。
reportLink|Öffnet das öffentliche GitHub-Formular in einem neuen Tab. Das Protokoll wird nicht mitgeschickt.|Open the public GitHub issue form in a new tab. The log stays here.|Ouvrir le formulaire public de GitHub dans un nouvel onglet. Le journal reste ici.|Apri il modulo pubblico di GitHub in una nuova scheda. Il registro non viene inviato.|Abre el formulario público de GitHub en otra pestaña. No se envía el registro.|新しいタブで GitHub の公開報告フォームを開きます。ログは送信されません。|在新标签页中打开 GitHub 的公开反馈表单。不会发送日志。
copyLog reportCopy|Kopiert Materialwege, Stillstände und Buchungen dieses Spiels. Es wird nichts verschickt.|Copy this game's material movements, stoppages and payments. Nothing is sent.|Copie les flux de matières, arrêts et paiements de cette partie. Aucun envoi.|Copia flussi di materiali, fermi e pagamenti della partita. Nessun invio.|Copia los movimientos de material, paradas y pagos de la partida. No se envía nada.|このゲームの資材の流れ、操業停止、入出金をコピーします。外部には送信しません。|复制本局的物料流转、停工和收支记录。不会发送任何数据。
aboutPoster menuPoster|Zeigt das ganze Titelbild in Fenstergröße. Mit Esc oder einem Klick kommst du zurück.|See the full cover in the window. Press Esc or click to return.|Affiche l’image en grand. Échap ou un clic pour revenir.|Mostra la copertina a tutto schermo. Premi Esc o fai clic per tornare.|Amplía la portada. Pulsa Esc o haz clic para volver.|タイトル画像を画面いっぱいに表示します。Escキーかクリックで戻ります。|全屏查看封面。按 Esc 键或点击返回。
closePoster|Schließt das Titelbild und kehrt zum vorherigen Fenster zurück.|Close the cover and return to the previous window.|Fermer l’affiche et revenir à la fenêtre précédente.|Chiude la copertina e torna alla finestra precedente.|Cierra la portada y vuelve a la ventana anterior.|タイトル画像を閉じて前の画面に戻ります。|关闭封面并返回上一窗口。
showAbout|Zeigt die Spielinfo und das Interview mit dem Chef und Erna.|See the credits and meet the boss and Erna in the local paper.|Découvrez le jeu et l’interview du patron et d’Erna.|Leggi i crediti e l’intervista al capo e a Erna.|Consulta los créditos y la entrevista con el jefe y Erna.|ゲームの情報と、社長とエルナのインタビューを読みます。|查看游戏信息，读一读老板和埃尔娜的专访。
showImprint|Zeigt Anschrift und E-Mail des Betreibers.|Show the publisher’s address and email.|Afficher l’adresse postale et l’adresse mail de l’éditeur.|Mostra l’indirizzo e l’email del gestore.|Muestra la dirección y el correo del responsable.|運営者の住所とメールアドレスを表示します。|查看运营者的地址和电子邮箱。
privacySettings|Webstatistik und Zeitungswerbung getrennt erlauben oder widerrufen.|Allow or withdraw web analytics and newspaper ads separately.|Autoriser ou refuser séparément les statistiques web et la publicité du journal.|Consenti o revoca separatamente le statistiche web e la pubblicità sul giornale.|Autoriza o revoca por separado las estadísticas web y los anuncios del periódico.|ウェブ統計と新聞広告の同意を個別に変更または撤回します。|分别允许网站统计和报纸广告，或撤回同意。
closeAbout backToMenu closeImprint|Zurück zum Menü. Die Schicht bleibt angehalten.|Return to the menu. The shift stays on hold.|Retour au menu. La production reste en pause.|Torna al menu. Il turno resta in pausa.|Vuelve al menú. El turno sigue en pausa.|メニューに戻ります。操業は一時停止のままです。|返回菜单，生产仍处于暂停状态。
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
