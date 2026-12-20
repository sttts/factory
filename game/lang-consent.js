'use strict'

registerLocale(`
Impressum & Datenschutz|Legal notice & privacy|Mentions légales et confidentialité|Note legali e privacy|Aviso legal y privacidad|運営者情報とプライバシー|法律声明与隐私
Datenschutzerklärung|Privacy notice|Politique de confidentialité|Informativa sulla privacy|Aviso de privacidad|プライバシーポリシー|隐私声明
Vorschriften|Compliance|Règlement|Regolamento|Normativa|規則担当|规章制度
Datenschutzeinstellungen|Privacy settings|Paramètres de confidentialité|Impostazioni privacy|Configuración de privacidad|プライバシー設定|隐私设置
Zurück zum Spielmenü|Back to game menu|Retour au menu du jeu|Torna al menù di gioco|Volver al menú del juego|ゲームメニューに戻る|返回游戏菜单
Webstatistik von Cloudflare und Zeitungswerbung von InMobi brauchen jeweils deine Zustimmung. Du kannst ohne beides spielen.|Cloudflare web analytics and InMobi newspaper ads each require your consent. You can play without either.|Les statistiques web Cloudflare et les publicités InMobi du journal exigent chacune ton accord. Tu peux jouer sans les deux.|Le statistiche web Cloudflare e gli annunci InMobi sul giornale richiedono consensi separati. Puoi giocare senza entrambi.|Las estadísticas web de Cloudflare y los anuncios de InMobi en el periódico requieren permisos separados. Puedes jugar sin ambos.|Cloudflare のウェブ統計と InMobi の新聞広告にはそれぞれ同意が必要です。どちらに同意しなくても遊べます。|Cloudflare 网站统计和 InMobi 报纸广告分别需要你的同意。两项都拒绝也能玩游戏。
`)

// Pair each aside with Hilde’s expression without changing the provider’s consent text.
const [privacyIntro,privacyReview,...privacyQuips]=registerLocale(`
Ich mach hier den Papierkram im Spiel. Wir sehen uns noch öfter.|I do the paperwork around here. You’ll be seeing plenty of me.|Je m’occupe de la paperasse du jeu. On va se revoir souvent.|Qui nel gioco sbrigo le scartoffie. Ci vedremo spesso.|Yo llevo el papeleo del juego. Nos veremos a menudo.|ゲームの書類係です。これからよく会いますよ。|游戏里的文书工作归我管。往后咱们常见面。
Hier können Sie Ihre Meinung ändern. Der Chef nennt das „neue Strategie“.|You can change your mind here. The boss calls it “a new strategy”.|Ici, vous pouvez changer d’avis. Le patron appelle ça une « nouvelle stratégie ».|Qui può cambiare idea. Il capo la chiama «nuova strategia».|Aquí puede cambiar de opinión. El jefe lo llama «nueva estrategia».|ここで気が変わっても大丈夫。社長はそれを「新戦略」と呼びます。|您可以在这里改主意。老板管这叫「新战略」。
Erst die Werbefrage. Der Chef hat schon für Sie unterschrieben. Ungültig.|Ads first. The boss signed for you. I tore it up.|D’abord la pub. Le patron a signé pour vous. J’ai déchiré la feuille.|Prima la pubblicità. Il capo ha firmato per lei. Firma nulla.|Primero la publicidad. El jefe ya firmó por usted. Firma nula.|まずは広告の件。社長が代わりに署名しましたが、無効です。|先说广告。老板替您签过字了。我盖了个「无效」。
Erst die Werbung. Die zahlt mein Gehalt mit. Der Chef meint, er wär’s.|First, ads. They help pay my wages. The boss thinks he does.|D’abord la pub. Elle paie une part de mon salaire. Le patron croit que c’est lui.|Prima la pubblicità. Paga parte del mio stipendio. Il capo crede di farlo lui.|Primero la publicidad. Paga parte de mi sueldo. El jefe cree que es él.|まずは広告。私の給料の一部を払ってくれます。社長は自分だと思ってます。|先谈广告。它养活了半个我。老板一直以为是他。
Werbung ist freiwillig. Dem Chef hab ich das Wort unterstrichen.|Ads are optional. I underlined “optional” for the boss.|La pub, c’est facultatif. J’ai souligné le mot pour le patron.|La pubblicità è facoltativa. Per il capo ho sottolineato «facoltativa».|La publicidad es opcional. Al jefe le subrayé «opcional».|広告への同意は任意です。社長用には「任意」に下線を引きました。|广告自愿选择。「自愿」两个字，我特地给老板画了线。
Erst der EU-Bogen. Zweck der Werbung laut Chef „Umsatz“, laut mir „Miete“.|EU form first. Purpose of ads? The boss put “revenue”. I put “rent”.|Formulaire de l’UE. But de la pub ? Le patron a mis « recettes ». Moi, « loyer ».|Modulo UE. Scopo della pubblicità? Il capo ha scritto «incassi». Io «affitto».|Formulario de la UE. ¿Para qué la publicidad? El jefe puso «ingresos». Yo, «alquiler».|まずEUの書類です。広告の目的に社長は「売上」、私は「家賃」と書きました。|先填欧盟表格。广告用途那栏，老板写「营收」，我写「房租」。
„Alle ablehnen“ kennt der Chef. Von den Lohnanträgen.|Privacy first. The boss knows “Reject all” from pay rise requests.|D’abord la vie privée. « Tout refuser », le patron connaît. Les augmentations.|Prima la privacy. «Rifiuta tutto» il capo lo usa già per gli aumenti.|Primero la privacidad. El jefe ya usa «Rechazar todo» con las subidas de sueldo.|まずは個人情報の確認です。「すべて拒否」は社長が昇給申請でおなじみのボタン。|先谈隐私。「全部拒绝」老板可熟了，每次有人申请加薪就按。
Ohne Werbe-Ja läuft’s auch. Im Dienst getestet.|You can play without agreeing to ads. I tested it on company time.|On peut jouer sans accepter la pub. J’ai testé au bureau.|Si gioca anche senza accettare la pubblicità. Ho provato in orario d’ufficio.|Se puede jugar sin aceptar publicidad. Lo probé en horas de trabajo.|広告に同意しなくても遊べます。勤務時間中に確認しました。|不同意广告也能玩。我上班时亲自试过了。
`)
const privacyRemarks=privacyQuips.map((line,i)=>[['brow','ice','phone','proud','laugh','listen'][i],line])

registerDialogHelp(`
privacySettings|Webstatistik und Zeitungswerbung getrennt erlauben oder widerrufen.|Allow or withdraw web analytics and newspaper ads separately.|Autoriser ou refuser séparément les statistiques web et la publicité du journal.|Consenti o revoca separatamente le statistiche web e la pubblicità sul giornale.|Autoriza o revoca por separado las estadísticas web y los anuncios del periódico.|ウェブ統計と新聞広告の同意を個別に変更または撤回します。|分别允许网站统计和报纸广告，或撤回同意。
`)
