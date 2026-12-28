import { hero, roles, schedule as quick, bossLane } from "./config";
import { convoy, ford, guides, names, type Encounter } from "./encounters";
import type { Battle } from "./types";

// One battle a day, the same for everyone. It follows from the UTC date alone,
// so there is no server. Changing anything here changes past and future days:
// raise RULES in config.ts when you do.
export interface Twist {
  name: string;
  text: string;
  gold?: number;
  // Multipliers.
  health?: number;
  speed?: number;
  recharge?: number;
  aura?: number;
  chief?: number;
  swap?: Record<number, number>;
  absent?: boolean;
}
export const twists: Twist[] = [
  {
    name: "War Chest",
    text: "Start with 550 gold, but every enemy has 20% more health.",
    gold: 550,
    health: 1.2,
  },
  {
    name: "Iron Ranks",
    text: "Orc Warriors arrive in armor. Clubmen crush it, arrows don’t.",
    swap: { 9: 10 },
  },
  {
    name: "Forced March",
    text: "Every enemy marches 25% faster.",
    speed: 1.25,
  },
  {
    name: "Quick Hands",
    text: "Your defenders recharge twice as fast. Enemies have 15% more health.",
    recharge: 0.5,
    health: 1.15,
  },
  {
    name: "The Wolf King",
    text: "Attila’s aura is twice as strong. He charges and moves twice as often. Enemies have 10% more health.",
    aura: 2,
    chief: 0.5,
    health: 1.1,
  },
  { name: "Short-Handed", text: "", absent: true },
];
const pairs = [
  [3, 6],
  [4, 7],
  [0, 5],
  [2, 7],
  [1, 3],
  [5, 6],
];
export const places: Record<Encounter, string> = {
  quick: "the Village Green",
  convoy: "the Convoy Road",
  ford: "the Golden Ford",
};
const maps = { quick, convoy, ford };
export interface Daily {
  day: number;
  mode: Encounter;
  twist: Twist;
  // Classes that cannot be deployed today.
  missing: number[];
  schedule: typeof quick;
}
export const DAY = 86400000;
export const today = () => Math.floor(Date.now() / DAY);
export const dateOf = (day: number) =>
  new Date(day * DAY).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export function dailyOf(day: number): Daily {
  let seed = Math.imul(day ^ 0x5bd1e995, 0x9e3779b1);
  const random = (n: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
  const mode = (["ford", "quick", "convoy"] as const)[day % 3];
  // Shift by one after each round, so maps and twists meet in new pairs.
  let twist = twists[(day + Math.floor(day / twists.length)) % twists.length];
  const missing = twist.absent ? pairs[random(pairs.length)] : [];
  if (missing.length)
    twist = {
      ...twist,
      text:
        roles[missing[0]] + " and " + roles[missing[1]] + " are away today.",
    };
  // Shuffle the lanes. The Warlord keeps his.
  const lanes = [0, 1, 2, 4, 5];
  for (let i = lanes.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }
  lanes.splice(bossLane, 0, bossLane);
  return {
    day,
    mode,
    twist,
    missing,
    schedule: maps[mode].map(([t, lane, id]) => [
      t,
      lanes[lane],
      twist.swap?.[id] ?? id,
    ]),
  };
}
export const titleOf = (g: Battle) =>
  g.daily
    ? "Daily Battle · " + dateOf(g.daily.day)
    : names[g.mode] + " · " + g.level;
export function guideOf(g: Battle) {
  if (!g.daily) return guides[g.mode];
  const { schedule, twist } = g.daily;
  const lanes = [
    ...new Set(schedule.filter(([t]) => t < 45).map(([, l]) => l + 1)),
  ].sort();
  return {
    lanes: lanes.join(", ").replace(/, (\d)$/, " and $1"),
    opening: twist.name + " · Lanes " + lanes.join(", "),
    hint: twist.text,
    waves: Array(5).fill(twist.name) as string[],
  };
}
export const auraOf = (g: Battle) =>
  Math.round(hero.aura * (g.daily?.twist.aura ?? 1) * 100);

export const medals = ["", "Bronze", "Silver", "Gold"];
// Gates decide the medal, so it means the same under every twist.
export const medalOf = (gates: number, defended: boolean) =>
  defended ? (gates === 6 ? 3 : gates >= 4 ? 2 : 1) : 0;

export interface Played {
  score: number;
  medal: number;
  tries: number;
}
const KEY = "briar-daily-v1";
type Store = Pick<Storage, "getItem" | "setItem">;
function history(storage: Store): Record<string, Played> {
  try {
    const saved = JSON.parse(storage.getItem(KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}
// Consecutive finished days up to the given one. Today may still be open.
export function progress(day: number, storage: Store) {
  const days = history(storage);
  let streak = 0;
  for (let d = days[day] ? day : day - 1; days[d]; d--) streak++;
  return { played: days[day] as Played | undefined, streak };
}
export function saveDaily(g: Battle, storage: Store) {
  const days = history(storage),
    day = g.daily!.day,
    old = days[day];
  days[day] = {
    score: Math.max(g.score, old?.score ?? 0),
    medal: Math.max(
      medalOf(6 - g.spent.size, g.end === "Village defended"),
      old?.medal ?? 0,
    ),
    tries: (old?.tries ?? 0) + 1,
  };
  const kept = Object.entries(days).sort(([a], [b]) => +b - +a);
  storage.setItem(KEY, JSON.stringify(Object.fromEntries(kept.slice(0, 400))));
  return progress(day, storage);
}
// A short, spoiler-free result to post anywhere. Gates show as squares.
export function brag(g: Battle, streak: number) {
  const { twist, mode, day } = g.daily!;
  const medal = medalOf(6 - g.spent.size, g.end === "Village defended");
  return [
    "Attila’s Army · Daily " + dateOf(day),
    twist.name + " on " + places[mode],
    [0, 1, 2, 3, 4, 5].map((l) => (g.spent.has(l) ? "🟥" : "🟩")).join("") +
      " " +
      (["💀", "🥉", "🥈", "🥇"][medal] ?? ""),
    g.score.toLocaleString("en") +
      " points" +
      (streak > 1 ? " · 🔥 " + streak + " days" : ""),
  ].join("\n");
}
