# Workshop goals and celebrations

The star recommends one next step. A production stoppage takes priority, and the player can still pin a different ambition in Goals & keepsakes. These recommendations never lock construction, investment or research.

## What counts

- The first customer pays 32 M extra as soon as the first 24 units are loaded by the end of December. The full order still has its original due date. This is a rush fee paid to the company.
- The first profitable plant report and a positive operating quarter are separate milestones. The quarter sums operating cash in the three latest closed months. Borrowing, asset transactions and the current partial month do not count. The reserve covers three months without receipts plus purchasing commitments. The half-year comparison uses the six most recent plant results.
- Four deliveries to one customer mean three repeat orders. Five punctual contracts in a row earn a separate certificate. Spot sales do not affect that streak.
- A purchasing lesson counts the first manually ordered receipt against missing material per production run. Automatic deliveries and splitting an order never earn additional credit. Three qualifying deliveries enable an optional purchasing-manager proposal when payroll permits it. The game preserves existing automation settings.
- Staff satisfaction averages three month-end staff surveys. Throughput needs a measured improvement of at least 20% from a nonzero baseline. Capital growth uses the founding net worth, which already includes machines and prepaid stock.
- A second line needs two profitable paid main orders, a positive quarter, a viable lot, staffing and three months of working capital. For a third, first prove profit on both lines, simultaneous production, a positive half-year, an improvement to the existing workshop and demand. A new product on the same table is still one line.

## Visuals and playback

Achievements retain their date, company and results. Newspaper stories take precedence over a second party window for the same achievement, even when the reader prefers bookmarks. The crew cheers once on the shop floor for either channel. The live cheer uses the sound switch. Loading a company restores the album without replaying the party.

When several milestones arrive together, the centred celebration features one photograph, a short scene and a toast. The story stays in place while the player reads. The album button groups all certificates above the current goal, including the dates and financial details. Closing the album returns to the same celebration. Players can drag the title to move it. On small screens the picture shrinks or moves beside the text to keep both actions visible.

Each of the 36 milestones has five illustrated readings in all seven languages. The illustration stays the same for all five. When the party first becomes visible, the game randomly draws a scene and its matching punchline together. A language change translates that same pair. The browser remembers which pairs have appeared across companies, using each once before starting another round and avoiding an immediate repeat. With browser storage disabled the history lasts for the current page. The draw leaves the simulation and company saves untouched.

The eight WebP atlases in `game/feier-1950.webp` through `game/feier-2020.webp` contain four scenes each. The year of the event determines its atlas. The order of certificates in the saved book resolves collisions between preferred subjects. Each group of four uses all four plates.

The illustrations were generated with the built-in Imagegen tool. The following prompt was used once per decade with ERA replaced by the corresponding line below.

> Create one precisely tiled full-bleed 2 by 2 illustrated sprite atlas for a German retro industrial tycoon game, LANDSCAPE 3:2 entire sheet, four independent rectangular landscape scenes with four EXACTLY EQUAL quadrants, cut at 50% x and 50% y, no gutters/margins. No writing or numbers anywhere, no UI, no panel dividers, no logos, no watermark. All four distinct stills depict a joyful small company milestone celebration in a German factory in ERA Each scene MUST include an abundant tray of tiny open-faced sandwiches, sparkling wine and an exuberant adult mixed crew on their break. Lively, beautiful richly painted European comic book realism, friendly satirical caricature, intricate precise fine ink contour, richly shaded hand painted material textures, golden rim light, warm cream highlights, teal shadows, a classic painted 1990s game cover illustration, vividly legible faces and charming details. Keep important action in centre 80% of each quadrant. Top left workshop scene: medium close-up of laughing machinists toasting a mechanic on the shop floor near a stopped press, oily blue overalls, cork pops into the air. Top right sales scene: celebratory loading crew at sunny red brick loading dock and period truck, worker sitting on a crate proudly presenting the platter of canapes as friends applaud, streamers. Bottom left financial victory: comic round boss with huge curled black moustache in navy suit and red tie, his shrewd auburn-haired secretary in cat-eye glasses and elegant burgundy jacket brandishing a receipt book, raising their glasses with workers in a glass mezzanine office. Bottom right team celebration: wider shot, factory canteen full of joyful employees, colleagues lift a female mechanic on their shoulders over a buffet table, triangular pennants and confetti. No unsafe operation of equipment. Ensure anatomically correct hands, varied natural poses.

- 1954. Riveted mint green cast iron and flywheels, red brick clerestory, round cream delivery van, pin curls and rolled blue sleeves, hand tally, wood radio.
- 1965. Midcentury mod; turquoise enamel drill press, orange lunch wall, boxy cream van, beehive hair, paisley headscarves, narrow ties, transistor radio.
- 1976. Burnt orange and avocado presses, steel shelves, seventies mustard van, moustaches, wide shirt collars, feathered hair, tinted glasses and flares, striped wallpaper.
- 1986. Blue CNC cabinets, beige CRT glowing green, forklift with yellow frame, big shoulder pads, permed hair, thick aviator glasses, boombox, magenta and cyan party streamers.
- 1996. Early industrial robot, boxy off-white CRT colour computer, teal uniforms with purple piping, short spiked hair, plaid shirts, 90s dark blue delivery van.
- 2006. Silver factory robots, flip phones, gelled hair, bright green work jackets, flat silver LCD machines, a CD stereo by the catering table, red panel van.
- 2016. Glass atrium, white clean manufacturing equipment, red collaborative robot, high vis orange vests, hipster beards, one woman taking a smartphone group selfie, solar roof.
- 2025. Very modern workshop in reused brick hall, turquoise cobots, electric cargo bikes, electric van, green roof, modern coveralls with reflective seams, diverse crew with contemporary hairstyles.

The cheering recording and processing details are listed in [the sound credits](../game/audio/SOURCES.md).

Run `node --test tests/stability.test.cjs` for operating evidence and purchasing. After `node tools/pack.mjs`, run `python tests/celebrations.py --capture` for the desktop and touch checks and `python tests/goal-journey.py` for two 15-minute routes.
