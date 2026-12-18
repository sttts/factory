# Stock visibility, purchasing and the business strip

- [x] SV01 Reconcile receiving pallets, the feeder, unloading, staged inputs and usable substitutes. Keep inbound consignments outside the stock total. Explain an empty yard with 18 steel blanks at a machine.
- [x] SV02 Draw the real feeder supply after rearranging or rotating the first machine, with world depth and an accurate hit target.
- [x] SV03 Use a compact diagram with counted stacks for incoming stock, receiving and machines. Show details and timing in the supplier menu.
- [x] SV04 Mark the latest safe purchase with a single marker, show a tight window in orange and a missed window in red even before ordering. Distinguish forecast arrivals, delivery gaps and blocked receipts.
- [x] SV05 Show the most urgent actionable contract. Account for work and loading, and distinguish the holiday bonus from the contract deadline. Mark real decision limits on offers and auctions, and show progress on passive work and research without artificial alerts.
- [x] SV06 Base regular and delegated purchasing on actual demand and lead time for the main and parallel lines. Respect inbound supply, available cash, management limits, stock settings, manual mode and existing saves.
- [x] SV07 Give Hilde a timely supplier warning, with a way to compare faster alternatives when the current supplier can no longer make it.
- [x] SV08 Coordinate the three successful manual purchases and the subsequent affordable hiring and automation advice with the career worktree. Check the combined flow before integration.
- [x] SV09 Verify forecasts, saved states, all seven languages and packaged desktop and touch views. Capture the stock discrepancy and the timing states for review.
- [x] SV10 Show the effective purchasing mode on the right after Hilde has introduced purchasing. Keep the early controls available under Purchasing and in the management desk. Count distinct manual receipts for [Hilde’s buyer suggestion](celebrations.md#milestones-and-investment-advice).
- [x] SV11 Use an exclamation mark for owner decisions and a gear for delegated work. Mute routine cards and retain one clock per card.
- [x] SV12 Flash once on orange for manual decisions and once on red in either mode. Respect reduced motion. A fresh load or a ticking clock cannot replay the pulse.
- [x] SV13 Mark the current supplier in red when late. Keep the carrier of a paid shipment even if the player changes the next supplier. Hilde may suggest a faster alternative separately.
- [x] SV14 Link the supplier menu to the actual automatic purchasing control or the delegated buyer's authority. Opening either screen keeps the agreement, budget and selected product intact.
- [x] SV15 Release the last unused blanks to the other line and allow an authorised repeat order to share the previous delivery. Preserve the ordinary 16-unit restocking trigger.
- [x] SV16 Show a manual purchase for a profitable follow-up when the previous order consumed the last sheet. An unaccepted offer cannot authorise an automatic purchase.

## Checks

The packaged browser test in `tests/supply.py` starts with 18 steel blanks at the machines and an empty yard. It checks a split of 12 in receiving and 6 at the machines with 24 still in transit. At 13 blanks the ordinary order window is narrow. At 8 the regular supplier is late and another can still deliver in time. At 5 the middle supplier is also late. Changing to express before the truck arrives must leave the original carrier on the diagram.

The model tests in `tests/purchasing.test.cjs` cover shared supply, purchase limits, the first manual reorder, saved introductions and forecast purity. The workshop lesson follows one necessary manual purchase to receipt. Three distinct qualifying receipts can prompt a conversation with Hilde. Hilde needs an affordable vacancy before she recommends a buyer. The recommendation survives reloading and the expiry of old conversations.
