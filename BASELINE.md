# Phase 8 baseline

One local comparison on Windows, Intel Core i7-12800H, headless Edge 159.0.4402.55, 1200 × 760. Software WebGL fallback was permitted. The backend was not recorded. No production traffic or physical tablet was measured.

| Local measurement | release-v1 | Phase 8 |
|---|---:|---:|
| Cold navigation to first accepted placement, ms | 1709 | 2147 |
| Browser transfer size, bytes | 12567596 | 12748918 |
| Opening, median / p95 ms / draw calls | 17 / 18 / 10 | 17 / 17 / 10 |
| Crowd, median / p95 ms / draw calls | 17 / 19 / 98 | 17 / 18 / 98 |
| Warlord, median / p95 ms / draw calls | 17 / 18 / 30 | 17 / 17 / 30 |
| JS heap after five retries, bytes | 196562961 | 202256582 |

Run `node tools/profile.mjs ../release` with release-v1 extracted into a sibling release folder. Omit the argument for the candidate alone. The helper adds temporary measurement hooks to both builds and serves uncompressed files over loopback. A fresh browser page automates the first Archer placement and checks the gold deduction. Timing includes browser automation. Frame intervals use 40 animation callbacks after five warmup frames per scenario. Draws are median differences in the Babylon counter. Crowd and Warlord scenarios use synthetic groups of 28 defenders and 20 enemies, then eight defenders and six enemies including the Warlord. Heap includes uncollected allocations and excludes GPU memory.

The candidate transferred about 181 KB more and started 438 ms later in this sample. A single run cannot establish a trend or rule out leaks. Repeat on a physical tablet and a throttled connection before making performance claims. Touch emulation checks controls only.

## Historical replay comparison

At commit aee8a54, Easy won at tick 8019 with 2370 points, Normal won at 8495 with 2190, and Hard lost at 8740 with 1110.

## Attila’s Army · v1.3 replay checks

The fixed 1.30× pace changes when gold becomes available. The updated Quick Play fixtures in [tests/release.json](tests/release.json) retain the same formations and delay four placements across the three runs. Tests compare checkpoints every 900 combat ticks and at completion.

| Difficulty | Outcome | Combat ticks | Score | Time including preparation and boss break |
| --- | --- | ---: | ---: | ---: |
| Easy | Defended | 8201 | 2340 | 4:18 |
| Normal | Defended | 8810 | 2140 | 4:35 |
| Hard | Breached | 9115 | 1110 | 4:43 |

Times use 36 ticks per second plus 20 seconds of preparation and 10 seconds of planning. These scripted runs check balance regressions. Player decisions and manual pauses can change the duration.

## Attila’s Army · v1.4 replay checks

The Warlord’s Slam and stronger abilities change combat results, so the checkpoints in [tests/release.json](tests/release.json) were recorded again. Formations and placement times are unchanged from v1.3. Each difficulty now has one run without abilities and one that uses every ability as soon as it is ready. Without abilities, the formation wins on Easy and loses on Normal and Hard. With them, it also wins on Normal. On Hard it wins with Attila when his Charge is saved for the Slam.
