# Production trials

Run `node tools/production-trials.cjs` for JSON lines, or append individual trial names. `opening` runs the full 1× clock and takes longest. The other comparisons use controlled snapshots to isolate a decision. Their capital, research and prepared orders are fixtures. The 200 M campaign in [catalog.test.cjs](../tests/catalog.test.cjs) tests progression separately. See the [62 receipts](production-report.md).

## Starting workshops

The `opening` run on `c7178bf` starts with 200 M, district seed 1 and the normal 60 simulation frames per second on each registered floor. It keeps automatic repeats on. Each cell compares **no change / second door / staggered breaks**, decided at second 22. The simulation runs continuously without stopping to read news or make other decisions. Times are real seconds at 1×. The budget column checks research, missing finishing equipment and estimated material for a 24-unit spot order together every second. A dash means the balance never covered all three at once in 15 minutes.

| Product and layout | Loaded at 121 s | First dispatch | First budget for next product | Sold by 15 min |
| --- | ---: | ---: | ---: | ---: |
| Cans · Rows | 12 / 28 / 24 | 516 / 383 / 394 | 541 / 421 / 421 | 180 / 204 / 204 |
| Cans · East | 33 / 35 / 38 | 374 / 351 / 353 | 421 / 360 / 360 | 204 / 240 / 240 |
| Cans · Corner | 16 / 28 / 12 | 657 / 332 / 637 | 661 / 360 / – | 120 / 252 / 120 |
| Toolboxes · Rows | 24 / 24 / 24 | 310 / 309 / 291 | – / – / 360 | 192 / 192 / 228 |
| Toolboxes · East | 24 / 24 / 24 | 403 / 395 / 316 | – / – / – | 120 / 120 / 204 |
| Toolboxes · Corner | 12 / 24 / 12 | 487 / 295 / 488 | – / 360 / – | 120 / 192 / 120 |
| Timber · Rows | 28 / 28 / 24 | 231 / 231 / 234 | 240 / 240 / 240 | 187 / 187 / 244 |
| Timber · East | 24 / 24 / 24 | 333 / 335 / 321 | 360 / 360 / 360 | 131 / 131 / 131 |
| Timber · Corner | 16 / 30 / 12 | 401 / 227 / 396 | 421 / 240 / 421 | 129 / 191 / 129 |
| Fabric · Rows | 28 / 28 / 24 | 200 / 200 / 203 | 240 / 240 / 240 | 189 / 191 / 193 |
| Fabric · East | 24 / 24 / 24 | 284 / 283 / 282 | 300 / 300 / 300 | 130 / 130 / 130 |
| Fabric · Corner | 16 / 30 / 12 | 342 / 200 / 336 | 360 / 240 / 360 | 126 / 191 / 126 |

All 36 first invoices were paid within 661 seconds. All workshops were still trading at minute 15. The 32 M bonus went to 7/12, 12/12 and 8/12 workshops respectively. In the first row the 121-second balances were 157.58 / 164.43 / 189.43 M. Morale was 78 / 78 / 74 across all layouts. The second door earned the bonus in every corner workshop. Staggering alone missed it there in all four industries.

Seven toolbox runs missed the full follow-up budget for steel beams. A corner toolbox shop with no changes or staggered breaks had only 16.11 M left at minute 15. Automatic repeats competed with expansion funds. Keep the repeat-order switch prominent. The [browser trial](../tests/industries.py) separately exercises the decision to stop repeats and switch products.

## Make, buy or deliver from a subsidiary

The `sourcing` trial starts with 10,000 M, pays 85 M for the same furniture bench and signs the same chair contract at 10.70 M per chair. Each quantity has one shared deadline across all three routes. Timber starts at zero everywhere. Buy from the market, fit a gang saw and planer at (1, 1) and (1, 2), or acquire 51% of the sawmill and haul batches of up to 24 by truck. The mill stops after the last batch. Prices start equal and the market continues to run.

| Route | Extra capital | Main floor tiles | Main wages/month | Change at 12 | At 72 | At 144 | Days at 144 | Peak local inputs at 144 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Buy | 0 | 2 | 18 | 73.28 | 498.68 | 1,016.36 | 216 | 105 |
| Make | 240 | 6 | 25 | 23.68 | 526.76 | 1,125.78 | 291 | 72 |
| Haul | 387.60 | 2 | 18 | 50.07 | 474.64 | 995.31 | 262 | 30 |

Change in M includes the outstanding invoice and operating postings through dispatch, before the extra investment. It excludes resale value and stock appreciation. Floor tiles cover the main plant’s added equipment. Peak inputs count timber, cut stock and loose boards at headquarters. All nine lots shipped in full on time without debt or a paid service. The sourcing and queue comparisons advance 0.1 day per step.

Buying wins the short run. The two-machine line ties up cash in unfinished stock and takes longer. With a paid-off line and 144 chairs it retains 109.42 M more than buying. Buying both machines for that single lot leaves 885.78 M after the investment, below the 1,016.36 M buying result. The subsidiary keeps local stock low at the cost of ownership and transport. An earlier deadline favours the quicker route.

## Grouping and due dates

The `queue` trial includes the forecast correction from `2723922`. It uses a shared bench, two desk lots (D) and two wardrobe lots (W), twelve units each. One W customer moves the deadline to month three for the urgent run. All three schedules dispatch on days 50, 112, 171 and 230, rounded to the nearest day. The forecast rounds up. Material handling absorbs part of the tool changes in these short runs.

| Sequence | Setup seconds | Forecast dispatch days | Urgent penalty | Quoted net, urgent | Change, urgent | Change, ordinary |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| DDWW | 5 | 48, 108, 170, 229 | 56 | 406.82 | 401.52 | 457.52 |
| DWDW | 15 | 48, 110, 172, 234 | 0 | 462.82 | 467.52 | 467.52 |
| DWWD | 10 | 48, 110, 170, 232 | 0 | 462.82 | 460.52 | 460.52 |

Before correcting the short-lot forecast, DDWW promised days 32, 65, 101 and 135. It hid the late penalty. Moving the first wardrobe ahead of the second desk saves 56 M in penalties. Orders also buy materials on different dates, so the treasury gain need not equal the penalty. Quoted net is an estimate, while change measures operating cash plus outstanding invoices.

The `standard` trial reaches December 1954. A toolbox design would cost 90 M and take two months. The desk recommends waiting. Public adoption in January 1955 adds the skill without charge.

## Delegation and load

The `delegation` trial prepares a profitable 30-aircraft offer with an authorised site. Sales either recommends or signs once. In packed Chromium, opening the staff menu, selecting management, switching to sales and authorising the recommendation took four clicks or taps. The automated route accepted the same offer with no clicks. This measures acceptance only. The separate shortage trial includes a vacancy above the wage limit and a worn machine.

| Staff | Switch margin | Switch clicks | Shortage clicks | Other approvals over a month |
| --- | ---: | ---: | ---: | ---: |
| 9 | 47.81% | 4 / 0 | 4 / 3 | 5 / 0 |
| 500 | 12.24% | 4 / 0 | 4 / 3 | 4 / 0 |
| 500 and group | 12.24% | 4 / 0 | 4 / 3 | 10 / 0 |

Pairs show advice / delegated. The switch trial appoints directors at two subsidiaries. [The shortage trial](../tests/staff-workload.py) uses one subsidiary. No critical or warning card reappeared during any of its six runs. At 500 staff, 176 people worked that shift. Six units reached packing but still awaited dispatch. Delegation reduced paperwork while the route remained congested.

After `node tools/pack.mjs`, run `python tests/staff-workload.py` and `python tests/performance.py --slowdown 1`. During concurrent local tests the 2,000-person desktop case had 258 on shift, 20 FPS, a 56.2 ms 95th-percentile frame time and full simulation speed. Diagnosis measured 19.2 FPS. These measurements depend on host load. Refreshing the desk menu 120 times on one day read zero indexed employee entries and the next day read at most 500.

With Chromium's fourfold CPU slowdown on that same crowd, desktop, emulated phone and emulated tablet measured 9.3, 9.9 and 6.2 FPS. Simulation speed was 97%, 100% and 100% respectively. The diagnosis view measured 7.4, 9.2 and 5.8 FPS. The simulation kept time, but these low frame rates visibly reduce smoothness. The touch results are emulations on a desktop computer.

## Integrated run

The [published production build](https://github.com/sttts/factory/actions/runs/49167861099) passed all 15 test jobs and the Pages deployment. The short [62-product smoke test](../tests/product-smoke.test.cjs) took 6.7 seconds of Node time. It starts with knowledge and capital and pays for the actual machines, supplies and transport. The separate [reachability run](production-routes-playtest.md) completed 744 paid lots across 12 starting workshops. The [single-company campaign](production-report.md) exercises the path from 200 M to all 62 products without those smoke test allowances.
