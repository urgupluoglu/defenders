export type Difficulty = "Easy" | "Normal" | "Hard";
export interface Unit {
  id: number;
  x: number;
  lane: number;
  k: number;
  hp: number;
  max: number;
  guard: number;
  stop: number;
  slow: number;
  nextCast: number;
  cast: number;
  cd: number;
  ready: number;
  attack: number;
  hit: number;
  dead: number | null;
  flash: number;
  healed: number;
  burst: number;
  target: number;
  targetLane: number;
  stun: number;
  walk: boolean;
  volley: number;
  // Upgrades bought, and the combat tick when this defender can move again.
  rank?: number;
  moved?: number;
  // Combat tick when a running unit arrives.
  travel?: number;
  // Combat tick when the Warlord's Slam was interrupted.
  broke?: number;
  arcs?: number[][];
  aim?: Unit;
}
export function freshUnit(
  id: number,
  x: number,
  lane: number,
  k: number,
  max: number,
  cd: number,
): Unit {
  return {
    id,
    x,
    lane,
    k,
    max,
    cd,
    hp: max,
    guard: 0,
    stop: 0,
    slow: 0,
    nextCast: 0,
    cast: 0,
    ready: 0,
    attack: -100,
    hit: -100,
    dead: null,
    flash: -100,
    healed: -100,
    burst: -100,
    target: NaN,
    targetLane: lane,
    stun: 0,
    walk: false,
    volley: 0,
  };
}
export interface LaneStats {
  kills: number;
  damage: number;
  healing: number;
  blocked: number;
}
// [simulation step, command, arguments]
export type Action = [
  step: number,
  name:
    | "deploy"
    | "lead"
    | "sell"
    | "activate"
    | "undo"
    | "call"
    | "upgrade"
    | "move",
  a?: number,
  b?: number,
];
export interface Battle {
  rules: string;
  step: number;
  log: Action[];
  // Attila: his unit while alive, and the combat ticks when he can act again.
  hero: { unit?: Unit; move: number; respawn: number; charge: number };
  lead(k: number): boolean;
  // False when a challenge uses rules from before upgrades and moving.
  tactics: boolean;
  upgrade(u?: Unit): boolean;
  move(u: Unit | undefined, k: number): boolean;
  mode: import("./encounters").Encounter;
  // Set in the Daily Battle.
  daily?: import("./daily").Daily;
  schedule: typeof import("./config").schedule;
  lanes: LaneStats[];
  firstGate?: { lane: number; enemy: number; tick: number };
  breach?: { lane: number; enemy: number; tick: number };
  level: Difficulty;
  speed: number;
  stage: number;
  score: number;
  gold: number;
  prep: number;
  bossBreak: number;
  time: number;
  paused: boolean;
  end: string;
  units: Unit[];
  spent: Set<number>;
  spawn: number;
  kills: number;
  cleared: number;
  events: { lane: number; t: number }[];
  clock: number;
  deploy(id: number, k: number): boolean;
  placement?: { unit: Unit; remaining: number };
  undo(): boolean;
  sell(u: Unit): boolean;
  call(): boolean;
  activate(d?: Unit): boolean;
  tick(): void;
}
