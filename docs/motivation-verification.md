# From the first bonus to a second product

Follow-up to the [motivation audit](motivation-audit.md). The audit describes the old game. Its findings and previous evidence remain available for comparison.

## Two ways to start with 200 M

Run `node tools/pack.mjs`, then `python tests/goal-journey.py --capture` with Playwright installed. The test drives the packed game at 1366 × 830 with a mouse and 390 × 844 with emulated touch. It advances the usual 1× simulation ticks between decisions. These are deterministic playthroughs, not timed sessions with human players. Screenshots are written to the system temporary directory.

| Milestone | Early research, mouse | Later research, touch |
| --- | --- | --- |
| 121 seconds | Start toolbox research for 90 M | Defer research |
| 405 seconds | −13.80 M, bank action, first invoice visible | Wait for the first 360 M in the payment calendar |
| 421 seconds | First receipt shown | First receipt shown |
| Research complete | Plan the 95 M cell at 451 seconds | Start research at 480 seconds, plan at 605 |
| Order | 48 toolboxes for Handel Klein & Menge | 60 for Großmarkt Winzig, also inspect 24 for cash |
| First new payment | 169 M, then open the market share report | 268 M, then pursue a repeat customer |

The test follows a signed order through the queue, packing, loading and the unpaid bill. The first monthly settlement just beyond 900 seconds must produce exactly one matching payment. A third company waits 900 seconds without researching. It still has the research suggestion and no other company's pinned goal.

## What the tests guard

* **GA05, GA07, GD02**. [The budget tests](../tests/opening-budget.test.cjs) distinguish a forecast from a ledger entry. The early forecast for a 24-unit lot reserves material and committed purchases immediately, then wages through collection. At 121 seconds its projected low is −180.42 M. The observed −13.80 M at 405 seconds is a different case where only the lab was paid. [Four starter workshops](../tests/series-goal.test.cjs) either reuse their equipment or install the missing cell before shipping a real second product. Internal transfers and pending proposals cannot count as paid sales.
* **GD01, GE01, GG05**. [The browser journey](../tests/goal-journey.py) compares the star, guide and career card, clicks the main actions, pins automatic packing, reopens the windows, reloads, transfers control across tabs and resolves a real safety incident. The previous choice returns. The long-term magnate counter stays separate.
* **GE06**. [The guide](../tests/guide.py) and [goal selection tests](../tests/guide-choice.test.cjs) cover an affordable bid, payroll risk, an appointment after takeover, an explicit further majority and a reachable market target after seven sites. [Career trials](../tests/career-goals.py) exercise the physical office and the next actions.
