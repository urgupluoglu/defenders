import { test, expect } from "vitest";
import { battle } from "../src/battle";
import { UnitId as I, hero, TICKS_PER_SECOND as Hz } from "../src/config";
import { recordingOf, replay, RulesMismatch } from "../src/replay";
import { freshUnit } from "../src/types";

function fight() {
  const g = battle();
  g.call();
  g.spawn = g.schedule.length;
  return g;
}
const enemy = (id: number, x: number, lane: number, hp: number) =>
  freshUnit(id, x, lane, -1, hp, 0);

test("Attila is free, unique and cannot be sold or bought", () => {
  const g = battle();
  expect(g.lead(23)).toBe(true);
  expect(g.gold).toBe(300);
  expect(g.sell(g.hero.unit!)).toBe(false);
  expect(g.deploy(I.Attila, 5)).toBe(false);
  g.lead(24);
  expect(g.units.filter((u) => u.id === I.Attila)).toHaveLength(1);
});
test("moves are free while planning and have a cooldown in combat", () => {
  const g = battle();
  g.lead(23);
  expect(g.lead(3)).toBe(true);
  g.call();
  g.spawn = g.schedule.length;
  g.deploy(I.Swordsman, 10);
  expect(g.lead(10)).toBe(false);
  expect(g.lead(53)).toBe(true);
  expect(g.lead(3)).toBe(false);
  for (let i = 0; i < hero.move; i++) g.tick();
  expect(g.lead(3)).toBe(true);
});
test("he neither fights nor blocks while running", () => {
  const g = fight();
  g.lead(0);
  g.units.push(enemy(8, 0.6, 5, 60));
  g.lead(54);
  g.hero.unit!.travel = undefined;
  for (let i = 0; i < hero.move; i++) g.tick();
  const foe = enemy(8, 0.6, 1, 60);
  g.units.push(foe);
  g.lead(14);
  const arrival = g.hero.unit!.travel!;
  expect(arrival).toBeGreaterThan(g.time + 20);
  while (g.time < arrival - 1) g.tick();
  expect(foe.hp).toBe(60);
  expect(g.hero.unit!.hp).toBe(450);
});
test("aura speeds up neighbours only", () => {
  const cooldownOf = (k?: number) => {
    const g = fight();
    if (k !== undefined) g.lead(k);
    g.deploy(I.Archer, 22);
    g.units.push(enemy(14, 3, 2, 3000));
    g.tick();
    return g.units.find((u) => u.id === I.Archer)!.ready;
  };
  expect(cooldownOf(11)).toBeLessThan(cooldownOf());
  expect(cooldownOf(20)).toBe(cooldownOf());
});
test("Charge hits three cells ahead and the Warlord resists knockback", () => {
  const g = fight();
  g.lead(22);
  g.time = 300;
  const near = enemy(10, 0, 2, 220),
    boss = enemy(14, 0.4, 2, 3000),
    far = enemy(10, 1, 2, 220),
    side = enemy(10, 0, 3, 220);
  g.units.push(near, boss, far, side);
  expect(g.activate(g.hero.unit)).toBe(true);
  expect([near.x, near.hp]).toEqual([1, 160]);
  expect(boss.x).toBeCloseTo(0.65);
  expect(boss.hp).toBe(2940);
  expect([far.x, far.hp, side.x, side.hp]).toEqual([1, 220, 0, 220]);
  expect(g.activate(g.hero.unit)).toBe(false);
});
test("he returns 45 seconds after defeat with his Charge cooldown", () => {
  const g = fight();
  g.lead(22);
  g.time = 300;
  g.units.push(enemy(9, -2, 2, 160));
  g.activate(g.hero.unit);
  const charge = g.hero.unit!.cd;
  g.hero.unit!.hp = 1;
  g.units.push(enemy(9, -2.2, 2, 160));
  for (let i = 0; i < 60 && g.hero.unit; i++) g.tick();
  expect(g.hero.unit).toBeUndefined();
  expect(g.kills).toBe(0);
  const back = g.hero.respawn;
  expect(back - g.time).toBeGreaterThan(44 * Hz);
  expect(g.lead(50)).toBe(false);
  g.time = back;
  expect(g.lead(50)).toBe(true);
  expect(g.hero.unit!.cd).toBe(Math.max(charge, back));
  expect(g.hero.unit!.hp).toBe(450);
});
for (const mode of ["quick", "convoy"] as const)
  test(mode + " recording reproduces a whole battle", () => {
    const g = battle("Normal", mode);
    const buys = [3, 3, 2, 2, 4, 0, 6, 3, 2, 4, 5, 7];
    for (let i = 0; i < 14000 && !g.end; i++) {
      // Pausing must not affect the recording.
      if (i % 700 === 0) {
        g.paused = true;
        g.tick();
        g.paused = false;
      }
      if (i === 40) g.deploy(0, 59);
      if (i === 60) g.undo();
      if (i === 5000) g.sell(g.units.find((u) => u.id < 8)!);
      if (i % 90 === 0) g.lead((i * 7) % 60);
      if (i % 50 === 0) {
        const n = g.log.length;
        g.deploy(buys[n % 12], (n * 17) % 60);
      }
      if (i % 30 === 0) for (const u of [...g.units]) g.activate(u);
      g.tick();
    }
    const data = JSON.parse(JSON.stringify(recordingOf(g)));
    const copy = replay(data);
    for (const key of [
      "end",
      "score",
      "gold",
      "time",
      "kills",
      "step",
    ] as const)
      expect(copy[key]).toBe(g[key]);
    expect(copy.units).toEqual(g.units);
    expect(copy.log).toEqual(g.log);
    expect(g.log.some((a) => a[1] === "activate")).toBe(true);
    expect(() => replay({ ...data, rules: "1.3.0" })).toThrow(RulesMismatch);
  });
