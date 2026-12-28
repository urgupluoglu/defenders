import { test, expect, type Page } from "@playwright/test";
for (const touch of [false, true])
  test(
    "deployment and restart " + (touch ? "touch" : "mouse"),
    async ({ browser, baseURL }) => {
      const p = await browser.newPage({
        baseURL,
        hasTouch: touch,
        viewport: touch
          ? { width: 1024, height: 768 }
          : { width: 1200, height: 760 },
      });
      const errors: string[] = [];
      p.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 180));
      });
      await p.goto("/");
      const press = (s: string) => (touch ? p.tap(s) : p.click(s));
      await p.waitForSelector("#load", { state: "hidden", timeout: 20000 });
      await press("#watch");
      await press("#exitPreview");
      await press("[data-battle=quick]");
      await press("#begin");
      await press("#cards button:first-child");
      if (touch) await p.touchscreen.tap(512, 350);
      else await p.mouse.click(600, 350);
      await expect(p.locator("#gold")).toHaveText("240");
      await expect(p.locator("#clearProgress")).toHaveJSProperty("max", 73);
      await press("#undo");
      await expect(p.locator("#gold")).toHaveText("300");
      await expect(p.locator("#undo")).toBeHidden();
      await press("#cards button:first-child");
      if (touch) await p.touchscreen.tap(512, 350);
      else await p.mouse.click(600, 350);
      await expect(p.locator("#gold")).toHaveText("240");
      await press("#call");
      await expect(p.locator("#wave")).toHaveText("1.30×");
      await press("#pause");
      const time = await p.innerText("#timer");
      await p.waitForTimeout(1100);
      expect(await p.innerText("#timer")).toBe(time);
      await press("#resume");
      await press("#pause");
      await press("#retry");
      await press("#begin");
      await expect(p.locator("#gold")).toHaveText("300");
      await press("#pause");
      await p.route("**/report", (r) => r.fulfill({ status: 503 }));
      await press("#shade .feedback");
      await p.selectOption("[name=pace]", "right");
      await p.selectOption("[name=focus]", "graphics");
      await press("#sendReport");
      await expect(p.locator("#reportStatus")).toContainText("Could not send");
      expect(errors).toEqual([]);
      await p.close();
    },
  );
test("phone fallback", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto("/");
  await expect(page.locator("#portable")).toBeVisible();
});
test("graphics preserve picking and load preview on demand", async ({
  page,
}) => {
  const models = new Set<string>();
  page.on("request", (req) => {
    if (req.url().endsWith(".bin")) models.add(req.url());
  });
  await page.goto("/");
  await page.waitForSelector("#load", { state: "hidden" });
  expect(models.size).toBe(10);
  const cells: string[] = [];
  for (const mode of ["Quality", "Performance"]) {
    await page.selectOption("#graphics", mode);
    await page.click("#watch");
    await page.waitForSelector("#exitPreview");
    expect(models.size).toBe(16);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: "test-results/" + mode + ".jpg" });
    await page.click("#exitPreview");
    await page.click("[data-battle=quick]");
    await page.click("#begin");
    await page.mouse.move(555, 366);
    cells.push(await page.innerText("#hint"));
    const width = Number(await page.locator("#field").getAttribute("width"));
    expect(width < 1200).toBe(mode === "Performance");
    await page.click("#pause");
    await page.click("#retry");
  }
  expect(cells[0]).toMatch(/Lane/);
  expect(cells[1]).toBe(cells[0]);
});
test("simulated background lifecycle suspends audio and preserves controls", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor() {
        super();
        this.onstatechange = () => (document.body.dataset.audio = this.state);
      }
    };
  });
  await page.goto("/");
  await page.waitForSelector("#load", { state: "hidden" });
  // Sound is on unless the player turns it off.
  await expect(page.locator("#audioOn")).toBeChecked();
  await expect(page.locator("#soundSwitch")).toHaveText("Sound on");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await expect(page.locator("body")).toHaveAttribute("data-audio", "running");
  const session = await page.context().newCDPSession(page);
  const heap = async () => {
    await session.send("HeapProfiler.collectGarbage");
    return (await session.send("Runtime.getHeapUsage")).usedSize;
  };
  const before = await heap();
  const visibility = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        value: hidden,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await visibility(true);
  await expect(page.locator("body")).toHaveAttribute("data-audio", "suspended");
  await visibility(false);
  await expect(page.locator("#resume")).toBeVisible();
  await expect(page.locator("#result")).toHaveText("Paused");
  await page.click("#resume");
  await expect(page.locator("body")).toHaveAttribute("data-audio", "running");
  await page.click("#cards button:first-child");
  await page.mouse.click(600, 350);
  await expect(page.locator("#gold")).toHaveText("240");
  console.log(
    "JS heap before and after lifecycle and placement",
    before,
    await heap(),
  );
});
test("failed enemy download can be retried without reloading the game", async ({
  page,
}) => {
  await page.route("**/14-*.bin", (route) => route.abort(), { times: 1 });
  await page.goto("/");
  await page.click("#watch");
  await expect(page.locator("#watch")).toHaveText("Retry combat preview");
  // Leaving the preview does not skip the choice of a battle.
  await expect(page.locator("#begin")).toBeDisabled();
  await page.click("#watch");
  await expect(page.locator("#exitPreview")).toBeVisible();
  await page.click("#exitPreview");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await expect(page.locator("#gold")).toHaveText("300");
});
test("touch guard activation cannot remove a defender", async ({
  browser,
  baseURL,
}) => {
  const p = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 1024, height: 768 },
  });
  await p.goto("/");
  await p.tap("[data-battle=quick]");
  await p.tap("#begin");
  await p.tap("#cards button:first-child");
  await p.touchscreen.tap(512, 350);
  await p.tap("#call");
  const skill = p.locator("#ability");
  await expect(skill).toBeEnabled({ timeout: 18000 });
  await skill.tap();
  await expect(skill).toBeDisabled();
  await expect(p.locator("#sell")).toHaveText("Remove +30");
  await p.tap("#sell");
  await expect(p.locator("#sell")).toHaveText("Confirm +30");
  await p.close();
});
test("convoy report, pause, privacy and return to Quick Play", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => {
    if (req.url().endsWith("/report")) requests.push(req.url());
  });
  await page.goto("/");
  await expect(page.locator("#encounter")).toHaveValue("");
  await expect(page.locator("#begin")).toHaveText("Choose a battle");
  await page.check("#consent");
  await page.click("[data-battle=convoy]");
  await expect(page.locator("#consent")).toBeDisabled();
  await page.click("#begin");
  await expect(page.locator("#threat")).toContainText("1, 3, 5");
  await expect(page.locator("#cards button:enabled")).toHaveCount(8);
  await page.click("#call");
  await page.click("#pause");
  await expect(page.locator("#summary")).toContainText("Armored Convoy");
  await expect(page.locator("#lane-report tbody tr")).toHaveCount(7);
  await page.click("#resume");
  await page.click("#pause");
  await page.click("#retry");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await expect(page.locator("#threat")).toContainText("2, 4, 6");
  expect(requests).toEqual([]);
});
test("v1.7 menu spacing, readable Skip and real feedback submission", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#welcome .version")).toHaveText("v1.7.2");
  await expect(page.locator("#welcome .version")).toHaveCSS(
    "text-transform",
    "none",
  );
  await expect(page.locator("#welcome b").first()).toHaveText("Attila’s Army");
  const give = page.locator("#welcome .feedback");
  await give.hover();
  const top = await page.locator("#watch").boundingBox(),
    bottom = await give.boundingBox();
  expect(bottom!.y - top!.y - top!.height).toBeGreaterThanOrEqual(12);
  await give.click();
  await page.selectOption("[name=pace]", "right");
  await page.selectOption("[name=focus]", "controls");
  await page.click("#sendReport");
  await expect(page.locator("#reportStatus")).toContainText(
    "Saved on the local preview server",
  );
  await page.click("#dismiss");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await page.hover("#skipGuide");
  await expect(page.locator("#skipGuide")).toHaveCSS(
    "color",
    "rgb(255, 255, 255)",
  );
});
test("Attila is placed for free, shows his aura and can move", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  const state = page.locator("#hero em");
  await expect(state).toHaveText("Free");
  await page.click("#hero");
  await page.mouse.click(600, 350);
  await expect(page.locator("#gold")).toHaveText("300");
  await expect(state).toHaveText("Move ready");
  await expect(page.locator("#label")).toContainText("Attila · 450 HP");
  await expect(page.locator("#ability")).toContainText("Charge");
  // Planning moves are free. The first move in combat starts the cooldown.
  await page.click("#move");
  await page.mouse.click(520, 350);
  await expect(state).toHaveText("Move ready");
  await page.click("#call");
  await page.click("#hero");
  await page.mouse.click(600, 350);
  await expect(state).toHaveText(/Move \d+s/);
  await expect(page.locator("#move")).toBeDisabled();
  await expect(page.locator("#sell")).toBeHidden();
  expect(errors).toEqual([]);
});

test("the next wave is previewed and can be folded away", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
  await page.click("[data-battle=quick]");
  await page.locator("#begin").click();
  const intel = page.locator("#intel");
  await expect(intel).toContainText("8 × Goblin · Lanes 2, 4, 6");
  await expect(intel.locator("img")).toHaveJSProperty("naturalWidth", 192);
  await page.locator("#intelToggle").click();
  await expect(page.locator("#intelList")).toBeHidden();
  await page.locator("#intelToggle").click();
  await page.locator("#call").click();
  await expect(page.locator("#intelToggle")).toContainText("Next · Wave 2");
});

test("a defender can be upgraded and moved", async ({ page }) => {
  await page.goto("/");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await page.click("#cards button:first-child");
  await page.mouse.click(600, 350);
  await expect(page.locator("#gold")).toHaveText("240");
  await page.mouse.click(600, 350);
  await expect(page.locator("#upgrade")).toHaveText("Upgrade 50");
  await page.click("#upgrade");
  await expect(page.locator("#gold")).toHaveText("190");
  await expect(page.locator("#label")).toContainText("★ · 375 HP");
  await page.click("#upgrade");
  await expect(page.locator("#upgrade")).toHaveText("Max rank");
  await expect(page.locator("#upgrade")).toBeDisabled();
  await expect(page.locator("#sell")).toHaveText("Remove +80");
  await page.click("#call");
  await page.click("#move");
  await page.mouse.click(520, 350);
  await expect(page.locator("#move")).toHaveText(/Move · \d+s/);
  await expect(page.locator("#label")).toContainText("Swordsman ★★");
});
test("Golden Ford blocks its river and has its own guide", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
  await page.click("[data-battle=ford]");
  await expect(page.locator("[data-battle=ford]")).toContainText("river");
  await page.click("#begin");
  await expect(page.locator("#threat")).toContainText("Lanes 3, 4");
  await page.click("#cards button:first-child");
  // Walk along the river's lane until the pointer reports its cell.
  await page.mouse.move(711, 312);
  await expect(page.locator("#hint")).toContainText("Cell 7");
  await page.mouse.click(711, 312);
  await expect(page.locator("#msg")).toHaveText("That cell is blocked.");
  await expect(page.locator("#gold")).toHaveText("300");
});

// Share of the picture showing the engine's bare background.
async function bare(page: Page) {
  const image = (await page.screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = "data:image/png;base64," + data;
    await img.decode();
    const c = document.createElement("canvas");
    [c.width, c.height] = [img.width, img.height];
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4)
      if (
        Math.abs(d[i] - 51) < 12 &&
        Math.abs(d[i + 1] - 51) < 12 &&
        Math.abs(d[i + 2] - 76) < 12
      )
        n++;
    return (n * 4) / d.length;
  }, image);
}
test("the battlefield never depends on late shader downloads", async ({
  page,
}) => {
  const late: string[] = [];
  await page.route(/default[._-](vertex|fragment)/i, (route) => {
    late.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
  for (const mode of ["quick", "ford", "quick"]) {
    await page.click(`[data-battle=${mode}]`);
    await page.click("#begin");
    await page.waitForTimeout(300);
    expect(await bare(page)).toBeLessThan(0.05);
    await page.click("#pause");
    await page.click("#retry");
  }
  expect(late).toEqual([]);
});
test("several defenders can be placed quickly", async ({ page }) => {
  await page.goto("/");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  const gold = page.locator("#gold"),
    portrait = page.locator("#cards button:first-child");
  // A double click still picks the portrait, which then stays selected.
  await portrait.dblclick();
  await page.mouse.click(600, 350);
  await page.mouse.click(520, 350);
  await expect(gold).toHaveText("180");
  // The mouse slips while clicking.
  await page.mouse.move(600, 420);
  await page.mouse.down();
  await page.mouse.move(612, 424);
  await page.mouse.up();
  await expect(gold).toHaveText("120");
  // Choosing the portrait again keeps it ready.
  await portrait.click();
  await expect(portrait).toHaveClass(/active/);
  // Escape puts the portrait back without opening the pause menu.
  await page.keyboard.press("Escape");
  await expect(portrait).not.toHaveClass(/active/);
  await expect(page.locator("#pause")).toHaveText("Pause");
  await page.mouse.click(680, 350);
  await expect(gold).toHaveText("120");
});

test("the menu shows four battles and needs a choice", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
  await expect(page.locator("#battles strong")).toHaveText([
    "Golden Ford",
    "Armored Convoy",
    "Daily Battle",
    "Quick Play",
  ]);
  await expect(page.locator("#battles :checked")).toHaveCount(0);
  await expect(page.locator("#begin")).toBeDisabled();
  await expect(page.locator("#options")).toContainText(
    "Share anonymous game stats (only available in Quick Play mode)",
  );
  const graphics = (await page.locator("#graphics").boundingBox())!,
    difficulty = (await page.locator("#difficulty").boundingBox())!;
  expect(difficulty.y).toBe(graphics.y);
  const begin = (await page.locator("#begin").boundingBox())!,
    watch = (await page.locator("#watch").boundingBox())!;
  expect(watch.y).toBe(begin.y);
  expect(watch.height).toBe(begin.height);
  await page.screenshot({ path: "test-results/menu.png" });
  // The cards also work with the keyboard.
  await page.locator("#battles input").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#encounter")).toHaveValue("convoy");
  await expect(page.locator("#begin")).toBeEnabled();
});
test("a finished battle leaves nothing over the combat preview", async ({
  page,
}) => {
  await page.goto("/");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await page.click("#call");
  await expect(page.locator("#share")).toBeVisible({ timeout: 50000 });
  await page.click("#retry");
  await page.waitForTimeout(300);
  await expect(page.locator("#shade")).toBeHidden();
  await page.click("#watch");
  await expect(page.locator("#exitPreview")).toBeVisible();
  await expect(page.locator("#moment")).toContainText("Volley");
  await expect(page.locator("#shade")).toBeHidden();
  await expect(page.locator("#welcome")).toBeHidden();
  await page.click("#exitPreview");
  await expect(page.locator("#welcome")).toBeVisible();
  await expect(page.locator("#shade")).toBeHidden();
  await expect(page.locator("#encounter")).toHaveValue("quick");
});
