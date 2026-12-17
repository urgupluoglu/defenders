import { covers, schedule, powers } from "./config";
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
    less: HTMLInputElement;
  },
) {
  const { choice, selected, hover, zoom, sceneTime, preview, less } = view;
  const unitAt = (k: number) =>
    game.units.find((u) => u.k === k && u.id < 8 && u.hp);
  function rangePaint() {
    let d: Pick<Unit, "id" | "x" | "lane"> | undefined = unitAt(selected);
    if (choice >= 0 && hover >= 0)
      d = { id: choice, x: (hover % 10) - 4.5, lane: Math.floor(hover / 10) };
    if (!d || preview) return;
    for (let v of tiles) {
      let dx = v.x - d.x,
        dz = v.z - d.lane + 2.5,
        origin = !dx && !dz;
      if (!origin && !covers(d.id, dx, dz)) continue;
      let color = origin
        ? "#fff5b0"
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
      ctx.fillStyle = color + "62";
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
    if (less.checked) return;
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
    if (less.checked) {
      ctx.save();
      ctx.globalAlpha = 0.48;
    }
    for (let u of game.units) {
      let z = u.lane - 2.5,
        p = project(u.x, 0.51, z),
        feet = project(u.x, 0.09, z),
        t = sceneTime - u.attack,
        id = u.id,
        dir = id < 8 ? 1 : -1;
      let co = id === 4 ? ember : id === 5 ? frost : id === 7 ? mint : golden;
      if (u.dead !== null) {
        sparks(p, co, (sceneTime - u.dead) / 18);
        continue;
      }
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
            project(u.x + 0.31 * Math.cos(q), 1.2, z + 0.28 * Math.sin(q)),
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
      if (u.cast)
        glow(project(u.x, 1.53, z), 16 + 6 * Math.cos(sceneTime * 0.4), mint);
      if (sceneTime - u.flash < 19)
        aura(feet, (15 + sceneTime - u.flash) * zoom, co, sceneTime);
      if (sceneTime - u.hit < 10) sparks(p, co, (sceneTime - u.hit) / 10, 8);
      if (id === 3 || id === 11 || id === 4 || id === 5 || id === 7) {
        if (id === 3 && sceneTime - u.burst < 4) t = (sceneTime - u.burst) * 2;
        if (t >= 0 && t < 9 && Number.isFinite(u.target)) {
          let at = (q: number) =>
            project(
              u.x + (u.target - u.x) * q,
              0.57 +
                Math.sin(q * Math.PI) *
                  Math.min(0.7, Math.abs(u.target - u.x) * 0.14),
              z + (u.targetLane === undefined ? 0 : u.targetLane - u.lane) * q,
            );
          let q = Math.min(1, t / 8),
            b = at(q);
          if (id === 3 || id === 11) {
            let a = at(Math.max(0, q - 0.14));
            line(a, b, "#492516", 3);
            line(a, b, "#ffec98", 1.3);
            glow(b, 6, golden);
          } else {
            for (let j = 7; j >= 0; j--)
              glow(
                at(Math.max(0, q - j * 0.032)),
                (19 - j * 1.8) * zoom,
                co,
                0.87 - j * 0.085,
              );
            if (id === 5) diamond(b, 10, "#e1ffff");
          }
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
        ctx.strokeStyle = id < 8 ? "#fffbd9" : "#ffb068";
        ctx.lineWidth = 3.5;
        ctx.shadowBlur = 9;
        ctx.shadowColor = co;
        ctx.globalAlpha = Math.sin(((t - 4) / 9) * Math.PI);
        ctx.beginPath();
        ctx.arc(
          p.x,
          p.y,
          33 * zoom,
          dir > 0 ? -1.35 : 1.75,
          dir > 0 ? 0.75 : 3.85,
        );
        ctx.stroke();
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
      for (let j = 0; j < 68; j++) {
        let x = -5.4 + j * 0.153;
        if (x > t * 29 - 5) break;
        let a = Math.sin(j * 31 + t * 14);
        glow(project(x, 0.28 + 0.26 * a, e.lane - 2.5), 28 * zoom, ember, 0.8);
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
    rangePaint();
    for (let j = 0; j < 6; j++) {
      let z = j - 2.5,
        soon = schedule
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
        u.x,
        u.id === 14
          ? 1.8
          : u.id >= 12
            ? 1.45
            : u.id >= 9 && u.id !== 11
              ? 1.25
              : u.id >= 8
                ? 0.98
                : 1.16,
        u.lane - 2.5,
      );
      if (!preview && (u.hp < u.max || u.id >= 8 || u.k === selected)) {
        ctx.fillStyle = "#182a2c";
        ctx.fillRect(a.x - 16, a.y - 4, 32, 6);
        ctx.fillStyle = u.id >= 8 ? "#fb7950" : "#85f0b0";
        ctx.fillRect(a.x - 15, a.y - 3, (30 * u.hp) / u.max, 4);
      }
      let status = preview
        ? ""
        : u.stop > game.time
          ? "Stunned"
          : u.slow > game.time
            ? "Slow"
            : u.guard > game.time
              ? "Guard"
              : u.cast
                ? "Healing"
                : game.time - u.healed < 14
                  ? "+ HP"
                  : game.time - u.flash < 22
                    ? powers[u.id]
                    : u.id < 8 && game.time >= u.cd
                      ? "✦"
                      : "";
      if (status) {
        ctx.fillStyle = "#112933";
        ctx.font = "bold 13px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(status, a.x, a.y - 10);
      }
    }
    fx();
    if (less.checked) ctx.restore();
  }

  paint();
}
