import { TICKS_PER_SECOND as Hz } from "../src/config";
import { test, expect } from "vitest";
import { battle } from "../src/battle";
import { freshUnit } from "../src/types";
import { saveBest } from "../src/encounters";

test("convoy can be won on Normal with a mixed formation", () => {
  const g = battle("Normal", "convoy");
  const moves = [
    [2, 3],
    [2, 23],
    [2, 43],
    [4, 12],
    [4, 42],
    [2, 33],
    [3, 50],
    [3, 0],
    [4, 35],
    [4, 34],
    [4, 36],
    [6, 37],
    [5, 32],
    [4, 31],
    [3, 10],
    [3, 20],
  ];
  const preparation = g.prep;
  g.call();
  let n = 0;
  for (; n < 11000 && !g.end; n++) {
    if (moves.length && g.deploy(moves[0][0], moves[0][1])) moves.shift();
    // Keep Stun and Freeze for the Warlord's Slam once he arrives.
    const boss = g.units.find((u) => u.id === 14 && u.hp > 0);
    for (const u of g.units)
      if (
        u.id < 8 &&
        !(boss && [2, 5].includes(u.id) && u.lane === 3 && !boss.cast)
      )
        g.activate(u);
    g.tick();
  }
  expect(preparation + n).toBeLessThan(300 * Hz);
  expect(g.end).toBe("Village defended");
  expect(g.cleared).toBe(g.schedule.length);
  expect(g.lanes.reduce((v, l) => v + l.kills, 0)).toBe(g.kills);
  expect(g.lanes[3].damage).toBeGreaterThan(2500);
});
test("scores isolated by difficulty and encounter with keys for the current rules", () => {
  const scores = new Map<string, string>();
  const store = {
    getItem: (k: string) => scores.get(k) ?? null,
    setItem: (k: string, v: string) => {
      scores.set(k, v);
    },
  };
  const quick = battle(),
    challenge = battle("Normal", "convoy");
  quick.score = 800;
  challenge.score = 400;
  saveBest(quick, store);
  saveBest(challenge, store);
  expect(scores.has("briar-v7-Normal")).toBe(true);
  challenge.score = 100;
  expect(saveBest(challenge, store)).toBe(400);
  expect(saveBest(battle("Hard", "convoy"), store)).toBe(0);
  expect(saveBest(quick, store)).toBe(800);
});
test("gate kills excluded and actual first and final crossings recorded", () => {
  const g = battle();
  g.call();
  g.spawn = g.schedule.length;
  g.units.push(freshUnit(8, -5, 1, -1, 60, 0));
  g.tick();
  expect(g.firstGate).toEqual({ enemy: 8, lane: 1, tick: 1 });
  expect(g.lanes[1]).toEqual({ damage: 0, healing: 0, blocked: 0, kills: 0 });
  g.units.push(freshUnit(10, -5, 1, -1, 220, 0));
  g.tick();
  expect(g.breach).toEqual({ enemy: 10, lane: 1, tick: 2 });
});
test("damage and healing track effective HP in receiving lane", () => {
  const g = battle();
  g.call();
  g.spawn = g.schedule.length;
  g.deploy(7, 11);
  g.deploy(0, 22);
  g.units[1].hp -= 7;
  g.units.push(freshUnit(8, -1.8, 2, -1, 3, 0));
  for (let i = 0; i < 9; i++) g.tick();
  expect(g.lanes[2].healing).toBe(7);
  expect(g.lanes[2].damage).toBe(3);
  expect(g.lanes[2].kills).toBe(1);
});
test.each([
  [0, 5],
  [6, 10],
])("blocked damage for class %i", (id, blocked) => {
  const g = battle();
  g.call();
  g.spawn = g.schedule.length;
  g.deploy(id, 0);
  g.units[0].guard = 60;
  g.units.push(freshUnit(8, -4, 0, -1, 60, 0));
  for (let i = 0; i < 9; i++) g.tick();
  expect(g.lanes[0].blocked).toBe(blocked);
});
