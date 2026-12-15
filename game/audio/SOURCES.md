# Sound effects for Factory

All 24 recordings are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). [recordings.js](recordings.js) stores the clips as Base64-encoded mono MP3s. Both the local `index.html` and the packaged offline game work without a web server or a connection to the sound archives. The browser decodes the clips when you turn on sound.

The [mixer](../sound.js) controls volume, stereo position and treble. [Game events](../soundscape.js) determine which recording plays. The mixer triggers sounds that are independent of the camera, such as the cash register, directly.

### Workshop celebrations

- `cheers.mp3` · [Crowd cheering and applauding](https://freesound.org/people/HowardV/sounds/264377/) by HowardV. First 3 seconds, 100 Hz high-pass filter, 1.02 s fade-out, mono 32 kHz MP3.

### Shop floor and receiving

All recordings are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The clips were mixed down to mono, filtered, normalized to a peak of about −3 dB and encoded as 44.1 kHz MP3s at 96 kbit/s. The Freesound clips use the high-quality MP3 previews.

| Game sound | Sources and processing |
|---|---|
| `press.mp3` | [factory2.wav](https://freesound.org/people/viertelnachvier/sounds/249637/) by viertelnachvier, recorded at a metal stamping plant. One press stroke starting at 4.276 s, reinforced with lower-pitched versions of rubberduck’s `metal_slam_01` and `metal_sheet_02`. |
| `metal.mp3` | [Iron Clang.wav](https://freesound.org/people/Unstableuranium/sounds/98867/) by Unstableuranium and [Clang](https://freesound.org/people/ominouswhoosh/sounds/686649/) by ominouswhoosh, mixed with rubberduck’s `metal_sheet_02`, `metal_sheet_03`, `metal_sheet_04` and `metal_falling_01`. Staggered impacts at different speeds recreate the sound of sheet metal landing and rattling as it settles. |
| `wood.mp3` | Shortened, staggered and pitch-shifted clips of rubberduck’s `wood_hammer_02`, `wood_falling_03` and `wood_slam_04`. |
| `workshop.mp3` | [Lathe Machine](https://freesound.org/people/SoundDesigner0101/sounds/765962/) by SoundDesigner0101 and `sfx100v2_loop_machine_01` from [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) by rubberduck. Both machines play in a single loop with crossfaded ends. |
| `tool.mp3` | [OldMachine.wav](https://freesound.org/people/Sclolex/sounds/180503/) by Sclolex. A recording of an old lathe, starting at 2.09 s with crossfaded ends. |

The metal and wood recordings by rubberduck come from [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx).

### Road traffic and forklifts

[sound.js](../sound.js) generates the reversing alarm in the browser using a fundamental and two overtones. Each short pulse fades in and out. Forklifts, trucks, company cars, ambulances and the switching locomotive each have their own pitch and cadence. Game speed leaves the cadence unchanged.

The three engine loops use high-quality Freesound previews. All four originals are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The clips were filtered, crossfaded over 160 ms at closely matching engine cycles and saved as mono MP3s at 32 kHz and 80 kbit/s with peaks around −3 dBFS.

- `car.mp3` · [Old big Toyota car idle](https://freesound.org/people/chiliwau/sounds/772236/) by chiliwau. An older Toyota idling for 4.761 seconds, with reduced wind noise and a boost to the low mids.
- `diesel.mp3` · [FORD LTL 9000_engine start and idle.wav](https://freesound.org/people/YellowJacketStudios/sounds/435656/) by YellowJacketStudios. A 1980s Ford tractor unit idling for 5.316 seconds. The edit removes the engine start and door slam, boosts the low end and cuts resonance around 800 Hz.
- `forklift.mp3` · [Forklift sounds](https://freesound.org/people/edtijo/sounds/792874/) by edtijo and [Industrial forklift hydraulics](https://freesound.org/people/peridactyloptrix/sounds/221925/) by peridactyloptrix. A 4.374-second mix of driving sounds inside the cab and the hydraulics at work. The edit reduces low-frequency rumble and balances the two recordings.

### Cash register, harbor and fire brigade

These three effects use high-quality Freesound previews of recordings released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The clips are mono MP3s at 44.1 kHz with peaks around −3 dBFS.

- `register.mp3` · [Cha Ching.wav](https://freesound.org/people/deleted_user_96253/sounds/351304/) by deleted_user_96253. An old cash register drawer and bell, 1.325 seconds. The edit trims noise at both ends, softens the highs and fades out the tail.
- `ship.mp3` · [Ship Horn - Fog Horn - Cruise Ship Grand Princess](https://freesound.org/people/coalcon/sounds/636075/) by coalcon. The foghorn of the Grand Princess, 3.140 seconds. A crossfade shortens the sustained note. The edit reduces low rumble and preserves the natural decay.
- `siren.mp3` · [German fire engine](https://freesound.org/people/Breviceps/sounds/465700/) by Breviceps. A passing German fire engine, 1.360 seconds. The loop isolates one complete two-tone siren cycle, filters background noise and crossfades into the next low note.

### Other machinery, harbor basin and controls

The following Freesound clips use high-quality previews mixed down to mono and saved as MP3s at 32 kHz and 80 kbit/s. High-pass and low-pass filters reduce background noise. The paper, welding and water clips also have softer peaks.

| Game sound | Recording and use |
|---|---|
| `saw.mp3` | [Vertical Saw Operating, Cutting Wood](https://freesound.org/people/The-Sacha-Rush/sounds/455337/) by The-Sacha-Rush. Wood cutting for the saw and planer. |
| `sewing.mp3` | [Sewing machine](https://freesound.org/people/tutenchwimse/sounds/410616/) by tutenchwimse. Sewing machine in motion. A slower version accompanies the loom. |
| `rollers.mp3` | [Workshop polishing machine.wav](https://freesound.org/people/Alex_hears_things/sounds/636859/) by Alex_hears_things. Steady motion of rollers and conveyor belts. |
| `sparks.mp3` | [Welding_Electric Sparks.wav](https://freesound.org/people/weaveofkev/sounds/396240/) by weaveofkev. Welding sparks during assembly. |
| `clank.mp3` | [S06-16 Moving large metal objects around in building](https://freesound.org/people/craigsmith/sounds/675484/) by craigsmith. A single impact for metalworking. |
| `rattle.mp3` | [R20-11-Machine with Squeaking Metal Wheels.wav](https://freesound.org/people/craigsmith/sounds/482771/) by craigsmith. A short squeak as parts wear out. |
| `air.mp3` | [Air Hiss](https://freesound.org/people/Jofae/sounds/367125/) by Jofae. Compressed air at the loading bay and on machinery. |
| `harbor.mp3` | [Water sounds in small harbour.wav](https://freesound.org/people/Rimmer/sounds/648339/) by Rimmer. Water lapping against the quay. |
| `click.mp3` | [Mechanical switch (latch) 01](https://freesound.org/people/xkeril/sounds/815492/) by xkeril. Push-button switch. |
| `paper.mp3` | [Paper Page Turn.wav](https://freesound.org/people/bbrocer/sounds/382651/) by bbrocer. Opening the newspaper and handling fabric bales. |
| `clock.mp3` | [Antique fireplace clock bell one strike](https://freesound.org/people/Kinoton/sounds/347139/) by Kinoton. Clock chime at the turn of the month. |
| `shutdown.mp3` | [Machinery power down](https://freesound.org/people/dr19/sounds/686697/) by dr19. Machinery winding down in a power cut. |

### Extract the MP3 files

Run this command from the project root to write a copy of each audio file to `dist/audio/`.

```sh
node --input-type=module <<'JS'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
const source=readFileSync('game/audio/recordings.js','utf8')
const bank=JSON.parse(source.split('const recordings=')[1])
mkdirSync('dist/audio',{recursive:true})
for(const [name,bytes] of Object.entries(bank)) writeFileSync('dist/audio/'+name+'.mp3',Buffer.from(bytes,'base64'))
JS
```
