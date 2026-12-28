import {
  might,
  TICKS_PER_SECOND as Hz,
  hero,
  isEnemy,
  UnitId,
  weakness,
} from "./config";
import { attackFrame, recovery, walkFrame, trajectory } from "./motion";
import { starts } from "./config";
import { graphicsMode } from "./graphics";
import { bindPointer } from "./input";
import { paintBattle } from "./effects";

import * as B from "./engine";
import { templates, loadAll, loadModel } from "./models";
import { terrain, waveIntel, names, saveBest } from "./encounters";
import { upgrade as growth, upgradeCost } from "./config";
import type { Encounter } from "./encounters";
import { mountReport, verdict } from "./reportView";
import { beats, challengeURL } from "./challenge";
import { rival } from "./rival";
import {
  auraOf,
  brag,
  dailyOf,
  dateOf,
  guideOf,
  medalOf,
  medals,
  saveDaily,
  titleOf,
  today,
} from "./daily";
import type { controls } from "./boot";
import { roles, stats, sideRange, powers, traits, how } from "./config";
import { battle } from "./battle";
import { previewOver, previewScene, stagePreview } from "./preview";
import { createAudio } from "./audio";
import type { Difficulty, Unit } from "./types";
export async function run(
  ui: ReturnType<typeof controls>,
  report: (data: object) => Promise<Response>,
) {
  const {
    field,
    bar,
    threat,
    bossPanel,
    bossName,
    bossHealth,
    clearProgress,
    undo,
    gold,
    phase,
    timer,
    wave,
    call,
    soundSwitch,
    pause,
    cards,
    label,
    msg,
    ability,
    sell,
    minus,
    plus,
    reset,
    hint,
    shade,
    result,
    summary,
    resume,
    retry,
    load,
    lesson,
    lessonText,
    skipGuide,
    welcome,
    difficulty,
    tutorial,
    less,
    audioOn,
    consent,
    begin,
    watch,
    exitPreview,
  } = ui;
  const sound = createAudio(),
    audioStart = () => sound.set(audioOn.checked);
  audioOn.onchange = audioStart;
  const V = B.Vector3,
    engine = new B.Engine(field, true, { preserveDrawingBuffer: false }),
    scene = new B.Scene(engine);
  scene.useRightHandedSystem = true;
  const camera = new B.FreeCamera("camera", new V(0, 20, 20), scene);
  camera.mode = B.Camera.ORTHOGRAPHIC_CAMERA;
  const light = new B.HemisphericLight("light", new V(-0.38, 1, 0.42), scene);
  light.intensity = 1.09;
  light.diffuse = new B.Color3(1, 0.964, 0.898);
  light.groundColor = new B.Color3(0.39, 0.423, 0.573);
  const matte = new B.StandardMaterial("paint", scene);
  matte.specularColor = B.Color3.Black();
  matte.backFaceCulling = false;
  let seed = 34812,
    rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let P: number[] = [],
    C: number[] = [],
    I: number[] = [],
    N: number[] = [];
  function mesh(
    name: string,
    p: number[],
    c: number[],
    i: number[],
    n?: number[],
  ) {
    let obj = new B.Mesh(name, scene),
      v = new B.VertexData();
    v.positions = p;
    v.indices = i;
    v.colors = c;
    if (!n) {
      n = [];
      B.VertexData.ComputeNormals(p, i, n, { useRightHandedSystem: true });
    }
    v.normals = n;
    v.applyToMesh(obj);
    obj.material = matte;
    obj.isPickable = false;
    return obj;
  }
  function face(col: number, ...vs: B.Vector3[]) {
    let off = P.length / 3,
      normal = V.Cross(
        vs[1].subtract(vs[0]),
        vs[2].subtract(vs[0]),
      ).normalize();
    if (normal.y < 0) normal.scaleInPlace(-1);
    for (let v of vs) {
      P.push(v.x, v.y, v.z);
      C.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, 1);
      N.push(normal.x, normal.y, normal.z);
    }
    for (let j = 2; j < vs.length; j++) I.push(off, off + j - 1, off + j);
  }
  function solid(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    d: number,
    col: number,
    k = 4,
    t = 1,
    a = 0,
  ) {
    let u: B.Vector3[] = [],
      l: B.Vector3[] = [];
    for (let j = 0; j < k; j++) {
      let ang = ((j + 0.5) * Math.PI * 2) / k,
        dx = Math.sin(ang) * r * (k === 4 ? 0.7071 : 0.5),
        dz = Math.cos(ang) * d * (k === 4 ? 0.7071 : 0.5),
        X = dx * Math.cos(a) - dz * Math.sin(a),
        Z = dz * Math.cos(a) + dx * Math.sin(a);
      l.push(new V(x + X, y, z + Z));
      u.push(new V(x + t * X, y + h, z + t * Z));
    }
    for (let j = 0; j < k; j++) {
      let m = (j + 1) % k;
      face(col, l[j], l[m], u[m], u[j]);
    }
    face(col, ...u);
  }
  function disk(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    c: number,
  ) {
    solid(x, y, z, w, 0.002, d, c, 14);
  }
  function pine(x: number, z: number, s: number) {
    if (x < -6.2 && x > -10 && Math.abs(z) < 5.4) s *= 0.24;
    if (z < -3 && z > -5.7 && x > -5.4 && x < -2.2) s *= 0.19;
    if (z > 3 && z < 6 && x > -6 && x < 5) s *= 0.63;
    disk(x + 0.05, -0.055, z - 0.06, s * 0.89, s * 0.67, 0x446440);
    solid(x, -0.06, z, 0.18 * s, 0.7 * s, 0.18 * s, 0x825339, 6);
    let co =
      rand() < 0.5
        ? [0x215949, 0x30765a, 0x579451]
        : [0x285843, 0x43894f, 0x77a34c];
    for (let j = 0; j < 3; j++) {
      let w = s * (0.97 - 0.185 * j);
      solid(
        x,
        (0.24 + j * 0.32) * s,
        z,
        w,
        0.8 * s,
        w,
        co[j],
        8,
        0.025,
        j * 0.45,
      );
    }
  }
  // Temporarily switch buffers for independently animated scenery.
  function detail(name: string, build: () => void) {
    const previous = [P, C, I, N];
    P = [];
    C = [];
    I = [];
    N = [];
    build();
    const result = mesh(name, P, C, I, N);
    [P, C, I, N] = previous;
    return result;
  }
  const chimneys: { x: number; y: number; z: number }[] = [];
  function home(x: number, z: number, s: number, c: number) {
    let w = 1.26 * s;
    chimneys.push({ x: x + 0.4 * s, y: 1.78 * s, z: z - 0.19 * s });
    for (const d of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        solid(
          x + d * 0.635 * s,
          s * (0.04 + j * 0.36),
          z,
          0.063 * s,
          0.064 * s,
          0.96 * s,
          0x643727,
        );
      for (let j = -1; j < 2; j++)
        solid(
          x + d * 0.636 * s,
          0,
          z + j * 0.31 * s,
          0.065 * s,
          0.84 * s,
          0.045 * s,
          0x72412c,
        );
      solid(
        x + d * 0.649 * s,
        0.31 * s,
        z,
        0.037 * s,
        0.32 * s,
        0.26 * s,
        0xffbc53,
      );
      solid(
        x + d * 0.672 * s,
        0.31 * s,
        z,
        0.023 * s,
        0.32 * s,
        0.035 * s,
        0x814231,
      );
      solid(
        x + d * 0.674 * s,
        0.46 * s,
        z,
        0.022 * s,
        0.036 * s,
        0.28 * s,
        0x814231,
      );
    }
    for (let i = 0; i < 5; i++)
      solid(
        x + (0.4 + (i % 2 ? 0.052 : -0.052)) * s,
        (1.26 + i * 0.08) * s,
        z - 0.07 * s,
        0.09 * s,
        0.045 * s,
        0.016 * s,
        0x834634,
      );
    disk(x, -0.054, z, 2 * s, 1.76 * s, 0x76643c);
    solid(x, -0.05, z, w, s, 0.97 * s, 0xffdb94);
    for (let d of [-1, 1])
      for (let f of [-1, 1])
        solid(
          x + d * 0.59 * s,
          0,
          z + f * 0.466 * s,
          0.094 * s,
          s,
          0.094 * s,
          0x733e29,
        );
    solid(x, 0, z + 0.49 * s, 0.34 * s, 0.62 * s, 0.06, 0x653f30);
    for (let d of [-1, 1]) {
      solid(
        x + d * 0.4 * s,
        0.38 * s,
        z + 0.493 * s,
        0.21 * s,
        0.31 * s,
        0.05,
        0x543b2a,
      );
      solid(
        x + d * 0.4 * s,
        0.412 * s,
        z + 0.53 * s,
        0.14 * s,
        0.24 * s,
        0.02,
        0xffbe4a,
      );
    }
    solid(x, 0.84 * s, z, w * 1.24, 0.115 * s, 1.33 * s, 0x673f30);
    for (let j = 0; j < 3; j++)
      solid(
        x,
        (0.93 + j * 0.206) * s,
        z,
        (1.59 - 0.31 * j) * s,
        0.244 * s,
        (1.4 - 0.396 * j) * s,
        c,
        4,
        0.69,
      );
    for (let j = 0; j < 3; j++) {
      let q = (0.93 + j * 0.206) * s;
      solid(
        x,
        q,
        z,
        (1.59 - 0.31 * j) * s,
        0.045 * s,
        (1.4 - 0.396 * j) * s,
        c === 0x377590 || c === 0x377683 || c === 0x387187
          ? 0x215274
          : 0x9a3a2a,
        4,
        0.98,
      );
    }
    solid(
      x,
      0.731 * s,
      z + 0.506 * s,
      1.24 * s,
      0.063 * s,
      0.077 * s,
      0x854431,
    );
    solid(
      x - 0.072 * s,
      0.317 * s,
      z + 0.536 * s,
      0.046,
      0.048,
      0.03,
      0xffcd6f,
    );
    for (let j = 0; j < 3; j++)
      solid(
        x,
        -0.039,
        z + (0.62 + j * 0.153) * s,
        0.37 * s,
        0.02,
        0.133 * s,
        0xd3be91,
      );
    solid(x, 1.54 * s, z, 0.77 * s, 0.083 * s, 0.24 * s, 0xffb459);
    solid(
      x + 0.4 * s,
      1.13 * s,
      z - 0.19 * s,
      0.21 * s,
      0.58 * s,
      0.22 * s,
      0xb99878,
    );
    solid(
      x + 0.4 * s,
      1.69 * s,
      z - 0.19 * s,
      0.28 * s,
      0.09 * s,
      0.27 * s,
      0x694237,
    );
  }

  for (let i = 0; i < 600; i++) {
    let x = rand() * 32 - 16,
      z = rand() * 24 - 12;
    if (x > -9 && x < 6 && Math.abs(z) < 5) continue;
    if (Math.abs(z) > 6 || x < -9 || x > 8) pine(x, z, 0.55 + rand() * 1.34);
    else disk(x, -0.064, z, 1.6, 1.4, 0x91b955);
  }
  const forest = mesh("outer forest", P, C, I, N);
  P = [];
  C = [];
  I = [];
  N = [];
  solid(0, -0.31, 0, 65, 0.24, 55, 0x82aa4f);
  for (let i = -16; i <= 16; i++) {
    let x = i * 0.67;
    for (let d of [-1, 1])
      if (rand() < 0.7)
        pine(x, d * (4.52 + rand() * 1.1), 0.57 + rand() * 0.83);
  }
  for (let j = -8; j < 9; j++) {
    let z = j * 0.85;
    solid(6.96, -0.065, z, 1.44, 0.016, 0.86, 0x54b8bf);
    solid(6.55 + rand() * 0.74, -0.044, z, 0.035, 0.01, 0.3, 0xaff3d6);
    if (j % 3 === 0)
      for (let k = -3; k <= 3; k++)
        solid(6.96 + k * 0.229, 0.01, z, 0.208, 0.08, 0.78, 0xc89055);
  }
  for (let j = -2; j <= 2; j++)
    home(
      -7.52 + (j % 2) * 0.34,
      j * 1.65,
      0.91 + rand() * 0.22,
      [0xbb4733, 0x387187, 0xd55932, 0xad3931, 0x377683][j + 2],
    );
  home(-6.07, -3.78, 1.23, 0x377590);
  // The smithy and wheat beds sit beyond the palisade.
  for (let i = 0; i < 31; i++)
    solid(
      -6.64,
      -0.058,
      i * 0.28 - 4.2,
      0.72,
      0.041,
      0.262,
      i % 3 ? 0xc99c67 : 0xdebb83,
      6,
    );
  for (const z of [-3.6, 3.8, -4.18]) {
    const fieldX = z === -4.18 ? -3.92 : -8.04;
    solid(fieldX, -0.05, z, 1.94, 0.09, 1.08, 0x835032);
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 5; j++) {
        const x = fieldX - 0.84 + i * 0.163,
          y = z + (j - 2) * 0.186;
        solid(x, 0.04, y, 0.054, 0.14, 0.054, 0x7d9139);
        solid(
          x,
          0.16,
          y,
          0.11,
          0.14 + 0.05 * Math.sin(i + j),
          0.125,
          (i + j) % 3 ? 0xffcb50 : 0xe6972f,
          5,
          0.36,
        );
      }
  }
  for (const d of [-1, 1])
    solid(-7.23 + d * 0.51, 0, 2.52, 0.08, 0.72, 0.08, 0x603826);
  for (let i = 0; i < 7; i++)
    solid(
      -7.74 + i * 0.17,
      0.73,
      2.52,
      0.17,
      0.086,
      0.78,
      i % 2 ? 0xf9dc9d : 0xc55230,
    );
  solid(-7.22, 0, 2.59, 0.88, 0.34, 0.38, 0x945334);
  solid(-7.2, 0.34, 2.58, 0.44, 0.17, 0.19, 0x374155, 4, 1.4);
  for (let i = 0; i < 1600; i++) {
    let x = rand() * 21 - 10,
      z = rand() * 13 - 6.5;
    if ((Math.abs(x) < 5.4 && Math.abs(z) < 3.15) || (x > 6.2 && x < 7.7))
      continue;
    let size = rand() * 0.14 + 0.035;
    solid(
      x,
      -0.067,
      z,
      size,
      size * 0.8,
      size,
      [0xffdd66, 0xe58741, 0xe4f6c1, 0x557c31, 0x608c41][i % 5],
      5,
      0.65,
    );
  }
  for (let i = 0; i < 19; i++) {
    let z = i * 0.36 - 3.24;
    solid(-5.96, -0.07, z, 0.17, 0.48, 0.167, 0x895336, 5, 0.85);
    solid(-5.96, 0.41, z, 0.15, 0.13, 0.15, 0xd39955, 5, 0.01);
  }
  solid(-5.93, 0.105, 0, 0.12, 0.17, 6.6, 0x764430);
  const gates: B.Mesh[] = [],
    flags: B.Mesh[] = [];
  for (let j = 0; j < 6; j++) {
    let z = j - 2.5;
    solid(-5.52, -0.065, z, 0.78, 0.26, 0.88, 0x847766, 8);
    solid(-5.52, 0.18, z, 0.67, 0.4, 0.68, 0x344c51, 8, 0.78);
    gates.push(
      detail("dragon", () => {
        const jade = [0x34716c, 0x2d6872, 0x366954][j % 3];
        for (let d of [-1, 1]) {
          const root = new V(-5.43, 0.74, z + d * 0.16),
            back = new V(-5.81, 0.72, z + d * 0.15);
          const wing = new V(-5.79, 1.04, z + d * 0.371);
          face(jade, root, back, wing);
          face(0xd5a052, root, wing, new V(-5.62, 0.86, z + d * 0.32));
          solid(
            -5.34,
            0.88,
            z + d * 0.14,
            0.128,
            0.088,
            0.1,
            0xff842a,
            6,
            0.45,
          );
        }
        solid(-5.22, 0.615, z, 0.44, 0.051, 0.34, 0x271c2b);
        solid(-5.21, 0.57, z, 0.43, 0.065, 0.35, jade, 6);
        for (let d of [-1, 1]) {
          solid(
            -5.14,
            0.616,
            z + d * 0.121,
            0.043,
            0.083,
            0.045,
            0xffe7ac,
            5,
            0.1,
          );
          solid(
            -5.44,
            0.706,
            z + d * 0.208,
            0.224,
            0.183,
            0.105,
            0xe9a94c,
            5,
            0.28,
          );
          solid(-5.11, 0.78, z + d * 0.068, 0.048, 0.045, 0.043, 0x1b3433, 6);
        }
        for (let i = 0; i < 3; i++)
          solid(
            -5.66 + i * 0.114,
            0.88,
            z,
            0.09,
            0.13 + i * 0.032,
            0.104,
            0xeeb54a,
            5,
            0.05,
          );
        solid(-5.52, 0.56, z, 0.69, 0.077, 0.69, 0xf2bc59, 8);
        solid(-5.48, 0.63, z, 0.46, 0.315, 0.49, jade, 6, 0.86);
        solid(-5.231, 0.653, z, 0.33, 0.15, 0.325, jade, 6);
        for (let d of [-1, 1]) {
          solid(
            -5.567,
            0.863,
            z + d * 0.147,
            0.115,
            0.294,
            0.117,
            0xffdb81,
            6,
            0.04,
          );
          solid(-5.305, 0.838, z + d * 0.126, 0.095, 0.073, 0.079, 0xff981c);
        }
      }),
    );
  }
  for (let z of [-3.23, 3.23]) {
    for (let i = 0; i < 24; i++)
      solid(i * 0.452 - 5.3, -0.068, z, 0.426, 0.068, 0.223, 0xbba16c);
    for (let x of [-5.47, 5.22]) {
      solid(x, 0, z, 0.059, 1.56, 0.059, 0x714931);
      solid(x, 1.54, z, 0.14, 0.18, 0.14, 0xffce63, 6, 0.1);
      const flag = detail("pennant", () => {
        for (let i = 0; i < 7; i++)
          solid(
            -0.05 - i * 0.103,
            -0.022 * i,
            0.039 * Math.sin(i),
            0.113,
            0.455 - i * 0.026,
            0.028,
            x < 0 ? 0x14769c : 0xc33929,
          );
        for (let d of [-1, 1])
          solid(
            -0.265,
            0.128,
            d * 0.052,
            0.141,
            0.174,
            0.022,
            0xffd26c,
            4,
            0.34,
          );
      });
      flag.position.set(x, 1, z);
      flags.push(flag);
    }
  }
  solid(0, -0.061, 0, 10.12, 0.061, 6.1, 0x536e3c);
  let tiles: B.Vector3[] = [];
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 10; i++) {
      let x = i - 4.5,
        z = j - 2.5;
      solid(x, 0, z, 0.978, 0.044, 0.951, (i + j) % 2 ? 0xa8c961 : 0x97be58);
      for (let k = 0; k < 6; k++)
        solid(
          x + rand() * 0.88 - 0.44,
          0.045,
          z + rand() * 0.88 - 0.44,
          0.057,
          0.003,
          0.035,
          k % 2 ? 0x8db453 : 0xbfda74,
        );
      tiles.push(new V(x, 0.05, z));
    }
  const ground = mesh("Attila’s Army", P, C, I, N);
  // Autumn turns greens to gold and rust. Everything else keeps its color.
  const autumn = (colors: number[]) => {
    const out = colors.slice();
    for (let i = 0; i < out.length; i += 4) {
      const [r, g, b] = out.slice(i, i + 3);
      if (g <= r || g <= b * 1.05) continue;
      if (g > 0.65)
        [out[i], out[i + 1], out[i + 2]] = [g * 1.04, g * 0.87, b * 0.8];
      else
        [out[i], out[i + 1], out[i + 2]] = [
          Math.min(1, g * 1.35 + 0.12),
          // Bluish pines turn crimson, the others orange.
          b > g * 0.7 ? g * 0.52 : g * 0.78 + r * 0.2,
          b * 0.35,
        ];
    }
    return out;
  };
  // The convoy's road is dry and dusty: greens fade to olive and straw.
  const dusty = (colors: number[]) => {
    const out = colors.slice();
    for (let i = 0; i < out.length; i += 4) {
      const [r, g, b] = out.slice(i, i + 3);
      if (g <= r || g <= b * 1.05) continue;
      out[i] = Math.min(1, r * 0.55 + g * 0.55 + 0.03);
      out[i + 1] = g * 0.93;
      out[i + 2] = b * 0.85 + 0.05;
    }
    return out;
  };
  // The Daily Battle swaps the red and blue roofs and flies only blue flags.
  const swaps = new Map([
    [0xbb4733, 0x387187],
    [0xd55932, 0x377683],
    [0xad3931, 0x377590],
    [0x9a3a2a, 0x215274],
    [0x387187, 0xbb4733],
    [0x377683, 0xd55932],
    [0x377590, 0xad3931],
    [0x215274, 0x9a3a2a],
    [0xc33929, 0x14769c],
  ]);
  const swapped = (colors: number[]) => {
    const out = colors.slice();
    for (let i = 0; i < out.length; i += 4) {
      const [r, g, b] = out.slice(i, i + 3).map((v) => Math.round(v * 255));
      const to = swaps.get((r << 16) | (g << 8) | b);
      if (to === undefined) continue;
      out[i] = (to >> 16) / 255;
      out[i + 1] = ((to >> 8) & 255) / 255;
      out[i + 2] = (to & 255) / 255;
    }
    return out;
  };
  const painted = [forest, ground, ...flags].map((m) => {
    const summer = Array.from(m.getVerticesData("color")!);
    return { m, summer, autumn: autumn(summer), dusty: dusty(summer) };
  });
  const river = detail("ford", () => {
    solid(1.5, 0.044, 0, 0.99, 0.008, 6.02, 0x3f9fb4);
    for (let i = 0; i < 34; i++)
      solid(
        1.1 + rand() * 0.8,
        0.052,
        rand() * 5.8 - 2.9,
        0.03,
        0.004,
        0.16 + rand() * 0.22,
        i % 3 ? 0x7fd0d6 : 0xd3f5ea,
      );
    for (let i = 0; i < 46; i++)
      solid(
        (i % 2 ? 1.02 : 1.98) + rand() * 0.08 - 0.04,
        0.03,
        (i >> 1) * 0.262 - 2.9,
        0.1 + rand() * 0.07,
        0.05 + rand() * 0.04,
        0.13 + rand() * 0.08,
        [0xb9ad96, 0x9c917e, 0xd1c5aa][i % 3],
        6,
        0.7,
      );
    for (const k of terrain.ford.hills) {
      const { x, z } = tiles[k];
      solid(x, 0.03, z, 0.96, 0.06, 0.94, 0x8d8069, 4, 0.95);
      solid(x, 0.09, z, 0.87, 0.018, 0.85, 0xe6d3a3, 4, 0.98);
      for (const [dx, dz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        solid(
          x + dx * 0.41,
          0.09,
          z + dz * 0.4,
          0.12,
          0.1,
          0.12,
          0xf3b84c,
          5,
          0.6,
        );
    }
  });
  river.setEnabled(false);
  // Wheel tracks on the lanes, and wagons the convoy left beside them.
  const road = detail("convoy road", () => {
    for (let lane = 0; lane < 6; lane++)
      for (const d of [-0.2, 0.2])
        for (let i = 0; i < 20; i++) {
          if ((i * 7 + lane * 5) % 11 < 4) continue;
          solid(
            i * 0.5 - 4.75,
            0.045,
            lane - 2.5 + d + 0.025 * Math.sin(i * 1.3 + lane),
            0.5,
            0.004,
            0.055,
            i % 3 ? 0xb39c58 : 0xa68c50,
          );
        }
    const wagon = (x: number, z: number, cover: number) => {
      solid(x, 0.2, z, 0.95, 0.1, 0.5, 0x7a4a2c);
      for (const d of [-1, 1]) {
        solid(x, 0.3, z + d * 0.23, 0.95, 0.14, 0.05, 0x9a6238);
        for (const e of [-0.3, 0.3])
          for (let j = 0; j < 4; j++)
            solid(
              x + e + (j - 1.5) * 0.08,
              j % 3 ? 0 : 0.07,
              z + d * 0.3,
              0.08,
              j % 3 ? 0.32 : 0.18,
              0.05,
              0x4b2f21,
            );
      }
      solid(x, 0.42, z, 0.8, 0.34, 0.48, cover, 4, 0.72);
      solid(x - 0.68, 0.2, z, 0.5, 0.05, 0.05, 0x7a4a2c);
    };
    const crate = (x: number, z: number, y = 0) => {
      solid(x, y - 0.05, z, 0.3, 0.28, 0.3, 0xb07a45);
      solid(x, y + 0.2, z, 0.32, 0.05, 0.32, 0x754526);
    };
    const barrel = (x: number, z: number) => {
      solid(x, -0.05, z, 0.27, 0.34, 0.27, 0x8a5430, 8);
      solid(x, 0.08, z, 0.3, 0.05, 0.3, 0x3f474c, 8);
    };
    wagon(-1.6, -3.85, 0xe8d8b0);
    wagon(2.6, -3.85, 0xc9b58a);
    wagon(1.2, 3.85, 0xe8d8b0);
    crate(-0.6, -3.75);
    crate(-0.28, -3.85);
    crate(-0.45, -3.8, 0.25);
    barrel(3.55, -3.75);
    barrel(3.85, -3.9);
    crate(2.2, 3.75);
    barrel(2.55, 3.8);
    barrel(5.75, -1.5);
    crate(5.75, 1.5);
  });
  road.setEnabled(false);
  let look = "";
  function dress(mode: string, daily = false) {
    const next =
      mode === "ford" ? "autumn" : mode === "convoy" ? "dusty" : "summer";
    if (look === next + daily) return;
    look = next + daily;
    river.setEnabled(mode === "ford");
    road.setEnabled(mode === "convoy");
    for (const p of painted)
      p.m.setVerticesData("color", daily ? swapped(p[next]) : p[next]);
  }
  dress("quick");
  const special = () => rival.invitation.battle?.daily ?? dailyOf(today());
  const dressMenu = () => {
    const daily = ui.encounter.value === "daily";
    dress(daily ? special().mode : ui.encounter.value, daily);
  };
  ui.encounter.addEventListener("change", dressMenu);
  let focus = new V(-1.08, 0, 0),
    angle = -0.646,
    elev = 0.524,
    zoom = 1,
    selected = -1;
  function fit() {
    let a = field.clientWidth / field.clientHeight,
      w = 7.95 * Math.cos(angle) + 4.08 * Math.abs(Math.sin(angle)),
      h =
        (7.1 * Math.abs(Math.sin(angle)) + 3.65 * Math.cos(angle)) *
          Math.sin(elev) +
        0.65;
    let r = Math.max(w / a, h, innerHeight < 600 ? h * 1.14 : 0) / zoom;
    camera.position = focus.add(
      new V(
        Math.sin(angle) * Math.cos(elev),
        Math.sin(elev),
        Math.cos(angle) * Math.cos(elev),
      ).scale(33),
    );
    camera.setTarget(focus);
    camera.orthoLeft = -r * a;
    camera.orthoRight = r * a;
    camera.orthoTop = r;
    camera.orthoBottom = -r;
    camera.getProjectionMatrix(true);
    scene.updateTransformMatrix(true);
  }
  function place(o: B.Mesh, k: number, x = 0, z = 0) {
    o.position.copyFrom(tiles[k]);
    o.position.x += x;
    o.position.z += z;
  }
  let marker = B.CreateGround("cell", { width: 0.98, height: 0.97 }, scene);
  marker.isPickable = false;
  let tint = new B.StandardMaterial("gold", scene);
  tint.emissiveColor = new B.Color3(1, 0.66, 0.05);
  tint.alpha = 0.61;
  marker.material = tint;
  function pick(x: number, y: number) {
    let ray = scene.createPickingRay(x, y, B.Matrix.Identity(), camera),
      p = ray.origin.add(
        ray.direction.scale((0.05 - ray.origin.y) / ray.direction.y),
      ),
      i = Math.floor(p.x + 5),
      j = Math.floor(p.z + 3);
    return i >= 0 && i < 10 && j >= 0 && j < 6 ? 10 * j + i : -1;
  }
  function title(k: number) {
    const { water, hills } = terrain[game.mode];
    return (
      "Lane " +
      (1 + Math.floor(k / 10)) +
      " · Cell " +
      ((k % 10) + 1) +
      (hills.includes(k)
        ? " · Hill +25% damage"
        : water.includes(k)
          ? " · River slows enemies"
          : "")
    );
  }
  let hover = -1;
  let classes = 0,
    active = false;
  const showReport = mountReport(document.getElementById("lane-report")!);
  function record(result: string) {
    if (!active) return;
    active = false;
    if (consent.checked && game.mode === "quick" && !game.daily)
      report({
        kind: "stats",
        level: game.level,
        result,
        minute: Math.min(5, Math.floor(game.time / (60 * Hz))),
        classes,
      }).catch(() => {});
  }
  addEventListener("pagehide", () => record("Left early"));
  let game = battle(),
    choice = -1,
    confirming = false,
    moving = false,
    // Whether the chosen portrait has placed someone already.
    placed = false,
    visuals = new Map<Unit, ReturnType<typeof createBody>>(),
    ctx = bar.getContext("2d")!;
  let preview = false,
    sceneTime = 0,
    celebrate = 0;
  B.Effect.ShadersStore.heroVertexShader = `
precision highp float;
attribute vec3 position, normal;
attribute vec4 color, joints, weights;
uniform mat4 world,worldViewProjection;
uniform vec4 bones[66];
varying vec3 norm, tint;
void main(){
vec4 x=vec4(0.),y=x,z=x;
for(int i=0;i<4;i++){int b=int(joints[i])*3;x+=weights[i]*bones[b];y+=weights[i]*bones[b+1];z+=weights[i]*bones[b+2];}
vec4 v=vec4(position,1.);
vec3 p=vec3(dot(x,v),dot(y,v),dot(z,v));
norm=mat3(world)*vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));
tint=color.rgb;
gl_Position=worldViewProjection*vec4(p,1.);
}`;
  B.Effect.ShadersStore.heroFragmentShader = `
precision highp float;
varying vec3 norm,tint;
uniform vec3 eyeDir,flash;
void main(){
vec3 n=normalize(norm);
vec3 l=normalize(vec3(-.62,1.,.28));
float key=max(0.,dot(n,l));
float rim=pow(1.-abs(dot(n,eyeDir)),3.);
float glint=pow(max(0.,dot(n,normalize(l+eyeDir))),26.);
vec3 base=mix(vec3(dot(tint,vec3(.3,.58,.12))),tint,1.21);

float chroma=max(tint.r,max(tint.g,tint.b))-min(tint.r,min(tint.g,tint.b));
float metal=max(1.-smoothstep(.055,.20,chroma),smoothstep(.18,.33,tint.g-tint.b)*step(tint.g,tint.r));
vec3 sky=mix(vec3(.33,.31,.43),vec3(.76,.81,.97),n.y*.5+.5);
vec3 c=base*(sky+vec3(.57,.46,.295)*key);
c+=metal*(vec3(.17,.21,.26)*smoothstep(.12,.2,n.y)+.65*glint);
c+=rim*mix(vec3(.12,.066,.029),vec3(.29,.32,.38),metal)+flash;
gl_FragColor=vec4(c,1.);
}`;
  const originals = new Map<number, B.Mesh>();
  const shadowBase = B.CreateGround(
    "shade",
    { width: 1.05, height: 0.82 },
    scene,
  );
  shadowBase.isPickable = false;
  shadowBase.setEnabled(false);
  function createBody(u: Unit) {
    let source = originals.get(u.id);
    if (!source) {
      const { p, colors, ix, weights, indices } = templates[u.id];
      source = mesh("template", p, colors, ix);
      source.setVerticesData("joints", indices, false, 4);
      source.setVerticesData("weights", weights, false, 4);
      source.setEnabled(false);
      originals.set(u.id, source);
    }
    const body = source.clone("unit", null, true);
    body.setEnabled(true);
    // Each unit animates independently and owns its bone uniforms.
    let mat = new B.ShaderMaterial("enamel", scene, "hero", {
      attributes: ["position", "normal", "color", "joints", "weights"],
      uniforms: ["world", "worldViewProjection", "bones", "eyeDir", "flash"],
    });
    mat.backFaceCulling = false;
    body.material = mat;
    const shadow = shadowBase.clone("shadow", null, true);
    shadow.setEnabled(!graphics.low);
    shadow.material = dark;
    shadow.isPickable = false;
    return {
      body,
      shadow,
      pose: new Array<number>(264).fill(0),
      start: game.clock,
      first: true,
      x: u.x,
      lane: u.lane,
      last: u.x,
      slide: 0,
    };
  }
  let dark = new B.StandardMaterial("shadow", scene),
    shadeTex = new B.DynamicTexture("soft", 128, scene, false);
  let sc = shadeTex.getContext(),
    grad = sc.createRadialGradient(64, 64, 5, 64, 64, 64);
  grad.addColorStop(0, "#16172ca4");
  grad.addColorStop(0.52, "#1c2a4740");
  grad.addColorStop(1, "#17202900");
  sc.fillStyle = grad;
  sc.fillRect(0, 0, 128, 128);
  shadeTex.update();
  shadeTex.hasAlpha = true;
  dark.diffuseTexture = shadeTex;
  dark.useAlphaFromDiffuseTexture = true;
  dark.specularColor = B.Color3.Black();
  // Depth-tested projectiles share geometry and a material across attacks.
  const luminous = new B.StandardMaterial("spell", scene);
  luminous.disableLighting = true;
  luminous.emissiveColor = new B.Color3(1, 1, 1);
  luminous.backFaceCulling = false;
  const flights = new Map<number, { items: B.Mesh[]; used: number }>();
  function projectile(u: Unit, t: number) {
    const kind = u.id === 11 ? 3 : u.id;
    if (
      ![3, 4, 5, 7].includes(kind) ||
      !Number.isFinite(u.target) ||
      t < 0 ||
      t >= 8 ||
      !u.hp
    )
      return;
    let pool = flights.get(kind);
    if (!pool) {
      pool = { items: [], used: 0 };
      flights.set(kind, pool);
    }
    const slot = pool.used++;
    if (!pool.items[slot]) {
      const shot = slot
        ? pool.items[0].clone("bolt", null, true)
        : detail("bolt", () => {
            if (kind === 3) {
              solid(-0.152, -0.017, 0, 0.37, 0.034, 0.034, 0x603826);
              solid(-0.15, 0.003, 0, 0.33, 0.014, 0.024, 0xffde86);
              solid(-0.33, -0.033, 0, 0.108, 0.068, 0.058, 0xf5c056);
              solid(
                0.04,
                -0.042,
                0,
                0.087,
                0.085,
                0.085,
                0xfff7cc,
                4,
                0.54,
                0.78,
              );
            } else {
              const color =
                kind === 4 ? 0xff6623 : kind === 5 ? 0x38bcff : 0x39e996;
              // A white core with a faceted taper. The trail is depth-tested with the tip.
              const hot =
                kind === 4 ? 0xffdb53 : kind === 5 ? 0xb8fcff : 0x9fffe7;
              for (let i = 0; i < 8; i++) {
                const edge = (j: number) =>
                  new V(
                    -0.055,
                    0.084 * Math.cos((j * Math.PI) / 4),
                    0.084 * Math.sin((j * Math.PI) / 4),
                  );
                const a = edge(i),
                  b = edge(i + 1);
                face(i % 2 ? hot : 0xfffce9, a, b, new V(0.091, 0, 0));
                face(i % 3 ? color : hot, b, a, new V(-0.37, 0, 0));
                if (i % 2 === 0)
                  face(
                    hot,
                    a.scale(0.76),
                    a.scale(1.09),
                    new V(-0.52, a.y * 0.5, a.z * 0.5),
                  );
              }
            }
          });
      shot.material = luminous;
      pool.items.push(shot);
    }
    const shot = pool.items[slot],
      a = trajectory(u, t);
    shot.setEnabled(true);
    shot.position.set(a.x, a.y, a.z);
    shot.rotation.set(0, a.yaw, a.pitch);
  }
  const shown = (u: Unit): { x: number; lane: number } => visuals.get(u) ?? u;
  // The simulation moves units at once. Draw Attila running and enemies sliding.
  function glide(u: Unit, v: ReturnType<typeof createBody>) {
    const dt = game.paused ? 0 : Math.min(0.1, engine.getDeltaTime() / 1000);
    if (!isEnemy(u.id)) {
      const dx = u.x - v.x,
        dz = u.lane - v.lane,
        far = Math.hypot(dx, dz),
        step = hero.run * Hz * dt;
      if (far <= step || !u.hp) {
        v.x = u.x;
        v.lane = u.lane;
        return undefined;
      }
      v.x += (dx * step) / far;
      v.lane += (dz * step) / far;
      return Math.atan2(dx, dz);
    }
    if (u.x - v.last > 0.1) v.slide += u.x - v.last;
    v.last = u.x;
    v.slide *= Math.exp(-dt * 9);
    v.x = u.x - v.slide;
    v.lane = u.lane;
    return undefined;
  }
  function animateUnit(u: Unit) {
    if (!visuals.has(u)) visuals.set(u, createBody(u));
    let v = visuals.get(u)!,
      { body, shadow, pose } = v,
      { frames, sz } = templates[u.id],
      t = sceneTime - u.attack,
      age = game.clock - v.start,
      hit = sceneTime - u.hit,
      running = glide(u, v),
      lunge = u.id === UnitId.Attila ? (sceneTime - u.flash) / 16 : 1;
    projectile(u, t);
    let first = 0,
      phase = (((game.clock + accum + u.x * 14 + 150) % 84) / 84) * 31;
    if (u.dead !== null) {
      first = 56;
      phase = Math.min(23, (sceneTime - u.dead) * 1.24);
    } else if (celebrate > 0.9 && !isEnemy(u.id)) {
      first = 116;
      phase = (celebrate * 26) % 27;
    } else if (running !== undefined || lunge < 1) {
      // Only Attila has a run. The others hurry with their walk.
      first = u.id === UnitId.Attila ? 165 : 80;
      phase = ((performance.now() / (first === 80 ? 480 : 700)) % 1) * 23;
    } else if (u.stop > game.time) {
      first = 104;
      phase = 4;
    } else if (
      u.cast ||
      (sceneTime - u.flash < 15 && [4, 5, 7].includes(u.id))
    ) {
      first = 144;
      phase = u.cast
        ? Math.max(0, 20 - (u.cast - sceneTime) * 0.67)
        : (sceneTime - u.flash) * 1.32;
    } else if (t < recovery(u.id)) {
      first = 32;
      phase = attackFrame(u.id, t);
    } else if (hit < 9) {
      first = 104;
      phase = (hit * 11) / 9;
    } else if (u.walk) {
      first = 80;
      phase = walkFrame(u.x, u.id);
    }
    let f = Math.floor(phase),
      a = (first + f) * sz,
      b = Math.min(a + sz, frames.length - sz),
      q = phase - f,
      blend = v.first ? 1 : 1 - Math.exp(-engine.getDeltaTime() * 0.042);
    v.first = false;
    for (let i = 0; i < sz; i++)
      pose[i] +=
        (frames[a + i] * (1 - q) + frames[b + i] * q - pose[i]) * blend;
    (body.material as B.ShaderMaterial)
      .setArray4("bones", pose)
      .setVector3("eyeDir", camera.position.subtract(focus).normalize())
      .setVector3(
        "flash",
        hit < 5
          ? new V(0.39, 0.17, 0.08).scale(1 - hit / 5)
          : u.stop > game.time
            ? new V(0.04, 0.25, 0.42)
            : V.Zero(),
      );
    let dir = isEnemy(u.id) ? -1 : 1,
      thrust =
        t < 15
          ? u.id === 14 && t < 6
            ? -0.13 * Math.sin((t * Math.PI) / 6)
            : Math.sin((t * Math.PI) / 15) * (u.id === 14 ? 0.15 : 0.086)
          : 0;
    if (lunge < 1) thrust = 1.1 * Math.sin(Math.max(0, lunge) * Math.PI);
    // Attila drops in from above.
    const fall =
      u.id === UnitId.Attila && !calm.matches && landedAt > 0
        ? Math.max(0, 1 - (performance.now() - landedAt) / 260)
        : 0;
    body.position.set(
      v.x + dir * thrust,
      0.057 +
        3.4 * fall * fall +
        (terrain[game.mode].hills.includes(u.k) && running === undefined
          ? 0.05
          : 0),
      v.lane - 2.5,
    );
    const rest = isEnemy(u.id) ? -1.31 : 0.81;
    const facing =
      running ??
      (lunge < 1
        ? Math.PI / 2
        : t < recovery(u.id) && Number.isFinite(u.target)
          ? Math.atan2(u.target - u.x, u.targetLane - u.lane)
          : rest);
    const turn = facing - body.rotation.y;
    body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
    body.scaling.setAll(
      (u.id === UnitId.Attila ? 0.49 : 0.448) *
        (1 + 0.07 * (u.rank ?? 0)) *
        (age < 10
          ? 0.8 + 0.2 * Math.min(1, age / 6) + 0.07 * Math.sin(age * 0.314)
          : 1),
    );
    shadow.position.set(v.x + dir * thrust + 0.045, 0.059, v.lane - 2.52);
  }
  function project(x: number, y: number, z: number) {
    return V.Project(
      new V(x, y, z),
      B.Matrix.Identity(),
      scene.getTransformMatrix(),
      camera.viewport.toGlobal(innerWidth, innerHeight),
    );
  }
  const unitAt = (k: number) =>
    game.units.find((u) => u.k === k && !isEnemy(u.id) && u.hp);
  function select(k: number) {
    if (preview) return;
    if (game.paused || game.end) return;
    confirming = false;
    if (moving && k >= 0 && !unitAt(k)) {
      const u = unitAt(selected);
      if (!game.move(u, k)) {
        update(msg, "He can’t go there.");
        return;
      }
      sound.cue("order");
    }
    moving = false;
    selected = k;
    let d = unitAt(k);
    if (d) {
      choice = -1;
    } else if (k >= 0 && choice === UnitId.Attila) {
      const fresh = !game.hero.unit;
      if (!game.lead(k)) {
        update(
          msg,
          heroWait() ? "Attila is not ready yet." : "That cell is blocked.",
        );
        return;
      }
      if (fresh) {
        landedAt = performance.now();
        sound.cue("hero");
        caption(
          "Attila, the Wolf King",
          "Defenders beside him attack faster",
          1.7,
        );
      }
      choice = -1;
      hover = -1;
    } else if (k >= 0 && choice >= 0) {
      if (!game.deploy(choice, k)) {
        update(
          msg,
          game.gold < stats[choice][1]
            ? "Not enough gold."
            : "That cell is blocked.",
        );
        return;
      }
      classes |= 1 << choice;
      hover = -1;
      // Stay ready to place more of the same while the gold lasts.
      if (game.gold < stats[choice][1]) choice = -1;
      else placed = true;
    }
    sync();
  }
  const intel = document.getElementById("intel")!,
    intelToggle = document.getElementById("intelToggle")!,
    intelList = document.getElementById("intelList")!;
  let intelShown = "";
  intelToggle.onclick = () =>
    intelToggle.setAttribute(
      "aria-expanded",
      String(intelToggle.getAttribute("aria-expanded") === "false"),
    );
  // During preparation this is the first wave, afterwards the one that follows.
  function showIntel() {
    const wave = game.prep ? 0 : game.stage + 1;
    const hide =
      startMenu || preview || !!game.end || wave > 5 || !!game.bossBreak;
    if (intel.hidden !== hide) intel.hidden = hide;
    const key = game.mode + wave;
    if (hide || intelShown === key) return;
    intelShown = key;
    intelToggle.textContent =
      wave === 5
        ? "Next · The Warlord"
        : wave
          ? "Next · Wave " + (wave + 1)
          : "First wave";
    intelList.replaceChildren(
      ...waveIntel(game.schedule, wave).map(({ id, count, lanes }) => {
        const row = document.createElement("li"),
          face = document.createElement("img"),
          name = document.createElement("b"),
          hint = document.createElement("span");
        face.src = "/card" + id + ".jpg";
        face.alt = "";
        name.style.font = "inherit";
        name.style.fontWeight = "700";
        name.textContent =
          count +
          " × " +
          roles[id] +
          " · " +
          (lanes.length > 1 ? "Lanes " : "Lane ") +
          lanes.join(", ");
        hint.textContent = weakness[id];
        row.append(face, name, hint);
        return row;
      }),
    );
  }
  // Short staged moments. The battle waits, so they never affect its result.
  const moment = document.getElementById("moment")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let captionLeft = 0,
    arrival = 0,
    bossSeen = false,
    landedAt = -1,
    blow: { x: number; lane: number } | undefined,
    held: { x: number; y: number; z: number; zoom: number } | undefined;
  function caption(title: string, detail: string, seconds: number) {
    const small = document.createElement("small");
    small.textContent = detail;
    moment.replaceChildren(title, small);
    moment.classList.add("on");
    captionLeft = seconds;
  }
  function aim(x: number, lane: number, closer: number, strength: number) {
    held ??= { x: focus.x, y: focus.y, z: focus.z, zoom };
    const q = strength * strength * (3 - 2 * strength);
    focus.set(
      held.x + (x - held.x) * q,
      held.y,
      held.z + (lane - 2.5 - held.z) * q,
    );
    zoom = held.zoom + (Math.max(closer, held.zoom) - held.zoom) * q;
    fit();
  }
  function release() {
    if (held) {
      focus.set(held.x, held.y, held.z);
      zoom = held.zoom;
      held = undefined;
      fit();
    }
    arrival = 0;
    document.body.classList.remove("cinema");
  }
  function clearMoments() {
    release();
    bossSeen = false;
    landedAt = -1;
    blow = undefined;
    captionLeft = 0;
    moment.classList.remove("on");
  }
  const ARRIVAL = 2.6;
  // Returns true while the battle should wait.
  function stageMoments(dt: number) {
    if (captionLeft > 0 && !game.paused) {
      captionLeft -= dt;
      if (captionLeft <= 0) moment.classList.remove("on");
    }
    if (preview || startMenu) return false;
    const boss = game.units.find((u) => u.id === UnitId.Warlord && u.hp > 0);
    if (boss && !bossSeen && !game.end) {
      bossSeen = true;
      sound.cue("boss");
      caption(
        "The Orc Warlord",
        "Interrupt his Slam with Stun, Freeze or Charge",
        ARRIVAL,
      );
      if (!calm.matches && !less.checked) {
        arrival = ARRIVAL;
        document.body.classList.add("cinema");
      }
    }
    if (arrival > 0 && boss) {
      if (game.paused) return true;
      arrival -= dt;
      if (arrival <= 0) release();
      else
        aim(
          boss.x - 0.6,
          boss.lane,
          2.1,
          Math.min(1, (ARRIVAL - arrival) / 0.6, arrival / 0.5),
        );
      return arrival > 0;
    }
    if (celebrate > 0 && blow && !calm.matches && !less.checked)
      aim(
        blow.x,
        blow.lane,
        1.9,
        Math.min(1, celebrate / 0.5, Math.max(0, (3 - celebrate) / 0.8)),
      );
    return false;
  }
  // The tap that skips the entrance must not also reach the battlefield.
  addEventListener(
    "pointerdown",
    (e) => {
      if (arrival <= 0 || game.paused) return;
      e.stopPropagation();
      captionLeft = Math.min(captionLeft, 0.01);
      release();
    },
    true,
  );
  const chief = document.querySelector<HTMLButtonElement>("#hero")!,
    chiefState = chief.querySelector("em")!;
  // Whole seconds until Attila can be placed or moved. Planning has no cooldown.
  function heroWait() {
    const { unit, move, respawn } = game.hero;
    if (unit && (game.prep || game.bossBreak)) return 0;
    return Math.max(0, Math.ceil(((unit ? move : respawn) - game.time) / Hz));
  }
  function chooseHero() {
    if (game.paused || game.end) return;
    hover = -1;
    confirming = false;
    moving = false;
    selected = game.hero.unit?.k ?? -1;
    choice = choice === UnitId.Attila || heroWait() ? -1 : UnitId.Attila;
    sync();
  }
  chief.onclick = chooseHero;
  chief.title = traits[UnitId.Attila] + " · " + how[UnitId.Attila];
  let startMenu = true,
    guide = true,
    used = false,
    errorUntil = 0;
  game.paused = true;
  const buttons = Array.from(cards.querySelectorAll("button"));
  buttons.forEach((b, id) => {
    b.title = traits[id] + " · " + how[id];
    b.onclick = (e) => {
      if (game.paused || game.end) return;
      // A hasty double click must not put the portrait back.
      if (e.detail > 1 && choice === id) return;
      hover = -1;
      moving = false;
      selected = -1;
      // Choosing it again for the next unit is a habit, not a wish to stop.
      choice = choice === id && !placed ? -1 : id;
      placed = false;
      confirming = false;
      sync();
    };
  });
  let counts = false,
    streak = 0;
  // Ends everything still playing from the battle before.
  function quiet() {
    clearMoments();
    starLeft = 0;
    lastVolley = -Infinity;
    celebrate = 0;
    moving = false;
  }
  function startBattle() {
    quiet();
    intelShown = "";
    hover = -1;
    const daily = ui.encounter.value === "daily" ? special() : undefined;
    game = battle(
      daily ? "Normal" : (difficulty.value as Difficulty),
      daily ? daily.mode : (ui.encounter.value as Encounter),
      rival.invitation.battle?.rules,
      daily,
    );
    // Older days can be replayed through a link, but no longer count.
    streak = 0;
    counts = daily?.day === today();
    moving = false;
    dress(game.mode, !!daily);
    upcoming.clear();
    for (const [second, , id] of game.schedule)
      if (id > 8 && !upcoming.has(id)) upcoming.set(id, second * 30);
    document.querySelector("#brand b")!.textContent = daily
      ? "Daily · " + dateOf(daily.day)
      : game.mode === "quick"
        ? "Attila’s Army"
        : names[game.mode];
    active = true;
    classes = 0;
    startMenu = false;
    used = false;
    guide = tutorial.checked;
    errorUntil = 0;
    welcome.hidden = true;
    choice = -1;
    select(-1);
    modal();
    reset.click();
    const friend = rival.invitation.battle;
    if (friend)
      caption(
        "Beat " + friend.score.toLocaleString("en"),
        friend.end + " · " + (6 - friend.spent.size) + " gates left",
        2.4,
      );
    else if (daily) caption(daily.twist.name, daily.twist.text, 4);
    document.querySelector("#brand small")!.textContent = friend
      ? "Beat " + friend.score.toLocaleString("en")
      : "Defenders";
  }
  begin.onclick = () => {
    audioStart();
    startBattle();
  };
  // Volley and Charge play in slow motion. Only the display slows down: the
  // battle takes the same steps, so scores and recordings are unaffected.
  let star: Unit | undefined,
    starLeft = 0,
    starTime = 1,
    lastVolley = -Infinity;
  function spotlight(u: Unit) {
    const chief = u.id === UnitId.Attila;
    if (!chief && u.id !== UnitId.Archer) return;
    sound.cue(chief ? "charge" : "volley");
    if (calm.matches || less.checked) return;
    // Several Archers in a row should not keep the battle crawling.
    if (!chief && performance.now() - lastVolley < 6000) return;
    if (!chief) lastVolley = performance.now();
    star = u;
    starLeft = starTime = chief ? 1.3 : 1.1;
  }
  ability.onclick = () => {
    const u = unitAt(selected);
    if (u && game.activate(u)) {
      spotlight(u);
      used = true;
      errorUntil = 0;
    } else errorUntil = game.time + 45;
    sync();
  };
  function update(el: HTMLElement, value: string) {
    if (el.textContent !== value) el.textContent = value;
  }
  function sync() {
    let d = unitAt(selected);
    marker.setEnabled(selected >= 0);
    if (selected >= 0) {
      place(marker, selected);
      marker.position.y = 0.065;
    }
    buttons.forEach((b, i) => b.classList.toggle("active", i === choice));
    chief.classList.toggle("active", choice === UnitId.Attila);
    const chosen = d?.id === UnitId.Attila;
    ability.hidden = !d;
    sell.hidden = !d || chosen;
    ui.upgrade.hidden = !d || chosen || !game.tactics;
    ui.move.hidden = !d || (!chosen && !game.tactics);
    ui.move.classList.toggle("active", moving || choice === UnitId.Attila);
    if (d) {
      update(
        label,
        roles[d.id] +
          " " +
          "★".repeat(d.rank ?? 0) +
          " · ".slice(d.rank ? 0 : 1) +
          Math.ceil(d.hp) +
          " HP · Range " +
          stats[d.id][4] +
          (sideRange[d.id] ? "/" + sideRange[d.id] : ""),
      );
      let wait = Math.max(0, Math.ceil((d.cd - game.time) / Hz));
      ability.disabled = wait > 0 || !!game.bossBreak;
      update(ability, powers[d.id] + (wait ? " · " + wait + "s" : ""));
      update(
        msg,
        game.time < errorUntil
          ? "No valid target in range"
          : (d.id === UnitId.Archer && !game.tactics
              ? "Fire " + might.volley + " rapid shots"
              : how[d.id]) +
              ([4, 5].includes(d.id)
                ? " · Blue 75% damage"
                : d.id === 7
                  ? " · Full healing"
                  : ""),
      );
      if (d.id === UnitId.Attila) {
        const pause = heroWait();
        if (choice === d.id) update(msg, "Tap a free cell to send him there.");
        else if (game.time >= errorUntil)
          update(
            msg,
            "Aura +" +
              auraOf(game) +
              "% attack speed · Charge hits 3 cells ahead",
          );
        ui.move.disabled = pause > 0;
        update(ui.move, pause ? "Move · " + pause + "s" : "Move");
        return;
      }
      const running = (d.travel ?? 0) > game.time,
        rank = d.rank ?? 0,
        price = upgradeCost(d.id),
        rest =
          game.prep || game.bossBreak
            ? 0
            : Math.max(0, Math.ceil(((d.moved ?? 0) - game.time) / Hz));
      if (moving) update(msg, "Tap a free cell to send him there.");
      else if (placed && choice === d.id)
        update(msg, "Tap another cell to place one more.");
      else if (rank < growth.ranks && ui.upgrade.matches(":hover"))
        update(msg, "Upgrade: +50% health, damage and healing.");
      ui.upgrade.disabled =
        rank >= growth.ranks || game.gold < price || running;
      update(
        ui.upgrade,
        rank >= growth.ranks ? "Max rank" : "Upgrade " + price,
      );
      ui.upgrade.title = "+50% health, damage and healing";
      ui.move.disabled = rest > 0 || running;
      update(ui.move, rest ? "Move · " + rest + "s" : "Move");
      update(
        sell,
        (confirming ? "Confirm +" : "Remove +") +
          Math.floor((stats[d.id][1] + rank * price) / 2),
      );
    } else {
      update(
        label,
        choice >= 0
          ? roles[choice] + " · Range " + stats[choice][4]
          : game.prep
            ? "Protect lanes " + guideOf(game).lanes
            : "Hold the village",
      );
      update(
        msg,
        choice >= 0
          ? traits[choice] + ". Tap a cell."
          : game.prep
            ? "Choose a portrait, then tap a cell."
            : "Each gate stops one breach.",
      );
    }
  }
  skipGuide.onclick = () => (guide = false);

  undo.onclick = () => {
    if (game.undo()) select(-1);
  };
  sell.onclick = () => {
    if (game.paused || game.end) return;
    if (confirming) {
      game.sell(unitAt(selected)!);
      select(-1);
    } else {
      confirming = true;
      sync();
    }
  };
  ui.move.onclick = () => {
    if (game.paused || game.end) return;
    if (unitAt(selected)?.id === UnitId.Attila) return chooseHero();
    confirming = false;
    hover = -1;
    choice = -1;
    placed = false;
    moving = !moving;
    sync();
  };
  ui.upgrade.onclick = () => {
    if (game.upgrade(unitAt(selected))) sound.cue("order");
    sync();
  };
  call.onclick = () => {
    game.call();
    sync();
  };
  function modal() {
    shade.hidden = !(game.paused || game.end);
    resume.hidden = !!game.end;
    result.textContent = game.end || "Paused";
    const friend = rival.invitation.battle;
    if (game.end && friend) result.textContent = verdict(game, friend);
    if (!shade.hidden) showReport(game, friend);
    ui.share.hidden = !game.end;
    ui.share.textContent = friend
      ? "Challenge back"
      : game.daily
        ? "Share result"
        : "Challenge a friend";
    ui.shareStatus.textContent = "";
    ui.shareText.hidden = true;
    summary.textContent =
      titleOf(game) +
      " · " +
      game.kills +
      " defender kills · " +
      (6 - game.spent.size) +
      " gates remaining";
    if (game.end) {
      record(game.end);
      let best = game.score;
      const medal = game.daily
        ? medalOf(6 - game.spent.size, game.end === "Village defended")
        : 0;
      try {
        if (!game.daily) best = saveBest(game, localStorage);
        else if (counts) {
          // Once per battle, although this panel can open again.
          counts = false;
          const now = saveDaily(game, localStorage);
          best = now.played!.score;
          streak = now.streak;
          dispatchEvent(new Event("daily"));
        }
      } catch {}
      summary.textContent += " · Score " + game.score + " · Best " + best;
      if (medal) summary.textContent += " · " + medals[medal] + " medal";
      if (streak > 1) summary.textContent += " · 🔥 " + streak + " days";
    }
    retry.textContent = game.end ? "Play again" : "Restart";
  }
  ui.share.onclick = async () => {
    const score = game.score.toLocaleString("en"),
      friend = rival.invitation.battle;
    const message = game.daily
      ? brag(game, streak) + "\nCan you beat me? " + challengeURL(game)
      : (friend && beats(game, friend) > 0
          ? "I beat your score with " + score + " points"
          : "I scored " + score + " points") +
        " in Attila’s Army (" +
        names[game.mode] +
        ", " +
        game.level +
        "). Can you beat me? " +
        challengeURL(game);
    try {
      await navigator.clipboard.writeText(message);
      ui.shareStatus.textContent =
        "Challenge copied. Paste it into a message to your friend.";
    } catch {
      ui.shareText.value = message;
      ui.shareText.hidden = false;
      ui.shareText.select();
      ui.shareStatus.textContent =
        "Copy this message and send it to your friend.";
    }
  };
  pause.onclick = () => {
    if (!game.end) {
      game.paused = true;
      modal();
    }
  };
  resume.onclick = () => {
    game.paused = false;
    modal();
  };
  retry.onclick = () => {
    record("Restarted");
    startMenu = true;
    shade.hidden = true;
    welcome.hidden = false;
  };
  function suspendGame() {
    sound.set(false);
    if (!startMenu && !game.paused) pause.click();
  }
  function restoreAudio() {
    if (!document.hidden && (preview || !startMenu)) audioStart();
  }
  document.addEventListener("freeze", suspendGame);
  document.addEventListener("resume", restoreAudio);
  document.onvisibilitychange = () =>
    document.hidden ? suspendGame() : restoreAudio();
  onkeydown = (e) => {
    if (preview && e.key === "Escape") exitPreview.click();
    else if (e.key === "Escape" && armed()) putBack();
    else if (!startMenu && e.key === "Escape")
      (game.paused ? resume : pause).click();
  };
  const armed = () => choice >= 0 || moving;
  function putBack() {
    choice = -1;
    moving = false;
    placed = false;
    sync();
  }
  function touchPick(x: number, y: number) {
    let k = pick(x, y);
    if (choice < 0 && !moving && k >= 0)
      for (let u of game.units)
        if (u.hp && !isEnemy(u.id)) {
          const { x: ux, lane } = shown(u);
          let p = project(ux, 0.54, lane - 2.5);
          if (Math.hypot(p.x - x, p.y - y) < 17 * zoom) return u.k;
        }
    return k;
  }
  function hud() {
    showIntel();
    if (preview) return;
    const placement = game.placement;
    undo.hidden = !placement || game.paused || !!game.end;
    if (placement)
      update(
        undo,
        "↶ Undo " +
          roles[placement.unit.id] +
          " · " +
          Math.ceil(placement.remaining / Hz) +
          "s",
      );
    if (clearProgress.max !== game.schedule.length)
      clearProgress.max = game.schedule.length;
    if (clearProgress.value !== game.cleared)
      clearProgress.value = game.cleared;
    const boss = game.units.find((u) => u.id === 14 && u.hp);
    bossPanel.hidden = !boss;
    if (boss) {
      update(
        bossName,
        "Orc Warlord  ·  " + Math.ceil(boss.hp) + " / " + boss.max + " HP",
      );
      if (bossHealth.max !== boss.max) bossHealth.max = boss.max;
      if (bossHealth.value !== boss.hp) bossHealth.value = boss.hp;
    }
    const countdown = game.prep || game.bossBreak;
    const secs = countdown
      ? Math.ceil(countdown / Hz)
      : Math.floor(game.time / Hz);
    update(
      timer,
      Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"),
    );
    update(
      phase,
      game.bossBreak
        ? "Plan · Lane 4"
        : game.prep
          ? "Prepare"
          : "Wave " + (game.stage + 1) + " / 6",
    );
    update(wave, ((game.speed * Hz) / 30).toFixed(2) + "×");
    update(gold, String(game.gold));
    if (call.hidden !== !countdown) call.hidden = !countdown;
    update(call, game.bossBreak ? "Start boss now" : "Call first wave");
    buttons.forEach((b, i) => {
      const away = !!game.daily?.missing.includes(i),
        disabled = away || game.gold < stats[i][1];
      b.classList.toggle("away", away);
      if (b.disabled !== disabled) b.disabled = disabled;
    });
    const rest = heroWait(),
      down = !game.hero.unit && rest > 0;
    update(
      chiefState,
      down
        ? "Returns " + rest + "s"
        : !game.hero.unit
          ? "Free"
          : rest
            ? "Move " + rest + "s"
            : "Move ready",
    );
    chief.disabled = down;
    chief.classList.toggle("down", down);
    chief.style.setProperty(
      "--rest",
      String(down ? (rest * Hz) / hero.respawn : 0),
    );
    let allies = game.units.filter((u) => u.id < 8 && u.hp);
    const hideLesson =
      !guide ||
      used ||
      game.time > 1800 ||
      startMenu ||
      game.paused ||
      !!game.end;
    if (lesson.hidden !== hideLesson) lesson.hidden = hideLesson;
    update(
      lessonText,
      game.prep
        ? choice >= 0
          ? "Tap a highlighted lane to deploy."
          : allies.length < 3
            ? guideOf(game).hint
            : !game.hero.unit
              ? "Place Attila for free. Defenders beside him attack faster."
              : "Call the first wave or wait for the countdown."
        : allies.some((u) => u.cd <= game.time)
          ? "Select a ✦ defender and tap its ability when a target is in range."
          : game.tactics && game.gold >= 150 && allies.length > 2
            ? "Spare gold? Select a defender to upgrade or move him."
            : "Abilities charge for about 8 seconds during combat.",
    );
    if (selected >= 0 && !sell.hidden) {
      if (unitAt(selected)) sync();
      else select(-1);
    }
    if (selected < 0 && game.time === 1) sync();

    const until = starts[game.stage + 1] * 30 - game.time;
    if (game.bossBreak) {
      update(threat, "Warlord · Lane 4 · Deploy magic now");
    } else if (!game.prep && until > 0 && until <= 5 * Hz) {
      update(
        threat,
        (game.stage === 4 ? "Planning break" : "Wave " + (game.stage + 2)) +
          " in " +
          Math.ceil(until / Hz) +
          "s",
      );
    } else {
      update(
        threat,
        game.prep
          ? guideOf(game).opening
          : boss
            ? "Lane 4 · Resists arrows · Use magic"
            : game.stage === 4
              ? "Lane 4 boss resists arrows · Use magic"
              : game.stage === 5
                ? "Clear remaining enemies"
                : game.cleared +
                  " / " +
                  game.schedule.length +
                  " cleared · " +
                  guideOf(game).waves[game.stage],
      );
    }
    if (
      game.end &&
      !startMenu &&
      shade.hidden &&
      (game.end !== "Village defended" || celebrate > 3.2)
    )
      modal();
  }

  watch.onclick = async () => {
    watch.disabled = begin.disabled = true;
    watch.textContent = "Loading combat preview…";
    try {
      await loadAll();
      watch.textContent = "Watch combat preview";
    } catch {
      watch.textContent = "Retry combat preview";
      return;
    } finally {
      watch.disabled = false;
      begin.disabled = !ui.encounter.value;
    }
    audioStart();
    quiet();
    preview = true;
    shade.hidden = true;
    welcome.hidden = true;
    document.body.classList.add("watching");
    game = previewScene();
    dress(game.mode);
    selected = choice = -1;
    marker.setEnabled(false);
    zoom = 1.68;
    focus.set(0.3, 0.4, 0.18);
    fit();
  };
  exitPreview.onclick = () => {
    preview = false;
    quiet();
    dressMenu();
    game = battle();
    game.paused = true;
    document.body.classList.remove("watching");
    welcome.hidden = false;
    reset.click();
  };

  soundSwitch.onclick = () => {
    audioOn.checked = !audioOn.checked;
    audioStart();
    soundSwitch.textContent = audioOn.checked ? "Sound on" : "Sound off";
  };
  audioOn.addEventListener(
    "change",
    () =>
      (soundSwitch.textContent = audioOn.checked ? "Sound on" : "Sound off"),
  );
  bindPointer(
    field,
    hint,
    pick,
    touchPick,
    title,
    select,
    (k) => (hover = k),
    (dx, dy) => {
      let s = (2 * camera.orthoTop!) / innerHeight;
      focus.x -=
        s * (dx * Math.cos(angle) + (dy * Math.sin(angle)) / Math.sin(elev));
      focus.z -=
        s * (-dx * Math.sin(angle) + (dy * Math.cos(angle)) / Math.sin(elev));
      fit();
    },
    armed,
    putBack,
  );
  function magnify(t: number) {
    zoom = Math.max(0.85, Math.min(3, zoom * t));
    if (selected >= 0 && t > 1) focus.copyFrom(tiles[selected]);
    fit();
  }
  plus.onclick = () => magnify(1.25);
  minus.onclick = () => magnify(0.8);
  field.onwheel = (e) => magnify(e.deltaY < 0 ? 1.1 : 1 / 1.1);
  reset.onclick = () => {
    focus.set(-1.08, 0, 0);
    zoom = 1;
    angle = -0.646;
    elev = 0.524;
    fit();
  };

  const graphics = graphicsMode(
    document.querySelector<HTMLSelectElement>("#graphics")!,
    (low) => {
      engine.setHardwareScalingLevel(low ? 1.4 : 1);
      forest.setEnabled(!low);
      for (const v of visuals.values()) v.shadow.setEnabled(!low);
      fit();
    },
  );
  window.onresize = () => {
    engine.resize();
    bar.width = innerWidth;
    bar.height = innerHeight;
    fit();
  };
  window.onresize(new UIEvent("resize"));
  sync();
  let accum = 0;
  const opened = performance.now();
  // Load each enemy 20 seconds before its first appearance. Never simulate an invisible enemy.
  const upcoming = new Map<number, number>();
  let retryAt = 0;
  function ready() {
    let blocked = false;
    for (const [id, tick] of upcoming) {
      if (templates[id] || game.time < tick - 20 * Hz) continue;
      if (performance.now() >= retryAt)
        void loadModel(id).catch(() => {
          retryAt = performance.now() + 2000;
        });
      if (game.time + Math.max(1, Math.floor(accum)) > tick) blocked = true;
    }
    return !blocked;
  }
  let slamSeen = -1000,
    breakSeen = -1000;
  function noteEvents(finished: boolean) {
    const boss = game.units.find((u) => u.id === UnitId.Warlord);
    if (boss && boss.flash === game.time && slamSeen !== game.time) {
      slamSeen = game.time;
      sound.cue("slam");
    }
    if (boss?.broke && boss.broke !== breakSeen) {
      breakSeen = boss.broke;
      sound.cue("break");
    }
    if (finished && game.end === "Village defended") {
      blow = game.units
        .filter((u) => isEnemy(u.id) && u.dead !== null)
        .sort((a, b) => b.dead! - a.dead!)[0];
      sound.cue("win");
      caption(
        "Village defended",
        game.kills + (game.kills === 1 ? " enemy" : " enemies") + " defeated",
        3,
      );
    }
  }
  engine.runRenderLoop(() => {
    if (document.hidden) return;
    if (!game.paused && !game.end) graphics.sample(engine.getDeltaTime());
    const elapsed = Math.min(0.5, engine.getDeltaTime() / 1000);
    if (stageMoments(elapsed)) accum = 0;
    else {
      const slow = starLeft > 0 && !game.end;
      accum += elapsed * Hz * (slow ? 0.36 : 1);
      if (slow && !game.paused) starLeft -= elapsed;
    }
    if (!preview && !startMenu && !game.paused && !ready()) {
      accum = 0;
      load.hidden = false;
      update(load, "Waiting for reinforcements… Retrying download.");
      return;
    }
    while (accum >= 1) {
      if (preview) {
        if (previewOver(game)) game = previewScene();
        const cue = stagePreview(game);
        if (cue) {
          caption(cue.title, cue.detail, 2);
          if (cue.star) spotlight(cue.star);
        }
      }
      const ended = game.end;
      game.tick();
      accum--;
      if (!preview) noteEvents(!ended && !!game.end);
    }
    for (let [u, v] of visuals)
      if (!game.units.includes(u)) {
        v.body.material?.dispose();
        v.body.dispose();
        v.shadow.dispose();
        visuals.delete(u);
      }
    sceneTime =
      game.time +
      // The final blow plays out in slow motion after the result is decided.
      (game.end === "Village defended"
        ? Math.min(19, celebrate * 13)
        : game.paused || game.end || game.bossBreak
          ? 0
          : accum);
    if (game.end === "Village defended")
      celebrate += engine.getDeltaTime() / 1000;
    sound.tick(game);
    for (const pool of flights.values()) pool.used = 0;
    game.units.forEach(animateUnit);
    for (const pool of flights.values())
      for (let j = pool.used; j < pool.items.length; j++)
        pool.items[j].setEnabled(false);
    gates.forEach((g, lane) => {
      const lit = !game.spent.has(lane);
      if (lit !== g.isEnabled()) g.setEnabled(lit);
    });
    flags.forEach(
      (flag, i) =>
        (flag.rotation.y =
          less.checked || graphics.low
            ? 0
            : 0.22 * Math.sin(game.clock * 0.118 + i)),
    );
    scene.render();
    paintBattle(ctx, project, tiles, game, {
      choice: moving ? (unitAt(selected)?.id ?? -1) : choice,
      selected,
      hover,
      zoom,
      sceneTime,
      preview,
      less: less.checked || graphics.low,
      chimneys,
      at: shown,
      landed: landedAt > 0 ? (performance.now() - landedAt) / 1000 - 0.26 : -1,
      won: celebrate,
      star: starLeft > 0 && !game.end ? star : undefined,
      focus: Math.min(1, (starTime - starLeft) / 0.12, starLeft / 0.3),
    });
    hud();
    if (!load.hidden && !ground.isReady(true)) {
      if (performance.now() - opened > 12000)
        update(
          load,
          "The battlefield could not be drawn. Please reload the page.",
        );
    } else if (!load.hidden) {
      load.hidden = true;
      if (startMenu && !preview) welcome.hidden = false;
    }
  });
}
