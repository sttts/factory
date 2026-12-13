# Individual machine upgrades on the factory floor

## Frame delivery and memory

The starter shop sustained about 30 FPS in all three variants. With 500 staff, the median frame rate fell from 29.55 FPS to 27.08 with blue markers and 28.33 with fitted parts. Main-thread work increased by 0.60 and 0.80 ms per frame respectively. The 95th-percentile frame interval stayed below the original for both large works variants. The simulation held within 0.5% of 1× across all 18 samples.

With all machines upgraded, the measured memory total rose by 0.82 MiB in the starter and 0.44 MiB in the large factory. The large works already filled almost the entire sprite cache in the original build.

| Staff | Build | FPS | Frame p50 (ms) | Frame p95 (ms) | Work p50 (ms) | JS (MiB) | Layers (MiB) | Combined (MiB) |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 9 | Original | 30.04 | 32.25 | 50.30 | 3.50 | 16.07 | 62.68 | 78.75 |
| 9 | Badges | 29.89 | 33.10 | 50.00 | 3.50 | 16.20 | 62.68 | 78.88 |
| 9 | Fitted | 30.01 | 33.00 | 50.00 | 3.60 | 16.35 | 63.22 | 79.57 |
| 500 | Original | 29.55 | 33.10 | 46.30 | 5.70 | 16.92 | 63.90 | 80.84 |
| 500 | Badges | 27.08 | 36.40 | 43.30 | 6.30 | 17.13 | 63.90 | 81.03 |
| 500 | Fitted | 28.33 | 34.50 | 43.50 | 6.50 | 17.35 | 63.95 | 81.28 |

Each cell is the median of three runs. Frame intervals measure time between completed game frames, including scheduling delays. Work measures the time spent on the main thread in a painted frame, including simulation, rendering and UI updates. The game's adaptive frame cap and effects stayed enabled. The lowest target in every large factory run was 30 FPS. Two starter runs, one original and one fitted, retained a 60 FPS target. With these changes in load, the small differences between the two upgrade variants are inconclusive.

After pausing, Chromium collected garbage before reporting the used JavaScript heap. Layers count the cached sprite canvases at four bytes per pixel. The combined estimate adds the two figures before rounding and excludes the main canvas, decoded images, GPU copies and other browser memory. The desktop sprite cache has a 64 MiB limit.

## Scenarios

Each run opens a fresh browser context, registers a workshop and rebuilds the same tin-can factory with district seed 22, layout 0 and zoom 1. The starter has nine staff, two presses and two packing tables. The larger factory buys land and adds four additional press and packing lines. It employs 500 people, with 255 on duty under the game's shift rotation.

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
| Upgrades at `7b617be` | `6b0b7faa55d3f0ab9d890b06cf2af4f01bdc3ca28bcb1e910254acbab86408ac` |

The recorded baseline was the published HTML. Rebuilding `6e7ad68` locally with `cwebp` 1.6.0 changed only the line containing the embedded WebP sprites, so the rebuilt file has a different hash.
