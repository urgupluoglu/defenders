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

## Replay comparison

The input ticks and expected checkpoints in tests/release.json were recorded from the released simulation at aee8a54. All three replays match at 30-second intervals and at completion. Easy wins at tick 8019 with 2370 points. Normal wins at 8495 with 2190. Hard loses at 8740 with 1110. These fixtures protect existing balance and do not assess difficulty for people.
