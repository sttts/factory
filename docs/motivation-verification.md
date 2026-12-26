# From the first bonus to a second product

Follow-up to the [motivation audit](motivation-audit.md). The audit describes the old game. Its findings and previous evidence remain available for comparison.

## Two ways to start with 200 M

Run `node tools/pack.mjs`, then `python tests/goal-journey.py --capture` with Playwright installed. The test drives the packed game at 1366 × 830 with a mouse and 390 × 844 with emulated touch. It advances the usual 1× simulation ticks between decisions. The comparison uses district 6 for the mouse and district 1 for touch in an automated browser. District 6 reproduces the [traffic regression](../tests/traffic.test.cjs) where a rival’s car trapped the cyclists and the waiting truck carrying 48 steel blanks. The rest of the save ID and each browser's ownership token remain random. Screenshots are written to the system temporary directory.

| Milestone | Early research, mouse | Later research, touch |
| --- | --- | --- |
| 121 seconds | Start toolbox research for 90 M | Defer research |
| 405 seconds | Positive balance, bank action after a 50 M repair in a copy | Check 72 M received and 288 M outstanding |
| 421 seconds | First order paid in full | First order paid in full |
| Research complete | Plan the 95 M cell at 451 seconds | Start research at 481 seconds, plan at 605 |
| Order | 48 toolboxes for Handel Klein & Menge | 60 for Großmarkt Winzig, also inspect 24 for cash |
| First new payment | 144 M, loss on 48 units | 289 M, profit on 60 units |

The mouse case quotes 3 M per toolbox to keep the loss case after advance purchasing. The touch case shortens the delivery deadline by one month to test a risky offer despite faster transport. The test follows each signed order through the queue, packing, loading and the unpaid bill. Crossing the actual payment month must produce exactly one matching credit. A third company waits 900 seconds without researching and keeps its own research suggestion.

## What the tests guard

* **GA05, GA07, GD02**. [The budget tests](../tests/opening-budget.test.cjs) distinguish a forecast from a ledger entry. The early forecast for a 24-unit lot reserves material and committed purchases immediately, then wages through collection. At 121 seconds its projected low is −180.42 M. [Four starter workshops](../tests/series-goal.test.cjs) either reuse their equipment or install the missing cell before shipping a real second product. Internal transfers and pending proposals cannot count as paid sales.
* **GD01, GE01, GG05**. [The browser journey](../tests/goal-journey.py) compares the star, guide and career card, clicks the main actions, pins automatic packing, reopens the windows, reloads, transfers control across tabs and resolves a real safety incident. The previous choice returns. The long-term magnate counter stays separate.
* **GE06**. [The guide](../tests/guide.py) and [goal selection tests](../tests/guide-choice.test.cjs) cover an affordable bid, payroll risk, an appointment after takeover, an explicit further majority and a reachable market target after seven sites. [Career trials](../tests/career-goals.py) exercise the physical office and the next actions.
* **GB06, GD06**. [Notification tests](../tests/notifications.py) verify one card with individual names, dates, payments and links for coincident events. [First-use hints](../tests/hints.py) and [patent prompts](../tests/patents.py) exercise touch, 568 × 320 landscape, manual help and the return to play. The 390 × 844 career test clicks the office keepsake through the normal map.
* **GG02**. [Language review](motivation-language-review.md) records the scope of the AI review and the checks for names, amounts, dates and copy in seven languages.

## Home factory first

The star follows deliveries, research and the extra workbench before suggesting a financial stake. The player can still buy directly at any time. The [four starter industries](../tests/parallel-lines.test.cjs) use a paired machine and dedicated table priced at 230 M, 165 M, 200 M and 185 M respectively. An available extra table reduces the quote by 70 M. The editable plan can be moved or undone without spending money. A relief table remains with the main line.

The three-month reserve is a stress test at current prices. It deducts the proposed equipment, wages for missing staff at the current average, operating commitments and the initial material orders. It includes existing receivables and excludes speculative sales. The actual contract is selected when production starts, so hiring delays and price changes can move the result. The preview does not grant credit or place an order. The [regional tests](../tests/rivals.py) keep calls for capital in the newspaper and directory, with a warning only when a live relationship is at stake.

### What two products means

A sale after a recipe change can earn a first invoice for that product. [Two products at once](../tests/duo.test.cjs) requires two different external orders at the home factory. Each line must pack a piece while both runs overlap. This also works with two additional lines. Two bills, a stock transfer, a simulation preview or two lines making tins are insufficient. The certificate keeps the month, both goods, the lines and both packers after a reload or a change of staff. A historic sales total cannot reconstruct an overlap.

The [guide trial](../tests/guide-stages.py) stages extra cash and the toolbox design to isolate the navigation. After two tin lines produce actual output and the company reloads, the guide still shows 1 / 2. Its primary action previews the 95 M toolbox cell and leaves the tin line running. The separate positive trial packs tins and timber across a reload. Chromium, Firefox and WebKit showed the same certificate on mouse and emulated touch in seven languages.
