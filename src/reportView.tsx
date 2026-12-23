import { TICKS_PER_SECOND as Hz } from "./config";
import { createRoot } from "react-dom/client";
import { roles, UnitId } from "./config";
import type { Battle } from "./types";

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
function Report({ game: g }: { game: Battle }) {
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
  return (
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
}
export function mountReport(element: HTMLElement) {
  const root = createRoot(element);
  return (game: Battle) => root.render(<Report game={game} />);
}
