import { schedule, starts } from "./config";
import type { Battle } from "./types";
export type Encounter = "quick" | "convoy";
export const names = { quick: "Quick Play", convoy: "Armored Convoy" };
// Each entry is [arrival in seconds, zero-based lane, enemy ID].
export const convoy: typeof schedule = [
  [0, 0, 8],
  [4, 2, 8],
  [8, 4, 8],
  [13, 0, 10],
  [17, 2, 10],
  [21, 4, 10],
  [28, 0, 8],
  [33, 2, 8],
  [38, 4, 8],
  [45, 1, 9],
  [48, 3, 10],
  [51, 5, 9],
  [56, 1, 10],
  [59, 3, 11],
  [62, 5, 10],
  [69, 0, 8],
  [72, 4, 8],
  [77, 2, 10],
  [82, 3, 8],
  [90, 0, 10],
  [91, 5, 10],
  [96, 0, 11],
  [97, 5, 11],
  [103, 2, 9],
  [107, 3, 10],
  [112, 2, 10],
  [116, 1, 8],
  [119, 4, 8],
  [124, 1, 10],
  [128, 4, 10],
  [134, 3, 9],
  [140, 2, 8],
  [150, 1, 10],
  [151, 4, 10],
  [155, 1, 12],
  [156, 4, 12],
  [162, 3, 10],
  [167, 0, 9],
  [168, 5, 9],
  [174, 2, 10],
  [178, 2, 11],
  [182, 3, 10],
  [186, 3, 12],
  [190, 0, 10],
  [191, 5, 10],
  [198, 1, 8],
  [201, 4, 8],
  [210, 2, 13],
  [211, 4, 13],
  [214, 1, 10],
  [215, 5, 10],
  [217, 3, 10],
  [220, 0, 10],
  [224, 3, 11],
  [228, 4, 8],
  [229, 2, 8],
  [240, 3, 14],
  [240, 2, 10],
  [240, 4, 10],
  [245, 3, 12],
  [249, 3, 10],
];
// What arrives in a wave: strongest first, with one-based lanes.
export function waveIntel(plan: typeof schedule, wave: number) {
  const found = new Map<
    number,
    { id: number; count: number; lanes: number[] }
  >();
  for (const [second, lane, id] of plan) {
    if (second < starts[wave] || second >= (starts[wave + 1] ?? Infinity))
      continue;
    const entry = found.get(id) ?? { id, count: 0, lanes: [] };
    entry.count++;
    if (!entry.lanes.includes(lane + 1)) entry.lanes.push(lane + 1);
    found.set(id, entry);
  }
  for (const entry of found.values()) entry.lanes.sort();
  return [...found.values()].sort((a, b) => b.id - a.id);
}
export function scoreKey(game: Battle) {
  return (
    (game.mode === "quick" ? "briar-v7-" : "briar-convoy-v2-") + game.level
  );
}
export function saveBest(
  game: Battle,
  storage: Pick<Storage, "getItem" | "setItem">,
) {
  const key = scoreKey(game),
    gates = 6 - game.spent.size,
    score = game.score;
  const old = JSON.parse(storage.getItem(key) || "null");
  if (old && (old.score > score || (old.score === score && old.gates >= gates)))
    return old.score;
  storage.setItem(key, JSON.stringify({ score, gates }));
  return score;
}
