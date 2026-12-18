import { convoy, type Encounter } from "./encounters";
import {
  TICKS_PER_SECOND as Hz,
  stats,
  covers,
  cooldown,
  starts,
  schedule as quick,
} from "./config";
import { freshUnit, type Difficulty, type Unit, type Battle } from "./types";
export function battle(
  level: Difficulty = "Normal",
  mode: Encounter = "quick",
) {
  const schedule = mode === "quick" ? quick : convoy;
  const mult = { Easy: 0.8, Normal: 1, Hard: 1.2 }[level],
    sold = Array.from({ length: 8 }, (): number[] => []);
  const g: Battle = {
    call,
    deploy,
    undo,
    sell,
    activate,
    tick,
    level,
    mode,
    schedule,
    lanes: Array.from({ length: 6 }, () => ({
      kills: 0,
      damage: 0,
      healing: 0,
      blocked: 0,
    })),
    speed: 1.1,
    stage: 0,
    score: 0,
    gold: 300,
    prep: 20 * Hz,
    bossBreak: 0,
    time: 0,
    paused: false,
    end: "",
    units: [],
    spent: new Set(),
    spawn: 0,
    kills: 0,
    cleared: 0,
    events: [],
    clock: 0,
  };
  function add(id: number, x: number, lane: number, k: number) {
    let max = stats[id][0] * (id >= 8 ? mult : 1);
    let u = freshUnit(
      id,
      x,
      lane,
      k,
      max,
      Math.max(g.time + 300, id < 8 ? sold[id].shift() || 0 : 0),
    );
    g.units.push(u);
    return u;
  }
  function call() {
    if (!g.paused && !g.end) {
      g.prep = 0;
      g.bossBreak = 0;
    }
  }
  function deploy(id: number, k: number) {
    if (
      g.paused ||
      g.end ||
      !Number.isInteger(id) ||
      id < 0 ||
      id > 7 ||
      !Number.isInteger(k) ||
      k < 0 ||
      k >= 60
    )
      return false;
    if (g.gold < stats[id][1]) return false;
    let x = (k % 10) - 4.5,
      lane = Math.floor(k / 10);
    if (
      g.units.some(
        (u) => u.hp > 0 && u.lane === lane && Math.abs(u.x - x) < 0.59,
      )
    )
      return false;
    g.placement = { unit: add(id, x, lane, k), remaining: 3 * Hz };
    g.gold -= stats[id][1];
    return true;
  }
  function undo() {
    const unit = g.placement?.unit;
    if (!unit || !sell(unit)) return false;
    // Keep the normal cooldown protection but refund the other half too.
    g.gold += stats[unit.id][1] / 2;
    return true;
  }
  function sell(u: Unit) {
    if (g.paused || g.end || !g.units.includes(u) || u.id >= 8 || u.hp <= 0)
      return false;
    if (g.placement?.unit === u) delete g.placement;
    if (u.cd > g.time) {
      sold[u.id].push(u.cd);
      sold[u.id].sort((a, b) => b - a);
    }
    g.gold += stats[u.id][1] / 2;
    g.units.splice(g.units.indexOf(u), 1);
    return true;
  }
  function hit(u: Unit, d: number, gate = false) {
    if (u.id >= 8 && !gate) g.lanes[u.lane].damage += Math.min(u.hp, d);
    u.hp = Math.max(0, u.hp - d);
    u.hit = g.time;
    if (!u.hp) {
      if (g.placement?.unit === u) delete g.placement;
      u.dead = g.time;
      if (u.id >= 8) {
        g.cleared++;
        if (!gate && u.id !== 14) {
          g.kills++;
          g.lanes[u.lane].kills++;
          g.gold += stats[u.id][6]!;
        }
      }
    }
  }
  const distance = (a: Unit, b: Unit) => Math.hypot(a.x - b.x, a.lane - b.lane);
  function targets(d: Unit) {
    const list = g.units.filter(
      (e) => e.hp && e.id >= 8 && covers(d.id, e.x - d.x, e.lane - d.lane),
    );
    const cluster = (e: Unit) => list.filter((a) => distance(a, e) <= 1).length;
    const speed = (e: Unit) => stats[e.id][5]!;
    return list.sort((a, b) => {
      if (d.id === 4) return cluster(b) - cluster(a) || a.x - b.x;
      if (d.id === 5)
        return (
          Number(a.slow > g.time) - Number(b.slow > g.time) ||
          speed(b) - speed(a) ||
          a.x - b.x
        );
      return a.x - b.x;
    });
  }
  function wounded(d: Unit) {
    return g.units
      .filter(
        (a) =>
          a !== d &&
          a.hp &&
          a.id < 8 &&
          a.hp < a.max &&
          covers(7, a.x - d.x, a.lane - d.lane),
      )
      .sort((a, b) => a.hp / a.max - b.hp / b.max);
  }

  function heal(a: Unit, n: number) {
    if (a.id < 8) g.lanes[a.lane].healing += Math.min(n, a.max - a.hp);
    a.hp = Math.min(a.max, a.hp + n);
    a.healed = g.time;
  }
  function strike(d: Unit, e: Unit, n: number) {
    hit(
      e,
      n *
        (d.lane !== e.lane ? 0.75 : 1) *
        (e.id === 14 && d.id === 3
          ? 0.55
          : e.id === 10
            ? d.id === 3
              ? 0.5
              : d.id === 2
                ? 1.5
                : 1
            : 1),
    );
  }
  function activate(d?: Unit) {
    if (
      !d ||
      !d.hp ||
      !g.units.includes(d) ||
      d.id >= 8 ||
      g.paused ||
      g.end ||
      g.prep ||
      g.bossBreak ||
      g.time < d.cd
    )
      return false;
    let id = d.id,
      list = targets(d);
    if (id === 5)
      list = g.units.filter((e) => e.hp && e.id >= 8 && e.lane === d.lane);
    if (id === 7) list = wounded(d);
    if (!list.length && id !== 0 && id !== 6) return false;
    d.cd = g.time + cooldown[id] * 30;
    d.flash = g.time;
    d.arcs = list.slice(0, 4).map((e) => [e.x, e.lane]);
    if (id === 0 || id === 6) d.guard = g.time + (id === 0 ? 180 : 150);
    if (id === 1 || id === 4)
      for (let e of list.slice(0, id === 1 ? 3 : 4))
        strike(d, e, id === 1 ? 60 : 70);
    if (id === 2 || id === 5)
      for (let e of list) {
        e.stop = Math.max(e.stop, g.time + (e.id === 14 ? 45 : 90));
        if (id === 2) e.stun = e.stop;
        e.cast = 0;
        e.attack = -100;
        e.walk = false;
      }
    if (id === 3) d.volley = 5;
    if (id === 7) for (let a of list) heal(a, 100);
    return true;
  }

  function finish(reason: string) {
    g.end = reason;
    g.score =
      g.kills * 10 +
      100 * (6 - g.spent.size) +
      (reason === "Village defended"
        ? 1000 + 5 * Math.floor(Math.max(0, 9000 - g.time) / 30)
        : 0);
  }
  function tick() {
    if (g.paused || g.end) return;
    if (g.placement && --g.placement.remaining === 0) delete g.placement;
    if (g.bossBreak) {
      g.bossBreak--;
      return;
    }
    g.clock++;
    if (g.prep) {
      g.prep--;
      return;
    }
    let t = g.time++;
    if (g.time % 30 === 0) g.gold += 3;
    g.stage = starts.filter((s) => t >= s * 30).length - 1;
    g.speed = (110 + 5 * g.stage) / 100;
    while (g.spawn < schedule.length && t === schedule[g.spawn][0] * 30) {
      let [, lane, id] = schedule[g.spawn++];
      add(id, 5, lane, -1);
    }
    g.units = g.units.filter((u) => u.hp > 0 || g.time - u.dead! < 20);
    let living = g.units.filter((u) => u.hp > 0),
      enemies = living.filter((u) => u.id >= 8),
      allies = living.filter((u) => u.id < 8);
    for (let d of allies) {
      if (d.volley && t % 4 === 0) {
        let e = targets(d)[0];
        if (e) {
          strike(d, e, 15);
          d.target = e.x;
          d.burst = g.time;
        }
        d.volley--;
      }
      if (d.ready <= t) {
        let target = d.id === 7 ? wounded(d)[0] : targets(d)[0];
        if (target) {
          d.attack = g.time;
          d.ready = t + Math.round(stats[d.id][3] / g.speed);
          d.target = target.x;
          d.targetLane = target.lane;
          d.aim = target;
        }
      }
      if (g.time - d.attack !== 8) continue;
      if (d.id === 7) {
        let a = wounded(d)[0];
        if (a) heal(a, 20);
        continue;
      }
      let valid = targets(d),
        e = d.aim && valid.includes(d.aim) ? d.aim : valid[0];
      if (!e) continue;
      if (d.id === 4) {
        for (let a of valid) if (a.hp && distance(a, e) <= 1) strike(d, a, 36);
      } else strike(d, e, stats[d.id][2]);
      if (d.id === 5) e.slow = g.time + (e.id === 14 ? 30 : 60);
    }
    for (let e of enemies.sort((a, b) => b.id - a.id)) {
      if (!e.hp || e.stop > t) continue;
      let spec = stats[e.id];
      if (e.id === 12) {
        if (e.cast && t >= e.cast) {
          let ally = enemies
            .filter(
              (a) => a !== e && a.hp && a.hp < a.max && distance(a, e) <= 2,
            )
            .sort((a, b) => a.hp - b.hp)[0];
          if (ally) heal(ally, 15);
          e.cast = 0;
        }
        if (!e.cast && t >= e.nextCast) {
          e.nextCast = t + 60;
          e.cast = t + 30;
        }
      }

      let target = allies
        .filter(
          (d) =>
            d.hp && d.lane === e.lane && d.x <= e.x && e.x - d.x <= spec[4],
        )
        .sort((a, b) => b.x - a.x)[0];
      e.walk = !target;
      if (target) {
        if (e.ready <= t) {
          e.attack = g.time;
          e.target = target.x;
          e.ready = t + Math.round(30 / g.speed);
        }
        if (g.time - e.attack === 8) {
          const incoming =
            spec[2] * mult * (e.id === 14 && e.hp < e.max / 2 ? 1.25 : 1);
          const damage =
            incoming * (target.guard > t ? (target.id === 6 ? 0 : 0.5) : 1);
          g.lanes[target.lane].blocked += incoming - damage;
          hit(target, damage);
        }
      } else e.x -= (spec[5]! * g.speed * (e.slow > t ? 0.7 : 1)) / 30;
      if (e.x <= -5) {
        const event = { lane: e.lane, enemy: e.id, tick: g.time };
        if (g.spent.has(e.lane)) {
          g.breach = event;
          return finish("Village breached");
        }
        g.firstGate ??= event;
        g.spent.add(e.lane);
        g.events.push({ lane: e.lane, t: g.time });
        for (let other of enemies)
          if (other.lane === e.lane && other.hp && other.id !== 14)
            hit(other, other.hp, true);
        if (e.id === 14) {
          hit(e, e.max / 4, true);
          e.x = -2;
        }
      }
    }
    if (g.cleared === schedule.length) return finish("Village defended");
    if (g.time === starts[5] * 30) g.bossBreak = 10 * Hz;
  }
  return g;
}
