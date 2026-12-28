// Renders public/battle-*.jpg, the pictures on the battle cards in the menu.
import { createServer } from "vite";
import { chromium } from "@playwright/test";

// [map, defenders and Attila as [class, cell], enemies as [class, x, lane], camera x, z, zoom, daily colors]
const scenes = {
  ford: [
    "ford",
    [
      [3, 32],
      [4, 25],
      [2, 44],
      [6, 35],
    ],
    [
      [8, 1.4, 3],
      [8, 2.3, 3],
      [9, 1.6, 2],
      [11, 2.9, 2],
      [9, 1.8, 4],
      [8, 3.2, 4],
    ],
    [0.9, 0.5, 2.1],
  ],
  convoy: [
    "convoy",
    [
      [2, 24],
      [2, 34],
      [4, 22],
    ],
    [
      [10, 0.6, 2],
      [10, 1.7, 2],
      [10, 2.8, 2],
      [10, 0.6, 3],
      [10, 1.7, 3],
      [10, 2.8, 3],
      [12, 3.6, 2],
    ],
    [1.1, 0.1, 2.3],
  ],
  daily: [
    "quick",
    [
      [15, 34],
      [0, 24],
      [1, 44],
    ],
    [
      [8, 0.9, 3],
      [13, 2, 3],
      [8, 1, 2],
      [8, 1.1, 4],
    ],
    [-2.4, 0.3, 1.5],
    true,
  ],
  quick: [
    "quick",
    [
      [0, 34],
      [3, 32],
      [6, 24],
      [5, 22],
      [1, 44],
      [7, 33],
    ],
    [
      [14, 1.6, 3],
      [9, 1.2, 2],
      [8, 1.4, 4],
      [11, 2.9, 2],
      [8, 2.5, 4],
    ],
    [0.3, 0.4, 2],
  ],
};
const server = await createServer({
  logLevel: "error",
  cacheDir: "node_modules/.vite-social",
  server: { host: "127.0.0.1", port: 5195, strictPort: true },
  plugins: [
    {
      name: "battles",
      enforce: "pre",
      transform(s, id) {
        if (!id.split("?")[0].endsWith("/renderer.ts")) return;
        return s.replace(
          "engine.runRenderLoop",
          `window.picture = async ([map, army, foes, [x, z, closer], daily]) => {
  await loadAll();
  welcome.hidden = true;
  startMenu = false;
  document.body.classList.add("watching");
  game = battle("Normal", map);
  dress(map, daily);
  game.gold = 5000;
  game.call();
  for (const [i, k] of army) i === 15 ? game.lead(k) : game.deploy(i, k);
  game.time = 300;
  game.spawn = 0;
  bossSeen = true;
  for (const [id, x, lane] of foes) {
    const u = structuredClone(game.units[0]);
    Object.assign(u, { id, x, lane, k: -1, hp: stats[id][0], max: stats[id][0], nextCast: 1e9, aim: undefined });
    game.units.push(u);
  }
  for (const u of game.units) u.cd = 1e9;
  for (let i = 0; i < 10; i++) game.tick();
  landedAt = -1;
  game.paused = true;
  focus.set(x, focus.y, z);
  zoom = closer;
  fit();
};
engine.runRenderLoop`,
        );
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [name, scene] of Object.entries(scenes)) {
    const p = await browser.newPage({
      viewport: { width: 960, height: 540 },
      deviceScaleFactor: 0.5,
    });
    p.on("pageerror", (e) => console.log(name, e.message));
    await p.goto(server.resolvedUrls.local[0]);
    await p.waitForSelector("#load", { state: "hidden", timeout: 30000 });
    await p.evaluate((s) => window.picture(s), scene);
    await p.addStyleTag({
      content:
        "#root button, #root nav, #shade, #hint, #tips, header, footer, #intel, #lesson, #moment, #bar { display: none !important }",
    });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `public/battle-${name}.jpg`, quality: 82 });
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
