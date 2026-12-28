import { useState, useRef } from "react";
import { report } from "./reporting";
import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import { COMBAT_PACE, roles, stats } from "./config";
import { boot } from "./boot";
import { rival } from "./rival";
import { guides, names, type Encounter } from "./encounters";
import { Outcome } from "./reportView";
import "./style.css";
function App() {
  useEffect(() => {
    void boot();
  }, []);
  return (
    <>
      <canvas id="field"></canvas>
      <canvas id="bar"></canvas>
      <header>
        <section>
          <div id="brand">
            <small>Defenders</small>
            <b>Attila’s Army</b>
            <div id="threat" style={{ fontSize: 12, color: "#ffdc91" }}></div>
          </div>
          <div>
            <small>Gold</small>
            <b id="gold">300</b>
          </div>
          <div>
            <small id="phase">Prepare</small>
            <b id="timer">0:20</b>
            <progress
              id="clearProgress"
              aria-label="Enemies cleared"
              value={0}
              max={1}
            />
          </div>
          <div>
            <small>Pace</small>
            <b id="wave">{COMBAT_PACE.toFixed(2)}×</b>
          </div>
        </section>
        <nav>
          <button id="call">Call first wave</button>
          <button id="soundSwitch">Sound off</button>
          <button id="pause">Pause</button>
        </nav>
        <section id="bossPanel" hidden>
          <div id="bossName" />
          <progress id="bossHealth" aria-label="Orc Warlord health" />
        </section>
      </header>

      <footer>
        <nav id="heroCard">
          <button id="hero">
            <img alt="" src="/card15.jpg" />
            <div>
              Attila
              <em>Free</em>
            </div>
          </button>
        </nav>
        <Deck />
        <section id="tips">
          <small id="label">Protect the marked lanes</small>
          <span id="msg">Choose a defender, then tap a cell.</span>{" "}
          <div id="orders">
            <button id="ability" hidden></button>
            <button id="upgrade" hidden></button>
            <button id="move" hidden></button>
            <button id="sell" hidden></button>
          </div>
        </section>
        <button
          id="undo"
          hidden
          title="Undo the last placement for a full refund"
        />
      </footer>
      <nav id="zoom">
        <button id="minus" aria-label="Zoom out">
          −
        </button>
        <button id="plus" aria-label="Zoom in">
          ＋
        </button>
        <button id="reset">Reset view</button>
      </nav>
      <div id="hint" hidden></div>
      <div id="shade" hidden>
        <section>
          <small>
            Defenders · Attila’s Army · <span className="version">v1.6</span>
          </small>
          <b id="result"></b>
          <p id="summary"></p>
          <div id="lane-report" />
          <button id="share" hidden>
            Challenge a friend
          </button>
          <button id="resume">Resume</button>
          <button className="feedback">Feedback</button>
          <button id="retry">Restart</button>
          <p id="shareStatus" role="status" />
          <textarea
            id="shareText"
            aria-label="Challenge message"
            readOnly
            hidden
          />
        </section>
      </div>
      <div id="load">Preparing the village…</div>

      <section id="lesson" hidden>
        <span id="lessonText"></span>
        <button id="skipGuide">Skip</button>
      </section>
      <aside id="intel" aria-label="Next wave" hidden>
        <button id="intelToggle" aria-expanded="true" />
        <ul id="intelList" />
      </aside>
      <div id="moment" role="status" />
      <Menu />

      <button id="exitPreview">← Back to menu</button>
      <main id="portable" hidden>
        <h1>Attila’s Army</h1>
        <img loading="lazy" src="preview.jpg" alt="Attila’s Army in battle" />
        {rival.invitation.battle && (
          <div id="portableChallenge">
            <strong>A friend challenged you</strong>
            <Outcome game={rival.invitation.battle} />
          </div>
        )}
        <p id="deviceMessage">Play on a desktop or landscape tablet.</p>
        <button id="copyLink">Copy game link</button>
        <p id="copyStatus"></p>
      </main>
      <Feedback />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

function Menu() {
  const [{ battle, problem }, setInvitation] = useState(rival.invitation);
  const [mode, setMode] = useState<Encounter>(battle?.mode ?? "quick");
  return (
    <div id="welcome" hidden>
      <section>
        <small>
          Defenders · Quick demo · <span className="version">v1.6</span>
        </small>
        <b>Attila’s Army</b>
        {battle && (
          <div id="invitation">
            <strong>A friend challenged you</strong>
            <Outcome game={battle} />
            {!battle.tactics && (
              <p>
                From before upgrades and moving. You both play without them.
              </p>
            )}
            <button
              id="decline"
              onClick={() => {
                rival.decline();
                setInvitation({});
              }}
            >
              Play without the challenge
            </button>
          </div>
        )}
        {problem && (
          <p id="invitation" role="status">
            {problem}
          </p>
        )}
        <label hidden={!!battle}>
          Battle{" "}
          <select
            id="encounter"
            disabled={!!battle}
            value={mode}
            onChange={(e) => setMode(e.target.value as Encounter)}
          >
            {Object.entries(names).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p id="briefing">{guides[mode].brief}</p>
        <label>
          Graphics{" "}
          <select id="graphics">
            <option>Auto</option>
            <option>Quality</option>
            <option>Performance</option>
          </select>
        </label>
        <label hidden={!!battle}>
          Difficulty{" "}
          <select
            id="difficulty"
            disabled={!!battle}
            defaultValue={battle?.level ?? "Normal"}
          >
            <option>Easy</option>
            <option>Normal</option>
            <option>Hard</option>
          </select>
        </label>
        <label>
          <input id="tutorial" type="checkbox" defaultChecked /> Show opening
          hints
        </label>
        <label>
          <input type="checkbox" id="less" /> Reduced effects
        </label>
        <label>
          <input id="audioOn" type="checkbox" /> Music and sound
        </label>
        <label>
          <input
            id="consent"
            disabled={mode !== "quick"}
            type="checkbox"
            autoComplete="off"
          />{" "}
          {mode !== "quick"
            ? "Stats are only collected in Quick Play"
            : "Share anonymous game stats"}
        </label>
        <button id="begin">
          {battle
            ? "Beat " + battle.score.toLocaleString("en")
            : "Prepare defenses"}
        </button>
        <button id="watch">Watch combat preview</button>
        <div style={{ fontSize: 11, textAlign: "center" }}>
          <button className="feedback">Give feedback</button>
          <details id="privacy">
            <summary>Privacy and credits</summary>High scores stay in your
            browser. If enabled, each run shares difficulty, outcome, minute
            reached and classes used for balancing. Feedback is separate.
            Neither includes a player ID. Cloudflare hosts this site and
            processes requests including IP addresses for delivery and abuse
            controls. Reports expire after 30 days. A challenge link contains
            the moves and settings of that battle and nothing about you.{" "}
            <a
              href="https://github.com/urgupluoglu/defenders"
              target="_blank"
              rel="noopener"
            >
              Yusuf Urgupluoglu · Source and credits
            </a>
          </details>
        </div>
      </section>
    </div>
  );
}
function Feedback() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<
    "idle" | "sending" | "sent" | "local" | "busy" | "failed"
  >("idle");
  useEffect(() => {
    const buttons = document.querySelectorAll<HTMLButtonElement>(".feedback");
    const open = () => {
      dialog.current?.querySelector("form")?.reset();
      setState("idle");
      dialog.current?.showModal();
    };
    buttons.forEach((b) => b.addEventListener("click", open));
    return () => buttons.forEach((b) => b.removeEventListener("click", open));
  }, []);
  return (
    <dialog ref={dialog} id="survey">
      <b>How did it play?</b>
      <p>
        Optional feedback for the developer. Answers are private and expire
        after 30 days.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setState("sending");
          try {
            const res = await report({
              kind: "feedback",
              ...Object.fromEntries(new FormData(e.currentTarget)),
            });
            setState(
              res.status === 204
                ? res.headers.get("X-Report-Store") === "local"
                  ? "local"
                  : "sent"
                : res.status === 429
                  ? "busy"
                  : "failed",
            );
          } catch {
            setState("failed");
          }
        }}
        id="surveyForm"
      >
        <label>
          Pace
          <select required name="pace">
            <option value="">Choose one</option>
            <option value="slow">Too slow</option>
            <option value="right">Just right</option>
            <option value="fast">Too fast</option>
          </select>
        </label>
        <label>
          What should I work on next?
          <select required name="focus">
            <option value="">Choose one</option>
            <option value="controls">Controls</option>
            <option value="balance">Game balance</option>
            <option value="graphics">Graphics</option>
            <option value="performance">Performance</option>
            <option value="more levels">More levels</option>
          </select>
        </label>
        <button
          disabled={
            state === "sending" || state === "sent" || state === "local"
          }
          id="sendReport"
        >
          {state === "sending" ? "Sending…" : "Send feedback"}
        </button>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          id="dismiss"
        >
          Close
        </button>
        <p id="reportStatus" role="status">
          {state === "local"
            ? "Saved on the local preview server. No data was sent to Cloudflare."
            : state === "busy"
              ? "Too many requests. Try again in one minute."
              : state === "sent"
                ? "Thanks for playing and sharing your feedback!"
                : state === "failed"
                  ? "Could not send feedback. Please try again later."
                  : ""}
        </p>
      </form>
    </dialog>
  );
}
function Deck() {
  return (
    <nav id="cards">
      {roles.slice(0, 8).map((role, i) => (
        <button key={role}>
          <img alt="" src={"/card" + i + ".jpg"} />
          <div>
            {role}
            <em>{stats[i][1]} gold</em>
          </div>
        </button>
      ))}
    </nav>
  );
}
