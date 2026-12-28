import { test, expect } from "vitest";
import { battle } from "../src/battle";
import {
  UnitId as I,
  hero,
  moveDelay,
  stats,
  upgradeCost,
} from "../src/config";
import { terrain, plans } from "../src/encounters";
import { freshUnit } from "../src/types";

function field(mode: "quick" | "ford" = "quick", rules?: string) {
  const g = battle("Normal", mode, rules);
  g.gold = 5000;
  return g;
}
function fight(g: ReturnType<typeof battle>) {
  g.call();
  g.spawn = g.schedule.length;
  g.time = 300;
}
test("an upgrade costs gold and strengthens health and damage", () => {
  const g = field();
  g.deploy(I.Swordsman, 34);
  const [u] = g.units,
    gold = g.gold;
  expect(g.upgrade(u)).toBe(true);
  expect(g.gold).toBe(gold - upgradeCost(I.Swordsman));
  expect(u).toMatchObject({ rank: 1, hp: 375, max: 375 });
  expect(g.undo()).toBe(false);
  fight(g);
  g.units.push(freshUnit(I.Troll, 0.4, 3, -1, 450, 0));
  for (let i = 0; i < 9; i++) g.tick();
  expect(g.units[1].hp).toBe(450 - stats[0][2] * 1.5);
  expect(g.upgrade(u)).toBe(true);
  expect(g.upgrade(u)).toBe(false);
  const before = g.gold;
  g.sell(u);
  expect(g.gold - before).toBe((60 + 2 * upgradeCost(0)) / 2);
});
test("upgrades need gold and never apply to Attila", () => {
  const g = field();
  g.deploy(I.Archer, 30);
  g.lead(35);
  expect(g.upgrade(g.hero.unit)).toBe(false);
  expect(g.move(g.hero.unit, 36)).toBe(false);
  g.gold = upgradeCost(I.Archer) - 1;
  expect(g.upgrade(g.units[0])).toBe(false);
});
test("a defender moves at once while planning and runs in combat", () => {
  const g = field();
  g.deploy(I.Archer, 30);
  const [u] = g.units;
  expect(g.move(u, 41)).toBe(true);
  expect(g.move(u, 30)).toBe(true);
  expect(u.travel).toBeUndefined();
  fight(g);
  expect(g.move(u, 33)).toBe(true);
  expect(u.travel).toBe(300 + Math.ceil(3 / hero.run));
  expect(g.activate(u)).toBe(false);
  g.time = u.travel!;
  expect(g.move(u, 34)).toBe(false);
  g.time = 300 + moveDelay;
  expect(g.move(u, 34)).toBe(true);
});
test("occupied and flooded cells are refused", () => {
  const g = field("ford"),
    [wet] = terrain.ford.water;
  g.deploy(I.Archer, 30);
  g.deploy(I.Archer, 31);
  expect(g.move(g.units[0], 31)).toBe(false);
  expect(g.move(g.units[0], wet)).toBe(false);
  expect(g.deploy(I.Archer, wet)).toBe(false);
  expect(g.lead(wet)).toBe(false);
});
test("the ford slows enemies and hills strengthen defenders", () => {
  const walk = (mode: "quick" | "ford") => {
    const g = field(mode);
    fight(g);
    const e = freshUnit(I.Goblin, 1.9, 3, -1, 60, 0);
    g.units.push(e);
    for (let i = 0; i < 10; i++) g.tick();
    return 1.9 - e.x;
  };
  expect(walk("ford") / walk("quick")).toBeCloseTo(0.55);
  const g = field("ford"),
    hill = terrain.ford.hills[0];
  g.deploy(I.Swordsman, hill);
  fight(g);
  const troll = freshUnit(
    I.Troll,
    (hill % 10) - 4.5 + 0.8,
    Math.floor(hill / 10),
    -1,
    450,
    0,
  );
  g.units.push(troll);
  for (let i = 0; i < 9; i++) g.tick();
  expect(troll.hp).toBe(450 - stats[0][2] * 1.25);
});
test("earlier rules have neither upgrades nor moves", () => {
  const g = field("quick", "1.4.0");
  g.deploy(I.Archer, 30);
  expect(g.upgrade(g.units[0])).toBe(false);
  expect(g.move(g.units[0], 31)).toBe(false);
});
test("the ford plan is ordered and ends with the Warlord wave", () => {
  const times = plans.ford.map((e) => e[0]);
  expect(times).toEqual([...times].sort((a, b) => a - b));
  expect(plans.ford.filter((e) => e[2] === I.Warlord)).toHaveLength(1);
  for (const [, lane] of plans.ford) expect(lane >= 0 && lane < 6).toBe(true);
});

test("Volley pierces the whole lane, but only under the new rules", () => {
  for (const [rules, struck] of [
    [undefined, 3],
    ["1.4.0", 1],
  ] as const) {
    const g = field("quick", rules);
    g.deploy(I.Archer, 30);
    const [archer] = g.units;
    fight(g);
    archer.ready = Infinity;
    for (const x of [0.5, 2, 4])
      g.units.push(freshUnit(I.Troll, x, 3, -1, 450, 0));
    g.units.push(freshUnit(I.Troll, 2, 2, -1, 450, 0));
    expect(g.activate(archer)).toBe(true);
    for (let i = 0; i < 24; i++) g.tick();
    const lost = g.units.slice(1).map((u) => 450 - u.hp);
    expect(lost.filter((n) => n === 75)).toHaveLength(struck);
    expect(lost[3]).toBe(0);
  }
});
