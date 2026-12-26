// Builds design/attila-viewer.html: the hero candidates in the game's own packed
// format and shader, beside existing characters. Run: node tools/attila-viewer.mjs
import fs from "node:fs";
import { gzipSync } from "node:zlib";
import { buildSync } from "esbuild";
import { chromium } from "@playwright/test";

const js = buildSync({
  entryPoints: ["tools/models.js"],
  bundle: true,
  write: false,
}).outputFiles[0].text;
const src = Object.fromEntries(
  ["Barbarian", "Knight"].map((f) => [
    f,
    fs.readFileSync(`tools/sources/${f}.glb`, "base64"),
  ]),
);
const browser = await chromium.launch({
  channel: process.platform === "win32" ? "msedge" : undefined,
});
const mesh = {},
  motion = {};
try {
  const p = await browser.newPage();
  const failed = new Promise((_, reject) => p.on("pageerror", reject));
  await p.exposeFunction("saveMesh", (id, text) => {
    if (typeof id === "number") mesh[id] = Buffer.from(text, "base64");
    else motion[parseInt(id)] = Buffer.from(text, "base64");
  });
  await p.evaluate((src) => {
    window.data = src;
    window.heroDesigns = true;
  }, src);
  await Promise.race([
    failed,
    p
      .addScriptTag({ content: js })
      .then(() =>
        p.waitForFunction(() => window.done, null, { timeout: 90000 }),
      ),
  ]);
} finally {
  await browser.close();
}
const models = {};
for (const id of Object.keys(mesh)) {
  const size = Buffer.alloc(4);
  size.writeUInt32LE(mesh[id].length);
  models[id] = gzipSync(Buffer.concat([size, mesh[id], motion[id]]), {
    level: 9,
  }).toString("base64");
  console.log("design", id, Math.round(models[id].length * 0.75), "bytes");
}
for (const id of [0, 2, 8, 14])
  models[id] = fs.readFileSync(`src/models/${id}.bin`, "base64");
fs.mkdirSync("design", { recursive: true });
fs.writeFileSync(
  "design/attila-viewer.html",
  fs
    .readFileSync("tools/attila-viewer.html", "utf8")
    .replace("/*MODELS*/ {}", () => JSON.stringify(models)),
);
