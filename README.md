# Attila’s Army · v1.7.2

[Play Attila’s Army](https://defenders-attilas-army.pages.dev/)

![Attila’s Army combat preview](public/preview.jpg)

A personal browser game by Yusuf Urgupluoglu. Hold six lanes against the Orc Warlord with Attila and eight defenders. Play on a desktop or landscape tablet using a current browser with WebGL 2.

## How to play

Both encounters run at **1.30×** across six waves. A typical run takes about four to five minutes. The clock counts up and never ends a battle. The bar below it tracks enemies cleared.

- **Quick Play** — Start with Archers in lanes 2 and 4 and a Swordsman in lane 6.
- **Armored Convoy** — Start with Clubmen in lanes 1, 3 and 5, then support them with magic.
- **Daily Battle** — One battle a day, the same for everyone, with a twist and shuffled lanes. Defend with any gate left for bronze, four for silver, all six for gold.
- **Golden Ford** — Strike enemies while they wade through the river and use the four hills, which add 25% damage and healing.

Pick a defender and an open tile. Gold comes from kills and regular income. You can undo your latest placement within three seconds for a full refund if the defender is still alive. Select a defender to see its range, activate its ability, upgrade it, move it or sell it for half of what you spent. Each of two upgrades adds 50% health, damage and healing. Moving is instant while planning and has a 12-second cooldown in combat. A running defender neither fights nor takes damage.

**Attila** is free and fights once at a time. Defenders beside him, including neighbouring lanes, attack 15% faster. **Charge** deals 60 damage and pushes back enemies up to three cells ahead. Move him to any free tile every 15 seconds, or freely while planning. If he falls, he can return after 45 seconds.

After a battle, **Challenge a friend** copies a message with a link. Your friend plays the same battle at the same difficulty and compares results. The link needs no account or server storage.

Each dragon gate protects its lane once. Before the Orc Warlord arrives, combat pauses for 10 seconds. Reinforce the highlighted lane with magic or choose **Start boss now**. Watch the Warlord’s health above the field.

When a defender is close, the Warlord winds up a **Slam**, shown by a filling red ring. If it lands, it deals 90 damage (more on harder difficulties) within two cells, neighbouring lanes included, and he recovers 100 health. Stun, Freeze or Charge interrupts it and leaves him taking 50% more damage for a moment. Guard halves the damage and Fortify blocks it. Kills made with abilities pay 5 bonus gold.

The panel on the left previews the next wave: enemies, lanes and what they are weak to.

Clear every enemy to win.

## Battle reports

After a breach, the report suggests a tactic for the enemy that got through. Best scores are saved separately for each encounter and difficulty.

Pause or finish a battle to see its local lane report. Damage and healing count actual HP changes in the target lane. Guard and Fortify contribute blocked damage. Gate kills and the Warlord are excluded from scored kills. Detailed lane data stays in memory and is discarded on the next battle. Only Quick Play supports opt-in aggregate statistics.

## Development

Use Node 22.14 and npm. Run `npm ci`, then `npx playwright install chromium` on Linux or macOS. Windows uses installed Edge. Run `npm run dev` for local development or `npm run check` for Vitest, strict TypeScript, Vite and Playwright. Run `npm run preview` after building.

React renders the menu, deck, HUD markup and feedback dialog. The TypeScript controller updates combat HUD elements directly. Babylon.js renders the battlefield. Live battles run at 36 simulation ticks per second. The authored wave schedule and combat preview use 30 ticks per second. COMBAT_PACE sets the movement and attack rate independently of the wave number. See [measurements and replays](BASELINE.md).

Battles are deterministic. `src/replay.ts` turns a battle into a recording of its settings and player actions and plays it back. Every recording stores `RULES` from `src/config.ts`. Change that value with any edit that affects combat. Keep an older version in `PLAYABLE` only while its battles still play out identically, otherwise its recordings must be refused. Rules 1.4.0 differ only in lacking upgrades and moving. A real shared battle in the tests guards this. Best scores use a separate key for each battle.

A challenge link (`src/challenge.ts`) stores a finished recording after `#battle=`, so browsers do not send it to the server. The receiving game replays the moves to calculate the score instead of trusting a number in the link. A changed `RULES` value makes older links show an explanation instead.

Run `node tools/balance.mjs 0.15 0.2` to compare four formations with and without Attila at the given aura strengths. Run `node tools/attila-viewer.mjs` to rebuild the hero design viewer in design/.

Run `npm run bake` to regenerate the packed 16 models and motions from the five CC0 files in tools/sources. The originals come from [KayKit Adventures](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/tree/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf). Portraits are rendered from the current models. The compressed files in src/models are committed for immediate play.

Pull requests build a downloadable static preview with the reporting worker excluded. Use a separate preview site without production bindings. After review only, publish dist/ to the defenders-attilas-army Cloudflare Pages project with the REPORTS KV binding for optional online reports. Keep the prior Pages deployment for rollback.

## Graphics

Auto starts in Performance on devices reporting four or fewer logical processors. Otherwise it starts in Quality and reduces detail when more than 30 of 120 sampled gameplay frames exceed 25 ms. Performance reduces 3D resolution, distant trees, shadows and particles. The HUD stays at full resolution. Your choice is saved locally. See [Phase 9 measurements](PHASE9.md).

## Data

Vite dev and preview run the same report handler with local files in ~/.defenders/preview. Expired local reports are removed on the next write. Cloudflare production uses the REPORTS KV binding. Deploy the full dist directory including \_worker.js and \_routes.json.

Scores stay in the browser. The optional statistics checkbox sends difficulty, outcome, minute reached and an eight-bit class selection mask at the end of a run. Feedback is an independent two-question survey. No free text, cookies or player identifiers are included. Cloudflare processes network requests. The worker uses IP addresses temporarily in memory for best-effort rate limiting. Reports are private, expire after 30 days and can be counted via the owner's Workers KV dashboard. No public read endpoint is provided.

## Credits

- Character models, equipment and motion adapted from [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) by Kay Lousberg, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Custom enemy heads, armor and equipment were added for Attila’s Army.
- [Babylon.js](https://github.com/BabylonJS/Babylon.js) 8.31.0, copyright Babylon.js contributors, distributed under the [Apache License 2.0](public/Apache-2.0.txt).
- The scenery, sound and music are generated in the browser.

## Phase 10 visual review

Run `node tools/compare.mjs comparison.png battlefield.jpg` to capture a fixed six-unit scene at tick 300 with the comparison camera, and the opening battlefield at the normal camera angle. The script checks tile centers at three viewport sizes. Empty lists mean that every center hit the intended tile and the input canvas. Run `node tools/portraits.mjs` to regenerate all 16 unit portraits from the game models after a bake. Run `node tools/social.mjs` to regenerate the sharing image. These tools use local Vite servers and Playwright.

On the Phase 9 desktop setup, the Phase 10 development sample reached placement in 1.96 s at 2.81 MB transferred. Opening, crowd and Warlord p95 frame times were 18.4, 19.4 and 18.1 ms. The 60-second synthetic 90-unit run recorded 3599 frames, 20.7 ms p95 and 193 median draws, compared with 20.3 ms and 183 draws in Phase 9 Auto. This sample predates final projectile, scenery and portrait tweaks. Verify class recognition without labels, foot contact during slowed movement, crowded effect readability and physical tablet interaction with playtesters.

## Daily Battle

`src/daily.ts` derives the battle from the UTC date alone, so there is no server and no player data. Results and streaks stay in the browser. Changing twists, their order or the shuffle changes every day, including shared ones: raise `RULES` when you do. `node tools/balance.mjs daily` plays the next 36 days.
