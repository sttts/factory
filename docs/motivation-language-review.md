# Motivation language review

GG02 covers the goal and reward text in German, English, French, Italian, Spanish, Japanese and simplified Chinese. This was an AI language review of the source and selected screens, with no native-speaker panel. The base was 845b928. Later additions to the combined celebration messages are outside this review.

## Scope

All seven columns were read for 399 rows in the following `game/lang-*.js` files, including their dialog help. Count the lines containing at least six vertical bars in each file at the baseline revision.

| Area | Dictionaries and row counts |
|---|---|
| First order, star, investment and next batch | opening 29, guide 85, series 14 |
| Ambitions, wish list, letters and callbacks | career 42, wealth 26, scenes 13, memories 41 |
| Shop-floor suggestions, repairs and delegation | feedback 42, interventions 30, management 77 |

Additional checks covered the 51% target in exchange and the unit and month forms in windows and district. This review does not cover every line of incidental dialogue or every combination of generated names.

## What changed

- In the Italian textile letter, the inventory now disappears behind the curtain. The previous wording had the staff hiding behind the inventory. In French the queue at packing is long enough to get its own postal code. The later joke about staggered breaks still delivers its punchline a shift late.
- Spanish now uses *carretilla* in the directions and the button. The English regular customer goal names the *supply agreement* the player can actually sign. The 24-unit alternative quotes today's price and the effect on cash.
- The archive uses Hilde's local name, such as *Hilde Bell* or *Hilde Allô*, and localises the packing table when the worker is unknown. A named worker or supplier keeps their own name.
- Singular entries prevent *1 units* and *1 mesi*. A cash estimate through November 1950 uses the local month and year, including *1950年11月* in Japanese. Standalone percentages retain the game's space before the percent sign.

## Verification

The 77 tests in languages, opening-guide, opening-budget, opening-compare, guide-choice, guide-stages, interventions, feedback, management, routines, wealth, memories, career and series-goal passed under Node. The language suite now includes the seven previously omitted motivation dictionaries and checks placeholders, signed amounts, dates and counts.

After `node tools/pack.mjs`, `python tests/languages.py --packed --all` passed in Chromium, Firefox and WebKit. Chromium also passed guide-stages, memories, guide --packed, wealth, management, opening and scenes. The new guide-stages case opens the career card, changes language and returns to the guide with the same 95 M machine, product, wage row and action. The memories case checks the actual speaker on the first piece, invoice and payment.

A separate Chromium probe at 390 × 844 followed a tin workshop with toolboxes already researched, 10,000 M test cash and automatic repeat orders off. After the first delivery it installed the missing machine and queued 12 toolboxes behind 12 tins. In each language the star matched the guide during planning, installation, offer review, queueing, first piece, loading and payment. Each card fit horizontally and the goal retired on receipt. This was a copy check with staged resources. It does not test affordability on ordinary starting cash.

The desktop career-goals run passed. Its 390 px run passed the language and keepsake checks, then timed out opening the wall frame by touch. After integration, the full career-goals check passed at both 1366 and 390 px, including tapping the wall frame.

## Follow-up for the workshop goals

The subsequent additions to the series and career dictionaries are outside the 399-row baseline. The new copy distinguishes an in-house invention, researching a product, a second or third staffed line, and simultaneous production of two different goods. The revised French text follows the guide's familiar form of address. The two-product notice and certificate, including Hilde’s line about returning the second roll of labels, were checked in all seven languages on mouse and emulated touch in Chromium, Firefox and WebKit.
