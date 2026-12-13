# Build up the home workshop before suggesting a stake

- [ ] **WH01** Guide the player from the second product to two productive lines in the home factory. A product change, an order, a building site or an empty table is insufficient. Offer a third line as an optional goal.
- [ ] **WH02** Recommend investment in a neighbour only after completing a research project and putting a second line to work. A public standard and the founders' knowledge do not count as research. Keep deliberate transactions, earlier companies and chosen goals available.
- [ ] **WH03** Report neighbours' calls for capital in the paper and works directory. Reserve warnings for a real supply dependency. Check the first 15 minutes again using mouse and touch.

- [ ] **WH04** Record two distinct products packed in overlapping, live orders at the home factory. A recipe switch, two identical products and trial runs do not qualify. Persist both products and the date.

# Motivation and the next achievable goal

The [independent review](docs/motivation-audit.md) found ten partially fulfilled items from the [original brief](https://github.com/sttts/factory/blob/8804b4a/TODO.md#L196-L313). The other 32 have supporting evidence. The following items retain their original identifiers.

## Follow one real goal

- [x] **GE01** Show one achievable ambition, progress, benefit and direct action in the star, guide and career card. Save an explicit choice per company across closing, reload and tab handover. Keep direct takeovers and free play possible. Count controlled sites towards the long-term title separately.
- [x] **GD01** Let the same urgent production cause take priority everywhere. When resolved, restore the player's ambition and its current progress.
- [x] **GE06** Suggest a meaningful next step after a first takeover and after the magnate title. Compare the benefits of connecting a site, appointing a director and improving market position.

## Help the workshop finance the next product

- [x] **GA05** Keep the first bill, due date and receipt visible during stoppages even when another skill is already known.
- [x] **GA07** Guide the player from the bonus through the first receipt, tooling, production, shipment and payment for the second product. Offer another order or waiting when the next step is out of reach.
- [x] **GD02** Show the project, missing equipment, working capital, time and cash low point before committing. Reproduce the 90 M toolbox project with the extra 95 M machine and the early cash shortfall.

## Keep the next step visible and test it

- [x] **GB06** Combine simultaneous celebrations without losing their separate memories, payouts or dates.
- [x] **GD06** Avoid competing help, patent prompts, notices and conflicting advice on small screens. Keep the first useful action visible on short landscape screens.
- [x] **GG02** Review the new and existing motivational copy in all seven languages for natural humour, names, dates and number formatting. Record which text received a language review.
- [x] **GG05** Repeat the 15-minute mouse and touch trials with ordinary starting cash. Cover early and later research, waiting, a repeat customer, changing the selected goal, an interruption, a reload and the next physical sale. Check the visible goal and the result of its primary action at each step.

<!-- factory-machine-upgrades -->
# Research and upgrade individual machines

The player spots a small gold double chevron on a familiar machine, sees what the next upgrade would change and can order it from the machine window. A mechanic fits the part. The machine looks and sounds different when it starts again. The player can watch the queue move and decide where to invest next.

## MU-A · First playable upgrade

- [ ] **MUA01** Build the first complete example around the two original can presses. Finishing *Biegen und Fügen* makes an improved drive available on both. Fit it to one press for 24 M. The other press keeps its original motor, speed, age and condition. The toolbox order and its 95 M finishing cell remain separate choices.
- [ ] **MUA02** Make the first improvement reachable in a normal 200 M company after the first customer payment. If research finishes earlier, show the shortfall and next receipt. Keep the current order, payroll and required materials in the forecast. Never order equipment automatically.
- [ ] **MUA03** Offer a useful first upgrade on each founding route. Use *Biegen und Fügen* for cans, the steel beam research for the metal shop, wood chair research for the sawmill and shirt research for textiles. Show an appropriate physical improvement such as a faster drive, roller feed, saw guide or tension control. Check at least two eligible assets per starter project.
- [ ] **MUA04** Let a player pin a first machine upgrade as a small optional goal and return to it after an emergency. Count a completed installation once. Keep the second working line, optional third line and own research goals intact. An upgrade cannot count as a new line or a new invention.

## MU-B · Research tree and equipment catalogue

Use the following numbers as initial balancing values. Durations are seconds at 1×. Speed is the total local cycle rate relative to the original machine at equal settings. Prices are incremental. Replacing a motor supersedes its earlier speed bonus.

| Press stage | Required knowledge in addition to the prior stage | Price | Downtime | Local cycle rate | Distinct visible change |
| --- | --- | ---: | ---: | ---: | --- |
| I · Mechanical press | Original equipment | — | — | 100% | Exposed flywheel and belt |
| II · Improved drive | Biegen und Fügen | 24 M | 6 s | 115% | Larger motor, belt guard |
| III · Automatic feed | Rollenbahnen | 55 M | 9 s | 130% | Moving feed rollers and guides |
| IV · Hydraulic drive | Hydraulik | 105 M | 12 s | 150% | Cylinder, hoses and pressure gauge |
| V · Electronic control | Elektronik | 190 M | 15 s | 165% | Control cabinet, sensors and lamps |
| VI · Robotic handling | Robotik and Industrieroboter | 340 M | 20 s | 190% | Guarded moving arm and feeder |

- [ ] **MUB01** Define one data table keyed by stable upgrade ID. Include eligible physical machine families, required research IDs, previous stage, price, duration, effect, trade-off, artwork and translation keys. Share one read-only eligibility and quote function between map, station, lab, recommendations and purchase validation. Keep rendering out of model code.
- [ ] **MUB02** Link upgrades to the existing research graph in `game/technology.js`. Reuse `hasTech`, `requirements`, `researchPath`, `researchQuote`, `techIssue` and the public standard dates. Route a missing dependency to the affordable next project. Show time, price, prior steps and the option of waiting. Respect early research, active patents and the occupied lab.
- [ ] **MUB03** Add Hydraulik as a real process project with a proposed 1958 introduction, 220 M cost, three months of work and prerequisites Rollenbahnen and Motoren. Keep every existing product and process ID stable. Audit `productTech`, `techProduct`, `railTech`, lab layout, prerequisites, saved knowledge and patent keys before adding a process beyond the current numeric ranges.
- [ ] **MUB04** Research unlocks installation across compatible machines. Public knowledge also permits installation. Only completed in-house research counts toward the independent research milestone. Neither source installs equipment, replaces a paid order or grants an extra patent. A later standard must preserve an earlier installation.
- [ ] **MUB05** Cover founder equipment, additional presses, packing tables, finishers and component workshops. Give each family suitable steps and art. Examples include toolmaking for lower wear, electrical assembly for efficient motors, conveyor technology for feeding, electronics for inspection, CNC milling for shorter changeovers and connected sensors for maintenance warnings. Give a saw a saw guide and a sewing station a fabric feed.
- [ ] **MUB06** Separate local hardware from the current shared devices, process bonuses and product recipes in `game/upgrades.js`. Keep the existing conveyor, crane, spares, quality control, JIT, patent and robotics effects. Label what changes on one machine, on a line or across the works. Product research still requires compatible equipment and all inputs. Avoid counting the same benefit twice.
- [ ] **MUB07** Validate every upgrade path for cycles, reachability, compatible targets and a real simulated benefit. Publish the machine-by-project coverage table with the tests. Include both directions, from a machine to useful research and from a project to all the machines it can improve.

## MU-C · A clear action on the factory floor

- [ ] **MUC01** Put a small gold double chevron next to the condition and utilisation gauges in `game/flow-view.js`. Use a green accent for an affordable upgrade, an amber coin for missing funds, a microscope for an actionable research step and a lock for unmet prerequisites. Include words or shapes for each state. Keep distant locked stages inside the detail window.
- [ ] **MUC02** Show affordable opportunities by default with one brief glint when newly available. Reveal the other states on hover, selection or an upgrade filter. Suppress clutter at low zoom, in construction mode and on unrelated overlays. Keep breakdowns, hazards and bottlenecks legible. Never reveal the interior of a private rival factory.
- [ ] **MUC03** Make the symbol selectable by pointer, keyboard and touch. Activate it to inspect the exact machine and its next improvement. Opening a window, focusing the camera, hovering or tapping a map marker must never spend money. Keep the existing machine click and map dragging reliable.
- [ ] **MUC04** Put the next useful improvement near the top of the normal Betrieb view in `game/stations.js`. Show the actual part, price, downtime and one line of benefit. Use a single green **Upgrade · 24 M** button with a heavy rim when the full offer is visible. One deliberate press orders that upgrade. Keep the existing Ausbau tab for comparisons, later stages and research paths.
- [ ] **MUC05** Provide one clear next action per state. Open the relevant research branch from the microscope, the payment calendar for a shortfall, the job progress for work underway and the construction planner for equipment that needs floor space. Show a completed top stage without another purchase prompt. Explain unavailable actions through hover help and touch-accessible text.
- [ ] **MUC06** Classify stable commands in `game/dialog-actions.js` before translation. Use light blue for navigation, green for purchases, yellow for the recommendation marker and pressed controls for filters. Show a cost or effect change before accepting a revised offer. Keep the window open on failure and preserve position, scroll, selection and expanded sections throughout inspection.
- [ ] **MUC07** For a part that fits the existing footprint, avoid a second placement step. For a new attachment, clearance or connection, open an editable, reversible plan with a suggested placement, 120° wireframe, full cost, downtime and a return path. Charge only at final confirmation. Cancelling leaves the company unchanged.

## MU-D · What will this investment actually do?

- [ ] **MUD01** Compare current and upgraded units per month, energy use, maintenance or wear, downtime and the next likely bottleneck. Clearly distinguish local capacity from estimated units shipped by the whole line. Display unchanged output when supply, people, buffers, packing, transport or demand already limit production.
- [ ] **MUD02** Use the same calculations for simulation, `stageCapacity`, `productionPace`, order quotes, delivery estimates and `productionDiagnosis`. Cover the founder pair, both steps of a finishing cell, auxiliary lines, packers and component departments. Recalculate affected forecasts after installation without rewriting a signed estimate. Keep historical observations separate from forecasts under new equipment.
- [ ] **MUD03** Show a concrete comparison. If a pair of presses can each make 100 parts per month, upgrading one to 115 still gives 100 pairs. Both at 115 with packing capped at 108 yield at most 108 finished units. Suggest the matching second upgrade or the pack table when appropriate. Show the combined price before recommending a pair.
- [ ] **MUD04** Rank investments by expected additional saleable output and avoidable costs after energy, wear and installation losses. Use the actual demand, orders, stock and cash outlook. Show a rough payback period only when supported by a positive gain. If the best action is to wait for a truck or assign a worker, say so and link there.
- [ ] **MUD05** Add an upgrade action to the existing bottleneck view only when the hardware addresses the diagnosed cause. After installation, compare equivalent production periods, mark insufficient observations and offer to show the next constraint. Do not count projection changes as actual production, income or cash.

## MU-E · Physical work and the moment of completion

- [ ] **MUE01** Bind an order to the company, works, physical asset and intended stage. Revalidate research, identity, available funds, prior stage, condition, active construction and conflicting service at confirmation. Protect against double taps, stale windows, simultaneous tabs and ordering the same part twice.
- [ ] **MUE02** Charge exactly once at the machine, using the existing ledger, spending animation and sound. Keep ownership value, depreciation and resale consistent, including sale after an upgrade. No sale revenue, invoice, cash-register sound or customer payment is created by a faster machine.
- [ ] **MUE03** Reuse the construction clock and handover in `game/remodel.js`. Show a mechanic with tools, opened covers, the incoming part and progress. Stop only the affected equipment. Preserve partial work, material reservations, orders, assigned workers and existing wear. Handle pause, time controls, power cuts, strikes, breakdowns, moving and selling during work explicitly.
- [ ] **MUE04** Apply the new effect at handover exactly once. Keep state attached to the asset when it moves, changes recipe or switches line. Use the established identities of fixed tables. Treat a finisher with two working positions as one physical purchase. A replacement gets its own identity and base equipment.
- [ ] **MUE05** Illustrate each stage with era-appropriate parts, moving belts, gauges, guard panels or articulated mechanisms. Keep 120° isometry, correct depth against workers and railings, shadows, construction wireframes and collision bounds. Verify at several zoom levels. Avoid generic blocks and simple recolouring.
- [ ] **MUE06** Reward completion with a short mechanical click, a restart animation, a restrained gold gleam and one rising label such as “+15 % Maschinentakt”. Show the actual change from the prior stage. Respect mute, reduced motion and offscreen sound. Keep the new part visible permanently. A second upgrade on a different machine should be just as satisfying.

## MU-F · Research payoff, Hilde and growing companies

- [ ] **MUF01** Show “Where used” on a project before funding it. List compatible machines already owned, which improvement each gains, the separate installation prices, earliest availability and why a machine may need a prior stage. Count physical machines once even if they support several recipes.
- [ ] **MUF02** At research completion let Hilde offer **Aufrüstbare Maschinen anzeigen (7)** with the real count. Example for seven machines, “Chef, wir können jetzt sieben Maschinen modernisieren. Die Buchhaltung hat vorsorglich die Vorhänge zugezogen.” Write alternate lines for one, many, little money and a stalled line. Avoid repetition and skip empty invitations.
- [ ] **MUF03** Open a ranked, filterable list with machine pictures, works, line, current stage, next part, cost and predicted benefit. Explain the top choice. Separate eligible, affordable, waiting and already upgraded machines. Focus the selected asset beside the list or above it on a phone. Preserve the list when inspecting a machine and refresh counts after purchase.
- [ ] **MUF04** Use the existing notice priority rules. Bundle simultaneous completions, preserve patent opportunities and safety decisions, avoid repeated popups and keep the list accessible from research and the factory views. No automatic purchases by a director without an explicit mandate.
- [ ] **MUF05** Write and review all labels, effects, reasons, help, numbers, dates and Hilde lines in German, English, French, Italian, Spanish, Japanese and Chinese. Test zero, one and several machines, long names and narrow screens. Keep proper names intact.
- [ ] **MUF06** Cache eligibility and ranking per works when equipment, research, cash or the production situation changes. Cull offscreen markers and reserve detailed forecasts for the selected machine or visible list. Compare frame times and memory against the unmodified game in both a starter shop and a busy factory with 500 staff.

## MU-G · Saves, playthroughs and acceptance

- [ ] **MUG01** Persist installed stages and any paid work in progress using stable IDs and simulation time. Validate unknown, incompatible, duplicated and impossible states. Migrate old companies to their current effective equipment without charges, windfalls or replayed rewards. Retain all existing products, skills, standards, patent cases and deadlines.
- [ ] **MUG02** Exercise saving before purchase, during work and after handover. Reload and transfer browser ownership at each point. Switch between two companies. Require one debit, one effect and one completion event. A background tab must never advance a second installation.
- [ ] **MUG03** Add model tests beside `tests/upgrades.test.cjs` for pre-research refusal, early research, public availability, two independent machines, predecessor requirements, combined devices, blocked output, wear, forecasts, sale and replacement. Validate the existing product graph and all 62 product smoke cases with base equipment.
- [ ] **MUG04** Repeat the saved sawmill regression with an upgraded saw. Switch from lumber to wardrobes and back, move the saw, save and reload. Its identity, improvement and condition must follow the saw. The furniture equipment keeps its own properties. No press may perform sawing.
- [ ] **MUG05** In the packaged game use mouse and touch to complete the 200 M can workshop route from research through Hilde, the map symbol, quote, purchase, visible mechanic and first output. Compare buying the upgrade now, waiting, and saving for a parallel line. Record cash low point, units shipped, actual payment and the next constraint. Repeat for the other three founding trades.
- [ ] **MUG06** Exercise the full press progression, one non-press family, public standards without research, an existing machine at its top stage, an unaffordable upgrade, an invalidated quote and a second works. Verify keyboard, zoom, touch, focus, back, pause and reduced motion in Chromium, Firefox and WebKit. Include 390 × 844 and 568 × 320.
- [ ] **MUG07** Keep before, during and after screenshots for the original press, the upgraded saw and a busy multi-line works. Include the Hilde list, actual cost versus predicted benefit, and a case where upgrading the wrong machine does not improve shipments. Run existing save, construction, lab, machine flow, production, balance and long campaign checks without skips. Keep the fast regression on the parallel CI path and measure the ten-minute deployment budget.

First prove the press example from research to measured output. Reuse its catalogue and calculation rules across families. Then complete artwork, the ranked list, language review, migration and the cross-browser trials. Check boxes only against verified results.
<!-- end-factory-machine-upgrades -->
