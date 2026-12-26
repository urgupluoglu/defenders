import { battle } from "./battle";
import { stats } from "./config";
import { freshUnit, type Battle } from "./types";
export function previewScene() {
  let game = battle();
  game.gold = 4000;
  game.call();
  game.spawn = 73;
  game.time = 300;
  game.clock = 300;
  for (let [id, k] of [
    [4, 22],
    [5, 32],
    [7, 12],
    [0, 15],
    [6, 25],
    [1, 24],
    [3, 43],
    [2, 45],
  ])
    game.deploy(id, k);
  game.lead(35);
  for (let d of game.units) {
    d.cd = 0;
    d.ready = 300 + d.id * 4;
  }
  for (let [id, l, x] of [
    [14, 2, 2.95],
    [10, 1, 2.48],
    [11, 1, 4.6],
    [13, 3, 2],
    [9, 4, 1.6],
    [8, 3, 3.55],
    [12, 2, 4.3],
  ]) {
    let max = stats[id][0];
    game.units.push(freshUnit(id, x, l, -1, max, 0));
  }
  game.units[3].hp = 120;
  game.units[4].hp = 310;
  return game;
}
export function stagePreview(game: Battle) {
  let id = (
    {
      332: 5,
      352: 4,
      380: 7,
      401: 3,
      420: 6,
      459: 2,
      493: 0,
      529: 1,
      560: 15,
    } as Record<number, number>
  )[game.time];
  if (id !== undefined)
    game.activate(game.units.find((u) => u.id === id && u.hp));
  if (game.time === 595) game.events.push({ lane: 3, t: game.time });
}
