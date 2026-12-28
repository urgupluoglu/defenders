import { dailyOf } from "./daily";
import { PLAYABLE } from "./config";
import { replay, recordingOf, type Recording } from "./replay";
import type { Action, Battle, Difficulty } from "./types";

// A challenge link holds the whole recorded battle. The receiving game replays
// it to work out the score, so a link cannot simply claim a better one.
const FORMAT = 1;
const MAX_LENGTH = 16000;
const MAX_STEPS = 36 * 60 * 30;
const levels: Difficulty[] = ["Easy", "Normal", "Hard"];
const modes = ["quick", "convoy", "ford"] as const;
const names = [
  "deploy",
  "lead",
  "sell",
  "activate",
  "undo",
  "call",
  "upgrade",
  "move",
] as const;
const cells = 60;
// Follows the nine combinations of mode and difficulty.
const DAILY = 9;

export function encode(r: Recording) {
  const bytes = [FORMAT, ...r.rules.split(".").map(Number)];
  const number = (n: number) => {
    for (; n > 127; n >>>= 7) bytes.push((n & 127) | 128);
    bytes.push(n);
  };
  if (r.day) {
    bytes.push(DAILY);
    number(r.day);
  } else bytes.push(modes.indexOf(r.mode) * 3 + levels.indexOf(r.level));
  number(r.steps);
  let last = 0;
  for (const [step, name, a, b] of r.actions) {
    number(step - last);
    last = step;
    // Deploying also stores the class in the upper bits.
    bytes.push(names.indexOf(name) + (name === "deploy" ? a! << 3 : 0));
    if (name === "deploy") bytes.push(b!);
    else if (name !== "undo" && name !== "call") bytes.push(a!);
    if (name === "move") bytes.push(b!);
  }
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
export function decode(text: string): Recording {
  if (!text || text.length > MAX_LENGTH) throw Error("Unexpected length");
  const bytes = Uint8Array.from(
    atob(text.replace(/-/g, "+").replace(/_/g, "/")),
    (c) => c.charCodeAt(0),
  );
  let at = 0;
  const byte = (limit = 256) => {
    if (at >= bytes.length || bytes[at] >= limit) throw Error("Damaged link");
    return bytes[at++];
  };
  const number = () => {
    let n = 0;
    for (let shift = 0; shift < 21; shift += 7) {
      const part = byte();
      n |= (part & 127) << shift;
      if (part < 128) return n;
    }
    throw Error("Damaged link");
  };
  if (byte() !== FORMAT) throw Error("Unknown link format");
  const rules = [byte(), byte(), byte()].join(".");
  const setting = byte(DAILY + 1),
    day = setting === DAILY ? number() : undefined,
    steps = number();
  if (steps > MAX_STEPS) throw Error("Battle is too long");
  const actions: Action[] = [];
  let step = 0;
  while (at < bytes.length) {
    step += number();
    const code = byte(),
      name = names[code & 7];
    if (!name || (code > 7 && name !== "deploy")) throw Error("Damaged link");
    if (name === "deploy") actions.push([step, name, code >> 3, byte(cells)]);
    else if (name === "undo" || name === "call") actions.push([step, name]);
    else if (name === "move")
      actions.push([step, name, byte(cells), byte(cells)]);
    else actions.push([step, name, byte(cells)]);
  }
  return {
    rules,
    mode: day ? dailyOf(day).mode : modes[Math.floor(setting / 3)],
    level: day ? "Normal" : levels[setting % 3],
    ...(day && { day }),
    steps,
    actions,
  };
}
export const challengeURL = (g: Battle) =>
  location.origin + location.pathname + "#battle=" + encode(recordingOf(g));

export type Invitation = { battle?: Battle; problem?: string };
export function openChallenge(hash: string): Invitation {
  const text = /^#battle=(.*)$/.exec(hash)?.[1];
  if (text === undefined) return {};
  try {
    const recording = decode(text);
    if (!PLAYABLE.includes(recording.rules))
      return {
        problem:
          "This challenge comes from another version of the game, so the scores can’t be compared. Play a battle and send a new one.",
      };
    const battle = replay(recording);
    // A cut-off link can still finish, but not at the recorded moment.
    if (!battle.end || battle.step !== recording.steps)
      throw Error("Battle did not finish as recorded");
    return { battle };
  } catch {
    return {
      problem:
        "This challenge link is incomplete. Ask your friend to send it again.",
    };
  }
}
// Higher score wins. Equal scores are settled by the gates left.
export function beats(a: Battle, b: Battle) {
  return Math.sign(a.score - b.score || b.spent.size - a.spent.size);
}
