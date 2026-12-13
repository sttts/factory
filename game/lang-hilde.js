'use strict'

// Reuse the original desk dictionary where a line survived the first edition of the game.
function hildeText(line) {
  const de=line.copy[0]
  return de.startsWith('@')?asides[de.slice(1)]:de
}
for(const line of hildeLines.values()) {
  if(line.copy.length>1) registerLocale(line.copy.join('|'))
  else if(!hildeText(line)) throw Error('Missing Hilde translation '+line.id)
}

registerLocale(`
Was ist wichtig?|What matters today?|Quoi de prioritaire ?|Cosa conta oggi?|¿Qué urge hoy?|今日の要件は？|今天的要事？
Sonst noch etwas?|Anything else?|Autre chose ?|Altro?|¿Algo más?|ほかに伝言は？|还有别的消息吗？
Frühere Notiz|Earlier note|Note précédente|Nota precedente|Nota anterior|前の記録|上一条
Neuere Notiz|Later note|Note suivante|Nota successiva|Nota siguiente|次の記録|下一条
Aus Hildes Kalender|From Hilde's diary|Agenda de Hilde|Agenda di Hilde|Agenda de Hilde|ヒルデの手帳から|希尔德的日程簿
Keine weiteren Nachrichten.|No further messages.|Pas d'autre message.|Nessun altro messaggio.|No hay más mensajes.|ほかに伝言はありません。|没有别的消息。
Sagen Sie, ich bin bei der Bank.|Tell them I'm at the bank.|Dites que je suis à la banque.|Dica che sono in banca.|Diga que estoy en el banco.|銀行に行ったと伝えて。|就说我在银行。
Bis Monatsende gleiche ich aus.|I'll cover it by month end.|Je comblerai le découvert ce mois-ci.|Rientro entro fine mese.|Lo cubro antes de fin de mes.|月末までに穴埋めします。|月底前我会补齐。
`)

registerDialogHelp(`
hilde:today|Hilde prüft, was heute Vorrang hat, und zeigt den passenden Vorgang.|Ask Hilde for today's priority and the file that goes with it.|Hilde vérifie la priorité du jour et ouvre le dossier correspondant.|Hilde controlla le priorità e mostra la pratica di oggi.|Hilde comprueba qué urge hoy y muestra el expediente.|ヒルデが今日の優先事項と関連資料を確認します。|希尔德会查看今天的头等大事和相关记录。
hilde:next|Frag Hilde nach einer anderen aktuellen Nachricht.|Ask Hilde for another current message.|Demande à Hilde si elle a un autre message pour toi.|Chiedi a Hilde se ci sono altri messaggi.|Pide a Hilde otro mensaje de hoy.|ヒルデにほかの新しい伝言を聞きます。|问希尔德还有什么新消息。
hilde:older|Blättere in Hildes Notizen zum damaligen Stand zurück.|Read an older note as it was recorded then.|Relis une ancienne note telle que Hilde l’a consignée.|Rileggi una vecchia nota così come l’ha scritta Hilde.|Lee una nota anterior tal como la anotó Hilde.|記録された当時の内容で前のメモを読みます。|按当时的情况查看更早的记录。
hilde:newer|Blättere vorwärts bis zum jüngsten Gespräch.|Page forward to the latest conversation.|Avance jusqu'au dernier entretien.|Scorri fino al colloquio più recente.|Avanza hasta la conversación más reciente.|最新の会話まで手帳を進めます。|向后翻到最近的对话。
hilde:excuse|Hilde beendet den Anruf mit dieser Ausrede. Der Fehlbetrag bleibt offen.|Hilde ends the call with this excuse. The shortfall remains.|Hilde termine l'appel avec cette excuse. Le découvert reste dû.|Hilde chiude la telefonata con questa scusa. Lo scoperto resta.|Hilde cuelga con esa excusa. El déficit sigue ahí.|この言い訳でヒルデが電話を切ります。赤字は残ります。|希尔德用这个借口挂断电话。缺口仍在。
hilde:promise|Hilde notiert dein Versprechen und prüft beim Monatswechsel den Kontostand. Es wird kein Kredit aufgenommen.|Hilde records your promise and checks the closing balance. No loan is taken.|Hilde note ta promesse et vérifie le solde en fin de mois. Aucun emprunt.|Hilde annota la promessa e verifica il saldo a fine mese. Nessun prestito.|Hilde anota tu promesa y revisa el saldo a fin de mes. No se pide crédito.|ヒルデが約束を記録し、月末に口座残高を確認します。借り入れは行いません。|希尔德记下承诺，月底核对余额。不会自动借款。
hilde:go|Öffnet genau den Vorgang aus Hildes Nachricht, solange er aktuell ist.|Open the exact case in Hilde's message while it's current.|Ouvre le dossier précis du message tant qu'il est d'actualité.|Apri la pratica indicata nel messaggio se è ancora attuale.|Abre el asunto del mensaje si aún está vigente.|伝言が有効な間、該当する案件を開きます。|趁消息有效，打开对应事项。
`)
