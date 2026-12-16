import { expect, test } from "@playwright/test";
import { EASY_SOLUTIONS, replaceCode, signUp } from "./helpers";

test("record, finish, get a cited report and jump to a moment", async ({ page }) => {
  test.setTimeout(240_000);
  await signUp(page, "report");
  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Difficulty").selectOption("easy");
  await coding.getByLabel("Language").selectOption("javascript");
  await coding.getByRole("button", { name: "Start coding interview" }).click();
  await page.getByLabel(/Text chat/).check();
  await page.getByLabel(/Record my screen/).check();
  await page.getByRole("button", { name: "Start interview" }).click();

  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.getByText("Recording", { exact: true })).toBeVisible({ timeout: 15_000 });

  const title = await page.getByRole("region", { name: "Problem" }).getByRole("heading").first().textContent();
  const transcript = page.getByTestId("transcript");
  await page.getByLabel("Message to the interviewer").fill(
    "I'd keep a hash map or a stack depending on the problem, walk the input once, and return as soon as I know the answer. That's linear time.",
  );
  await page.getByRole("button", { name: "Send" }).click();
  await expect(transcript.locator("div.bg-stone-100")).toHaveCount(2, { timeout: 60_000 });

  await replaceCode(page, EASY_SOLUTIONS[title ?? ""]!);
  await page.getByRole("button", { name: "Run hidden tests" }).click();
  await expect(page.getByTestId("test-results")).toContainText(/Hidden tests: (\d+) of \1 passed/, { timeout: 30_000 });
  await page.waitForTimeout(11_000); // Let at least one recording chunk upload.

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "End interview" }).click();

  const report = page.getByTestId("report");
  await expect(report.getByTestId("score-correctness")).toContainText("5/5", { timeout: 180_000 });
  await expect(page.getByTestId("replay")).toBeVisible({ timeout: 60_000 });

  const citation = report.locator("li button").first();
  await expect(citation).toBeVisible();
  await citation.click();
  await expect(page.getByTestId("timeline").locator("li.bg-amber-100")).toHaveCount(1);
  const time = await page.getByTestId("replay").evaluate((v: HTMLVideoElement) => v.currentTime);
  expect(time).toBeGreaterThanOrEqual(0);
});
