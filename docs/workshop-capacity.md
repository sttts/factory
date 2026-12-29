# Finding the limit in the founding workshop

The goal counts good units packed on the main line in a rolling 90-day window. These experiments keep the normal eight-hour shift and 100% speed controls. They distinguish sustainable output from the best three-month stretch.

## Reproduce the laboratory runs

```sh
node tests/workshop-output.cjs 112350 48290
node tests/workshop-output.cjs --upgraded 112350 48290
node tests/workshop-output.cjs --practical 112350 48290
```

Each seed runs all four founders in layouts 0, 1 (east gate) and 2. The lab starts with 4,000 M, repeated 120-unit orders for the founding product, replenished material, automatic service, immediate incident response, staggered breaks and a second door. After three months it adds one production floater, a second driver, stage II at both fixed tables and a belt. It grants the prerequisite technologies and excludes one-off installation downtime from the hardware comparison. It warms up the new team for a month before copying the save. The lab tests physical feasibility. Players still have to fund the changes and find buyers.

Each copy runs for six months. The diagnostic arms multiply one rate by four in an isolated model to locate constraints. They change component work, the paired production machines, cart travel and unloading, warehouse walking, packing work or dispatch movement separately. The artificial rates are never selectable or saved in the game. The control and hardware trials run at the ordinary rates. Counts include interruptions, queues and real journeys.

## Matched results in the chapter worktree

Baseline 85d493fd plus the chapter's cart handoff changes. Means are packed units per 30 days across six observations per industry. I, II and III are the stages of **both** founding machines. All other hardware stays fixed. The early automatic feed changed from 130% to 140% of base rate for 55 M per machine. It uses the same component definition for press, metal, industry, wood and textile equipment. The general industry family was checked for rate consistency but is outside the four-founder throughput sample.

| Product | I | II | III before | III after | Reached 100 after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cans | 26.14 | 28.72 | 29.89 | 31.33 | 4/6 |
| Toolboxes | 26.72 | 27.00 | 28.00 | 28.08 | 3/6 |
| Lumber | 28.89 | 30.81 | 32.75 | 33.19 | 5/6 |
| Fabric | 28.33 | 30.31 | 32.17 | 32.72 | 5/6 |
| All | 27.52 | 29.21 | 30.70 | 31.33 | 17/24 |

Before the adjustment 15 of 24 reached the target. Six-month output increased in 16 runs, tied in two and decreased in six. Every non-III comparison was identical across the change. The 145% trial averaged 31.72 but left only five percentage points of rated capacity before a hydraulic drive.

At stage I the machine pair produced the largest response to a diagnostic change in all 24 cases. At stage III the average responses changed as follows.

| Single diagnostic change | Additional units/month at I | Additional units/month at III |
| --- | ---: | ---: |
| Paired machines | 7.68 | 4.07 |
| Transport and handoff | 1.61 | 3.18 |
| Component production | −0.04 | 1.32 |
| Dispatch | 1.06 | 0.92 |
| Packing | 0.51 | 0.71 |
| Warehouse movement | 0.36 | 0.70 |

These differences are sensitivity measurements, not upgrade quotes. The tool shop in particular responds more to transport after stage III. A single measured gain does not imply a guarantee for other orders, saved layouts or staffing.

## Cross-check with the newer main-branch fixes

The integration build a6eee3e8 includes the east-gate route, sales and relief fixes from ef472a2a. Its 24 practical results matched the earlier isolated comparison exactly. The third command reproduces the practical comparison on a tree with these fixes. It tests an extra driver, the two east-gate moves, or the next available upstream upgrades individually in fresh copies only for workshops below 100. A dash means the option did not apply. The numbers are the best rolling 90 days per six-month trial.

| Product | Layout | Seed | Stage III | Third driver | Move | Upstream |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cans | 1 | 112350 | 94 | 109 | 107 | — |
| Lumber | 2 | 112350 | 96 | 100 | — | 107 |
| Fabric | 2 | 112350 | 99 | 99 | — | 101 |
| Cans | 1 | 48290 | 94 | 108 | 107 | — |
| Toolboxes | 0 | 48290 | 97 | 103 | — | 99 |
| Toolboxes | 1 | 48290 | 99 | 101 | 93 | 96 |
| Toolboxes | 2 | 48290 | 93 | 103 | — | 96 |

Seventeen cases reached 100 with stage III alone on the prepared floor. All seven others reached it with at least one of the tested interventions. Repeating the experiment reproduced each peak. For the east-gate cans, moving the table and inbound pallets improved the mean from 27 to 30.67 per month in both runs. A third driver raised the peak but the mean only reached 27.17. In one east-gate toolbox run hiring raised the peak to 101 while the monthly mean fell from 28.33 to 27.67. Check ongoing wages and the next constraint before expanding.

## Separate check with normal costs

Eight east-gate toolbox games (seeds 112350, 15731, 1, 7, 42, 314159, 242, 20261221) began with the normal starting balance. The scripted owner checked decisions every three days, responded to emergencies, hired through applications and protected the investment reserve. The sequence included roller conveyors, upgraded packing tables, relief, a second driver, a belt, a shorter route when the planner offered it and steel research for the production upgrades. With the new relief logic and automatic feed, the best rolling 90 days in the first 60 months were 116, 120, 113, 120, 122, 119, 124 and 110 units. These are peaks from a specific owner strategy. They do not establish that the other industries can finance the same sequence.

In eight separate month-32 snapshots, changing relief alone reduced average operator waiting over 180 days from 24.25 to 18.06 days and increased packed toolboxes from 139 to 145.88. These runs include the chapter's faster handoff. Their absolute counts therefore differ from a main-only benchmark.

## Following the chapter 2 widget with normal costs

The comparison uses all four industries, three layouts and seeds 112350, 48290 and 15731. Each owner starts with 300 M, keeps eight-hour shifts and normal machine speed, adds the door, staggers breaks and trades and services manually until chapter 1 ends. The script then delegates the three routine tasks. It checks the rendered goal actions every three game days, responds to incidents and embargoes, compares offers when prompted, hires through applications and can inspect the indicated station. It pays the actual cost of research, equipment and construction. A generic invitation to observe production triggers no purchase.

The outcome is a chapter award **and** a solvent firm at month 60. The script keeps operating after the award. These are matched model runs with a scripted owner. The separate browser checks cover the actual decisions and navigation.

| Industry | Baseline (efc5c48c) | Revised advice (de6fd0a4) | Route assessed for every founder | Highest rolling counts in unfinished workshops |
| --- | ---: | ---: | ---: | --- |
| Cans | 3/9 | 7/9 | 7/9 | 97 and 96 |
| Toolboxes | 2/9 | 8/9 | 8/9 | 99 |
| Sawn timber | 6/9 | 9/9 | 9/9 | — |
| Fabric | 5/9 | 8/9 | 9/9 | — |
| Total | 16/36 | 32/36 | 33/36 | All three at the east gate |

Two baseline companies went bankrupt. All 36 survived both revisions and completed the first five lessons. The median time to the first qualifying 90 days among successful starts was 54.3, 33.2 and 33.1 months respectively. The populations differ. One toolbox run regressed from 105 to 99 at the east gate (112350). With a longer horizon that workshop reached 100 in month 63. Cans (48290) crossed in month 62. Cans (15731) took until month 104. The game has no deadline for this goal.

All twelve east-gate workshops used the draft. Only the six sawmills and weaving mills at that gate changed results in the final comparison. Their peaks rose from 103/101/105 to 114/114/121 and from 104/97/105 to 114/120/114 respectively, in seed order. The last weaving mill reached 100 later despite its higher peak (month 58 instead of 55).

The general Production link appeared in 4,559 of 5,796 checks (78.7%), down from 5,382 of 6,724 at de6fd0a4 and 10,397 of 12,807 at baseline. In 511 of the final 4,559 checks, the last month was already fast enough and the owner was advised to maintain that pace. The generic observation tip remained in 4,048 checks (69.8%). Long waits contribute more checks than quick successes.

### Transport, upgrading and the 30-day pace check

The next revision repeated the same 36 starts. At the five-year checkpoint 35 workshops had earned the award, up from 33. All 36 remained solvent. The median time among successful companies moved from 33.1 to 32.4 months. East-gate cans (48290) improved from 97 to 102 and east-gate toolboxes (112350) from 99 to 120. East-gate cans (15731) still peaked at 96 by month 60 and qualified in month 104 in an extended run. Some companies took longer. For example, toolboxes in layout 2 (48290) first reached 100 in month 47 instead of month 34.

The workshop checks the current team before interpreting recurring full outputs and idle packers. In an intermediate run, interpreting these readings alone as a transport constraint kept the old advice after the second hire. Only 32 workshops qualified. The current rate check stops an obsolete queue from blocking other improvements.

A separate matched comparison started from twelve funded workshops with a floater, staggered breaks and a second door. Use seed 112350 except for east-gate cans, where that seed had insufficient funds after 72 months and seed 48290 supplied the common starting save. Each extra two-star handler costs 36 M per year. The full installation includes two stage III machines, two stage II tables and a connected conveyor for 297 M. The table shows first-year averages under normal trading, including installation downtime and wages. Cash change includes capital spending and payment timing.

| Equipment | Total handlers | Packed | Shipped | Cash change |
| --- | ---: | ---: | ---: | ---: |
| Original | 1 | 255 | 245 | +254 M |
| Original | 2 | 311 | 288 | +390 M |
| Original | 3 | 311 | 297 | +365 M |
| Full installation | 1 | 295 | 271 | +33 M |
| Full installation | 2 | 344 | 329 | +136 M |
| Full installation | 3 | 348 | 332 | +71 M |

After two years the full installation with three handlers averaged 122 M less cash than the same machinery with two. The third handler can still improve a short peak. In the first year 11 of 12 reached 100 with three handlers versus 7 of 12 with two. The owner can hire freely in the normal windows. The goal stops suggesting more wages after the second handler.

### Same backlog, same decision

With the same full cart queue and empty packing table over two current readings, each founder can preview the two moves for 13 M on the unpaved east-gate floor. The return trip starts at the packing table and ends at the first required pickup. It shrinks from six tiles to four for two pickups and from four to two for one. The loaded trip shrinks from four to two in both cases. A missing driver, a blocked aisle, an occupied destination, stale observations or a reserve shortfall of 0.01 M rules out the proposal.

The packaged game test in `tests/independence.py` waits for real congestion with seed 112350, staggered breaks and a second door. With an unpaved floor the first proposal appeared around days 12, 18, 67 and 67 in table order. It opens the ordinary editable plan. Discarding restores the original workshop, and confirmation with a paved tile credits its 2 M resale.

### Can workshops below target after five years

Four old month-60 snapshots started with both drives at II and the two tables at II and I. The table gives the best rolling count over the next 24 months. Each of the first eight rows keeps the old investment policy outside the named purchases. The final row follows the revised widget, including the editable plan, timing and installation downtime. Prices are specific to these snapshots.

| Additional equipment | Cost | East 48290 | Layout 2 112350 | Layout 2 48290 | Layout 2 15731 |
| --- | ---: | ---: | ---: | ---: | ---: |
| None | 0 M | 88 | 95 | 96 | 91 |
| Second roller inlet | 32 M | 89 | 98 | 95 | 93 |
| Conveyor | 75 M | 94 | 102 | 96 | 96 |
| Inlet and conveyor | 107 M | 101 | 101 | 95 | 95 |
| Both automatic feeds | 110 M | 95 | 96 | 96 | 96 |
| Feeds and inlet | 142 M | 97 | 99 | 99 | 97 |
| Feeds and conveyor | 185 M | 99 | 106 | 107 | 100 |
| All four parts | 217 M | 103 | 106 | 106 | 106 |
| Revised widget | Requoted after each step | 100 | 109 | 102 | 106 |

Every workshop has a cheaper successful combination. The widget shows one option and the remaining budget. It cannot guarantee the gain or identify the cheapest future purchase sequence. The individual quote stays at zero extra units when the current order, material or next station limits the line.

### Two stoppages found during the comparison

The first occurred after moving the packing table at the east gate. The loaded forklift and ambulance each waited for the other. The second appeared after the faster line had earned the award. A visitor returning to works 9 waited across the receiving drive while the opposite lane waited behind a paid delivery. The firm ran out of cash despite having already paid for 48 sheets.

In the packaged game, four old forklift saves resumed unloading after 7.52 or 8.23 days. Both old delivery saves received exactly 48 sheets once in 3.00 or 3.03 days. Repeated reloads every 79 ticks reproduced those outcomes in Chromium, WebKit and Firefox. The permanent regressions cover emergency vehicles, left turns, clearance after the turn, funding, actual parts and the normal lab and construction paths.

## Paired opening runs with normal cash and orders

Run `node tests/workshop-comparison.cjs` with seed 112350. Start each workshop with ordinary cash, hours, equipment and orders. Enable purchasing, follow-up orders and maintenance and respond immediately to incidents in both branches. After 90 days reload the same save twice. Keep full loads in one run and switch to half loads in the other for another 90 days. Count only the founding product packed on the main line.

Each pair below shows full / half loads. Peaks cover the whole 180-day run including the shared first 90 days. These are observations without expansion. They do not measure maximum capacity.

| Founding product ID | Layout | First 90 days | Next 90 days | Peak 30 days | Peak 90 days |
| --- | --- | ---: | ---: | ---: | ---: |
| 0 | 0 | 42 | 37 / 30 | 24 / 24 | 48 / 48 |
| 0 | 1 | 35 | 33 / 31 | 21 / 21 | 48 / 48 |
| 0 | 2 | 41 | 37 / 42 | 24 / 24 | 48 / 52 |
| 1 | 0 | 62 | 52 / 52 | 25 / 25 | 72 / 72 |
| 1 | 1 | 54 | 34 / 40 | 23 / 23 | 63 / 64 |
| 1 | 2 | 60 | 42 / 44 | 24 / 24 | 67 / 67 |
| 9 | 0 | 40 | 45 / 49 | 24 / 24 | 58 / 59 |
| 9 | 1 | 37 | 35 / 40 | 23 / 24 | 48 / 48 |
| 9 | 2 | 38 | 46 / 50 | 24 / 24 | 54 / 54 |
| 16 | 0 | 40 | 56 / 50 | 24 / 24 | 60 / 58 |
| 16 | 1 | 37 | 41 / 38 | 24 / 24 | 49 / 50 |
| 16 | 2 | 48 | 42 / 45 | 24 / 24 | 60 / 60 |

No run reached the 100-in-90 award by day 180. None reached either 100 in one 30-day window or 300 in 90 days. The same change helped some layouts and hurt others. Keep the existing award and let the player investigate the measured constraint.
