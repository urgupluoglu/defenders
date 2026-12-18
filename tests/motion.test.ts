import { test, expect } from "vitest";
import { attackFrame, walkFrame, recovery, trajectory } from "../src/motion";
import { freshUnit } from "../src/types";
for (const speed of [1.1, 1.35])
  test("projectile contact follows a moving target at " + speed, () => {
    const archer = freshUnit(3, -3, 2, 20, 110, 0);
    const goblin = freshUnit(8, 3, 2, -1, 60, 0);
    archer.target = goblin.x;
    archer.aim = goblin;
    for (let t = 0; t <= 8; t++) {
      goblin.x -= (speed * 0.55) / 30;
      const shot = trajectory(archer, t);
      expect(shot.x).toBeLessThanOrEqual(goblin.x + 1e-6);
      if (t === 8) expect(shot.x).toBeCloseTo(goblin.x);
    }
    expect(walkFrame(goblin.x, 8)).toBeCloseTo(
      (((5 - goblin.x) % 0.57) / 0.57) * 23,
    );
  });
test("heavy attacks keep contact on tick eight and recover later", () => {
  for (let i = 0; i < 15; i++) expect(attackFrame(i, 8)).toBe(12);
  expect(attackFrame(14, 4)).toBeLessThan(attackFrame(0, 4));
  expect(recovery(2)).toBeGreaterThan(recovery(0));
});
