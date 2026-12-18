import { loadOpening } from "./models";
import { report } from "./reporting";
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
  };
}
export async function boot() {
  const { portable, deviceMessage, copyLink, copyStatus } = controls();
  const gameURL = "https://defenders-attilas-army.pages.dev/";
  copyLink.onclick = async () => {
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

  if (innerWidth < 740 || innerHeight < 480) return fallback();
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
      "Game initialization failed. Try opening the link in a desktop browser.",
    );
  }
}
