import { build } from "vite";
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "defenders-"));
const hook = `window.stats9={cpu:[],gpu:[]};let stamp=0;engine.captureGPUFrameTime?.(true);scene.onBeforeRenderObservable.add(()=>stamp=performance.now());scene.onAfterRenderObservable.add(()=>{stats9.cpu.push(performance.now()-stamp);const ns=engine.getGPUFrameTimeCounter?.()?.current;if(ns)stats9.gpu.push(ns/1e6)});window.allModels=async()=>{if(typeof loadAll==="function")await loadAll()};window.sampleGame=()=>game;window.draws=()=>engine._drawCalls.current;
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
      const cdp = await p.context().newCDPSession(p);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 50,
        downloadThroughput: 3750000,
        uploadThroughput: 3750000,
      });
      await p.goto("http://127.0.0.1:" + server.address().port);
      await p.waitForSelector("#load", { state: "hidden" });
      if (process.env.GRAPHICS)
        await p.selectOption("#graphics", process.env.GRAPHICS);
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
            waterfall: performance
              .getEntriesByType("resource")
              .filter((e) => e.transferSize > 100000)
              .map((e) => [
                e.name.split("/").pop(),
                Math.round(e.startTime),
                Math.round(e.duration),
                e.transferSize,
              ]),
            ms: Math.round(performance.now()),
            bytes: [
              ...performance.getEntriesByType("resource"),
              ...performance.getEntriesByType("navigation"),
            ].reduce((n, e) => n + e.transferSize, 0),
          };
        }),
      );
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: 0,
        downloadThroughput: -1,
        uploadThroughput: -1,
      });
      await p.evaluate(async () => {
        await window.allModels?.();
      });

      for (const scene of ["opening", "crowd", "boss", "stress"]) {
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
              if (scene === "stress")
                g.tick = () => {
                  g.time++;
                  g.clock++;
                };
              g.spawn = 73;
              g.time = scene === "boss" ? 7250 : 6300;
              for (
                let k = 0;
                k < (scene === "boss" ? 8 : scene === "stress" ? 60 : 28);
                k++
              )
                g.deploy(k % 8, 10 * (k % 6) + Math.floor(k / 6));
              for (
                let k = 0;
                k < (scene === "boss" ? 6 : scene === "stress" ? 30 : 20);
                k++
              )
                g.units.push({
                  ...g.units[0],
                  id: scene === "boss" && !k ? 14 : 8 + (k % 6),
                  x: (scene === "stress" ? 5 : 2) + Math.floor(k / 6) * 0.8,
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
            stats9.cpu = [];
            stats9.gpu = [];
            const start = t;
            for (
              let i = 0;
              scene === "stress" ? t - start < 60000 : i < 90;
              i++
            ) {
              const now = await frame();
              times.push(now - t);
              t = now;
              calls.push(draws() - previous);
              previous = draws();
            }
            times.sort((a, b) => a - b);
            calls.sort((a, b) => a - b);
            const q = (a, p = 0.5) =>
              a.length
                ? +a
                    .sort((x, y) => x - y)
                    [Math.ceil(a.length * p) - 1].toFixed(2)
                : null;
            return [
              times.length,
              q(times),
              q(times, 0.95),
              q(calls),
              q(stats9.cpu),
              q(stats9.gpu),
              g.units.length,
            ];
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
      await cdp.send("HeapProfiler.collectGarbage");
      console.log(
        "post-GC heap",
        (await cdp.send("Runtime.getHeapUsage")).usedSize,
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
