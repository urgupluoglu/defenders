import { test, expect } from "@playwright/test";

const day = (n: number) => new Date(Date.UTC(2026, 11, n, 15));

test("the Daily Battle is played, remembered and shared", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.clock.setFixedTime(day(28));
  // Yesterday was played too.
  await page.addInitScript(() => {
    if (!localStorage.getItem("briar-daily-v1"))
      localStorage.setItem(
        "briar-daily-v1",
        JSON.stringify({ 20814: { score: 900, medal: 0, tries: 1 } }),
      );
  });
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
  const card = page.locator("[data-battle=daily]");
  await expect(card).toContainText("28 Dec");
  await expect(card).toContainText("9 h left · 🔥 1 day");
  await card.click();
  await expect(page.locator("#encounter")).toHaveValue("daily");
  await expect(page.locator("#difficulty")).toBeDisabled();
  await expect(card).toContainText("same battle for everyone");
  await page.screenshot({ path: "test-results/daily-menu.png" });
  await page.click("#begin");
  await expect(page.locator("#brand b")).toHaveText("Daily · 28 Dec");
  await page.screenshot({ path: "test-results/daily-start.png" });
  await page.click("#call");
  await expect(page.locator("#share")).toBeVisible({ timeout: 60000 });
  await expect(page.locator("#share")).toHaveText("Share result");
  await expect(page.locator("#summary")).toContainText("🔥 2 days");
  await page.click("#share");
  await expect(page.locator("#shareStatus")).toContainText("copied");
  await page.screenshot({ path: "test-results/daily-result.png" });
  const message = await page.evaluate(() => navigator.clipboard.readText());
  expect(message).toContain("Attila’s Army · Daily 28 Dec");
  await page.click("#retry");
  await expect(card).toContainText("Best ");
  await expect(card).toContainText("🔥 2 days");
  // A friend opens it a day later and still gets the same battle.
  await page.clock.setFixedTime(day(29));
  await page.goto(/https?:\S+$/.exec(message)![0]);
  await expect(page.locator("#invitation")).toContainText(
    "Daily Battle · 28 Dec",
  );
  await expect(card).toHaveCount(0);
  await page.click("#begin");
  await expect(page.locator("#brand b")).toHaveText("Daily · 28 Dec");
  expect(errors).toEqual([]);
});
test("absent classes cannot be chosen", async ({ page }) => {
  await page.clock.setFixedTime(day(31));
  await page.goto("/");
  await expect(page.locator("#load")).toBeHidden();
  await page.click("[data-battle=daily]");
  await expect(page.locator("[data-battle=daily]")).toContainText(
    "Short-Handed",
  );
  await page.click("#begin");
  await expect(page.locator("#cards button.away")).toHaveCount(2);
  await expect(page.locator("#cards button.away").first()).toBeDisabled();
  await page.screenshot({ path: "test-results/daily-short.png" });
});
