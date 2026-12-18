# Guiding an industrial career

## What earns the star

Use the [five chapters in the concept](../CONCEPT.md#from-workshop-owner-to-factory-tycoon) as the sole list of learning goals. The star remembers one selection per company. Its subject, current evidence and completion rule survive a visit to a different plant or a reload. The chapter page shows a compact summary and up to two useful alternatives from that chapter. Selecting a picture previews the same widget as **Current goal**. Only choosing the card moves the star. Keep the card in place and mark its picture.

Goal buttons open the ordinary controls and briefly mark how to find them again. Purchases, staffing and policy changes require a separate decision there. Closing the window restores the previous view. [Milestones](../CONCEPT.md#newspaper-milestones) go to the newspaper, celebrations or keepsakes. Alerts and staff visits deal with today’s problems.

## From a first shipment to a group

| Chapter | What the player should understand |
| --- | --- |
| [First profits](../CONCEPT.md#1-first-profits) | Why three orders chosen personally can show positive margins and still leave a cash shortfall |
| [Standing on our own feet](../CONCEPT.md#2-standing-on-our-own-feet) | How to enable the routines, protect payroll, fund a discovery and put a new part to work |
| [The growing business](../CONCEPT.md#3-the-growing-business) | How a changeover differs from two profitable lines and how to measure earned growth. The buffer lesson is optional |
| [From one factory to a group](../CONCEPT.md#4-from-one-factory-to-a-group) | How a second works earns its keep through external sales or purchases it saves elsewhere |
| [Factory Tycoon](../CONCEPT.md#5-factory-tycoon) | How to connect factories, win a product market, compare directors and secure seven simultaneous majorities |

The final goal of each chapter advances the guide. After the title, leave the album and ordinary management controls available. No further targets appear.

## Workshop designs

These are six examples of timely advice. The team reports incidents through the existing visitor system. A visit can lead straight to a remedy and leave the star unchanged. A quiet factory can complete every chapter.

| Situation | Decision on the floor | How to recognise the result | When to stay quiet |
| --- | --- | --- | --- |
| The press that sets the pace is deteriorating | Inspect the drive and order service now, or defer it yourself. There is no scheduling queue. | On the same machine, finish service and complete the next lot without a breakdown. Compare downtime with the preceding lot. | Already in service, covered by maintenance or no upcoming production |
| Packers are the bottleneck and someone can cover the shift | Send one named worker to a packing course, or lend the station an experienced colleague | A completed course stays in the album. Compare packed units over an equivalent staffed run before offering any productivity credit. | Nobody can cover the post or the line is actually starved of parts |
| Two suppliers can cover the same shortfall | Compare landed cost for the needed quantity and guaranteed arrival before the last safe day | Confirm an on-time delivery, then show actual savings against the recorded comparable quote. Three qualifying purchases can prompt Hilde to suggest a buyer. | An inbound load covers the shortage, a supplier is barred or only a cheaper late offer exists |
| People and forklifts repeatedly cross at one spot | Mark the crossing and offer a protective fence or a separate pedestrian route | Inspect the completed route and its next staffed shift. Show whether conflicts fell and access remained open. | A plan is pending, the crossing is already separated or a mandatory inspection has its own instructions |
| A busy press repeatedly finds the output full while packing goes idle | Try a buffer at the constrained station or shorten the trolley route | For the optional buffer lesson use the [two 30-day observations](../CONCEPT.md#3-the-growing-business). A new route can improve shipping separately. | The missing input is outside the factory, demand is exhausted or the comparison would mix products |
| An early discovery still has a useful exclusive window | Review counsel and filing expenses, apply now or wait for publication | Record filing, grant and first successful exclusive delivery separately. Recognise an actual grant in the newspaper. | Already public, pending, unaffordable or unlikely to pay back before expiry |

## Verification

This record covers the earlier guided career and workshop tests. It documents the behavior tested at that time, including retired choices. Use the linked chapters for the current design.

The model probes in `tests/guided-career.test.cjs` exercise a sold line, a changed product, current overlapping payments, hiring after the first crew, growth with and without a lab, a dormant album, live alternatives and the route to seven. They use a real commissioned line with controlled payment and closing histories. They do not measure an entire unassisted campaign. The browser probes exercise a packaged game and the visible controls. For each screenshot compare the product and forecast first, then open a vacancy, inspect a free plan, discard it and check the same vacancy, budget and scroll position.

### Career and workshop acceptance

- The full model run passed 944 tests with no skips. After moving the two goal-selection cases into the career suite, all 20 tests in the two affected suites passed, including a new regression for the third invoice. A date replaces the action only when the next payment can meet that condition. A profitable cash window and a streak of positive margins are separate tests.
- The four starting industries cover a safe order, a recoverable deadline and an impossible rescue. Neither list offers a situational challenge without a real opportunity. An existing selection survives a new incident. An earned reserve stays in the album when cash falls. A quiet factory can qualify for line three.
- The independent review reproduced two problems on a narrow phone. A tap could put a fence behind the briefing and changing supplier changed the comparison quantity. At 360 pixels the three fence tiles are now visible. Opening the plan leaves 300 M, confirmation leaves 291 M and the star stays put. Comparing suppliers keeps six units in the just-in-time case and 72 units in the normal case. One delivered order after a reload recorded one purchase and 8 M saved.
- The packaged checks cover chapter navigation in Chromium at 1366 pixels and WebKit at 360, seven languages, goal selection, preview return, payment details, a company with 500 employees, briefing actions, saved progress, handover and celebrations. A human reader still needs to distinguish the chapter from the active goal and try a different goal unaided.
