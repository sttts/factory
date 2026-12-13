# From the first hire to a group of factories

The most useful decision in the first two minutes is still what to do about the blocked doorway. A second door buys capacity. Staggering breaks saves 25 M and costs morale. Neither requires a pay review.

## Finding a plant

Open **Surroundings** to locate headquarters or scroll down to owned plants and neighbours. Select **Group overview** for the **Plants** tab. Its first entry is the main plant. **Locate plant** keeps the report visible. Open **Acquisition targets** and select **Negotiate** to go straight to the amount. Return to the same map, list and scroll position. A Market search for “Blech” stayed intact underneath the atlas in the desktop and phone playthroughs.

[Group overview](../art/03-spiel/plants.webp) · [Bid](../art/03-spiel/bid.webp)

### What a returning player can reach

The route check opened all 70 registered windows in the packaged game in Chromium, Firefox and touch-enabled WebKit. It reached 65 through controls or map objects and exercised six event variants, including an inspection that can also be opened from Accounts. The event checks prepared the conditions for winter, an inspection, a boycott, a briefing, a lost company and recovery of a newer save. The game menu, founding register, about screen, imprint and mandatory decision dialog were exercised separately.

The extra Chromium pass followed 169 distinct links by activating enabled buttons in prepared parent windows. This catches stale destinations. The map and touch trials separately check what a player can actually hit. Reproduce both checks with `python tests/dialog-routes.py --all --links` after packaging.

| Player intent | What we observed |
| --- | --- |
| Find a plant and make an offer | The atlas preserves the search behind it. The group report now has 129 px of space on a 568 × 320 screen, up from 16 px. Its first plant action is visible. Players looking for a single Plants button may miss the atlas entry. |
| Find a bench and try a layout | Searching for “Pausenbank” opens an unpaid construction plan. Backing out restores the query and balance. |
| Inspect the first press | The welcome leaves the press reachable on desktop with larger text. On a short landscape phone dismiss the introduction to see the whole line. Leaving the workshop for a map destination defers the automatic welcome. |
| Return from a map action | A parked sports car opens the collection. A trip through construction and the atlas returns to the research window. |

Two details remain easy to miss. The star in the header leads to the current goal, while the star beside zoom leads to favourites. The crate in the orders strip opens shortcuts and the rest of the same tile opens the order list.

## The first fifteen minutes

We ran the normal 1× simulation in the packaged Chromium game from a new company in its full starting hall. The browser advanced the clock in bounded increments to reproduce the same decisions. The two playthroughs diverged at second 22. In the baseline with no intervention only 12 units were loaded by second 121.

| Input and choice | Loaded by 121 s | Cash | Morale | Shipments by 900 s | Cash at 900 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop, second door | 28 | 164.43 M | 78% | 3 | 267.94 M |
| Touch, staggered breaks | 24 | 189.43 M | 74% | 3 | 292.94 M |

Both earned the 32 M Christmas premium and received the first 360 M invoice payment around second 420. At second 480 both could invest 90 M in research. A later request for an individual raise came after that first payment. In a separate six-payday run at market pay the original nine kept working without a staff decision or a strike.

## Staff and negotiation controls

| Task | Earlier build | Current build |
| --- | --- | --- |
| Check headcount and vacancies | [Menu](../art/03-spiel/staff-menu-before.webp) | [Staff with live counts](../art/03-spiel/staff-menu.webp) |
| Compare the next payroll | [Combined window](../art/03-spiel/pay-before.webp) | [Preview with no debit](../art/03-spiel/pay-preview.webp) |
| Respond to a demand | [Previous terms](../art/03-spiel/talks-before.webp) | [Representative and offers](../art/03-spiel/talks.webp) |
| See who has stopped work | [Earlier walkout](../art/03-spiel/walkout-before.webp) | [Picket at the gate](../art/03-spiel/walkout.webp) |
| Sign and resume | [Back through the gate](../art/03-spiel/return.webp) | [At work again](../art/03-spiel/restart.webp) |

The founding shift starts with nine people and three applications. A hire under notice still counts until departure. We checked sickness, training, off-duty staff and an empty roster, switched breaks both ways, cancelled a 115% preview, granted one person 0.50 M per month and visited the cook. The strike alert led to the same representative. The meal deal cost 13.50 M for nine people and increased the next payroll by 0.72 M at a starting rate of 100%.

## What survives a reload

Willi receives a raise before asking. On the floor he tells Emil, “A raise. Out of the blue.” Emil asks, “What about your written request?” Willi replies, “Back in my pocket.” Emil says, “Keep it. The back’s still blank.”

After a reload and a downturn, Willi asks, “Remember my letter asking for a raise?” Emil responds, “With business this bad?” Willi says, “I’m listing who’s staying on the back.” Emil replies, “Put me right under your name.”

The game stores the encounter and the people involved. The exchange can only be overheard live. The later line depends on who is still working there and how the company is doing.

## Four rates and six paydays

Identical starting states from `startShift()`, packaging, seed 112350, 200 M, nine employees. Policy set before the first tick. Open the second door with `buildDoor(s,6)` at time zero in every case. Advance the normal model with `tick(s)` through month six, no other intervention. The first applicant is quoted for comparison and remains unhired.

| Rate | First applicant per month | Workshop payroll | Cash after six paydays | Morale | Pieces pressed | Loaded | Staff | Strike |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 85% | 2.98 | 15.30 | 83.40 | 69% | 240 | 108 | 9 | No |
| 100% | 3.50 | 18.00 | 67.20 | 78% | 240 | 108 | 9 | No |
| 115% | 4.03 | 20.70 | 51.00 | 87% | 240 | 108 | 9 | No |
| 130% | 4.55 | 23.40 | 34.80 | 92% | 240 | 108 | 9 | No |

Extra pay cannot remove the first workshop's transport constraints. Saving 16.20 M over six paydays costs nine morale points compared with market pay. Top pay still costs 16.20 M more than generous pay, but the morale gain is five points.

A second controlled test isolates retention and pace. Use the same team, give worker zero four stars and an agreed base of 3.50 M. Set 10-hour shifts and fixed fumes of 30, call `labourMonth` six times with advancing months, then `roster` and `updateSpeed`. This is a staff model probe, without production ticks or monetary bookings. The offer column counts people who would consider an approach under `openToOffer`, not departures.

| Rate | Payroll | Morale | Skilled worker's morale | Open to approach | Press speed factor | Union | Strike |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 85% | 21.85 | 41% | 17% | 9 | 0.986 | Yes | No |
| 100% | 25.74 | 51% | 35% | 7 | 1.016 | No | No |
| 115% | 29.63 | 61% | 54% | 0 | 1.047 | No | No |
| 130% | 33.45 | 64% | 61% | 0 | 1.056 | No | No |

With fumes fixed at 40 instead, six workers would consider an approach at 115% and none at 130%. At top pay, workshop morale falls to 61% in those conditions. A local heat reading at the sweat threshold still lowers an individual's morale. These figures support the original 85/100/115/130 rates with smaller morale gains beyond 115%.

Preview uses the treasury's existing projection for the full payday including scheduled receipts, other bills and available overdraft. New purchases, unforeseen incidents, changed staffing and involuntary absences can affect the real outcome. Group totals separately identify head-office management, plant directors and patent counsel. A recruiting ceiling covers both the contractual base and actual pay with overtime, even if a temporary wage cut lowers the latter.

## One bargaining table, five outcomes

Packaged Chromium, at 1×, nine staff, 550 M, 40% morale, 100% wage level, second door and identical first order. Only the ballot draw changed between refusals. Each sample shows **cash in M / morale in % / cumulative packed units**. Payroll is the actual next ledger posting in M. The lost column counts strike days at one workshop shift per day.

| Decision | Cash immediately | Payroll | Lost | Month 12 | Month 24 | Month 25 |
| --- | ---: | ---: | ---: | --- | --- | --- |
| 8% raise | 550.00 | 19.44 | 0 | 739.70 / 77 / 193 | 999.85 / 82 / 372 | 935.32 / 77 / 372 |
| 4% raise and lunch | 536.50 | 18.72 | 0 | 692.80 / 85 / 195 | 852.49 / 87 / 374 | 830.50 / 85 / 394 |
| One-off bonus | 538.00 | 18.00 | 0 | 745.00 / 72 / 192 | 1019.42 / 77 / 372 | 956.33 / 72 / 372 |
| Refusal, walkout | 550.00 | 18.00 | 30 | 721.21 / 72 / 178 | 883.44 / 77 / 363 | 862.16 / 77 / 382 |
| Refusal, no walkout | 550.00 | 18.00 | 0 | 757.04 / 72 / 189 | 912.33 / 77 / 370 | 891.00 / 72 / 393 |

Refusal cost eight morale points and carried a 44% chance of a one-month strike on the next payday. By month two the walkout left 16 packed against 35 without it. Later contracts and invoice dates vary with deliveries. The bonus bought 12 months without a floor. Both raises protected the new floor for 24 months. No terms automatically renewed or cut pay. Nobody demanded another round by month 25.

With 1 M in cash, both prepaid settlements failed without a debit and the raise remained available. A saved six-month lunch at 78% kept its single 30 M charge and original expiry. A deferred vote became a strike at the promised month. A saved strike at 114.37% settled at 118.94% with lunch. The live alarm, keyboard settlement, stale hire and unrelated press fault passed in all three browser engines across seven languages.

## One operating month at three scales

In the packed Chromium game, `tests/staff-workload.py` runs the same 30 days at 1× with the same managers first advising, then authorised within limits. Each pair starts in the standard founding hall with a six-unit rush order, no incoming stock, a worn press and a warehouse vacancy. The large works buys land to support 500 employees. The group also buys 51% of Sonder & Wunsch Automobile and appoints its local director in the delegated run.

| After hiring | Routine approvals, manual → delegated | Days requiring those approvals | Forced dialogs | Warnings, manual → delegated | Repeated warnings | Wage bill in both runs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 9 employees | 5 → 0 | 3 → 0 | 0 | 2 → 3 | 0 | 19.50 M |
| 500 employees | 4 → 0 | 2 → 0 | 0 | 4 → 5 | 0 | 2,158.20 M |
| 500 plus acquisition | 10 → 0 | 6 → 0 | 0 | 4 → 5 | 0 | 2,158.20 M |

Each run also required **one** separate hiring approval. The candidate asked for 3.50 M against a 3 M limit. From Staff the adviser path took four mouse clicks. Delegation surfaced the exception once and took three taps. The alert disappeared on approval and the limit stayed at 3 M. The table counts this single delegated alert alongside warning and critical cards from the month. A repeat means the same warning vanished and returned. Routine approvals use the same commands as the desk, sampled once per game day. Each routine approval counts as one decision. Only the hiring and individual raise paths measured clicks.

The original workshop delivered all six units. With 176 of 500 people on duty in the original hall, all six units were packed but still awaiting dispatch at payday. Both large factories flagged a blocked route and a near miss on the forklift lane. The acquired plant sold four units under either policy. Delegation left these physical constraints intact.

After visiting the acquisition, the group report restored the workshop's previous camera and zoom. From Staff, six inputs reached the new hire on page 50 and confirmed a voluntary 0.50 M monthly increase. Only that employee's pay changed and cash stayed put. Instrumenting the open menu showed zero indexed roster reads across 120 within-day refresh calls. At the day boundary the count was zero in advisory mode and 500 with delegated vacancy checks.
