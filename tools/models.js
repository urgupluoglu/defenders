import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { chosen, designs, dress } from "./attila.js";
const loader = new GLTFLoader();
const roles = [
  "Swordsman",
  "Spearman",
  "Clubman",
  "Archer",
  "Sorcerer",
  "Ice Mage",
  "Shieldman",
  "Healer",
  "Goblin",
  "Orc Warrior",
  "Armored Orc",
  "Goblin Archer",
  "Troll Shaman",
  "Troll",
  "Orc Warlord",
];
const names =
  "Knight Knight Barbarian Rogue_Hooded Mage Mage Knight Mage Rogue Barbarian Knight Rogue Mage Barbarian Barbarian".split(
    " ",
  );
const actions = "C S C R M M B M C C C R M C C".split(" ").map(
  (k) =>
    ({
      C: "1H_Melee_Attack_Chop",
      S: "1H_Melee_Attack_Stab",
      R: "2H_Ranged_Shoot",
      M: "Spellcast_Shoot",
      B: "Block_Attack",
    })[k],
);
// ID 15 is Attila. The design viewer builds every candidate from there on.
const candidates = window.heroDesigns ? designs : [designs[chosen]];
for (const { name, base } of candidates) {
  roles.push(name);
  names.push(base);
  actions.push("1H_Melee_Attack_Slice_Diagonal");
}
async function show() {
  for (let [id, role] of roles.entries()) {
    if (window.heroDesigns && id < 15) continue;
    let name = names[id];
    let g = await loader.parseAsync(
      Uint8Array.from(atob(data[name]), (c) => c.charCodeAt(0)).buffer,
      "",
    );
    let s = new T.Scene(),
      c = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100),
      m = g.scene;
    let light = new T.DirectionalLight(0xffefd9, 1.8);
    light.position.set(3, 6, 5);
    s.add(m, light, new T.HemisphereLight(0xffffff, 0xddddee, 2));
    let mix = new T.AnimationMixer(m);
    mix.clipAction(g.animations.find((a) => a.name === "Idle")).play();
    mix.update(0.01);
    function part(geo, col, x, y, z, sx, sy, sz, rot = 0) {
      let a = new T.Mesh(
        geo,
        new T.MeshStandardMaterial({ color: col, flatShading: true }),
      );
      a.position.set(x, y, z);
      a.scale.set(sx, sy, sz);
      a.rotation.z = rot;
      h.add(a);
      return a;
    }
    function ball(...a) {
      return part(new T.SphereGeometry(1, 14, 10), ...a);
    }
    function tip(...a) {
      return part(new T.ConeGeometry(1, 1, 7), ...a);
    }
    let h = m.getObjectByName("head"),
      gob = id === 8 || id === 11,
      orc = [9, 10, 14].includes(id),
      troll = id === 12 || id === 13;
    const iron = 0x323340,
      gold = 0xd99342,
      bone = 0xffe1ae,
      ink = 0x211c28,
      red = 0x992d31,
      glow = troll ? 0x48fff6 : gob ? 0xffcc37 : 0xff7822,
      shade = gob ? 0x456629 : orc ? 0x304834 : 0x245264;
    function ring(col, x, y, z, r, w) {
      return part(new T.TorusGeometry(r, w, 5, 14), col, x, y, z, 1, 1, 1);
    }
    function band(col, y, r, w) {
      return part(
        new T.CylinderGeometry(r * 0.98, r, w, 16),
        col,
        0,
        y,
        0,
        1,
        1,
        0.97,
      );
    }
    function horn(col, points) {
      let vs = [],
        ix = [];
      points.forEach(([x, y, z, r], i) => {
        for (let k = 0; k < 9; k++) {
          let a = (k * Math.PI * 2) / 9;
          vs.push(x + r * Math.cos(a), y, z + r * Math.sin(a));
          let j = i * 9 + k,
            l = i * 9 + ((k + 1) % 9);
          if (i) ix.push(j - 9, j, l, l, l - 9, j - 9);
        }
      });
      let geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(vs, 3));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      let t = part(geo, col, 0, 0, 0, 1, 1, 1);
      t.material.side = T.DoubleSide;
    }
    const node = (n) => m.getObjectByName(n);
    const equip = [
      ["1H_Sword", "Badge_Shield"],
      ["Round_Shield"],
      [],
      ["2H_Crossbow"],
      ["2H_Staff", "Spellbook_open"],
      ["Spellbook"],
      ["Rectangle_Shield", "1H_Sword"],
      ["Spellbook_open"],
      ["Knife", "Knife_Offhand"],
      null,
      ["Spike_Shield", "1H_Sword"],
      null,
      null,
      [],
      ["2H_Axe"],
      ...candidates.map(() => []),
    ][id];
    if (equip)
      for (let side of ["handslotl", "handslotr"])
        for (let a of node(side).children) a.visible = equip.includes(a.name);

    let skin = gob ? 0x83a93f : orc ? 0x59804e : 0x447e92;
    function stick(y, r, len, color) {
      return part(
        new T.CylinderGeometry(r, r, len, 9),
        color,
        0,
        y,
        0,
        1,
        1,
        1,
      );
    }
    if ([1, 2, 5, 7, 13].includes(id)) {
      h = node("handslotr");
      if (id === 1) {
        stick(0.65, 0.05, 2.5, 0x714332);
        stick(1.86, 0.079, 0.17, 0xe3aa54);
        part(
          new T.OctahedronGeometry(),
          0xbadcff,
          0,
          2.11,
          0,
          0.146,
          0.33,
          0.083,
        );
      } else if (id === 2 || id === 13) {
        stick(0.22, 0.072, 0.99, 0x623425);
        stick(0.83, 0.22, 0.59, 0x844b2a);
        for (let y of [0.6, 1.04]) stick(y, 0.245, 0.095, 0x454451);
        for (let i = 0; i < 7; i++)
          ball(
            0xf6bd6d,
            0.219 * Math.cos(i * 0.9),
            0.825,
            0.219 * Math.sin(i * 0.9),
            0.038,
            0.052,
            0.038,
          );
      } else {
        stick(0.3, 0.045, 1.46, 0xd7ac59);
        stick(1, 0.125, 0.11, 0xf6c868);
        if (id === 5) {
          for (let d of [-1, 0, 1])
            part(
              new T.OctahedronGeometry(),
              0x41eeff,
              d * 0.135,
              1.19,
              0,
              0.114,
              d ? 0.21 : 0.38,
              0.12,
              -d * 0.36,
            );
        } else {
          ring(0xffda6f, 0, 1.24, 0, 0.212, 0.04);
          ball(0x61ffbe, 0, 1.24, 0, 0.123, 0.123, 0.123);
        }
      }
      h = node("head");
    }
    if (id === 1)
      for (let i = -2; i <= 2; i++)
        ball(0x1d7fcc, 0, 1.17 - 0.03 * i * i, i * 0.148, 0.085, 0.204, 0.128);
    if (id === 6) {
      node("Rectangle_Shield").scale.set(1.95, 1.58, 1.58);
      node("Rectangle_Shield").rotateZ(0.95);
      for (let d of [-1, 1])
        tip(0xffd671, d * 0.533, 0.704, 0, 0.092, 0.433, 0.135, -d * 0.47);
    }
    if (id === 7) {
      node("Mage_Hat").visible = false;
      ring(0xffdf6c, 0, 1.16, 0, 0.413, 0.036).rotation.x = Math.PI / 2;
    }
    if ([4, 5, 7, 10, 14].includes(id)) {
      let tone = {
        4: 0xd64720,
        5: 0x39bbee,
        7: 0x39ac7e,
        10: 0x303948,
        14: 0x971c2d,
      }[id];
      m.traverse((n) => {
        if (n.isMesh && n.material.map) {
          n.material = n.material.clone();
          n.material.onBeforeCompile = (shader) => {
            shader.uniforms.dye = { value: new T.Color(tone) };
            shader.fragmentShader =
              "uniform vec3 dye;\n" +
              shader.fragmentShader.replace(
                "#include <map_fragment>",
                "#include <map_fragment>\n vec3 q=diffuseColor.rgb; if(q.b>q.g*1.18 && q.b>0.037 && q.b>q.r*.73) diffuseColor.rgb=dye*(0.22+q.b*1.4);",
              );
          };
        }
      });
    }
    if (id >= 8 && id < 15) {
      m.traverse((n) => {
        if (n.name.endsWith("_Head") || /Hat|Hood|Helmet/.test(n.name))
          n.visible = false;
      });
      m.traverse((n) => {
        if (n.isMesh && n.material.map) {
          n.material = n.material.clone();
          n.material.onBeforeCompile = (shader) => {
            shader.uniforms.tint = { value: new T.Color(skin) };
            shader.fragmentShader =
              "uniform vec3 tint;\n" +
              shader.fragmentShader.replace(
                "#include <map_fragment>",
                "#include <map_fragment>\n if(diffuseColor.r>0.53 && diffuseColor.g>0.18 && diffuseColor.g<diffuseColor.r*.8 && diffuseColor.b<diffuseColor.g*.85) diffuseColor.rgb=tint*diffuseColor.r;",
              );
          };
        }
      });
      ball(skin, 0, 0.49, 0, 0.54, 0.51, 0.5);
      ball(skin, 0, 0.19, 0.28, gob ? 0.31 : 0.426, 0.218, 0.268);
      ball(ink, 0, 0.207, 0.536, 0.216, 0.026, 0.018);
      for (let d of [-1, 1]) {
        tip(skin, d * 0.58, 0.53, 0, 0.182, gob ? 0.74 : 0.53, 0.13, -d * 1.1);
        tip(
          shade,
          d * 0.633,
          0.555,
          0.077,
          0.106,
          gob ? 0.46 : 0.31,
          0.055,
          -d * 1.1,
        );
        ring(gold, d * 0.606, 0.383, 0.082, 0.065, 0.016);
        ball(shade, d * 0.19, 0.457, 0.456, 0.167, 0.112, 0.049, d * 0.23);
        ball(ink, d * 0.19, 0.453, 0.482, 0.133, 0.085, 0.043, d * 0.23);
        let eye = ball(
          glow,
          d * 0.19,
          0.45,
          0.506,
          0.084,
          0.055,
          0.029,
          d * 0.23,
        );
        eye.material.emissive.setHex(glow);
        eye.material.emissiveIntensity = 0.58;
        ball(ink, d * 0.19, 0.453, 0.533, 0.015, 0.045, 0.009);
        ball(ink, d * 0.192, 0.55, 0.49, 0.198, 0.056, 0.055, d * 0.35);
        ball(skin, d * 0.295, 0.325, 0.392, 0.136, 0.071, 0.085, d * 0.32);
        horn(bone, [
          [d * 0.207, 0.132, 0.504, 0.059],
          [d * 0.224, 0.212, 0.544, 0.048],
          [d * 0.23, gob ? 0.286 : 0.32, 0.555, 0.028],
          [d * 0.201, gob ? 0.317 : 0.39, 0.554, 0.001],
        ]);
        ball(shade, d * 0.064, 0.326, 0.61, 0.03, 0.021, 0.021);
        if (!gob) {
          horn(troll ? bone : 0xdeb47d, [
            [d * 0.405, 0.77, 0, 0.148],
            [d * 0.561, 0.91, -0.01, 0.115],
            [d * 0.643, 1.08, -0.028, 0.076],
            [d * (troll ? 0.638 : 0.69), troll ? 1.26 : 1.16, 0.01, 0.042],
            [d * (troll ? 0.54 : 0.701), troll ? 1.43 : 1.23, 0.093, 0.001],
          ]);
          ball(gold, d * 0.512, 0.877, 0, 0.15, 0.062, 0.147, d * 0.59);
        }
      }
      ball(skin, 0, 0.36, 0.509, gob ? 0.103 : 0.15, 0.089, 0.115);
      if (gob) {
        band(red, 0.746, 0.511, 0.155);
        band(0x59212a, 0.682, 0.519, 0.03);
        for (let i = -2; i <= 2; i++)
          tip(
            0xb93820,
            0,
            1.03 - i * i * 0.032,
            i * 0.144,
            0.132,
            0.37,
            0.14,
          ).rotation.x = i * 0.29 - 0.32;
        ring(gold, 0.69, 0.443, 0.068, 0.043, 0.012);
      } else if (orc) {
        ball(iron, 0, 0.747, 0, 0.54, 0.355, 0.52);
        band(0x5c6170, 0.727, 0.563, 0.132);
        band(gold, 0.661, 0.571, 0.036);
        for (let j = -2; j <= 2; j++)
          ball(
            gold,
            Math.sin(j * 0.52) * 0.558,
            0.735,
            Math.cos(j * 0.52) * 0.546,
            0.033,
            0.033,
            0.033,
          );
        for (let j = -2; j <= 2; j++)
          tip(
            red,
            0,
            1.13 - j * j * 0.028,
            j * 0.132,
            0.122,
            0.323,
            0.15,
          ).rotation.x = j * 0.26 - 0.33;
        ring(gold, 0, 0.269, 0.622, 0.074, 0.018);
      } else {
        band(iron, 0.755, 0.505, 0.15);
        band(gold, 0.7, 0.53, 0.034);
        for (let j = -2; j <= 2; j++) {
          let x = j * 0.145;
          part(
            new T.OctahedronGeometry(),
            gold,
            x,
            0.823,
            0.518 - x * x,
            0.105,
            j ? 0.173 : 0.254,
            0.074,
          );
          part(
            new T.OctahedronGeometry(),
            j ? 0x237788 : glow,
            x,
            0.823,
            0.551 - x * x,
            0.067,
            j ? 0.113 : 0.177,
            0.063,
          );
        }
        for (let d of [-1, 1])
          for (let i = 0; i < 5; i++)
            ball(
              i == 3 ? gold : 0x20243d,
              d * 0.468,
              0.443 - i * 0.116,
              0.219,
              0.089,
              0.106,
              0.091,
            );
      }
      for (let d of [-1, 1]) {
        h = m.getObjectByName(d == 1 ? "upperarml" : "upperarmr");
        let anchor = h;
        h = new T.Group();
        anchor.add(h);
        h.position.copy(
          anchor.worldToLocal(new T.Vector3(d * 0.437, 1.044, 0)),
        );
        h.quaternion.copy(
          anchor.getWorldQuaternion(new T.Quaternion()).invert(),
        );
        ball(iron, 0, 0, 0, 0.244, 0.185, 0.239);
        ball(gold, 0, -0.055, 0, 0.249, 0.1, 0.246);
        ball(iron, 0, -0.113, 0, 0.235, 0.092, 0.225);
        if (!gob)
          for (let i = -1; i <= 1; i++)
            tip(
              troll ? 0x66ceca : bone,
              0,
              0.181,
              i * 0.122,
              0.059,
              0.197,
              0.059,
            ).rotation.x = i * 0.45;
      }
      h = node("head");
      if (id === 10) {
        band(iron, 0.526, 0.556, 0.135);
        band(iron, 0.25, 0.554, 0.165);
        for (let d of [-1, 1])
          for (let i = 1; i <= 3; i++)
            ball(
              gold,
              d * 0.119 * i,
              0.251,
              0.551 - 0.017 * i * i,
              0.027,
              0.035,
              0.026,
            );
      }
      if (id === 8) {
        band(ink, 0.745, 0.519, 0.145);
        ring(gold, 0, 0.757, 0.505, 0.057, 0.018);
      }
      if (id === 13) {
        for (let a of h.children)
          if (a.geometry?.type === "OctahedronGeometry") a.visible = false;
        band(0x764124, 0.779, 0.52, 0.153);
        for (let j = -2; j <= 2; j++)
          tip(
            bone,
            0.18 * j,
            0.924,
            0.414 - j * j * 0.034,
            0.081,
            0.271,
            0.071,
            -j * 0.21,
          );
      }
      if (id === 14) {
        band(0x8e1726, 0.865, 0.578, 0.309);
        band(gold, 0.755, 0.596, 0.086);
        for (let j = 0; j < 12; j++) {
          let a = (j * Math.PI) / 6,
            x = Math.sin(a) * 0.514,
            z = Math.cos(a) * 0.514;
          tip(gold, x, 1.086, z, 0.146, j % 2 ? 0.365 : 0.652, 0.147);
          part(
            new T.OctahedronGeometry(),
            0xe73419,
            x * 1.127,
            0.918,
            z * 1.127,
            0.083,
            0.145,
            0.081,
          );
        }
        for (let d of [-1, 1]) {
          horn(bone, [
            [d * 0.409, 0.95, 0, 0.16],
            [d * 0.722, 1.105, 0, 0.132],
            [d * 0.806, 1.354, 0, 0.079],
            [d * 0.717, 1.58, 0, 0.001],
          ]);
          ball(0x841e27, d * 0.262, 0.049, 0, 0.396, 0.161, 0.464);
        }
      }
      m.scale.setScalar([0.78, 1.09, 1.13, 0.8, 1.18, 1.28, 1.35][id - 8]);
    }
    m.updateMatrixWorld(true);

    h = node("head");

    // Crown profiles are built on the head joint so they follow the original clips.
    if (id === 5) {
      node("Mage_Hat").visible = false;
      for (let j = 0; j < 9; j++) {
        const a = (j * Math.PI * 2) / 9;
        const gem = part(
          new T.OctahedronGeometry(),
          j % 2 ? 0xa9f9ff : 0x439dfb,
          Math.sin(a) * 0.45,
          1.04,
          Math.cos(a) * 0.45,
          0.185,
          0.39 + 0.12 * Math.cos(3 * a),
          0.16,
        );
        gem.rotation.order = "YXZ";
        gem.rotation.y = a;
        gem.rotation.x = 0.39;
      }
      ring(0xc9faff, 0, 0.887, 0, 0.514, 0.064).rotation.x = Math.PI / 2;
      ball(0x24468d, 0, 0.862, 0, 0.541, 0.205, 0.541);
    }
    if (id === 4) {
      node("Mage_Hat").scale.y *= 1.24;
      ring(0xffad27, 0, 1.31, 0, 0.307, 0.037).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++)
        ball(
          i % 2 ? 0xff8024 : 0xffdf77,
          -0.08 * i,
          1.52 + i * 0.1,
          0,
          0.15 - i * 0.029,
          0.18 - i * 0.03,
          0.14 - i * 0.025,
        );
    }
    if (id === 6) {
      for (let j = -4; j <= 4; j++)
        part(
          new T.BoxGeometry(),
          Math.abs(j) === 4 ? gold : 0x1751aa,
          j * 0.128,
          1.276 - 0.018 * j * j,
          0,
          0.124,
          0.43,
          0.172,
          -0.15 * j,
        );
      for (let d of [-1, 1])
        part(
          new T.BoxGeometry(),
          gold,
          d * 0.514,
          0.68,
          0,
          0.126,
          0.52,
          0.309,
          -d * 0.19,
        );
    }
    if (id === 1)
      for (let d of [-1, 1])
        part(
          new T.OctahedronGeometry(),
          0x76ceff,
          d * 0.48,
          0.86,
          0.04,
          0.124,
          0.33,
          0.15,
          -d * 0.54,
        );
    if (id === 2)
      for (let d of [-1, 1])
        tip(0xffe6be, d * 0.53, 0.815, -0.05, 0.156, 0.52, 0.144, -d * 0.95);
    if (id === 3)
      for (let j = 0; j < 3; j++)
        part(
          new T.OctahedronGeometry(),
          j === 1 ? 0xffbe37 : 0xffe4ad,
          -0.43,
          0.98 + j * 0.09,
          -0.22,
          0.075,
          0.29,
          0.085,
          0.65,
        );
    if (id === 7)
      for (let j = 0; j < 5; j++)
        part(
          new T.OctahedronGeometry(),
          0x74ffce,
          0.41 * Math.cos(j * 1.257),
          1.18,
          0.41 * Math.sin(j * 1.257),
          0.066,
          0.136,
          0.066,
        );
    if (id === 0)
      for (let i = 0; i < 6; i++)
        ball(
          0xdf2933,
          0,
          1.44 - 0.024 * i * i,
          -0.135 * i,
          0.114,
          0.149,
          0.134,
        );
    if (id === 10 || id === 14)
      for (let d of [-1, 1]) {
        const x = d * 0.52;
        ball(iron, x, 0.55, 0, 0.14, 0.205, 0.197);
        tip(
          id === 10 ? 0xb5c6cf : bone,
          x * 1.21,
          0.68,
          -0.08,
          0.126,
          id === 14 ? 0.74 : 0.48,
          0.126,
          -d * 1.04,
        );
        ball(gold, x * 1.18, 0.56, 0.11, 0.056, 0.059, 0.058);
      }
    if (id < 8) {
      let trim = [
        0xcb2737, 0x307de5, 0xa7471f, 0x15975a, 0xff6222, 0x59e8ff, 0x163984,
        0x2da385,
      ][id];
      if (id === 0) {
        for (let i = -3; i <= 3; i++)
          ball(trim, 0, 1.26 - 0.034 * i * i, i * 0.127, 0.095, 0.173, 0.123);
        for (let d of [-1, 1])
          for (let i = 0; i < 3; i++)
            ball(
              gold,
              d * (0.29 + i * 0.083),
              0.688,
              0.496 - i * 0.082,
              0.033,
              0.036,
              0.034,
            );
      }
      if (id === 3) {
        for (let j = 0; j < 3; j++)
          part(
            new T.OctahedronGeometry(),
            j === 1 ? 0xffbe47 : 0xf9e4b7,
            -0.394,
            0.83 + j * 0.063,
            0.25,
            0.079,
            0.257,
            0.055,
            0.38 + j * 0.11,
          );
      }
      if (id === 4 || id === 5) {
        for (let j = 0; j < 10; j++) {
          let v = (j * Math.PI) / 5;
          part(
            new T.OctahedronGeometry(),
            id === 4 ? 0xffd675 : 0xe6fcff,
            Math.sin(v) * 0.52,
            0.88,
            Math.cos(v) * 0.52,
            0.068,
            0.136,
            0.068,
          );
        }
      }
      if (id === 7) {
        band(gold, 0.745, 0.513, 0.074);
        part(
          new T.OctahedronGeometry(),
          0x25ffbd,
          0,
          0.74,
          0.528,
          0.081,
          0.128,
          0.051,
        );
      }
      for (let d of [-1, 1]) {
        let a = node(d === 1 ? "upperarml" : "upperarmr");
        h = new T.Group();
        a.add(h);
        h.position.copy(a.worldToLocal(new T.Vector3(d * 0.421, 1.055, 0)));
        h.quaternion.copy(a.getWorldQuaternion(new T.Quaternion()).invert());
        let r = id === 6 ? 0.293 : id === 2 ? 0.247 : 0.207;
        ball(0x563925, 0, -0.055, 0, r, 0.122, r);
        ball(gold, 0, -0.012, 0, r + 0.01, 0.106, r + 0.01);
        ball(trim, 0, 0.046, 0, r, 0.117, r);
        for (let j = -1; j <= 1; j++)
          ball(0xffdf8f, d * r * 0.84, 0.027, 0.085 * j, 0.032, 0.031, 0.034);
        if (id === 6 || id === 2) tip(bone, 0, 0.188, 0, 0.067, 0.233, 0.067);
      }
    }

    if (id >= 15)
      dress(designs.indexOf(candidates[id - 15]), {
        m,
        node,
        part,
        ball,
        tip,
        ring,
        band,
        use: (target) => (h = target),
      });

    m.updateMatrixWorld(true);
    let buf = new ArrayBuffer(3000000),
      dv = new DataView(buf),
      ptr = 0;
    let put = (x) => dv.setInt16((ptr += 2) - 2, x, true);
    let meshes = [];
    m.traverseVisible((n) => {
      if (n.isMesh) {
        let geo = n.geometry,
          tex = n.material.map,
          im;
        if (tex) {
          let ca = document.createElement("canvas"),
            ct = ca.getContext("2d");
          ca.width = tex.image.width;
          ca.height = tex.image.height;
          ct.drawImage(tex.image, 0, 0);
          im = ct.getImageData(0, 0, ca.width, ca.height);
        }
        let shader = { uniforms: {}, fragmentShader: "" };
        n.material.onBeforeCompile(shader);
        let mesh = { n, geo, im, shader, vertices: [] };
        meshes.push(mesh);
        for (let i = 0; i < geo.attributes.position.count; i++)
          mesh.vertices.push(
            n.getVertexPosition(i, new T.Vector3()).applyMatrix4(n.matrixWorld),
          );
      }
    });
    mix.setTime(
      mix.clipAction(g.animations.find((a) => a.name === "Idle")).getClip()
        .duration * 0.5,
    );
    m.updateMatrixWorld(true);
    let N = meshes.reduce((s, x) => s + x.vertices.length, 0);
    put(N);
    for (let { n, geo, im, shader, vertices } of meshes) {
      for (let [i, v] of vertices.entries()) {
        let w = n
          .getVertexPosition(i, new T.Vector3())
          .applyMatrix4(n.matrixWorld);
        for (let u of [v, w])
          for (let f of u.toArray()) put(Math.round(f * 5000));
        let col = n.material.color.clone();
        if (im) {
          let uv = geo.attributes.uv,
            j =
              4 *
              (Math.floor(uv.getY(i) * im.height) * im.width +
                Math.floor(uv.getX(i) * im.width));
          col.setRGB(
            ...Array.from(im.data.subarray(j, j + 3), (x) => x / 255),
            T.SRGBColorSpace,
          );
          let { r, g, b } = col,
            { tint, dye } = shader.uniforms;
          if (tint && r > 0.53 && g > 0.18 && g < r * 0.8 && b < g * 0.85)
            col.copy(tint.value).multiplyScalar(r);
          if (dye && b > g * 1.18 && b > 0.037 && b > r * 0.73)
            col.copy(dye.value).multiplyScalar(0.22 + b * 1.4);
        }
        if (im) n.userData.paint?.(col, n.name);
        col.convertLinearToSRGB();
        for (let f of col.toArray()) dv.setUint8(ptr++, Math.min(255, f * 255));
      }
    }
    let base = 0;
    for (let { geo, vertices } of meshes) {
      for (let i of geo.index?.array || vertices.keys()) put(i + base);
      base += vertices.length;
    }
    let str = "";
    for (let i = 0; i < ptr; i += 32000)
      str += String.fromCharCode(
        ...new Uint8Array(buf, i, Math.min(ptr - i, 32000)),
      );
    await window.saveMesh(id, btoa(str));
    let bones = [],
      indices = [],
      weights = [];
    function idx(o) {
      if (!bones.includes(o)) bones.push(o);
      return bones.indexOf(o);
    }
    for (let { n, vertices, geo } of meshes) {
      let parent = n;
      while (parent.parent && !parent.isBone) parent = parent.parent;
      for (let i = 0; i < vertices.length; i++) {
        if (n.isSkinnedMesh) {
          for (let j = 0; j < 4; j++) {
            let w = geo.attributes.skinWeight.getComponent(i, j);
            indices.push(
              w
                ? idx(
                    n.skeleton.bones[
                      geo.attributes.skinIndex.getComponent(i, j)
                    ],
                  )
                : 0,
            );
            weights.push(Math.round(255 * w));
          }
        } else {
          indices.push(idx(parent), 0, 0, 0);
          weights.push(255, 0, 0, 0);
        }
      }
    }
    let inverse = bones.map((b) => b.matrixWorld.clone().invert()),
      mat = [];
    for (let [cn, count] of [
      ["Idle", 32],
      [actions[id], 24],
      ["Death_A", 24],
      ["Walking_A", 24],
      ["Hit_A", 12],
      ["Cheer", 28],
      ["Spellcast_Raise", 21],
      ...(id >= 15 ? [["Running_A", 24]] : []),
    ]) {
      let clip = g.animations.find((a) => a.name === cn);
      mix.stopAllAction();
      mix.clipAction(clip).reset().play();
      for (let i = 0; i < count; i++) {
        mix.setTime((clip.duration * i) / (count - 0.999));
        m.updateMatrixWorld(true);
        bones.forEach((b, j) => {
          let a = b.matrixWorld.clone().multiply(inverse[j]).elements;
          for (let k of [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14])
            mat.push(Math.round(a[k] * 4096));
        });
      }
    }
    let raw = new Uint8Array([
      bones.length,
      0,
      ...indices,
      ...weights,
      ...new Uint8Array(new Int16Array(mat).buffer),
    ]);
    let ss = "";
    for (let i = 0; i < raw.length; i += 16000)
      ss += String.fromCharCode(...raw.slice(i, i + 16000));
    await window.saveMesh(id + "anim", btoa(ss));
  }
  window.done = true;
}
show();
