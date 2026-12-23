import * as T from "three";

// Candidate designs for the hero. Each keeps the shared KayKit skeleton, so the
// existing clips and the game's skinning shader work without changes.
export const designs = [
  { name: "Steppe Khan", base: "Barbarian" },
  { name: "Wolf King", base: "Barbarian" },
  { name: "Scourge", base: "Knight" },
];

// The Wolf King is the version in the game.
export const chosen = 1;

const cream = [0xffe4b9, 0xf6d5a6, 0xe6c091],
  gold = 0xe0a63f,
  iron = 0x2e2c35,
  steel = 0x5b606d,
  hair = 0x2a1c1a,
  leather = 0x4a2f25,
  wine = 0x7a2430;
const up = new T.Vector3(0, 1, 0);

// Replace the stock palettes. Skin tones and eyes stay as they are.
function repaint(design) {
  const hsl = {};
  return (c, mesh) => {
    c.getHSL(hsl, T.SRGBColorSpace);
    const { h, s, l } = hsl;
    const head = mesh.endsWith("_Head");
    if (head) {
      // Hair and beard: white, blond and grey-brown become near black.
      const skin = h > 0.03 && h < 0.09 && s > 0.6 && l > 0.7;
      if (!skin && l > 0.3) c.set(hair).multiplyScalar(0.7 + l * 0.7);
      return;
    }
    if (h > 0.5 && h < 0.66 && s > 0.17 && l > 0.2)
      c.set(design === 1 ? 0x4b4652 : leather).multiplyScalar(0.6 + l);
    else if ((h > 0.93 || h < 0.012) && s > 0.4)
      c.set(wine).multiplyScalar(0.6 + l);
    else if (s < 0.17 && l > 0.3)
      c.set(design === 1 ? 0x4a3a34 : iron).multiplyScalar(0.6 + l);
  };
}

export function dress(design, { m, node, use, part, ball, tip, ring, band }) {
  // World-aligned anchor that follows a bone.
  function on(name, x, y, z) {
    const bone = node(name),
      g = new T.Group();
    bone.add(g);
    g.position.copy(bone.worldToLocal(new T.Vector3(x, y, z)));
    g.quaternion.copy(bone.getWorldQuaternion(new T.Quaternion()).invert());
    use(g);
    return g;
  }
  function spike(col, x, y, z, dx, dy, dz, len, w, flat = 0.7) {
    const d = new T.Vector3(dx, dy, dz).normalize();
    const a = tip(
      col,
      x + (d.x * len) / 2,
      y + (d.y * len) / 2,
      z + (d.z * len) / 2,
      w,
      len,
      w * flat,
    );
    a.quaternion.setFromUnitVectors(up, d);
    return a;
  }
  // A ring of overlapping fur tufts.
  function fur(y, rx, rz, n, len, drop, from = 0, to = Math.PI * 2, w = 0.15) {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n;
      const s = Math.sin(a),
        c = Math.cos(a);
      spike(
        cream[(i * 7 + Math.round(y * 10) + 30) % 3],
        s * rx,
        y,
        c * rz,
        s,
        -drop,
        c,
        len * (0.88 + 0.2 * ((i * 5) % 3) * 0.5),
        w,
        0.62,
      );
    }
  }
  function cape(width, length, lining) {
    on("chest", 0, 1.06, 0);
    const at = (u, t) => [
      u * (0.34 + width * t),
      0.02 - length * t,
      -0.27 - 0.23 * t + 0.13 * u * u,
    ];
    const vs = [],
      ix = [];
    for (let j = 0; j <= 5; j++)
      for (let i = 0; i <= 8; i++) vs.push(...at(i / 4 - 1, j / 5));
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 8; i++) {
        const k = j * 9 + i;
        ix.push(k, k + 1, k + 10, k, k + 10, k + 9);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
    geo.setIndex(ix);
    part(geo, lining, 0, 0, 0, 1, 1, 1);
    // Fur side sits just behind the lining.
    part(geo, cream[1], 0, 0, -0.045, 1.03, 1, 1);
    for (let j = 1; j <= 8; j++)
      for (let i = 0; i < 9; i++) {
        const u = (i + (j % 2 ? 0.25 : 0.75)) / 4.5 - 1;
        const [x, y, z] = at(Math.max(-1, Math.min(1, u)), j / 8 - 0.1);
        spike(
          cream[(i * 2 + j) % 3],
          x,
          y,
          z - 0.03,
          u * 0.16,
          -1,
          -0.12,
          j === 8 ? 0.25 : 0.21,
          0.125,
          0.62,
        );
      }
  }
  function sabre(length, tilt) {
    use(node("handslotr"));
    const spine = [],
      edge = [];
    for (let i = 0; i <= 12; i++) {
      const s = i / 12,
        bend = 0.33 * s * s,
        // Widens before the point, like a steppe sabre.
        w = 0.068 + 0.045 * Math.sin(Math.max(0, s - 0.45) * 5.7);
      spine.push(new T.Vector2(-bend - (i < 12 ? w : 0), 0.17 + length * s));
      edge.push(new T.Vector2(-bend + (i < 12 ? w : 0), 0.17 + length * s));
    }
    const geo = new T.ExtrudeGeometry(
      new T.Shape([...edge, ...spine.slice(0, -1).reverse()]),
      { depth: 0.035, bevelEnabled: false },
    );
    geo.translate(0, 0, -0.0175);
    const blade = part(geo, 0xdfe7ee, 0, 0, 0, 1, 1, 1);
    blade.rotation.y = tilt;
    part(
      new T.CylinderGeometry(0.042, 0.042, 0.36, 8),
      leather,
      0,
      0,
      0,
      1,
      1,
      1,
    );
    const guard = part(
      new T.BoxGeometry(0.36, 0.06, 0.09),
      gold,
      0,
      0.17,
      0,
      1,
      1,
      1,
    );
    guard.rotation.y = tilt;
    ball(gold, 0, -0.2, 0, 0.075, 0.065, 0.075);
  }
  function lamellar(rows, trim) {
    on("chest", 0, 0.93, 0);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 14; i++) {
        const a = ((i + (j % 2) * 0.5) * Math.PI) / 7,
          x = Math.sin(a) * (0.385 + j * 0.012),
          z = Math.cos(a) * (0.315 + j * 0.012);
        const p = part(
          new T.BoxGeometry(0.17, 0.15, 0.045),
          j === rows - 1 ? trim : (i + j) % 2 ? iron : 0x454752,
          x,
          -j * 0.115,
          z,
          1,
          1,
          1,
        );
        p.rotation.order = "YXZ";
        p.rotation.y = a;
        p.rotation.x = -0.18;
      }
  }
  function moustache(length) {
    use(node("head"));
    for (const d of [-1, 1]) {
      spike(hair, d * 0.02, 0.275, 0.5, d * 0.9, -0.16, 0.1, 0.2, 0.062);
      spike(hair, d * 0.17, 0.27, 0.505, d * 0.22, -1, 0.05, length, 0.055);
      ball(
        gold,
        d * (0.17 + length * 0.17),
        0.27 - length * 0.8,
        0.52,
        0.037,
        0.03,
        0.037,
      );
    }
  }
  function beard(length) {
    use(node("head"));
    for (let i = -2; i <= 2; i++)
      spike(
        hair,
        i * 0.085,
        0.12,
        0.41 - 0.022 * i * i,
        i * -0.04,
        -1,
        0.24,
        length - 0.07 * Math.abs(i),
        0.085,
      );
  }
  function shoulders(metal) {
    for (const d of [-1, 1]) {
      on(d === 1 ? "upperarml" : "upperarmr", d * 0.43, 1.05, 0);
      ball(metal ? iron : leather, 0, -0.03, 0, 0.245, 0.17, 0.24);
      ball(gold, 0, -0.085, 0, 0.25, 0.075, 0.247);
      if (metal)
        for (let i = -1; i <= 1; i++)
          ball(gold, d * 0.21, 0.02, i * 0.11, 0.034, 0.034, 0.034);
    }
  }
  function belt(col) {
    on("spine", 0, 0.6, 0);
    band(col, -0.05, 0.4, 0.13);
    ball(gold, 0, -0.05, 0.4, 0.1, 0.09, 0.04);
    ball(wine, 0, -0.05, 0.43, 0.05, 0.045, 0.03);
  }

  m.traverse((n) => {
    if (/Cape|Hat|Helmet/.test(n.name)) n.visible = false;
    if (n.isMesh) n.userData.paint = repaint(design);
  });

  if (design === 0) {
    // Steppe Khan: pointed ribbed helmet with a fur brim and horsehair plume.
    sabre(1.2, 0);
    shoulders(true);
    lamellar(4, gold);
    belt(wine);
    cape(0.27, 0.8, wine);
    on("chest", 0, 1.1, -0.03);
    fur(0.03, 0.33, 0.27, 17, 0.27, 0.45);
    fur(-0.03, 0.4, 0.31, 19, 0.24, 0.95);
    moustache(0.32);
    beard(0.24);
    use(node("head"));
    const dome = [
      [0.55, 0.62],
      [0.545, 0.78],
      [0.46, 0.97],
      [0.3, 1.14],
      [0.13, 1.28],
      [0.055, 1.42],
      [0.001, 1.46],
    ].map(([x, y]) => new T.Vector2(x, y));
    part(new T.LatheGeometry(dome, 16), steel, 0, 0, 0, 1, 1, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      for (let j = 1; j < 4; j++) {
        const p = dome[j],
          q = dome[j + 1],
          r = (p.x + q.x) / 2 + 0.006;
        const rib = part(
          new T.BoxGeometry(0.075, p.distanceTo(q) * 1.08, 0.04),
          gold,
          Math.sin(a) * r,
          (p.y + q.y) / 2,
          Math.cos(a) * r,
          1,
          1,
          1,
        );
        rib.rotation.order = "YXZ";
        rib.rotation.y = a;
        rib.rotation.x = -Math.atan2(p.x - q.x, q.y - p.y);
      }
    }
    band(gold, 0.76, 0.565, 0.07);
    ring(cream[1], 0, 0.67, 0, 0.53, 0.085).rotation.x = Math.PI / 2;
    fur(0.7, 0.53, 0.51, 24, 0.15, 0.35, 0, Math.PI * 2, 0.13);
    ball(gold, 0, 1.43, 0, 0.085, 0.065, 0.085);
    for (let i = 0; i < 9; i++) {
      const s = (i % 3) - 1;
      spike(
        i % 2 ? hair : 0x4a2620,
        s * 0.03,
        1.46 - 0.02 * i,
        -0.03 * i,
        s * 0.25,
        i < 3 ? 0.65 : -0.35 - i * 0.05,
        -1,
        0.36 + i * 0.022,
        0.085,
      );
    }
    for (const d of [-1, 1]) {
      ball(cream[1], d * 0.505, 0.43, 0, 0.085, 0.3, 0.215, d * 0.1);
      ball(leather, d * 0.545, 0.45, 0, 0.075, 0.25, 0.17, d * 0.1);
      ball(gold, d * 0.615, 0.45, 0, 0.022, 0.045, 0.045);
    }
    ball(leather, 0, 0.48, -0.17, 0.52, 0.42, 0.4);
    for (let i = -3; i <= 3; i++)
      spike(
        cream[(i + 3) % 3],
        Math.sin(i * 0.36) * 0.43,
        0.24,
        -0.17 - Math.cos(i * 0.36) * 0.33,
        Math.sin(i * 0.36) * 0.5,
        -1,
        -0.45,
        0.24,
        0.14,
      );
  }

  if (design === 1) {
    // Wolf King: a cream wolf's head worn as a hood, its jaws over his brow.
    sabre(1.2, 0);
    shoulders(false);
    lamellar(3, 0x6a4a35);
    belt(leather);
    cape(0.31, 0.86, 0xa98c66);
    on("chest", 0, 1.1, -0.03);
    fur(0.05, 0.33, 0.27, 17, 0.3, 0.4);
    fur(-0.03, 0.42, 0.32, 21, 0.3, 0.85);
    moustache(0.36);
    beard(0.32);
    use(node("head"));
    ball(cream[0], 0, 0.8, -0.05, 0.575, 0.39, 0.56);
    ball(cream[1], 0, 0.55, -0.16, 0.575, 0.46, 0.47);
    // Snout, nose, brows and upper teeth
    ball(cream[0], 0, 0.93, 0.47, 0.235, 0.155, 0.3);
    ball(cream[2], 0, 0.99, 0.5, 0.125, 0.115, 0.29);
    ball(0x1d181d, 0, 0.985, 0.765, 0.085, 0.065, 0.055);
    for (const d of [-1, 1]) {
      const eye = ball(
        0xffb52e,
        d * 0.225,
        0.99,
        0.405,
        0.075,
        0.043,
        0.05,
        d * 0.4,
      );
      eye.rotation.y = d * 0.35;
      ball(0x1d181d, d * 0.225, 0.992, 0.45, 0.022, 0.035, 0.022);
      const brow = ball(
        cream[2],
        d * 0.23,
        1.05,
        0.35,
        0.15,
        0.06,
        0.12,
        d * 0.42,
      );
      brow.rotation.y = d * 0.3;
      spike(0xfffbef, d * 0.15, 0.86, 0.63, 0, -1, 0.1, 0.19, 0.042);
      spike(0xfffbef, d * 0.2, 0.86, 0.48, 0, -1, 0.05, 0.13, 0.036);
      spike(cream[1], d * 0.33, 1.02, -0.02, d * 0.35, 1, 0, 0.45, 0.21, 0.85);
      spike(
        0x8a5f4c,
        d * 0.335,
        1.05,
        0.095,
        d * 0.35,
        1,
        0.02,
        0.33,
        0.13,
        0.8,
      );
      // Pelt falling past the cheeks
      for (let i = 0; i < 4; i++)
        spike(
          cream[i % 3],
          d * 0.5,
          0.72 - i * 0.15,
          0.17 - i * 0.05,
          d * 0.25,
          -1,
          0.12,
          0.3,
          0.12,
        );
      for (let i = 0; i < 3; i++)
        spike(
          cream[(i + 1) % 3],
          d * 0.53,
          0.9 - i * 0.12,
          -0.12,
          d,
          -0.3,
          -0.4,
          0.24,
          0.12,
        );
    }
    // Mane: overlapping rows from the crown to the nape
    for (let j = 0; j < 6; j++)
      for (let i = -3; i <= 3; i++) {
        const a = (i + (j % 2) * 0.5) * 0.33,
          tall = 0.98 - j * 0.155,
          r = [0.4, 0.51, 0.56, 0.56, 0.52, 0.42][j];
        spike(
          cream[(i + j + 6) % 3],
          Math.sin(a) * r,
          tall,
          -0.08 - Math.cos(a) * r * 0.86,
          Math.sin(a) * 0.5,
          -0.9,
          -Math.cos(a) * 0.55,
          0.27,
          0.15,
        );
      }
  }

  if (design === 2) {
    // Scourge: bareheaded conqueror with a gold circlet, topknot and war banner.
    sabre(1.28, 0);
    shoulders(true);
    lamellar(4, gold);
    belt(wine);
    cape(0.36, 0.9, wine);
    on("chest", 0, 1.1, -0.03);
    fur(0.06, 0.33, 0.27, 17, 0.34, 0.3);
    fur(-0.02, 0.44, 0.33, 21, 0.32, 0.8);
    // Horsetail standard on his back
    const banner = on("chest", -0.36, 1.0, -0.46);
    banner.scale.setScalar(1.32);
    const pole = part(
      new T.CylinderGeometry(0.032, 0.032, 1.75, 8),
      0x6b432c,
      0,
      0.62,
      0,
      1,
      1,
      1,
    );
    pole.rotation.z = 0.08;
    ring(gold, -0.13, 1.62, 0, 0.13, 0.03);
    spike(gold, -0.13, 1.72, 0, 0, 1, 0, 0.24, 0.055);
    part(new T.BoxGeometry(0.44, 0.045, 0.05), gold, -0.11, 1.42, 0, 1, 1, 1);
    for (const d of [-1, 0, 1])
      for (let i = 0; i < 2; i++)
        spike(
          d ? hair : wine,
          -0.11 + d * 0.18,
          1.42 - i * 0.12,
          -0.01 * i,
          d * 0.12,
          -1,
          -0.12,
          0.42,
          0.075,
        );
    moustache(0.4);
    beard(0.36);
    use(node("head"));
    ball(hair, 0, 0.68, -0.05, 0.565, 0.45, 0.535);
    ball(hair, 0, 0.42, -0.17, 0.53, 0.42, 0.42);
    band(gold, 0.76, 0.583, 0.11);
    band(0xffd477, 0.815, 0.587, 0.025);
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.36;
      spike(
        gold,
        Math.sin(a) * 0.565,
        0.79,
        Math.cos(a) * 0.55,
        0,
        1,
        0,
        j ? 0.2 - Math.abs(j) * 0.025 : 0.34,
        0.085,
        0.45,
      );
    }
    part(new T.OctahedronGeometry(), 0xc8202f, 0, 0.78, 0.59, 0.07, 0.1, 0.045);
    ball(hair, 0, 1.15, -0.17, 0.15, 0.15, 0.15);
    ball(gold, 0, 1.24, -0.19, 0.105, 0.055, 0.105);
    for (let i = 0; i < 6; i++)
      spike(
        i % 2 ? hair : 0x4a2620,
        ((i % 3) - 1) * 0.045,
        1.29 - i * 0.02,
        -0.2,
        ((i % 3) - 1) * 0.2,
        0.55 - i * 0.24,
        -1,
        0.44,
        0.085,
      );
    for (const d of [-1, 1]) {
      for (let i = 0; i < 6; i++)
        ball(
          i === 4 ? gold : i % 2 ? hair : 0x3d2822,
          d * (0.5 - i * 0.006),
          0.5 - i * 0.115,
          0.2 + i * 0.022,
          0.08,
          0.085,
          0.08,
        );
      spike(hair, d * 0.465, -0.15, 0.32, 0, -1, 0, 0.16, 0.06);
      ring(gold, d * 0.545, 0.3, 0.02, 0.06, 0.016).rotation.y = 1.3;
    }
  }
}
