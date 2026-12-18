import { test, expect } from "vitest";
import { battle } from "../src/battle";
import { defeatTip } from "../src/reportView";
import { UnitId as I, TICKS_PER_SECOND as Hz } from "../src/config";
for (const mode of ["quick", "convoy"] as const) {
  test(
    mode + " undo covers only the latest placement and pauses with the game",
    () => {
      const g = battle("Normal", mode);
      g.deploy(I.Swordsman, 0);
      const before = g.gold;
      g.deploy(I.Archer, 10);
      expect(g.deploy(I.Archer, 10)).toBe(false);
      g.paused = true;
      g.tick();
      expect(g.undo()).toBe(false);
      g.paused = false;
      for (let n = 0; n < 3 * Hz - 1; n++) g.tick();
      expect(g.undo()).toBe(true);
      expect(g.gold).toBe(before);
      expect(g.units.map((u) => u.k)).toEqual([0]);
      expect(g.undo()).toBe(false);
    },
  );
  test(mode + " undo expires during planning and cannot double refund", () => {
    const g = battle("Normal", mode);
    g.call();
    g.bossBreak = 10 * Hz;
    g.deploy(0, 0);
    for (let n = 0; n < 3 * Hz; n++) g.tick();
    expect(g.undo()).toBe(false);
    expect(g.sell(g.units[0])).toBe(true);
    g.deploy(0, 1);
    expect(g.sell(g.units[0])).toBe(true);
    expect(g.undo()).toBe(false);
    expect(g.gold).toBe(240);
    g.deploy(0, 2);
    g.units[0].hp = 0;
    expect(g.undo()).toBe(false);
  });
  test(
    mode + " shows advice only on defeat and identifies the attacker",
    () => {
      const g = battle("Normal", mode);
      expect(defeatTip(g)).toBe("");
      g.breach = { lane: 3, enemy: I.Warlord, tick: 8100 };
      expect(defeatTip(g)).toMatch(/Sorcerers.*lane 4/);
      g.breach = { lane: 0, enemy: I.ArmoredOrc, tick: 3000 };
      expect(defeatTip(g)).toMatch(/Clubman.*lane 1/);
    },
  );
}
