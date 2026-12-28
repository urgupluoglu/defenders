import { TICKS_PER_SECOND as Hz } from "./config";
import { createRoot } from "react-dom/client";
import { roles, UnitId } from "./config";
import { names } from "./encounters";
import { beats } from "./challenge";
import type { Battle } from "./types";

const clock = (ticks: number) => {
  const seconds = Math.floor(ticks / Hz);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};
const points = (g: Battle) => g.score.toLocaleString("en");
export function Outcome({ game: g }: { game: Battle }) {
  return (
    <p>
      <b>{points(g)} points</b>
      <br />
      {names[g.mode]} · {g.level} · {g.end}
      <br />
      {6 - g.spent.size} of 6 gates left · {clock(g.time)}
    </p>
  );
}
export function verdict(you: Battle, friend: Battle) {
  const result = beats(you, friend);
  return result > 0
    ? "You beat the challenge!"
    : result < 0
      ? "Your friend still leads"
      : "A perfect tie";
}
function Duel({ you, friend }: { you: Battle; friend: Battle }) {
  const rows: [string, (g: Battle) => string | number][] = [
    ["Score", points],
    [
      "Village",
      (g) => (g.end === "Village defended" ? "Defended" : "Breached"),
    ],
    ["Gates left", (g) => 6 - g.spent.size],
    ["Kills", (g) => g.kills],
    ["Time", (g) => clock(g.time)],
  ];
  return (
    <table id="duel">
      <thead>
        <tr>
          <th />
          <th>You</th>
          <th>Friend</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value(you)}</td>
            <td>{value(friend)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function defeatTip(g: Battle) {
  if (!g.breach) return "";
  const { lane, enemy } = g.breach;
  const target = "lane " + (lane + 1);
  switch (enemy) {
    case UnitId.Warlord:
      return (
        "Use Sorcerers against the Warlord in " +
        target +
        ". He resists arrows. Save Freeze, Stun or Charge to interrupt his Slam."
      );
    case UnitId.ArmoredOrc:
      return (
        "Place a Clubman in " +
        target +
        " to break armor. Support him with magic."
      );
    case UnitId.GoblinArcher:
      return (
        "Put a Shieldman in front of your Archers in " +
        target +
        " to absorb incoming arrows."
      );
    case UnitId.Shaman:
      return (
        "Freeze the Shaman in " + target + " and focus ranged attacks on it."
      );
    case UnitId.Troll:
      return (
        "Slow the Troll in " +
        target +
        " with an Ice Mage and use a Shieldman to hold it in range."
      );
    default:
      return g.lanes[lane].damage === 0
        ? "Cover " + target + " early with an Archer near the village."
        : "Reinforce " +
            target +
            " as soon as its gate falls. Place a melee defender ahead of an Archer.";
  }
}
function Report({ game: g, friend }: { game: Battle; friend?: Battle }) {
  const event = g.breach ?? g.firstGate;
  const seconds = event ? Math.floor(event.tick / Hz) : 0;
  const total = g.lanes.reduce(
    (sum, l) => ({
      kills: sum.kills + l.kills,
      damage: sum.damage + l.damage,
      healing: sum.healing + l.healing,
      blocked: sum.blocked + l.blocked,
    }),
    { kills: 0, damage: 0, healing: 0, blocked: 0 },
  );
  const lanes = (
    <>
      <table>
        <caption>Battle report</caption>
        <thead>
          <tr>
            {["Lane", "Kills", "Damage", "Healing", "Blocked", "Gate"].map(
              (label) => (
                <th key={label}>{label}</th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {[...g.lanes, total].map((l, i) => (
            <tr key={i}>
              <th scope="row">{i === 6 ? "Total" : i + 1}</th>
              <td>{l.kills}</td>
              <td>{Math.round(l.damage)}</td>
              <td>{Math.round(l.healing)}</td>
              <td>{Math.round(l.blocked)}</td>
              <td className={g.spent.has(i) ? "spent" : ""}>
                {i === 6
                  ? 6 - g.spent.size + " / 6"
                  : g.spent.has(i)
                    ? "Spent"
                    : g.end
                      ? "Saved"
                      : "Ready"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="highlight">
        {event ? (
          <>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} ·{" "}
            {roles[event.enemy]}{" "}
            {g.breach ? "breached" : "triggered the first gate in"} lane{" "}
            {event.lane + 1}.
          </>
        ) : (
          "All six dragon gates are intact."
        )}
      </p>
      {g.breach && (
        <p className="defeatTip">
          <strong>Next time · </strong>
          {defeatTip(g)}
        </p>
      )}
      <div className="report-note">
        By target lane · Defender kills exclude the Warlord and gate clears.
        <br />
        Blocked damage comes from Guard and Fortify. Details stay local.
      </div>
    </>
  );
  if (!friend || !g.end) return lanes;
  return (
    <>
      <Duel you={g} friend={friend} />
      <details>
        <summary>Your battle report</summary>
        {lanes}
      </details>
    </>
  );
}
export function mountReport(element: HTMLElement) {
  const root = createRoot(element);
  return (game: Battle, friend?: Battle) =>
    root.render(<Report game={game} friend={friend} />);
}
