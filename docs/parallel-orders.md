# Orders on parallel production lines

The Orders tile opens the ordinary order book. Each active lot shows its product, line and delivery deadline in the shared tile. A bold +N after the date counts reservations on that line. A spot sale shows the estimated loading date with ≈ and pays the market price on pickup. The vertical tick marks the expected last load. Dark green fills the distance to the tick from the left as units are loaded on the main line or packed on a side line. Pale blue shows the remaining work. A thin line connects an early finish to the deadline bracket. Each row uses its full width up to the later of that order’s deadline and expected last load. A change to one order leaves the other rows in place. Hover, focus or hold the tile to compare active orders and reservations on a common time scale. Selecting a block in the book opens the matching order. Two orders changing hands on the same day get separate buttons below the scale.

The schedule uses the selected plant's signed lots and physical lines. A reservation can start once its own line, tools, staff and supplies are ready. A forecast that needs a purchase names the missing material. It assumes replenishment in time and leaves purchasing to the player or the existing automation.

In the hover and order details, a green circle marks today. Dividers show the pallets already handled. Arrows mark the remaining work up to the forecast tick. A checkered flag above the bar marks the delivery deadline. Orders due on the same day share the flag position even when their forecasts differ. A missed deadline stays to the left of today. Expected work beyond the deadline turns coral. Completed work in that interval turns a deeper red. A blocked order with no forecast keeps its progress and any agreed deadline without a tick. Spot sales have no deadline flag or bracket.

The order book opens the forecasts for all active lots, including goods awaiting pickup. As in the tile preview, every visible forecast uses the same width per game day. Today and identical dates line up across rows. Pallet steps are narrower on faster lines. Opening or folding a forecast adjusts the scale to fit the displayed dates.

Changing the line in a comparison is a preview. Confirmation checks the reservation and equipment again. Production keeps its current assignment, and a pending pickup keeps its original line number even after removal of that equipment. A busy employee and a missing qualification are separate conditions. The production overview still leads to the existing staffing editor.

## Reproducible examples

On 1 November 1954, the initial three orders have a common 30 November deadline. The forecast requires a further 12 units of tinplate.

| Line and stage | Quantity | Pallets | Signed revenue | Estimated margin | Expected loading |
| --- | ---: | ---: | ---: | ---: | --- |
| H, tins loaded | 72/120 | 12/20 | 403.20 M | 33% | 18 Nov, 12 days early |
| 1, decorative tins packed | 24/60 | 4/10 | 345.00 M | 28% | 10 Nov, 20 days early |
| H, tins reserved | 0/24 | 0/4 | 87.60 M | 51% | Start 14 Nov, load 28 Nov, 2 days early |

Doubling the reservation to 48 tins shifts the last load to 5 December, five days late. Switching line 1 from decorative tins would delay the reservation. The book offers no recommendation in that case. The reference drawing's 11–25 November dates only exercise the renderer in isolation. For the actual positive comparison, both lines already make tins. Moving the reservation to line 1 gives 16 November and 14 days to spare. The two active orders retain their quantities throughout preview, cancellation, confirmation and reload.

On 20 April 1954, H has loaded 12/60 tins, worth 201.60 M at 33% estimated margin. Loading on 16 June leaves 44 game days until 30 July. Line 1 has packed 20/48 toolboxes worth 276.00 M at 28%. Its full output buffer prevents a reliable estimate. The book still shows the 30 May deadline.

The visual review of PO-C04 led to `88eb5646`. Green means completed work in the stated stage, including packed goods. The text distinguishes packing from loading. Each row assigns equal width to equal quantities on both sides of today. The common marker moves far enough right to fit the longest completed run. Shorter runs leave unused space on the left. That space does not measure historical downtime. The November desktop example has twelve green steps and eight pending steps of about 12.93 CSS pixels each on H. Line 1 has four green steps and six pending steps of about 9.13 CSS pixels each.

## Handover on the main line

The machine availability date appears below the bar. A short pickup has its own selectable ticket. The previous order keeps its loaded quantity while the next starts at zero. Selecting either lot, extending its deadline or switching tabs keeps the other lot intact.

Once both outputs are empty, the finished quantity must equal the units on carts, at packing, on the forklift and loaded. Packed goods already at the forklift are part of packed stock. The new lot can use the machines and their normal buffers. The old lot keeps the packing crew, pallets, loading bay and any special handover until dispatch. The same truck may still carry goods from another line. A new lot never triggers a payment for the older one.

The outgoing forecast follows each cart to the packing table, then estimates when the dispatcher will stage each pallet. The forklift can carry two pallets if both are ready when it picks up. A pallet that arrives later needs another trip, even if it contains only one piece. The range uses the fastest and slowest observed production rates. It cannot predict later injuries, absences or a change of supplier.

The [model tests](../tests/main-overlap.test.cjs) cover repeat orders, retooling, mixed loads, large freight, a fixed reservation on H with a second line, and reloading during a handover. The [tab test](../tests/production-handover.py) now checks 15 changes of control, including retooling before the previous shipment leaves. The [forklift tests](../tests/lift.test.cjs) also cover a fire during a loaded trip. The driver needs a walkable route around the parked forklift to resume that trip.

### Timing checks

The [forecast tests](../tests/overlap-forecast.test.cjs) compare two pickups of six units with one pickup of twelve. In the 120 → 13 → 7 tin sequence at 1×, the last unit of the middle order arrives too late to share a trip with the first six. At the second handover the estimated dispatch days were 213.69 and 228.70. The actual departures came on days 213.71 and 227.34. An obstructed path keeps the date open.

Run `node tests/main-overlap-balance.cjs` to compare two years of actual play across the four founding products and three layouts. Use the same script in each checkout. Each run uses seed 112350 at 1×, automatic sales, purchases and servicing, staggered breaks and a second door. The buyer switches away from an embargoed supplier. The script counts time with an active order whose machines have both completed their quantities. This includes delays in collecting the last parts from the machines. A stroke counts only when the first machine advances on the new lot during the previous dispatch.

| Measure across twelve 720-day runs | Before (4b578885) | With overlap (deef482d) |
| --- | ---: | ---: |
| Mean days after both machines finished | 85.07 | 27.48 |
| Mean of those days with an order queued | 82.97 | 26.43 |
| New first-machine strokes during dispatch | 0 | 397 |
| Units sold | 4,207 | 4,926 |
| Completed orders | 70 | 81 |

The totals describe one seed. Sales rose in eleven runs. The textile mill in layout 1 sold 312 units, down from 316. An earlier production start can change later orders, purchases and staffing needs.

## Original acceptance evidence

The independent review accepted all 41 items at `604a9be2`. The integration and main builds of `dist/Factory.html` matched byte for byte. The player guide and design notes followed in `b8b05678`. A follow-up test in `64c8c335` captures the same products on both sides of the comparison. The language catalog test identified a combined queue status and date that could be split before substitution. `ed86f82f` translates the two parts separately.

The independent reviewer confirmed the equal pallet widths at `88eb5646` and the separate forecast and deadline symbols in `51b15cf5`. The three desktop browser checks measure the rendered positions against the November dates, distinguish the May and July flags and verify that the blocked line has no forecast pin. A separate visual check puts the last load on the deadline itself. Both symbols remain visible.

The browser comparison covered Chromium, WebKit and Firefox at 1366, 390, 360 and 320 CSS pixels. The book and staffing checks covered all seven languages on desktop and touch. The dialog tests reached 76 distinct destinations in each engine and followed 174 direct links in Chromium. The original production handover check compared the serialized company and the forecast through 14 changes of control per engine. Both tab tests serve the offline build directly from loopback to avoid moving the full document through Playwright for each navigation.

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
