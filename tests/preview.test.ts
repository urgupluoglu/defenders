import { test, expect } from "vitest";
import { UnitId as I, isEnemy } from "../src/config";
import { previewOver, previewScene, stagePreview } from "../src/preview";

test("the combat preview shows every new skill as captioned", () => {
  const g = previewScene();
  const seen: string[] = [];
  const spear = g.units.find((u) => u.id === I.Spearman)!;
  const goblins = g.units.filter((u) => u.id === I.Goblin);
  while (!previewOver(g)) {
    const cue = stagePreview(g);
    if (cue) seen.push(cue.title);
    // An ability that was announced must really happen.
    if (cue?.title === "Volley" || cue?.title === "Charge")
      expect(cue.star, cue.title).toBeDefined();
    g.tick();
    if (cue?.title === "Charge") {
      const boss = g.units.find((u) => u.id === I.Warlord)!;
      expect(g.time - boss.broke!).toBeLessThan(3);
    }
  }
  expect(seen).toEqual([
    "Volley",
    "Upgrade",
    "Move",
    "Freeze and strike",
    "Charge",
    "Dragon gates",
  ]);
  expect(goblins.every((u) => u.hp === 0)).toBe(true);
  expect(g.units.find((u) => u.id === I.Clubman)!.rank).toBe(2);
  expect(spear.lane).toBe(0);
  expect(g.end).toBe("");
  expect(g.units.filter((u) => !isEnemy(u.id) && u.hp > 0)).toHaveLength(9);
});
