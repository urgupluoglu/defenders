// Balance and spawn tables use 30 ticks per authored second. Play them 20% faster.
export const TICKS_PER_SECOND = 36;
export const COMBAT_PACE = 1.3;
// Change RULES with every edit that alters a battle. A version stays in PLAYABLE
// while battles under it still play out exactly as they did.
export const RULES = "1.6.0";
export const PLAYABLE = ["1.4.0", RULES];
// Upgrades and moving defenders arrived in 1.6.0.
export const hasTactics = (rules: string) => rules !== "1.4.0";
export type Stats = [
  hp: number,
  gold: number,
  damage: number,
  interval: number,
  range: number,
  speed?: number,
  bounty?: number,
];
export const UnitId = {
  Swordsman: 0,
  Spearman: 1,
  Clubman: 2,
  Archer: 3,
  Sorcerer: 4,
  IceMage: 5,
  Shieldman: 6,
  Healer: 7,
  Goblin: 8,
  Orc: 9,
  ArmoredOrc: 10,
  GoblinArcher: 11,
  Shaman: 12,
  Troll: 13,
  Warlord: 14,
  Attila: 15,
} as const;
export const isEnemy = (id: number) => id >= 8 && id < 15;
// Times are in simulation ticks, reach in cells.
export const hero = {
  move: 15 * TICKS_PER_SECOND,
  respawn: 45 * TICKS_PER_SECOND,
  charge: 30 * TICKS_PER_SECOND,
  chargeDamage: 60,
  chargeReach: 3,
  knockback: 1,
  bossKnockback: 0.25,
  aura: 0.15,
  // Cells per tick while he runs to another tile.
  run: 0.14,
};
// Ability strength. A kill by an ability pays the bonus on top of the bounty.
export const might = {
  pierce: 80,
  volley: 5,
  lightning: 90,
  restore: 130,
  bonus: 5,
};
// The Warlord's Slam, in combat ticks. Stun, Freeze or Charge breaks the wind-up.
export const slam = {
  every: 300,
  windup: 60,
  damage: 90,
  reach: 2,
  stagger: 90,
  // Damage multiplier while he is staggered.
  exposed: 1.5,
  // Health he recovers when it lands.
  heal: 100,
};
// Each rank adds half of the original health, damage and healing.
export const upgrade = { ranks: 2, power: 0.5 };
export const upgradeCost = (id: number) =>
  Math.round((stats[id][1] * 0.75) / 10) * 10;
// Ticks before a defender can move again.
export const moveDelay = 12 * TICKS_PER_SECOND;
export const hillPower = 1.25;
export const fordSpeed = 0.55;
export const inAura = (dx: number, dz: number) =>
  Math.abs(dx) <= 1 && Math.abs(dz) <= 1;
export const roles = [
  "Swordsman",
  "Spearman",
  "Clubman",
  "Archer",
  "Sorcerer",
  "Ice Mage",
  "Shieldman",
  "Healer",
  "Goblin",
  "Orc Warrior",
  "Armored Orc",
  "Goblin Archer",
  "Troll Shaman",
  "Troll",
  "Orc Warlord",
  "Attila",
];
export const sideRange: Record<number, number> = { 4: 2, 5: 3, 7: 2 };
export function covers(id: number, dx: number, dz: number) {
  const lane = Math.abs(dz);
  if (lane > 1 || (lane === 1 && !sideRange[id])) return false;
  const reach = lane ? sideRange[id] : stats[id][4];
  return id === 7 ? Math.abs(dx) <= reach : dx > 0 && dx <= reach;
}
export const schedule: [number, number, number][] = [
  [0, 1, 8],
  [3, 3, 8],
  [6, 5, 8],
  [11, 1, 8],
  [16, 3, 8],
  [21, 5, 8],
  [29, 3, 8],
  [36, 1, 8],
];
export const starts = [0, 45, 90, 150, 210, 240],
  bossLane = 3;
function wavePlan(n: number, ids: number[], lanes: string) {
  let t = starts[n],
    span = starts[n + 1] - t;
  ids.forEach((id, i) =>
    schedule.push([
      t + Math.floor((i * span) / ids.length),
      Number(lanes[i]) - 1,
      id,
    ]),
  );
}
wavePlan(1, [8, 8, 8, 9, 9, 10, 8, 9, 8, 10, 9, 8], "135246315426");
wavePlan(
  2,
  [9, 8, 11, 8, 10, 8, 11, 9, 8, 11, 9, 8, 10, 11, 8, 9],
  "2631456213456214",
);
wavePlan(
  3,
  [9, 12, 8, 8, 10, 12, 9, 8, 9, 8, 12, 8, 10, 9, 8, 12, 9, 8, 8, 9],
  "22135561444631135264",
);
wavePlan(4, [13, 13, 9, 8, 8, 9, 8, 8, 9, 8, 8, 9, 8, 8], "25136243516423");
schedule.push([240, bossLane, 14], [240, 2, 9], [240, 4, 9]);
// HP, cost, damage, cooldown ticks, range, cells per second, bounty
export const stats: Record<number, Stats> = {
  1: [180, 80, 25, 36, 2],
  2: [300, 100, 55, 60, 1],
  4: [100, 140, 36, 60, 4],
  5: [110, 120, 12, 36, 4],
  6: [550, 80, 15, 45, 1],
  7: [120, 100, 20, 45, 3],
  0: [250, 60, 20, 30, 1],
  3: [110, 100, 15, 24, 10],
  8: [60, 0, 10, 30, 0.63, 0.55, 5],
  9: [160, 0, 18, 30, 0.63, 0.32, 10],
  10: [220, 0, 20, 30, 0.63, 0.28, 15],
  11: [85, 0, 12, 30, 3, 0.35, 10],
  12: [130, 0, 8, 30, 0.63, 0.25, 15],
  13: [450, 0, 32, 30, 0.63, 0.2, 15],
  14: [3000, 0, 45, 30, 0.63, 0.25, 0],
  15: [450, 0, 25, 30, 1],
};
export const cooldown = [20, 18, 24, 18, 30, 25, 25, 24];
export const powers: Record<number, string> = {
  ...[
    "Guard",
    "Pierce",
    "Stun",
    "Volley",
    "Lightning",
    "Freeze",
    "Fortify",
    "Restore",
  ],
  15: "Charge",
};
export const how: Record<number, string> = {
  ...[
    "Half damage for 5s",
    might.pierce + " damage to 3 targets",
    "Stun nearby foes for 2.5s",
    might.volley + " arrows pierce the whole lane",
    might.lightning + " lightning damage to 4 foes",
    "Freeze lane for 2.5s",
    "Immune for 4.2s",
    "Heal nearby allies for " + might.restore,
  ],
  15: "60 damage and knockback up to 3 cells ahead",
};
export const traits: Record<number, string> = {
  ...[
    "Blocks the front line",
    "Reaches over an ally",
    "Crushes armor",
    "Covers a full lane",
    "Targets clusters · Blue cells deal 75%",
    "Fastest unslowed first · Blue cells deal 75%",
    "Absorbs damage",
    "Lowest HP % first · Full healing in green",
  ],
  15: "Leads from the front · Nearby defenders attack 15% faster",
};

// Counters shown in the wave preview.
export const weakness: Record<number, string> = {
  8: "Weak to any defender",
  9: "Hold with melee, support with ranged",
  10: "Clubman breaks armor · Resists arrows",
  11: "Shieldman absorbs arrows",
  12: "Stun or Freeze stops healing",
  13: "Slow with an Ice Mage",
  14: "Interrupt Slam · Sorcerers · Resists arrows",
};
