# Defenders · Briar Glen

[Play the five-minute demo](https://defenders-briar-glen.pages.dev/)

![Briar Glen combat preview](preview.jpg)

A personal browser game by Yusuf Urgupluoglu. Hold six lanes against the Orc Warlord with eight defenders. Play on a desktop or landscape tablet using a current browser with WebGL 2.

## How to play

Pick a defender and an open tile. Start with lanes 2, 4 and 6. Gold arrives over time and from kills. Select a deployed unit to see its range, use its ability or sell it for half price. Each dragon gate protects its lane once. Clear all enemies before the timer expires.

## Development

Serve this directory over HTTP using python -m http.server 8080 and visit http://localhost:8080. No build step or external runtime downloads are needed. Game logic, rendering and audio are in game.js. The packed character meshes and motion data are in assets.js. The launch screen and mobile fallback are in index.html and launch.js.

Deploy the root files directly to Cloudflare Pages. The optional report endpoint requires a Workers KV binding named REPORTS and the supplied _routes.json. A plain static server supports gameplay without online reports.

## Data

Scores stay in the browser. The optional statistics checkbox sends difficulty, outcome, minute reached and an eight-bit class selection mask at the end of a run. Feedback is an independent two-question survey. No free text, cookies or player identifiers are included. Cloudflare processes network requests. The worker uses IP addresses temporarily in memory for best-effort rate limiting. Reports are private, expire after 30 days and can be counted via the owner's Workers KV dashboard. No public read endpoint is provided.

## Credits

- Character models, equipment and motion adapted from [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) by Kay Lousberg, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Custom enemy heads, armor and equipment were added for Defenders.
- [Babylon.js](https://github.com/BabylonJS/Babylon.js) 8.31.0, copyright Babylon.js contributors, distributed under the [Apache License 2.0](Apache-2.0.txt).
- The scenery, sound and music are generated in the browser.
