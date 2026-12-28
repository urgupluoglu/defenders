import { schedule, starts } from "./config";
import type { Battle } from "./types";
export type Encounter = "quick" | "convoy" | "ford";
export const names = {
  quick: "Quick Play",
  convoy: "Armored Convoy",
  ford: "Golden Ford",
};
// Texts that differ between battles.
export const guides: Record<
  Encounter,
  {
    brief: string;
    lanes: string;
    opening: string;
    hint: string;
    waves: string[];
  }
> = {
  quick: {
    brief:
      "Defend six lanes. Each dragon gate stops one breach. Defeat the Orc Warlord and clear the field. You get 10 seconds to plan before the boss.",
    lanes: "2, 4 and 6",
    opening: "8 goblins · Lanes 2, 4, 6",
    hint: "Try Archers in lanes 2 and 4, then a Swordsman in lane 6.",
    waves: [
      "Goblins",
      "Orc reinforcements",
      "Enemy archers",
      "Troll shamans",
      "Trolls",
    ],
  },
  convoy: {
    brief:
      "Hold lanes 1, 3 and 5 first. Clubmen crush armor. Use magic against packed escorts and prepare lane 4 for the Warlord.",
    lanes: "1, 3 and 5",
    opening: "Armor · Lanes 1, 3, 5",
    hint: "Try Clubmen in lanes 1, 3 and 5.",
    waves: ["Vanguard", "Convoy", "Flankers", "Shamans", "Trolls"],
  },
  ford: {
    brief:
      "Enemies wade slowly through the river, so strike them there. Defenders on the four stone hills deal 25% more damage. Attacks switch sides, so be ready to move.",
    lanes: "3 and 4",
    opening: "Center attack · Lanes 3, 4",
    hint: "Put an Archer on the hill in lane 4. Hills add 25% damage.",
    waves: [
      "Center attack",
      "Flank attack",
      "Shifting assault",
      "Troll escorts",
      "Troll rush",
    ],
  },
};
// Cells that change the battle. Nobody can be placed in water, and enemies wade
// through it slowly. Defenders on high ground hit and heal harder.
export const terrain: Record<Encounter, { water: number[]; hills: number[] }> =
  {
    quick: { water: [], hills: [] },
    convoy: { water: [], hills: [] },
    ford: { water: [6, 16, 26, 36, 46, 56], hills: [13, 25, 32, 44] },
  };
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
// Fast crowds that bunch up in the river, then heavy pushes on the flanks.
export const ford: typeof schedule = [];
function crossing(wave: number, ids: number[], lanes: string) {
  const from = starts[wave],
    span = starts[wave + 1] - from;
  ids.forEach((id, i) =>
    ford.push([
      from + Math.floor((i * span) / ids.length),
      Number(lanes[i]) - 1,
      id,
    ]),
  );
}
crossing(0, [8, 8, 8, 8, 8, 9, 8, 8, 9], "343434343");
crossing(1, [8, 8, 11, 9, 8, 8, 11, 9, 10, 8, 8, 9, 10], "1616252516342");
crossing(
  2,
  [8, 8, 9, 11, 8, 8, 10, 9, 11, 8, 8, 12, 9, 10, 8, 8, 11, 9],
  "225533116644225561",
);
crossing(
  3,
  [13, 8, 8, 9, 12, 10, 8, 8, 11, 9, 13, 8, 8, 10, 12, 9, 8, 8, 11, 10],
  "11166644331666111534",
);
crossing(4, [13, 9, 9, 13, 8, 8, 8, 10, 10, 8, 8, 8, 9, 9], "25225534162516");
ford.push([240, 3, 14], [240, 1, 10], [240, 5, 10], [246, 3, 12]);
export const plans: Record<Encounter, typeof schedule> = {
  quick: schedule,
  convoy,
  ford,
};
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
    { quick: "briar-v7-", convoy: "briar-convoy-v2-", ford: "briar-ford-v1-" }[
      game.mode
    ] + game.level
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
