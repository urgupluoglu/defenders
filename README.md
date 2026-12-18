# Defenders · Briar Glen

[Play the five-minute demo](https://defenders-briar-glen.pages.dev/)

![Briar Glen combat preview](public/preview.jpg)

A personal browser game by Yusuf Urgupluoglu. Hold six lanes against the Orc Warlord with eight defenders. Play on a desktop or landscape tablet using a current browser with WebGL 2.

## How to play

Pick a defender and an open tile. Start with lanes 2, 4 and 6. Gold arrives over time and from kills. Select a deployed unit to see its range, use its ability or sell it for half price. Each dragon gate protects its lane once. Clear all enemies before the timer expires.

## Development

Use Node 22.14 and npm. Run `npm ci`, then `npx playwright install chromium` on Linux or macOS. Windows uses installed Edge. Run `npm run dev` for local development or `npm run check` for Vitest, strict TypeScript, Vite and Playwright. Run `npm run preview` after building.

React renders the menu, deck, HUD markup and feedback dialog. The TypeScript controller updates combat HUD elements directly. Babylon.js renders the battlefield. Combat runs independently at 30 ticks per second. See [measurements and replays](BASELINE.md).

Run `npm run bake` to regenerate the packed 15 models and motions from the five CC0 files in tools/sources. The originals come from [KayKit Adventures](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf). Portraits are static release artwork. The compressed files in src/models are committed for immediate play.

Pull requests build a downloadable static preview with the reporting worker excluded. Use a separate preview site without production bindings. After review only, publish dist/ to Cloudflare Pages with the REPORTS KV binding for optional online reports. Keep the prior Pages deployment for rollback.

## Graphics

Auto starts in Performance on devices reporting four or fewer logical processors. Otherwise it starts in Quality and reduces detail when more than 30 of 120 sampled gameplay frames exceed 25 ms. Performance reduces 3D resolution, distant trees, shadows and particles. The HUD stays at full resolution. Your choice is saved locally. See [Phase 9 measurements](PHASE9.md).

## Data

Scores stay in the browser. The optional statistics checkbox sends difficulty, outcome, minute reached and an eight-bit class selection mask at the end of a run. Feedback is an independent two-question survey. No free text, cookies or player identifiers are included. Cloudflare processes network requests. The worker uses IP addresses temporarily in memory for best-effort rate limiting. Reports are private, expire after 30 days and can be counted via the owner's Workers KV dashboard. No public read endpoint is provided.

## Credits

- Character models, equipment and motion adapted from [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) by Kay Lousberg, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Custom enemy heads, armor and equipment were added for Defenders.
- [Babylon.js](https://github.com/BabylonJS/Babylon.js) 8.31.0, copyright Babylon.js contributors, distributed under the [Apache License 2.0](public/Apache-2.0.txt).
- The scenery, sound and music are generated in the browser.
