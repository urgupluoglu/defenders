import { battle } from "./battle";
import { stats, UnitId as I } from "./config";
import { freshUnit, type Battle, type Unit } from "./types";

const START = 300,
  END = 790,
  SLAM = 610;
export function previewScene() {
  const game = battle("Normal", "ford");
  game.gold = 4000;
  game.call();
  game.spawn = game.schedule.length;
  game.time = game.clock = START;
  for (const [id, k] of [
    [I.Archer, 13],
    [I.Swordsman, 15],
    [I.IceMage, 23],
    [I.Shieldman, 25],
    [I.Sorcerer, 33],
    [I.Clubman, 45],
    [I.Healer, 34],
    [I.Spearman, 43],
  ])
    game.deploy(id, k);
  game.lead(35);
  delete game.placement;
  for (const d of game.units) {
    d.cd = 0;
    d.ready = START + d.id * 4;
  }
  for (const [id, lane, x] of [
    [I.Goblin, 1, 1.5],
    [I.Goblin, 1, 2.1],
    [I.Goblin, 1, 2.8],
    [I.GoblinArcher, 1, 3.7],
    [I.ArmoredOrc, 2, 2.2],
    [I.Shaman, 2, 3.9],
    [I.Warlord, 3, 2.6],
    [I.Orc, 4, 1.7],
    [I.Troll, 4, 3],
    [I.Orc, 0, 3.6],
  ]) {
    const u = freshUnit(id, x, lane, -1, stats[id][0], 0);
    if (id === I.Warlord) u.nextCast = SLAM;
    game.units.push(u);
  }
  return game;
}
export const previewOver = (game: Battle) => game.time >= END;
export interface Cue {
  title: string;
  detail: string;
  // Whose ability plays in slow motion.
  star?: Unit;
}
// Plays the scripted order for this tick. Some orders come with a caption.
export function stagePreview(game: Battle): Cue | undefined {
  const find = (id: number) => game.units.find((u) => u.id === id && u.hp);
  const use = (id: number) => (game.activate(find(id)) ? find(id) : undefined);
  switch (game.time) {
    case 325:
      return {
        title: "Volley",
        detail: "Five arrows pierce everyone in the lane",
        star: use(I.Archer),
      };
    case 410:
      game.upgrade(find(I.Clubman));
      return {
        title: "Upgrade",
        detail: "More health, damage and healing",
      };
    case 430:
      return void game.upgrade(find(I.Clubman));
    case 440:
      return void use(I.Clubman);
    case 475:
      game.move(find(I.Spearman), 5);
      return {
        title: "Move",
        detail: "Send a defender where he is needed",
      };
    case 540:
      use(I.IceMage);
      return {
        title: "Freeze and strike",
        detail: "Every defender has an ability",
      };
    case 556:
      return void use(I.Sorcerer);
    case 575:
      return void use(I.Healer);
    case SLAM + 28:
      return {
        title: "Charge",
        detail: "Attila breaks the Warlord’s Slam",
        star: use(I.Attila),
      };
    case 715:
      game.events.push({ lane: 4, t: game.time });
      for (const u of game.units)
        if (u.lane === 4 && u.hp && u.k < 0) {
          u.hp = 0;
          u.dead = game.time;
        }
      return {
        title: "Dragon gates",
        detail: "The last defense of each lane",
      };
  }
}
