import { defineConfig } from "vite";
import worker from "./public/_worker.js";
import { mkdir, writeFile, readdir, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";

// Keep development reports off the public site and outside Vite's served files.
const dir =
  process.env.DEFENDERS_TEST_DIR || join(homedir(), ".defenders", "preview");
const REPORTS = {
  async put(key, value, { expirationTtl }) {
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const now = Date.now();
    for (const f of await readdir(dir)) {
      const match = /^(\d+)-(feedback|stats)-[0-9a-f-]+\.json$/.exec(f);
      if (match && Number(match[1]) <= now)
        await unlink(join(dir, f)).catch(() => {});
    }
    await writeFile(
      join(dir, now + expirationTtl * 1000 + "-" + key + ".json"),
      value,
      { mode: 0o600, flag: "wx" },
    );
  },
};
function localReports(server) {
  server.middlewares.use(async (req, res, next) => {
    if (req.url !== "/report") return next();
    try {
      const headers = new Headers();
      for (const key of ["origin", "content-type", "content-length"])
        if (req.headers[key]) headers.set(key, req.headers[key]);
      const request = new Request("http://" + req.headers.host + "/report", {
        method: req.method,
        headers,
        body: req.method === "POST" ? Readable.toWeb(req) : undefined,
        duplex: "half",
      });
      const result = await worker.fetch(request, { REPORTS });
      res.writeHead(result.status, {
        "Cache-Control": "no-store",
        "X-Report-Store": "local",
      });
      res.end();
    } catch {
      res.writeHead(500);
      res.end();
    }
  });
}
export default defineConfig({
  plugins: [
    {
      name: "preview-reports",
      configureServer: localReports,
      configurePreviewServer: localReports,
    },
  ],
});
