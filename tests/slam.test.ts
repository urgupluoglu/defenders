import { test, expect } from "vitest";
import { battle } from "../src/battle";
import release from "./release.json";
import { UnitId as I, might, slam, stats } from "../src/config";
import { freshUnit } from "../src/types";

function duel(id: number) {
  const g = battle();
  g.call();
  g.spawn = g.schedule.length;
  g.gold = 1000;
  g.deploy(id, 34);
  g.time = 300;
  const boss = freshUnit(I.Warlord, 0.4, 3, -1, 3000, 0);
  boss.hp = 2000;
  g.units.push(boss);
  g.tick();
  return { g, boss, ally: g.units[0] };
}
test("the Slam is announced, hits nearby lanes and heals the Warlord", () => {
  const { g, boss, ally } = duel(I.Swordsman);
  g.deploy(I.Swordsman, 44);
  g.deploy(I.Swordsman, 4);
  const [beside, away] = g.units.slice(-2);
  expect(boss.cast).toBe(300 + slam.windup);
  expect(boss.x).toBe(0.4);
  while (boss.cast) g.tick();
  expect(ally.hp).toBe(stats[0][0] - slam.damage);
  expect(beside.hp).toBe(stats[0][0] - slam.damage);
  expect(away.hp).toBe(stats[0][0]);
  expect(boss.hp).toBeGreaterThan(1990);
});
test("Fortify blocks the Slam", () => {
  const { g, boss, ally } = duel(I.Shieldman);
  while (boss.cast > g.time + 10) g.tick();
  expect(g.activate(ally)).toBe(true);
  while (boss.cast) g.tick();
  expect(ally.hp).toBe(stats[6][0]);
});
for (const id of [I.Clubman, I.IceMage])
  test("ability " + id + " interrupts and staggers the Warlord", () => {
    const { g, boss, ally } = duel(id);
    ally.cd = 0;
    expect(g.activate(ally)).toBe(true);
    expect(boss.cast).toBe(0);
    expect(boss.broke).toBe(g.time);
    expect(boss.stop - g.time).toBeGreaterThanOrEqual(slam.stagger);
    for (let i = 0; i < 40; i++) g.tick();
    expect(ally.hp).toBe(ally.max);
  });
test("Attila's Charge interrupts the Warlord", () => {
  const { g, boss } = duel(I.Swordsman);
  g.lead(33);
  g.hero.unit!.cd = 0;
  g.activate(g.hero.unit);
  expect(boss.cast).toBe(0);
  expect(boss.stop).toBe(g.time + slam.stagger);
});
test("ability kills pay bonus gold", () => {
  const { g, boss, ally } = duel(I.Spearman);
  boss.hp = 0;
  g.units.push(freshUnit(I.Goblin, 0.4, 3, -1, 60, 0));
  ally.cd = 0;
  const gold = g.gold;
  g.activate(ally);
  expect(g.gold - gold).toBe(stats[I.Goblin][6]! + might.bonus);
});

// Same formation and same Attila tile: only the timing of Charge differs.
for (const patient of [false, true])
  test(
    "Hard with Charge " + (patient ? "saved for the Slam" : "spent early"),
    () => {
      const script = release.find((r) => r.level === "Hard" && r.skills)!;
      const g = battle("Hard");
      g.call();
      for (let i = 0; i < 14000 && !g.end; i++) {
        if (g.bossBreak) g.call();
        for (const [tick, id, k] of script.inputs)
          if (tick === i) g.deploy(id, k);
        if (!g.hero.unit) g.lead(33);
        const boss = g.units.find((u) => u.id === I.Warlord && u.hp > 0);
        for (const u of [...g.units]) {
          const interrupts = [I.Clubman, I.IceMage, I.Attila].includes(
            u.id as never,
          );
          if (
            patient &&
            boss &&
            interrupts &&
            u.lane === boss.lane &&
            !boss.cast
          )
            continue;
          g.activate(u);
        }
        g.tick();
      }
      expect(g.end).toBe(patient ? "Village defended" : "Village breached");
    },
  );
