import { expect, test, type Page } from "@playwright/test";
import { EASY_SOLUTIONS, openApp, replaceCode } from "./helpers";

async function startTextInterview(page: Page) {
  await openApp(page);
  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Language").selectOption("javascript");
  // One of our own: the database may hold problems EASY_SOLUTIONS doesn't cover.
  await page.getByRole("button", { name: "Start: Balanced Brackets" }).click();
  await page.getByLabel(/Text chat/).check();
  await page.getByRole("button", { name: "Start interview" }).click();
  await expect(page.getByTestId("transcript")).toContainText("tell me how you understand it");
}

async function say(page: Page, text: string) {
  await page.getByLabel("Message to the interviewer").fill(text);
  await page.getByRole("button", { name: "Send" }).click();
}

test("text mode: the interviewer greets, replies and gives a hint", async ({ page }) => {
  test.setTimeout(90_000);
  await startTextInterview(page);
  const transcript = page.getByTestId("transcript");
  const replies = transcript.getByText("Interviewer: ");
  await say(page, "I'm a backend engineer who mostly writes Go and Python.");
  await expect(transcript).toContainText("backend engineer", { timeout: 60_000 });
  await expect(replies).toHaveCount(2, { timeout: 60_000 });

  await page.getByRole("button", { name: "Ask for a hint (0/3)" }).click();
  await expect(page.getByRole("button", { name: "Ask for a hint (1/3)" })).toBeVisible({ timeout: 60_000 });
  await expect(replies).toHaveCount(3);
});

test("text mode: part 2 opens by itself, and asking to stop opens the feedback", async ({ page }) => {
  test.setTimeout(270_000);
  await startTextInterview(page);
  const title = await page.getByRole("region", { name: "Problem" }).getByRole("heading").first().textContent();
  await replaceCode(page, EASY_SOLUTIONS[title!.trim()]!);
  await page.getByRole("button", { name: "Run hidden tests" }).click();
  await expect(page.getByText(/Hidden tests: (\d+) of \1 passed/)).toBeVisible({ timeout: 30_000 });

  // The interviewer finishes testing and complexity first, and is never asked for the next part.
  const partTwo = page.getByRole("tab", { name: /Part 2/ });
  const messageBox = page.getByLabel("Message to the interviewer");
  for (let i = 0; i < 8 && !(await partTwo.isVisible()); i++) {
    await page.waitForTimeout(5000);
    if (await partTwo.isVisible()) break;
    // Asked whether to leave a section incomplete, say yes; otherwise answer both sections.
    const asksToLeave = /incomplete and move on\?\s*$/.test((await page.getByTestId("transcript").textContent()) ?? "");
    await say(page, asksToLeave ? "Yes, let's move on." : "I traced an empty input, a one-item input and one where every item is the same, and each gives the right answer. It is one pass over the input with a hash map, so O(n) time and O(n) space.");
    await expect(messageBox).toHaveValue("", { timeout: 60_000 });
  }
  await expect(partTwo).toBeVisible({ timeout: 20_000 });

  await say(page, "Can we end the interview here?");
  await expect(page.getByText("Interview over. Opening your feedback…")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Run hidden tests" })).toBeHidden({ timeout: 20_000 });

  // The feedback can be read for the whole interview or for one part.
  const feedback = page.getByRole("tablist", { name: "Feedback for" });
  await expect(feedback.getByRole("tab")).toHaveText(["Combined", "Part 1", "Part 2"], { timeout: 90_000 });
  await expect(page.getByText("What to practice next")).toBeVisible();
  await feedback.getByRole("tab", { name: "Part 2" }).click();
  await expect(page.getByRole("heading", { name: /^Part 2: / })).toBeVisible();
  await expect(page.getByText("What to practice next")).toBeHidden();
});
