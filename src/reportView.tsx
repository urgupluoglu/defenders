import { createRoot } from "react-dom/client";
import { roles } from "./config";
import type { Battle } from "./types";

function Report({ game: g }: { game: Battle }) {
  const event = g.breach ?? g.firstGate;
  const seconds = event ? Math.floor(event.tick / 30) : 0;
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
