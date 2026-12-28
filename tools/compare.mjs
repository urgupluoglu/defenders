import { createServer } from "vite";
import { chromium } from "@playwright/test";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5190, strictPort: true },
  plugins: [
    {
      name: "comparison",
      enforce: "pre",
      transform(s, id) {
        if (!id.endsWith("/renderer.ts")) return;
        return s
          .replace(
            "engine.runRenderLoop",
            `
window.cells=()=>tiles.map((v,k)=>{const a=project(v.x,.05,v.z);return {k,match:pick(a.x,a.y)===k,element:document.elementFromPoint(a.x,a.y)?.id}})
window.stage=async()=>{
await loadAll()
game=previewScene()
game.units=game.units.filter(u=>[0,4,5,6,10,14].includes(u.id))
for(const u of game.units){
const [x,l]=({0:[-.5,1],6:[-.5,4],4:[-2.5,1],5:[-2.5,4],10:[.48,1],14:[.48,4]})[u.id]
u.x=x;u.lane=l;u.attack=294;u.target=u.id>=8?-.5:.48;u.targetLane=l;u.hp=u.max
}
preview=true;game.paused=true;welcome.hidden=true;document.body.classList.add('watching');zoom=1.6;focus.set(-1,0,0);fit()
}
engine.runRenderLoop`,
          )
          .replace("if (preview) {\\n", "if (preview && !game.paused) {\\n")
          .replace(
            "if (preview) stagePreview",
            "if (preview&&!game.paused)stagePreview",
          )
          .replace("stagePreview(game);", "if(!game.paused)stagePreview(game);")
          .replace(
            "1 - Math.exp(-engine.getDeltaTime() * 0.042)",
            "game.paused?1:1 - Math.exp(-engine.getDeltaTime() * 0.042)",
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
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(() => window.stage !== undefined);
  await p.click("[data-battle=quick]");
  await p.click("#begin");
  for (const [width, height] of [
    [1024, 768],
    [1200, 760],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(400);
    console.log(
      "cells",
      width,
      await p.evaluate(() =>
        window.cells().filter((c) => !c.match || c.element !== "field"),
      ),
    );
  }
  if (process.argv[3]) await p.screenshot({ path: process.argv[3] });
  await p.click("#pause");
  await p.click("#retry");
  await p.evaluate(() => window.stage());
  await p.waitForTimeout(1400);
  await p.screenshot({ path: process.argv[2] || "comparison.png" });
} finally {
  await browser.close();
  await server.close();
}
