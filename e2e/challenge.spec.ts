import { test, expect } from "@playwright/test";
import { battle } from "../src/battle";
import { encode } from "../src/challenge";
import { recordingOf } from "../src/replay";

// Attila alone in lane 4 is a quick, certain way to finish a battle.
function friendBattle() {
  const g = battle("Hard", "convoy");
  g.lead(33);
  g.call();
  while (!g.end) g.tick();
  return g;
}
const friend = friendBattle();
const link = "/#battle=" + encode(recordingOf(friend));
const score = friend.score.toLocaleString("en");

test("a challenge is shown, played, compared and sent back", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(link);
  await expect(page.locator("#load")).toBeHidden();
  await expect(page.locator("#invitation")).toContainText(score + " points");
  await expect(page.locator("#encounter")).toHaveValue("convoy");
  await expect(page.locator("#battles")).toHaveCount(0);
  await expect(page.locator("#difficulty")).toHaveValue("Hard");
  await expect(page.locator("#difficulty")).toBeDisabled();
  await page.screenshot({ path: "test-results/challenge-menu.png" });
  await expect(page.locator("#begin")).toHaveText("Beat " + score);
  await page.click("#begin");
  await expect(page.locator("#brand small")).toHaveText("Beat " + score);
  await page.click("#pause");
  await expect(page.locator("#share")).toBeHidden();
  await expect(page.locator("#duel")).toHaveCount(0);
  await page.click("#resume");
  await page.click("#call");
  await expect(page.locator("#duel")).toBeVisible({ timeout: 50000 });
  const mine = await page.locator("#duel tbody tr").first().innerText();
  await expect(page.locator("#duel tbody tr").first()).toContainText(score);
  await expect(page.locator("#result")).toHaveText(
    /You beat the challenge!|Your friend still leads|A perfect tie/,
  );
  await expect(page.locator("#share")).toHaveText("Challenge back");
  await page.click("#share");
  await expect(page.locator("#shareStatus")).toContainText("Challenge copied");
  await page.screenshot({ path: "test-results/challenge-result.png" });
  const message = await page.evaluate(() => navigator.clipboard.readText());
  const reply = /https?:\S+$/.exec(message)![0];
  expect(reply).not.toContain(link);
  // Pasting a link into an open game loads it.
  await page.goto(reply);
  await expect(page.locator("#invitation")).toContainText(
    mine.split("\t")[1] + " points",
  );
  expect(errors).toEqual([]);
});
test("a challenge can be declined", async ({ page }) => {
  await page.goto(link);
  await expect(page.locator("#load")).toBeHidden();
  await page.click("#decline");
  await expect(page.locator("#invitation")).toHaveCount(0);
  await expect(page.locator("#battles")).toBeVisible();
  await expect(page.locator("#begin")).toHaveText("Prepare defenses");
  expect(new URL(page.url()).hash).toBe("");
  await page.click("[data-battle=quick]");
  await expect(page.locator("#begin")).toHaveText("Play a quick battle");
  await page.click("#begin");
  await expect(page.locator("#threat")).toContainText("2, 4, 6");
  await expect(page.locator("#brand small")).toHaveText("Defenders");
});
test("a damaged challenge still leaves a playable game", async ({ page }) => {
  await page.goto(link.slice(0, 20));
  await expect(page.locator("#load")).toBeHidden();
  await expect(page.locator("#invitation")).toContainText("incomplete");
  await page.click("[data-battle=quick]");
  await page.click("#begin");
  await expect(page.locator("#gold")).toHaveText("300");
});
test("phones show the challenge and pass on its link", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.share = async (data) => {
      document.body.dataset.shared = data!.url;
    };
  });
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto(link);
  await expect(page.locator("#portableChallenge")).toContainText(score);
  await page.click("#copyLink");
  await expect(page.locator("body")).toHaveAttribute("data-shared", page.url());
  await page.screenshot({ path: "test-results/challenge-phone.png" });
});

test("an older challenge is played with the tools of its time", async ({
  page,
}) => {
  const g = battle("Normal", "quick", "1.4.0");
  g.call();
  while (!g.end) g.tick();
  await page.goto("/#battle=" + encode(recordingOf(g)));
  await expect(page.locator("#load")).toBeHidden();
  await expect(page.locator("#invitation")).toContainText("before upgrades");
  await page.click("#begin");
  await page.click("#cards button:first-child");
  await page.mouse.click(600, 350);
  await expect(page.locator("#gold")).toHaveText("240");
  await page.mouse.click(600, 350);
  await expect(page.locator("#sell")).toBeVisible();
  await expect(page.locator("#upgrade")).toBeHidden();
  await expect(page.locator("#move")).toBeHidden();
});
