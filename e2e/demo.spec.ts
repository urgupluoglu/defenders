import { test, expect } from "@playwright/test";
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
  await page.check("#audioOn");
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
  await expect(page.locator("#begin")).toBeEnabled();
  await page.click("#watch");
  await expect(page.locator("#exitPreview")).toBeVisible();
  await page.click("#exitPreview");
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
  await expect(page.locator("#encounter")).toHaveValue("quick");
  await page.check("#consent");
  await page.selectOption("#encounter", "convoy");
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
  await page.selectOption("#encounter", "quick");
  await page.click("#begin");
  await expect(page.locator("#threat")).toContainText("2, 4, 6");
  expect(requests).toEqual([]);
});
test("v1.4 menu spacing, readable Skip and real feedback submission", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#welcome .version")).toHaveText("v1.4");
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
  await page.click("#sell");
  await page.mouse.click(520, 350);
  await expect(state).toHaveText("Move ready");
  await page.click("#call");
  await page.click("#hero");
  await page.mouse.click(600, 350);
  await expect(state).toHaveText(/Move \d+s/);
  await expect(page.locator("#sell")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("the next wave is previewed and can be folded away", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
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
