import { createServer } from "vite";
import { chromium } from "@playwright/test";
import fs from "node:fs";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5191, strictPort: true },
  plugins: [
    {
      name: "portraits",
      enforce: "pre",
      transform(s, id) {
        if (!id.endsWith("/renderer.ts")) return;
        return s
          .replace(
            "engine.runRenderLoop",
            `
const enemy={8:[.62,.36],9:[.82,.48],10:[.8,.5],11:[.66,.4],12:[.84,.5],13:[.84,.5],14:[1.0,.62]};
window.portrait=async id=>{
  await loadAll()
  game=previewScene()
  game.units=game.units.filter(u=>u.id===id)
  const u=game.units[0];u.x=0;u.lane=2.5;u.attack=-100
  game.paused=true;document.body.classList.add('watching');welcome.hidden=true;bar.style.display="none"
  for(const item of scene.meshes)item.isVisible=false
  scene.clearColor.set(.085,.18,.184,1)
  focus.set(0,id>7&&id<15?enemy[id][0]:id===4?.90:id===15?.93:.85,0)
  camera.position.set(-.42,1.34,4)
  camera.setTarget(focus)
  const size=id>7&&id<15?enemy[id][1]:id===4?.56:id===15?.53:id===5||id===6?.49:.454
  camera.orthoLeft=-size*innerWidth/192;camera.orthoRight=-camera.orthoLeft;camera.orthoTop=size*innerHeight/192;camera.orthoBottom=-camera.orthoTop
}
engine.runRenderLoop`,
          )
          .replace(
            "scene.render();",
            `for(const v of visuals.values()){v.body.rotation.y=.18;v.body.scaling.setAll(.448);v.body.isVisible=true;v.shadow.isVisible=false}
scene.render();`,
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
  const p = await browser.newPage({ viewport: { width: 800, height: 500 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(() => window.portrait !== undefined);
  const dest = process.argv[2] || "public";
  fs.mkdirSync(dest, { recursive: true });
  for (const i of [...Array(16).keys()]) {
    await p.evaluate((id) => window.portrait(id), i);
    await p.waitForTimeout(i === 0 ? 800 : 300);
    await p.screenshot({
      clip: { x: 304, y: 154, width: 192, height: 192 },
      quality: 92,
      path: dest + "/card" + i + ".jpg",
    });
  }
} finally {
  await browser.close();
  await server.close();
}
