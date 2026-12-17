import type { Battle, Unit } from "./types";
export function createAudio() {
  let ac: AudioContext | undefined,
    bus: GainNode,
    beat = 0,
    nextNote = 0,
    enabled = false;
  const hits = new WeakMap<Unit, number>(),
    spells = new WeakMap<Unit, number>();
  function tone(
    f: number,
    d: number,
    g: number,
    type: OscillatorType = "sine",
    end = f,
  ) {
    if (!ac || !enabled || document.hidden) return;
    let a = ac.createOscillator(),
      v = ac.createGain(),
      now = ac.currentTime;
    a.type = type;
    a.frequency.setValueAtTime(f, now);
    a.frequency.exponentialRampToValueAtTime(end, now + d);
    v.gain.setValueAtTime(0.0001, now);
    v.gain.exponentialRampToValueAtTime(g, now + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, now + d);
    a.connect(v);
    v.connect(bus);
    a.start();
    a.stop(now + d);
  }
  function audioStart() {
    if (!enabled) return;
    if (!ac) {
      ac = new AudioContext();
      bus = ac.createGain();
      bus.gain.value = 0.45;
      bus.connect(ac.destination);
    }
    ac.resume();
  }

  function audioTick(game: Battle) {
    if (!ac || !enabled || game.paused || game.end) return;
    if (ac.currentTime > nextNote) {
      let notes = [
        146.83, 220, 293.66, 349.23, 130.81, 196, 261.63, 329.63, 116.54,
        174.61, 233.08, 293.66, 130.81, 196, 329.63, 261.63,
      ];
      let i = beat++ % 16;
      nextNote = ac.currentTime + 0.36;
      tone(notes[i], 0.77, 0.077, "triangle");
      if (i % 4 === 0) tone(notes[i] / 2, 1.6, 0.096);
      if (i % 2 === 0) tone(notes[i] * 2, 0.51, 0.029);
    }
    for (let u of game.units) {
      if (u.attack > 0 && hits.get(u) !== u.attack) {
        hits.set(u, u.attack);
        if (u.id === 4 || u.id === 5 || u.id === 7)
          tone(310, 0.26, 0.061, "sine", 840);
        else tone(u.id === 3 ? 540 : 157, 0.12, 0.044, "triangle", 72);
      }
      if (u.flash > 0 && spells.get(u) !== u.flash) {
        spells.set(u, u.flash);
        tone(380, 0.4, 0.092, "triangle", 1170);
      }
    }
  }
  return {
    tick: audioTick,
    set(on: boolean) {
      enabled = on;
      if (on) audioStart();
      else ac?.suspend();
    },
    dispose() {
      ac?.close();
    },
  };
}
