# Defenders · Briar Glen

[Play the demo](https://defenders-briar-glen.pages.dev/)

![Briar Glen combat preview](public/preview.jpg)

A personal browser game by Yusuf Urgupluoglu. Hold six lanes against the Orc Warlord with eight defenders. Play on a desktop or landscape tablet using a current browser with WebGL 2.

## How to play

Pick a defender and an open tile. In Quick Play start with lanes 2, 4 and 6. Gold arrives over time and from kills. Use Undo within three seconds to reclaim the full cost of your most recent living defender. Select a deployed unit to see its range, use its ability or sell it for half price. Each dragon gate protects its lane once. Clear all enemies to win. Combat pauses for 10 seconds before the Warlord. Deploy reinforcements or choose Start boss now. The combat clock counts up and never ends a battle. The bar below it tracks enemies cleared across all six waves. The highlighted lane shows where the Warlord will enter. Watch his health above the field and check the battle report after a breach for a tip tailored to the attacker.

Choose Armored Convoy for a second battle. Start with Clubmen in lanes 1, 3 and 5, then support them with magic. All eight defenders are available. Each difficulty has an independent best score per encounter.

Pause or finish a battle to see its local lane report. Damage and healing count actual HP changes in the target lane. Guard and Fortify contribute blocked damage. Gate kills and the Warlord are excluded from scored kills. Detailed lane data stays in memory and is discarded on the next battle. Only Quick Play supports opt-in aggregate statistics.

## Development

Use Node 22.14 and npm. Run `npm ci`, then `npx playwright install chromium` on Linux or macOS. Windows uses installed Edge. Run `npm run dev` for local development or `npm run check` for Vitest, strict TypeScript, Vite and Playwright. Run `npm run preview` after building.

React renders the menu, deck, HUD markup and feedback dialog. The TypeScript controller updates combat HUD elements directly. Babylon.js renders the battlefield. Combat runs independently at 30 ticks per second. See [measurements and replays](BASELINE.md).

Run `npm run bake` to regenerate the packed 15 models and motions from the five CC0 files in tools/sources. The originals come from [KayKit Adventures](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf). Portraits are rendered from the current models. The compressed files in src/models are committed for immediate play.

Pull requests build a downloadable static preview with the reporting worker excluded. Use a separate preview site without production bindings. After review only, publish dist/ to Cloudflare Pages with the REPORTS KV binding for optional online reports. Keep the prior Pages deployment for rollback.

## Graphics

Auto starts in Performance on devices reporting four or fewer logical processors. Otherwise it starts in Quality and reduces detail when more than 30 of 120 sampled gameplay frames exceed 25 ms. Performance reduces 3D resolution, distant trees, shadows and particles. The HUD stays at full resolution. Your choice is saved locally. See [Phase 9 measurements](PHASE9.md).

## Data

Vite dev and preview run the same report handler with local files in ~/.defenders/preview. Expired local reports are removed on the next write. Cloudflare production uses the REPORTS KV binding. Deploy the full dist directory including _worker.js and _routes.json.

Scores stay in the browser. The optional statistics checkbox sends difficulty, outcome, minute reached and an eight-bit class selection mask at the end of a run. Feedback is an independent two-question survey. No free text, cookies or player identifiers are included. Cloudflare processes network requests. The worker uses IP addresses temporarily in memory for best-effort rate limiting. Reports are private, expire after 30 days and can be counted via the owner's Workers KV dashboard. No public read endpoint is provided.

## Credits

- Character models, equipment and motion adapted from [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) by Kay Lousberg, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Custom enemy heads, armor and equipment were added for Defenders.
- [Babylon.js](https://github.com/BabylonJS/Babylon.js) 8.31.0, copyright Babylon.js contributors, distributed under the [Apache License 2.0](public/Apache-2.0.txt).
- The scenery, sound and music are generated in the browser.

## Phase 10 visual review

Run `node tools/compare.mjs comparison.png battlefield.jpg` to capture a fixed six-unit scene at tick 300 with the comparison camera, and the opening battlefield at the normal camera angle. The script checks tile centers at three viewport sizes. Empty lists mean that every center hit the intended tile and the input canvas. Run `node tools/portraits.mjs` to regenerate the eight card images from the game models after a bake. Both tools use local Vite servers and Playwright.

On the Phase 9 desktop setup, the Phase 10 development sample reached placement in 1.96 s at 2.81 MB transferred. Opening, crowd and Warlord p95 frame times were 18.4, 19.4 and 18.1 ms. The 60-second synthetic 90-unit run recorded 3599 frames, 20.7 ms p95 and 193 median draws, compared with 20.3 ms and 183 draws in Phase 9 Auto. This sample predates final projectile, scenery and portrait tweaks. Verify class recognition without labels, foot contact during slowed movement, crowded effect readability and physical tablet interaction with playtesters.
