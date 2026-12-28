import { loadOpening } from "./models";
import { report } from "./reporting";
import { rival } from "./rival";
export function controls() {
  return {
    encounter: document.querySelector<HTMLSelectElement>("#encounter")!,
    field: document.querySelector<HTMLCanvasElement>("#field")!,
    bar: document.querySelector<HTMLCanvasElement>("#bar")!,
    bossPanel: document.querySelector<HTMLElement>("#bossPanel")!,
    bossName: document.querySelector<HTMLElement>("#bossName")!,
    bossHealth: document.querySelector<HTMLProgressElement>("#bossHealth")!,
    clearProgress:
      document.querySelector<HTMLProgressElement>("#clearProgress")!,
    undo: document.querySelector<HTMLButtonElement>("#undo")!,
    threat: document.querySelector<HTMLElement>("#threat")!,
    gold: document.querySelector<HTMLElement>("#gold")!,
    phase: document.querySelector<HTMLElement>("#phase")!,
    timer: document.querySelector<HTMLElement>("#timer")!,
    wave: document.querySelector<HTMLElement>("#wave")!,
    call: document.querySelector<HTMLButtonElement>("#call")!,
    soundSwitch: document.querySelector<HTMLButtonElement>("#soundSwitch")!,
    pause: document.querySelector<HTMLButtonElement>("#pause")!,
    cards: document.querySelector<HTMLElement>("#cards")!,
    label: document.querySelector<HTMLElement>("#label")!,
    msg: document.querySelector<HTMLElement>("#msg")!,
    ability: document.querySelector<HTMLButtonElement>("#ability")!,
    upgrade: document.querySelector<HTMLButtonElement>("#upgrade")!,
    move: document.querySelector<HTMLButtonElement>("#move")!,
    sell: document.querySelector<HTMLButtonElement>("#sell")!,
    zoom: document.querySelector<HTMLElement>("#zoom")!,
    minus: document.querySelector<HTMLButtonElement>("#minus")!,
    plus: document.querySelector<HTMLButtonElement>("#plus")!,
    reset: document.querySelector<HTMLButtonElement>("#reset")!,
    hint: document.querySelector<HTMLElement>("#hint")!,
    shade: document.querySelector<HTMLElement>("#shade")!,
    result: document.querySelector<HTMLElement>("#result")!,
    summary: document.querySelector<HTMLElement>("#summary")!,
    resume: document.querySelector<HTMLButtonElement>("#resume")!,
    retry: document.querySelector<HTMLButtonElement>("#retry")!,
    load: document.querySelector<HTMLElement>("#load")!,
    lesson: document.querySelector<HTMLElement>("#lesson")!,
    lessonText: document.querySelector<HTMLElement>("#lessonText")!,
    skipGuide: document.querySelector<HTMLButtonElement>("#skipGuide")!,
    welcome: document.querySelector<HTMLElement>("#welcome")!,
    difficulty: document.querySelector<HTMLSelectElement>("#difficulty")!,
    tutorial: document.querySelector<HTMLInputElement>("#tutorial")!,
    less: document.querySelector<HTMLInputElement>("#less")!,
    audioOn: document.querySelector<HTMLInputElement>("#audioOn")!,
    consent: document.querySelector<HTMLInputElement>("#consent")!,
    begin: document.querySelector<HTMLButtonElement>("#begin")!,
    watch: document.querySelector<HTMLButtonElement>("#watch")!,
    exitPreview: document.querySelector<HTMLButtonElement>("#exitPreview")!,
    portable: document.querySelector<HTMLElement>("#portable")!,
    deviceMessage: document.querySelector<HTMLElement>("#deviceMessage")!,
    copyLink: document.querySelector<HTMLButtonElement>("#copyLink")!,
    copyStatus: document.querySelector<HTMLElement>("#copyStatus")!,
    share: document.querySelector<HTMLButtonElement>("#share")!,
    shareStatus: document.querySelector<HTMLElement>("#shareStatus")!,
    shareText: document.querySelector<HTMLTextAreaElement>("#shareText")!,
  };
}
export async function boot() {
  const { portable, deviceMessage, copyLink, copyStatus } = controls();
  const challenged = !!rival.invitation.battle;
  const gameURL = challenged
    ? location.href
    : "https://defenders-attilas-army.pages.dev/";
  // Phones can pass the link on to a computer through any installed app.
  const pass = challenged && !!navigator.share;
  if (pass) copyLink.textContent = "Send to my computer";
  else if (challenged) copyLink.textContent = "Copy challenge link";
  copyLink.onclick = async () => {
    if (pass)
      return navigator
        .share({ title: "Attila’s Army challenge", url: gameURL })
        .catch(() => {});
    try {
      await navigator.clipboard.writeText(gameURL);
      copyStatus.textContent = "Game link copied.";
    } catch {
      copyStatus.textContent = gameURL;
    }
  };
  function fallback(text?: string) {
    portable.hidden = false;
    if (text) deviceMessage.textContent = text;
  }

  if (innerWidth < 740 || innerHeight < 480)
    return fallback(
      challenged
        ? "Open this link on a computer or landscape tablet to answer the challenge."
        : undefined,
    );
  if (
    !window.DecompressionStream ||
    !document.createElement("canvas").getContext("webgl2")
  )
    return fallback(
      "Open this link in a current desktop browser with WebGL 2 enabled.",
    );

  try {
    const [renderer] = await Promise.all([import("./renderer"), loadOpening()]);
    await renderer.run(controls(), report);
  } catch (e) {
    console.error(e);
    fallback(
      "The game could not finish loading. Reload the page to try again.",
    );
  }
}
