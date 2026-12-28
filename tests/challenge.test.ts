import { test, expect } from "vitest";
import { battle } from "../src/battle";
import { beats, decode, encode, openChallenge } from "../src/challenge";
import { recordingOf } from "../src/replay";
import release from "./release.json";

function fought(mode: "quick" | "convoy" | "ford" = "quick", level = "Normal") {
  const g = battle(level as "Normal", mode);
  const { inputs } = release.find((r) => r.level === "Normal" && r.skills)!;
  g.lead(33);
  for (let i = 0; i < 20; i++) g.tick();
  g.call();
  for (let i = 0; i < 14000 && !g.end; i++) {
    for (const [tick, id, k] of inputs) if (tick === i) g.deploy(id, k);
    if (i === 60) g.undo();
    if (i % 700 === 350) g.upgrade(g.units.find((u) => u.id < 8));
    if (i % 800 === 400)
      g.move(
        g.units.find((u) => u.id < 8 && u.hp > 0),
        (i / 100) % 60,
      );
    if (i === 900) g.sell(g.units.find((u) => u.id < 8)!);
    if (i % 1200 === 0) g.lead(23 + ((i / 1200) % 4));
    for (const u of [...g.units]) g.activate(u);
    g.tick();
  }
  expect(g.end).not.toBe("");
  return g;
}
for (const mode of ["quick", "convoy", "ford"] as const)
  for (const level of ["Easy", "Normal", "Hard"])
    test(`${mode} ${level} survives the link exactly`, () => {
      const g = fought(mode, level),
        text = encode(recordingOf(g));
      expect(decode(text)).toEqual(recordingOf(g));
      expect(text).toMatch(/^[\w-]+$/);
      expect(text.length).toBeLessThan(1800);
      const { battle: other } = openChallenge("#battle=" + text);
      expect(other).toMatchObject({
        end: g.end,
        score: g.score,
        kills: g.kills,
        time: g.time,
        mode,
        level,
      });
    });
test("no challenge without a link", () => {
  expect(openChallenge("")).toEqual({});
  expect(openChallenge("#other")).toEqual({});
});
test("damaged links are explained and never crash", () => {
  const text = encode(recordingOf(fought()));
  for (const bad of ["", "%%%", "AAAA", text.slice(0, 40), "A".repeat(20000)]) {
    const { battle, problem } = openChallenge("#battle=" + bad);
    expect(battle).toBeUndefined();
    expect(problem).toContain("incomplete");
  }
  for (let i = 0; i < 40; i++) {
    const at = (i * 37) % text.length;
    const bent = text.slice(0, at) + (text[at] === "A" ? "B" : "A");
    const result = openChallenge("#battle=" + bent + text.slice(at + 1));
    expect(!!result.battle || !!result.problem).toBe(true);
  }
});
test("an unfinished battle is not a challenge", () => {
  const g = battle();
  g.call();
  for (let i = 0; i < 300; i++) g.tick();
  expect(
    openChallenge("#battle=" + encode(recordingOf(g))).battle,
  ).toBeUndefined();
});
test("battles from other rules are refused", () => {
  const r = { ...recordingOf(fought()), rules: "1.3.0" };
  expect(openChallenge("#battle=" + encode(r)).problem).toContain(
    "another version",
  );
});
test("score decides, then gates", () => {
  const a = battle(),
    b = battle();
  expect(beats(a, b)).toBe(0);
  b.spent.add(1);
  expect(beats(a, b)).toBe(1);
  b.score = 10;
  expect(beats(a, b)).toBe(-1);
});
test("opening a challenge is quick", () => {
  const text = encode(recordingOf(fought()));
  const start = performance.now();
  openChallenge("#battle=" + text);
  console.log(
    "link",
    text.length,
    "chars, opened in",
    performance.now() - start,
  );
  expect(performance.now() - start).toBeLessThan(2000);
});

test("a full victory fits into a short link", () => {
  const { inputs } = release.find((r) => r.level === "Normal" && r.skills)!;
  const g = battle();
  g.call();
  for (let i = 0; i < 14000 && !g.end; i++) {
    if (g.bossBreak) g.call();
    for (const [tick, id, k] of inputs) if (tick === i) g.deploy(id, k);
    for (const u of [...g.units]) g.activate(u);
    g.tick();
  }
  expect(g.end).toBe("Village defended");
  const text = encode(recordingOf(g));
  console.log("victory link", text.length, "chars,", g.log.length, "moves");
  expect(text.length).toBeLessThan(1800);
  expect(openChallenge("#battle=" + text).battle?.score).toBe(g.score);
});

// A real battle shared from the live v1.5 game. It must keep its score forever.
test("challenges shared before upgrades still play out exactly", () => {
  const { battle: g } = openChallenge(
    "#battle=AQEEAAHvUrEBASCiAhgKThgyiwIYAL0HASGyAhgUkwIYKOYFGB71BzgW0AMQIvYHGCCGASgf_AMYKccDMCP-BjAkeTAlyQIwJtUFIC_FAwMvkwIgLA",
  );
  expect(g).toMatchObject({
    end: "Village defended",
    score: 2320,
    kills: 72,
    rules: "1.4.0",
    tactics: false,
  });
});
