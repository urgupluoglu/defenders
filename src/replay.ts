import { battle } from "./battle";
import { dailyOf } from "./daily";
import { PLAYABLE, RULES } from "./config";
import type { Encounter } from "./encounters";
import type { Action, Battle, Difficulty } from "./types";

// A battle is deterministic, so its settings and player actions reproduce it.
export interface Recording {
  rules: string;
  mode: Encounter;
  level: Difficulty;
  steps: number;
  // The Daily Battle of this day, which also decides mode and level.
  day?: number;
  actions: Action[];
}
export function recordingOf(g: Battle): Recording {
  return {
    rules: g.rules,
    mode: g.mode,
    level: g.level,
    steps: g.step,
    ...(g.daily && { day: g.daily.day }),
    actions: g.log.map((a) => [...a] as Action),
  };
}
export class RulesMismatch extends Error {
  constructor(readonly rules: string) {
    super(`Recorded with rules ${rules}. This version uses ${RULES}.`);
  }
}
function apply(g: Battle, [, name, a, b]: Action) {
  const unit = () => g.units.find((u) => u.k === a && u.hp > 0)!;
  switch (name) {
    case "deploy":
      return g.deploy(a!, b!);
    case "lead":
      return g.lead(a!);
    case "sell":
      return g.sell(unit());
    case "activate":
      return g.activate(unit());
    case "upgrade":
      return g.upgrade(unit());
    case "move":
      return g.move(unit(), b!);
    case "undo":
      return g.undo();
    case "call":
      return g.call();
  }
  throw Error("Unknown action " + name);
}
export function replay(r: Recording) {
  if (!PLAYABLE.includes(r.rules)) throw new RulesMismatch(r.rules);
  const g = battle(
    r.level,
    r.mode,
    r.rules,
    r.day ? dailyOf(r.day) : undefined,
  );
  let next = 0;
  for (;;) {
    for (; next < r.actions.length && r.actions[next][0] === g.step; next++)
      if (!apply(g, r.actions[next]))
        throw Error("Action " + next + " could not be repeated");
    if (g.step >= r.steps || g.end) break;
    g.tick();
  }
  if (next < r.actions.length) throw Error("Recording ended early");
  return g;
}
