import {
  bossLane,
  covers,
  hero,
  inAura,
  isEnemy,
  powers,
  slam,
  might,
  UnitId,
} from "./config";
import { terrain } from "./encounters";
import type { Battle, Unit } from "./types";
type Point = { x: number; y: number };
export function paintBattle(
  ctx: CanvasRenderingContext2D,
  project: (x: number, y: number, z: number) => Point,
  tiles: { x: number; z: number }[],
  game: Battle,
  view: {
    choice: number;
    selected: number;
    hover: number;
    zoom: number;
    sceneTime: number;
    preview: boolean;
    less: boolean;
    chimneys: { x: number; y: number; z: number }[];
    // Where a unit is drawn while it runs or is pushed back.
    at: (u: Unit) => { x: number; lane: number };
    // Seconds since Attila landed and since victory, or negative.
    landed: number;
    won: number;
    // Whose ability plays in slow motion, and how strongly (0 to 1).
    star?: Unit;
    focus: number;
  },
) {
  const {
    choice,
    selected,
    hover,
    zoom,
    sceneTime,
    preview,
    less,
    at,
    landed,
    won,
  } = view;
  const unitAt = (k: number) =>
    game.units.find((u) => u.k === k && !isEnemy(u.id) && u.hp);
  function rangePaint() {
    let d: Pick<Unit, "id" | "x" | "lane"> | undefined = unitAt(selected);
    if (choice >= 0 && hover >= 0)
      d = { id: choice, x: (hover % 10) - 4.5, lane: Math.floor(hover / 10) };
    if (!d || preview) return;
    for (let v of tiles) {
      let dx = v.x - d.x,
        dz = v.z - d.lane + 2.5,
        origin = !dx && !dz;
      const chief = d.id === UnitId.Attila,
        lunge = chief && !dz && dx > 0 && dx <= hero.chargeReach;
      if (!origin && !(chief ? inAura(dx, dz) || lunge : covers(d.id, dx, dz)))
        continue;
      let color = origin
        ? "#fff5b0"
        : chief
          ? inAura(dx, dz)
            ? "#ffce4d"
            : "#ff9155"
          : d.id === 7
            ? "#3ef6ac"
            : dz
              ? "#58dfff"
              : "#ffce4d";
      ctx.beginPath();
      for (let [x, z] of [
        [-0.46, -0.46],
        [0.46, -0.46],
        [0.46, 0.46],
        [-0.46, 0.46],
      ]) {
        let a = project(v.x + x, 0.07, v.z + z);
        ctx.lineTo(a.x, a.y);
      }
      ctx.closePath();
      ctx.fillStyle = color + (chief ? (origin ? "18" : "3c") : "62");
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = origin ? 3 : 1.6;
      ctx.stroke();
    }
  }

  const ember = "#ff682a",
    frost = "#44ccff",
    mint = "#48ec9e",
    golden = "#ffcf60";
  function glow(p: Point, r: number, c: string, power = 1) {
    let g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, "#fffce7");
    g.addColorStop(0.24, c);
    g.addColorStop(1, c + "00");
    ctx.save();
    ctx.globalAlpha *= power;
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
    ctx.restore();
  }
  function diamond(p: Point, r: number, c: string) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - r * 1.6);
    ctx.lineTo(p.x + r * 0.57, p.y);
    ctx.lineTo(p.x, p.y + r * 1.6);
    ctx.lineTo(p.x - r * 0.57, p.y);
    ctx.fill();
  }
  function aura(p: Point, r: number, c: string, t: number) {
    ctx.save();
    ctx.strokeStyle = c;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 7;
    ctx.shadowColor = c;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.49, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      let a = t * 0.04 + (i * Math.PI) / 4;
      diamond(
        { x: p.x + r * Math.cos(a), y: p.y + r * 0.49 * Math.sin(a) },
        3,
        c,
      );
    }
    ctx.restore();
  }
  function sparks(p: Point, c: string, t: number, n = 15) {
    if (less) return;
    if (t < 0 || t >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    glow(p, 35 * (1 - t) + 7, c, 0.87);
    for (let i = 0; i < n; i++) {
      let a = i * 2.4,
        r = (23 + (i % 6) * 7) * t * zoom,
        x = p.x + Math.cos(a) * r,
        y = p.y + Math.sin(a) * r * 0.79 + 21 * t * t - 18 * t;
      line(
        { x, y },
        { x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6 },
        i % 3 ? c : "#fff8cc",
        2.4,
      );
    }
    ctx.restore();
  }
  function bolt(a: Point, b: Point, c: string) {
    let q = a;
    for (let j = 1; j <= 13; j++) {
      let p = {
        x:
          a.x +
          ((b.x - a.x) * j) / 13 +
          (j === 13 ? 0 : Math.sin(j * 72 + game.time) * 8),
        y:
          a.y +
          ((b.y - a.y) * j) / 13 +
          (j === 13 ? 0 : Math.cos(j * 16 + game.time) * 12),
      };
      line(q, p, c + "66", 9);
      line(q, p, "#efffff", 2);
      q = p;
    }
  }
  function fx() {
    if (less) {
      ctx.save();
      ctx.globalAlpha = 0.48;
    }
    for (let u of game.units) {
      let z = at(u).lane - 2.5,
        p = project(at(u).x, 0.51, z),
        feet = project(at(u).x, 0.09, z),
        t = sceneTime - u.attack,
        id = u.id,
        dir = !isEnemy(id) ? 1 : -1;
      let co = id === 4 ? ember : id === 5 ? frost : id === 7 ? mint : golden;
      if (u.dead !== null) {
        sparks(p, co, (sceneTime - u.dead) / 18);
        continue;
      }
      if (u.slow > game.time || u.stop > game.time) {
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * i) / 3;
          line(
            feet,
            project(
              at(u).x + 0.31 * Math.cos(a),
              0.069,
              z + 0.31 * Math.sin(a),
            ),
            "#a6f6ff",
            2,
          );
        }
      }
      if (id === 14 && t >= 0 && t < 8)
        aura(feet, (24 + t * 2) * zoom, "#ff572a", sceneTime);
      if (u.k >= 0 && u.k === selected)
        aura(feet, 28 * zoom, golden, game.clock);
      if (u.guard > game.time) {
        aura(feet, 30 * zoom, golden, sceneTime);
        ctx.save();
        ctx.fillStyle = "#ffcb582c";
        ctx.strokeStyle = "#ffefafa8";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 34 * zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (u.stun > game.time) {
        for (let i = 0; i < 3; i++) {
          let q = i * 2.094 + sceneTime * 0.17;
          diamond(
            project(at(u).x + 0.31 * Math.cos(q), 1.2, z + 0.28 * Math.sin(q)),
            5,
            golden,
          );
        }
      } else if (u.stop > game.time || u.slow > game.time) {
        aura(feet, 25 * zoom, frost, sceneTime);
        for (let i = -2; i <= 2; i++) {
          let x = feet.x + i * 8 * zoom,
            y = feet.y + Math.cos(i) * 6 * zoom,
            h =
              (u.stop > game.time
                ? 12 + 12 * Math.abs(Math.sin(i * 2 + 0.6))
                : 5) * zoom;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(i * 0.26);
          ctx.globalAlpha *= 0.82;
          for (let d of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, -h);
            ctx.lineTo(d * 5 * zoom, -h * 0.3);
            ctx.lineTo(0, 0);
            ctx.fillStyle = d < 0 ? "#d8ffff" : "#38befe";
            ctx.fill();
          }
          ctx.restore();
        }
      }
      if (sceneTime - u.healed < 26) {
        let age = sceneTime - u.healed;
        aura(feet, 21 + age * 0.4, mint, sceneTime);
        for (let i = -1; i < 2; i++) {
          let x = p.x + i * 14,
            y = p.y - age * 1.35 + Math.sin(i * 2) * 9;
          glow({ x, y }, 12, mint);
          line({ x: x - 5, y }, { x: x + 5, y }, "#ddffdc", 3);
          line({ x, y: y - 5 }, { x, y: y + 5 }, "#ddffdc", 3);
        }
      }
      if (id === UnitId.Warlord && u.cast) {
        // Wind-up: the ring fills until the Slam lands.
        const q = Math.max(0, 1 - (u.cast - sceneTime) / slam.windup);
        for (const [size, alpha] of [
          [1, 0.16],
          [q, 0.34],
        ]) {
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const a = (i * Math.PI) / 20;
            const p = project(
              u.x + Math.cos(a) * slam.reach * size,
              0.07,
              z + Math.sin(a) * slam.reach * size,
            );
            ctx.lineTo(p.x, p.y);
          }
          ctx.fillStyle = "rgba(255,70,30," + alpha + ")";
          ctx.fill();
          ctx.strokeStyle = "#ff5a2a";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      } else if (u.cast)
        glow(
          project(at(u).x, 1.53, z),
          16 + 6 * Math.cos(sceneTime * 0.4),
          mint,
        );
      if (id === UnitId.Warlord && sceneTime - u.flash < 20) {
        const q = (sceneTime - u.flash) / 20;
        ctx.save();
        ctx.globalAlpha *= 1 - q;
        for (let i = 0; i < 14; i++) {
          const a = (i * Math.PI) / 7;
          line(
            project(
              u.x + Math.cos(a) * q * 1.4,
              0.1,
              z + Math.sin(a) * q * 1.4,
            ),
            project(
              u.x + Math.cos(a) * (0.4 + q * 1.8),
              0.1,
              z + Math.sin(a) * (0.4 + q * 1.8),
            ),
            i % 2 ? ember : golden,
            6 * zoom,
          );
        }
        ctx.restore();
      } else if (sceneTime - u.flash < 19)
        aura(feet, (15 + sceneTime - u.flash) * zoom, co, sceneTime);
      if (sceneTime - u.hit < 10) sparks(p, co, (sceneTime - u.hit) / 10, 8);
      if (id === 3 || id === 11 || id === 4 || id === 5 || id === 7) {
        if (id === 3 && sceneTime - u.flash < might.volley * 4 + 10) {
          // Five blazing arrows, one after the other.
          const reach = game.tactics ? 5.3 : Math.max(u.x + 0.5, u.target);
          ctx.save();
          for (let i = 0; i < might.volley; i++) {
            const q = (sceneTime - u.flash - i * 4) / 10;
            if (q <= 0 || q >= 1) continue;
            const side = z + ((i * 2) % 5) * 0.11 - 0.22,
              head = u.x + 0.3 + q * (reach + 1.6 - u.x),
              tip = Math.min(reach, head),
              tail = Math.max(u.x + 0.2, head - 2.4);
            if (tail >= tip) continue;
            const from = project(tail, 0.56, side),
              to = project(tip, 0.56, side);
            const streak = (c: string, w: number) => {
              const g = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
              g.addColorStop(0, c + "00");
              g.addColorStop(1, c);
              ctx.beginPath();
              ctx.moveTo(from.x, from.y);
              ctx.lineTo(to.x, to.y);
              ctx.strokeStyle = g;
              ctx.lineWidth = w * zoom;
              ctx.lineCap = "round";
              ctx.stroke();
            };
            streak(ember, 13);
            streak(golden, 7);
            streak("#fffbe6", 3);
            if (!less) glow(to, 24 * zoom, golden);
          }
          ctx.restore();
        }
        if (id === 7 && t >= 0 && t < 10 && Number.isFinite(u.target)) {
          const end = project(u.target, 0.52, u.targetLane - 2.5);
          ctx.save();
          ctx.strokeStyle = mint;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          ctx.lineDashOffset = -t * 3;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.quadraticCurveTo(
            (p.x + end.x) / 2,
            Math.min(p.y, end.y) - 32 * zoom,
            end.x,
            end.y,
          );
          ctx.stroke();
          ctx.restore();
          glow(end, 15 * zoom, mint);
        }
        if (id === 4 && t >= 8 && t < 23 && Number.isFinite(u.target))
          sparks(
            project(u.target, 0.35, u.targetLane - 2.5),
            ember,
            (t - 8) / 15,
            24,
          );
      } else if (t >= 4 && t < 13) {
        ctx.save();
        ctx.strokeStyle = !isEnemy(id) ? "#fffbd9" : "#ffb068";
        ctx.lineWidth = 3.5;
        ctx.shadowBlur = 9;
        ctx.shadowColor = co;
        ctx.globalAlpha = Math.sin(((t - 4) / 9) * Math.PI);
        ctx.beginPath();
        const sweep = (t - 4) / 9,
          angle =
            (dir > 0 ? -0.44 : Math.PI - 0.44) + dir * (sweep - 0.5) * 2.1;
        ctx.arc(
          p.x,
          p.y,
          (id === 14 ? 46 : 32) * zoom,
          angle - dir * 0.94,
          angle,
          dir < 0,
        );
        ctx.stroke();
        ctx.restore();
      }
      if (id === UnitId.Attila && sceneTime - u.flash < 22) {
        // Shockwave racing down the lane
        const age = (sceneTime - u.flash) / 22;
        ctx.save();
        ctx.globalAlpha *= Math.min(1, (1 - age) * 1.8);
        // Scorched ground behind the wave
        const burn = Math.min(hero.chargeReach + 0.5, 0.4 + age * 4.6);
        ctx.beginPath();
        for (const [dx, dz] of [
          [0.2, -0.16],
          [burn, -0.46],
          [burn, 0.46],
          [0.2, 0.16],
        ]) {
          const corner = project(u.x + dx, 0.08, z + dz);
          ctx.lineTo(corner.x, corner.y);
        }
        ctx.closePath();
        ctx.fillStyle = ember + "88";
        ctx.fill();
        if (!less)
          for (let i = 0; i < 26; i++) {
            const seed = Math.abs(Math.sin(i * 47.3)),
              at = 0.3 + (i / 26) * 3.4,
              since = age * 4.6 - at;
            if (since < 0) continue;
            diamond(
              project(
                u.x + at,
                0.1 + Math.min(1.5, since * 0.7) * (0.4 + seed),
                z + Math.sin(i * 12.9) * 0.45,
              ),
              (5 + seed * 7) * zoom,
              i % 2 ? golden : ember,
            );
          }
        for (let i = 0; i < (less ? 1 : 4); i++) {
          const front =
            u.x +
            0.3 +
            Math.min(hero.chargeReach, Math.max(0, age * 4.6 - i * 0.4));
          const tipAt = project(front + 0.3, 0.12, z);
          for (const side of [-1, 1]) {
            const wing = project(front - 0.12, 0.12, z + side * 0.42);
            line(wing, tipAt, golden, (13 - i * 2.4) * zoom);
            line(wing, tipAt, "#fff6d2", (5 - i) * zoom);
          }
        }
        ctx.restore();
      }
      if (id === 4 && sceneTime - u.flash < 17)
        for (let [x, lane] of u.arcs || []) {
          let b = project(x, 0.55, lane - 2.5);
          bolt(project(x, 2.9, lane - 2.5), b, "#7b66ff");
          glow(b, 26, "#9485ff");
        }
    }
    for (let e of game.events) {
      let t = (sceneTime - e.t) / 35;
      if (t < 0 || t > 1) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 2);
      for (let j = 0; j < 68; j += less ? 3 : 1) {
        let x = -5.4 + j * 0.153;
        if (x > t * 29 - 5) break;
        let a = Math.sin(j * 31 + t * 14);
        glow(project(x, 0.28 + 0.26 * a, e.lane - 2.5), 28 * zoom, ember, 0.8);
        const h = 0.32 + 0.32 * (0.5 + 0.5 * Math.sin(j * 4 + t * 46));
        diamond(project(x, h, e.lane - 2.5), 9 * zoom, ember);
        diamond(project(x, 0.61 + 0.41 * a, e.lane - 2.5), 6, golden);
      }
      ctx.restore();
    }
  }
  function line(a: Point, b: Point, c: string, w: number) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  // A short label lying over the battlefield.
  function tag(x: number, lane: number, text: string) {
    const p = project(x, 0.12, lane - 2.5);
    ctx.save();
    ctx.font = "bold 12px system-ui";
    ctx.textAlign = "center";
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = "#14302ddd";
    ctx.beginPath();
    ctx.roundRect(p.x - w / 2, p.y - 10, w, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText(text, p.x, p.y + 4);
    ctx.restore();
  }
  function badge(p: Point, text: string, col: string) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = "#ffebae";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 14px system-ui";
    ctx.fillText(text, p.x, p.y + 5);
  }
  function paint() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (!less)
      for (const c of view.chimneys) {
        for (let j = 0; j < 4; j++) {
          const f = ((game.clock + j * 24) % 96) / 96;
          const pt = project(
            c.x + 0.35 * f,
            c.y + 0.69 * f,
            c.z + 0.13 * Math.sin(4 * f),
          );
          ctx.fillStyle = "rgba(255,244,215," + 0.31 * (1 - f) + ")";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, (4 + 8 * f) * zoom, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    if (game.bossBreak) {
      const z = bossLane - 2.5;
      ctx.save();
      ctx.beginPath();
      for (const [x, dz] of [
        [-5, -0.47],
        [5, -0.47],
        [5, 0.47],
        [-5, 0.47],
      ]) {
        const p = project(x, 0.07, z + dz);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = "#ff803832";
      ctx.fill();
      ctx.strokeStyle = "#ffcb64";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    if (view.star) {
      // Dim everything except the lane where it happens.
      const u = view.star,
        z = u.lane - 2.5,
        end = u.id === UnitId.Attila ? u.x + hero.chargeReach + 1 : 5.6;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, innerWidth, innerHeight);
      [
        project(u.x - 0.6, 0, z + 0.5),
        project(end, 0, z + 0.5),
        project(end, 1.3, z - 0.5),
        project(u.x - 0.6, 1.3, z - 0.5),
      ].forEach((c, i) => (i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y)));
      ctx.closePath();
      ctx.globalAlpha = 0.5 * Math.max(0, view.focus);
      ctx.fillStyle = "#0b1626";
      ctx.fill("evenodd");
      ctx.restore();
    }
    rangePaint();
    if (!preview && (game.prep || game.bossBreak)) {
      const { water, hills } = terrain[game.mode];
      for (const k of hills)
        if (!unitAt(k)) tag((k % 10) - 4.5, Math.floor(k / 10), "+25% damage");
      if (water.length) tag((water[0] % 10) - 4.5, 0.5, "Slows enemies");
    }
    for (let j = 0; j < 6; j++) {
      let z = j - 2.5,
        soon = game.schedule
          .slice(game.spawn)
          .some(
            ([t, l]) =>
              l === j && (game.prep ? t < 45 : t * 30 - game.time < 210),
          );
      if (soon) {
        let a = project(-5, 0.07, z),
          b = project(5, 0.07, z);
        ctx.setLineDash([5, 9]);
        line(a, b, "#fff5b890", 2);
        ctx.setLineDash([]);
        badge(project(5.28, 0.17, z), String(j + 1), "#ae4122");
      }
      if (game.spent.has(j)) badge(project(-5.55, 1.08, z), "×", "#472f31");
    }
    for (let u of game.units) {
      if (!u.hp) continue;
      let a = project(
        at(u).x,
        u.id === 14
          ? 1.8
          : u.id >= 12
            ? 1.45
            : u.id >= 9 && u.id !== 11
              ? 1.25
              : u.id >= 8
                ? 0.98
                : 1.16,
        at(u).lane - 2.5,
      );
      if ((u.hp < u.max || isEnemy(u.id) || u.k === selected) && u.hp) {
        ctx.fillStyle = "#182a2c";
        ctx.fillRect(a.x - 16, a.y - 4, 32, 6);
        ctx.fillStyle = isEnemy(u.id) ? "#fb7950" : "#85f0b0";
        ctx.fillRect(a.x - 15, a.y - 3, (30 * u.hp) / u.max, 4);
      }
      if (!preview && !isEnemy(u.id) && game.time >= u.cd) {
        const center = project(at(u).x, 0.071, at(u).lane - 2.5);
        ctx.save();
        ctx.strokeStyle = "#ffe889";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          center.x,
          center.y,
          22 * zoom,
          11 * zoom,
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }
      // One gold chevron per upgrade, above the health bar.
      const rank = u.rank ?? 0;
      for (let i = 0; i < rank; i++) {
        const y = a.y - 14 - i * 7;
        for (const [color, width] of [
          ["#3a2410", 7],
          [golden, 3.5],
        ] as const) {
          line({ x: a.x - 9, y: y + 5 }, { x: a.x, y }, color, width);
          line({ x: a.x, y }, { x: a.x + 9, y: y + 5 }, color, width);
        }
      }
      const above = a.y - 10 - (rank ? 6 + rank * 7 : 0);
      const broke = game.time - (u.broke ?? -1000) < slam.stagger;
      let status = broke
        ? "Slam broken! +50% damage"
        : u.id === UnitId.Warlord && u.cast
          ? "Slam! Stun, Freeze or Charge"
          : u.stop > game.time
            ? "✹ Stun"
            : u.slow > game.time
              ? "❄ Slow"
              : u.guard > game.time
                ? "◈ Guard"
                : u.cast
                  ? "+ Heal"
                  : game.time - u.healed < 14
                    ? "+ HP"
                    : game.time - u.flash < 22
                      ? powers[u.id]
                      : !isEnemy(u.id) && game.time >= u.cd
                        ? "✦"
                        : "";
      // The preview only names what its captions are about.
      if (
        preview &&
        !broke &&
        !(u.id === UnitId.Warlord && u.cast) &&
        status !== powers[u.id]
      )
        status = "";
      if (status) {
        const shout =
          (u.id === UnitId.Archer || u.id === UnitId.Attila) &&
          status === powers[u.id];
        if (shout) status += "!";
        ctx.fillStyle = shout ? "#b3260c" : "#112933";
        ctx.font = "bold " + (shout ? 24 : 13) + "px system-ui";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#ffffeb";
        ctx.lineWidth = shout ? 6 : 3;
        ctx.lineJoin = "round";
        ctx.strokeText(status, a.x, above);
        ctx.fillText(status, a.x, above);
      }
    }
    fx();
    if (less) ctx.restore();
  }

  function moments() {
    const chief = game.units.find((u) => u.id === UnitId.Attila && u.hp);
    if (chief && landed >= 0 && landed < 0.7) {
      const q = landed / 0.7;
      const { x, lane } = at(chief);
      ctx.save();
      ctx.globalAlpha = 1 - q;
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const puff = project(
          x + Math.cos(a) * (0.25 + q * 1.1),
          0.1 + 0.2 * q,
          lane - 2.5 + Math.sin(a) * (0.25 + q * 1.1),
        );
        ctx.fillStyle = i % 3 ? "#f3e3b8" : golden;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, (9 - 5 * q) * zoom, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (won > 0.5 && !less) {
      const t = won - 0.5;
      for (let i = 0; i < 90; i++) {
        const seed = Math.sin(i * 91.7) * 0.5 + 0.5;
        const y =
          ((t * (90 + seed * 90) + seed * 700) % (innerHeight + 60)) - 40;
        const x = ((i * 137.5) % innerWidth) + Math.sin(t * 2 + i) * 18;
        if (y > t * 330) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(t * 3 + i);
        ctx.fillStyle = [golden, "#fff1c9", ember, mint, frost][i % 5];
        ctx.fillRect(-4, -2.5, 8, 5);
        ctx.restore();
      }
    }
  }

  paint();
  moments();
}
