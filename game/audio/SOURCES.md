# Geräusche für Factory

Die 23 Aufnahmen sind unter [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) freigegeben. Alle Ausschnitte sind in [recordings.js](recordings.js) als Base64-kodierte Mono-MP3s abgelegt. Dadurch funktionieren die lokale `index.html` und die gepackte Offline-Datei ohne Webserver oder Verbindung zu den Tonarchiven. Der Browser dekodiert die Aufnahmen erst beim Einschalten des Tons.

[Die Tonmischung](../sound.js) regelt Lautstärke, Stereoposition und Höhenanteil. [Die Spielereignisse](../soundscape.js) bestimmen, welche Aufnahme erklingt. Von der Kamera unabhängige Geräusche wie die Registrierkasse werden direkt in der Tonmischung ausgelöst.

### Werkhalle und Wareneingang

Alle Aufnahmen sind unter [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) freigegeben. Die Ausschnitte wurden in Mono gemischt, gefiltert, auf etwa −3 dB Spitzenpegel gebracht und als MP3 mit 44,1 kHz und 96 kbit/s gespeichert. Die Freesound-Ausschnitte stammen jeweils aus der hochwertigen MP3-Vorschau.

| Spielton | Quellen und Bearbeitung |
|---|---|
| `press.mp3` | [factory2.wav](https://freesound.org/people/viertelnachvier/sounds/249637/) von viertelnachvier, Aufnahme einer Metallstanzerei. Ein Pressenhub ab 4,276 s, verstärkt mit den tiefer gestimmten Aufnahmen `metal_slam_01` und `metal_sheet_02` von rubberduck. |
| `metal.mp3` | [Iron Clang.wav](https://freesound.org/people/Unstableuranium/sounds/98867/) von Unstableuranium und [Clang](https://freesound.org/people/ominouswhoosh/sounds/686649/) von ominouswhoosh, gemischt mit `metal_sheet_02`, `metal_sheet_03`, `metal_sheet_04` und `metal_falling_01` von rubberduck. Die versetzten und unterschiedlich schnell abgespielten Schläge bilden das Absetzen und Nachscheppern der Bleche nach. |
| `wood.mp3` | `wood_hammer_02`, `wood_falling_03` und `wood_slam_04` von rubberduck, gekürzt, zeitlich versetzt und in der Tonhöhe angepasst. |
| `workshop.mp3` | [Lathe Machine](https://freesound.org/people/SoundDesigner0101/sounds/765962/) von SoundDesigner0101 und `sfx100v2_loop_machine_01` aus [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) von rubberduck. Die Maschinen laufen als gemeinsame Schleife mit überblendeten Enden. |
| `tool.mp3` | [OldMachine.wav](https://freesound.org/people/Sclolex/sounds/180503/) von Sclolex, Aufnahme einer alten Drehbank. Ausschnitt ab 2,09 s mit überblendeten Enden. |

Die Metall- und Holzaufnahmen von rubberduck stammen aus [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx).

### Straßenverkehr und Stapler

Den Rückfahrwarner erzeugt [sound.js](../sound.js) direkt im Browser aus einem Grundton und zwei Obertönen. Der Ton setzt weich ein und klingt nach einem kurzen Impuls ab. Stapler, Lkw, Chefwagen, Rettungswagen und Rangierlok unterscheiden sich in Tonhöhe und Takt. Das Spieltempo ändert den Takt nicht.

Die drei Motorschleifen beruhen auf den HQ-Vorschauen von Freesound. Alle vier Originalaufnahmen sind unter [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) freigegeben. Die Ausschnitte wurden gefiltert, an möglichst übereinstimmenden Motorzyklen über 160 ms überblendet und als Mono-MP3 mit 32 kHz, 80 kbit/s und rund −3 dBFS Spitzenpegel gespeichert.

- `car.mp3` · [Old big Toyota car idle](https://freesound.org/people/chiliwau/sounds/772236/) von chiliwau. 4,761 Sekunden Leerlauf eines älteren Toyota. Windgeräusche gedämpft und die unteren Mitten betont.
- `diesel.mp3` · [FORD LTL 9000_engine start and idle.wav](https://freesound.org/people/YellowJacketStudios/sounds/435656/) von YellowJacketStudios. 5,316 Sekunden Leerlauf einer Ford-Sattelzugmaschine der 1980er-Jahre. Den Start und den Türschlag ausgespart, tiefe Motoranteile verstärkt und die Resonanz um 800 Hz abgesenkt.
- `forklift.mp3` · [Forklift sounds](https://freesound.org/people/edtijo/sounds/792874/) von edtijo und [Industrial forklift hydraulics](https://freesound.org/people/peridactyloptrix/sounds/221925/) von peridactyloptrix. 4,374 Sekunden Fahrgeräusch aus der Staplerkabine mit dem Geräusch der arbeitenden Hydraulik gemischt. Tieffrequentes Rumpeln reduziert und die beiden Aufnahmen aufeinander abgestimmt.

### Kasse, Hafen und Feuerwehr

Für die folgenden drei Geräusche wurden die von Freesound bereitgestellten HQ-Vorschauen der unter [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) freigegebenen Aufnahmen verwendet. Die Ausschnitte sind als Mono-MP3 mit 44,1 kHz und rund −3 dBFS Spitzenpegel gespeichert.

- `register.mp3` · [Cha Ching.wav](https://freesound.org/people/deleted_user_96253/sounds/351304/) von deleted_user_96253. 1,325 Sekunden einer alten Registrierkasse mit Schublade und Glocke. Nebengeräusche am Anfang und Ende entfernt, Höhen abgemildert, Ausklang ausgeblendet.
- `ship.mp3` · [Ship Horn - Fog Horn - Cruise Ship Grand Princess](https://freesound.org/people/coalcon/sounds/636075/) von coalcon. 3,140 Sekunden Nebelhorn der Grand Princess. Den gehaltenen Ton in der Mitte per Überblendung gekürzt, tieffrequentes Rumpeln reduziert, den natürlichen Ausklang erhalten.
- `siren.mp3` · [German fire engine](https://freesound.org/people/Breviceps/sounds/465700/) von Breviceps. 1,360 Sekunden Martinshorn einer vorbeifahrenden deutschen Feuerwehr. Einen vollständigen Zweiklang isoliert, Hintergrundgeräusche gefiltert und den Übergang zum nächsten tiefen Ton für die Wiedergabeschleife überblendet.

### Weitere Maschinen, Hafenbecken und Bedienung

Die folgenden Freesound-Aufnahmen wurden aus den HQ-Vorschauen geschnitten, in Mono gemischt und als MP3 mit 32 kHz und 80 kbit/s gespeichert. Hoch- und Tiefpassfilter begrenzen die Nebengeräusche. Bei Papier, Schweißfunken und Wasser wurden die Pegelspitzen abgemildert.

| Spielton | Aufnahme und Verwendung |
|---|---|
| `saw.mp3` | [Vertical Saw Operating, Cutting Wood](https://freesound.org/people/The-Sacha-Rush/sounds/455337/) von The-Sacha-Rush. Schnitt durch Holz für Säge und Hobel. |
| `sewing.mp3` | [Sewing machine](https://freesound.org/people/tutenchwimse/sounds/410616/) von tutenchwimse. Laufende Nähmaschine, langsamer auch für den Webstuhl. |
| `rollers.mp3` | [Workshop polishing machine.wav](https://freesound.org/people/Alex_hears_things/sounds/636859/) von Alex_hears_things. Gleichmäßiger Lauf für Walzen und Bänder. |
| `sparks.mp3` | [Welding_Electric Sparks.wav](https://freesound.org/people/weaveofkev/sounds/396240/) von weaveofkev. Schweißfunken bei Fügearbeiten. |
| `clank.mp3` | [S06-16 Moving large metal objects around in building](https://freesound.org/people/craigsmith/sounds/675484/) von craigsmith. Einzelner Schlag für Metallarbeiten. |
| `rattle.mp3` | [R20-11-Machine with Squeaking Metal Wheels.wav](https://freesound.org/people/craigsmith/sounds/482771/) von craigsmith. Kurzes Quietschen bei Verschleiß. |
| `air.mp3` | [Air Hiss](https://freesound.org/people/Jofae/sounds/367125/) von Jofae. Druckluft an der Rampe und an Maschinen. |
| `harbor.mp3` | [Water sounds in small harbour.wav](https://freesound.org/people/Rimmer/sounds/648339/) von Rimmer. Wasser am Kai. |
| `click.mp3` | [Mechanical switch (latch) 01](https://freesound.org/people/xkeril/sounds/815492/) von xkeril. Tastenschalter. |
| `paper.mp3` | [Paper Page Turn.wav](https://freesound.org/people/bbrocer/sounds/382651/) von bbrocer. Aufschlagen der Zeitung und Stoffballen. |
| `clock.mp3` | [Antique fireplace clock bell one strike](https://freesound.org/people/Kinoton/sounds/347139/) von Kinoton. Uhrschlag zum Monatswechsel. |
| `shutdown.mp3` | [Machinery power down](https://freesound.org/people/dr19/sounds/686697/) von dr19. Auslaufen der Maschinen beim Stromausfall. |

### MP3-Dateien entnehmen

Im Projektverzeichnis schreibt dieser Befehl eine Kopie der einzelnen Tondateien nach `dist/audio/`.

```sh
node --input-type=module <<'JS'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
const source=readFileSync('game/audio/recordings.js','utf8')
const bank=JSON.parse(source.split('const recordings=')[1])
mkdirSync('dist/audio',{recursive:true})
for(const [name,bytes] of Object.entries(bank)) writeFileSync('dist/audio/'+name+'.mp3',Buffer.from(bytes,'base64'))
JS
```
