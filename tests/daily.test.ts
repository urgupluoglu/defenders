import { test, expect } from "vitest";
import { battle } from "../src/battle";
import { encode, openChallenge } from "../src/challenge";
import { bossLane, isEnemy } from "../src/config";
import { brag, dailyOf, guideOf, progress, saveDaily } from "../src/daily";
import { recordingOf } from "../src/replay";

const start = 20815;
const days = Array.from({ length: 72 }, (_, i) => dailyOf(start + i));
const play = (day: number) =>
  battle("Normal", "quick", undefined, dailyOf(day));
const byTwist = (name: string) => days.find((d) => d.twist.name === name)!;
function memory() {
  const data: Record<string, string> = {};
  return {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
  };
}
test("a day always gives the same battle, and days differ", () => {
  expect(dailyOf(start)).toEqual(dailyOf(start));
  for (let i = 1; i < days.length; i++) {
    expect(days[i].mode).not.toBe(days[i - 1].mode);
    expect(days[i].twist.name).not.toBe(days[i - 1].twist.name);
  }
  expect(new Set(days.map((d) => d.mode + d.twist.name)).size).toBe(18);
});
// Shared results rely on this exact battle. Raise RULES if it must change.
test("the first Daily Battle never changes", () => {
  const { mode, twist, schedule } = days[0];
  expect([mode, twist.name, schedule.slice(0, 6)]).toMatchInlineSnapshot(`
    [
      "quick",
      "Forced March",
      [
        [
          0,
          4,
          8,
        ],
        [
          3,
          3,
          8,
        ],
        [
          6,
          5,
          8,
        ],
        [
          11,
          4,
          8,
        ],
        [
          16,
          3,
          8,
        ],
        [
          21,
          5,
          8,
        ],
      ],
    ]
  `);
});
test("every day keeps the whole army and the Warlord’s lane", () => {
  for (const d of days) {
    const plain = battle("Normal", d.mode).schedule;
    expect(d.schedule.map(([t]) => t)).toEqual(plain.map(([t]) => t));
    expect(
      d.schedule.every(([, l, id]) => l >= 0 && l < 6 && isEnemy(id)),
    ).toBe(true);
    expect(d.schedule.find(([, , id]) => id === 14)![1]).toBe(bossLane);
    expect(d.twist.text).not.toBe("");
  }
});
test("twists change the battle", () => {
  expect(play(byTwist("War Chest").day).gold).toBe(550);
  const short = byTwist("Short-Handed"),
    g = play(short.day);
  g.gold = 1000;
  expect(short.missing).toHaveLength(2);
  expect(g.deploy(short.missing[0], 30)).toBe(false);
  const iron = byTwist("Iron Ranks");
  expect(iron.schedule.some(([, , id]) => id === 9)).toBe(false);
  const reach = (day?: number) => {
    const b = day ? play(day) : battle("Normal", byTwist("Forced March").mode);
    b.call();
    for (let i = 0; i < 60; i++) b.tick();
    return 5 - b.units[0].x;
  };
  expect(reach(byTwist("Forced March").day) / reach()).toBeCloseTo(1.25);
  const hands = play(byTwist("Quick Hands").day);
  hands.deploy(0, 30);
  expect(hands.units[0].cd).toBe(150);
});
test("a shared daily opens as the same battle", () => {
  for (const { day } of days.slice(0, 6)) {
    const g = play(day);
    g.deploy([0, 1, 2, 3].find((id) => !g.daily!.missing.includes(id))!, 34);
    g.lead(33);
    g.call();
    while (!g.end) g.tick();
    const { battle: other } = openChallenge(
      "#battle=" + encode(recordingOf(g)),
    );
    expect(other).toMatchObject({ score: g.score, step: g.step, mode: g.mode });
    expect(other!.daily!.day).toBe(day);
    expect(guideOf(g).lanes).toMatch(/^\d(, \d)*( and \d)?$/);
    expect(brag(g, 3).split("\n")).toHaveLength(4);
  }
});
test("streaks count finished days in a row", () => {
  const store = memory();
  const finish = (day: number, score: number) => {
    const g = play(day);
    g.end = "Village defended";
    g.score = score;
    return saveDaily(g, store);
  };
  expect(progress(start, store)).toEqual({ played: undefined, streak: 0 });
  expect(finish(start, 100).streak).toBe(1);
  expect(finish(start, 50).played).toEqual({ score: 100, medal: 3, tries: 2 });
  expect(finish(start + 1, 70).streak).toBe(2);
  // Not played yet today, but the streak is still alive.
  expect(progress(start + 2, store).streak).toBe(2);
  expect(progress(start + 3, store).streak).toBe(0);
  store.setItem("briar-daily-v1", "broken");
  expect(progress(start, store).streak).toBe(0);
});
