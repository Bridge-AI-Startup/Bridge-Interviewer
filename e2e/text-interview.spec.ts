import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test("text mode: the interviewer greets and replies", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page, "text");
  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Language").selectOption("python");
  await coding.getByRole("button", { name: "Start coding interview" }).click();

  await page.getByLabel(/Text chat/).check();
  await expect(page.getByText(/This uses 1 of your 3 remaining/)).toBeVisible();
  await page.getByRole("button", { name: "Start interview" }).click();

  const transcript = page.getByTestId("transcript");
  await expect(transcript).toContainText("tell me a little about yourself");
  await page.getByLabel("Message to the interviewer").fill("I'm a backend engineer who mostly writes Go and Python.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(transcript).toContainText("backend engineer");
  await expect(transcript.locator("div.bg-stone-100")).toHaveCount(2, { timeout: 60_000 });

  await page.getByRole("button", { name: "Ask for a hint (0/3)" }).click();
  await expect(page.getByRole("button", { name: "Ask for a hint (1/3)" })).toBeVisible({ timeout: 60_000 });
  await expect(transcript.locator("div.bg-stone-100")).toHaveCount(3);
  await expect(page.getByRole("list", { name: "Interview phases" }).getByText("Intro")).toHaveAttribute("aria-current", "step");
});
