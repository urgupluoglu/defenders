import { build } from "vite";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "defenders-"));
const hook = `window.sampleGame=()=>game;window.draws=()=>engine._drawCalls.current;
`;
await build({
  logLevel: "error",
  build: { outDir: temp },
  plugins: [
    {
      name: "sample",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/renderer.ts"))
          return code.replace(
            "engine.runRenderLoop",
            hook + "engine.runRenderLoop",
          );
      },
    },
  ],
});
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
  args: ["--enable-unsafe-swiftshader", "--enable-precise-memory-info"],
});
console.log(os.cpus()[0].model, browser.version());
try {
  for (const root of [...process.argv.slice(2), temp]) {
    const server = createServer((req, res) => {
      let f = path.resolve(
        root,
        "." + (req.url === "/" ? "/index.html" : req.url),
      );
      if (
        !f.startsWith(path.resolve(root) + path.sep) ||
        !fs.existsSync(f) ||
        !fs.statSync(f).isFile()
      ) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.setHeader(
        "Content-Type",
        {
          ".js": "text/javascript",
          ".html": "text/html",
          ".css": "text/css",
          ".jpg": "image/jpeg",
        }[path.extname(f)] + "; charset=utf-8",
      );
      res.end(
        f.endsWith("game.js")
          ? fs
              .readFileSync(f, "utf8")
              .replace("engine.runRenderLoop", hook + "engine.runRenderLoop")
          : fs.readFileSync(f),
      );
    });
    await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
    try {
      const p = await browser.newPage({
        viewport: { width: 1200, height: 760 },
      });
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto("http://127.0.0.1:" + server.address().port);
      await p.waitForSelector("#load", { state: "hidden" });
      console.log(
        root === temp ? "candidate" : "release",
        await p.evaluate(() => {
          begin.click();
          cards.children[3].click();
          for (let type of ["pointerdown", "pointerup"]) {
            if (type === "pointerdown") field.setPointerCapture = () => {};
            field.dispatchEvent(
              new PointerEvent(type, { clientX: 600, clientY: 350 }),
            );
          }
          if (sampleGame().gold !== 200) throw Error("Placement failed");
          return {
            ms: Math.round(performance.now()),
            bytes: [
              ...performance.getEntriesByType("resource"),
              ...performance.getEntriesByType("navigation"),
            ].reduce((n, e) => n + e.transferSize, 0),
          };
        }),
      );
      for (const scene of ["opening", "crowd", "boss"]) {
        console.log(
          scene,
          await p.evaluate(async (scene) => {
            const g = sampleGame();
            if (scene === "opening") {
              g.deploy(3, 30);
              g.deploy(3, 50);
              g.call();
            } else {
              g.units = [];
              g.gold = 9999;
              g.spawn = 73;
              g.time = scene === "boss" ? 7250 : 6300;
              for (let k = 0; k < (scene === "boss" ? 8 : 28); k++)
                g.deploy(k % 8, 10 * (k % 6) + Math.floor(k / 6));
              for (let k = 0; k < (scene === "boss" ? 6 : 20); k++)
                g.units.push({
                  ...g.units[0],
                  id: scene === "boss" && !k ? 14 : 8 + (k % 6),
                  x: 2 + Math.floor(k / 6) * 0.8,
                  lane: k ? k % 6 : 3,
                  k: -1,
                  hp: 3000,
                  max: 3000,
                  attack: -100,
                  ready: 0,
                  walk: true,
                });
            }
            const frame = () =>
              new Promise((ok) =>
                requestAnimationFrame(() => ok(performance.now())),
              );
            for (let i = 0; i < 5; i++) await frame();
            let t = await frame(),
              previous = draws(),
              times = [],
              calls = [];
            for (let i = 0; i < 40; i++) {
              const now = await frame();
              times.push(now - t);
              t = now;
              calls.push(draws() - previous);
              previous = draws();
            }
            times.sort((a, b) => a - b);
            calls.sort((a, b) => a - b);
            return [times[19], times[37], calls[19]].map(Math.round);
          }, scene),
        );
      }
      console.log(
        "heap",
        await p.evaluate(async () => {
          for (let i = 0; i < 5; i++) {
            pause.click();
            retry.click();
            begin.click();
            await new Promise((ok) =>
              requestAnimationFrame(() => ok(performance.now())),
            );
          }
          return performance.memory.usedJSHeapSize;
        }),
      );
      await p.close();
    } finally {
      server.close();
    }
  }
} finally {
  await browser.close();
  fs.rmSync(temp, { recursive: true });
}
