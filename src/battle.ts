import { plans, terrain, type Encounter } from "./encounters";
import {
  TICKS_PER_SECOND as Hz,
  COMBAT_PACE,
  RULES,
  hero,
  inAura,
  isEnemy,
  might,
  slam,
  stats,
  covers,
  cooldown,
  starts,
  fordSpeed,
  hasTactics,
  hillPower,
  moveDelay,
  upgrade as growth,
  upgradeCost,
} from "./config";
import type { Daily } from "./daily";
import { freshUnit, type Difficulty, type Unit, type Battle } from "./types";
export function battle(
  level: Difficulty = "Normal",
  mode: Encounter = "quick",
  rules = RULES,
  daily?: Daily,
) {
  if (daily) mode = daily.mode;
  const twist = daily?.twist,
    recharge = twist?.recharge ?? 1,
    chiefly = twist?.chief ?? 1;
  const schedule = daily?.schedule ?? plans[mode],
    { water, hills } = terrain[mode];
  const mult = { Easy: 0.8, Normal: 1, Hard: 1.2 }[level],
    sold = Array.from({ length: 8 }, (): number[] => []);
  const g: Battle = {
    rules,
    tactics: hasTactics(rules),
    upgrade,
    move,
    step: 0,
    log: [],
    hero: { move: 0, respawn: 0, charge: 300 * chiefly },
    call,
    lead,
    deploy,
    undo,
    sell,
    activate,
    tick,
    level,
    mode,
    daily,
    schedule,
    lanes: Array.from({ length: 6 }, () => ({
      kills: 0,
      damage: 0,
      healing: 0,
      blocked: 0,
    })),
    speed: (COMBAT_PACE * 30) / Hz,
    stage: 0,
    score: 0,
    gold: twist?.gold ?? 300,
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
    let max = stats[id][0] * (isEnemy(id) ? mult * (twist?.health ?? 1) : 1);
    let u = freshUnit(
      id,
      x,
      lane,
      k,
      max,
      Math.max(
        g.time + 300 * (id < 8 ? recharge : 1),
        id < 8 ? sold[id].shift() || 0 : 0,
      ),
    );
    g.units.push(u);
    return u;
  }
  function call() {
    if (g.paused || g.end) return false;
    g.log.push([g.step, "call"]);
    g.prep = 0;
    g.bossBreak = 0;
    return true;
  }
  function free(x: number, lane: number) {
    if (water.includes(lane * 10 + x + 4.5)) return false;
    return !g.units.some(
      (u) => u.hp > 0 && u.lane === lane && Math.abs(u.x - x) < 0.59,
    );
  }
  // Place Attila, or send him to another cell. Planning time costs no cooldown.
  function lead(k: number) {
    const h = g.hero;
    if (g.paused || g.end || !Number.isInteger(k) || k < 0 || k >= 60)
      return false;
    const x = (k % 10) - 4.5,
      lane = Math.floor(k / 10),
      planning = g.prep > 0 || g.bossBreak > 0;
    if (!free(x, lane)) return false;
    if (!h.unit) {
      if (g.time < h.respawn) return false;
      h.unit = add(15, x, lane, k);
      h.unit.cd = Math.max(h.charge, g.time);
    } else {
      const u = h.unit;
      if (!planning && g.time < h.move) return false;
      travel(u, x, lane, k, planning);
    }
    if (!planning) h.move = g.time + hero.move * chiefly;
    g.log.push([g.step, "lead", k]);
    return true;
  }
  const idle = (u?: Unit): u is Unit =>
    !!u &&
    g.tactics &&
    !g.paused &&
    !g.end &&
    u.id < 8 &&
    u.hp > 0 &&
    g.units.includes(u) &&
    (u.travel ?? 0) <= g.time;
  function upgrade(u?: Unit) {
    if (!idle(u) || (u.rank ?? 0) >= growth.ranks) return false;
    const cost = upgradeCost(u.id);
    if (g.gold < cost) return false;
    g.gold -= cost;
    u.rank = (u.rank ?? 0) + 1;
    const extra = stats[u.id][0] * growth.power;
    u.max += extra;
    u.hp += extra;
    if (g.placement?.unit === u) delete g.placement;
    g.log.push([g.step, "upgrade", u.k]);
    return true;
  }
  // Send a defender to another cell. He neither fights nor gets hit on the way.
  function move(u: Unit | undefined, k: number) {
    const planning = g.prep > 0 || g.bossBreak > 0;
    if (!idle(u) || !Number.isInteger(k) || k < 0 || k >= 60) return false;
    if (!planning && g.time < (u.moved ?? 0)) return false;
    const x = (k % 10) - 4.5,
      lane = Math.floor(k / 10);
    if (!free(x, lane)) return false;
    g.log.push([g.step, "move", u.k, k]);
    if (g.placement?.unit === u) delete g.placement;
    travel(u, x, lane, k, planning);
    if (!planning) u.moved = g.time + moveDelay;
    return true;
  }
  function travel(
    u: Unit,
    x: number,
    lane: number,
    k: number,
    planning: boolean,
  ) {
    if (!planning)
      u.travel =
        g.time +
        Math.ceil(Math.sqrt((x - u.x) ** 2 + (lane - u.lane) ** 2) / hero.run);
    u.x = x;
    u.lane = lane;
    u.k = k;
    u.attack = -100;
    u.ready = 0;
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
    if (g.gold < stats[id][1] || daily?.missing.includes(id)) return false;
    let x = (k % 10) - 4.5,
      lane = Math.floor(k / 10);
    if (!free(x, lane)) return false;
    g.placement = { unit: add(id, x, lane, k), remaining: 3 * Hz };
    g.gold -= stats[id][1];
    g.log.push([g.step, "deploy", id, k]);
    return true;
  }
  function undo() {
    const unit = g.placement?.unit;
    if (!unit || !remove(unit)) return false;
    // Keep the normal cooldown protection but refund the other half too.
    g.gold += stats[unit.id][1] / 2;
    g.log.push([g.step, "undo"]);
    return true;
  }
  function sell(u: Unit) {
    if (!remove(u)) return false;
    g.log.push([g.step, "sell", u.k]);
    return true;
  }
  function remove(u: Unit) {
    if (g.paused || g.end || !g.units.includes(u) || u.id > 7 || u.hp <= 0)
      return false;
    if (g.placement?.unit === u) delete g.placement;
    if (u.cd > g.time) {
      sold[u.id].push(u.cd);
      sold[u.id].sort((a, b) => b - a);
    }
    g.gold += (stats[u.id][1] + (u.rank ?? 0) * upgradeCost(u.id)) / 2;
    g.units.splice(g.units.indexOf(u), 1);
    return true;
  }
  function hit(u: Unit, d: number, gate = false, skill = false) {
    if (isEnemy(u.id) && !gate) g.lanes[u.lane].damage += Math.min(u.hp, d);
    u.hp = Math.max(0, u.hp - d);
    u.hit = g.time;
    if (!u.hp) {
      if (g.placement?.unit === u) delete g.placement;
      u.dead = g.time;
      if (g.hero.unit === u) {
        delete g.hero.unit;
        g.hero.respawn = g.time + hero.respawn;
        g.hero.charge = u.cd;
      }
      if (isEnemy(u.id)) {
        g.cleared++;
        if (!gate && u.id !== 14) {
          g.kills++;
          g.lanes[u.lane].kills++;
          g.gold += stats[u.id][6]! + (skill ? might.bonus : 0);
        }
      }
    }
  }
  const distance = (a: Unit, b: Unit) =>
    Math.sqrt((a.x - b.x) ** 2 + (a.lane - b.lane) ** 2);
  function targets(d: Unit) {
    const list = g.units.filter(
      (e) => e.hp && isEnemy(e.id) && covers(d.id, e.x - d.x, e.lane - d.lane),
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
          !isEnemy(a.id) &&
          a.hp < a.max &&
          covers(7, a.x - d.x, a.lane - d.lane),
      )
      .sort((a, b) => a.hp / a.max - b.hp / b.max);
  }

  function heal(a: Unit, n: number) {
    if (!isEnemy(a.id)) g.lanes[a.lane].healing += Math.min(n, a.max - a.hp);
    a.hp = Math.min(a.max, a.hp + n);
    a.healed = g.time;
  }
  const strength = (d: Unit) =>
    (1 + (d.rank ?? 0) * growth.power) * (hills.includes(d.k) ? hillPower : 1);
  function strike(d: Unit, e: Unit, n: number, skill = false) {
    hit(
      e,
      n *
        strength(d) *
        (d.lane !== e.lane ? 0.75 : 1) *
        (g.time < (e.broke ?? -Infinity) + slam.stagger ? slam.exposed : 1) *
        (e.id === 14 && d.id === 3
          ? 0.55
          : e.id === 10
            ? d.id === 3
              ? 0.5
              : d.id === 2
                ? 1.5
                : 1
            : 1),
      false,
      skill,
    );
  }
  function interrupt(e: Unit) {
    if (e.id === 14 && e.cast) {
      e.broke = g.time;
      e.stop = Math.max(e.stop, g.time + slam.stagger);
    }
    e.cast = 0;
  }
  // Guard halves incoming damage. Fortify stops it.
  function wound(target: Unit, incoming: number) {
    const damage =
      incoming * (target.guard > g.time - 1 ? (target.id === 6 ? 0 : 0.5) : 1);
    g.lanes[target.lane].blocked += incoming - damage;
    hit(target, damage);
  }
  function activate(d?: Unit) {
    if (
      !d ||
      !d.hp ||
      !g.units.includes(d) ||
      isEnemy(d.id) ||
      (d.travel ?? 0) > g.time ||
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
      list = g.units.filter((e) => e.hp && isEnemy(e.id) && e.lane === d.lane);
    if (id === 7) list = wounded(d);
    if (id === 15)
      list = g.units.filter(
        (e) =>
          e.hp &&
          isEnemy(e.id) &&
          e.lane === d.lane &&
          e.x > d.x &&
          e.x - d.x <= hero.chargeReach,
      );
    if (!list.length && id !== 0 && id !== 6) return false;
    d.cd =
      g.time +
      (id === 15 ? hero.charge * chiefly : cooldown[id] * 30 * recharge);
    d.flash = g.time;
    d.arcs = list.slice(0, 4).map((e) => [e.x, e.lane]);
    if (id === 0 || id === 6) d.guard = g.time + (id === 0 ? 180 : 150);
    if (id === 1 || id === 4)
      for (let e of list.slice(0, id === 1 ? 3 : 4))
        strike(d, e, id === 1 ? might.pierce : might.lightning, true);
    if (id === 2 || id === 5)
      for (let e of list) {
        e.stop = Math.max(e.stop, g.time + (e.id === 14 ? 45 : 90));
        if (id === 2) e.stun = e.stop;
        interrupt(e);
        e.attack = -100;
        e.walk = false;
      }
    if (id === 3) d.volley = might.volley;
    if (id === 7) for (let a of list) heal(a, might.restore * strength(d));
    if (id === 15)
      for (const e of list) {
        strike(d, e, hero.chargeDamage, true);
        interrupt(e);
        e.x = Math.min(
          5,
          e.x + (e.id === 14 ? hero.bossKnockback : hero.knockback),
        );
      }
    g.log.push([g.step, "activate", d.k]);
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
    g.step++;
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
    while (g.spawn < schedule.length && t === schedule[g.spawn][0] * 30) {
      let [, lane, id] = schedule[g.spawn++];
      add(id, 5, lane, -1);
    }
    g.units = g.units.filter((u) => u.hp > 0 || g.time - u.dead! < 20);
    let living = g.units.filter((u) => u.hp > 0),
      enemies = living.filter((u) => isEnemy(u.id)),
      allies = living.filter(
        (u) => !isEnemy(u.id) && (u.travel ?? 0) <= g.time,
      );
    const chief = allies.find((u) => u.id === 15);
    const pace = (d: Unit) =>
      chief && d !== chief && inAura(d.x - chief.x, d.lane - chief.lane)
        ? g.speed * (1 + hero.aura * (twist?.aura ?? 1))
        : g.speed;
    for (let d of allies) {
      if (d.volley && t % 4 === 0) {
        // Since 1.6.0 the arrows fly through everyone in the lane.
        const list = targets(d);
        if (list.length) {
          for (const e of g.tactics ? list : list.slice(0, 1))
            strike(d, e, 15, true);
          d.target = list[0].x;
          d.burst = g.time;
        }
        d.volley--;
      }
      if (d.ready <= t) {
        let target = d.id === 7 ? wounded(d)[0] : targets(d)[0];
        if (target) {
          d.attack = g.time;
          d.ready = t + Math.round(stats[d.id][3] / pace(d));
          d.target = target.x;
          d.targetLane = target.lane;
          d.aim = target;
        }
      }
      if (g.time - d.attack !== 8) continue;
      if (d.id === 7) {
        let a = wounded(d)[0];
        if (a) heal(a, 20 * strength(d));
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

      if (e.id === 14) {
        const near = allies.filter((d) => d.hp && distance(d, e) <= slam.reach);
        if (e.cast) {
          e.walk = false;
          if (t < e.cast) continue;
          for (const d of near) wound(d, slam.damage * mult);
          if (near.length) heal(e, slam.heal);
          e.cast = 0;
          e.flash = g.time;
        } else if (near.length && t >= e.nextCast) {
          e.nextCast = t + slam.every;
          e.cast = t + slam.windup;
          e.attack = -100;
          e.walk = false;
          continue;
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
          wound(target, incoming);
        }
      } else
        e.x -=
          (spec[5]! *
            g.speed *
            (e.slow > t ? 0.7 : 1) *
            (twist?.speed ?? 1) *
            (water.length && e.x > 1 && e.x < 2 ? fordSpeed : 1)) /
          30;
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
