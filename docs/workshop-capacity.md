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

The following check included the east-gate path, sales and relief fixes by reading `simulation.js`, `economy.js` and `navigation.js` from ef472a2a into the chapter model and retaining the chapter's `cartUnloadDays` change. This was an in-memory comparison, without a Git merge. The third command reproduces the practical comparison on a tree with these fixes. It tests an extra driver, the two east-gate moves, or the next available upstream upgrades individually in fresh copies only for workshops below 100. A dash means the option did not apply. The numbers are the best rolling 90 days per six-month trial.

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
