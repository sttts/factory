# Production reachability

Run `node --test tests/reachability.test.cjs tests/sourcing.test.cjs` from the repository root.
The seed is a district seed, independent of the economic random stream. The three columns
are the original founding layout indexes.

| Founder | 0 · Reihenbau | 1 · Osttor | 2 · Winkelbau |
| --- | ---: | ---: | ---: |
| 0 · Packaging | 1 | 21 | 55 |
| 1 · Metal | 35 | 35 | 35 |
| 9 · Timber | 60 | 1 | 55 |
| 16 · Textiles | 5 | 8 | 10 |

Each company begins with 200 M, a prepaid shipment and its own signed opening order. It buys
a second door and takes out a fixed-rate loan of 800 M to buy 51% of a shirt factory.
The branch expands once cash exceeds 2,000 M. Its sales fund the idle head office, loan and
later investment. The company waits until November of the last public technology release.
The test requires the opening delivery, a trading branch and zero debt before saving.

The test reloads each of the 12 saves for 62 separate spot orders. Each run must pay for
its own installation, run both operations for 24 units, empty the buffers, complete the
assigned outbound route and collect exactly one payment. The test also removes any new
finishing cell after dispatch. The can shop begins without preparation departments, so
those runs reconcile purchased blanks and supplier charges against each lot's materials.

The second suite hires operators, builds the full preparation chain for every applicable
product and checks the first two strokes with supplier modules disabled. It separately makes
each saleable internal batch of 12 and follows its use by each eligible downstream product.
A separate run sells that batch. Two extra trials trace 36 timber sets shared between
two lines and an order for 24 chairs supplied by 12 internal sets, six transferred from
a controlled mill and six ordered later.

These are accelerated route checks. They advance the model in quarter-day steps during
orders and ten-day steps while waiting for public technology, with shorter steps for
selected transfers. They make no claim about real-time play duration or an optimal strategy.
`tests/catalog.test.cjs` runs successive launches in one company at the normal cadence.
