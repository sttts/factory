# Orders on parallel production lines

The Orders tile opens the ordinary order book. Each running line has its own product, expected loading day and progress bar. Hover, focus or hold the tile to compare active orders and reservations on a common time scale. Selecting a block in the book opens the matching order. Two orders changing hands on the same day get separate buttons below the scale.

The schedule uses the selected plant's signed lots and physical lines. A reservation can start once its own line, tools, staff and supplies are ready. A forecast that needs a purchase names the missing material. It assumes replenishment in time and leaves purchasing to the player or the existing automation.

The green circle marks today. A dark diamond below each bar marks the expected last load and matches the diamond beside its date. A checkered flag above the bar marks the delivery deadline. Orders due on the same day share the flag position even when their forecasts differ. A missed deadline stays to the left of today. Unknown forecasts have no diamond. Spot sales have no contractual flag.

Changing the line in a comparison is a preview. Confirmation checks the reservation and equipment again. Production keeps its current assignment, and a pending pickup keeps its original line number even after removal of that equipment. A busy employee and a missing qualification are separate conditions. The production overview still leads to the existing staffing editor.

## Reproducible examples

On 1 November 1954, the initial three orders have a common 30 November deadline. The forecast requires a further 12 units of tinplate.

| Line and stage | Quantity | Pallets | Signed revenue | Estimated margin | Expected loading |
| --- | ---: | ---: | ---: | ---: | --- |
| H, tins loaded | 72/120 | 12/20 | 403.20 M | 33% | 18 Nov, 12 days early |
| 1, decorative tins packed | 24/60 | 4/10 | 345.00 M | 28% | 10 Nov, 20 days early |
| H, tins reserved | 0/24 | 0/4 | 87.60 M | 31% | Start 23 Nov, load 5 Dec, 5 days late |

Switching line 1 from decorative tins would delay the reservation. The book offers no recommendation in that case. The reference drawing's 11–25 November dates only exercise the renderer in isolation. For the actual positive comparison, both lines already make tins. Moving the reservation to line 1 gives 16 November and 14 days to spare. The two active orders retain their quantities throughout preview, cancellation, confirmation and reload.

On 20 April 1954, H has loaded 12/60 tins, worth 201.60 M at 33% estimated margin. Loading on 16 June leaves 44 game days until 30 July. Line 1 has packed 20/48 toolboxes worth 276.00 M at 28%. Its full output buffer prevents a reliable estimate. The book still shows the 30 May deadline.

The visual review of PO-C04 led to `88eb5646`. Green means completed work in the stated stage, including packed goods. The text distinguishes packing from loading. Each row assigns equal width to equal quantities on both sides of today. The common marker moves far enough right to fit the longest completed run. Shorter runs leave unused space on the left. That space does not measure historical downtime. The November desktop example has twelve green steps and eight pending steps of about 12.93 CSS pixels each on H. Line 1 has four green steps and six pending steps of about 9.13 CSS pixels each.

## Acceptance evidence

The independent review accepted all 41 items at `604a9be2`. The integration and main builds of `dist/Factory.html` matched byte for byte. The player guide and design notes followed in `b8b05678`. A follow-up test in `64c8c335` captures the same products on both sides of the comparison. The language catalog test identified a combined queue status and date that could be split before substitution. `ed86f82f` translates the two parts separately.

The independent reviewer confirmed the equal pallet widths at `88eb5646` and the separate forecast and deadline symbols in `51b15cf5`. The three desktop browser checks measure the rendered positions against the November dates, distinguish the May and July flags and verify that the blocked line has no forecast pin. A separate visual check puts the last load on the deadline itself. Both symbols remain visible.

The browser comparison covered Chromium, WebKit and Firefox at 1366, 390, 360 and 320 CSS pixels. The book and staffing checks covered all seven languages on desktop and touch. The dialog tests reached 76 distinct destinations in each engine and followed 174 direct links in Chromium. The production handover check compares the serialized company and the forecast through 14 changes of control per engine. Both tab tests serve the offline build directly from loopback to avoid moving the full document through Playwright for each navigation.

The full model run passed 1,122 of 1,123 tests, including the 62-product campaign, all 744 founder, layout and product combinations and both 75-year simulations. The only failure was the queue translation above. All 14 tests in the affected language suite passed on rerun. The 98 focused model checks passed independently. No tests were skipped. The final site build matched all seven HTML fingerprints. The largest HTML, CSS or JavaScript file was 1,594,380 bytes.

| Scope | Checks |
| --- | --- |
| PO-A01–A07 | Stable lots, per-line availability, components, stock and paid deliveries, unknown dates, inclusive deadlines, clock continuity and read-only previews in `parallel-orders.test.cjs`, `order-plan.test.cjs`, `business.test.cjs` and `production-handover.py`. |
| PO-B01–B04, PO-C01–C06 | Independent bars, grouped reservations, common scale, overflow, language and input methods in `offers.py`, `touch.py` and `parallel-orders.py`. Six-unit pallets can share a truck. A partially filled final pallet counts once. Oversized goods use individual units. |
| PO-D01–D08 | Filters, same-day selections, old pickup lines, revenue, margin, unobstructed deadlines and one progress display per order in `shared-lines.py`, `parallel-orders.py` and `order-flow.py`. |
| PO-E01–E06 | Physical routing, real eligibility, stale fixed choices, shared staff, separate vacancies and return to the selected line in `shared-lines.test.cjs`, `parallel-orders.test.cjs` and `shared-lines.py`. |
| PO-F01–F05 | Both calendar examples above, cancellation and reload, missing stock, mixed trips, partial pallets and rail handover in `parallel-orders.py`, `parallel-orders.test.cjs`, `mixed-loads.test.cjs` and `freight.py`. |
| PO-F06–F10 | Supplier selection, plant switching, old saves, tab changes, translations, layout and bundle checks in `supply.py`, `group.py`, `production-handover.py`, `shared-lines.py`, `touch.py` and `icons.py`. |

Run from the repository root with the project's Python environment active.

```sh
node tools/pack.mjs
node --test --test-concurrency=3 tests/*.test.cjs
python tests/parallel-orders.py --all --pictures
python tests/shared-lines.py
python tests/offers.py --packed --all
python tests/order-flow.py --packed
python tests/production-handover.py --all
python tests/persistence.py --all
python tests/group.py
python tests/supply.py
python tests/freight.py
python tests/touch.py --all
python tests/dialog-routes.py --all --links
python tests/icons.py
```

The pictures stay in `dist/`. Compare `parallel-1366-pinned.png` and `parallel-1366-after.png` for the same two lines. Use `parallel-1366-before.png` for the original decorative-tin example. Widths 1366, 390, 360 and 320 have separate book, folded, trial, moved, blocked and waiting pictures. The `shared-360-` and `shared-1366-` sets include orders with one suitable line, a same-day handover, a blocked deadline, the production overview, the staffing editor and its return view.
