// Plays scripted strategies through the real rules and prints win rates.
// Run: node tools/balance.mjs [aura ...]   for example: node tools/balance.mjs 0.15 0.2
import { buildSync } from "esbuild";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";

const formations = {
  Archers: [3, 3, 3, 3, 3, 0],
  Melee: [0, 2, 1, 6, 0, 2],
  Magic: [4, 5, 4, 0, 4, 7],
  Balanced: [3, 0, 4, 2, 3, 6, 5],
};
// [Attila, whether defenders use their abilities, whether gold also buys upgrades]
const styles = [
  ["none", false],
  ["active", false],
  ["active", true],
  ["active", true, true],
];
if (isMainThread) {
  const code = buildSync({
    stdin: {
      contents:
        'export * from "./src/battle"; export * from "./src/config"; export * from "./src/encounters"; export * from "./src/daily";',
      resolveDir: ".",
    },
    bundle: true,
    write: false,
    format: "esm",
  }).outputFiles[0].text;
  // "daily" plays the next 36 Daily Battles instead of the regular ones.
  const daily = process.argv[2] === "daily";
  const auras = daily ? [] : process.argv.slice(2).map(Number);
  const rows = (
    await Promise.all(
      Object.keys(formations).map(
        (formation) =>
          new Promise((resolve, reject) => {
            const w = new Worker(new URL(import.meta.url), {
              workerData: {
                code,
                formation,
                daily,
                auras: auras.length ? auras : [0.15],
              },
            });
            w.once("message", resolve).once("error", reject);
          }),
      ),
    )
  ).flat();
  if (daily) {
    const days = {};
    for (const { day, battle, wins, best } of rows) {
      const d = (days[day] ??= { battle, wins: 0, best: 0 });
      d.wins += wins;
      d.best = Math.max(d.best, best);
    }
    console.log("Wins out of 48 per day");
    console.table(days);
    process.exit();
  }
  console.table(rows);
  const total = {};
  for (const { formation, mode, difficulty, ...results } of rows) {
    const level = mode + " " + difficulty;
    for (const [style, text] of Object.entries(results)) {
      total[level] ??= {};
      total[level][style] = (total[level][style] ?? 0) + parseInt(text);
    }
  }
  console.log("Wins out of", (rows.length / 9) * 12, "per battle");
  console.table(total);
} else {
  const { code, formation, auras, daily } = workerData;
  const { battle, stats, hero, isEnemy, dailyOf, today } = await import(
    "data:text/javascript," + encodeURIComponent(code)
  );
  const rows = [];
  function play(mode, level, style, skills, upgrades, offset, window, special) {
    const g = battle(level, mode, undefined, special);
    g.call();
    const order = formations[formation].filter(
      (id) => !special?.missing.includes(id),
    );
    let bought = offset;
    const threat = (lane) => {
      let hp = 0;
      for (const u of g.units)
        if (u.hp > 0 && isEnemy(u.id) && u.lane === lane) hp += u.hp;
      for (let i = g.spawn; i < g.schedule.length; i++) {
        const [t, l, id] = g.schedule[i];
        if (t * 30 > g.time + window * 30) break;
        if (l === lane) hp += Math.min(1200, stats[id][0]);
      }
      return hp;
    };
    const guard = (lane) =>
      g.units.reduce(
        (n, u) => n + (u.hp > 0 && u.id < 8 && u.lane === lane ? 1 : 0),
        0,
      );
    const lanes = () =>
      [0, 1, 2, 3, 4, 5].sort(
        (a, b) => threat(b) / (1 + guard(b)) - threat(a) / (1 + guard(a)),
      );
    for (let i = 0; i < 15000 && !g.end; i++) {
      if (g.bossBreak && i % 40 === 0) g.call();
      if (i % 12 === 0) {
        // Every third purchase strengthens the most threatened lane instead.
        if (upgrades && bought % 3 === 2) {
          const lane = lanes()[0];
          const pick = g.units
            .filter((u) => u.id < 8 && u.hp > 0 && u.lane === lane)
            .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))[0];
          if (!pick || (pick.rank ?? 0) > 1 || g.upgrade(pick)) bought++;
        }
        const id = order[bought % order.length];
        if (g.gold >= stats[id][1]) {
          const cells = [0, 1, 2, 6].includes(id) ? [4, 5, 3, 6] : [1, 2, 0, 3];
          placed: for (const lane of lanes().slice(0, 3))
            for (const c of cells)
              if (g.deploy(id, lane * 10 + c)) {
                bought++;
                break placed;
              }
        }
        const boss = g.units.find((u) => u.id === 14 && u.hp > 0);
        // Stuns are saved to interrupt the Warlord once he is close.
        const hold = (u) =>
          boss &&
          [2, 5, 15].includes(u.id) &&
          u.lane === boss.lane &&
          !boss.cast;
        if (skills)
          for (const u of [...g.units]) if (u.id < 8 && !hold(u)) g.activate(u);
        const a = g.hero.unit;
        if (style !== "none" && !a && g.time >= g.hero.respawn) {
          const lane = lanes()[0];
          for (const c of [5, 4, 3, 6]) if (g.lead(lane * 10 + c)) break;
        } else if (style === "active" && a) {
          const near = g.units.filter(
            (u) => isEnemy(u.id) && u.hp > 0 && u.lane === a.lane && u.x > a.x,
          );
          const hit = near.filter((u) => u.x - a.x <= hero.chargeReach);
          if (!hold(a) && (hit.length > 1 || hit.some((u) => u.id > 8)))
            g.activate(a);
          if (!near.length && g.time >= g.hero.move) {
            const lane = lanes()[0];
            if (lane !== a.lane)
              for (const c of [5, 4, 3, 6]) if (g.lead(lane * 10 + c)) break;
          }
        }
      }
      g.tick();
    }
    return g;
  }
  if (daily) {
    for (let day = today(); day < today() + 36; day++) {
      const special = dailyOf(day);
      let wins = 0,
        best = 0;
      for (const upgrades of [false, true])
        for (let offset = 0; offset < 2; offset++)
          for (const window of [15, 25, 35]) {
            const g = play(
              special.mode,
              "Normal",
              "active",
              true,
              upgrades,
              offset,
              window,
              special,
            );
            wins += g.end === "Village defended";
            best = Math.max(best, g.score);
          }
      rows.push({
        day,
        battle: special.mode + " · " + special.twist.name,
        wins,
        best,
      });
    }
    parentPort.postMessage(rows);
    process.exit();
  }
  for (const mode of ["quick", "convoy", "ford"])
    for (const level of ["Easy", "Normal", "Hard"]) {
      const row = { formation, mode, difficulty: level };
      for (const [style, skills, upgrades] of styles)
        for (const aura of style === "none" ? [0] : auras) {
          hero.aura = aura;
          let wins = 0,
            score = 0,
            n = 0;
          for (let offset = 0; offset < 4; offset++)
            for (const window of [15, 25, 35]) {
              const g = play(
                mode,
                level,
                style,
                skills,
                upgrades,
                offset,
                window,
              );
              n++;
              wins += g.end === "Village defended";
              score += g.score;
            }
          row[
            style +
              (aura && auras.length > 1 ? " " + aura * 100 + "%" : "") +
              (skills ? " + skills" : "") +
              (upgrades ? " + upgrades" : "")
          ] = `${wins}/${n} · ${Math.round(score / n)}`;
        }
      rows.push(row);
    }
  parentPort.postMessage(rows);
}
