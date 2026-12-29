# Production desk and shop-floor UX

The following checklist records the original single-window desk. For the current three windows, see [Production windows](../CONCEPT.md#production-windows) and [Learning to run a line](../CONCEPT.md#learning-to-run-a-line). The automatic pace selector below is historical. New lines start with make-to-stock, full feasible loads and longest eligible wait first. A production manager needs explicit permission to change individual rules.

Run `node --test tests/line-control.test.cjs` for the scheduling and transfer cases. After packing, `python tests/line-control.py` exercises the current controls, Hilde's lessons, the two analyses and payment on desktop and touch.

## A. One place to understand the factory

- [x] A1 Open Bottleneck analysis, Flow time analysis and Production control independently from the top of the Production menu. The left bottleneck shortcut uses the same analysis window. Preserve the active line, period and selection while drilling down. Individual station inspections remain separate.
- [x] A2 Show the real factory and a separate selector in each window for the main line and each additional line. Preserve site navigation. Never apply a main-line setting to a branch or to the wrong product.
- [x] A3 Show product art, shipment against target, the remaining work and time to the last load when a deadline exists, recent output trend, and the leading delay per line. Offer a direct investigation or the next relevant task.
- [x] A4 Make live alerts, business strip, diagnostic actions, the graphical diagram and the selected station agree on location and scope. Preserve the user's place on return.
- [x] A5 Put forecast loading and the inclusive delivery deadline on one timeline. Distinguish early, tight, overdue and unknown. Do not promise dates for blocked orders or invent a deadline for spot sales.
- [x] A6 Explain the difference between current buffer level, the automatic pace setter's cumulative lost time, packing output and the observed buffer history. Label its minimum, mean and maximum with the actual sample duration.
- [x] A7 Obtain an independent comprehension review through the main thread. Apply findings to the common flow and verify on desktop and phone.
- [x] A8 Start the delivery timeline at Today. Show outstanding units, the predicted last load and the last on-time day. Label spare days as time before the deadline. Verify late, uncertain, last-day and blocked orders as well as an ordinary order.
- [x] A9 Keep buffer history on screen in both release modes and in the buffer lesson. Include the current level at the right edge, mark it independently of the low-stock colour, and inspect samples by pointer, touch or keyboard.
- [x] A10 Reduce visual noise in the door and shift comparison. Keep selected option, monthly effect, purchase, back and cancellation recognizable at phone and desktop sizes.
- [x] A11 Compare waiting, the door and staggered breaks over the same next 30 days. Keep the bonus cutoff and order due date distinct, show the selected option’s operating profit and put the full calculation in a foldout.
- [x] A12 Have Hilde comment on actual forecasts and revisit confirmed decisions using observed results. Verify the three choices, a reload, seven languages and narrow screens.
- [x] A13 Offer equal-size help, fold and close controls. Keep the forecast selection and expanded calculation on fold. Protect manually redrawn doors on close and retain the original window and scroll position.

## B. Explain losses and the material graph

- [x] B1 Offer now, rolling 30 days by default and rolling 90 days. Keep active incidents easy to reach. Show the largest measured delays first, distinguish risks from faults, show actual history length on young works.
- [x] B2 Aggregate time at the root, never add every waiting consumer as another incident. Highlight root, backlog and missing feed over the animated map. Keep live causes separate from historical snapshots.
- [x] B3 Offer a shared supplier graph, a line graph, one-hop station connections and an optional full map. Highlight branching and shared resources. Open real equipment from the graph.
- [x] B4 Present practical remedies with cost and expected impact where the model supports it. Revalidate a proposal, let the user edit or discard it before payment and show the actual result after work. Avoid selling capacity to a waiting station.
- [x] B5 Verify the toolbox example from the demo, including the cart's detour, a door proposal, commissioning, reload and a meaningful comparison.

## C. Control the right work

- [x] C1 Replace the ambiguous green switch with persistent Make to stock / Bottleneck pace controls. Keep the saved mode identifiers. Offer just-in-time with the existing technology and distinguish it from replenishment at a work station.
- [x] C2 Prefer sustained restrictions of the current product over momentary incidents. Explain the observation basis. Pin the stage using the map, touch, or keyboard and return to automatic without changing the mode.
- [x] C3 Separate a small, normal or large desired buffer from installed storage capacity. Count work in transit and protect matching parts. Show intentional holds as a normal state and never promise faster deliveries from a mode switch.
- [x] C4 Validate manual choices across reload, existing saves, obsolete observations, variable demand, odd lots, parallel lines and limited storage. No silent spending, lost pieces or deadlocks.

## D. Inspect one station or its crew

- [x] D1 Keep machine portrait, installed level, condition, utilisation and the primary next action visible. Keep operation, upgrade and staff together, with an explicit path back to the cause.
- [x] D2 Record actual time spent working, blocked, starved, on a break, under maintenance or intentionally held. Show a compact segmented strip with an accessible breakdown, including empty history. Keep observation history bounded and tolerate old or malformed optional data.
- [x] D3 Show personnel activity, workload and mood, access to the named worker, training, shifts and reassignment where supported. Separate absence, travel and waiting for work.
- [x] D4 Explain when an upgrade cannot relieve the current constraint. Keep the comparison, cost, prerequisites and optional upgrade route. Provide the appropriate alternative.

## E. Related work and guidance

- [x] E1 Make replenishment and buffers legible from the desk. Compare expected depletion and delivery, expose rack assignment and link to storage or purchasing.
- [x] E2 Tie inbound, transport, packing, forklift and dispatch to actual personnel, routes, queues and real shipment commitments. Show the doorway shortcut only for a valid current route.
- [x] E3 Connect shifts, maintenance and services to the current station. Add a visual schedule or workload view and a condition overview. Retain the detailed controls and view filters.
- [x] E4 Connect order economics and research to the current issue. Explain margin per constrained time when measurable. Avoid presenting a hypothetical estimate as money already earned.
- [x] E5 Make Hilde available in context and in her searchable handbook. Vary advice, keep archived notes, provide relevant next actions and let players silence the early reading prompts.

## F. Acceptance

- [x] F1 Exercise money, material, intervention and time-history invariants in the existing model suite and focused regression tests. Verify old saves, unchanged defaults and independent line settings.
- [x] F2 Exercise the packed preview with mouse, touch and keyboard. Inspect desktop and narrow phone layouts, back navigation, cancelled plans, active overlays, all seven languages and all three browser engines.
- [x] F3 Check the existing packaged help, reception, production and relevant navigation tests. Document test scope, outstanding issues and how to open the prototype. Keep preview storage independent of real games.

## Control help and advice

Speech bubbles explain how to use the control they point to. The question mark brings that help back. Players can ask Hilde for a fuller explanation from a window.

Hilde uses her usual office window for unsolicited reading suggestions. In the first year, each of the three chapters can introduce one main-line bottleneck after the first delivery. The top entry in the 30-day review must account for at least one lost day on the current product. The call gives the loss and a concrete check before the book joke. Its links open that review or the matching handbook entry. Returning restores the call.

These suggestions wait behind business decisions and respect the normal quiet period, guidance level and topic settings. A snoozed suggestion expires when the leading cause or product changes. Chapters seen as bubbles in older games count as read. Opening a suggestion does not turn a page in the player's book.

## Reproducing the review

For an isolated review build, run `node tools/pack.mjs`, then `node tools/review-demo.mjs`. Open `dist/Werkblick.html` to see the order overview. The fragment identifiers `#issues`, `#control`, `#flow` and `#machine` select the other entry points. The demo uses a temporary in-memory company. Reloading it recreates the example. `dist/Factory.html` is the ordinary build with the game's own save mechanism.

- Three independent review rounds through the main thread and a focused follow-up checked the distinction between current stock, cumulative delays, individual utilisation and line output. The live example shows 1 of 6 ready at the trolley. The 30-day sample has a low of 0, mean of 4.7 and high of 6. The line was held back by the trolley for a cumulative 13 days.
- The delivery example shows 12 of 84 loaded with 72 remaining, forecast on July 12 and due July 30. A second example loads on August 15, 15 game days late. The browser test checks marker order, an exact deadline, a forecast range crossing the deadline, a missing driver and spot sales without a deadline. See `dist/timeline-example.png` and `dist/timeline-late.png` from the local review.
- On a 360 × 740 phone and in WebKit at 390 × 844, discarding the door proposal restored the 90-day view at the original 111 px scroll offset. The initial comparison projected 10 units loaded without changes, 22 with the door and 12 with staggered breaks over the next 30 days. All three miss the nearer bonus. Commissioning the door and reloading the saved company produced 22 in that period.
- Run `node --test tests/floor-review.test.cjs` for the focused model checks. The full model suite passed all 810 checks, including reload and shipment of a 47-unit order with all 24 combinations of four pace setters, three buffer preferences and two pull policies. A separate two-line test covered independent settings, staffing, pickup and sales.
- Run `python tests/floor-review.py` with Playwright available. This test exercises the packed preview on desktop and phone in Chromium, WebKit and Firefox, including the seven interface languages, period changes, deliveries, historical drill-down, Hilde's book, manual control, plan cancellation and ordering. The existing help, district, language, machine, hint, reception, problem map, recovery and handover checks were also exercised.
- The 30-day choice card uses the first month of each copy even after 90-day trials unlock. Its dates project the rest of the original order at the end of that month. The full calculation keeps the longer trial and the bonus cutoff separate. The 60 remarks across 16 situations are available in seven languages. Hilde compares the free shift change with a door when the former ships more. Recent phrasing is avoided in the current tab, while each open comparison keeps its wording. Each relative increase also shows the shipment rates used for comparison. The observed comparison lasts from the first month after a confirmed change up to the second, and ends early on a product change or a new refit.
- All times use the simulation clock. Buffer samples are counts taken twice per game day. Shorter changes may fall between samples. A main-line forecast uses the order book's existing projection. Other lines use recent observed packing speed and the queue at their own loading gate. Future changes to staffing, deliveries or road capacity may move the forecast.
