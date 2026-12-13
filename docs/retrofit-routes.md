# The first 24 M machine purchase

A 15% faster first station brought **no extra shipments in nine months** on any of these four routes. A player with a full output buffer, a slow trolley or missing inputs can keep the money. In the textile shop, installing the tensioner immediately delayed a 507 M receipt from July to August 1951. The buyer's balance fell to −27.29 M. Keeping the original feed left at least 15.51 M on hand.

## How to repeat the run

With the project's Python environment and Playwright Chromium installed, run the following from the repository root.

```sh
node tools/pack.mjs
python3 tests/retrofit-routes.py --capture
```

[The manual exercise](../tests/retrofit-routes.py) opens `dist/Factory.html` in Chromium with German labels, using a mouse at 1366 × 850 and emulated touch at 390 × 844. It compares all four strategies for each founder and checks that both devices produce the same results. The optional `--capture` flag writes the machine list, map focus, quote, fitter, handover and first output to `dist/retrofit-routes/`. The metal run also captures the shortfall. File names start with the founder ID and viewport width.

Every run starts in the company register with 200 M, the original paid shipment, the first hall layout and district seed 1. The harness pauses the game between actions and runs 60 fixed simulation steps per second of 1× play. It orders the 25 M door through the construction model at 22 seconds, accepts inspection deadlines and leaves automatic purchasing, customer orders, payroll, repairs and incidents active. All four companies earn the separate 32 M Christmas bonus. They receive no cash, stock, staff or technology grants.

## First receipt and purchase

The first payment starts the comparison. The table gives the low balance before that payment, the balance after that month's bills and the price quoted for the relevant research. The player funds the project at the lab, follows Hilde's invitation, locates the first founding machine on the map, opens its chevron and confirms the green 24 M offer. The fitter works for six seconds. Only the selected machine advances to stage II. Output time runs from the purchase click to the first newly completed piece on that station, including the installation and any waits.

| Founder | First lot and payment in 1951 | Low M | Cash M | Research M | Machine and part | First piece |
| --- | --- | ---: | ---: | --- | --- | ---: |
| 0 · Cans | 120 · 360 M in June | 8.20 | 347.20 | Bending and joining · 90 | Base press, improved drive | 7.42 s |
| 1 · Metal | 84 · 336 M in June | −25.50 | 284.06 | Steel beams · 150 | Brake, improved drive | 34.15 s |
| 9 · Timber | 72 · 324 M in March | 92.67 | 392.83 | Wooden chairs · 110 | Edger, precision guide | 7.42 s |
| 16 · Textiles | 60 · 300 M in March | 0.27 | 277.21 | Shirts · 114 | Cloth inspection, tensioner | 7.05 s |

The metal project takes three months. The September balance is −25.37 M, leaving a 49.37 M shortfall. The cash calendar shows the October payment of 208 M. After that receipt and the month's bills, the same offer is affordable with 157.51 M in the till. The other projects take two months and the first part is immediately affordable.

## Where the money goes

The buy run continues in the live shop. The other runs replay the same save taken at the first receipt, using the packaged game's own purchasing, hiring and production functions.

- **Buy** pays for research and orders one part as soon as funds allow.
- **Wait** pays for the same research and keeps the existing equipment.
- **Save** defers research and reviews the parallel line at each month boundary. It buys the machine and packing table and hires three applicants when the game's three-month cash forecast stays nonnegative.
- **Rush** uses a smaller reserve for the first lot and one month's bills and extra wages. This measures the risk of committing early.

The figures cover the next nine months or end at insolvency. Each low includes every cash posting, including payments and debits on the same day. Shipments count completed customer lots across both lines. Payments include only actual subsequent sale receipts. The last column shows the leading diagnosed fault at the end of the run, or the slowest production step if no fault is active.

| Founder | Choice | Low M | Shipped | Paid M | Closing M | Next constraint |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Cans | Buy | 118.48 | 84 | 321 | 182.12 | Trolley |
| | Wait | 142.48 | 84 | 321 | 206.14 | Trolley |
| | Save | 232.48 | 84 | 321 | 280.20 | Trolley |
| | Rush | −34.88 | 132 | 472 | −1.61 | Packing |
| Metal | Buy | −57.91 | 108 | 362 | 71.09 | Material |
| | Wait | −37.77 | 108 | 362 | 91.23 | Material |
| | Save | 41.11 | 108 | 362 | 136.43 | Packing |
| | Rush | −142.79 | 60 | 208 | −142.79 | Material, insolvent |
| Timber | Buy | 1.49 | 115 | 680 | 405.43 | Trolley |
| | Wait | 1.65 | 115 | 680 | 430.43 | Material |
| | Save | 15.53 | 115 | 680 | 300.33 | Trolley |
| | Rush | −140.19 | 0 | 0 | −140.19 | Material, insolvent |
| Textiles | Buy | −27.29 | 131 | 848 | 486.03 | Material |
| | Wait | 15.51 | 131 | 848 | 504.73 | Trolley |
| | Save | 5.97 | 131 | 848 | 351.70 | Trolley |
| | Rush | 5.97 | 131 | 848 | 351.70 | Trolley |

The three-month reserve kept the 230 M can line and 165 M metal line on the drawing board. It allowed the 200 M timber and 185 M textile lines in August. Both packed 20 pieces before the cut-off, with no second-line lot yet collected. Buying the can line early added 48 shipped units and 151 M of receipts but left a negative balance. In the metal shop and sawmill the smaller reserve ran out before both lines could secure material.

These figures describe the first layout and one district with automatic repeat orders. At purchasing time the can press has a full output buffer, the brake lacks material and the edger and cloth inspection station depend on the trolley. All four offers correctly predict zero additional shipped units from this part alone. A later order, new staffing or a different layout can change the limiting step.
