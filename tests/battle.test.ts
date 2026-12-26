import { TICKS_PER_SECOND as Hz } from "../src/config";
import { test, expect } from "vitest";
import { battle } from "../src/battle";
import { covers, UnitId as I } from "../src/config";
import { freshUnit, type Difficulty } from "../src/types";
import release from "./release.json";
for (const r of release)
  test(
    "release replay " + r.level + (r.skills ? " with abilities" : ""),
    () => {
      const g = battle(r.level as Difficulty);
      const preparation = g.prep;
      g.call();
      const points = [];
      for (let i = 0; i < 300 * Hz && !g.end; i++) {
        if (g.bossBreak) g.call();
        for (const [time, id, k] of r.inputs)
          if (time === i) expect(g.deploy(id, k)).toBe(true);
        if (r.skills) for (const u of [...g.units]) g.activate(u);
        g.tick();
        if (g.time % 900 === 0 || g.end)
          expect((g.speed * Hz) / 30).toBeCloseTo(1.3);
        if (g.time % 900 === 0 || g.end)
          points.push([
            g.time,
            g.gold,
            g.cleared,
            g.kills,
            g.spent.size,
            g.score,
            g.end,
          ]);
      }
      expect(g.end).toBe(
        // The same formation needs its abilities on Normal and more than that on Hard.
        r.level === "Easy" || (r.level === "Normal" && r.skills)
          ? "Village defended"
          : "Village breached",
      );
      expect(preparation + g.time + 10 * Hz).toBeLessThan(300 * Hz);
      expect(points).toEqual(r.checkpoints);
    },
  );
test("coverage", () => {
  expect(covers(I.Archer, 1, 1)).toBe(false);
  expect(covers(I.Sorcerer, 2, -1)).toBe(true);
  expect(covers(I.Sorcerer, 3, 1)).toBe(false);
  expect(covers(I.IceMage, 3, 1)).toBe(true);
  expect(covers(I.Healer, -2, 1)).toBe(true);
  expect(covers(I.Healer, 0, 2)).toBe(false);
});
test("paused clock and gold", () => {
  let g = battle();
  g.paused = true;
  g.tick();
  expect(g.clock).toBe(0);
  expect(g.deploy(0, 0)).toBe(false);
  g.paused = false;
  g.call();
  for (let i = 0; i < 30; i++) g.tick();
  expect(g.gold).toBe(303);
});
test("guard duration and cooldown after refund", () => {
  const g = battle();
  g.call();
  g.deploy(I.Shieldman, 0);
  g.time = 300;
  const d = g.units[0];
  expect(g.activate(d)).toBe(true);
  expect(d.guard).toBe(450);
  g.sell(d);
  expect(g.gold).toBe(260);
  g.deploy(I.Shieldman, 1);
  expect(g.units[0].cd).toBe(1050);
});
test("ice prefers unslowed target and freeze is shorter on boss", () => {
  let g = battle();
  g.call();
  g.spawn = 73;
  g.deploy(I.IceMage, 0);
  g.time = 300;
  const a = freshUnit(8, -2, 0, -1, 60, 0),
    b = freshUnit(14, -1, 0, -1, 3000, 0);
  a.slow = 320;
  g.units.push(a, b);
  g.tick();
  expect(g.units[0].aim).toBe(b);
  expect(g.activate(g.units[0])).toBe(true);
  expect([a.stop, b.stop]).toEqual([391, 346]);
});
test("simultaneous crossings consume one gate per lane", () => {
  let g = battle();
  g.call();
  g.spawn = 73;
  for (let lane of [2, 2, 4]) g.units.push(freshUnit(8, -5, lane, -1, 60, 0));
  g.tick();
  expect(g.spent.size).toBe(2);
  expect(g.cleared).toBe(3);
  expect(g.kills).toBe(0);
  g.units.push(freshUnit(14, -5, 2, -1, 3000, 0));
  g.tick();
  expect(g.end).toBe("Village breached");
});
test("planning freezes combat for ten seconds and allows deployment", () => {
  const g = battle();
  g.call();
  g.time = 7199;
  g.spawn = g.schedule.findIndex(([, , id]) => id === 14);
  g.tick();
  expect(g.bossBreak).toBe(360);
  g.paused = true;
  g.tick();
  g.paused = false;
  expect(g.deploy(I.Archer, 30)).toBe(true);
  const gold = g.gold;
  for (let n = 0; n < 360; n++) g.tick();
  expect([g.time, g.gold, g.bossBreak]).toEqual([7200, gold, 0]);
  g.tick();
  expect(g.units.some((u) => u.id === 14)).toBe(true);
});
test("a late fight can still be won without a negative time bonus", () => {
  const g = battle();
  g.call();
  g.time = 8999;
  g.spawn = g.schedule.length;
  g.cleared = g.spawn - 1;
  g.tick();
  expect(g.end).toBe("");
  g.time += 300;
  g.cleared++;
  g.tick();
  expect(g.end).toBe("Village defended");
  expect(g.score).toBe(1600);
});
