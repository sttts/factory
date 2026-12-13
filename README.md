# Factory · Blechstadt

**[Factory im Browser spielen](https://sttts.github.io/factory/)** · [Quellfassung](index.html) · [21 Sekunden aus dem laufenden Spiel](art/03-spiel/erste-schicht.mp4) · [Spielkonzept](CONCEPT.md)

Factory läuft im Browser auf dem Rechner, Tablet und Smartphone. Für Geräte mit wenig Speicher empfiehlt sich die mit `cwebp` gepackte Fassung. Mit `node tools/pack.mjs` baust du die portable Offline-Datei `dist/Factory.html`. Für die Entwicklung kannst du `index.html` mit dem Ordner `game/` öffnen. Diese Fassung lädt die großen Originalgrafiken. Alle Preise sind in fiktiven Mark.

**Sprache wechseln** kannst du über die Weltkugel im Spielmenü ☰ oben links. Zur Wahl stehen Deutsch, English, Français, Italiano, Español, 日本語 und 简体中文 (vereinfachtes Chinesisch). In der Voreinstellung übernimmt Factory die erste unterstützte Sprache deiner Browserliste. Falls keine passt, startet es auf Englisch.

Der Browser merkt sich deine Auswahl unabhängig vom Spielstand. Die erste Option im Sprachmenü stellt die Automatik wieder her. Auch geöffnete Fenster, alte Zeitungsausgaben und Sprechblasen wechseln die Sprache. Alle Übersetzungen sind offline verfügbar.

![Schicht in Blechstadt mit den beiden Pressen und dem Transportwagen](art/03-spiel/engpass.png)

## Deine Firma gründen

Im Firmenregister gibst du deinen Namen und den Firmennamen an und wählst die Branche. Der erste Auftrag, die Rohstoffe und die Maschinen stehen vor der Gründung fest. Alle vier Betriebe starten im November 1950 mit 200 M, zwei Pressen und vorausbezahltem Material. Deine Firmen findest du anschließend im **Spielmenü ☰** oben links.

| Branche | Erster Auftrag | Zusätzliche Maschinen | Nächster Forschungsvorschlag |
|---|---|---|---|
| Verpackung | 120 Blechdosen | – | Werkzeugkästen |
| Metallbau | 84 Werkzeugkästen | Stanzerei und Schweißerei | Stahlträger |
| Holz & Papier | 72 Schnittholz | Gattersäge | Holzstühle |
| Textilien | 60 Stoffballen | Webstuhl | Hemden |

Jede zusätzliche Maschine hat schon eine Bedienkraft. Lieferst du bis Ende Dezember die ersten 24 Stück, gibt es in jeder Branche 32 M extra. Später kannst du weitere Produktionszweige erschließen.

Über **Direktion → Namen ändern** kannst du beide Einträge jederzeit bearbeiten. Das [Schild am Chefbüro](art/03-spiel/firmenschild.png), der Browsertitel und die Aktienurkunde zeigen den aktuellen Firmennamen. In der Zeitung bleiben die Namen vom Tag des Drucks stehen. Bei älteren Spielständen kannst du die Angaben nachholen oder mit **Später** weiterspielen.

## Die ersten drei Minuten

Beim Gründen erklären dir Erna, Karl und die anderen in sieben kurzen Sprechblasen das Werk. Das Dreieck zeigt auf den passenden Knopf. **Weiter** führt zum nächsten Schritt. Mit **×** überspringst du den Rundgang. Neue Fenster, Werkzeuge und Ereignisse wie der erste Stau bekommen weiterhin eigene Tipps.

Das **? im Fenster** zeigt den zugehörigen Tipp erneut. Die Taste **?** macht dasselbe. Beim Bauen holt **? unten rechts** den Bautipp zurück, ohne die Vorschau zu beenden. Im normalen Spiel öffnest du dort die Hilfe. Sie zeigt bereits gelesene Tipps zu laufenden Ereignissen. Hier startest du auch den Rundgang erneut, schaltest automatische Tipps aus oder setzt alle Tipps dieser Firma zurück. Auch bei ausgeschalteten Tipps funktioniert die Hilfe im Fenster. Der Browser merkt sich die gelesenen Tipps pro Firma, unabhängig von den Sicherungspunkten. Bestehende Firmen überspringen beim Update den Rundgang.

Die **Fahne unten neben dem Auftrag** zeigt dir das nächste Ziel. Öffne sie für einen konkreten Vorschlag. Am Anfang kannst du für 25 M einen zweiten Durchgang bauen. Später zeigt sie dir die nächste Forschung oder das Werk, in dem dir der Weg zu 51 % am wenigsten kostet. Du kannst jederzeit andere Pläne verfolgen.

Unter dem Vorschlag kannst du zwischen **Werkstatt**, **Fabrik**, **Industriebetrieb**, **Konzern** und **Industrieimperium** wechseln. Mit **Automatik** zeigt der Ratgeber wieder das Kapitel, das zum Betrieb passt. Wer schon am ersten Tag wissen will, ob sich eine eigene Schweißerei lohnt, kann direkt im Kapitel **Industriebetrieb** nachrechnen.

Beim Start mit **Verpackung** hat die Keksfabrik 120 Blechdosen bestellt. Das erste Blech ist schon bezahlt. Der grüne Lkw bringt es gerade, der rote wartet auf seine Dosen. Die beiden Pressen produzieren je ein Teil pro Dose. Sind bis Ende Dezember die ersten 24 Dosen verladen, zahlt die Keksfabrik 32 M extra. Die Rechnung über alle 120 Dosen folgt beim Versand.

1. Beobachte den Durchgang. Willi und Emil treffen sich dort zum Plaudern. Karl steht mit dem Wagen hinter ihnen. Wenn sich sechs Teile an der Presse stapeln, hält sie an.
2. Tippe auf **Durchgang blockiert** und dann auf **Wagen zeigen**. Mit **Zweiten Durchgang bauen** im Ratgeber bekommt Karl für 25 M eine Abkürzung. Im Auftragsbuch siehst du, wie viele Dosen schon gepresst, verpackt und verladen sind.
3. Probiere bei einem Neustart stattdessen **Belegschaft → Schicht & Lohn → Pausen versetzen**. Vergleiche Wartezeiten, Stimmung und Auslieferung.
4. Unter **Auftrag → Kalkulation** findest du die Vorkalkulation und nach der Lieferung die Abrechnung. Auf der Uhr tickt schon die nächste Lohnzahlung. Ein Klick auf die Münzen führt zum Zahlungskalender.
5. Über **Forschung** kannst du für 90 M das Biegen und Fügen erlernen. Unter **Auftrag → Angebote** vergleichst du den geschätzten **Gewinn / Monat** oder sortierst nach **Kurze Laufzeit**. Mit **Vormerken** kannst du mehrere Aufträge nacheinander annehmen. Lass für den Einkauf und die Löhne noch Geld in der Kasse.

Bei 1× dauert ein Monat eine Minute, ein Jahr zwölf Minuten und ein Jahrzehnt zwei Stunden. Bei 2× dauert der Monat 30 Sekunden und bei 4× noch 15 Sekunden. Bei Normaltempo legt ein Arbeiter rund zwei Felder pro Sekunde zurück. Eine freie Staplerrunde dauert neun Sekunden. Die Pressen brauchen zwei Hübe für ein Teil. Am Packtisch lädt der Fahrer den Wagen paarweise ab.

Im November 2025 feiert das Werk sein 75-jähriges Jubiläum. Du kannst danach beliebig lange weiterspielen. Die erste Million bringt dich auf die Titelseite. Die Firma wird zahlungsunfähig, wenn du nach drei Monaten im Minus die Kasse nicht wieder ausgleichen kannst.

## Vom Dosenfabrikanten zum Industriemagnaten

Übernimm in **sieben Nachbarwerken jeweils mindestens 51 %**. Damit erhältst du den Titel Industriemagnat und kannst weiterspielen. **Werke** zeigt den Fortschritt. Über **Direktion → Anwesen** siehst du, wie sich die [Chefhütte](art/03-spiel/anwesen-0.png) in sechs Stufen bis zum [Schloss mit Park](art/03-spiel/anwesen-5.png) entwickelt. Maßgeblich ist das Firmenvermögen einschließlich gebundener Werte und abzüglich der Schulden.

Öffne **Markt → Im Handel** und klicke auf **Marge**, um die lukrativsten Angebote oben zu sehen. Ein zweiter Klick dreht die Reihenfolge um. **Serienreif** zeigt deine erforschten Produkte, **Ausblick** die späteren Möglichkeiten. Im Suchfeld findest du zum Beispiel mit „Spiegelbeschichtung“ sowohl Rückspiegel als auch Autos.

Wähle ein Produkt. **Forschungsweg** führt zu den fehlenden Verfahren, **Produktkatalog** zu Vorprodukten und den Stückzahlen, ab denen sich eigene Maschinen lohnen. Bei serienreifen Produkten kannst du **Angebot ansehen** oder die **Produktion vorbereiten**. Über **Einkauf** kommst du direkt zu den Lieferanten. Der Pfeil links im Fenstertitel bringt dich zur Auswahl zurück.

**Markt → Marktanteile** zeigt deinen Absatz je Produkt für bis zu zwölf Monate. Den Bericht erreichst du auch im Produktkatalog oder aus der Zeitung. Die erste Lieferung an Krümel geht in die Statistik ein, sobald der Lkw mit dem ganzen Auftrag abfährt. Die Zahlung kann später eintreffen. Zum eigenen Absatz zählen auch beherrschte Zweigwerke. Fahrten zwischen eigenen Werken bleiben außen vor. Auswärtige Verkäufe sind geschätzt.

![Nach dem ersten Auftrag entfallen 120 von 673 verkauften Blechdosen auf das Stammwerk](art/03-spiel/marktanteile.png)

## Bedienung

| Aktion | Bedienung |
|---|---|
| Karte bewegen | Mit Maus oder Finger ziehen oder Pfeiltasten drücken |
| Ausschnitt wählen | Mausrad zum Zeiger, plus und minus unten links, Haus für die Startansicht |
| Zeit anhalten und fortsetzen | Leertaste außerhalb des Baumodus oder Zeitschalter. In der Pause kannst du bauen und disponieren. |
| Knopfhilfe | Mit der Maus kurz auf einem Knopf bleiben oder mit Tab dorthin wechseln. Auf dem Touchscreen eine halbe Sekunde gedrückt halten. Zum Ausführen nochmals kurz tippen. |
| Nachsehen | Maus über ein Objekt bewegen und für die Details klicken. Neue Fenster öffnen sich leicht nach links versetzt. Klicke auf eine Titelleiste, um das Fenster nach vorn zu holen, oder ziehe es zum Vergleichen zur Seite. Bei Platzmangel führen **Zurück** zum vorigen Fenster und **Alle schließen** zur Karte. |
| Bauen | Ganz oben in der linken Leiste öffnet **Bauen** mit dem Hammer den Entwurf. Unter **Bauteile** ein Teil wählen und auf eine Kachel klicken. Für Wege, Straßen, Zäune, Wände und Hallenboden ziehen. Drehe die Vorschau mit Rechtsklick, Leertaste, R oder ↻. Das geht auch beim Versetzen. |
| Umbauen | Im Entwurf ein Objekt anklicken. Den **Doppelpfeil** zum Ziel ziehen oder antippen und dann das Zielfeld wählen. Ziehen daneben verschiebt die Karte. Ein Klick auf freie Fläche hebt die Auswahl auf. Erst **Umbau beauftragen** gibt den Entwurf frei. |
| Baustellen | Die gelben Balken zeigen den Baufortschritt. Klicke eine Maschine an, um die Restzeit zu sehen. Bei Pause ruhen auch die Bauarbeiten. |
| Entwurf prüfen | **Rückgängig** oder Strg+Z bzw. ⌘Z nimmt einen Schritt zurück. **Problem zeigen** springt zur betroffenen Stelle. **Probelauf** vergleicht zwei Kopien der Fabrik. **Umbau beauftragen** bezahlt den gesamten Auftrag. |
| Abbrechen | Esc beendet den Bau oder schließt ein normales Fenster. Ein angefangener Entwurf bleibt bis zum ausdrücklichen Verwerfen erhalten. Bei einer Pflichtentscheidung wartet das Spiel auf deine Antwort. |
| Werkgespräche | Auf eine Sprechblase tippen oder unter **Belegschaft → Werkgespräche** die letzten zwölf Gespräche nachlesen. Ein Porträt öffnet die zugehörige Personalakte. |
| Personal | In die Akte klicken, um Rolle, Lehrgang und Laufweg zu sehen. Bei geöffneter Akte zeigen Punkte den Weg zum Ziel. |
| Klang | Im Spielmenü ☰ oben links auf **Ton aus** klicken. Beim Heranzoomen hörst du den Arbeitstakt und den Zustand der Maschinen. Die Registrierkasse klingelt beim Zahlungseingang. |
| Speichern | Im Spielmenü ☰ oben links wählst du eine Firma oder gründest eine neue. Factory speichert automatisch. |

### Was tun, wenn der Prüfer kommt?

Bei einer neuen Auflage hält die Uhr an. Ernst Recht wird beim Warten rot, doch es entstehen keine Kosten für die Bedenkzeit. Wähle eine Maßnahme oder **Frist annehmen**. Das Spiel merkt sich deine Antwort und das bisherige Tempo. Im Prüfbericht kannst du den Mangel später beheben. Auch im Gespräch beim Nachbarwerk wartet die Uhr bis zur **Rückfahrt**.

Unter **Ansichten** siehst du die dringenden Stellen auf der Karte. **Gefahren** zeigt den Staplerweg in Orange. Für den Zaun brauchst du drei Felder nebeneinander auf demselben grünen Streifen. **Zaun fertigstellen** kauft nur die fehlenden Felder. Bei **Wartung** kannst du die betroffene Presse direkt in Auftrag geben.

### Geschäfte und Fristen

**Aufträge** zeigt unten die Anzahl der laufenden und vorgemerkten Aufträge. Die Uhr zählt bis zur nächsten Lieferfrist, auch wenn dieser Auftrag noch wartet. Klicke oder tippe auf den Eintrag, um alle Lose mit Produktbild, Kunde, Stückpreis und Liefertermin zu sehen. Über **+ Angebote** kannst du weitere Aufträge annehmen.

Die Hauptlinie arbeitet die Liste von oben nach unten ab. Mit **↑** und **↓** verschiebst du Vormerkungen, mit **×** streichst du sie. Zusagen aus Ausschreibungen und Verhandlungen sind verbindlich und lassen sich nur verschieben. Preise und Fristen gelten ab Annahme. Sobald die Liste leer ist, greift wieder die Einstellung **Folgeaufträge automatisch**. Zusatzlinien laufen parallel und erscheinen ebenfalls im Menü.

**Lieferanten** öffnet den Preisvergleich für dein Material. Wähle einen Lieferanten und klicke auf eine Menge mit Gesamtpreis, um zu bestellen. Der Wechsel gilt auch für den automatischen Einkauf. Ein Lkw, der schon unterwegs ist, behält Preis und Liefertermin. Nach dem Wareneingang öffnet **Nachbestellen** direkt das gelieferte Material.

**Forschung** zeigt das laufende Projekt und seinen Fortschritt. Ein Klick zeigt das Projekt im Forschungsbaum oder im Produktkatalog. Sobald der grüne Haken erscheint, führt der Klick zum ersten passenden Angebot, zur Bauvorschau oder zum verbesserten Betriebsbereich. Du entscheidest dort über Kauf und Vertragsabschluss. Ist der letzte Auftrag ausgeliefert und die Liste leer, führt **Aufträge** direkt zu den neuen Angeboten.

Die übrigen Felder zeigen Angebote, Ausschreibungen, Auktionen, Verhandlungen, Übernahmen, Lieferungen, Zahlungseingänge und Kreditraten. Klicke einen Eintrag an, um zum passenden Fenster zu springen. Bei einer **Auktion** landest du direkt auf dem umkämpften Grundstück und kannst nachbieten. Gewinnst du, öffnet **Werk bauen** die Produktwahl. Danach siehst du den Baufortschritt und kommst über **Verwalten** ins neue Werk. Auch nach einer erfolgreichen Übernahme führt der Haken zur Werksverwaltung. Auf kleinen Bildschirmen kannst du seitwärts wischen oder mit **‹** und **›** blättern.

Im Auftragsmenü zeigen die Stückzahlen den Fortschritt pro Linie. Der Balken darunter zeigt, wie viel **Zeit** bleibt. Bei einem Viertel der Laufzeit wechselt er von Türkis auf Gelb, beim letzten Zehntel auf Rot. Die Uhr daneben zeigt Minuten und Sekunden bei deinem aktuellen Tempo. In der Pause steht sie still und zeigt die Restzeit bei Normaltempo. Die Balken für Lieferanten und Forschung füllen sich mit dem Fortschritt.

### Meldungen

Oben rechts zeigt eine kurze Meldung die wichtigste offene Aufgabe und die passende Aktion. Das rote Stoppschild steht für einen Stillstand oder eine unmittelbar fällige Auflage. Ein gelbes Dreieck warnt vor Fristen oder einem Stau. Das blaue Infosymbol zeigt Hinweise, der grüne Haken einen Erfolg. Die Meldung umfasst höchstens zwei Zeilen. Frühere Ereignisse findest du unter **Zeitung → Chronik**. Halte den Mauszeiger über die Meldung oder drücke länger darauf, um den vollständigen Text zu lesen.

### Kassenstand und Cashflow

Oben rechts siehst du dein verfügbares Geld. Darunter steht der **Cashflow der letzten 30 Spieltage**. Die Anzeige wird bei jeder Zahlung aktualisiert. Grün mit Plus bedeutet, dass mehr Geld hereinkam als hinausging. Rot mit Minus zeigt einen Abfluss. Bei null ist die Zeile neutral.

| Nach der Wartung und der Lohnzahlung | Nach Kreditauszahlung und Sondertilgung |
| --- | --- |
| ![Roter Cashflow mit fallendem Pfeil](art/03-spiel/cashflow-minus.png) | ![Grüner Cashflow mit steigendem Pfeil](art/03-spiel/cashflow-plus.png) |

Die Kurve zeigt bis zu **720 Spieltage** (24 Monate). Jeder Punkt summiert die letzten 30 Tage bis einschließlich des jeweiligen Tages. Der letzte Punkt folgt dem aktuellen Betrag. Positive Abschnitte sind grün, negative rot. Fahre mit der Maus über die Kurve oder tippe in der Firmenkasse auf die Kurve, um den Spieltag und den genauen Betrag abzulesen. Der Pfeil vergleicht den aktuellen Cashflow mit dem der 30 Tage davor. Bei einer Verbesserung von −90 M auf −12 M bleibt die Anzeige rot und der Pfeil zeigt nach oben. Auf schmalen Bildschirmen haben Betrag und Pfeil Vorrang.

Tippe auf die [Firmenkasse](art/03-spiel/firmenkasse.png), um beide Beträge und die letzten Buchungen pfenniggenau zu sehen. Maschinenkäufe, Tilgungen und Zinsen zählen mit. Neue Kredite erhöhen den Kontostand. Die Kurve und der Pfeil lassen die Kreditauszahlung außen vor. Die Firmenkasse zeigt in diesem Fall zusätzlich den Wert einschließlich Kredit. Eine offene Rechnung zählt erst bei Zahlung. Bei älteren Spielständen bleiben die früheren Monatswerte erhalten. Tageswerte erscheinen, soweit die Buchungen noch vorliegen. Fehlen die Daten ganz, beginnt die Aufzeichnung mit der nächsten Buchung. Bis beide Zeiträume vorliegen, steht anstelle des Pfeils ein Strich.

### Auf dem Telefon und Tablet

In der [Telefonansicht](art/03-spiel/telefon.png) startet die Kamera näher an den Pressen. Auf dem [Tablet im Querformat](art/03-spiel/tablet.png) siehst du die ganze Halle. Ziehe die Karte mit einem Finger und tippe auf eine Maschine oder eine Person, um ihre Akte zu öffnen. Mit zwei Fingern kannst du gleichzeitig schieben und zoomen. **⌂** bringt dich zurück ins Stammwerk.

Wähle links ein Werkzeug. Im Querformat kannst du in der Leiste scrollen. Tippe auf die gewünschte Kachel oder ziehe einen Weg oder Zaun. Mit **↻** drehst du das Bauteil, mit **×** beendest du den Bau. Setzt du beim Ziehen einen zweiten Finger auf die Karte, verwirft das Spiel die angefangene Strecke ohne Kosten und du kannst den Ausschnitt verschieben.

## Hinhören

Fahr zum Wareneingang und hör auf die Druckluftbremse. Beim Absetzen scheppert das Weißblech, eine Holzkiste poltert. In der Halle unterscheiden sich Pressenhub, Sägeschnitt, Nähmaschine und Drehbank. Eine verschlissene Presse quietscht beim Schlag. Fahrzeuge wandern im Stereo-Panorama mit, an der Ampel fällt die Motordrehzahl. Die Feuerwehr schaltet das Martinshorn bei der Ankunft ab. Bleibst du am Hafen, hörst du zwischen den Hornstößen das Wasser am Kai.

Ein Lkw kann bereits voll beladen vom Hof fahren, während der Kunde noch auf Rechnung kauft. Die Kasse klingelt erst, wenn der Verkaufserlös eingeht. Beim Pausieren verstummen die Betriebe, beim Wechsel in einen anderen Tab auch die Bediengeräusche. Die [23 CC0-Geräusche](game/audio/SOURCES.md) sind in beiden Spielversionen offline enthalten.

## Speichern und weiterspielen

Über **Spielmenü** erreichst du alle Firmen des Browserprofils. Zuletzt gespeicherte Partien stehen oben. Eine neue Seite bietet diese Auswahl direkt an. Beim Neuladen öffnet sich die bisherige Firma. Unter **Neue Firma** kannst du ein weiteres Werk gründen. **Abbrechen** oder **Esc** lässt die bisherige Firma unverändert.

Nur die aktive Seite simuliert und speichert. Beim Wechsel sichert Factory den Stand, bevor die andere Seite die Steuerung übernimmt. Bei Fokusverlust pausiert das Spiel, bei der Rückkehr gilt wieder das gewählte Tempo. Eine manuelle Pause bleibt bestehen. Im Hintergrund vergeht keine Spielzeit.

Die Spielstände liegen im Browserprofil. Auf anderen Geräten, unter einer anderen Webadresse oder in einem privaten Fenster hat das Spiel einen eigenen Speicher. Beim Löschen der Websitedaten gehen die lokalen Spielstände verloren.

### Spielstände über mehrere Versionen

Das [Speicherformat](game/save.js) verwendet JSON mit `format: "factory"` und einer eigenen ganzzahligen `version`. Bestehende Partien öffnen sich beim ersten Update direkt. Die [Browsersitzung](game/session.js) bleibt in `factory-resume`, der Monatsstand in `factory-autosave` und die manuelle Sicherung in `factory-manual`. Neue Firmen bekommen eigene Speicherplätze mit einer eindeutigen Kennung. Automatisch gespeichert wird alle fünf Sekunden und beim Verlassen. Bei alten Spielständen ohne Zeitstempel steht bis zur nächsten Speicherung „Älterer Spielstand“. Beim ersten Start nach einem Update von `factory-1` übernimmt Factory den weiter fortgeschrittenen alten Stand pausiert. Der ursprüngliche Speicherplatz bleibt bei der Übernahme erhalten. Ungültige oder zu neue Sitzungen sind vor automatischem Überschreiben geschützt. Das Wiederherstellungsfenster bietet vorhandene frühere Sicherungen an.

Bei einer inkompatiblen Änderung zuerst einen gespeicherten Stand der bisherigen Fassung als Testdatei ablegen. Dann die Versionsnummer erhöhen, den nächsten Migrationsschritt ergänzen und mit den [Migrationstests](tests/save.test.cjs) alle Vorgänger prüfen. Produkt-, Forschungs- und Werknummern bleiben stabil. Ein reines Grafik- oder Textupdate benötigt keine neue Formatversion.

## Wo lohnt sich ein Zwischenlager?

![Der Teilewagen steckt fest. Das Regal neben der Bodenpresse ist voll.](art/03-spiel/materialfluss.png)

Öffne links **Logistik → Materialfluss & Engpässe**. Die Raute zeigt den vermuteten Engpass der Hauptlinie. Die Automatik prüft jeden Spieltag zuerst auf Stillstände und vergleicht sonst die zuletzt gemessene Auslastung. Ein Klick auf eine Zeile legt den Taktgeber fest. **Automatik** gibt die Auswahl wieder frei.

1. Wähle **Packtisch** und anschließend **Zwischenlager**. In der [Bauvorschau](art/03-spiel/zwischenlager.png) markieren grüne Kreuze die passenden Felder für den gewählten Taktgeber. Die gelbe Linie folgt dem begehbaren Weg. Prüfe unten, welche Station du erreichst. Orange bedeutet, dass der Anschluss fehlt.
2. Ein Regal kostet 45 M, braucht ein Hallenfeld und gibt einer Übergabe im Umkreis von vier Gehschritten zwölf weitere Plätze. Das Regal füllt sich, sobald der normale Vorrat der Station voll ist. Mit Esc beendest du den Bau. Klicke ein leeres Regal an, um es einer anderen erreichbaren Station zuzuordnen oder zu verkaufen.
3. Probiere einen kurzen Stillstand der Pressen. Aus einem vollen Vorrat vor dem Packtisch können die Leute zwanzig Dosen verpacken. Ohne dieses Regal reichen die acht Plätze am Tisch für acht Dosen. Ein Regal vor dem Teilewagen hilft dem Tisch nur, solange der Wagen durchkommt.

| Betriebsart | Wirkung |
|---|---|
| Auf Vorrat | Die Stationen arbeiten bis zur nächsten vollen Übergabe oder bis zum Ende des Auftrags. |
| Engpasstakt | In der Hauptlinie begrenzt der Taktgeber den Bestand vor sich. Der Wagen und unterwegs befindliche Ware zählen mit. Sobald Platz frei wird, dürfen die Pressen nachlegen. Bei den Pressen als Taktgeber regelt das Lager den Rohlingvorrat. |
| Just-in-Time | Ab 1990 nach dem Leitstand für 1.250 M erforschbar, regulär fünf Monate. Nach dem Einschalten bestellt die Einkaufsautomatik kleinere Lose je nach Lieferzeit und Verbrauch. Die Vorfertigung rechnet vorhandene Baugruppen an. Das bindet weniger Geld im Lager, dafür trifft dich ein Lieferausfall früher. |

Die obere Skala an einer Maschine zeigt ihren Zustand. Unter 20 % blinkt ein rotes Ausrufezeichen. Der blaue Balken darunter zeigt die geglättete Auslastung. Fahre mit der Maus über die Maschine, um beide Werte zu lesen.

**[Ernas Schicht im Zeitraffer](art/03-spiel/leerlauf.mp4)** zeigt in elf Sekunden, was bei Leerlauf passiert. Zum Ausprobieren unter **Auftrag → Angebote** die automatischen Folgeaufträge abschalten und das laufende Los beenden. Nach kurzer Pflege und Putzen kommt die Zeitung, später das [Feldbett](art/03-spiel/feldbetten.png). Klicke auf die Person, um ihren Kommentar zu lesen. Beim nächsten Auftrag verschwindet das Bett und Erna bedient wieder die Presse.

## Vom Stammwerk zum Werkverbund

**[20 Sekunden im Industriegebiet](art/03-spiel/industrie.mp4)** führen ins Autowerk, zur [Flugzeugmontage](art/03-spiel/flugzeugwerft.png), an das Ladegleis und zum Werftkai. Die vier Szenen wurden in der Browserfassung mit vorbereiteten Spielzuständen aufgenommen.

![Ein Kombi bringt Weißblech vom Westhafen zum Stammwerk](art/03-spiel/werksverkehr.png)

1. **Bauland** in der linken Bauleiste zeigt zehn Flurstücke rund ums Stammwerk und den Zugang zu sechs weiteren Standorten. Die erste Wiese kostet 140 M. Jedes weitere Grundstück erhöht den Preis um 30 M. Du kannst im Fenster oder direkt auf der Karte kaufen. Die zweite Reihe braucht Anschluss an ein eigenes Grundstück. Ziehe danach über **Halle → Hallenboden** die Erweiterung auf.
2. **Werke** zeigt die Nachbarschaft. Kroll & Söhne im Westhafen walzt Weißblech, Farben Fink im Ostpark liefert Lackblech und Motoren Blitz am Südbahnhof baut Kleinmotoren. Außerdem kannst du das Sägewerk, die Möbelfabrik, das Motorrad- und das Autowerk, die Flugzeugwerft und den Schiffbau am Kai besuchen. Klicke ein Werk an oder wähle **Verhandeln**. Ein Gebot ist verbindlich. Nach vier laufenden Spielsekunden kommt die Zusage oder ein Gegenangebot. Bei Zusage muss der Kaufpreis noch in der Kasse liegen.
3. **Verwalten** zeigt Produktionsmenge, Fixkosten und Bestand eines eigenen Zweigwerks. Du kannst den Betrieb anhalten, um zwei Hallen erweitern und den Verkauf von Überschüssen abschalten. Im Ostpark und am Südbahnhof senkt angeliefertes Weißblech die Materialkosten. Löhne und Materialkosten laufen über die gemeinsame Kasse.
4. **Fuhrpark** verbindet beliebige eigene Standorte. Wähle Abfahrt, Ziel, Material und Kombi für bis zu sechs oder Lastwagen für bis zu 24 Einheiten. **Jetzt losschicken** löst eine Fahrt aus. **Monatlich fahren** richtet eine Linie ein, die bei fehlender Ware, belegtem Fahrzeug oder vollem Ziel wartet. Die Ladung verschwindet am Start aus dem Lager, reserviert Platz am Ziel und steht erst nach der Ankunft zur Verfügung. Mit **Mitfahren** folgt die Kamera dem Wagen. Ziehen oder Zoomen beendet die Verfolgung.
5. Unter **Auftrag → Ausschreibungen** trittst du gegen lokale Anbieter an. Pünktliche Lieferungen stärken den Ruf und die Kundenbeziehung. Ein Nachlass kann den Zuschlag bringen. Danach ist der nächste Produktionsplatz belegt.

### Eine eigene Fabrik auf der grünen Wiese

Öffne **Bauland → Zweigwerk gründen**. Mit **Zeigen** springst du zum Verkaufsschild. 1950 bekommst du Weitblick für 100 M und Birkenhof für 120 M direkt. Plane zusätzlich Geld für die Fabrik ein. Eine Dosenhalle mit 24 Stück Monatskapazität kostet 920 M und anschließend 12 M Fixkosten pro Monat.

In Lindenau wollen auch Farben Fink und das Motorradwerk Kurve die Wiese. **Verbindlich bieten** startet das [Bieterrennen](art/03-spiel/bieterrennen.png). Jedes Gebot lässt die Uhr wieder bei 20 Spielsekunden beginnen. Nach einem Gegenangebot kannst du um 10, 30 oder 100 M erhöhen oder aussteigen. Nur der Gewinner zahlt. Solange die Auktion läuft, führt dich das orange markierte **Bauland** zurück zum aktuellen Preis.

Nach dem Kauf wählst du ein erforschtes Produkt und bestätigst **Werk bauen**. Bis dahin kannst du selbst gekauftes Land für 85 % des Kaufpreises zurückgeben. Das [Zweigwerk](art/03-spiel/zweigwerk.png) öffnet je nach Laune des Bürgermeisters nach einem bis drei Monatswechseln. Den Termin siehst du vor Baubeginn. Es kauft zunächst vor Ort ein und verkauft zum Monatsende. Unter **Werke → Verwalten** kannst du beides ändern. Eine eigene Sägerei kann zum Beispiel per **Fuhrpark** Schnittholz an eine zweite Fabrik für Holzstühle liefern.

### Sprechstunde bei Bruno Stempel

Unter **Werke → Rathaus** oder per Klick auf den [Uhrturm](art/03-spiel/rathaus.png) siehst du, wie der Bürgermeister zu dir steht. Die **Sympathie** gilt dir persönlich. Seine **Laune** schwankt von Monat zu Monat. Bei einem Streik oder einer Betriebsstörung wird Bruno besonders einsilbig. Je besser er gelaunt ist, desto schneller öffnen neue Zweigwerke und desto länger hast du für neue Auflagen der örtlichen Aufsicht Zeit. Schon gesetzte Fristen bleiben bestehen.

Alle drei Spielmonate kannst du eine Aufmerksamkeit mitbringen. Mit einer Schachtel Pralinen für 12 M gewinnst du Bruno für dich. Eine Spende von 40 M an die Feuerwehr verbessert zusätzlich den öffentlichen **Firmenruf**. Der Umschlag für 50 M ist riskant. Anfänglich fliegt er mit 35 % Wahrscheinlichkeit auf und kostet dann weitere 300 M. Vorbelastungen aus anderen Geschäftsbesuchen zählen mit.

Nach einem [Skandal](art/03-spiel/rathausskandal.png) fällt die Sympathie auf null und du behältst nur ein Zehntel deines Firmenrufs. Die Zeitung berichtet, der Aufsichtsrat reagiert bei der nächsten Quartalsprüfung. **Liefere pünktlich und behebe beanstandete Mängel.** In zwölf Monaten ohne offene Beanstandungen gewinnst du Schritt für Schritt Vertrauen zurück. Während dieser Zeit nimmt Bruno nur Feuerwehrspenden an.

### Zum Gespräch ins Nachbarwerk

Öffne **Werke → Verhandeln**. Unter **Geschäftsbesuch** wählst du den Gesprächspartner.

- Beim **Einkauf** des Nachbarn bietest du eigene Ware an. Ist das Lager leer, kannst du einen Lieferauftrag vereinbaren.
- Beim **Vertrieb** kaufst du Material für deine Produktion.
- Bei der **Direktion** verhandelst du über Anteile. Bei einer Absage helfen ein höherer Firmenwert, eine Beteiligung oder ein gutes, bezahlbares Gebot. Wer das Werk schon kontrolliert, kann vor Ort die Produktion umstellen.

Bei einem Termin geht der Chef [vom Büro zum Auto](art/03-spiel/besuch-treppe.png). Du kannst [mitfahren](art/03-spiel/besuch-fahrt.png) oder die Karte selbst bewegen. Nach dem [Empfang](art/03-spiel/besuch-empfang.png) verhandelst du und wählst anschließend **Rückfahrt**. Ein Angebot kann ein Gegenangebot auslösen. Bei einer aufgeflogenen Bestechung verlierst du Geld und Ansehen und bekommst sechs Monate Hausverbot.

### Hinter die Werkstore schauen

Unter **Werke** siehst du schon am Namensschild, was ein Betrieb anbietet. Tippe in der Liste auf das Bild neben dem Namen. Die Blechrolle führt zum Einkauf von Weißblech, das Auto zum Marktvergleich für Autos. Das funktioniert auch ohne Werksführung.

Von der Straße siehst du die Gebäude, die Dienstwagen und die Leute am Tor. Für einen Blick auf die Fertigung gibt es zwei Wege.

- **Werksführung** bieten die Chefs ab 4 von 10 Vertrauen an. Gute Geschäfte und Geschenke unter **Diplomatie** helfen. Fahre zur **Direktion** und wähle im Gespräch **Werksführung** für das gewünschte Werk. Der Besucherpass gilt drei Spielmonate.
- **Bestechen** kostet 30 M. Sprich jemanden mit einer orangefarbenen Sprechblase am Tor an. Gelingt es, öffnet der Kontakt die Halle für bis zu sechs Monate. Wer Sabotage oder Industriespionage beauftragt, verliert den Kontakt. Für 12 M bekommst du einen Bericht ohne Zutritt.

### Eine Beteiligung kaufen

Mit Zutritt kannst du beim **Betriebsbesuch** eine nummerierte Maschine anklicken. Im Autowerk Kolben liefert die Walzstraße zwei Profile, eines für den Stahlbau und eines für den Motorenbau. Die Pfeile und die Tasten unter **Weiterverarbeitung** zeigen dir die nächsten Stationen. Mit **Werk zeigen** kommst du zur Gesamtansicht zurück.

Ab 51 % kannst du die Maschinen einzeln **anhalten** und **einschalten**. Die Übernahme erhält die Zwischenlager und laufenden Arbeiten. Hältst du den Motorenbau an, können die anderen Stationen ihren Teil noch fertigstellen. Das Auto kommt erst aufs Montageband, wenn auch der Motorblock bereitliegt.

Im **Betriebsbesuch** steht die Beteiligung unter den Gesprächsangeboten. Für 25 % an Kroll & Söhne zahlst du im November 1950 zunächst 120 M. Mit 50 % kannst du noch keine Lastwagen losschicken. Die Taste **→ 51 %** zeigt, was dich der Schritt zur Mehrheit jetzt kostet. Hast du schon 50 %, zahlst du nur einen weiteren Prozentpunkt.

- **Bis 50 %** kannst du deine Anteile zum aktuellen Kurs verkaufen. Bei Gewinn schüttet das Werk jeden Monat die Hälfte aus. Mit 25 % gehören dir bei 80 M Gewinn also 10 M. In Verlustmonaten gibt es keine Dividende.
- **Ab 51 %** übernimmst du das Werk dauerhaft. Produktion, Ausbau, Lager und Werksverkehr liegen bei dir. Die übrigen Eigentümer bekommen ihren Anteil am positiven Monatsergebnis. Bei 51 % und 80 M Gewinn gehen 39,20 M an sie. Du kannst bis 100 % aufstocken.
- **Beim Verhandeln** bietest du auf alle noch freien Anteile. Während die Gegenseite rechnet, ruht der Anteilshandel für dieses Werk.

[Das Solarwerk mit 25 % Beteiligung](art/03-spiel/beteiligung.png) zeigt die Buchungen in einer vorbereiteten Browserpartie. Die Betriebsrendite rechnet das geglättete Monatsergebnis auf ein Jahr hoch und setzt es ins Verhältnis zum Wert der Betriebsanlagen. Der Branchenindex zeigt den längerfristigen Einfluss auf Verkaufspreise und Nachfrage. 100 ist der Ausgangswert. Dieselbe Zahl steht bei der Auftragskalkulation im Produktkatalog.

Am [Walzwerk im Westhafen](art/03-spiel/walzwerk.png) siehst du im selben Monat, wie es bei Verlusten aussieht. Achte beim Vorbeifahren auf Auto, Zaun und Denkmal. Das eigene Werk beginnt mit einem Bretterzaun. Bei 2.600 M Firmenvermögen gibt es Eisen, bei 12.000 M Schmiedearbeit und bei 90.000 M Gold. Bei den Nachbarn entscheidet die Betriebsrendite. Ab 1980 kommen Leiterplatten, ab 1994 Solarmodule und ab 2008 Elektroautos aus neuen Werken.

Zwei Jahre vor jeder Neueröffnung siehst du unter **Werke** die [Baustelle](art/03-spiel/baustelle.png). Klicke auf den Rohbau, um im Produktkatalog nachzusehen, welche Teile du dem künftigen Werk anbieten könntest.

### Die eigene Firma an die Börse bringen

Unter **Bank → Börse** kannst du beim [Börsengang](art/03-spiel/boerse.png) 10, 25 oder 51 % verkaufen. Prüfe vor dem Bestätigen den Erlös, den verbleibenden Kreditrahmen und die Dividende. Danach ist ein Handel im Monat möglich. Ein vollständiger Rückkauf beendet die Börsennotierung.

Der Aufsichtsrat bewertet jedes Quartal. Gewinne bringen 15 Vertrauenspunkte, Verluste kosten je nach Streubesitz 12, 20 oder 30 Punkte. Aufgeflogene Bestechungen kosten jeweils weitere 20. Bei null Vertrauen wirst du entlassen und die Partie endet. Die [Regeln im Detail](CONCEPT.md#die-eigene-firma-an-der-börse) enthalten ein Rechenbeispiel.

## Forschen und vorfertigen

Über **Forschung** erreichst du 62 Produkte und zehn technische Verbesserungen. Die [Stammansicht](art/03-spiel/forschungsbaum.png) zeigt 18 Grundlagen. Die Schaltflächen darüber führen zu den weiteren Produktzweigen und zum Gleisanschluss. Gelbe Karten sind verfügbar, grüne bereits erforscht. Kunststofftechnik braucht Mehrfarblack und Biegen und Fügen. Angestellte im Labor verkürzen die Entwicklungszeit. Auch ohne neues Produkt lohnen sich Verbesserungen wie Rollenbahnen, Hebetechnik oder Tourenplanung.

Klicke auf eine Maschine und öffne unter **Ausbau & Forschung** den passenden Forschungsweg. Bei der Bodenpresse führt **Werkzeugbau** zum Ersatzteillager. Das Labor zeigt die fehlenden Schritte mit frühestem Startjahr, Preis und Dauer. Erst **Erforschen** bezahlt den nächsten Schritt. Nach der Forschung kannst du das Lager direkt aus dem Maschinenfenster platzieren. Sobald es fertig ist, dauert eine neue Wartung bei Normaltempo 14 statt 24 Sekunden.

Für Werkzeugkästen kannst du bei **Maschinen** eine Stanzerei und eine Schweißerei bauen. Lass pro Abteilung ein Bedienfeld frei und stelle zusätzliches Personal ein. Die Stanzerei liefert Gehäuse, die Schweißerei macht daraus Rahmen. **Auftrag → Vorfertigung** zeigt die Bestände. Ein Stern kennzeichnet die Teile, die gerade gebraucht werden. Bei fehlenden Teilen bezahlt die Einkaufsabteilung automatisch den Zulieferer. Schalte den Zukauf ab, um ausschließlich eigene Teile zu verwenden. Das Grundmaterial aus dem Markt brauchst du weiterhin.

**Forschen oder warten?** Fünf Jahre nach dem Marktstart wird ein Verfahren kostenlos zum Standard. Das gilt auch für Produkte, Vorstufen und Prozesse wie Just-in-Time. Maschinen und Gebäude musst du weiterhin selbst beschaffen. Im Forschungsbaum und im Markt siehst du beide Termine. Ein Forschungsauftrag lässt sich nur erteilen, wenn er voraussichtlich früher fertig wird.

Mit **Vorlaufforschung** im Markt oder im Labor kannst du zwei bis fünf Jahre vor dem Marktstart beginnen. Wie weit du voraus bist, hängt vom Team im Labor ab. Jedes vorgezogene Jahr kostet 20 % extra. Beispiel Gleisanschluss – mit den nötigen Vorarbeiten und einem starken Team kannst du 1955 losforschen. Ab 1960 gilt der reguläre Preis, ab Januar 1965 hast du das Wissen automatisch.

Nach einem Abschluss erscheint die Patentakte. Weitere Ideen der Beschäftigten findest du unter **Forschung → Patentbüro**. Stelle einen Anwalt ein und melde die Idee innerhalb eines Spieljahrs an. Jeder Anwalt kann einen Antrag gleichzeitig betreuen. Nach zwölf Monaten Prüfung gilt der Schutz zehn Jahre. Ein Produktpatent bringt Alleinvertrieb und 12 % Preisaufschlag. Eine patentierte Maschine oder ein geschütztes Verfahren beschleunigt den betreffenden Arbeitsschritt um 15 %.

### Vom Zulieferer zum Autowerk

![Die Montage läuft neben der Kalkulation des Autoauftrags](art/03-spiel/autowerk.png)

1. Öffne **Forschung → Produktkatalog → Fahrzeuge → Autos**. Links siehst du die benötigten Teile. Klicke auf **Rückspiegel**. Rechts führen die Verbindungen von dort zu Autos, Lastwagen und Elektroautos. Auf das Jahr und die Voraussetzungen kommt es erst an, wenn du ein Produkt erforschen willst.
2. Unter **Spezialmaschinen** vergleichst du Zukauf und eigene Herstellung je Satz. **Rentabel ab** bezieht sich auf den Kauf der noch fehlenden Anlagen. Teile, die du auch in anderen Produkten brauchst, können den Kauf früher lohnend machen. Bei einer vorhandenen Maschine siehst du alle Produkte, für die sie eingesetzt wird.
3. Erforsche Rückspiegel und nimm einen Kundenauftrag an oder wähle **12 × Eigenbedarf**. Damit reservierst du eine Serie für die weitere Verarbeitung. Das Regal fasst 36 fertige Sätze pro Sorte. Eine eigene Serie bringt beim Einlagern kein Geld. Die Montage entnimmt die Teile automatisch. Überschüsse lassen sich im Katalog verkaufen.
4. Vergleiche **Nachfrage**, **technische Schwierigkeit** und **Marge**. Die Marge schätzt den Ertrag für den angebotenen Auftrag vor Zinsen und Steuern. Ungenutzte Kapazität, Störungen und verpasste Fristen können das Ergebnis verschlechtern.

### Güterzüge und Werft

* **Logistik → Gleisanschluss** zeigt den [Güterbahnhof](art/03-spiel/gueterbahnhof.png). Erforsche Rollenbahnen und Hebetechnik. Ab 1960 kostet die Bahnforschung 480 M und dauert regulär vier Monate. Der Bahnhof kostet 540 M. Bestelle ein bis drei Waggons mit je 24 Einheiten. Du erhältst 20 Prozent Mengenrabatt und zahlst 6 M Fracht pro Zug. Bis zum Entladen bleibt der Lagerplatz reserviert.
* **Schutz → Hafen & Umwelt** bringt dich zum [Kai](art/03-spiel/werft.png). Für den Schiffbau brauchst du die passende Forschung und entweder die Werft Anker & Kiel oder ein eigenes Baudock. Nach der Entwicklung des Küstenfrachters lässt sich das Dock für 950 M bauen.
* Im selben Fenster baust du Werksbrunnen, Kläranlage und Rauchfilter. Prüfe den Pegel, die Schmutzfracht und die monatlichen Gebühren. Ab 1970 nimmt die Behörde Proben. Ab 1980 fallen Umweltabgaben an. Im Jahr 2000 verschärft Blechstadt die Regeln. Ein Filter am Schornstein ersetzt die Absaugung in der Halle nicht.

## Das Werk ausbauen

- **Maschine kaufen.** Unter **Maschinen** siehst du die Technik des aktuellen Jahres und eigene frühere Erfindungen. Bei **Labor** fehlt noch die Forschung. **Platzieren** zeigt frei bebaubare Felder und die Grundfläche. Mit **R** oder dem Drehpfeil änderst du die Richtung. Der Klick auf eine gültige Stelle bezahlt eine einzelne Maschine und öffnet ihre Einstellungen.
- **Mehr produzieren.** Plane eine Zusatzpresse und einen Packtisch mit je zwei freien Bedienfeldern. Die Reihenfolge ist egal. Du kannst einen vorhandenen freien Partner auswählen. Erst **Auftrag erteilen** kauft die fehlenden Teile und verbindet die Linie. Drei zusätzliche Kräfte übernehmen Fertigung, Transport und Verpackung. Die Linie arbeitet eigenständig. Das nächste Produkt, Tempo und Wartung stellst du an der Maschine ein. Fertige Lose warten am Seitentor auf den Abholer.
- **Fläche und Lager.** Kaufe angrenzende Parzellen über **Bauland**. Ziehe Hallenboden für neue Maschinen auf. Der Lagerschuppen fasst 180 Einheiten einschließlich Bestellungen, ein Zusatzlager weitere 120. Verkaufe überschüssiges Material über **Markt → Lager**. Unbebaute Parzellen, Einrichtungen und die beiden Gründungspressen lassen sich verkaufen.
- **Sicherheit.** Unter **Ansichten** findest du Verkehr, Wartung, Gefahren, Hitze und Abluft. Drei zusammenhängende Zaunfelder längs der markierten Staplerspur helfen gegen Unfälle. Ziehe sie etwa auf der Hallenseite neben dem schwarz-gelben Streifen. Bei Lack, Kunststoff und Recycling muss jede belastete Linie eine angeschlossene Absaugung im Umkreis von fünf Feldern haben. Unter **Schutz → Absaugung** setzt du die Haube in der Halle und den Schornstein draußen. Du siehst die Leitung, die Durchführung durch die Außenwand und den Gesamtpreis. **Schritt zurück** ändert den letzten Punkt, **Esc** verwirft den Entwurf. Mit **Auftrag erteilen** bezahlst du alle neuen Teile. Ein unfertiger Entwurf bleibt nur bis zum Verlassen der Seite erhalten.
- **Zweite Rampe.** Setze sie am südlichen Hallenrand auf Reihe 10 und ziehe eine Straße vom linken Rampenfeld bis zur Grundstücksgrenze. Wähle Eingang oder Versand für kürzere Lieferzeiten. Die originale Rampe bleibt nutzbar.
- **Leute.** Die ersten neun haben feste Aufgaben. Unter **Belegschaft** findest du Bewerbungen, Lohnverhandlungen, Arbeitszeiten, Raucherregeln und die Nachbesetzung bei Renteneintritt. Eine erreichbare Pausenbank verlegt den Treffpunkt. Im Streik sind Lohnzuwachs, warmes Mittagessen oder Aufschub verhandelbar. Ein Abschluss gilt sechs Monate. Bei zu hoher Belastung riskierst du Ausfälle, Kündigungen und Streik. Bis zu 2.000 Personen stehen auf der Lohnliste. Bei Platzmangel teilt das Spiel die zusätzlichen Kräfte in wechselnde Schichten ein.
- **Zuhören.** Frage in der Personalakte **Wie findest du die Firma?** und hake mit **Und sonst?** nach. Vergleiche die Antwort mit dem, was dieselbe Person unter Kollegen erzählt. Wer das Vertrauen der Leute gewinnen will, sollte sich um ihre Vorschläge kümmern.
- **Finanzen.** Kredite gibt es mit festem oder variablem Zins. Für die Bonität zählen Rücklagen, Verschuldung und ausgefallene Raten. Die Kasse zeigt die Liquidität. Im Büro zählen auch Anlagewerte, Material und Forderungen abzüglich Schulden. Unter **Firmenkasse → Steuern** legst du den gemeldeten Umsatzanteil fest. Die Steuerprüfung berücksichtigt auch frühere Jahre.
- **Zeitung.** Das Tageblatt erscheint monatlich. Die Januarausgabe stellt die neuen Erfindungen des Jahres vor. **Forschungsidee** zeigt ein Projekt, dessen Voraussetzungen deine Firma erfüllt, mit Kosten und Dauer. **Zum Labor** zeigt den passenden Eintrag im Forschungsbaum oder im Produktkatalog. Erst dort gibst du die Forschung in Auftrag.
- **Aus aller Welt** bringt kurze Zeitungsmeldungen aus Politik, Alltag, Sport und Technik von 1950 bis 2026. In ruhigeren Monaten erscheinen gelegentlich datierte Rückblicke. Auch beim Blättern im Archiv passt die Meldung zur Ausgabe.
- **Börsenblatt** im Tageblatt zeigt Kursbewegungen bei Lieferanten, Abnehmern und Konkurrenten. Klicke einen Firmennamen an, um das Werk zu besuchen. **Geld & Handel** zeigt deinen möglichen Kreditzins und die Marge des aktuellen Angebots. Die gedruckten Zahlen bleiben im Archiv erhalten.
- **[Sonderausgaben](art/03-spiel/sonderausgabe.png)** öffnen sich bei wichtigen Ereignissen wie einem Forschungsdurchbruch, einem Streik oder einem Brand. Nach dem Lesen bleiben mindestens sechs Spielmonate und 90 echte Sekunden Ruhe. Das Spieltempo ändert sich nicht. Bei einer offenen Zeitung, einem anderen Fenster, auf Geschäftsreise, beim Bauen, Ziehen oder in der Pause erscheint nur ein rotes **!**. Ein Klick auf **Zeitung** führt zur jüngsten markierten Ausgabe, **Heute** zum aktuellen Blatt. Über die Schaltfläche **Sonderausgaben automatisch öffnen** kannst du dauerhaft auf **Nur markieren** wechseln. Bei Störungen bleibt die Soforthilfe am oberen Bildschirmrand erreichbar.

In der **Firmenkasse → Statistik** siehst du die letzten 24 Monate. Der Überschuss in der Statistik berücksichtigt Verkaufserlöse und laufende Ausgaben. Kredite und Maschinenkäufe siehst du in der Firmenkasse. Die Mengen beruhen auf verpackten Produkten im Stammwerk einschließlich der dortigen Zusatzlinien. Die Direktion zeigt die aktuelle und die nächste von 19 Wohlstandsstufen bis zur Million. Eine Kreditaufnahme allein macht das Büro nicht luxuriöser.

Die [Münzanimationen](art/03-spiel/muenzen.mp4) zeigen jede Zahlung am zugehörigen Ort. Bei einem Eingang fallen Münzen zu einem Stapel zusammen, bei einer Ausgabe fliegen sie auseinander. Eine fertige Dose bringt noch kein Geld. Beim Barverkauf erscheint der grüne Betrag am Lkw, beim Verkauf auf Rechnung erst beim Zahlungseingang im Büro. Ist der Ort verdeckt oder außerhalb des Bildes, erscheint der Betrag unter der Firmenkasse. Gleichzeitige Eingänge und Ausgaben am selben Ort werden getrennt zusammengefasst. Die letzten zehn Einzelbuchungen findest du in der Firmenkasse.

Am rechten Zaun steht der [Dienstwagen](game/sprites/director-car.js) auf dem Platz mit dem Schild **CHEF**. Klicke den Wagen oder das Chefbüro an. **Auto zeigen** bringt dich zum Parkplatz. In der Direktion siehst du, wie viel Firmenvermögen zum nächsten Modell nötig ist. Die [fünf Dienstwagen](art/03-spiel/chefwagen.png) wechseln automatisch, auch bei Verlusten. Ist der Platz in einem älteren Spielstand schon bebaut, parkt der Chef gegenüber auf der anderen Straßenseite.

Am Werkstor stiftet die Belegschaft dem Chef [drei immer größere Denkmäler](art/03-spiel/chefstatue.mp4). Die Steinbüste gibt es ab **12.000 M** Firmenvermögen, die Kupferstatue ab **90.000 M** und die [Goldstatue](art/03-spiel/chefstatue.png) ab **500.000 M**. Zum Monatsende kommt höchstens eine Stufe hinzu, wenn die Stimmung mindestens 60 % beträgt, das Konto gedeckt ist und kein Streik läuft. Die Spende kostet die Firma nichts. Bei Verlusten erscheint wieder die kleinere Figur. Klicke auf den Sockel, um die Widmung zu lesen. **Denkmal zeigen** in der Direktion oder im Zeitungsbericht führt zum Ehrenplatz. Ist er in einem älteren Spielstand schon bebaut, steht die Statue gegenüber.

## Wie die Spielgrafik funktioniert

Die Welt entsteht in jedem Bild aus einzelnen Objekten. In [draw.js](game/draw.js) liegen Projektion, inverse Mauskoordinaten und Zeichenfunktionen. Die drei gleich langen Achsen schließen paarweise 120° ein. Die Zeichenreihenfolge orientiert sich am Fußpunkt. Bäume, Zaunabschnitte, Fahrzeuge und Personen werden einzeln einsortiert. Für Pkw liegt der Fußpunkt auf der Straße zwischen den Achsen.

[Menschen](game/sprites/people.js), [Pressen und Büro](game/sprites/press.js), [Waren](game/sprites/cargo.js), [Fahrzeuge](game/sprites/vehicles.js) und [Gebäudeteile](game/sprites/site.js) werden aus separat beweglichen Teilen gezeichnet. Der Pressenhub folgt der Produktionsphase. Beine, Hände und Wagenräder folgen den zurückgelegten Wegen. Hinzu kommen [17 freigestellte PNGs und die Bildprompts](game/sprites/PROMPTS.md). Die Bilder aus den ersten Stilversuchen werden vom Spiel nicht geladen.

Die [Darstellung](game/view.js) passt Auflösung und Bildrate an die gemessene Last an. Die Zielwerte sind 60, 30 oder 20 Bilder pro Sekunde. Auf Touchgeräten und schwächeren Rechnern startet das Spiel mit 30. Die Zahl der Simulationsschritte bleibt unabhängig davon. In der Pause zeichnet das Spiel die Halle nur bei Änderungen neu. Münzen können dabei weiterfliegen. Der Grafikcache hält die zuletzt verwendeten Flächen für Gebäude, Gelände und Figuren. Sein Limit entspricht bei vier Byte pro Pixel 48 oder 64 MiB. Die sichtbare Zeichenfläche und geladene Bilddateien kommen hinzu.

Der [Werkverbund](game/network.js) führt Fahrtaufträge und Übernahmen aus. [Beteiligungen](game/holdings.js) verbinden Branchenwandel, Kurse, Dividenden und den Wohlstand der Nachbarn. Der [Katalog](game/catalog.js) enthält die Rezepte, die Kalkulation und die Maschinenketten. [Bahn](game/rail.js) und [Umweltbilanz](game/water.js) berücksichtigen die tatsächlichen Lieferungen und Produktionsmengen. [Vorfertigung und Technik](game/technology.js) teilen sich den Maschinenkatalog. Die [Simulation](game/simulation.js) läuft mit 60 festen Schritten pro Spielsekunde. Die [Wegsuche](game/navigation.js) teilt Distanzfelder gleicher Ziele. [Zusatzlinien](game/lines.js), [Betrieb und Belegschaft](game/company.js), [Wirtschaft](game/economy.js) und [Spielstände](game/save.js) lassen sich ohne Browser testen.

Die [Sprachsteuerung](game/i18n.js) übersetzt die Anzeige, einschließlich der Texte aus alten Spielständen. Neue Texte gehören in den passenden Katalog für [Grundspiel](game/lang-core.js), [Fenster](game/lang-windows.js), [Werke und Produktion](game/lang-district.js) oder [Dialoge und Zeitung](game/lang-stories.js). Eigene Kataloge gibt es für [Produkte](game/lang-products.js), [Fertigung](game/lang-industry.js), [Zweigwerke](game/lang-plants.js), [Bahn](game/lang-rail.js) und [Umwelt](game/lang-water.js). Jede Zeile enthält die sieben Sprachfassungen in der Reihenfolge `de|en|fr|it|es|ja|zh`. Platzhalter wie `{0}` und `{1}` können je nach Sprache ihre Position wechseln.

## Prüfen

- `node tools/pack.mjs` baut die portable Datei `dist/Factory.html` aus den aktuellen Quellen. Wenn `cwebp` verfügbar ist, werden die Einzelgrafiken für diese Datei passend zu ihrer Größe im Spiel verkleinert und mit Alphakanal komprimiert. Andernfalls werden die PNGs direkt eingebettet.
- `node --test tests/*.test.cjs` prüft unter anderem die Materialbilanz, Puffer vor verschiedenen Stationen, Just-in-Time, Leerlauf, Türstaus, Abluft, Streiks, Kredit und Steuerprüfung sowie Langzeitpartien einschließlich der Entwicklung und des Verkaufs aller 62 Produkte mit 200 M Startgeld.
- `python3 tests/sound.py --all` prüft das Audiosignal, die Position im Stereobild, die Zuordnung zu den Spielereignissen und das Verstummen in der Pause. Mit `--source` läuft derselbe Test direkt gegen `index.html`.
- `python3 tests/browser.py` benötigt Python mit Pillow für den Pixelvergleich sowie Playwright und dessen lokale Chromium-, WebKit- und Firefox-Browser. Der Test bedient die Oberfläche, baut per Maus, lädt Spielstände, prüft verschiedene Belegschaften, vergleicht auf beiden Straßen die Überdeckung der Pkw durch Baumkronen und schreibt Prüfbilder nach `/private/tmp`. Für die Einzeldatei lautet der Aufruf `python3 tests/browser.py portable --packed`.
- `python3 tests/district.py --all --packed` spielt eine Übernahme inklusive Gegenangebot, Transport, Grundstückskauf, Maschinenbau, Forschung und den Bau eines Zwischenlagers in der Einzeldatei durch.
- `python3 tests/mayor.py --all` besucht das Rathaus, prüft die Bestechungsstrafe, lädt den Spielstand und verfolgt die Berichterstattung und Bewährung bis zur nächsten Spende.
- `python3 tests/land.py --all` prüft das Bieterrennen, den Spielstand nach dem ersten Gegengebot, den Baustart, die ersten Verkäufe und den Direktkauf auf einem schmalen Bildschirm.
- `python3 tests/talk.py --all --packed` prüft die Sprechblasen, das Nachlesen, die Reaktion auf schlechte Arbeitsbedingungen und den Wechsel zwischen den sieben Sprachen.
- `python3 tests/offers.py --all --packed` prüft den Angebotsvergleich, Branchenfilter, die Aktualisierung nach einer Lohnerhöhung und den Weg vom Katalog zum Baudock.
- `python3 tests/industry.py --all --packed` prüft den Produktgraphen, die Eigenbedarfsserie, den Bau von Dock und Kläranlage, die Verschmutzung und das Laden mitten in der Zugentladung.
- `python3 tests/touch.py --all` prüft die mit `cwebp` gepackte Fassung in Chromium und WebKit mit emulierten Telefon- und Tabletgrößen von 320 × 480 bis 1024 × 768. Der Test wechselt alle sieben Sprachen, dreht Bauteile und kontrolliert den Leerlauf in der Pause. Chromium prüft außerdem Zweifingergesten und den Zaunbau. Mit `--capture` entstehen Bildschirmfotos der Telefon- und Tabletansicht.
- `python3 tests/performance.py --slowdown 4` drosselt die CPU für die gepackte Fassung in Chromium. Mit `--device phone` oder `--device tablet` lassen sich dieselben Szenen auf einer emulierten Touchanzeige messen. Für Stammwerk, Übersicht und eine Firma mit 2.000 Beschäftigten erfasst der Test die gezeichneten Bilder pro Sekunde und das erreichte Spieltempo in Prozent. Er prüft außerdem die automatische Anpassung der Auflösung und den Grafikcache bei einem Rundgang durch zwölf Werke über vier Jahreszeiten. Die Messwerte hängen vom Testrechner ab.
- `python3 tests/identity.py --all` prüft das Firmenregister, die Umbenennung, gespeicherte Namen und die Übernahme einer früheren Partie.
- `python3 tests/persistence.py --all` prüft die gepackte Fassung an einer lokalen HTTP-Adresse. Der Test wechselt die Spielversion, schließt und öffnet die Seite, prüft Pause, Tempo, Kamera, konkurrierende Tabs und die Wiederherstellung.
- `python3 tests/languages.py --all --packed` prüft die sieben Sprachen, den Wechsel im laufenden Spiel und das Laden eines Spielstands mit einer anderen Sprache.
- `python3 tests/newspaper.py --all` prüft die Sonderausgaben, Forschungslinks, Ruhezeiten, Markierungen und die Wahl der automatischen Zustellung. Mit `--capture` wird die Januarausgabe 1951 als Bildschirmfoto gespeichert.
- `python3 tests/holdings.py --all` kauft in zwei Schritten 50 %, lädt den Browser neu, übernimmt die Mehrheit und prüft die Statussymbole zweier Werke. Mit `--capture` entstehen die Aufnahmen aus dem Walzwerk und dem Solarwerk.
- `python3 tests/volumes.py --capture` verfolgt die ersten 120 Dosen bis zur Abholung und prüft den Marktbericht. `python3 tests/estate.py` prüft alle sechs Ausbaustufen und den Titel.
- `python3 tests/hints.py --all --packed` prüft die Einführung, erste Ereignisse, die Fragezeichen und getrennte Einstellungen für mehrere Firmen.
- `python3 tests/help.py --all` prüft die Hilfen, einen langen Fingerdruck ohne Kauf und das Speichern einer ausstehenden Entscheidung. `python3 tests/inspection.py --packed --all` prüft Auflagen und Maßnahmen. `python3 tests/guide.py --packed` spielt die ersten Etappen und den Weg zur siebten Mehrheit durch.
- `python3 tests/visits.py --all` lädt die Partie während der Autofahrt, schließt einen Anteilskauf ab und fährt zurück. `python3 tests/board.py --all` prüft den Börsengang, die letzte Warnung und die Abberufung.
- `python3 tests/patents.py --all --packed` prüft die Vorlaufforschung, die Anmeldung mit Anwalt und das Ende der Schutzfrist.
- `python3 tests/monument.py --all` prüft alle drei Statuen, ihre Zeitungsartikel, den Sprachwechsel und den Ersatzstandort bei alten Spielständen. `python3 tests/capture_monument.py` filmt die Enthüllungen mit Chromium und FFmpeg.
- `python3 tests/capture_industry.py` nimmt den Rundgang durch das Industriegebiet aus der gepackten Fassung mit Chromium und FFmpeg auf.
- `python3 tests/capture.py` erzeugt mit Chromium und FFmpeg die 21-sekündige Vorschau und zwei Standbilder unter `art/03-spiel/`. Pro aufgenommenem Bild laufen zwei echte Simulationsschritte.

## Veröffentlichung

Der [Pages-Workflow](.github/workflows/pages.yml) testet die Simulation einschließlich alter Spielstände, baut die portable HTML-Datei und prüft in Chromium das Fortsetzen, die Touchbedienung, Marktanteile, Übernahmen, Chefbesuche, Anwesen, Börsengang, Patente und Zeitung. Nach einem erfolgreichen Lauf auf `main` veröffentlicht GitHub Pages die gepackte Datei als `index.html`. Der Pfad bleibt bei Updates gleich. Pull Requests durchlaufen die Tests ohne Veröffentlichung.

## Umfang dieser Fassung

Das Spiel startet mit einer eingerichteten Fabrik. Die Gründungsmaschinen, das Chefbüro und die Hauptfahrspur haben feste Plätze. Die weiteren Linien sind frei platzierbare Kombinationen aus Presse und Tisch. Die 62 Produkte verwenden jeweils ein Grundmaterial und je nach Rezept Vorprodukte. Große Güter erscheinen in dieser gemeinsamen Endmontage als Modelle. Die Beispielwerke haben eigene Fertigungsszenen. Die Firmen teilen sich die Umweltbilanz, das Gleis und der Werftkai haben feste Standorte. Im Stammwerk sind einzelne Arbeitsplätze, Wege und Übergaben simuliert. Vorprodukte liegen in einem gemeinsamen Bestand je Sorte. Zweigwerke rechnen monatlich ab und lassen sich als ganze Betriebe verwalten und erweitern. Der Werksverkehr teilt sich die öffentlichen Straßen mit Autos und Fahrrädern. Die Ampeln an der Kreuzung regeln die Vorfahrt. Bei Rückstau warten auch Lieferwagen und Chefauto. Die Restzeit einer Fahrt zählt nur bei freier Fahrt weiter. Wetter und Tageslicht sind visuell. Die Personen suchen ihre Wege frei auf dem Raster. Der Spielkalender und die Preise sind für die Simulation erfunden. Die Schwierigkeit über mehrere Jahrzehnte und die Lesbarkeit bei sehr großen Belegschaften lassen sich am besten in längeren menschlichen Spielrunden beurteilen.
