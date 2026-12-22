# Guidance in the first 15 minutes

Build the game with `node tools/pack.mjs`, then run `python tests/guidance-play.py`. Add `--matrix` for all 36 opening shifts. Use `--delay 3` to allow three seconds of thinking time in the short packaging test. Each JSON line records one run. The matrix takes several minutes and runs separately from the short model checks in `tests/briefing.test.cjs`.

## Reading and interruptions

New companies get 90 seconds of active exploration before the first optional hint. A company extra can celebrate the first product during that time. The paper pauses the factory and the hint clock. The next optional hint waits until both the initial 90 seconds and 60 seconds of play after the paper have elapsed. Pausing, leaving the foreground and reloading preserve the remaining time. Changing the simulation speed never shortens it. Player actions and the notification shelf stay available throughout.

Hilde queues topic IDs and reads the current terms when her turn arrives. The floor keeps evidence of unresolved problems while staff work. A completed order or a cleared passage removes the corresponding introduction. Urgent safety issues, binding deadlines and financial emergencies take precedence. An optional bonus stays visible on the business strip.

Hilde waits for a reply while her advice still applies. The card closes automatically when the offer expires or the problem is resolved. An emergency may interrupt a call. When the warning closes, Hilde returns to the previous note if it still applies, even after a reload. Routine floor reports keep gathering evidence while the employee works. Only a problem that still exists needs a visit.

Important calls (rank 70 or higher) and urgent floor reports pause the clock and show a pause badge. Following a link to a decision window preserves the pause. The selected speed, including manual pause, survives the conversation. Routine knocks have a 22-second bar that stops during pause, hover, keyboard focus or an open reminder menu. The clock uses real playing time at every speed.

In the current comparison the active owners open the guide at 22 seconds. The owner who waits loads 12 tins by 121 seconds, the second door allows 28 and staggered breaks allow 24. Both interventions earn the 32 M bonus. The 4× check in `tests/guidance.py` reloads during exploration and follows a bank warning back to the original open route.

## Historical measurement

For build `827152b`, each run began in a fresh Chromium context at 1366 × 820. The owner selected one of four trades and three layouts in the company register. The district seed was 1 and starting cash was 200 M. The script advances the normal 1× simulation in 1/60 s steps, including the foreground visit gate, and checks the actual display every 0.1 s. The clock for reading cards advances by the corresponding simulated interval. The simulation pauses while Playwright uses the displayed buttons so the machine running the test cannot influence reaction time.

Three players use the same district. The first leaves every optional call alone. The novice opens the first contract and confirms a door plan if a worker reports a blocked passage. The experienced player switches off automatic tips, leaving important advice active, and staggers breaks for the same report. In the corner layout both act on the proposed shortcut by ordering a second door. None of the three opens reception first. All hear the patent pitch without filing, decline the individual raise and close the newspaper and winter window. Unexpected blocking decisions fail the test.

## Packaging decision at 121 seconds

With either hint setting, the packing team flagged the blockage after 25 seconds, leaving 95 seconds before the deadline. The player chose a remedy directly from the conversation. The plan preview left cash unchanged and confirmation spent 25 M exactly once.

| Choice | Press outputs | At bench | Packed | Loaded | Premium | Cash | Morale |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ignore | 30, 32 | 25 | 24 | 22 | 0 M | 157.53 M | 78 |
| Second door | 38, 38 | 32 | 30 | 28 | 32 M | 164.42 M | 78 |
| Stagger breaks | 38, 38 | 32 | 30 | 24 | 32 M | 189.42 M | 74 |
| Independent door via the guide at 22 s | 39, 39 | 32 | 32 | 28 | 32 M | 164.43 M | 78 |

The two press outputs are components. At bench counts all pairs handed over, including those packed and loaded. Packed counts the pallets, lift and lorry once each. The independent fix prevented the report entirely.

## Reference runs at 900 seconds

Each split cell reads **ignore / novice / experienced**. Single values apply to all three profiles except the Hilde column, which shows only the experienced player. The other two received the signed order at 2.1 s in every factory. East and Corner refer to Osttor and Winkelbau. Times are seconds since founding, with a dash for no matching call. Calls count distinct presentations of Hilde's or an employee's optional cards. Other counts the separate decisions and automatic windows handled above. Loaded is the 121 s checkpoint. Sold and cash are measured after all 15 minutes.

| Trade | Layout | First Hilde (experienced) | First employee | Calls | Other | Loaded | Sold | Cash (M) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Cans | Row | – | 25 chat | 12 / 8 / 1 | 4 | 22 / 28 / 24 | 180 / 204 / 204 | 340.29 / 357.93 / 382.93 |
| Cans | East | 841.4 order | – | 8 / 8 / 1 | 4 | 33 | 204 | 302.91 |
| Cans | Corner | – | 29.7 shortcut | 12 / 9 / 1 | 4 | 12 / 28 / 28 | 120 / 216 / 216 | 91.87 / 428.17 / 428.17 |
| Toolboxes | Row | 320.7 cash | – | 10 / 10 / 2 | 4 | 24 | 192 | 219.50 |
| Toolboxes | East | 400.5 cash | – | 10 / 10 / 3 | 4 | 24 | 120 | 123.11 |
| Toolboxes | Corner | – | 29.7 shortcut | 15 / 8 / 1 | 4 | 16 / 24 / 24 | 120 / 204 / 204 | 16.13 / 60.64 / 60.64 |
| Timber | Row | 781.4 order | 832 material | 11 / 11 / 4 | 4 | 28 | 187 | 621.43 |
| Timber | East | 600.5 order | – | 9 / 9 / 1 | 4 | 24 | 131 | 241.45 |
| Timber | Corner | – | 29.7 shortcut | 12 / 8 / 1 | 4 | 12 / 27 / 27 | 129 / 187 / 187 | 306.64 / 499.49 / 499.49 |
| Textiles | Row | 781.4 supply | 330.1 chat | 13 / 11 / 4 | 4 | 28 | 191 / 189 / 191 | 714.03 / 584.95 / 623.04 |
| Textiles | East | 602 order | – | 10 / 10 / 2 | 4 | 24 | 130 | 284.31 |
| Textiles | Corner | – | 29.7 shortcut | 11 / 8 / 1 | 4 | 12 / 27 / 27 | 126 / 191 / 191 | 305.61 / 580.02 / 580.02 |

All 36 companies completed the run. Both players who acted on floor reports earned the premium in all 12 factories. The passive player earned it in seven. In the can workshop's row layout, the same blockage returned at 231.2 and 729.1 seconds only for the passive player. All East layouts remained free of floor reports throughout the 15 minutes.

A door was not always worth buying. In the row-layout textile workshop the first blockage came at 330.1 seconds, after the premium. Ordering a door left the company with two fewer units sold and 129.08 M less in cash at the end of the run than leaving the issue alone. This comparison measures sales and liquidity during one opening shift.

## What changed during testing

In `7e7a992` the packaging report arrived at 32.7 s with either hint setting. Immediate action loaded 28 units for the second door or 24 for staggered breaks against 22 without intervention. Waiting just 0.3 s before ordering the same door loaded only 22 units, missing the premium. With four seconds of thinking time only 16 made it onto the lorry. After the timing and dispatch changes, a three-second delay at the new 25-second report still delivered 28 units by the door route and 24 with staggered breaks, with or without tips.

In all 12 original corner-layout runs there was no timely floor report. The four trades loaded only 16, 12, 16 and 16 units. The new shortcut report arrives at 29.7 seconds, leaving 90.3 seconds to act. Ordering the door on row 6 then delivered 28, 24, 27 and 27 units. A separate three-second delay with default tips delivered 28, 24, 25 and 25. The figures describe this district and version. Other districts may differ.

## Joint checks

The integrated run repeated the 36 openings after adding the shortcut follow-up. All 121 s and 900 s sales, cash and premium results in the table were reproduced. The later door proposal now warns that a single delivery may not cover the investment. An accepted door order starts measurement for the reporting packer even when the trolley was moving the whole time. A change of demand during measurement invalidates the comparison.

- `tests/business-advice.test.cjs` checks the four signed contracts, stock already on the way, changes to supplier terms, a lost tab lease, one-time acceptance, linked receipts, debt, board priority and the distinction between own research and common knowledge.
- `tests/guidance.py` exercises the seven translations, keyboard and touch, a 390 px window, all four advice levels, snoozing, restoration, reloading a debt call, switching owners across two tabs and switching companies. A native test dialog stands in for the independently planned statistics survey. This verifies that guidance yields focus and keeps the original call. It does not test a statistics service or collect a choice.
- `tests/guidance-stress.py` covers an occupied desk, a repair in another window, a near miss during a walk, blocked office access, dismissal and replacement of a witness, low trust, staffing, a lorry holding up three lines and a 500-person workforce. A 12 M repair reached the intended secondary line. A complete extraction plan cost 136 M once and reduced the measured temperature from 50 to 27 °C. Discarding the draft returned to the same person for free.
- `tests/briefing.py`, `tests/shortcut.test.cjs` and `tests/interventions.test.cjs` cover editable construction, ordinary worker visits, optional tips paid by the company, save continuity, the packer's identity and measured outcomes. The desk and visits were also exercised in WebKit and Firefox.
- `tests/office-lines.test.cjs` and `tests/floor-lines.test.cjs` check eligibility, translation and rotation. The office pool contains 83 distinct openings across 22 situations, including eight introductions and two premium reminders, plus 20 proposal lines. The workshop pool has 95 observations and 52 proposals across 16 subjects. These are counts of authored lines, with no multiplication for changing names, figures or translations. The opening contract uses its actual tracking and order controls. The five recurring commercial decisions each have eight openings and four proposal lines. Rare reports such as the shortcut have two variants per beat.
