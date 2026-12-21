# Desktop rendering profile

The desktop target is 60 FPS, or 16.7 ms per frame. The renderer can now keep drawing above 30 FPS when it misses some refreshes. The target remains out of reach in some scenes.

## Test conditions

The same [benchmark](../tests/performance.py) ran the portable build from `6d07605a` and the revised game in headless Chromium 145.0.7632.6 on an eight-core Apple silicon Mac. The standard viewport was 1366 × 768 with a device scale factor of 1. The standard headless shell reported SwiftShader and software rasterization. Full Chromium also ran with Metal enabled. Results measure the rate of completed game paint callbacks. The compositor may display fewer frames.

Each row covers the entire 30-second sample, including adaptation. Seven consecutive scenes use a fixed seed and factory layout. The renderer carries its current quality and frame limit into the next scene. The group has four managed plants. The last three scenes use a workforce of 2,000 with at least 200 on shift. The camera travels from about 0.4× to 1.46× zoom three times.

The p95 interval is the time between completed paints that 95% of frames met or beat. Speed compares simulated time to elapsed real time at 1×. Small deviations around 100% reflect frame timing and rounding. Each row reports one run per configuration. System load and thermal conditions can affect comparisons.

## Hardware-accelerated Chromium

Full Chromium with ANGLE Metal reported Apple M3 and enabled GPU compositing and rasterization. The two columns for final width give map pixels at the end of the scene. The desktop viewport is 1366 × 768 at 1× and the high-density desktop is 1440 × 900 at 2×.

| Scene | Desktop FPS | Desktop p95, ms | Final width | Retina FPS | Retina p95, ms | Final width |
|---|---:|---:|---:|---:|---:|---:|
| Starter factory | 57.3 | 18.2 | 1092 | 59.3 | 18.7 | 1977 |
| Neighbours | 56.0 | 20.5 | 1229 | 57.9 | 22.4 | 1543 |
| District overview | 59.9 | 19.0 | 1366 | 42.7 | 31.6 | 1543 |
| Four managed plants | 59.6 | 18.7 | 1366 | 40.3 | 31.4 | 1543 |
| Personnel window | 58.6 | 19.2 | 1366 | 51.3 | 26.0 | 1543 |
| Bottleneck map | 58.7 | 20.4 | 1366 | 50.6 | 27.5 | 1543 |
| Pan and zoom | 59.4 | 20.1 | 1366 | 30.9 | 44.7 | 1543 |

The game clock reached 97–100% on the standard viewport and 99–101% on Retina. In the latter run Chromium reported 2D canvas acceleration as enabled. The one-minute system load average rose above 25 during this run. The lowest value came from the moving camera with 2,000 employees. That scenario misses the terrain cache on purpose. The desktop and Retina runs happened at different times, so their differences cannot be attributed to pixel count alone.

## Software rendering on desktop

The headless shell measurements below used the revised renderer before adding the per-rate retry interval. They show where reduced map resolution helps under stress. They cannot establish the exact effect of the final cooldown.

| Scene | FPS before | FPS after | p95 before, ms | p95 after, ms | Frames after | Speed after |
|---|---:|---:|---:|---:|---:|---:|
| Starter factory | 50.4 | 55.5 | 22.5 | 24.5 | 1682 | 100% |
| Neighbours | 31.5 | 53.5 | 36.3 | 25.1 | 1622 | 101% |
| District overview | 36.5 | 47.7 | 35.3 | 33.2 | 1446 | 100% |
| Four managed plants | 29.6 | 21.7 | 42.1 | 59.3 | 658 | 100% |
| Personnel window | 29.2 | 19.3 | 45.9 | 61.1 | 585 | 100% |
| Bottleneck map | 20.0 | 24.0 | 61.2 | 57.4 | 723 | 101% |
| Pan and zoom | 19.3 | 36.7 | 64.4 | 38.0 | 1111 | 100% |

Other processes placed heavy load on the host as the group and personnel measurements ran. The one-minute system load average reached about 27 on eight cores.

### Follow-up on the final renderer

Each independent sample replays the same seeded shift to the scene, then runs the actual clock with eight seconds of warm-up and 30 seconds of measurement. The last two columns give the host's one-minute load average at the end of each run. These are unthrottled software-rendering results.

| Scene and test order | FPS before | FPS after | p95 before, ms | p95 after, ms | Load before | Load after |
|---|---:|---:|---:|---:|---:|---:|
| Group, revised build first | 29.9 | 27.7 | 37.8 | 51.5 | 12.8 | 20.7 |
| Group, baseline first | 30.9 | 58.7 | 35.0 | 20.4 | 3.2 | 3.0 |
| Personnel, baseline first | 32.3 | 58.0 | 34.7 | 20.8 | 8.5 | 5.7 |

The personnel view went from eight frame cap changes to zero on the standard viewport, with two map resolution adjustments. The high-density repeat on the new build ran at 36.1 FPS with a p95 interval of 31 ms and no rate changes. Those runs had less background load than the original samples. The automated test isolates the retry behaviour by feeding a constant 50 ms interval with 7 ms of main-thread work and checking for exactly one attempt to return to 30 FPS in a 30-second window.

## Fourfold CPU slowdown

Chromium throttled the main thread. These figures are specific to this stress test. The old map settled at 1123 × 542 and the new map at 1092 × 528. On the bottleneck map the simulation improved from 78% to 100% of normal speed. The pan and zoom run improved from 83% to 94%.

| Scene | FPS before | FPS after | p95 before, ms | p95 after, ms | Frames after | Speed after |
|---|---:|---:|---:|---:|---:|---:|
| Starter factory | 9.9 | 11.8 | 126.0 | 110.3 | 357 | 99% |
| Neighbours | 11.8 | 10.1 | 107.4 | 114.5 | 305 | 100% |
| District overview | 12.0 | 14.7 | 103.0 | 116.1 | 443 | 100% |
| Four managed plants | 9.8 | 8.4 | 147.2 | 156.4 | 254 | 100% |
| Personnel window | 7.6 | 10.0 | 181.3 | 124.3 | 300 | 100% |
| Bottleneck map | 3.6 | 7.1 | 454.2 | 191.1 | 211 | 100% |
| Pan and zoom | 4.1 | 6.5 | 470.3 | 239.6 | 196 | 94% |

Two rows were slower on the first pass. A separate paired test replayed the same simulation from the fixed seed, allowed eight seconds of warm-up and timed another 30 seconds per build. It ran the revised build first for the neighbours and the baseline first for the group. With both builds at the 20 FPS limit, the neighbours went from 11.7 to 14.0 FPS (p95 127.2 to 85.1 ms) and the group went from 7.0 to 9.4 FPS (p95 209.7 to 155.3 ms). All four samples ran at 100% simulation speed. The changes in direction illustrate why a single comparison cannot establish a speedup for every scene.

The throttled samples were collected before the final rate-retry fix. In those samples there were no retries after either build reached the 20 FPS limit.

## Software rendering on high-density desktop

The second viewport is 1440 × 900 at 2× density with no CPU slowdown. The repeated attempts to leave the 20 FPS limit in the personnel view motivated the per-rate cooldown. Each change counts one transition in the map dimensions or frame limit after entering a scene. Widths are canvas pixels. The controls retain their original CSS size.

| Scene | Desktop changes | Desktop final width | Retina changes | Retina final width | Retina FPS | Retina p95, ms |
|---|---:|---:|---:|---:|---:|---:|
| Starter factory | 4 | 1092 | 2 | 1543 | 38.7 | 31.2 |
| Neighbours | 0 | 1092 | 2 | 1543 | 37.1 | 33.8 |
| District overview | 3 | 1092 | 0 | 1543 | 40.9 | 30.1 |
| Four managed plants | 1 | 1092 | 1 | 1543 | 31.2 | 45.4 |
| Personnel window | 2 | 1092 | 6 | 1543 | 20.4 | 63.1 |
| Bottleneck map | 1 | 1092 | 3 | 1543 | 22.8 | 57.6 |
| Pan and zoom | 1 | 1092 | 1 | 1543 | 20.1 | 62.9 |

## Renderer

- Once the camera settles, the second frame saves the projected terrain. Subsequent frames reuse it. Camera movement, changes to the hall or gate, resolution changes and changes to reduced effects invalidate the image. Machine foundations, people, lighting and overlays are drawn in their usual order every frame.
- Canal strokes share paths by colour and width. Walking poses use less transparent padding. Cached faces still blink, while speech, heat and coughing draw live. Across 12 plants and four seasons the shared canvas cache stayed within 64 MiB. That budget excludes the world canvas, source artwork and browser memory.
- Desktops start at 60 FPS even on four cores. Coarse pointers start at 30 FPS. Sustained late frames reduce optional effects, then map dimensions in two steps. The first rate reduction on desktop requires an average interval slower than 32 FPS. At 40 FPS the renderer therefore keeps trying for 60. Severe overload allows 20 FPS.
- Sustained recovery restores the frame rate before the next sharpness trial. Attempts to return to the same higher rate are at least 30 seconds apart. A successful return to 30 FPS still allows a separate 60 FPS trial. Pausing and entering construction restore full map resolution. Canvas labels soften under load, especially at the lowest desktop setting. HTML controls, hit testing and the simulation keep their own scales.

## Where the time went

In a separate nine-second JavaScript profile of the bottleneck map with 258 people on shift, 4,186 of 6,046 samples included the factory draw pass and 84 included the simulation clock. The worker-pose cache served 90,758 hits and 81 misses. Of the total samples, 2,610 included the map shading pass. Canvas operations can flush earlier drawing, so the trace alone cannot assign this entire cost to the overlay.

## Repeat the measurements

Keep the previous portable build outside the build output directory. With the project dependencies and Playwright installed, run the commands below one at a time. Avoid concurrent tests during measurements. The `--gpu` runs need the full Playwright Chromium browser and will fail if the browser reports a software renderer or disables GPU rasterization or compositing.

```sh
node tools/pack.mjs
python3 tests/performance.py --slowdown 1 --gpu
python3 tests/performance.py --slowdown 1 --gpu --device retina
python3 tests/performance.py --slowdown 1 --game /path/to/previous.html
python3 tests/performance.py --slowdown 1
python3 tests/performance.py --device retina --slowdown 1
python3 tests/performance.py --slowdown 4 --game /path/to/previous.html
python3 tests/performance.py --slowdown 4
python3 tests/graphics.py --all
```

The benchmark defers reading prompts in its own fixture so a special newspaper issue cannot pause the game halfway through a sample. A stopped clock, an incomplete sample or a camera that fails to travel the required range fails the run. The graphics tests check quality changes, recovery, terrain invalidation, sprite bounds, moving foundations and hit coordinates after a zoom.
