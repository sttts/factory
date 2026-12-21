# Storekeeper cover during a transport bottleneck

The [1,056 annual runs](warehouse/comparison.csv) compare the accepted [storekeeper rule](../game/transfers.js) in `176b23cb` with the previous dispatch policy at `d122a086`, unrestricted cover and the historical model at `f7ab6576`. The first submission is shown separately where it was measured. All results are deterministic model observations.

## One handler, normal trading and original machinery

Mean units packed per 90 game days over all three layouts. The last column compares the guarded rule with the historic factory. Cans do not require a separate intermediate transfer.

| Seed | Product | f7ab6576 | Wait | First review | Unrestricted | Revised | Of original |
|---|---|---:|---:|---:|---:|---:|---:|
| 112350 | Tin cans | 47.75 | 47.75 | 47.75 | 47.75 | 47.75 | 100.0% |
| 112350 | Toolboxes | 49.08 | 37.67 | 40.83 | 45.67 | 44.92 | 91.5% |
| 112350 | Timber | 53.08 | 39.50 | 45.50 | 52.17 | 49.33 | 92.9% |
| 112350 | Fabric | 51.83 | 40.42 | 44.67 | 54.17 | 50.92 | 98.2% |
| 195411 | Tin cans | 50.67 | 50.67 | — | 50.67 | 50.67 | 100.0% |
| 195411 | Toolboxes | 52.92 | 40.33 | — | 50.92 | 49.58 | 93.7% |
| 195411 | Timber | 55.08 | 38.33 | — | 54.67 | 51.42 | 93.3% |
| 195411 | Fabric | 54.33 | 40.17 | — | 53.83 | 52.58 | 96.8% |
| 20261221 | Tin cans | 47.25 | 47.25 | — | 47.25 | 47.25 | 100.0% |
| 20261221 | Toolboxes | 47.33 | 33.33 | — | 44.33 | 42.83 | 90.5% |
| 20261221 | Timber | 52.58 | 38.42 | — | 53.08 | 48.67 | 92.6% |
| 20261221 | Fabric | 52.50 | 37.75 | — | 51.83 | 46.83 | 89.2% |
| 8675309 | Tin cans | 51.58 | 51.58 | — | 51.58 | 51.58 | 100.0% |
| 8675309 | Toolboxes | 51.92 | 43.92 | — | 49.75 | 50.00 | 96.3% |
| 8675309 | Timber | 52.67 | 39.25 | — | 52.67 | 48.75 | 92.6% |
| 8675309 | Fabric | 50.33 | 39.67 | — | 52.83 | 49.17 | 97.7% |
| All four | Tin cans | 49.31 | 49.31 | — | 49.31 | 49.31 | 100.0% |
| All four | Toolboxes | 50.31 | 38.81 | — | 47.67 | 46.83 | 93.1% |
| All four | Timber | 53.35 | 38.88 | — | 53.15 | 49.54 | 92.9% |
| All four | Fabric | 52.25 | 39.50 | — | 53.17 | 49.88 | 95.5% |

Using the three parts-dependent industries together, the revision recovers 75.7% of the lost throughput for seed 112350 and 75.0% across four seeds. Recovery is the increase over waiting divided by the gap between the historic model and waiting. It differs from the percentage of historical output.

## The three upgraded fabric workshops

One handler, seed 112350, regular trading. Counts are for a full year. Operating cash includes the timing of customer receipts and running expenses.

| Layout | Policy | Packed | Loaded | Parts wait, d | Raw wait, d | Payroll, M | Operating cash, M | Minimum cash, M |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| In line | original | 219 | 222 | 60.86 | 2.71 | 240 | 621.33 | 511.26 |
| In line | wait | 166 | 170 | 144.52 | 30.42 | 240 | 416.7 | 67.15 |
| In line | first | 164 | 168 | 119.73 | 36.23 | 240 | 391.08 | 65.55 |
| In line | unrestricted | 211 | 207 | 51.82 | 16.77 | 240 | 21.29 | 65.55 |
| In line | protected | 217 | 213 | 95.95 | 13.19 | 240 | 100.49 | 65.55 |
| East gate | original | 211 | 213 | 39.46 | 67.81 | 240 | 269.25 | 257.1 |
| East gate | wait | 190 | 191 | 175.18 | 0 | 240 | 165.36 | 90.92 |
| East gate | first | 173 | 173 | 134.01 | 8.55 | 240 | 167.91 | 90.1 |
| East gate | unrestricted | 223 | 221 | 32.31 | 19.59 | 240 | 70.57 | 87.82 |
| East gate | protected | 216 | 215 | 91.03 | 0 | 240 | 78.12 | 90.1 |
| L-shaped | original | 224 | 216 | 66.52 | 0.67 | 240 | 642.37 | 511.65 |
| L-shaped | wait | 197 | 187 | 160.1 | 0 | 240 | -183.06 | 219.59 |
| L-shaped | first | 193 | 189 | 104.73 | 0 | 240 | -184.14 | 285.38 |
| L-shaped | unrestricted | 249 | 238 | 43.11 | 0 | 240 | 124.96 | 285.11 |
| L-shaped | protected | 240 | 229 | 73.4 | 0 | 240 | 121.57 | 285.11 |

## Why requests were rejected

The [decision log](warehouse/decisions.csv) groups repeated checks from the first request up to the physical delivery. It covers the nine original workshops with intermediate parts plus the three upgraded textile workshops, normal trade, seed 112350. The number of requests changes with production. Counts describe each run independently.

- The first rule authorized immediate help on 19 of 146 completed requests. It expected a driver to match or beat the helper on 49, denied 26 on the refill budget, and denied 14 because it expected the input buffer to last. An active refill accounted for 24 denials and a newly requested refill for five. Another five involved an empty cart heading for a waiting batch. Four involved full outputs, staffing or a repair.
- The revision authorized immediate help on 95 of 179 requests. It kept the storekeeper on 29 accepted pickups, rejected 23 for lack of time to replenish, six because a driver was as fast or faster, five for full first outputs, 17 for work queued behind a full second output, two for uncommitted carts and two for staffing or repair. The storekeeper still completes a trip before choosing again.
- The sole cart has priority for a load waiting for packing, including physical work on the second station that will finish while the driver unloads. The estimate counts one such commitment. An idle driver or a second available driver keeps priority.
- Raw stock lasts through the enforced part of an input stoppage. Only the time without a usable input pauses consumption. Production then resumes at the full stroke rate. On a serial line with one cart the two output buffers and unavoidable sorting trips bound depletion. A follow-up cannot use blanks before the current order has passed through packing.
- A refill threshold is a request. Once the storekeeper has started walking to fetch stock or has taken possession of it, the trip is protected. The two-day safety allowance is unchanged.

## Predicted and observed waits

In a separate [paired replay](warehouse/forecasts.csv), both estimators read the same first request while the driver completed the job without optional cover. All twelve years reproduced the waiting-policy output. Of 136 delivered requests, 135 had a finite depletion forecast. One during an upgrade had no valid rate and remains in the CSV with empty forecast fields.

| Mean days over 135 requests | First estimate | Revised estimate | Observed |
|---|---:|---:|---:|
| Request to delivery | 3.93 | 8.88 | 13.26 |
| Waiting for parts | 1.32 | 5.29 | 10.28 |
| Absolute error in waiting time | 9.01 | 5.35 | — |

For the eleven comparable empty returns formerly assigned zero delivery time, the revised estimate averages 8.31 days and actual delivery 14.74. Multiple checks can belong to the same delivery. The paired replay counts each delivery only once. The estimator still understates later queues. It deliberately avoids a simulation of future production. With the new rule active, immediate warehouse trips averaged 1.01 predicted and 1.71 observed days waiting for parts.

## Supply safety and scope

The 30-day East gate detour deliberately starts with four blanks and four boards at the feeder. Guarded help leaves the replenishment intact. The unrestricted variant delays the refill from day 12.83 to day 18.70. Raw waiting rises from zero to 13.09 days. Parts waiting drops from 12.70 to 2.30 days, so unrestricted help costs more idle time overall.

- With one handler, normal trading, original machines, 36 of 36 parts-dependent cases packed more than waiting, 0 were unchanged and 0 packed less. Annual raw waits averaged 6.50 days with waiting, 8.14 with unrestricted help and 3.61 with the guard.
- With one handler, all configurations, 134 of 144 parts-dependent cases packed more than waiting, 0 were unchanged and 10 packed less. Annual raw waits averaged 6.49 days with waiting, 18.10 with unrestricted help and 5.23 with the guard.
- With all handler counts, 141 of 216 parts-dependent cases packed more than waiting, 61 were unchanged and 14 packed less. Annual raw waits averaged 6.88 days with waiting, 16.14 with unrestricted help and 6.06 with the guard.
- Largest adverse change in annual packing versus waiting was 164 to 122 in Toolboxes, East gate, seed 112350, normal trade, upgraded machines, 1 handler.
- Largest adverse change in raw waits versus waiting was 18.23 to 52.57 in Timber, In line, seed 8675309, normal trade, upgraded machines, 1 handler.
- Largest adverse change in operating cash versus waiting was 265.37 to -266.9 in Timber, L-shaped, seed 112350, controlled trade, upgraded machines, 2 handlers.

The guard reduces the risk of a new bottleneck locally. It cannot guarantee that accelerating a line will improve every later month. Faster use of stock changes the timing of further orders, repairs, deliveries and incoming payments.

## One-handler economics across four seeds

Normal trading, original equipment. Mean units per 90 days and annual waits, payroll and cash flows. Minimum cash is the lowest single posting balance among the twelve factories in each row.

| Product | Policy | Packed | Loaded | Sold | Parts wait, d | Raw wait, d | Full output, d | Payroll, M | Operating cash, M | Minimum cash, M |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Tin cans | original | 49.31 | 49.50 | 54.50 | 0.00 | 0.63 | 61.37 | 216.00 | 235.42 | 233.38 |
| Tin cans | wait | 49.31 | 49.50 | 54.50 | 0.00 | 0.63 | 61.37 | 216.00 | 235.42 | 233.38 |
| Tin cans | unrestricted | 49.31 | 49.50 | 54.50 | 0.00 | 0.63 | 61.37 | 216.00 | 235.42 | 233.38 |
| Tin cans | protected | 49.31 | 49.50 | 54.50 | 0.00 | 0.63 | 61.37 | 216.00 | 235.42 | 233.38 |
| Toolboxes | original | 50.31 | 50.38 | 48.50 | 49.30 | 6.95 | 1.98 | 264.00 | 288.01 | 105.99 |
| Toolboxes | wait | 38.81 | 39.25 | 40.25 | 91.04 | 9.37 | 1.80 | 264.00 | 137.82 | 53.43 |
| Toolboxes | unrestricted | 47.67 | 48.12 | 49.00 | 41.58 | 12.34 | 5.62 | 264.00 | 289.76 | 41.76 |
| Toolboxes | protected | 46.83 | 46.75 | 47.50 | 53.24 | 7.07 | 4.86 | 264.00 | 251.22 | 53.43 |
| Timber | original | 53.35 | 53.54 | 52.17 | 37.44 | 5.62 | 7.25 | 240.00 | 334.13 | 294.59 |
| Timber | wait | 38.88 | 39.62 | 38.75 | 114.29 | 9.77 | 0.00 | 240.00 | 121.37 | 114.45 |
| Timber | unrestricted | 53.15 | 53.00 | 52.12 | 29.07 | 7.57 | 9.08 | 240.00 | 349.78 | 93.07 |
| Timber | protected | 49.54 | 49.73 | 50.48 | 55.34 | 3.76 | 5.27 | 240.00 | 338.98 | 93.07 |
| Fabric | original | 52.25 | 52.21 | 52.71 | 39.55 | 6.30 | 5.57 | 240.00 | 415.30 | 334.23 |
| Fabric | wait | 39.50 | 40.00 | 36.88 | 113.97 | 0.37 | 0.00 | 240.00 | 37.49 | 178.44 |
| Fabric | unrestricted | 53.17 | 53.17 | 50.04 | 31.00 | 4.50 | 9.42 | 240.00 | 331.91 | 170.99 |
| Fabric | protected | 49.88 | 50.33 | 48.83 | 54.21 | 0.00 | 4.34 | 240.00 | 348.02 | 173.65 |

## Refill timing and adverse cases

The initial allowance was calibrated on 72 completed trips. The new trace of 95 immediately accepted trips has a 90th percentile travel overrun of 1.79 days, with a worst delay of 5.11. The rule keeps two days for traffic and replanning. The allowance does not cover every interruption. A deterministic test separately checks the illustrative eight-day supply with a three-day refill and one day of slack. Four days of help fit, 4.001 days do not.

A second [refill replay](warehouse/refills.csv) logged every guarded one-handler case with a parts shop. All 144 years matched the annual run, including payroll and cash. The columns distinguish no blanks in the factory, stock unavailable at the receiving bay or reserved elsewhere, and an empty feeder while accessible blanks remained in storage.

| Scope | Extra trips | Empty feeder while fetching or moving parts, days | Empty feeder before next refill, days | Affected years before refill |
|---|---:|---:|---:|---:|
| Original equipment in ordinary trade | 407 | 0.00 | 3.35 | 2 / 36 |
| Upgraded in ordinary trade | 394 | 0.00 | 19.79 | 6 / 36 |
| Controlled trade | 907 | 0.00 | 8.14 | 4 / 72 |
| All | 1708 | 0.00 | 31.28 | 12 / 144 |

These are sums. Only a stop with accessible blanks counts in the last three columns. The wider window ends at the next rising feeder count or order change, and includes the trip itself. A later stop can also be caused by an interruption, a late arrival of raw material or a delayed refill request. The overlap alone cannot attribute a stop to cover.

In the controlled East gate toolbox replay for seed 112350 the feeder was empty for 2.18 days after the storekeeper had already returned. With the extra trip the storekeeper finished it on day 107.61, before the stock trigger at 107.62. A replay declining that trip started the refill on exactly the same day 107.87 and finished on 121.77 in both replays. With help, the press waited from 119.58 to 121.77 for blanks. Without it, the press had already waited from 107.62 to 116.41 for parts. Changes in later orders and queues make this a local timing check only.

The station trace for the upgraded East gate workshops in ordinary trade, seed 112350, explains two different outcomes.

- Toolboxes fell from 164 to 122 packed. Time without a contract rose from 15.38 to 102.43 days. The third lot ended on day 267.69 and no fourth order started before day 360. Parts waits fell from 154.17 to 107.26 days and raw waits from 19.62 to zero. No automatic order criteria were changed.
- Fabric rose from 190 to 216 packed. Time waiting for the cart fell from 143.07 to 62.57 days. The fourth lot started on day 259.88 instead of day 292.80. Earlier production also exposed more time at full output and more time waiting for staff.

The lowest seed-level ratio was 89.2% for fabric, seed 20261221. In layout order the annual result was 199, 156 and 207 against 210, 212 and 208 historically. In the East gate replay, the guard cut parts waits from 109.80 to 79.44 days. Staffing delays rose from 64.21 to 79.79 days. Unrestricted cover packed 205 but waited 16.71 days for raw supplies, versus zero raw waits with the guard. Staffing and production speed were kept unchanged.

In the upgraded in-line sawmill, seed 8675309, 35.70 of 52.57 days of raw waits had no blanks left, and for another 2.17 days stock was inaccessible. Of the 14.70 days with accessible stock, none coincided with the storekeeper fetching or carrying parts. That year packed 157 units against 160 with waiting. The largest operating cash decline occurred in the upgraded L-shaped sawmill with two handlers under controlled trading. The guarded run had sold 176 units at the cutoff against 296, a difference of one 120-unit order. Loaded units differed by 25.

## Comparable staffing levels

Seed 112350 only. Every row averages all twelve starting factories. Quantity is per 90 game days, waiting and cash flows are annual. Minimum cash is the single lowest balance. In the next tables the original version is omitted for two and three handlers because it lacked this staffing option.

### Normal trade, original equipment

| Handlers | Policy | Packed | Loaded | Sold | Parts wait, d | Raw wait, d | Full output, d | Payroll, M | Operating cash, M | Minimum cash, M |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | original | 50.44 | 50.58 | 53.71 | 30.38 | 4.53 | 17.31 | 240.00 | 325.01 | 165.11 |
| 1 | wait | 41.33 | 41.27 | 38.65 | 81.64 | 2.62 | 14.22 | 240.00 | 0.20 | 105.26 |
| 1 | unrestricted | 49.94 | 49.67 | 49.67 | 24.89 | 5.31 | 19.53 | 240.00 | 215.95 | 99.38 |
| 1 | protected | 48.23 | 48.02 | 49.27 | 40.06 | 1.02 | 17.14 | 240.00 | 229.94 | 147.38 |
| 2 | wait | 56.23 | 55.60 | 56.73 | 10.87 | 4.89 | 10.08 | 276.00 | 325.09 | 83.45 |
| 2 | unrestricted | 55.15 | 54.38 | 53.23 | 15.62 | 7.71 | 7.42 | 276.00 | 241.26 | 84.34 |
| 2 | protected | 56.69 | 55.85 | 56.73 | 10.85 | 4.69 | 10.14 | 276.00 | 324.25 | 83.45 |
| 3 | wait | 56.48 | 56.27 | 57.48 | 7.98 | 4.01 | 8.54 | 312.00 | 299.67 | 69.76 |
| 3 | unrestricted | 56.50 | 56.27 | 57.48 | 8.51 | 4.14 | 8.40 | 312.00 | 299.65 | 69.76 |
| 3 | protected | 56.48 | 56.27 | 57.48 | 7.98 | 4.01 | 8.54 | 312.00 | 299.67 | 69.76 |

### Normal trade, upgraded

| Handlers | Policy | Packed | Loaded | Sold | Parts wait, d | Raw wait, d | Full output, d | Payroll, M | Operating cash, M | Minimum cash, M |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | original | 54.10 | 53.50 | 52.38 | 41.74 | 15.86 | 42.13 | 240.00 | 249.90 | 56.11 |
| 1 | wait | 45.73 | 45.50 | 44.00 | 110.74 | 7.97 | 27.54 | 240.00 | 84.61 | 34.77 |
| 1 | unrestricted | 53.69 | 53.10 | 49.23 | 31.89 | 19.70 | 47.28 | 240.00 | 81.14 | 34.49 |
| 1 | protected | 51.21 | 50.75 | 48.88 | 59.98 | 4.63 | 36.62 | 240.00 | 136.08 | 35.75 |
| 2 | wait | 63.29 | 62.46 | 61.50 | 31.10 | 4.12 | 22.60 | 276.00 | 296.23 | 31.72 |
| 2 | unrestricted | 61.50 | 61.35 | 61.67 | 26.89 | 17.52 | 20.13 | 276.00 | 255.11 | 26.58 |
| 2 | protected | 63.62 | 62.79 | 61.54 | 32.15 | 4.13 | 22.43 | 276.00 | 291.55 | 31.72 |
| 3 | wait | 63.40 | 62.69 | 59.04 | 14.93 | 14.46 | 16.66 | 312.00 | 165.56 | 29.08 |
| 3 | unrestricted | 64.25 | 63.69 | 59.25 | 17.27 | 15.67 | 15.99 | 312.00 | 184.04 | 29.09 |
| 3 | protected | 63.40 | 62.69 | 59.04 | 14.93 | 14.46 | 16.66 | 312.00 | 165.56 | 29.08 |

### Controlled trade, original equipment

| Handlers | Policy | Packed | Loaded | Sold | Parts wait, d | Raw wait, d | Full output, d | Payroll, M | Operating cash, M | Minimum cash, M |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | original | 54.02 | 53.33 | 47.71 | 33.19 | 5.60 | 20.14 | 240.00 | 5.83 | 1532.28 |
| 1 | wait | 43.15 | 42.83 | 38.96 | 85.51 | 0.00 | 16.62 | 240.00 | -81.10 | 1448.90 |
| 1 | unrestricted | 54.81 | 54.33 | 46.46 | 27.75 | 2.76 | 24.58 | 240.00 | -54.87 | 1562.35 |
| 1 | protected | 53.10 | 52.71 | 46.46 | 41.34 | 0.18 | 21.74 | 240.00 | -42.80 | 1563.45 |
| 2 | wait | 62.44 | 61.88 | 51.46 | 11.59 | 2.62 | 11.79 | 276.00 | -38.48 | 1603.47 |
| 2 | unrestricted | 61.31 | 60.44 | 48.96 | 18.57 | 4.61 | 8.88 | 276.00 | -74.37 | 1602.74 |
| 2 | protected | 62.69 | 62.25 | 51.46 | 10.15 | 3.13 | 12.02 | 276.00 | -39.31 | 1603.47 |
| 3 | wait | 63.08 | 62.65 | 51.46 | 6.69 | 2.92 | 11.60 | 312.00 | -75.94 | 1574.40 |
| 3 | unrestricted | 63.08 | 62.65 | 51.46 | 7.37 | 3.03 | 11.19 | 312.00 | -72.14 | 1574.83 |
| 3 | protected | 63.08 | 62.65 | 51.46 | 6.69 | 2.92 | 11.60 | 312.00 | -75.94 | 1574.40 |

### Controlled trade, upgraded

| Handlers | Policy | Packed | Loaded | Sold | Parts wait, d | Raw wait, d | Full output, d | Payroll, M | Operating cash, M | Minimum cash, M |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | original | 58.92 | 58.21 | 47.71 | 41.74 | 12.63 | 54.63 | 240.00 | -46.11 | 1343.18 |
| 1 | wait | 48.71 | 48.33 | 41.46 | 110.31 | 0.18 | 33.25 | 240.00 | -122.24 | 1305.40 |
| 1 | unrestricted | 58.54 | 58.21 | 48.96 | 31.06 | 12.48 | 59.82 | 240.00 | -59.27 | 1324.27 |
| 1 | protected | 56.60 | 55.83 | 46.46 | 66.33 | 0.12 | 47.98 | 240.00 | -90.03 | 1324.10 |
| 2 | wait | 70.77 | 70.21 | 63.96 | 35.23 | 4.87 | 27.47 | 276.00 | 63.31 | 1383.30 |
| 2 | unrestricted | 66.31 | 65.83 | 56.46 | 30.14 | 12.06 | 27.18 | 276.00 | -40.11 | 1186.89 |
| 2 | protected | 70.69 | 69.81 | 61.46 | 35.03 | 4.93 | 26.36 | 276.00 | 8.77 | 1383.30 |
| 3 | wait | 72.33 | 71.60 | 66.46 | 21.00 | 11.31 | 22.78 | 312.00 | 43.81 | 1400.15 |
| 3 | unrestricted | 70.65 | 69.92 | 63.96 | 20.99 | 11.98 | 21.86 | 312.00 | 27.71 | 1399.95 |
| 3 | protected | 72.33 | 71.60 | 66.46 | 21.00 | 11.31 | 22.78 | 312.00 | 43.81 | 1400.15 |

## Verification

- [Transport](../tests/transfers.test.cjs) and [handovers](../tests/transport-team.test.cjs) passed 40/40 without skips using `node --test tests/transfers.test.cjs tests/transport-team.test.cjs`.
- All model tests passed 1168/1168 without skips using `node --test --test-concurrency=2 tests/*.test.cjs`.
- Local planning measurement for 2,000 workers with 174 active. Median planning time was 5.75 µs per pass while waiting and 7.65 µs with guarded help. Each rule ran in eight alternating batches of 10,000 calls after warm-up with a real cover decision and cached routing fields. This measures the parts pass only.
- The modernization check initially exposed new work arriving behind an already full final output. The guard now waits while an intermediate piece is queued there, then reevaluates after pickup. The original modernization test and the game’s research logic are unchanged. A targeted regression checks both the hold and resumption.
- The [benchmark](../tests/warehouse-balance.cjs) contains all comparison variants. The dispatch rule preserves speeds, wages, availability, training, automation and save data.

### Follow-up review of a driver leaving mid-trip

The original review found that losing the only driver could divert the storekeeper on the way to collect blanks. In the East gate sawmill (seed 112350, no smoking or conversations), the driver starts training as soon as the storekeeper leaves for the first refill. The [regression test](../tests/transfers.test.cjs) covers both uninterrupted play and a reload after training starts.

The first refill moved from day 47.10 to day 28.31. The first machine had made 10 units when the driver left. Over the next 30 days it made 17 more instead of 14 and spent zero days waiting for raw stock instead of 6.45. The storekeeper still handled intermediate parts after the refill. The annual comparisons above refer to the earlier measured build.

All 41 focused tests and all 1,169 model tests passed after the fix with no skips. Ten independent checks across two layouts and different reload times also passed.

## Reproduction and limitations

- Run `node tests/warehouse-balance.cjs` for JSON Lines and `node tests/warehouse-balance.cjs --planning` for the large-roster sample. The historical comparison requires local commit `f7ab6576` and uses a temporary export of that version’s model and source. No checkout or modification of the working copy is required.
- The four seeds initialize both the district and economic random streams. Warm up each founder and layout for 14 months at 1× with automatic orders, purchasing and maintenance, staggered breaks and the second door at y=6. Switch suppliers if the active one becomes unavailable. Compare months 14 to 26. The original model warms up on its own code. The current policies use exactly the same unassisted warm-up.
- For seed 112350 run one, two and three handlers in all four industries, three layouts, two equipment levels and two trading modes under each current rule. Repeat all one-handler cases under the three additional seeds. Run the pre-fleet version with one handler for all four seeds. This gives 192 historic and 864 current years. All reached month 26. All waiting and unrestricted rows matched the preliminary run, as did the independent historical replay.
- Improved workshops pay for paths, both machines and both tables with the required research available and use 160% machine speed. A blocked upgrade waits until installation is available. See upgradeDelayDays in the CSV. Controlled cases start measurement with 2,000 M, honour existing contracts, queue 120 units at the catalog price and reorder 60 units when stock falls below 60. Additional drivers start at two stars and 3 M per month.
- Packed, loaded and sold units are counted separately. Opening work in progress can affect sales. Time is counted at the first processing station only. The CSV separates missing parts, missing raw material, blocked output and other idle time. Payroll is the actual wage debit. Operating cash is the change in the operating ledger. Minimum cash includes investments. Cans gave identical results for the three current rules. Payroll matched across all current policies.
