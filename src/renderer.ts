import { graphicsMode } from "./graphics";
import { bindPointer } from "./input";
import { paintBattle } from "./effects";

import * as B from "./engine";
import { templates, loadAll, loadModel } from "./models";
import { schedule } from "./config";
import type { controls } from "./boot";
import { roles, stats, sideRange, powers, traits, how } from "./config";
import { battle } from "./battle";
import { previewScene, stagePreview } from "./preview";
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
  light.intensity = 1.05;
  light.groundColor = new B.Color3(0.52, 0.49, 0.59);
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
  function home(x: number, z: number, s: number, c: number) {
    let w = 1.26 * s;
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
  for (let j = 0; j < 6; j++) {
    let z = j - 2.5;
    solid(-5.52, -0.065, z, 0.78, 0.26, 0.88, 0x847766, 8);
    solid(-5.52, 0.18, z, 0.67, 0.4, 0.68, 0x344c51, 8, 0.78);
    solid(-5.52, 0.56, z, 0.69, 0.077, 0.69, 0xf2bc59, 8);
    solid(-5.48, 0.63, z, 0.46, 0.315, 0.49, 0x34615c, 6, 0.86);
    solid(-5.231, 0.653, z, 0.33, 0.15, 0.325, 0x427573, 6);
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
  }
  for (let z of [-3.23, 3.23]) {
    for (let i = 0; i < 24; i++)
      solid(i * 0.452 - 5.3, -0.068, z, 0.426, 0.068, 0.223, 0xbba16c);
    for (let x of [-5.47, 5.22]) {
      solid(x, 0, z, 0.059, 1.56, 0.059, 0x714931);
      solid(x, 1.54, z, 0.14, 0.18, 0.14, 0xffce63, 6, 0.1);
      solid(x - 0.234, 1, z, 0.46, 0.484, 0.038, x < 0 ? 0x287a9f : 0xce4131);
      solid(x - 0.235, 1.17, z, 0.105, 0.17, 0.051, 0xffdd75);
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
  mesh("Briar Glen", P, C, I, N);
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
    return "Lane " + (1 + Math.floor(k / 10)) + " · Cell " + ((k % 10) + 1);
  }
  let hover = -1;
  let classes = 0,
    active = false;
  function record(result: string) {
    if (!active) return;
    active = false;
    if (consent.checked)
      report({
        kind: "stats",
        level: game.level,
        result,
        minute: Math.floor(game.time / 1800),
        classes,
      }).catch(() => {});
  }
  addEventListener("pagehide", () => record("Left early"));
  let game = battle(),
    choice = -1,
    confirming = false,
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
vec3 c=base*(vec3(.65,.68,.78)+vec3(.57,.51,.39)*key)+glint*.21+rim*vec3(.115,.12,.105)+flash;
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
    };
  }
  let dark = new B.StandardMaterial("shadow", scene),
    shadeTex = new B.DynamicTexture("soft", 128, scene, false);
  let sc = shadeTex.getContext(),
    grad = sc.createRadialGradient(64, 64, 5, 64, 64, 64);
  grad.addColorStop(0, "#10142ad9");
  grad.addColorStop(0.52, "#17202988");
  grad.addColorStop(1, "#17202900");
  sc.fillStyle = grad;
  sc.fillRect(0, 0, 128, 128);
  shadeTex.update();
  shadeTex.hasAlpha = true;
  dark.diffuseTexture = shadeTex;
  dark.useAlphaFromDiffuseTexture = true;
  dark.specularColor = B.Color3.Black();
  function animateUnit(u: Unit) {
    if (!visuals.has(u)) visuals.set(u, createBody(u));
    let v = visuals.get(u)!,
      { body, shadow, pose } = v,
      { frames, sz } = templates[u.id],
      t = sceneTime - u.attack,
      age = game.clock - v.start,
      hit = sceneTime - u.hit;
    let first = 0,
      phase = (((game.clock + accum + u.x * 14 + 150) % 84) / 84) * 31;
    if (u.dead !== null) {
      first = 56;
      phase = Math.min(23, (sceneTime - u.dead) * 1.24);
    } else if (celebrate && u.id < 8) {
      first = 116;
      phase = (celebrate * 26) % 27;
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
    } else if (t < 18) {
      first = 32;
      phase = (t * 23) / 18;
    } else if (hit < 9) {
      first = 104;
      phase = (hit * 11) / 9;
    } else if (u.walk) {
      first = 80;
      phase = (((sceneTime * game.speed + u.lane * 4) % 30) / 30) * 23;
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
    let dir = u.id >= 8 ? -1 : 1,
      thrust = t < 15 ? Math.sin((t * Math.PI) / 15) * 0.086 : 0;
    body.position.set(u.x + dir * thrust, 0.057, u.lane - 2.5);
    body.rotation.y +=
      ((u.id >= 8 ? -1.31 : t < 18 ? 1.32 : 0.81) - body.rotation.y) * blend;
    body.scaling.setAll(
      0.448 *
        (age < 10
          ? 0.8 + 0.2 * Math.min(1, age / 6) + 0.07 * Math.sin(age * 0.314)
          : 1),
    );
    shadow.position.set(u.x + 0.045, 0.059, u.lane - 2.52);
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
    game.units.find((u) => u.k === k && u.id < 8 && u.hp);
  function select(k: number) {
    if (preview) return;
    if (game.paused || game.end) return;
    confirming = false;
    selected = k;
    let d = unitAt(k);
    if (d) {
      choice = -1;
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
      choice = -1;
      hover = -1;
    }
    sync();
  }
  let startMenu = true,
    guide = true,
    used = false,
    errorUntil = 0;
  game.paused = true;
  const buttons = Array.from(cards.querySelectorAll("button"));
  buttons.forEach((b, id) => {
    b.title = traits[id] + " · " + how[id];
    b.onclick = () => {
      if (game.paused || game.end) return;
      hover = -1;
      selected = -1;
      choice = choice === id ? -1 : id;
      confirming = false;
      sync();
    };
  });
  function startBattle() {
    celebrate = 0;
    hover = -1;
    game = battle(difficulty.value as Difficulty);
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
  }
  begin.onclick = () => {
    audioStart();
    startBattle();
  };
  ability.onclick = () => {
    if (game.activate(unitAt(selected))) {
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
    ability.hidden = sell.hidden = !d;
    if (d) {
      update(
        label,
        roles[d.id] +
          " · " +
          Math.ceil(d.hp) +
          " HP · Range " +
          stats[d.id][4] +
          (sideRange[d.id] ? "/" + sideRange[d.id] : ""),
      );
      let wait = Math.max(0, Math.ceil((d.cd - game.time) / 30));
      ability.disabled = wait > 0;
      update(ability, powers[d.id] + (wait ? " · " + wait + "s" : ""));
      update(
        msg,
        game.time < errorUntil
          ? "No valid target in range"
          : how[d.id] +
              ([4, 5].includes(d.id)
                ? " · Blue 75% damage"
                : d.id === 7
                  ? " · Full healing"
                  : ""),
      );
      update(
        sell,
        (confirming ? "Confirm +" : "Remove +") + stats[d.id][1] / 2,
      );
    } else {
      update(
        label,
        choice >= 0
          ? roles[choice] + " · Range " + stats[choice][4]
          : game.prep
            ? "Protect lanes 2, 4 and 6"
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
  call.onclick = () => {
    game.call();
    sync();
  };
  function modal() {
    shade.hidden = !(game.paused || game.end);
    resume.hidden = !!game.end;
    result.textContent = game.end || "Paused";
    summary.textContent =
      game.kills +
      " defender kills · " +
      (6 - game.spent.size) +
      " gates remaining";
    if (game.end) {
      record(game.end);
      let best = game.score,
        gates = 6 - game.spent.size;
      try {
        let old = JSON.parse(
          localStorage.getItem("briar-v6-" + game.level) || "null",
        );
        if (
          !old ||
          old.score < best ||
          (old.score === best && old.gates < gates)
        )
          localStorage.setItem(
            "briar-v6-" + game.level,
            JSON.stringify({ score: best, gates }),
          );
        else best = old.score;
      } catch {}
      summary.textContent += " · Score " + game.score + " · Best " + best;
    }
    retry.textContent = game.end ? "Play again" : "Restart";
  }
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
    else if (!startMenu && e.key === "Escape")
      (game.paused ? resume : pause).click();
  };
  function touchPick(x: number, y: number) {
    let k = pick(x, y);
    if (choice < 0 && k >= 0)
      for (let u of game.units)
        if (u.hp && u.id < 8) {
          let p = project(u.x, 0.54, u.lane - 2.5);
          if (Math.hypot(p.x - x, p.y - y) < 17 * zoom) return u.k;
        }
    return k;
  }
  function hud() {
    if (preview) return;
    let secs = game.prep
      ? Math.ceil(game.prep / 30)
      : Math.ceil((9000 - game.time) / 30);
    update(
      timer,
      Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"),
    );
    update(phase, game.prep ? "Prepare" : "Wave " + (game.stage + 1) + " / 6");
    update(wave, game.prep ? "1.10×" : game.speed.toFixed(2) + "×");
    update(gold, String(game.gold));
    if (call.hidden !== !game.prep) call.hidden = !game.prep;
    buttons.forEach((b, i) => {
      const disabled = game.gold < stats[i][1];
      if (b.disabled !== disabled) b.disabled = disabled;
    });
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
            ? "Try Archers in lanes 2 and 4, then a Swordsman in lane 6."
            : "Call the first wave or wait for the countdown."
        : allies.some((u) => u.cd <= game.time)
          ? "Select a ✦ defender and tap its ability when a target is in range."
          : "Abilities charge for 10 seconds during combat.",
    );
    if (selected >= 0 && !sell.hidden) sync();
    if (selected < 0 && game.time === 1) sync();

    let boss = game.units.find((u) => u.id === 14 && u.hp);
    update(
      threat,
      game.prep
        ? "8 goblins · Lanes 2, 4, 6"
        : boss
          ? "Orc Warlord · " +
            Math.ceil(boss.hp) +
            " HP · Lane 4 · Resists arrows"
          : game.stage === 4
            ? "Lane 4 boss resists arrows · Use magic"
            : game.stage === 5
              ? "Clear remaining enemies"
              : game.cleared +
                " / 73 cleared · " +
                [
                  "Goblins",
                  "Orc reinforcements",
                  "Enemy archers",
                  "Troll shamans",
                  "Trolls",
                ][game.stage],
    );
    if (
      game.end &&
      shade.hidden &&
      (game.end !== "Village defended" || celebrate > 1.1)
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
      watch.disabled = begin.disabled = false;
    }
    audioStart();
    preview = true;
    welcome.hidden = true;
    document.body.classList.add("watching");
    game = previewScene();
    selected = -1;
    marker.setEnabled(false);
    zoom = 1.68;
    focus.set(0.3, 0.4, 0.18);
    fit();
  };
  exitPreview.onclick = () => {
    preview = false;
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
  // Load each enemy 20 seconds before its first appearance. Never simulate an invisible enemy.
  const upcoming = new Map<number, number>();
  for (const [second, , id] of schedule)
    if (id > 8 && !upcoming.has(id)) upcoming.set(id, second * 30);
  let retryAt = 0;
  function ready() {
    let blocked = false;
    for (const [id, tick] of upcoming) {
      if (templates[id] || game.time < tick - 600) continue;
      if (performance.now() >= retryAt)
        void loadModel(id).catch(() => {
          retryAt = performance.now() + 2000;
        });
      if (game.time + Math.max(1, Math.floor(accum)) > tick) blocked = true;
    }
    return !blocked;
  }
  engine.runRenderLoop(() => {
    if (document.hidden) return;
    if (!game.paused && !game.end) graphics.sample(engine.getDeltaTime());
    accum += Math.min(0.5, engine.getDeltaTime() / 1000) * 30;
    if (!preview && !startMenu && !game.paused && !ready()) {
      accum = 0;
      load.hidden = false;
      update(load, "Waiting for reinforcements… Retrying download.");
      return;
    }
    while (accum >= 1) {
      if (preview) {
        if (game.time >= 660) game = previewScene();
        stagePreview(game);
      }
      game.tick();
      accum--;
    }
    for (let [u, v] of visuals)
      if (!game.units.includes(u)) {
        v.body.material?.dispose();
        v.body.dispose();
        v.shadow.dispose();
        visuals.delete(u);
      }
    sceneTime = game.time + (game.paused || game.end ? 0 : accum);
    if (game.end === "Village defended")
      celebrate += engine.getDeltaTime() / 1000;
    sound.tick(game);
    game.units.forEach(animateUnit);
    scene.render();
    paintBattle(ctx, project, tiles, game, {
      choice,
      selected,
      hover,
      zoom,
      sceneTime,
      preview,
      less: less.checked || graphics.low,
    });
    hud();
    if (!load.hidden) {
      load.hidden = true;
      if (startMenu && !preview) welcome.hidden = false;
    }
  });
}
