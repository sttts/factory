# Factory – Pay, breaks and a union with a sense of humour

**Let the player run a factory and still remember who packed the first order.** A small workshop should invite personal gestures. A factory with 500 employees should take roughly the same number of decisions to run. Keep the interesting trade-offs in production, layout, investment and expansion. A personnel decision should be understandable in about ten seconds and still have consequences worth remembering a year later.

The illustrated Staff menu, individual starting wages, salary visits, the canteen and collective bargaining already exist. Build on them. At present, `game/windows.js` puts shift rules, a common wage multiplier and bargaining in one window. The union forms below 46% morale, a low-morale strike can start below 36% and agreements last six months. These are the starting conditions for comparison. Check off the work below only after testing the integrated game.

## A. Make the Staff menu tell the player what needs attention

| German menu label, in order | At a glance | Opens |
| --- | --- | --- |
| Mitarbeiter | Current headcount, e.g. 24 | Existing roster and personal files |
| Bewerbungen | Pending applications, e.g. 3 | Application letters and interviews |
| Schicht & Pausen | Current hours, e.g. 8 h | Shift length, breaks and smoking |
| Löhne & Gehälter | Actual common wage level, e.g. 105% | Pay policy and monthly payroll |
| Gewerkschaft | Negotiation, strike or time left on the agreement | The representative and the current terms |
| Arbeitsschutz | Unresolved safety findings | The relevant hazards and remedies |
| Werkskantine | Current meal benefit, if there is one | Gustav and the existing meal choices |
| Geschäftsführung | Decisions awaiting approval, if any | Existing management controls or the relevant exceptions |

- [ ] **WA01** Extend the illustrated menu in `game/desk-menu.js`. Keep the employee count visible even at zero. Count everyone still employed at the selected works exactly once, including people in training or off shift. Exclude applicants and other sites. Show the on-duty count and a reliable breakdown on hover, focus and touch help. Verify hiring, notice, departure and replacement while the menu is open.
- [ ] **WA02** Keep status labels compact. Neutral blue counts describe the business, amber marks a decision and red marks an urgent unresolved problem. Add text or a symbol so colour is never the only clue. Skip empty alert badges. Count distinct findings, never messages about the same finding. Only show figures the destination can explain. A one-off dinner does not imply a permanent canteen rating.
- [ ] **WA03** Reveal the union entry when the employees organise. Keep it available during industrial peace so the player can check the terms. Give pay, shifts and the union distinct illustrated icons in the existing retro style. Support a scrollable menu on short screens, visible keyboard focus and the existing 44 px menu targets. Keep the bottom row reachable without tapping through to the map.
- [ ] **WA04** Give each shortcut one destination. Update the staff window, Hilde, the guide, first-use hints, the strike alert, the diary, the canteen and old links to the combined window. A late trolley should lead to breaks. A wage complaint should lead to the relevant person or the pay policy. A strike should lead straight to negotiations. Keep the source window, scroll position and unfinished input on return.
- [ ] **WA05** Apply the same rules to the existing Market, Bank, Newspaper and Orders menus. Keep useful counts and direct access to the order book. Omit filler numbers and duplicate warnings. Keep shop-floor conversations live and overheard only. Do not restore a conversation archive.

## B. Shift rules and pay policy in two short windows

- [ ] **WB01** Keep shift length, joint or staggered breaks and smoking rules together under Schicht & Pausen. Show which break pattern is active, how to switch back and why staggering can reduce congestion at a cost to morale. Keep the original opening choice between a second door and staggered breaks playable. Preserve retirement replacement through the existing staffing controls.
- [ ] **WB02** Lead Löhne & Gehälter with the current wage level, payroll per month and four plain choices. Start playtesting with Economy at 85%, Market at 100%, Generous at 115% and Top payer at 130%. Balance these against hiring, retention, output and cash. Preserve exact rates between presets, including negotiated values and old 75%, 125% or 150% settings. Never change a wage merely by opening the window.
- [ ] **WB03** Show the current and proposed payroll, monthly difference, expected direction of morale and whether cash will cover the next payday. Distinguish a recurring commitment from money payable now. The preview is free. Apply the change once on explicit agreement and keep the window open. Explain any disabled choice and the date a binding floor ends.
- [ ] **WB04** Use the existing payslip calculation in `game/company.js` for the preview, booked payroll, estimates, delegation and financial reports. Keep each person's agreed base wage, the general multiplier and overtime distinct. Round individual payslips consistently. Show the effective monthly amount before hiring. Keep separate management and director costs identifiable in group totals.
- [ ] **WB05** Make each policy viable in a suitable situation. Cheap labour should help a cash-strapped business now and create a real retention or morale risk over time. Paying well should help keep skilled staff without cancelling the effects of heat, long hours or unsafe work. Compare equal factories over several paydays and record the results. Avoid guaranteed strikes for a single modest saving or a permanent best preset.

## C. Keep individual people worth caring about

- [ ] **WC01** Put a voluntary raise in the existing employee file. Show current pay, the usual rate for the person's skill and the resulting monthly wage. Reuse the personal visit offers of +0.50, +1.00 and +1.50 M per month from `game/briefing.js`. Keep the existing interview counteroffer and personal visits. No required salary spreadsheet or annual review for each worker.
- [ ] **WC02** Use the same calculation and confirmation for a raise offered freely and one requested upstairs. Recheck the employee's identity, rate, shift and employment on confirmation. A changed offer needs a fresh preview. Apply the increase to that person alone, preserve it through a shift change or transfer and avoid a second bill on payday.
- [ ] **WC03** Let a real pay gap, promotion, new hire or rival offer explain a complaint. Update trust and morale consistently with the individual response. Recheck a pending demand if the player has already resolved it. Keep a worker who goes to see Hilde recognisable on the stairs, in the office and on the way back. Do not make a whole shift queue for a raise.
- [ ] **WC04** Keep routine recruiting and replacement in the existing management system. Respect its limits and show exceptions together. Preserve manual intervention. Avoid a new HR budget, subscriptions to personnel reports, compulsory individual raises or monthly popups for each acquired works.

## D. Give the union one face and one meaningful decision

- [ ] **WD01** Retain formation through deteriorating conditions. Give a clear warning while preventive action is still possible. Explain the main local cause in everyday words. Use an actual employee as the representative, with a recognisable portrait, job, name and previous encounters. Preserve the choice across roster sorting and reloads. Handle resignation, retirement and an empty works without inventing a speaker.
- [ ] **WD02** Open with one short demand and the reason it is being made now. Show active terms, the next relevant date and whether production is affected. Let a player reach a decision from the menu or strike warning in one window. Use three or four complete offers with comparable consequences. No clause editor, membership management or separate labour-relations dashboard.
- [ ] **WD03** Start with the following negotiation. Calculate amounts from this workforce and the actual payroll. Tune the prices and risk in playtests. Give each viable agreement equal visual weight, show the full cost before acceptance and explain any unaffordable option.

| Negotiating choice | What the player sees before deciding | What changes |
| --- | --- | --- |
| Raise pay by 8% | Extra payroll per month and first affected payday | Higher common wage floor and two years of industrial peace |
| Raise pay by 4% and provide lunch | Monthly payroll increase, actual canteen cost and when it is paid | Lower wage increase, a visible meal benefit and two years of industrial peace |
| Pay a one-off staff bonus | Exact amount due now, remaining cash and next review | No permanent raise. Offer one year of peace as a shorter alternative |
| Refuse the demand | Credible strike risk, timing and likely production impact | A real chance of disruption and a route back to talks |

- [ ] **WD04** Treat 8% and 4% as relative increases. Show the resulting level even when it falls between presets. An agreement locks in a minimum for 24 game months. Expiry releases the floor without cutting existing pay or forcing a new increase. Let a contented workforce carry on without a compulsory new round. Avoid endlessly compounding demands from the calendar alone.
- [ ] **WD05** Give the one-off payment its own expense entry. Distinguish it from the customer's Christmas delivery premium and from Gustav's occasional staff dinner. A paid meal benefit should reach the canteen, the affected staff and the accounts for the promised term. Reopening, switching languages or resuming a save must never pay twice or renew a benefit.
- [ ] **WD06** Tie refusal consequences to working conditions and past behaviour. Use the same risk and timing in the preview and the simulation. Keep a pending decision stable across reloads. Show when the strike starts, which work has stopped and how to settle. Resume affected work after agreement, preserving unrelated faults. Stop repeated warnings and prevent an immediate cycle of identical strikes.
- [ ] **WD07** Preserve existing six-month agreements, exact wage floors, paid lunches, pending one-month deferrals and strikes in old saves. Honour their original dates. Apply new terms to new decisions. Revalidate stale offers after a month boundary, an intervening hire or a tab handover. Store durable facts and speaker identities independently of the display language.

## E. Keep the MadTV-style workplace comedy alive

- [ ] **WE01** Write original dry workplace satire in the voices of the people already in the game. The representative remembers who trained the apprentices. Hilde is brisk, polite and devastatingly precise. Gustav notices what comes back on the plates. Give each scene a real cause, a distinct point of view and enough room for a deadpan reply. Keep numbers, choices and deadlines in plain language.
- [ ] **WE02** Build short connected scenes around actual events. Cover at least a new hire earning more than a veteran, a well-timed voluntary raise, an expensive company car during wage restraint, a lunch settlement, a refusal followed by a walkout and loyalty during a downturn. Include a quiet positive outcome for each kind of grievance that the player can resolve.
- [ ] **WE03** Reuse the live speech bubbles, Hilde's expressions, office visits, canteen, gate and newspaper. Let a negotiation take seconds while its consequences play out over several shifts. Illustrate organising with a notice or leaflet, a lunchtime huddle and a familiar face at the office. During an actual strike, show the gathering and changing placards at the gate. Keep paths, depth order, worker selection and reduced-motion settings intact.
- [ ] **WE04** Let a remark come back later with a different meaning. Remember who received the raise, who signed and what was promised. Suppress stale jokes after a fix, a change of ownership or the speaker's departure. Rotate lines and leave quiet periods. Reserve a newspaper interruption for genuinely major events. Never interrupt production with a chain of joke dialogs.
- [ ] **WE05** Write and review the humour in German, English, French, Italian, Spanish, Japanese and Chinese. Adapt wordplay, timing and sign length to each language. Keep the same people, stakes and outcome. Check long names and amounts, short screens and speech bubbles. Follow the established editorial and memory checks in E03–05, S06–07 and M07 below.

### Example scene directions

These are writing prompts. Use details that are actually present in the player's factory.

| Trigger | First beat | Later payoff |
| --- | --- | --- |
| A veteran trains a better-paid recruit | “I'm showing him how the press works.” | “Tomorrow he's showing me how the interview works.” |
| A luxury car arrives during a pay freeze | The representative admires the upholstery. “We're pleased to hear how well we're doing.” | Hilde puts the keys in a drawer before the next meeting. |
| Lunch is part of the agreement | Gustav reads the contract. “It says hot. That's a start.” | The next shift brings back empty bowls. Gustav quietly frames the clause. |
| A strike follows a rejected offer | A placard reads “THE PRESS IS SILENT. WE AREN'T.” | The newspaper reports a record low in machine wear. |
| A fair raise came before anyone asked | The worker folds a prepared complaint and pockets it. | During a later rush the same worker volunteers to show a newcomer the job. |

## F. Verify the balance in the packaged game

- [ ] **WF01** Exercise the normal founding flow at 1×. Find the headcount, stagger breaks, compare payroll, dismiss the preview, grant one raise and visit the canteen. Confirm that a newcomer can reach each task from Staff and return to production. Recheck the first delivery, the door-versus-breaks decision and the first premium. No personnel paperwork should block the opening order.
- [ ] **WF02** Compare the same workforce, cash and orders under all four negotiating choices. Record immediate cash, the next payroll, morale, output, lost shifts and the situation at months 12, 24 and 25. Check a profitable firm, a cash shortage, an already active strike and an old save awaiting talks. Include refusal with and without a strike. Confirm that saved outcomes, the ledger and the shop floor agree.
- [ ] **WF03** Compare a starter workshop, a business with 500 employees and a group after an acquisition over the same period. Count forced decisions, repeated alerts and clicks to resolve a real issue. Test delegation on and off, a return to the original workshop and a voluntary raise in a large roster. Check that menu counts do not rescan every employee on every rendered frame.
- [ ] **WF04** Extend the payroll, staff, briefing, bargaining, save, delegation and dialogue tests. Keep explicit regression coverage for legacy terms when updating six-month expectations. Exercise the packaged menus and actual changes with mouse, keyboard and touch in Chromium, WebKit and Firefox. Cover all seven languages, phone portrait and landscape, tablet and desktop. Verify focus, back, pause, help, old saves and handover between tabs.
- [ ] **WF05** Record the results here with before-and-after screenshots of the menu, pay preview, negotiation, visible walkout and return to work. Include one complete comic exchange with a later callback and one playthrough where a contented workforce needs no intervention. Note any remaining friction. Update the English player instructions and concept to match the verified controls and terms.

# Factory – A smaller left toolbar and more freedom as the business grows

**Success should give players more freedom.** In the first workshop they know every employee and move the packing table themselves. After an acquisition they should gain a business opportunity without inheriting another full shift of routine work. Keep the ability to zoom into the original hall and move that same table decades later.

This extends the player motivation work below, especially GA03–05, GD01–06, GE05–06 and GG01–06. Share the guide, planner, diagnosis, policies and company history. Keep one implementation of each feature and verify it against both lists. Preserve the existing first-shift choices, the five career stages, all founding industries and the completed heatmap work.

## A. Give the left edge five clear destinations

- [x] **UA01** Replace the eleven permanent buttons with five in a stable order. **Build** opens construction, **Bottlenecks** diagnoses lost production, **Views** changes what the player sees, **Transport** manages vehicles and routes, and **Surroundings** explores works and property. Use the German labels Bauen, Engpässe, Ansichten, Transport and Umgebung in the German UI. Keep the title bar, business strip and zoom controls independent.
- [x] **UA02** Move Machines, Logistics, Paths, Hall and Protection into the construction palette. Combine the former Fleet destination with transport operations. Combine Works and Building Land under Surroundings. Keep all existing destinations reachable from sensible places, including product catalogue, material flow, safety, environment, tenders, rail, land auctions and management. Document the before/after routes for reviewers.
- [x] **UA03** Keep the illustrated retro icons, legible labels where space permits, clear selected states and contextual help. Preserve the warning triangle's open-cause count and a distinct auction indicator on Surroundings. A badge should lead directly to its subject. Avoid permanently competing red badges for the same issue.
- [x] **UA04** Keep all five destinations reachable on a phone in portrait and landscape with comfortable touch targets. Let contextual tools fold away to make room for the map. Retain hover, keyboard focus, touch help and accessible names when captions are hidden. Test all seven languages at narrow widths.
- [x] **UA05** Audit `game/district.js`, toolbar styles, hints, keyboard shortcuts, help, guide steps, notifications and links that currently look up old toolbar buttons. Separate the icon library and action routing from the five visible buttons. Give contextual hints a visible parent target when a submenu is closed. Remove obsolete routes once their callers have migrated.

## B. One construction mode from every entry point

- [x] **UB01** Opening Build reveals one contextual strip of seven illustrated categories. Use Machines, Storage & Logistics, Buildings, Paths, Safety, Utilities and Landscaping. The German labels are Maschinen, Lager & Logistik, Gebäude, Wege, Sicherheit, Versorgung and Außenanlagen. Keep the selection adjacent to the map and avoid a stack of category dialogs.
- [x] **UB02** Give each placeable object a clear home. Include presses and packing tables, storage racks, buffers, conveyors, docks and cranes, hall expansion, walls, windows, doors, gates and the office, marked walking paths and roads, barriers and rescue equipment, power, water, exhaust and treatment equipment, trees and outdoor amenities. Keep useful contextual shortcuts to the same catalogue item. Keep the illustrated all-parts matrix available.
- [x] **UB03** Show real object art, price, footprint, orientation, affordability and relevant research. Respect the year and early discoveries. Keep future designs in research until eligible. Preserve the wireframe around the actual art, a visible ground footprint and readable validity cues.
- [x] **UB04** Unify the direct placement path in `game/district.js` and `game/workshop.js` with the draft in `game/planner.js`. Route construction from the guide, machine windows, audits, heatmap remedies, logistics and the map through the same editable preview. Preselect the requested item, target or proposed layout. A single item should be quick to place without surprise charges.
- [x] **UB05** Preserve click-to-select, a move handle on the selected object, drag to move, empty-space deselection, right-click or Space to rotate, touch equivalents, undo, removal and the ability to move the office or remodel outdoors. Distinguish planting and felling from moving trees. Keep workers and vehicles from intercepting construction input.
- [x] **UB06** Allow incomplete intermediate arrangements and show what still needs connecting. Check the complete plan on confirmation, with a clear total, recurring costs, expected downtime and construction time. Preserve trial runs, editable proposals, the ability to discard and return, and visible work by builders. Invalid or stale plans keep their draft and explain the issue. Debit exactly once on acceptance.
- [x] **UB07** Keep land bids, purchases of existing businesses and recurring operating decisions in their own transaction flows. When they lead to construction, take the player to the right site and tool. Switching categories, inspecting a layer or visiting a prerequisite should preserve the current draft. Explicitly resolve any attempt to leave an unfinished plan.

## C. Make map views feel like putting on glasses

- [x] **UC01** Make the five player questions distinct. Bottlenecks asks where the works is losing throughput or money. Traffic shows how people and vehicles move. Machines shows utilisation, wear and failures. Working Conditions shows heat, air quality and hazards. Utilities shows power, fresh water, wastewater and exhaust connections. Keep Bottlenecks on the main toolbar and offer the four specialist layers under Views.
- [x] **UC02** Selecting a layer applies it directly to the live factory. Selecting the active layer again restores the normal view. Provide a compact legend, optional subfilters and a clear way out. Ordinary viewing should leave the factory interactive without a mandatory large dialog, forced camera jump or disabled time controls. Open detailed findings and corrective actions on demand.
- [x] **UC03** Traffic should reveal actual movement, trolley paths, congestion and blocked passages. Machines should make a busy healthy station distinguishable from wear, a breakdown, lack of work or waiting for input. Keep the individual machine inspector for its own inputs, outputs, upgrades and research, including healthy connections.
- [x] **UC04** Give Working Conditions independent switches for heat, dirty air and hazards. Use visible sweat, coughing, smog and danger markers where warranted. Give Utilities a choice of networks and show real runs, sources, endpoints, capacity and missing connections. Distinguish exposure in the hall from the physical exhaust route. Avoid inventing pipes or cables where the simulation only models capacity.
- [x] **UC05** Preserve one-click bottleneck diagnosis, linked list and map, causal selection, measured impact and directly actionable remedies. Keep unrelated scenery gently faded, with the selected chain prominent. Preserve the user's prior specialist layer, camera, tracking and open windows when returning from diagnosis. Keep automatic inspection links focused on the right subfilter.
- [x] **UC06** Reconcile existing overlay IDs in `game/save.js`, `game/inspection-ui.js`, inspection actions, hints and old sessions. Restore earlier Traffic, Maintenance, Hazards, Exhaust and Heat selections to meaningful equivalents. Keep the simulation running in ordinary inspection, respect manual pause and retain the established planning pause.

## D. Find transport and expansion in one place each

- [x] **UD01** Put fleet, active deliveries, inter-factory routes, rail and harbour operations under Transport. Lead with goods in transit, origin, destination, arrival, capacity and the consequence of a delay. Show the relevant shipment or route directly from a problem, supplier or business-strip entry. Distinguish operating a route from building its dock, road, rail connection or crane.
- [x] **UD02** Let players specify what should move, where, how often and with which priorities or reserves. Offer automatic dispatch of eligible vehicles within those rules. Keep manual inspection and intervention available. Surface exceptions such as insufficient stock, an unreachable destination, a missed connection or lack of capacity. Prevent duplicated loads or charges after a handover.
- [x] **UD03** Under Surroundings, make nearby companies, owned works, available land and active auctions easy to distinguish on one map. Offer direct actions for visiting, comparing, investing, bidding, buying and expanding. Preserve access restrictions on foreign works and meaningful distinctions between a minority stake and control.
- [x] **UD04** Keep the selected site, route, lot or auction in context while inspecting details. Returning should restore the map and previous selection. Preserve bid timing, costs, risks and results. An acquisition should immediately show the new site's contribution, its business opportunities and available management support.

## E. Keep strategic depth and simplify routine work

- [x] **UE01** Protect and deepen the decisions that reward planning. Prioritise shared machines, intermediate products and make-or-buy choices, factory layout, well-placed buffers, bottleneck pacing, research leads, new products, competition and acquisitions. Let the player compare the likely impact of an option with the current operation and see the measured outcome where available.
- [x] **UE02** Keep automatic maintenance as the normal starting behaviour where supported. Make the strategy, service threshold, downtime, cost and exceptions easy to understand and change. Preserve explicit settings in old saves. Offer material replenishment early with stock, time to exhaustion, supplier, price and payment limits visible before activation.
- [x] **UE03** Handle power and water primarily as capacity and cost decisions. Show demand, headroom, cost, shortfall and a practical next investment. Keep groundwater, emissions, wastewater, filtration and changing regulations consequential. Present detailed engineering figures on demand.
- [x] **UE04** For exhaust, propose a complete feasible route from pickup through the wall opening and duct to a chimney, including required components, reach, cost and any filter. Allow manual rerouting, reuse of compatible equipment and an understandable failure explanation. Validate and charge the complete plan through Build.
- [x] **UE05** Keep ordinary tax filing automatic and predictable. Retain deliberate player choices and their consequences. Make inspections occasional, distinctive encounters with a named official, clear findings, deadlines and a direct remedy. Combine related notices while preserving separate deadlines and unresolved urgent decisions.
- [x] **UE06** Lead financial decisions with the answer, immediate cash effect, likely monthly result, main risk and whether payroll remains covered. Let players expand into the calculation, market assumptions and alternatives. Preserve uncertainty and the distinction between cash flow, profit, credit and capital tied up in equipment.

## F. Let growth buy freedom

- [x] **UF01** Use the following eras as illustrations of the desired experience. Drive assistance from actual size, repeated work, skills and ownership. Keep the player free to specialise, expand early or remain a small manufacturer. Retain the option of personally operating every site.
- [x] **UF02** In a workshop around 1950, let players know their colleagues, move a packing table, see the first delivery and choose how to resolve a blockage. In a growing business around 1965, shift attention to production lines, material flow, new products and appointing department heads.
- [x] **UF03** In a group around 1985, let directors handle daily operations while the player decides on sites, product families, investments and acquisitions. Around 2000 and beyond, foreground market influence, rivals, technologies and the direction of entire industries. Keep the first workshop visitable and editable throughout.
- [x] **UF04** Use the existing management roles and GD04–05 delegation flow. Offer relevant assistance after repeated work and at the first additional site. Cover individual staffing routines at scale, purchasing, repeat orders, technical service and production. Show salary, authority, spending limits, examples of decisions and what still comes to the owner. Ask before adding costs or granting a mandate.
- [x] **UF05** Make it easy to apply a proven policy to another site with local overrides. Provide a short report on routine work and one prioritised list of exceptions. Keep personal meetings for meaningful staff decisions and distinctive stories. Let the player inspect, change, pause or revoke delegated work without losing context.
- [x] **UF06** Make the benefit of a takeover visible. Show the new product, supplier opportunity, market share or contribution and the director's first useful action. Compare the number of manual tasks before and after the acquisition. With suitable delegation, another healthy site should run through a normal cycle without requiring a second set of routine clicks.

## G. Integrated usability and regression checks

- [x] **UG01** Independently review the current and revised flows as a newcomer, a layout enthusiast and a returning owner of several works. Compare time, clicks, backtracking and accidental purchases for placing a machine, fixing a jam, checking wear, tracing fumes, starting a route and entering a land auction. Record where extra depth still gets in the way.
- [x] **UG02** In the packaged game verify all five destinations and seven build categories with mouse, keyboard and touch. Check phone landscape and portrait, tablet and desktop in all seven languages. Exercise open, switch, close and return, map framing, visible focus, legends, tooltips, scroll, selection, expanded details, unsubmitted input and draft preservation. Check the camera remains free to pan and zoom.
- [x] **UG03** Walk through identical builds from the palette, a machine, an audit and a bottleneck suggestion. Test cancel, undo, stale funds, an invalid intermediate layout, a valid final connection, one charge, real construction time and the changed map. Confirm older navigation and planning tests still cover their original behaviour through the new controls.
- [x] **UG04** Compare a small workshop and a multi-site business over equivalent operating periods with and without delegation. Count recurring actions, interruptions, exceptions, missed deadlines and work left unattended. Check that staff, maintenance, taxes, freight and purchasing still have real costs. Cover a director leaving, ownership loss, save migration, reload and a tab handover.
- [ ] **UG05** Recheck the first 15 minutes alongside the motivation review. Capture representative before/after screenshots, timings and a brief explanation of remaining friction here. Exercise the busiest map views for performance and depth order. Run model and packaged browser regressions, fix failures and mark only verified outcomes complete.

## Acceptance of the live map and construction controls

Five destinations lead to one editable quote, four live filters, a causal diagnosis, the freight desk and a company and property map. The original factory stays visible under the filters. An inspection can interrupt a quote without buying it. The selected location, camera, inspector and draft return on closing the detail view. Hover previews require actual mouse movement so a synthetic mouseover after a touch cannot overwrite a selection.

Packaged Chromium runs covered the five destinations and all seven groups in seven languages at widths of 1366, 834, 390, 844 and 568 pixels. At 568 × 320 the first row of machines now stays visible under the categories. The construction run covered a moving grip, touch rotation, keyboard rotation, changed funds, undo, cancellation, half-built equipment and reloading. The route and atlas runs verified paid freight across tabs, the deciding share, a live auction, scroll position and camera restoration. The layers run also followed a filter through a tab handover with the same door quote. These checks complement the owner and layout trials below.

### Player comparisons

The three reviewers repeated the same six tasks in packaged Chromium. Each cell gives clicks and seconds before → after, with one timed run per route. The baseline was `85fc4fd`. The trials used `f3ac198` for the newcomer, `4c61a98` for the layout player and `c13f380` for the owner. Times include drawing and browser load. They exclude reading and decision time.

| Task | Newcomer | Layout player | Returning owner |
| --- | --- | --- | --- |
| Stamp press | 3 / 0.35 → 5 / 0.37 | 4 / 0.42 → 6 / 0.42 | 3 / 0.87 → 5 / 0.72 |
| Clear the jam | 3 / 1.02 → 3 / 0.98 | 2 / 0.48 → 4 / 0.40 | 4 / 0.79 → 4 / 0.86 |
| Check wear | 2 / 0.28 → 2 / 0.13 | 2 / 0.39 → 2 / 0.13 | 2 / 0.32 → 2 / 0.25 |
| Trace fumes | 3 / 0.39 → 5 / 0.54 | 2 / 0.47 → 3 / 0.25 | 3 / 0.62 → 5 / 1.25 |
| Start a route | 2 / 0.48 → 2 / 0.47 | 2 / 0.46 → 2 / 0.43 | 5 / 0.94 → 3 / 0.74 |
| Bid for land | 4 / 0.64 → 3 / 0.75 | 4 / 0.57 → 4 / 0.59 | 4 / 0.76 → 3 / 0.72 |

The layout player also rotated the press, used the findings shortcut and confirmed the 25 M door. The newcomer tried both opening remedies. The owner cleared a packing queue for 70 M and scheduled a 24-board shuttle between two subsidiaries. No run needed a backtrack. A map click used to buy the press immediately. The two extra clicks select a category and approve the 95 M quote. The player can inspect traffic without losing its position, price or rotation. The first duct inspection took five clicks through Utilities, so a broken line now has a direct check in the legend. Touch confirmed the four-click repair path. The smog map takes two clicks.

An independent 15-minute replay found a routine raise request at 419 s, just ahead of the first payment, and a quote that looked like a second charge for an active batch. The guide now labels the current quantity and the optional extra batch separately. Routine pay talks can wait for the receipt or until month eight. A wage cut or missing colleague can still prompt a visit. Repeating the two runs with the updated controls produced the same first payment at 420.02 s, a 90 M research investment at 480 s and three deliveries each. The first ordinary pay conversations moved to 479.75 s and 488.50 s.

[Before, full workshop](art/03-spiel/controls-before.png) · [After, same workshop](art/03-spiel/controls-after.png) · [A route between subsidiaries](art/03-spiel/controls-route.png) · [Editable extraction plan](art/03-spiel/controls-duct.png)

### Capacity and rendering checks

The catalogue, machine, inspector and heatmap all quoted the same fan, wall crossing and chimney at 136 M for 22 seconds at normal speed. The filtered variant cost 331 M. The player can move the route, undo an incomplete section or cancel without paying. The tests recheck affordability on confirmation, a single debit, commissioning, the monthly report and a later gap in the pipe. Automatic tax calculation still uses the selected declaration. The forecast distinguishes paid inputs, wages, available cash and the estimated break-even quantity.

The performance run used the full 13 × 16 founding hall and four acquired works, then 2,000 staff with 258 on shift. A cache eviction loop repeatedly rebuilt the floor as neighbouring works entered view. Stable resolution bands kept the same memory limits. The desktop diagnosis went from 4.8 to 18.4 frames per second in these runs.

| Chromium viewport | Founding hall | Four acquisitions | Personnel window | Heatmap | Peak cached canvases |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop 1366 × 768 | 28.0 | 19.8 | 20.0 | 18.4 | 64 MiB |
| Phone 390 × 844 | 29.0 | 25.1 | 20.0 | 19.7 | 48 MiB |
| Tablet 1024 × 768 | 20.0 | 20.0 | 20.0 | 20.0 | 48 MiB |

These are frame rates from a shared development machine with emulated screen density, no CPU throttling and adaptive detail. The game clock ran at 99–101% of nominal speed on the measured segments. The benchmark keeps office appointments outside its sampling window. On physical devices the result will depend on the browser and graphics hardware.

**Parallel delivery requested by the player.** Use more than three distinct subagents for this work. Split the seven packages across separate Git worktrees, for example toolbar and navigation (A), construction (B), map views (C), transport and surroundings (D), operating defaults and utilities (E), delegation and progression (F), and independent playtesting (G). Use successive waves when simultaneous slots are limited. Agree on common commands, preserved navigation state, plan ownership and legacy overlays first. Coordinate ongoing motivation work and shared files with one integration owner. Review, request fixes, merge accepted work into main, update this checklist and repeat the integrated playthroughs.

---

# Factory – Player motivation, simpler decisions and the rise of an industrialist

**First priority is the opening 15 minutes.** Players should see what they made, understand which decision changed the outcome and have something tangible to look forward to. Make the factory itself tell that story. Keep the pleasure of watching it run, the freedom to experiment and the option to play indefinitely after earning the title. Give each success a consequence the player can see or use.

## Starting point and comparison runs

In a model-only comparison of the standard can works, the player started with 200 M, net worth of 1,050 M and an order for 120 cans. At 1× the first stock arrived after 4.17 s, the first pair of components was ready after 5.93 s and the trolley stopped after 11.27 s. The first complete order was **forecast** to load after about 5 min 23 s, with the 360 M invoice payable later. The Christmas target of 24 units shipped by the end of December is a valuable early decision.

| Decision at 22 s | First can packed | First load shipped | Christmas outcome | Units shipped at 121 s | Cash | Morale | Reputation |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| Let the shift run | 46.38 s | 70.43 s | Missed at 120.02 s | 12 | 157.58 M | 78 | 40 |
| Build another door for 25 M | 27.32 s | 63.10 s | Earned at 104.72 s | 28 | 164.43 M | 78 | 45 |
| Stagger breaks | 27.32 s | 51.77 s | Earned at 96.58 s | 24 | 189.43 M | 74 | 45 |

These are comparison points from one layout, not guaranteed times or balance targets. Reproduce with `startShift()`, `tick(s,step/secondsPerDay)`, and either no change, `buildDoor(s,6)` or `sharedBreaks(s,false)` after 22 active seconds. Also play the packaged game using its real controls and construction delays. Preserve the choice between spending money, changing working conditions and accepting a missed premium. The extra door remains useful after Christmas. Lower morale can matter long after the first payroll.

## A. Make the first 15 minutes compelling

- [x] **GA01** Observe a fresh founding at normal speed. Record the time to the first visible result, first choice, first change caused by the player, first shipment, first cash receipt and next self-chosen investment. Track dead time, competing prompts and cases where the player needs to reopen a window to proceed. Repeat after the changes.
- [x] **GA02** Start with a human, concrete goal. Name the customer, show what they ordered and distinguish the small Christmas delivery from the whole order. Make the paid inbound load, first working machine and remaining journey easy to follow without reading a manual. Use the actual starting industry, model, customer and layout.
- [x] **GA03** Replace the seven consecutive introductory explanations in `game/hints.js` with short, situational guidance at the moment of use. Teach the player by following material, investigating the first delay and observing the result. Introduce controls, hiring, research and finance when relevant. Retain the question mark, replay, dismissal, per-company memory and a quick way for experienced players to opt out.
- [x] **GA04** Let the first stop become a decision. Show who is blocking the trolley, where and why. Compare waiting, an editable second door and staggered breaks using the existing trial and planning tools. Show cost, construction time, likely Christmas outcome, morale implications and whether a proposal fits this layout. A player who has already solved the problem should get credit and move on.
- [x] **GA05** Keep the short target visible while the full order progresses. Use the actual counts for produced, packed and shipped goods, the outstanding quantity, the deadline and the next payment. Show the difference between a pallet leaving, an invoice being written and the money arriving. Let the player take a useful next step during production.
- [x] **GA06** Reward both successful approaches fairly. When the premium is missed, retain the order, show what has already shipped and offer a practical recovery. Preserve the customer's sense of humour. Avoid a restart, a repeated reprimand or an artificial cash grant.
- [x] **GA07** Bridge the time from the first bonus to the first full payment and reinvestment. Offer a realistic next order, a process improvement or a path to a second product using existing equipment. Show what can be afforded after payroll. In the can example, compare the actual price and lead time of researching toolboxes with using the current line for another batch. Recompute the suggestion if conditions change.

## B. Give successes a visible moment

- [x] **GB01** Mark the first finished product at the correct machine or table with a brief glint on the actual item and a pleased reaction from the worker on duty. Use the industry's own product art. A pressed part and a finished can are different milestones.
- [x] **GB02** Give the first real pallet departure a small wave from the forklift driver or loader. Keep the load, forks, truck, people, doors and shadows in correct isometric order. Let the shipment remain visible while the counters advance.
- [x] **GB03** Make the first resolved bottleneck memorable. Show the queue draining, workers returning and a measured before/after comparison. Credit manual fixes as well as interventions proposed by the problem view. Use the existing observation and attribution rules in `game/interventions.js`. If evidence is weak or demand changed, say what was observed and avoid promising a gain.
- [x] **GB04** Celebrate the Christmas premium with a distinct cash-register flourish, the existing local coin effect and a signed thank-you from the actual buyer addressed to the player's company. Book the real 32 M payment and reputation change exactly once. Respect mute, volume, reduced motion and off-screen activity.
- [x] **GB05** Put the first completed customer order in the next appropriate newspaper with the actual factory pictured, the company name, customer, date, product and quantity. Refer to the invoiced amount accurately. Give the first payment its own satisfying receipt in the ledger. Preserve the article for later reading.
- [x] **GB06** Keep celebrations brief, optional and non-blocking. Use the world, a compact acknowledgement and an archive together. Combine simultaneous firsts into one story, prioritise urgent decisions, and preserve the player's camera, focus, speed, pause, active window and draft. Reserve coin effects for real transactions.

## C. Show what the player is saving for

- [x] **GC01** Add a discreet preview of the next visible reward in the existing goal or director area. Show a recognisable miniature, name, actual progress and what is missing. For example, 1,850 M of the 2,600 M needed for the deluxe Beetle is about 71%. Let the player inspect the reward and choose another ambition without adding a permanent dashboard.
- [x] **GC02** Cover the director's clothes and office, car, house through luxury estate, perimeter fence through gold, and employee-funded statues. Read the actual thresholds and eligibility rules from `game/company.js` and related systems. Explain staff support, cash or other conditions where relevant. Keep one company balance and distinguish cash, tied-up capital and net worth. Borrowing alone must not count as enrichment.
- [x] **GC03** Let Hilde occasionally leave an illustrated car catalogue or a suitable period detail on the desk as a threshold draws near. Reveal the real new car, office detail, house extension, gate or monument at its correct location when earned. Offer a voluntary camera visit with an easy return. Keep automatic improvements automatic.
- [x] **GC04** Allow setbacks to affect the visible status as they do today. Preserve the memory of the first achievement. Avoid replaying an unveiling, paying a second bonus or constantly switching the advertised goal when wealth fluctuates around a threshold.

## D. Reduce administration and protect player attention

- [x] **GD01** Align the guide, notification shelf, business strip, Hilde and heatmap on the same leading cause and next action. One late truck with many waiting stations deserves one explanation. Keep the chosen long-term goal accessible during an emergency and restore it afterwards. A healthy plant should invite a growth decision.
- [x] **GD02** Give a decision window a short answer first. Show the expected result, cost now, running cost, time, most important risk and recommended next action. Keep assumptions, calculations, alternative offers and the full comparison available on demand. Distinguish cash, projected profit and measured throughput in both labels and units.
- [x] **GD03** Preserve player agency and the existing colour and button conventions. Make the primary action obvious, use equal weight for real alternatives, and keep filters distinct. Showing a location preserves the source window and its state. Failed or cancelled actions leave the player able to continue. Confirm costs only through the usual transaction or construction flow.
- [x] **GD04** After repeated comparable manual tasks, offer to delegate that specific routine with one short explanation. Cover reordering, repeat sales, preventive maintenance and managing further plants. Reuse existing automation, `game/management.js` roles, salaries, advice modes and limits. Show what will happen next, why and at what cost. Never hire, spend or delegate without the player's decision.
- [x] **GD05** Let the player change limits, review recent decisions, take control back and decline future suggestions. Summarise successful routine work quietly and surface actionable exceptions. Check insufficient funds, lost ownership, a changed price and a departed manager. Expansion should free time for strategy.
- [x] **GD06** Keep one question in focus on small screens. Avoid a tour bubble, a modal prompt, a newspaper and an alert competing for the same space. Preserve useful first-use help and the ability to inspect any machine. Report where players can watch the factory for a full production cycle without an unnecessary interruption.

## E. Build a career between the first order and industrial magnate

- [x] **GE01** Extend the existing guide stages and milestones in `game/guide.js`, `game/guide-stages.js` and `game/company.js` with optional intermediate ambitions. Show one achievable next step, current progress, a concrete benefit and a direct route to the relevant decision. Support different orders of achievement and free play. Keep all existing actions available to experienced players.
- [x] **GE02** Recognise the first regular customer and the first profitable month. Define a regular customer through actual repeat business or a standing agreement. Use the closed month's operating result for profitability. Loan proceeds and share issues do not count as earned profit. Show the returning customer's name or the source of the margin.
- [x] **GE03** Celebrate launching the first own product brand and running the first automated production line. Tie each to real production and a recognisable model or line. Distinguish an invention, its first sale and a sustained automated run. Use the existing spoof brands, product graph, research and equipment.
- [x] **GE04** Make becoming market leader in a specific product a visible ambition. Show current share, the closest competitor, the lead or gap and the period being measured. Apply a consistent rule for ties and empty markets. Record the first lead even if it is later lost.
- [x] **GE05** Separate buying the first minority stake, securing a first controlling stake of at least 51%, and putting the first fully delegated plant under a director. Show the changing rights, expected cash left after the deal and what the acquired factory contributes. Allow a direct takeover without forcing a minority purchase first.
- [x] **GE06** Turn further expansion into a sequence of meaningful choices. Highlight a nearby supplier, customer or complementary works and the actual value of linking them to the group. Track controlled sites against `magnateGoal` and celebrate earning the title. Continue indefinitely with fresh ambitions such as another market lead, a stronger group or a larger estate.
- [x] **GE07** Give the player durable keepsakes in the office. Frame the first product, preserve the first invoice or customer letter, and display certificates and newspaper clippings for major achievements. Make each inspectable with date, company, people and result. Keep the writing desk, Hilde and stairs usable as the collection grows.

## F. Make people remember what the player did

- [x] **GF01** Let the staff mark the thousandth finished or shipped unit with a short on-floor celebration. Choose a clearly labelled counter and use it consistently. Handle batch crossings and use a recognisable product from the player's actual history. Keep shift schedules and production intact.
- [x] **GF02** Have a long-serving employee recall the little workshop after 20 years. Use actual seniority, names and early events. If nobody from that period remains, let Hilde or the company archive tell the story accurately. Give employees a reason to remember specific choices such as a new doorway or staggered breaks.
- [x] **GF03** On takeover, show the company sign changing at the correct works. Let employees and neighbouring founders react to the actual deal. Show the difference between investing in a company and taking control of it. Preserve the acquired firm's recognisable identity.
- [x] **GF04** Let rivals comment on the player's rise. A former rival who once refused a meeting can eventually request an appointment. Use real prior responses, standing, shareholdings and business interests. Give the meeting a useful proposal and let the player decline.
- [x] **GF05** Announce meaningful production records using comparable periods, with the old and new figures, product, site and date. Avoid a message for every additional unit. Use the best runs and first achievements for later callbacks in conversation, advertising and the newspaper.
- [x] **GF06** Write dry, varied, situation-specific lines for Hilde and the workforce. For example, “Remember when we couldn't afford another door? Now we own the door factory.” Use that premise only if the history and actual acquired business support it. Adapt the joke to a real supplier or product otherwise. Reuse the existing memory and repetition safeguards across all channels.

## G. Integration and player acceptance

- [x] **GG01** Agree on stable event identities, eligible facts, dates, responsible people, company and site IDs, and a single owner of each trigger. Reuse existing milestones, customer history, intervention comparisons and chronicle entries. Keep memory bounded and company-specific. Prevent duplicate payouts, repeated firsts and stale actions after reload, manual save, company switch, tab handover or loss of control. Migrate legacy saves without restarting or replaying an entire career.
- [x] **GG02** Include German, English, French, Italian, Spanish, Japanese and Chinese from the start. Check natural humour, names, number and date formatting, accessible labels, keyboard focus, touch targets, hover help and long translations. Respect mute, reduced motion, manual pause and background behaviour.
- [x] **GG03** Review illustrated assets and animations in the running game. Use real sprites in the retro style and the shared 120° projection. Test occlusion, zoom, moving staff, overlays and remodelled layouts. Measure a busy plant and a group of factories on desktop, phone and tablet. Keep effects light enough for slower devices.
- [x] **GG04** Run the three opening comparisons above plus a late decision, a missed premium followed by recovery, and a layout that already avoids the jam. Exercise all starting industries. Check the actual cash ledger, contribution, invoice date, morale, reputation, measured throughput and time to the next meaningful decision. Verify that fast-forward and pause cannot duplicate or swallow rewards.
- [x] **GG05** Play the first 15 minutes in the packaged game with mouse and touch. Have independent reviewers approach it as a new player, a production optimiser and a returning owner of several companies. At each turning point ask what changed, which decision caused it and what is worth doing next. Record confusion, unnecessary clicks, interruptions and idle stretches alongside success moments. Address the biggest obstacles and repeat the playthrough.
- [ ] **GG06** Exercise a long career including growth, a downturn, lost and regained status, employee turnover, a change of brand, a takeover, automation, a market lead and industrial magnate. Verify that callbacks still make sense after decades. Run the existing regression suite and new model and packaged browser tests. Record results and representative screenshots here. Check off work only after integrated verification.

## First-shift playtest and acceptance

Three initial reviews used the packaged game. The newcomer saw three notices and a static first tip while the trolley was already stuck. The optimiser found the comparison late and could not use the pause button on the map. The returning owner saw the same tour over a group of four acquired works. The guide now advances with shipments, quotes and actual payment, the map allows pausing, and the introductory notice yields to the coach. The owner can choose a lasting ambition in the office.

We founded real 13 × 16 works in Chromium and drove 900 active seconds per company at the normal fixed simulation step. A mouse ordered the door, touch staggered breaks. Each decision was made at 22 s. Times below are simulation seconds, excluding time spent reading or planning. The two companies kept their own customers, records and cash.

| Run | First pack | First measured gain | First load | Premium | Full invoice | Cash received | First reinvestment |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1366 × 830, door | 27.32 | 50 | 63.10 | 104.72 | 382.08 | 420.02 | Toolboxes, 90 M at 480 s |
| 390 × 844, breaks | 27.32 | 39 | 51.77 | 96.58 | 393.35 | 420.02 | Toolboxes, 90 M at 480 s |

Both firms completed three orders by 900 s. No mandatory visit interrupted the first full order through payment. The longest stretch was between the premium and final dispatch. The guide now gives a production breakdown, next payment and a quote for a subsequent order or research during this interval. Both firms finished with 360 M recorded for the first order, distinct from the 32 M bonus. The waiting run kept its contract, received 360 M and could reinvest despite missing Christmas. A late order can miss the threshold. Compare the current draft again after continuing the clock.

[Earlier opening](art/03-spiel/shift-before.png) · [Cause and named employees](art/03-spiel/shift-choice.png) · [Phone comparison](art/03-spiel/shift-trial.png) · [Measured change](art/03-spiel/shift-result.png)

Reproduce the controls in `tests/opening.py`, `tests/scenes.py` and `tests/wealth.py`. The latter also covers the source page, keyboard return and tablet. `tests/industries.py` runs all four founding products in all three layouts. The three historical controls are assertions in `tests/opening-compare.test.cjs`. These captures document the first integration, before the five-destination toolbar.

### Language and access checks

Chromium, WebKit and Firefox exercised the seven map translations and the switch between tabs, then the first pack, pallet, premium, invoice and payment. Chromium also ran the packed translation, audio, touch, hints, notifications, careers and memory checks. The offer test exposed a second step when leaving an empty construction plan. It now verifies both the cancellation of the placement and the return to research. These checks cover named scenes and input paths. Humour and idiom across the full script still benefit from native-speaker playthroughs.

### Ownership, memory and delegation

An early takeover exposed a dead end. The blocked trolley notice led to the next takeover candidate. In the revised phone test the same notice leads to the door and break comparison with three subsidiaries, both before the first shipment and after repeat deliveries. An inbound truck in its final five seconds leaves the first payment and laboratory decision in view. A longer interruption remains traceable from the business strip, alert and guide to a single cause.

The packaged career, office, memory and management checks exercised 1366 px and 390 px, all seven languages, keyboard, touch and a second controlling tab. The simulation tests include a large shipment that earns a market lead and crosses 1,000 in one batch. Neither event repeats on reload. The first own brand requires delivery of a marked item. The line certificate requires twelve consecutive automatically packed items. A tie earns no market lead. External supply without named competitors is treated as one combined rival. The office retains the original name if a company later changes its name.

The operating comparison in `tests/routines.test.cjs` uses the same paid headquarters, prices and one-month period. An interruption is a day requiring one or more approvals. A takeover adds Sonder & Wunsch Automobile. The final row includes authority for the site director.

| Operation | Approvals | Days interrupted | Exceptions | Missed deadlines | Pending | Orders shipped | Cars sold |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Workshop, individual decisions | 6 | 3 | 0 | 0 | 0 | 1 | 0 |
| Workshop, delegated | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| Two sites, individual decisions | 12 | 7 | 0 | 0 | 0 | 1 | 4 |
| Two sites, delegated | 0 | 0 | 0 | 0 | 0 | 1 | 4 |

All four ledgers include 20 M payroll, 3 M freight, 7 M tax, 12 M service, 8 M raw materials and 15 M headquarters costs. The site director costs another 8 M. A shortfall, price change, lost stake or departed manager invalidates a proposed approval. Earlier manual settings survive migration. This comparison concerns one healthy month. Other sites and tighter limits can still require intervention.

**Parallel delivery.** Start with independent gameplay and UX reviews. Agree on shared event facts and interfaces, then split the opening and guide (A), reward scenes and sound (B), visible wealth (C), decisions and delegation (D), career and keepsakes (E), and human callbacks (F) across separate Git worktrees in waves. Coordinate overlapping guide, office, news and management files. One integrator owns shared registration, persistence and this checklist. Include tests and localisation with each package. Review changes, request fixes, merge accepted work into main and perform the combined playthroughs (G). Preserve the earlier acceptance records and finish any remaining bottleneck work.

---

# Factory – Problem view and bottleneck heatmap

The player should be able to answer three questions at a glance. What is holding up my factory? What can I do here and now? Did it work? Make this a playable troubleshooting mode in the existing factory view. Keep the simulation running while the player observes the hall and preserve manual pause.

Use the existing diagnosis in `game/constraints.js`, station evidence in `game/diagnostics.js`, the production strip and overlay in `game/constraints-ui.js` and the markers in `game/sprites/pressure.js`. Extend them together so that the list, heatmap, station windows and Hilde agree. The current panel mainly explains one leading cause and several buttons open general menus.

## A. Rank causes and measure their effects

- [x] **BA01** Give each active cause a stable identity, location, duration, supporting measurements and affected stations, workers, lines and orders. Group shared causes across lines. One delayed truck holding up seven machines and twelve workers should produce one entry with nineteen affected entities.
- [x] **BA02** Trace blocked output upstream and missing input downstream. Distinguish missing supplies, understaffing, overloaded stations, full buffers, blocked routes, traffic jams, dispatch delays, wear and failures. Show separate independent causes side by side.
- [x] **BA03** Rank by likely business impact, deadline risk, severity and persistence. Estimate missed units and lost contribution per month where the data supports it. Cap losses by remaining demand and expected delivery time, avoid counting the same loss twice and label estimates clearly.
- [x] **BA04** Keep a bounded history for the last few minutes of active play. Identify recurring delays and the fraction of time spent waiting. Exclude normal batch collection, planned holds, deliberate just-in-time pauses, idle shifts and periods without demand. Freeze the history on pause and in background tabs.

## B. Show the problem in the factory

- [x] **BB01** Add a warning triangle with the number of open causes to the left toolbar. Link it to the existing production strip and bottleneck view. A single click or tap should open both the map overlay and the problem list. Restore the previous view on exit.
- [x] **BB02** Lightly desaturate the animated playfield. Draw translucent heat on the actual isometric floor tiles, machine footprints, buffers and road segments. Respect the 120° projection, correct depth order, camera, zoom and changed layouts. Keep people, vehicles and detailed sprites legible.
- [x] **BB03** Use pulsing red for the root cause, orange for backed-up output, blue for waiting, violet for staff overload, yellow for developing risks and muted neutral tones for healthy areas. Combine colour with distinct symbols, a legend and a low-motion option. Keep short transient events from making the map flicker.
- [x] **BB04** Let intensity reflect sustained and recurring problems. Animate directional arrows along the actual material flow. Selecting a cause highlights its chain and dims unrelated issues. Mark the precise blocked passage, delivery point or workstation. Hover and tap should explain the measurement behind a highlight.

## C. Make the list useful at a glance

- [x] **BC01** Open a compact retro panel on the left with a count and a prioritised list. Put the cause, location and most useful consequence on each row. Examples include packing utilisation and blocked presses, stock exhaustion versus delivery, forklift time lost in traffic, or a press nearing failure.
- [x] **BC02** Keep selection and scroll position stable while the figures update. Selecting a row frames the cause in the unobstructed map area. Selecting a hot spot opens the same detail. Provide a way back to the overview without losing context.
- [x] **BC03** Explain the selected constraint in plain language with live figures. For example, the presses make 480 cans per month and packing can handle 320. Show why an extra press would only fill the buffer. Keep the underlying measurements available on demand.
- [x] **BC04** Separate active faults, impending risks and optional improvements. When the factory is healthy, say so and offer a quiet “Optimierungspotenzial” section. A fully utilised machine with no adverse effect should never generate a false alarm.

## D. Offer remedies the player can actually use

- [x] **BD01** Compare feasible remedies for the selected cause. Show one recommended primary action, alternatives, one-off and ongoing costs, expected effect and trade-offs. Use the actual plant, research, workforce, demand and next constraint. Explain unavailable options and their prerequisites.
- [x] **BD02** For packing, compare reassigning an available worker, adding a worktable, installing a conveyor and using bottleneck pacing. Distinguish extra throughput from reduced work in progress. Estimate what the station losing a worker would sacrifice.
- [x] **BD03** Offer targeted actions for other problems. Examples include ordering the missing input from a supplier who can arrive in time, scheduling service on the exact press, changing a buffer before the constraint, or opening the blocked route for editing. Show when waiting for a confirmed delivery is sufficient.
- [x] **BD04** Give each remedy a concrete button. Reuse existing business actions and preselect the affected object, product or employee. Open construction with the correct tool, a valid proposed location where possible and a visible preview. Let the player adjust or cancel. Charge only on confirmation and retain normal construction time.
- [x] **BD05** Recheck availability, prices and the cause at confirmation. Prevent duplicate purchases, stale assignments and actions against a removed machine or another company. A cancelled proposal should return to the same diagnosis without a charge.

## E. Show whether the intervention worked

- [x] **BE01** Let the player watch the queue drain, the heat fade and waiting workers return to work. Distinguish a remedy under construction from a resolved problem. Keep the next limiting station visible as the bottleneck shifts.
- [x] **BE02** Compare before and after over a useful observation period. Show a short, one-time success message with measured throughput change and the next constraint. Only quote a financial benefit when the evidence supports it. Avoid claiming gains from unrelated changes in demand, orders or deliveries.
- [x] **BE03** Give Hilde occasional dry, situation-specific advice. For example, she might have applied for two extra arms for the lone packer working behind four presses, or suggest holding the company party in the gap between the last sheet of tinplate and Thursday's delivery. Match facts to the actual game, vary the lines and keep actions visible.
- [x] **BE04** Include hints, button help, accessible names, estimates, units, plural forms and Hilde's lines in German, English, French, Italian, Spanish, Japanese and Chinese. Keep the controls usable with a mouse, keyboard or touch.

## F. Integrated acceptance

- [x] **BF01** Test shared deliveries, independent simultaneous constraints, a full output buffer, worker overload, a blocked crossing, repeated congestion and wear. Verify ranking, affected counts and conservative loss estimates. Include healthy, low-demand, paused and intentional just-in-time cases.
- [x] **BF02** Play a can factory from an overloaded packing station through diagnosis, comparison, preview, cancellation, placement, construction and recovery. Confirm the next bottleneck, the throughputs and the cash ledger. Repeat with a staffing intervention and a late delivery.
- [x] **BF03** Check the packaged game on desktop, tablet and phone. Verify hit targets, colour-independent cues, long translations, overlays, depth order, zoom and camera framing after a remodel. Measure performance in a busy factory and keep history and rendering costs bounded.
- [x] **BF04** Check old saves, reload, company switching and tab handover. Keep observations and follow-up messages tied to the correct company. Run the existing regression suite and record results and representative screenshots here before checking off the integrated work.

### Acceptance notes · 13 December 2026

The station inspector follows inputs and outputs for one machine, including healthy connections. The warning triangle groups symptoms across the works. Choosing a row or a floor marker preserves the colours of the relevant machines, workers and routes while the surroundings fade. The selected cause stays linked by ID when the ranking changes.

- `node --test tests/{problems,interventions,remedies}.test.cjs` passed 22 checks. One late truck affected seven stations and twelve people. One order's missed sales were counted only once. Pause, background playback and reload did not add observations. History retains up to 32 causes over 180 active seconds.
- `python tests/problem-play.py --capture` ran the packaged can works. Both browser tests use the founding dialog and assert the 13 × 16 hall before preparing any queues. Cancelling kept 200 M. Confirming once booked 70 M and left 130 M. The extra table took 14 seconds to become usable. In a separate run, moving a spare employee to packing changed the measured output from 8 to 15 cans in two 24-second windows. The trolley became the next constraint. One late prepaid delivery cleared without a second purchase.
- The same run loaded a first-edition checkpoint and carried the measurement through reload, another company and a transfer to a second tab. The most recent confirmed measure is tracked per company. The comparison uses 12–24 seconds of active play on each side, excludes construction and withholds success when demand, the order or an unrelated receipt changes.
- `python tests/problem-map.py --all --capture` checked occlusion, routes, selection, zoom, remodelling and motion reduction in Chromium, WebKit and Firefox. Chromium and WebKit also exercised desktop, tablet and phone controls, including all seven languages at 390 × 844 and landscape layouts at 667 × 375 and 844 × 390. In one local Chromium run with 2,000 employees and 258 on shift, 60 frames averaged 1.88 ms of heatmap drawing commands per frame, with seven route rebuilds and at most 40 heat targets. This measures script time on the development machine.
- `python tests/machines.py` and `python tests/career.py` passed on the integrated package. The career scenario now staggers breaks to isolate the wear report, checks the same employee from the walk to the knock, and leaves the blocked doorway scenario to the separate briefing test.
- The full regression run passed 539 Node tests with zero skips (`node --test --test-concurrency=4 tests/*.test.cjs`) and all 58 browser scripts in the Pages workflow. The first run exposed a different property order in reloaded histories. The fix preserves byte-for-byte save comparisons. The additional dock quote test passed in the 22 targeted checks above. Both problem playthroughs were repeated in the full starting hall.

[Full starting hall](art/03-spiel/gruendung-reihenbau.png) · [Overloaded packing table](art/03-spiel/engpass-packtisch.png) · [Measured result and next constraint](art/03-spiel/engpass-wirkung.png) · [Blocked passage on a phone](art/03-spiel/engpass-mobil.png)

**Parallel delivery.** Agree on the shared diagnosis and remedy data first. Split A–F across separate worktrees, with additional owners for the individual remedy families and localisation where useful. Keep one integration owner for shared UI registration and this checklist. Review the combined player journey after merging.

---

# Factory – Characters, industrial satire and a working front office

The player should recognise who is speaking, remember what happened and understand the business behind the joke. Start with **Hilde Band and the staircase**. A worker should be able to walk up from the shop floor, wait at Hilde's desk, enter the director's office when invited and come back down. A player should be able to follow that whole exchange on the map.

This is an implementation checklist. Keep the existing local work, including untracked files, when preparing isolated worktrees. Check items off on the integrated branch after the relevant gameplay checks. The references below describe the starting point in the working tree and may have moved by the time a package starts.

## 1. Scope and editorial rules

These are totals for the finished game across all eras. Count existing material after review. One original scene translated into seven languages counts once. The initial counts are leads for an inventory, not acceptance results.

| Material | Local starting point | Target |
| --- | --- | ---: |
| Applications | 55 stories, each with two answers | 100 stories and 200 answers |
| Shop-floor conversations | 83 scene entries, including follow-ups and short pieces | 300 complete conversations |
| Hilde's remarks | About 23 entries, including shared lines | 150 distinct remarks |
| Customer requests and complaints | 17 product notes | 100 cases |
| Newspaper | Articles, classifieds and readers' letters exist | 200 pieces |
| Authorities and inspectors | Inspector voices and audit remarks exist | 80 cases |
| Rival firms | Personal greetings, remembered refusals and return visits exist | 100 exchanges |
| Recurring stories | Some links between events and later reactions exist | 50 branching stories |
| Visual humour | Sleep bubbles, steaming food and an animated phone exist | 50 distinct visual sequences |

- [x] **E01** Inventory playable content by stable ID, category, speaker, trigger, era, translation coverage and route into the game. Identify unreachable entries, near duplicates and filler before calculating the remaining work.
- [x] **E02** Count complete pieces. Reordered dialogue, mood substitutions, changed numbers, different product names, extra frames and a second language do not increase the total. Count a recurring story separately only when it has its own persistent progression.
- [x] **E03** Give every joke a specific cause in the factory, the industry, the character's history or the current era. Aim for dry absurdity, workplace politics and recognisable human behaviour. Cut random punchlines such as the sausage claiming mileage from the slaughterhouse.
- [x] **E04** Give each scene a straight reading. Someone who misses the reference should still understand what happened, why it matters and what they can do. Keep prices, deadlines, instructions, hazards and button labels unambiguous.
- [x] **E05** Let ordinary work, kindness, success and silence have space. Vary length and intensity. A raised eyebrow can carry a scene. Avoid interrupting play with a series of compulsory joke windows.

## 2. Hilde's own room and a staircase people can use

Start in `game/sprites/press.js`, `game/sprites/visit.js`, `game/briefing.js`, `game/briefing-ui.js`, `game/navigation.js`, `game/remodel.js` and `game/blueprint.js`. Hilde currently shares the director's office. The existing stair path, staff visits and director's walk to the car are useful starting points. **Deliver the room, stairs, paths and interaction together.**

- [x] **R01** Give Hilde a visibly separate, glazed front office on the upper floor. Make the sequence legible from a normal playing distance. The stairs lead to a landing, an entrance to reception, Hilde's desk, a waiting area and a separate inner door to the director.
- [x] **R02** Design the room around a real aisle. Include her own desk, phone, typewriter, in-tray, filing cabinets, coffee machine and visitor chairs. Keep the doorway, walkable floor and both sides of the desk visible through the cutaway.
- [x] **R03** Rebuild the staircase with a believable first step, continuous stringers, evenly spaced treads, a handrail on the open side, headroom and an upper landing flush with the front-office floor. End the rail at an actual opening. No step into glass, a wall or a gap.
- [x] **R04** Derive stair treads, feet, handrails, doorways, waiting positions, desk and exit from the same office-local coordinates. Use the 120° projection in `game/draw.js`. Replace absolute position checks for walking upstairs or repainting rails, including those in the director's visit drawing.
- [x] **R05** Connect shop-floor pathfinding at `officeExit` to the stair path and upstairs destinations. Walk both ways, planting feet on the steps. Turn on the landing, open the correct door before crossing, close it behind the visitor and keep feet on the same floor at the threshold.
- [x] **R06** Route a real employee briefing through reception. The employee approaches Hilde, waits for her acknowledgement, is shown in for the briefing and walks back to work. A visitor who only needs reception should stop there.
- [x] **R07** Route the director through both doors and down the same stairs when leaving for a meeting. Show the reverse trip after parking. Keep the existing drive, destination meeting and return-to-desk state in sync. Never show two directors.
- [x] **R08** Let Hilde stand, greet someone, answer the phone, cross to the files and return to her chair. Give visitors distinct waiting positions. Handle two people meeting at the door or on the stairs without clipping, deadlock or an endless queue.
- [x] **R09** Draw the near rail, far rail, glass, door leaves, stair opening, furniture and moving people in the right depth order at every step. Test a person on the shop floor behind and underneath the stairs at the same time as a visitor above.
- [x] **R10** Make Hilde and her room separately selectable from the director. Clicking or tapping either opens reception with her current message and relevant actions. Retain the management-menu route. In construction mode, select the building as one movable unit.
- [x] **R11** Show the complete footprint, entrance and required approach in construction previews. Allow temporary conflicts while planning. At confirmation, highlight a blocked entrance or missing route and explain how to restore access. Preserve usable floor below elevated sections.
- [x] **R12** Support moving the office as a unit, undoing the plan, commissioning work and resuming after construction. Resolve visits already underway safely. Preserve existing small factories and old saves without moving or deleting neighbouring machines to make room.
- [x] **R13** Update furniture and equipment over the decades, from rotary phone and typewriter to later office equipment. Show prosperity and lean times in wear, repairs and furnishings. Keep the same recognisable layout and a clear route in every era.
- [x] **R14** Record a browser walkthrough at normal and close zoom in the starter factory and after relocating the office. Follow an employee up and down, the director to the car and back, and a visitor waiting during a call. Verify pointer and touch hits, door transitions, shadows and rail occlusion.

## 3. Hilde Band as a lead character

The mechanic Erna Kroll on `game/title.webp` is the reference for expressive character art. See `art/TITELBILD.md`. Hilde gets her own identity alongside Erna and the player-director. Build on `officeSecretary`, `deskPortrait` and `receptionMessage` in `game/sprites/press.js` and `game/satire-ui.js`.

- [x] **H01** Establish Hilde's voice. She runs the diary, understands the accounts, knows the people and protects the business. She is discreet with visitors, candid with the director and capable of disagreeing without sounding like a tutorial.
- [x] **H02** Give her an original, large illustrated portrait with a recognisable profile, glasses, hairstyle, costume and posture. Match the title art's expressive eyes, warm colours, inkwork and material detail. Make her recognisable in the tiny office sprite too.
- [x] **H03** Draw distinct expressions for listening, one raised eyebrow, suppressed amusement, satisfaction, concern, icy disapproval and genuine delight. Select them from the conversation and history. Replace the single enlarged 1950 sprite in the dialogue.
- [x] **H04** Animate calls, a hand over the receiver, a look above the glasses, sorting an urgent file, pointing someone to a chair and silently holding the inner door. Synchronise gestures with the visitor, current line and end of the call.
- [x] **H05** Write 150 distinct remarks. A useful starting split is 25 each for cash and credit, staff and wages, orders and deliveries, rivals and takeovers, research and public affairs, and milestones and remembered decisions. Include praise and specific help.
- [x] **H06** Give Hilde a personal memory of requests, assurances, promises kept or broken and familiar callers. Let her tone change with the player's conduct. A successful recovery deserves a different callback from another month of the same trouble.
- [x] **H07** Let the player ask what matters today, hear a follow-up, review an earlier message and act on the right invoice, order, person or visit. Preserve the relevant context when returning. Offer a short factual answer when there is no news.
- [x] **H08** Test a repeat liquidity crisis with an earlier bank-call excuse. Suggested line — “Your bank is on the line. Shall I tell them you're at the bank again?” The first call needs its own introduction.
- [x] **H09** Test the first appearance of the automatic luxury car while wages are actually overdue. Suggested line — “I've had the car parked round the back. The early shift is still waiting for its pay.” Use a different reaction if everyone has been paid.
- [x] **H10** After a takeover, let Hilde offer a former rival the chair they once made the player wait in. Only recall the same person and the actual slight. Mention an exact wait or takeover count only if recorded. Give an old ally a warm welcome instead.

## 4. Recognisable product, company and founder parodies

Borrow the pleasure of recognising a slightly altered familiar name. Write original industrial references. Give the player a second reward for knowing the era, company or product. The examples below are editorial sketches for playtesting.

- [x] **P01** Map the existing catalogue by industry and decade. Pick recognisable goods, makers, model lines and founder stories for the early, middle and late game. Include the humble tin, furniture and household appliances alongside cars, electronics and prestige goods.
- [x] **P02** Write linked sets of fictional manufacturer, founder, product family, model, recognisable design cue and period advertising claim. Start with a few sets in each era and expand across the catalogue. Review for accidental real names and easy-to-confuse near duplicates.
- [x] **P03** Try a 1970s compact hatchback sold as the **Wolfswerk Kolf I**. Give the next generation a familiar family resemblance, a new sales pitch and a customer who still wants parts for the original. Tie the request to an actual component the player can supply.
- [x] **P04** Try **WILLI**, the flat-pack bookcase. Connect its catalogue promise of easy assembly to the furniture maker's packaging order, a complaint about a missing fitting and a classified ad for a single spare shelf. Make each continuation conditional on the earlier event.
- [x] **P05** Try **Ruhm & Reuß – Silver Spectre** for an executive car and **Birne II** for a home computer. Find equivalent cultural references for other markets. Use period-appropriate silhouettes, original badges and suggestive typography without reproducing real advertising artwork.
- [x] **P06** Give company and founder names a shared history. Build on Motoren Ruhiglauf and Hedwig Ratter, or Frieda Kroll keeping the expensive Kroll & Söhne sign after buying out her brothers. Let the story emerge from a greeting, a sign and a later remark.
- [x] **P07** Show the familiar product class next to the invented name in the market, contracts, production details and research links. Search by either name. Keep the existing product ID, recipe, margins, stock, substitutes and technology requirements consistent across views.
- [x] **P08** Use the same model and maker in orders, packaging, factory signs, rival profiles, newspaper ads, reviews, complaints and callbacks. Keep generic raw materials legible. Never let a display name invent an exclusive contract, recall, shortage or penalty.
- [x] **P09** Introduce model families when the relevant product and technology exist. Respect early research and later mass adoption. Keep old names in archived issues, completed orders and spare-parts requests after a successor appears.
- [x] **P10** Localise wordplay by meaning, sound and cultural recognition in all seven languages. Test the set together, including the founder, model and later punchline. Preserve player-entered personal and company names exactly. Keep suggestions optional and editable.
- [x] **P11** Play through a model launch, a sale to a named firm and a later callback in a different window. Verify the player can recognise the reference, find the correct generic product and fulfil the order even when the joke is unfamiliar.

## 5. Applications, people and conversations

Use `game/dialogues.js`, `game/talk.js`, `game/lang-talk.js`, `game/lang-satire.js`, `game/feedback.js` and `game/windows.js`. Extend existing interviews, conversations and letters.

- [x] **S01** Reach 100 distinct applications with two individually written interview answers each. Review the initial 55 and add at least 45. Give each applicant a concrete work experience, motive, strength or blind spot and a plausible reason for applying.
- [x] **S02** Align the photograph, letter, occupation, pay expectation, references and replies. The two questions should reveal different information useful for hiring. Keep the answers stable across reopening, saving and switching languages.
- [x] **S03** Carry a hired person's history into work. Let a former mechanic recognise a recurring fault, a former rival employee recognise a caller or a proud packer remember a customer's compliment. Retain the identity through transfer and promotion.
- [x] **S04** Reach 300 complete conversations. Plan roughly 50 each around production, pay and leadership, working conditions, breaks and friendships, customers and deliveries, and changing technology and local life. Include substantial exchanges with a turn in the middle and a credible ending.
- [x] **S05** Give the speakers different reasons for caring. Pair a new hire with a veteran, a driver with a packer, or an optimistic foreman with a sceptical machinist. Maintain who knows what and who said which line when the portraits swap sides.
- [x] **S06** Use morale, trust, fatigue and actual working conditions. A trusted employee may name the blocked route. A wary employee may hint at it or change the subject. Let a direct conversation clarify what the player overheard.
- [x] **S07** Include quiet positive scenes about a fixed machine, a fair raise, a smoother shift or a first promotion. End stale grievances when the underlying problem is resolved. Acknowledge the fix when the same people meet again.
- [x] **S08** Connect breaks, night shifts, smoking rules, overtime, safety, heat, poor air and idle time to observed conditions. Match the place and activity shown on the map. Do not have a worker complain about a nonexistent shift or machine.
- [x] **S09** Test a late truck causing a missed meal, the crew discussing it, a letter to the local paper and the next conversation after a change to breaks. Skip the complaint if the meal was served on time. Use this as the editorial test for absurdity with a real cause.

## 6. Canteen, consultants, spies and customers

- [x] **B01** Expand Gustav Kelle's character and the three existing canteen offers. Show the real price, headcount and morale effect before choosing. Vary his reaction with the meal, the crew's experience and the previous choice.
- [x] **B02** Carry the meal into the scene with servings, steam, a queue or neatly returned plates. Let the crew and a later reader's letter react to that specific meal. Reopening the window must never pay or award morale twice.
- [x] **B03** Give Dr Folie several ways to present an actual bottleneck. Compare the paid report with the current constraint, show a practical next action and follow up on whether the change helped. Preserve the existing fee and avoid repeat billing for rereading.
- [x] **B04** Give the detective a recognisable reporting style. Distinguish reliable evidence, ambiguous observations, failed access and discovery. Keep unknown factory details private even in jokes, descriptions, icons and later newspaper reports.
- [x] **B05** Reach 100 customer cases across special requests and complaints. Cover finish, tolerances, packaging, missing parts, promised volume, late delivery and unusual end uses. Link each to an actual product, capability and customer.
- [x] **B06** Preserve the same request from quote to delivery. Separate a handwritten aside from a contractual requirement. Show any price, deadline, acceptance test and consequence before commitment. A joke must never silently change the deal.
- [x] **B07** Give fulfilled, declined, late and failed orders different follow-ups. Let a satisfied customer return for a larger run or a fussy buyer remember the last shipment. Check that the player can trace the remark to the correct order.

## 7. Newspaper, inspections and public life

- [x] **N01** Reach 200 original items across reporting, trade and finance, inventions and period news, classifieds, advertisements and letters. Vary length and voice. Include local effects on small firms as well as headlines about the industrial empire.
- [x] **N02** Use the actual year, technology, rates, input prices, rivals and player decisions. Distinguish period background, predictions and confirmed events. Check historical references before publication and avoid future knowledge.
- [x] **N03** Let a columnist revisit a prediction, a reader reply to a story and an advert reappear as a used-equipment listing years later. Keep the earlier issue available. Preserve its date, author, company, figures and model when the live state changes.
- [x] **N04** Mix comedy with useful business information. Surface a relevant contract, market, research item or authority when actionable. Respect existing newspaper cooldowns. Ordinary jokes stay in the issue and do not trigger pop-ups.
- [x] **N05** Reach 80 distinct public-authority and inspection cases covering tax, workplace safety, environmental protection, quality and municipal dealings. Give inspectors different habits, concerns and ways to recognise a well-run factory.
- [x] **N06** Attach each case to evidence from the simulated plant and rules in force that year. Show the finding, responsible official, required change, cost or deadline when applicable, and a direct route to the relevant place or action.
- [x] **N07** Let inspectors remember previous warnings and a promised repair. Show increasing impatience only during genuine unresolved encounters. Close the case and acknowledge correction when the evidence changes.
- [x] **N08** Give the mayor, inspectors and local press separate knowledge and opinions. A public donation, a discovered bribe and a private conversation have different witnesses. Test that private information spreads only after an event makes it known.

## 8. Neighbours, founders and negotiations

Use the existing seeded district in `game/district-roll.js`, the registry and the visit, rival and insider views. Resolve the actual firm via `siteFor` or `siteAt` and the director via `directorProfile`. A map slot alone is not a character identity.

- [x] **D01** Verify new games generate different coherent neighbourhoods. Retain required supply and waterfront constraints, varied starting firms and later arrivals. Reloading, switching tabs or opening an old save must preserve its own district.
- [x] **D02** Give each rolled firm an appropriate name, founder, trade, products, appearance, negotiation style and greeting. Keep all references in agreement across the map, market, stock exchange, doorstep, meetings and newspaper.
- [x] **D03** Reach 100 distinct rival exchanges. Suggested groups are purchasing, sales, requests for an audience, investment and takeover talks, and reversals of fortune. Include allies, competitors and people who change their minds for good reasons.
- [x] **D04** Differentiate the four existing director styles through behaviour. A price hawk, a handshake loyalist, an expansionist and a family successor should respond differently to the same offer or broken promise. Keep material terms visible.
- [x] **D05** Let a receptionist remember a refusal, a purchasing manager remember a rescue delivery and a founder remember an insulting bid. Change the reception as wealth, standing, shareholding and control change. Respect the 51% control boundary.
- [x] **D06** Carry personal history across a change of ownership without assigning the former director's private memories to a successor. Protect confidential information until access is earned. Test a new firm arriving in an old location.

## 9. Recurring stories, memory and variety

- [x] **M01** Write 50 distinct multi-stage stories. Each needs an initiating event, a recognisable participant, a later decision or change in circumstances and at least two meaningful outcomes. A repeated one-liner is insufficient.
- [x] **M02** Spread the stories over personal careers, customer relationships, rivals, authorities and the neighbourhood. Mix short payoffs with encounters years apart. Make the first scene worthwhile even if the player never sees the ending.
- [x] **M03** Connect scenes across existing surfaces. For example, an applicant's unusual former job helps solve a complaint, a rejected meeting leads to a later rescue offer, or Hilde remembers who predicted a new product would never sell.
- [x] **M04** Define stable speaker, company, product, order, incident and story identifiers. Separate personal memories, company records and public facts. Store dated facts, choices, stage and resolution, with enough context to reconstruct callbacks after renaming.
- [x] **M05** Select by relevance first, then vary eligible material without replacement. Track recent subjects, openings, punchlines and speaker pairs across windows. Avoid the same incident being repeated verbatim in a chat, a notification and the paper.
- [x] **M06** Keep one stable choice per actual encounter. Pause, redraw, zoom, hover, reopen, change language or hand the game to another tab without rerolling a line or advancing a story twice. Use a neutral response or silence when the eligible pool is exhausted.
- [x] **M07** Revalidate pending scenes when facts change. A resolved shortage, departed employee, closed company, lost bid or cancelled visit should end the scene, change its outcome or move it into clearly dated history.
- [x] **M08** Persist bounded per-game memory and repetition history using the existing save versioning. Retain lasting milestones, prune obsolete short-term facts and initialise old saves without fabricated past events. Keep the story selector independent of economic randomness.

## 10. Visual comedy and animation

- [x] **V01** Reach 50 visually distinct, short, readable sequences. Suggested sets are reception, shop floor, canteen and breaks, deliveries and customers, and inspectors and rivals. Review existing effects against the same standard.
- [x] **V02** Give each sequence a situation, a visible change, a reaction and a return to normal activity. Examples include Hilde silently sliding the correct file under an inspector's searching hand, or a worker folding away a camp bed as a long-awaited delivery arrives.
- [x] **V03** Connect props to the correct period and state. A dusty prize is earned, a file pile reflects work and a sleeping worker actually has idle time. Avoid decorative scenes that falsely suggest faults, injuries or missing goods.
- [x] **V04** Make rare appearances feel occasional. Use cooldowns, activity priorities and visibility checks. End or defer a gag when work resumes, a safety event occurs, a visit starts or construction changes the space.
- [x] **V05** Draw expressive silhouettes, gestures, clothing, faces and materials in the illustrated retro style. Maintain contact points, shadows and occlusion at desks, machines, doors, railings and vehicles. Keep construction overlays and hit targets usable.
- [x] **V06** Check animation speed at all simulation speeds, after pausing and after focus changes. Avoid updating invisible decorative actors every frame. Verify busy scenes on a phone-sized viewport and a slower device.

## 11. Translation, delivery and acceptance

- [x] **Q01** Cover German, English, French, Italian, Spanish, Japanese and Chinese for all dialogue, questions, answers, names, model references, captions, tooltips, consequences and callbacks. Keep IDs independent of display text.
- [x] **Q02** Review each language for voice, cultural recognition, forms of address, grammar, names, units and period vocabulary. Translate the setup and payoff together. Ensure speakers stay recognisable without their portraits.
- [x] **Q03** Add automated checks for missing keys, mismatched placeholders, incomplete name sets, duplicate content, dangling story references and unreachable entries. Produce a count of complete, playable, fully localised pieces by category.
- [x] **Q04** Use deterministic scenarios to exercise every trigger and its negative case. Run long-play sampling across eras, industries and seeds. Report repeat distances, stale callbacks, dead branches and the frequency of interruptions.
- [x] **Q05** Extend the existing checks in `tests/satire.test.cjs`, `tests/satire.py`, `tests/district-roll.test.cjs` and `tests/district-roll.py` where applicable. Exercise briefing, visit, construction, movement, UI and save regressions. Run the existing suite without disabling checks.
- [x] **Q06** Load a pre-feature save, found two new games, save during a story, reload, change language, transfer focus between tabs and return years later. Verify that people, firms, story stages and printed facts survive without leaking across games.
- [x] **Q07** Inspect long dialogue, portraits and actions on desktop, tablet and phone in all seven languages. Include long German names and Japanese and Chinese wrapping. Verify scrolling, touch targets, helpful hover text and no overlap with guidance or notifications.
- [x] **Q08** Play an integrated sequence from a small factory to a takeover. Hire a memorable applicant, follow them upstairs to Hilde, ship a named product, read a related letter, resolve a complaint, meet the rival again and see the appropriate callback after reloading.
- [x] **Q09** Review the actual presentation in that playthrough. Can a player recognise Hilde from her face and voice, see how to get upstairs, understand the commercial consequence, and laugh without losing the next action? Rewrite or redraw any confusing scene.
- [x] **Q10** Record the verified totals, test commands, browser results and representative screenshots with each delivery. Keep unresolved failures and missing material visible here until the integrated result passes.

## Verification log

### Reception, applications and the shift diary

- Replayed the reception work on top of the extended halls, keeping the east gate, its unloading station and the walkable area below the office. The integrated branch passed 33 tests in `node --test tests/{reception,briefing,visits,remodel,chronicles}.test.cjs` and `python tests/reception.py` in Chromium. The recording includes a relocation, two door crossings, a waiting employee, a drive and a return. Use `python tests/reception.py --capture` to recreate the video and stills.
- Checked 100 letters and 200 distinct answers. The first staff package passed 62 tests in `node --test tests/{satire,dialogues,languages,talk,street,founding,lottery}.test.cjs` and `python tests/satire.py`, including a delayed meal, a letter and changed break arrangements. The 300-dialogue target remains separate.
- Exercised 50 diary triggers and both outcomes of each with `node --test tests/chronicles.test.cjs`. Tested identity changes, staff departures, lost bids, stale sites, save round trips and a blank legacy diary. Ran `python tests/chronicles.py --capture` in Chromium at 1280, 768 and 390 CSS pixels in seven languages. No modal dialog is opened by a diary update.
- The integrated playthrough and the complete test runs are recorded below under Q01–Q10.

### Hilde, Gustav and the outside services

- Hilde has nine expressions in a dedicated transparent portrait sheet, six matching room gestures and 150 unique lines in each of seven languages. Staff and invoice references survive reopening, caller identity is checked before invoking a refusal. Verified the excuses, payroll, promotion, car, chair and changed-owner cases. See `art/HILDE.md`.
- Ran 85 tests together via `node --test tests/{hilde,reception,briefing,satire,visits,save,chronicles,bank,talk,services-desk,insiders}.test.cjs`. Also ran `python tests/hilde.py --capture`, `python tests/satire.py --capture` and `python tests/chronicles.py --capture` in Chromium after merging. The portrait pass covers desktop, tablet and phone in all seven locales. Hilde and satire also passed the isolated Chromium, Firefox and WebKit checks before integration.
- Gustav records headcount and actual morale gain with each receipt. Existing table service and crew responses now share the missed lunch context. Dr Folie's initial diagnosis survives a changed order, a repair and a reload. Paul Spür distinguishes a lead from verified accounts and stops reporting private figures when access expires.

### Shop-floor sequences, newspaper and long campaign regression

- Fifty sequences, each with a separate situation and three sampled states in the live drawing layer. Ran 44 integration tests with `node --test tests/{visuals,hilde,reception,briefing,talk,insiders}.test.cjs` plus `python tests/visuals.py`, `python tests/graphics.py` and `python tests/reception.py`. The throttled phone probe measured 17 fps on the factory floor, 13 in the district and 10 with 2,000 employees. The last case has limited visual smoothness.
- Inventoried 207 items in seven languages including 33 new columns, forecasts, readers' replies and machinery classifieds. All 65 tests in `node --test tests/{newsdesk,newspaper,dialogues,hilde,satire,save,talk,languages}.test.cjs` passed. Verified direct navigation to dated clippings via `python tests/newspaper.py`, then `python tests/hints.py --packed` and `python tests/help.py`.
- At 16145fd the full catalogue run stalled in 1982 with 40 of 62 products sold. A returning visitor needed 0.10 tiles to move alongside a car despite having reserved only 0.04 tiles at the turn. Replayed that exact checkpoint and the same campaign after the clearance correction. All 62 products sold. Added a collision regression and realigned the receipt test with the director's new desk. The final combined suite remains part of Q05.

### Model generations, customer correspondence, staff and public records

- Integrated through 56d813f. The seven-language catalogues contain 16 illustrated model sets, 100 customer cases, 300 workplace conversations in six groups of 50 (1,402 turns, 97 scenes of at least six turns), 100 rival exchanges and 80 evidence-based official observations. Application records retain both possible answers and the answers actually heard.
- The compact car is now the **Wolfswerk Kolf I**, succeeded by the Kolf II. The saved model and correspondence keys stay stable. Verified search, launch in 1974, fleet order, shipment, 1983 successor and a mirror request from the original buyer. Also checked WILLI's packing order, missing fitting and its discovery on the instruction sheet. Signed order fields survive invoicing and diary entry. See `art/MODELS.md` for the catalogue.
- Personal talks distinguish a rejected visit, emergency supply, investment, control at 51 percent and changes of management. Tested a new district, tab transfer, a return appointment, acquisition and nine tours. The rival remembers a bid below half the asking price. A subsequent bid of at least 90 percent repairs this particular slight.
- The inspection log retains the last sixteen visits, actual bills, accepted deadlines and results. Inspections and municipal notes use separate evidence. Published notices repeat the actual deadline. Tested all 80 observations with and without their trigger, a saved promise, a repaired fence, a fine, tax collection and the privacy of undiscovered favours.
- 133 combined model tests passed. Ran `tests/brands.py --packed --capture --all`, `tests/rival-talk.py --capture --all` and `tests/inspection.py --packed --capture --all` across Chromium, WebKit and Firefox, including all seven languages. Reran the three in packaged Chromium after integration and checked touch zoom, employee files, office mail, district restoration and the customer diary separately. Browser fixtures move the calendar and supply completed quantities to reach later generations. The catalogue campaign independently produces the goods.
- The build on e7961e3 timed out on a touch after moving the game menu in CI. Separating dragging on the title bar from tapping its close button in 4aba5b0 fixed the problem. The Linux runner passed the one-tap, long-press and zoom tests in the b712335 workflow.

### Editorial review and integrated playthrough

- Run `node tools/content-check.cjs` for current totals or add `--json` for the item catalogue. At b712335 the combined inventory covers **1,153 pieces**. These comprise 100 applications and their 200 answers, 300 workplace conversations, 150 Hilde remarks, 100 customer cases, 207 newspaper pieces, 80 authority cases, 100 rival exchanges, 50 branching stories, 50 visual sequences and 16 illustrated model sets. Each item carries a stable ID, subject, route, speaker, era and language rows or animation beats. The catalogue counts a branching story once. Removing punctuation and numbers and sorting turns revealed no exact repeats. No two complete pieces in any one language reached 92 percent overlap in character trigrams.
- Historical dispatches follow the month in which the public could read the report. [The 91 dated references](game/WORLD-NEWS.md) accompany the calendar tests. Checked forecasts, actual rates, historical market amounts, rival prices and re-reading after a name or language change. A forecast is attributed to the forecaster and its later result links to the original issue.
- The language pass checked 2,845 text rows in seven languages for scripts, names, duplicates, placeholders and quantities. It included selective editorial review of tone, idiom, levels of address and punch lines across the languages. This was a sample for style. The automated checks cover every row. The merged dictionaries passed the cross-catalogue tests and Chromium language switching.
- `node tests/selection-sample.cjs` ran four starting industries with distinct seeds for 900 actual monthly closings each. Working capital and completed lots came from the fixture. The sample recorded 743 special editions and up to 391 automatic openings on a free screen over 3,600 months. No duplicate warning copy, stale callbacks, repeated column IDs or repeated diary IDs occurred. Three consecutive bylines identified necessary witnesses. Earliest repeats were six months for Hilde, sixteen for the local column and thirty-seven for the rotating adverts. The sample reached 50 remarks, 22 columns and 24 diary stories. Targeted scenarios cover the remaining situations. A second 1,200-conversation sample found minimum distances of 23 to 76 conversations by industry, with no extra notifications.
- `tests/career.py --capture --all` opened a first-edition checkpoint, founded two companies, hired an applicant, followed the employee upstairs with a real maintenance report and returned to the original company. The scenario signed, shipped and invoiced a Kolf I, followed a WILLI complaint to its resolution, sold mirrors to the original Kolf buyer and took control of the company that had refused an appointment. The story survived reload, a Japanese-language tab handover and the later takeover. Hilde recognised the director and remembered the earlier slight. Calendar jumps and completed stock are explicit in the fixture.
- The first career screenshot exposed a modal covering the staircase. The knock now leaves room for the guest and the desk until admission. The handrail regression reproduced 48 obscured points of 161 on the far rail. `tests/railings.py --all` found no gaps on either side in 1950, 1974, 1994 and 2025 in Chromium, WebKit and Firefox. Six positions on each flight check that the visitor obscures only the far rail. The relocated office, two doors and full return trip are independently covered by `tests/reception.py`.
- Captures from the packaged game include `factory-career-reception.png`, `factory-career-mirror.png`, `factory-career-callback.png`, `factory-rail-1950-visitor.png`, `factory-rail-2025-plain.png`, `factory-visuals.png` and `factory-office.mp4`. Reproduce them with `--capture` on the corresponding browser checks. Desktop, tablet and phone checks exercise all seven languages, including long company names, right-to-left window stacking, vertical scrolling, touch and button help.

### Final checks on the combined game

- Built with `node tools/pack.mjs`. The two independent local builds of 99fc1e8 produced identical Pages files. `node --test --test-concurrency=4 tests/*.test.cjs` passed all 510 tests, including the full 62-product campaign, with no skipped or cancelled cases. The final count includes the five new staff visit scenarios and the extra focus-loss case.
- Ran all 56 browser checks listed in [the Pages workflow](.github/workflows/pages.yml) on d01d647. The earlier run on b712335 exposed a gate sorting error in a randomly expanded district. The regression now checks both sizes at every supplier and samples heads, torsos and feet in the completed frame. `python tests/architecture.py --all` passed in Chromium, WebKit and Firefox. The two example captures are `factory-gate-2.png` and `factory-gate-3.png`.
- On the Linux runner a blur between a simulation tick and its paint advanced a gesture by 1/60 s while the factory clock stood still. Forced that ordering in `tests/visuals.py`, reproduced the discrepancy and fixed the final paint in 99fc1e8. Ran the 50 scenes twice in Chromium and once with `--webkit`, then checked saving and switching with `python tests/persistence.py`. The regression also verifies that a background tab cannot start a new gesture.
- Replayed `python tests/browser.py acceptance --packed` with the current purchase sheet, a newly acquired parcel and the car beside the docked office. Checked both price series, the eight-tile extension, all five company cars, the restored first company and road traffic in Chromium, WebKit and Firefox. Also ran `tests/district.py`, `tests/industry.py` and `tests/monument.py` on the packaged game in all three engines. Repeated the full career, both handrails, reception and the gate checks after the focus fix.
- Measured with `python tests/performance.py --device phone --slowdown 4` and the same command with `--device tablet`. Chromium emulation in the factory, district and 2,000-employee scenarios gave 20/17/13 fps on the phone and 16/11/12 on the tablet with a 48 MiB peak canvas cache on each. The 20 fps target was missed in the heavier views. These measurements include concurrent test activity and are not measurements on physical devices.
- [GitHub run 49121257124](https://github.com/sttts/factory/actions/runs/49121257124) passed the full simulation and browser suites on 99fc1e8 and published the game. A fresh Chromium profile opened [playftd.com](https://playftd.com/), founded a company, loaded the images and found both contacts at an expanded paint factory with no page errors. The served HTML matched the local build outside the WebP payloads. Of 31 embedded WebP images, 27 differed in encoding between builds. All retained the same dimensions and colour mode.

## Original worktree plan

1. Agree on the shared story IDs, event facts, translation keys and save fields first. Give one integrator ownership of shared registration, save migrations and this checklist.
2. Keep the front office, stair geometry, pathfinding, construction and walking tests together (**R**). Develop Hilde's portraits, personality and interactions (**H**) against the same desk and gesture anchors.
3. Divide the writing between product and company parodies (**P**), staff (**S**), business cases (**B**), reporting and authorities (**N**) and rival firms (**D**). Each package includes its own translations, triggers, callbacks and tests. Split shared text catalogues by subject before parallel edits.
4. Coordinate memory and story progression (**M**) with all writers. Allocate visual scenes (**V**) to the owners of the relevant sprites. Keep a single list of story and animation IDs to avoid counting the same work twice.
5. Apply the editorial checks (**E**) and the integrated playthroughs (**Q**) throughout. Review each worktree before merging and rerun joint checks after integration.
