const fs = require("node:fs"),
  z = require("node:zlib"),
  { chromium } = require("@playwright/test");
async function bake() {
  const js = require("esbuild").buildSync({
    entryPoints: ["tools/models.js"],
    bundle: true,
    write: false,
  }).outputFiles[0].text;
  const src = Object.fromEntries(
    fs
      .readdirSync("tools/sources")
      .filter((f) => f.endsWith(".glb"))
      .map((f) => [
        f.slice(0, -4),
        fs.readFileSync("tools/sources/" + f, "base64"),
      ]),
  );
  const browser = await chromium.launch({
    channel: process.platform === "win32" ? "msedge" : undefined,
  });
  try {
    const p = await browser.newPage(),
      data = [],
      motion = [];
    p.on("pageerror", (e) => console.error(e.message));
    await p.exposeFunction("saveMesh", (id, str) => {
      if (typeof id === "number") data[id] = str;
      else
        motion[parseInt(id)] = z
          .gzipSync(Buffer.from(str, "base64"), { level: 9 })
          .toString("base64");
    });
    await p.evaluate((src) => (window.data = src), src);
    await p.addScriptTag({ content: js });
    await p.waitForFunction(() => window.done);
    if (
      data.filter(Boolean).length !== 15 ||
      motion.filter(Boolean).length !== 15
    )
      throw Error("Missing models");
    fs.writeFileSync(
      "public/characters.js",
      "const data=" +
        JSON.stringify(data) +
        ",motion=" +
        JSON.stringify(motion) +
        ";\n",
    );
  } finally {
    await browser.close();
  }
}
bake().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
