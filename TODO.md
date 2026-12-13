# Factory – Vom ersten Auftrag zum Industrieimperium

Die wichtigste Spielprobe ist der Wechsel von Blechdosen zu Schmuckdosen. Wer gerade Mehrfarblack erforscht hat, soll sehen, wer Schmuckdosen kauft, was die eigene Fabrik dafür braucht und ob sich der Auftrag lohnt.

Die Abschnitte stehen in der empfohlenen Reihenfolge. Abgehakte Punkte wurden im integrierten Spiel geprüft. Die automatisierten Spielproben stehen in `tests/`. Bestehende Funktionen wie Auftragsliste, Forschungsbaum, Maschinenansicht und Probelauf bilden die Grundlage. Zahlen in Beispieltexten dienen der Illustration. Im Spiel zählen die Werte der laufenden Partie.

## 1. Produkte finden und Aufträge annehmen

### 1.1 Ein Weg zu allen Aufträgen

- [x] In der oberen Leiste **Aufträge** eindeutig als Einstieg kennzeichnen. Im vorhandenen Auftragsmenü **Angebote**, **In Produktion** und **Warteliste** direkt anwählbar machen. Die Anzahl offener Aufträge und die nächste gefährdete Frist zeigen.
- [x] Die Bezeichnungen vereinheitlichen. **Angebote** sind verfügbare Kundenaufträge, **Auftragsbuch** zeigt angenommene Aufträge, **Einkauf** führt zu Rohstoffen und Zulieferern. **Tagespreis** kennzeichnet den Verkauf ohne festen Kundenauftrag.
- [x] Die Produktauswahl von **Markt** nach **Angebote** übernehmen. Wer Lackblech für Schmuckdosen betrachtet, soll mit einem Klick zu den Schmuckdosenaufträgen gelangen. Dafür die vorhandene Funktion zum Hervorheben eines Produktangebots nutzen.
- [x] Von einer Presse, einem Lagerplatz, dem Forschungsergebnis und einem Zeitungsartikel zum jeweils gemeinten Produkt springen. Bei der Rückkehr Auswahl, Filter, Listenposition und Kartenausschnitt wiederherstellen.
- [x] Beim Monatswechsel Preise und Verfügbarkeit aktualisieren. Ein Angebot unter dem Mauszeiger darf sich dabei nicht unbemerkt in einen anderen Auftrag verwandeln. Geänderte Konditionen vor der Annahme neu anzeigen.

### 1.2 Gemeinsame Suche und Produktfenster

- [x] Produkte, Zwischenprodukte, Maschinen und Forschungsprojekte mit einer Suche finden. Wortteile und lokale Begriffe berücksichtigen. Bei „Lack“ gehören Mehrfarblack, Lackblech, Lackhülsen und Lackiererei in getrennt beschriftete Treffergruppen.
- [x] Noch gesperrte Produkte im Katalog auffindbar machen. Den frühesten Forschungsbeginn, fehlende Vorstufen und den möglichen Zeitgewinn durch Vorlaufforschung zeigen. Die Bauleiste zeigt weiterhin nur zeitlich verfügbare oder bereits erforschte Maschinen.
- [x] Oben im Produktfenster Bild, Name, Forschungsstand, Nachfrage, Verkaufspreis, geschätzte Stückmarge und Trend zusammenfassen. Die Berechnung der Marge aufklappbar machen.
- [x] Darunter die Produktionskette vom Rohstoff über Zwischenprodukte bis zu den Abnehmern zeigen. Jede Stufe öffnet den passenden Bestand, Zulieferer, Maschinenplatz oder Forschungsweg.
- [x] Für jede benötigte Maschine unterscheiden, ob sie frei, ausgelastet, im Bau, defekt oder noch nicht vorhanden ist. Bei mehreren passenden Maschinen freie Kapazität und Standort zeigen.
- [x] Pflichtanschaffungen und mögliche Eigenfertigung getrennt ausweisen. Bei zukaufbaren Teilen den Preis des Zulieferers, den eigenen Bestand und die Kosten einer eigenen Produktionsstufe gegenüberstellen.
- [x] Vor dem Forschen die voraussichtlichen Entwicklungskosten, Dauer, Maschinenboni und nötigen Investitionen zeigen. Künftige Preise und Erträge als Schätzung kennzeichnen.
- [x] Passende Angebote direkt im Produktfenster anzeigen. Fehlt ein Angebot, den konkreten Grund nennen und je nach Lage **Forschung öffnen**, **Filter zurücksetzen**, **Warteliste zeigen** oder **Zum Tagespreis verkaufen** anbieten.

### 1.3 Durchgängiges Beispiel mit Schmuckdosen

- [x] Im Katalog führt **Schmuckdosen → Forschungsweg** zu **Mehrfarblack**. Ohne Vorlaufforschung gelten als Ausgangswerte 1951, 230 M und vier Monate. Den tatsächlichen Preis und die Dauer mit dem aktuellen Laborpersonal berechnen.
- [x] Beim Abschluss eine einmalige Meldung mit Produktbild und passenden Aktionen zeigen. Bei geschlossenem Fenster bleibt der Hinweis über die Forschung oder die Zeitung erreichbar. Laufende Produktion und Bauplanung bleiben ungestört.
- [x] Für den Meldungstext die Zahl der echten Angebote, den Zustand der Pressen und die vorhandene Abluft prüfen. Eine mögliche Fassung für ein passendes Angebot und eine fehlende Absaugung lautet

  > **Hurra! Wir können Schmuckdosen herstellen!**
  >
  > Ein Kunde sucht einen Lieferanten. Beide Pressen sind einsatzbereit. Beim Lackieren entstehen Abgase. An der Bodenpresse fehlt noch die Absaugung.
  >
  > **[Angebot ansehen]** · **[Produktion vorbereiten]**

- [x] **Angebot ansehen** öffnet die passende Angebotskarte mit Kunde, Stückzahl, Stückpreis, Lieferfrist, geschätztem Gewinn, möglichem Liefertermin und Zahlungseingang. Bei mehreren Treffern führt die Aktion zur gefilterten Liste.
- [x] **Produktion vorbereiten** prüft Lackblech, Lackhülsen, Pressen, Packplätze, Personal und Abluft. Jede offene Position bekommt eine konkrete Aktion. Ein fehlender optionaler Ausbau darf die Auftragsannahme nicht blockieren.
- [x] Für Lackhülsen **Zukaufen** und **Selbst herstellen** vergleichen. Für die Eigenfertigung die Kette Stanzerei → Gehäuse → Lackiererei → Lackhülsen mit den bereits vorhandenen Stationen zeigen.
- [x] Bei mangelhafter Abluft die betroffene Maschine markieren und die Planung von Absaugung, Wanddurchführung, Leitung und Schornstein öffnen. Den Gesamtpreis vor der Beauftragung nennen.
- [x] Wenn die Blechdosen noch laufen, **In Warteliste aufnehmen** mit Startprognose und Frist anbieten. Bei freier Linie **Jetzt annehmen** zeigen. Das Öffnen eines Angebots löst weder Bestellung noch Zahlung aus.
- [x] Bei der ersten Lieferung von Schmuckdosen die Vorkalkulation mit dem Ergebnis vergleichen. Erlös, Kosten, Abzüge und tatsächlichen oder ausstehenden Zahlungseingang getrennt zeigen.

**Spielprobe**

- [x] Mit einer frischen Dosenfabrik ohne Kenntnis der Menüs Schmuckdosen finden, erforschen, die Produktion vorbereiten und den ersten Kunden beliefern.
- [x] Den Ablauf mit bereits erforschtem Mehrfarblack, mit belegtem Labor, ohne Geld, mit deaktiviertem Zukauf und bei laufendem Erstauftrag wiederholen. In jedem Fall ist der nächste sinnvolle Schritt erkennbar.

## 2. Produktionsprobleme erkennen und lösen

### 2.1 Maschinenfenster und Werkzeuge

- [x] Den Kopf des Maschinenfensters mit dem echten Maschinenbild, Namen, laufenden Produkt, Zustand und Auslastung gestalten. Bei Stillstand bleiben Ursache und wichtigste Aktion auch beim Wechsel der Ansicht sichtbar.
- [x] **Betrieb** zeigt Takt, Ein- und Ausgangsbestand, Auslastung, Wartung, Ausschuss und Geschwindigkeit. Bei höherem Tempo den erwarteten Nutzen und die Folgen für Verschleiß und Arbeitsbedingungen anzeigen.
- [x] **Ausbau** bündelt die vorhandenen Maschinenverbesserungen, Prozessforschung und Patente. Zu jeder Verbesserung Wirkung, Voraussetzung, Preis, Dauer und Zustand von „Vorstufe fehlt“ bis „Aktiv“ nennen.
- [x] Forschung und Einbau auseinanderhalten. Nach Werkzeugbau führt die Presse zum Platzieren des Ersatzteillagers. Während des Baus erscheint die Restzeit. Nach der Übergabe zeigt die Presse die verkürzte Wartung an.
- [x] Nur tatsächlich wirksame Verbesserungen empfehlen. Zum Beispiel an Haupt- und Zusatzpacktischen getrennt prüfen, ob Förderband und Robotik dort den Durchsatz verändern.
- [x] **Personal** zeigt Besetzung, Schicht, Eignung, Stimmung, Belastung und fehlende Qualifikationen. **Gespräch**, **Versetzen**, **Schulen** oder **Einstellen** passend zur Situation anbieten.
- [x] Fenster anheftbar machen. Beim Anklicken einer zweiten Maschine beide Ansichten nebeneinander oder auf kleinen Bildschirmen über die Fensterleiste erreichbar halten.
- [x] Häufige Aktionen und ausgewählte Werke als persönliche Schnellzugriffe ablegen lassen. Verknüpfungen nach Verkauf, Umbau oder Laden aktualisieren. Eine verschwundene Maschine darf nie auf ein anderes Objekt verweisen.

### 2.2 Vom Symptom zur Ursache

- [x] Den vorhandenen Materialfluss und den Ratgeber auf dieselbe Ursache verweisen lassen. Eine volle Presse kann etwa auf einen blockierten Wagen, einen vollen Packtisch oder fehlende Abholung zurückgehen.
- [x] Eingänge, Ausgänge und Störungen auf der Karte mit Richtungspfeilen und Symbolen unterscheiden. **Ursache zeigen** springt zur blockierenden Station. **Zurück** bringt den Spieler zur untersuchten Maschine.
- [x] Bei Materialmangel zwischen leerem Lager, ausstehender Lieferung, gesperrtem Lieferanten, fehlendem Geld und abgeschaltetem Teilezukauf unterscheiden. Bereits bezahlte Lieferungen mit Ankunftszeit anzeigen.
- [x] Bei Personalproblemen zwischen unbesetzter Stelle, Pause, Schulung und versperrtem Bedienplatz unterscheiden. Den erreichbaren Arbeitsplatz oder die blockierte Stelle auf der Karte markieren.
- [x] Bei schlechter Luft und Hitze die Quelle, Reichweite der Absaugung und unterbrochene Verbindungen zeigen. Beim Prüfen eines Anschlusses bis zum Schornstein verfolgen können, wo die Verbindung endet.
- [x] Bei kurzfristigen Wartezeiten wie einer bereits laufenden Reparatur die verbleibende Zeit anzeigen. Nur dann zum Eingreifen auffordern, wenn der Spieler etwas verbessern kann.
- [x] Einen Puffer vor dem Engpass empfehlen, wenn die Station auf Material wartet. Bei Rückstau zuerst den Abnehmer prüfen. Zeigen, wenn zusätzliche Lagerfläche lediglich mehr Kapital bindet.
- [x] **Probelauf** um den Vergleich von Durchsatz, Wegstrecke, Wartezeit, Lagerbestand und geschätztem Gewinn erweitern. Ausgangslage und Umbau mit denselben Aufträgen und über denselben Zeitraum vergleichen.
- [x] Nach dem Umbau eine kurze Ergebniszeile anbieten, etwa „Seit dem Umbau liefern wir 23 % mehr Dosen pro Monat.“ Bei zu kurzer Messzeit, verändertem Produkt oder fehlender Vergleichsbasis die absoluten Werte zeigen und die Unsicherheit erklären.

**Spielprobe**

- [x] Im ersten Auftrag von der stehenden Presse zum Wagen im Durchgang gelangen. Zweite Tür und versetzte Pausen als Alternativen vergleichen. Nach der Änderung die tatsächliche Wartezeit und ausgelieferte Menge prüfen.
- [x] Eine Absaugung mit fehlendem Leitungsstück untersuchen, den Fehler im Plan beheben und nach der Montage beobachten, wie der Smog abnimmt. Die Meldung verschwindet, sobald die Ursache behoben ist.

## 3. Aufträge und Investitionen kalkulieren

### 3.1 Realistische Liefertermine

- [x] Pro Angebot frühestmöglichen Produktionsbeginn, erwartete Fertigstellung, Verladung, vertragliche Frist und Zahlungseingang getrennt anzeigen.
- [x] Die Laufzeit aus Restmenge des laufenden Auftrags, Reihenfolge der Warteliste und gemessenem Durchsatz des Engpasses schätzen. Parallel arbeitende Linien nur einbeziehen, wenn sie den Auftrag tatsächlich übernehmen können.
- [x] Fehlende Rohstoffe, Lieferzeiten, laufende Bauarbeiten, geplante Wartungen, Personal und verfügbare Transportkapazität berücksichtigen. Bei einem dauerhaften Stillstand „Termin offen“ samt Ursache anzeigen.
- [x] Für neue Produkte ohne Messwerte mit dem theoretischen Takt beginnen. Sobald reale Daten vorliegen, die Schätzung aktualisieren. Bei schwankendem Durchsatz eine Zeitspanne angeben.
- [x] Vor dem Vormerken klar anzeigen, dass die Frist bereits bei der Annahme läuft. Bei einer drohenden Verspätung den Abzug in M und den verbleibenden Gewinn direkt auf der Angebotskarte zeigen.
- [x] Bei normalen Kundenaufträgen die bestehenden Konditionen vergleichen. Verspätung kostet 20 % des Erlöses. Die einmalige Verlängerung des laufenden Auftrags bringt drei Monate für 8 % Preisnachlass. Tagesverkäufe und verbindliche Ausschreibungen nach ihren eigenen Regeln behandeln.
- [x] Die Erlösprognose an einem Beispiel mit 100 Schmuckdosen zu je 6 M prüfen. Ohne Abzug erhält das Werk 600 M, bei verspäteter Lieferung 480 M und bei Lieferung innerhalb der verlängerten Frist 552 M. Davon die jeweiligen Produktionskosten abziehen, bevor ein Gewinn ausgewiesen wird.
- [x] Beim Umsortieren der Warteliste vorab zeigen, welche anderen Kunden dadurch ihre Ware später erhalten. Verbindliche Zusagen markieren. Vereinbarte Preise und Fristen auch nach Monatswechsel und Neuladen erhalten.
- [x] **Gewinn pro Monat** und **Kurze Laufzeit** auf dieselben Daten stützen wie die Detailkalkulation. Wartezeit und reine Produktionszeit getrennt ausweisen. Die Reihenfolge während der Bedienung stabil halten.

### 3.2 Zukaufen, selbst fertigen oder investieren

- [x] Bei derselben Losgröße den Preis zugekaufter Teile mit Rohstoffen, Energie, Personal, Wartung, Transport und Ausschuss der Eigenfertigung vergleichen. Bereits reservierte Bestände nur einmal einrechnen.
- [x] Zeigen, welche andere Produktion bei Eigenfertigung warten müsste. Zusätzliche Stückmarge und Verlust am Engpass getrennt ausweisen.
- [x] Im Baumenü und beim Probelauf Kaufpreis, Einbau, benötigte Zusatzgeräte, Personal und gebundenes Kapital aufführen. Laufende Kosten von einmaligen Anschaffungen trennen.
- [x] Die Mindeststückzahl aus Investition geteilt durch zusätzliche Ersparnis je Stück berechnen und auf ganze Stücke aufrunden. Die Amortisationsdauer aus Investition und zusätzlichem Monatsgewinn ableiten.
- [x] Eine Beispielrechnung im Vergleich anbieten. Kostet der komplette Ausbau 300 M und spart er nach laufenden Kosten 0,50 M pro Stück, sind 600 Stück nötig. Bei 100 verkauften Stück pro Monat dauert das sechs Monate.
- [x] Wenn die zusätzliche Maschine den Engpass nicht entlastet oder die Nachfrage fehlt, die fehlende Rentabilität erklären. Bei null oder negativem Mehrgewinn keine fiktive Amortisationsdauer anzeigen.
- [x] Unter **Was kann mein Werk noch herstellen?** Produkte nach erwartetem Monatsgewinn sortieren. Vorhandene Maschinen, fehlende Forschung, Spezialmaschinen, Umrüstkosten und verfügbare Nachfrage erklären.
- [x] Vollständige Produkte und Zwischenprodukte gemeinsam vergleichen. Eine Fabrik mit passender Ausstattung kann etwa Autospiegel an andere Werke liefern, bevor sie selbst Autos baut.
- [x] In der Abrechnung zwischen Gewinn und verfügbarem Geld unterscheiden. Zeigen, ob Material, Löhne, Zinsen und Steuern bis zum tatsächlichen Zahlungseingang gedeckt sind.

### 3.3 Wiederkehrende Kunden

- [x] Stammkunden aus wiederholten Lieferungen entwickeln. Zuverlässigkeit, Reklamationen und bisherige Geschäfte im Kundenprofil zeigen.
- [x] Lieferverträge mit festem Preis, Menge je Lieferung, Rhythmus, Laufzeit, Zahlungsziel und Folgen bei Ausfall anbieten. Den Vertrag erst nach ausdrücklicher Annahme aktivieren.
- [x] Die zugesagte Kapazität zukünftiger Lieferungen in der Auftragsplanung berücksichtigen. Bei jeder Einzelbestellung zeigen, ob sie einen Stammkunden gefährdet.
- [x] Vor Vertragsende eine Verlängerung oder Neuverhandlung anbieten. Bei Lieferproblemen frühzeitig auf Alternativen wie Zukauf, andere Linie oder Fristverhandlung hinweisen.

**Spielprobe**

- [x] Einen Eilauftrag hinter zwei laufenden Zusagen kalkulieren. Vor der Annahme erkennen, ob die Frist hält, wer bei einer Umreihung warten müsste und welcher Gewinn nach Abzügen bleibt.
- [x] Ein Ersatzteillager, eine weitere Presse und einen zusätzlichen Packtisch unter denselben Bedingungen vergleichen. Der Vorschlag reagiert darauf, ob Wartung, Pressen oder Verpackung den Durchsatz begrenzen.
- [x] Für einen kostspieligen Spezialbetrieb kleine und große Serien kalkulieren. Prüfen, ob ein Wechsel zwischen Zukauf und Eigenfertigung an der ausgewiesenen Mindeststückzahl nachvollziehbar wird.

## 4. Vom Werkstattbetrieb zum Konzern

### 4.1 Die nächste Entscheidung zur richtigen Zeit

- [x] **Werkstatt** – Die ersten Ziele auf Personal, Wege und die erste bezahlte Lieferung konzentrieren. Am Weihnachtsauftrag zeigen, wie aus einem anderen Hallenlayout eine zusätzliche Lieferung und eine Prämie entstehen.
- [x] **Fabrik** – Beim ersten Engpass die passende Betriebsansicht vorstellen. Nach der ersten Lieferung einen erreichbaren Produktwechsel mit Kosten, Nutzen und einem echten Angebot vorschlagen.
- [x] **Industriebetrieb** – Bei wiederkehrenden Aufgaben passende Automatik und Delegation anbieten. Einkauf, Lieferketten und Finanzierung an einer konkreten Investition erklären.
- [x] **Konzern** – Beim ersten kontrollierten Nachbarwerk zeigen, welche Entscheidungen ab 51 % möglich sind und welche Lieferbeziehungen die beiden Werke wirtschaftlich verbinden.
- [x] **Industrieimperium** – Auf dem Weg zu sieben Mehrheiten den Schwerpunkt auf Strategie, Branchenentwicklung, Marktanteile und Patente legen. Nach dem Titel bleibt das freie Spiel offen.
- [x] Den Ratgeber als freiwillige Hilfe gestalten. Bei mehreren Problemen zuerst die entscheidende Blockade zeigen und die übrigen Hinweise erreichbar halten. Erfahrene Spieler können alle verfügbaren Systeme sofort öffnen.

### 4.2 Führungskräfte mit eigener Handschrift

- [x] Bewerbungen für Führungskräfte mit Porträt, Gehaltsforderung, Erfahrung, Stärken, Schwächen und einer kurzen persönlichen Marotte verfassen. Vor der Einstellung erkennen lassen, wie die Person Entscheidungen trifft.
- [x] **Produktionsleitung** – Schichten, Reihenfolge freigegebener Aufträge und Puffer am Engpass betreuen. Für jede Änderung erklären, welchen Stillstand oder Lieferverzug sie vermeiden soll.
- [x] **Einkaufsleitung** – Lieferanten, Mindestbestände, Preisgrenzen und Alternativen bei Engpässen betreuen. Ein vorsichtiger Einkäufer hält beispielsweise mehr Reserve und bindet dadurch mehr Kapital.
- [x] **Vertriebsleitung** – Aufträge nach Mindestmarge, freier Kapazität und Zuverlässigkeit gegenüber Stammkunden auswählen. Ein ehrgeiziger Vertrieb darf innerhalb des gesetzten Risikorahmens mehr Eilaufträge annehmen.
- [x] **Technische Direktion** – Wartung, Sicherheitsmängel, Umweltauflagen und Investitionsvorschläge betreuen. Den erwarteten Nutzen einer Maßnahme und die erforderliche Stillstandszeit erklären.
- [x] Pro Werk und Aufgabe die Stufen **Selbst entscheiden**, **Vorschläge erhalten** und **Innerhalb der Vorgaben ausführen** anbieten. Manuelle Eingriffe bleiben jederzeit möglich.
- [x] Budgets, Mindestbestände, Mindestmargen und Lieferziele zentral vorgeben und je Werk übersteuern. Bei einer Überschreitung mit Kosten, Auswirkung und Handlungsalternativen Rücksprache halten.
- [x] Bereits eingerichtete Automatiken mit der Delegation abstimmen. Doppelbestellungen, doppelte Wartung und einander widersprechende Weisungen verhindern.
- [x] Entscheidungen in einem kurzen Werksbericht mit Verantwortlichem, Anlass, Kosten und Ergebnis festhalten. Beim Wechsel der Führungskraft zeigen, welche Aufgaben offen bleiben.

### 4.3 Konzernübersicht und Meldungen

- [x] Pro Werk Gewinn, Cashflow, Auslastung, Hauptengpass, offene Liefertermine und anstehende Investitionen in einer vergleichbaren Übersicht zeigen. Ein Klick springt direkt zum betroffenen Werk.
- [x] Bei Übernahmekandidaten neben dem Preis für die Mehrheit auch Rendite, freie Kapazität, passende Vorprodukte und mögliche Transportkosten zeigen. Die Reserve für die nächste Lohnzahlung sichtbar lassen.
- [x] Marktanteile nach Produkt und Branche, wichtige Patente mit Ablaufdatum und langfristige Nachfrageentwicklung gemeinsam zugänglich machen.
- [x] Routineberichte bündeln. Wiederholte Warnungen zur selben Ursache zusammenfassen. Eine dringende Entscheidung zeigt die Folgen des Wartens und führt unmittelbar zur betroffenen Stelle.
- [x] Beim Wechsel zwischen Werken den letzten Kartenausschnitt behalten. Nach einer Rückfrage wieder zur laufenden Verhandlung oder zum zuvor betrachteten Werk zurückkehren.

**Spielprobe**

- [x] Während einer Übernahmeverhandlung mehrere Werke selbstständig nachbestellen und Aufträge abwickeln lassen. Nur eine echte Ausnahme unterbricht die Verhandlung.
- [x] Die Einkaufsgrenze eines Werks absichtlich knapp setzen. Prüfen, ob die Leitung eine begründete Rückfrage stellt, eine einmalige Ausnahme respektiert und danach wieder die ursprüngliche Grenze einhält.

## 5. Die Fabrik lebendiger und lesbarer machen

### 5.1 Waren und Baustellen

- [x] Rohstoffe, Zwischenprodukte und Fertigwaren auf Wagen, Förderbändern, Paletten und Lkw mit wiedererkennbaren Silhouetten darstellen. Eine Übergabe zeigt dieselbe Ware auf beiden Seiten.
- [x] Für jede Produktfamilie passende Verpackungen, Beschriftungen und Farben entwerfen. Bei Schmuckdosen sollen lackierte Deckel und bedruckte Kartons schon beim Herauszoomen von einfachen Blechdosen zu unterscheiden sein.
- [x] Fahrzeugbeladung und Stapelhöhe an die tatsächliche Ladung koppeln. Leere Rückfahrten, Teillieferungen und die letzte Palette eines Auftrags sichtbar unterscheiden.
- [x] Bei Baustellen die vorhandene Montage durch sichtbare Anlieferungen ergänzen. Sockel, Antrieb und Gehäuse einer Presse kommen auf Paletten an, werden abgeladen und in derselben Reihenfolge eingebaut.
- [x] Werkzeuge, Funken, Staub und Gerüste an den jeweiligen Arbeitsschritt binden. Monteure stehen auf freien Flächen und verschwinden bei der Übergabe. Nach dem Laden setzt die Szene in der richtigen Phase fort.

### 5.2 Zustand, Alltag und Epochen

- [x] Wartungszustände durch Ölspuren, stumpfen Lack, Rost, Schmutz und sichtbare Behelfsreparaturen unterscheiden. Die Art des Verschleißes zum Gerät passend gestalten.
- [x] Reinigung entfernt Schmutz, Wartung behebt technische Mängel. Beides in der Animation unterscheidbar machen. Eine kritische Maschine zusätzlich mit Symbol und Zustandsanzeige kennzeichnen.
- [x] Schichtwechsel sichtbar machen. Die ablösende Kraft kommt zum Arbeitsplatz, die bisherige räumt auf und geht zum Ausgang. Feierabendgruppen nutzen die vorhandenen Wege.
- [x] Bei Pausen Brotdosen, Kaffee, Gespräche und kleine Gesten variieren. Häufigkeit und Dauer an die tatsächlichen Pausen, Stimmung und Auslastung koppeln.
- [x] Fassaden, Fenster, Hallenbeleuchtung, Dächer, Arbeitskleidung und Maschinenbedienung über die Jahrzehnte weiterentwickeln. Ältere Anlagen dürfen neben modernen Erweiterungen erkennbar bleiben.
- [x] Den illustrierten Retro-Stil mit individuellen Formen und Materialien beibehalten. Die drei isometrischen Achsen stehen jeweils 120° zueinander. Bewegung, Bodenkontakt und Schatten folgen derselben Projektion.

### 5.3 Lesbarkeit und Leistung

- [x] In der normalen Ansicht dauerhaft schwebende Texte auf ausgewählte Objekte, neue Baustellen und wichtige Störungen begrenzen. Informationen bei Mausberührung, Antippen oder über die passende Betriebsansicht einblenden.
- [x] Bei mehreren Baustellen in einer Reihe einen gemeinsamen Fortschritt anzeigen. Beim Auswählen eines einzelnen Abschnitts bleiben genaue Restzeit und Arbeitsphase zugänglich.
- [x] Bei großer Entfernung zusammengehörige Hinweise bündeln. Beim Heranzoomen Produktdetails, Werkzeuge, Gesichtsausdrücke und kleine Bewegungen ergänzen. Gefahren bleiben auf jeder Zoomstufe erkennbar.
- [x] Fahrzeuge, Menschen, Bäume, Mauern und hohe Maschinen nach ihrem Bodenkontakt sortieren. Bodenmarkierungen liegen unter den Fahrzeugen. Bei verdeckten Objekten hilft eine gezielte Hervorhebung.
- [x] Auf schwachen Geräten zuerst entfernte Effekte und dekorative Animationen reduzieren. Simulationstempo, Eingabereaktion und wichtige Warnungen erhalten.

**Spielprobe**

- [x] Eine Lieferung Schmuckdosen vom Packtisch bis zur Abholung verfolgen und eine verschlissene Presse ohne geöffnetes Eigenschaftenfenster erkennen.
- [x] Eine dichte Halle mit mehreren Baustellen auf Desktop, Telefon und Tablet prüfen. An Kreuzungen, hinter Bäumen und beim Abbiegen auf schwebende Fahrzeuge, falsche Überdeckungen und unlesbare Schilder achten.
- [x] Dieselbe Fabrik in früher und später Epoche vergleichen. Die technische Entwicklung ist auch ohne Blick auf die Jahreszahl erkennbar.

## Gemeinsame Abnahme

- [x] Die zentralen Abläufe mit Maus, Touch und Tastatur prüfen. Für neue Schaltflächen kurze Hilfen zum Zweck, zu den Kosten und zum Grund einer Sperre vorsehen.
- [x] Texte, Zahlen und Maße in Deutsch, Englisch, Französisch, Italienisch, Spanisch, Japanisch und Chinesisch prüfen. Lange Beschriftungen dürfen die wichtigsten Aktionen nicht verdecken.
- [x] Prognosen, Kataloge und Marktvergleiche ohne Änderung an Konto, Beständen, Aufträgen oder Zufallsfolge öffnen können. Nach einer Bestätigung genau einmal buchen.
- [x] Alte Spielstände laden und neue Partien während Warteliste, Forschung, Umbau und delegierten Aufträgen speichern und fortsetzen. Preise, Fristen, Budgets und Verantwortlichkeiten bleiben erhalten.
- [x] Die Spielproben um automatisierte Tests für Berechnungen, Zustandswechsel und Browserbedienung ergänzen. Die bestehenden Tests für Lieferungen, Wirtschaft, Forschung und Spielstände weiter ausführen.
