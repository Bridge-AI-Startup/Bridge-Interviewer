import { expect, test } from "@playwright/test";
import { EASY_SOLUTIONS, replaceCode, openApp } from "./helpers";

test("finish an interview, get a cited report and replay the code", async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page);
  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Language").selectOption("javascript");
  // One of our own: the database may hold problems EASY_SOLUTIONS doesn't cover.
  await page.getByRole("button", { name: "Start: Balanced Brackets" }).click();
  await page.getByLabel(/Text chat/).check();
  await expect(page.getByLabel(/Record my screen/)).toHaveCount(0);
  await page.getByRole("button", { name: "Start interview" }).click();

  const title = await page.getByRole("region", { name: "Problem" }).getByRole("heading").first().textContent();
  await replaceCode(page, "// first attempt");
  await page.waitForTimeout(6_000); // Copies are logged at most every 5 seconds.
  await replaceCode(page, EASY_SOLUTIONS[title ?? ""]!);
  await page.getByRole("button", { name: "Run hidden tests" }).click();
  await expect(page.getByTestId("test-results")).toContainText(/Hidden tests: (\d+) of \1 passed/, { timeout: 30_000 });

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "End interview" }).click();

  const report = page.getByTestId("report");
  await expect(report.getByTestId("score-correctness")).toContainText("5/5", { timeout: 60_000 });

  // The replay opens on the final code and goes back to earlier code.
  const replay = page.getByTestId("replay");
  const timeline = page.getByTestId("timeline");
  const code = replay.locator(".view-lines");
  await expect(code).toContainText("function", { timeout: 20_000 });
  await timeline.getByRole("listitem").filter({ hasText: "Code saved" }).first().getByRole("button").click();
  await expect(code).toContainText("first attempt");
  await expect(timeline.locator("[aria-current]")).toHaveCount(1);

  const slider = replay.getByRole("slider");
  await slider.press("Home");
  await expect(replay).toContainText("You hadn't written any code yet.");
  await slider.press("End");
  await expect(code).toContainText("function");

  // A feedback quote moves it too.
  await slider.press("Home");
  await report.getByTestId("score-correctness").locator("li button").click();
  await expect(code).toContainText("function");
  await expect(timeline.locator("[aria-current]")).toContainText("final tests");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
