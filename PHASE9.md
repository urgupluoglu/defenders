# Phase 9 · Loading and frame consistency

Windows, Intel Core i7-12800H, headless Edge 159.0.4402.55 at 1200 × 760. One instrumented run per build. Local HTTP without server compression, 30 Mbps and 50 ms emulated latency until first accepted Archer placement. Later scenes ran unthrottled. Measurements include automation. Browser and background activity can affect the results.

| Build | Initial transfer | Placement | 60-second stress p95 |
|---|---:|---:|---:|
| Phase 8 | 12.75 MB | 6.81 s | 20.4 ms |
| Modular engine and split assets | 2.94 MB | 2.14 s | 19.8 ms |
| Phase 9 Auto | 2.81 MB | 2.06 s | 20.3 ms |
| Phase 9 Performance | 2.81 MB | 2.21 s | 20.3 ms |

Phase 8 fetched the 7.43 MB engine and then 4.91 MB of packed characters. Phase 9 fetched a 1.16 MB renderer and nine compressed models concurrently. The six remaining enemies load as their waves approach or when the combat preview opens. The browser requests immutable, content-hashed assets. First placement took 70% less time and transfer fell 78% in the Auto sample. Live Cloudflare delivery and physical tablet performance remain unmeasured.

## Frame measurements

Each cell gives median / p95 milliseconds, followed by median draw calls. Auto stayed at full quality here. Hiding distant scenery independently adds one draw call at full quality.

| Scene | Phase 8 | Auto | Performance |
|---|---|---|---|
| Opening | 16.6 / 18.9 · 10 | 16.7 / 17.7 · 11 | 16.7 / 18.7 · 6 |
| Crowd | 16.8 / 21.3 · 98 | 16.6 / 18.2 · 99 | 16.7 / 19.6 · 50 |
| Warlord | 16.7 / 18.5 · 30 | 16.6 / 18.4 · 31 | 16.7 / 18.3 · 16 |
| Stress | 16.7 / 20.4 · 182 | 16.7 / 20.3 · 183 | 16.7 / 20.3 · 92 |

The first three scenes use 90 frame intervals each. Synthetic crowd and boss setups start with 28 + 20 and 8 + 6 characters. Stress holds 60 defenders and 30 enemies for 60 seconds with animation clocks advancing and combat decisions disabled to keep population constant. Phase 8, Auto and Performance produced 3559, 3589 and 3545 frame intervals respectively.

Median stress CPU time between Babylon before/after render callbacks was 6.9 / 9.5 / 4.8 ms. GPU timer readings were 7.42 / 6.60 / 5.31 ms. CPU measurements exclude simulation, HUD and canvas effects. The graphics backend was not independently verified. Auto increased measured CPU time under stress. Keep individual bone uniforms per unit and profile again before changing materials or targeting.

After five restarts, raw JS heap was 115 / 201 / 120 MB. Only Performance had a forced collection in this series, leaving 39 MB. The numbers include profiling allocations and do not establish a leak or memory improvement. A separate simulated visibility test confirmed audio suspension, resume and input. Headless tab switching kept reporting visible, so real background behavior remains unverified.

## Reproduce

Run `node tools/profile.mjs` after installing dependencies. For Performance set the GRAPHICS environment variable to Performance. For a Phase 8 comparison copy the same profiling script to the tools folder at c710b39 and run there without GRAPHICS. The script instruments a temporary Vite build. Output arrays contain frame count, median ms, p95 ms, median draw calls, median render CPU ms, median GPU ms and unit count.
