// Renders public/preview.jpg, the image shown when the game is shared.
import { createServer } from "vite";
import { chromium } from "@playwright/test";
const server = await createServer({
  logLevel: "error",
  cacheDir: "node_modules/.vite-social",
  server: { host: "127.0.0.1", port: 5194, strictPort: true },
  plugins: [
    {
      name: "social",
      enforce: "pre",
      transform(s, id) {
        if (!id.split("?")[0].endsWith("/renderer.ts")) return;
        return s.replace(
          "engine.runRenderLoop",
          `window.social = async () => {
  await loadAll();
  welcome.hidden = true;
  startMenu = false;
  document.body.classList.add("watching");
  game = battle("Normal");
  game.gold = 5000;
  game.call();
  game.lead(45);
  for (const [i, k] of [[0, 24], [6, 35], [1, 34], [3, 13], [5, 43], [4, 33], [7, 32], [2, 25]])
    game.deploy(i, k);
  game.time = 300;
  game.spawn = 0;
  bossSeen = true;
  const foes = [[14, 2.9, 3], [10, 1.7, 2], [8, 2, 3], [9, 1.7, 4], [12, 3.9, 2], [13, 3.4, 4], [11, 3.6, 1]];
  for (const [id, x, lane] of foes) {
    const u = structuredClone(game.units[0]);
    Object.assign(u, { id, x, lane, k: -1, hp: stats[id][0], max: stats[id][0], nextCast: 1e9, aim: undefined });
    game.units.push(u);
  }
  for (const u of game.units) u.cd = 1e9;
  for (let i = 0; i < 9; i++) game.tick();
  landedAt = -1;
  game.paused = true;
  focus.set(0.55, focus.y, 0.25);
  zoom = 1.75;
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
  const p = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(() => window.social !== undefined);
  await p.waitForSelector("#load", { state: "hidden", timeout: 30000 });
  await p.evaluate(() => window.social());
  await p.addStyleTag({
    content: `#root button, #root nav, #shade, #hint, #tips, header, footer, #intel, #lesson { display: none !important }
#title { position: fixed; z-index: 9; left: 48px; bottom: 36px; color: #ffe9b8; font: bold 84px/1 Georgia; text-shadow: 0 4px 0 #3a1d12, 0 0 34px #000c }
#title small { display: block; margin-top: 12px; font: 600 26px system-ui; color: #fff4d6 }`,
  });
  await p.evaluate(() =>
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div id="title">Attila’s Army<small>Hold six lanes. Break the Warlord.</small></div>',
    ),
  );
  await p.waitForTimeout(1500);
  await p.screenshot({
    path: process.argv[2] || "public/preview.jpg",
    quality: 88,
  });
} finally {
  await browser.close();
  await server.close();
}
