# Individual machine upgrades on the factory floor

## Frame delivery and memory

At `b28afb7`, the starter shop sustained about 30 FPS in all three variants. With 500 staff, median frame rates were 28.64 FPS for the original, 28.06 with twelve blue markers and 27.22 with fitted parts. Main-thread work increased by 0.30 and 0.70 ms per painted frame respectively. The simulation held within 0.6% of 1× across all 18 samples.

With all machines upgraded, the measured memory total rose by 0.88 MiB in the starter and 0.51 MiB in the large factory. The large works already filled almost the entire sprite cache in the original build.

| Staff | Build | FPS | Frame p50 (ms) | Frame p95 (ms) | Work p50 (ms) | JS (MiB) | Layers (MiB) | Combined (MiB) |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 9 | Original | 30.05 | 33.20 | 49.30 | 3.70 | 16.02 | 62.68 | 78.70 |
| 9 | Badges | 30.00 | 33.00 | 50.30 | 4.00 | 16.17 | 62.70 | 78.87 |
| 9 | Fitted | 30.00 | 33.10 | 49.50 | 3.80 | 16.34 | 63.24 | 79.58 |
| 500 | Original | 28.64 | 34.90 | 41.20 | 6.00 | 16.95 | 63.87 | 80.82 |
| 500 | Badges | 28.06 | 35.00 | 40.50 | 6.30 | 17.27 | 63.89 | 81.14 |
| 500 | Fitted | 27.22 | 36.10 | 42.30 | 6.70 | 17.34 | 63.99 | 81.33 |

Each cell is the median of three runs. Frame intervals measure time between completed game frames, including scheduling delays. Work measures the time spent on the main thread in a painted frame, including simulation, rendering and UI updates. The game's adaptive frame cap and effects stayed enabled. The lowest target in every large factory run was 30 FPS. Two starter runs, one with markers and one with fitted parts, retained a 60 FPS target.

After pausing, Chromium collected garbage before reporting the used JavaScript heap. Layers count the cached sprite canvases at four bytes per pixel. The combined estimate adds the two figures before rounding and excludes the main canvas, decoded images, GPU copies and other browser memory. The desktop sprite cache has a 64 MiB limit.

## Before and after caching the blue markers

Each value compares the upgrade build with the original measured in the same session. The table subtracts their rounded medians. **Before** is `7b617be`, which drew each marker separately. **After** is `b28afb7`, which shares one 72 × 72 sprite (20.25 KiB) across all ready markers. These scenes have no research locks, so the microscope sprite is outside this comparison.

| Staff | Build | FPS before | FPS after | Work before (ms) | Work after (ms) | Combined before (MiB) | Combined after (MiB) |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 9 | Badges | -0.15 | -0.05 | 0.00 | +0.30 | +0.13 | +0.17 |
| 9 | Fitted | -0.03 | -0.05 | +0.10 | +0.10 | +0.82 | +0.88 |
| 500 | Badges | -2.47 | -0.58 | +0.60 | +0.30 | +0.19 | +0.32 |
| 500 | Fitted | -1.22 | -1.42 | +0.80 | +0.70 | +0.44 | +0.51 |

In the factory with 500 staff, the gap with markers alone narrowed from 2.47 to 0.58 FPS. With parts installed, the gap widened slightly from 1.22 to 1.42 FPS. The original build itself ranged from 26.28 to 29.91 FPS in the second session. Three runs under varying load cannot isolate the effect of caching on frame rate.

A separate check verified reuse directly. After evicting `retrofit-badge:ready` from `layers`, ten consecutive calls to `render(state)` invoked `paintRetrofitBadge` just once in each of the four upgrade scenarios, including both runs with twelve markers.

## Scenarios

Each run opens a fresh browser context, registers a workshop and rebuilds the same tin-can factory with district seed 22, layout 0 and zoom 1. The starter has nine staff, two presses and two packing tables. The larger factory buys land and adds four press and packing lines. It employs 500 people, with 255 on duty under the game's shift rotation.

All variants receive the same technologies (IDs 1, 9 and 13) to isolate the floor comparison from the research calendar. The original build runs with its original machines. The **Badges** variant shows a blue upgrade marker at every station. The **Fitted** variant buys a stage II drive for every press and roller feed for every table with the in-game ordering function. The next upgrade stays available, so both new variants draw four or twelve blue markers. Fitted hardware also changes actual production rates.

The script advances 600 ticks and delays the office briefing. It then samples the last four seconds of a 6.5-second run at 1×. It checks starter production, staffing, visible markers, installed parts, advancing time, script errors and the layer budget. This is a short gameplay measurement, with no lab or inspection window open.

## Reproduce

Run [the manual benchmark](../tests/retrofit-performance.py) from a checkout of the build to measure. Pass the original packed HTML as the first argument. With Node, `cwebp`, Python, Playwright and its Chromium browser installed, a local comparison against the original revision takes these steps.

```sh
baseline=$(mktemp -d)
git archive 6e7ad68 | tar -xf - -C "$baseline"
node "$baseline/tools/pack.mjs"
node tools/pack.mjs
python3 tests/retrofit-performance.py "$baseline/dist/site/index.html" --runs 3
```

Omit `--runs 3` for one pass. Three runs rotate the order so each variant runs first once. Results depend on the machine and other work running at the same time. This measurement used headless Chromium 145.0.7632.6 on macOS 26.6.2 arm64 at 1366 × 768 and device scale 1, without CPU throttling.

| Packed build | SHA-256 |
| --- | --- |
| Published game from `6e7ad68` | `11e69b151595d807a9677910148caaa8ff69396dafa16737ce195943402d7c77` |
| Before marker caching at `7b617be` | `6b0b7faa55d3f0ab9d890b06cf2af4f01bdc3ca28bcb1e910254acbab86408ac` |
| Cached markers at `b28afb7` | `2b31c0de814a81998ff73f69b189130d4038cf2e78a2b3bc1d9baf76d5e63028` |

The recorded baseline was the published HTML. Rebuilding `6e7ad68` locally with `cwebp` 1.6.0 changed only the line containing the embedded WebP sprites, so the rebuilt file has a different hash.
