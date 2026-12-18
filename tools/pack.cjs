const fs = require("node:fs"),
  z = require("node:zlib");
module.exports = function pack(data, motion) {
  fs.mkdirSync("src/models", { recursive: true });
  data.forEach((text, id) => {
    const mesh = Buffer.from(text, "base64"),
      anim = z.gunzipSync(Buffer.from(motion[id], "base64"));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(mesh.length);
    fs.writeFileSync(
      "src/models/" + id + ".bin",
      z.gzipSync(Buffer.concat([size, mesh, anim]), { level: 9 }),
    );
  });
};
