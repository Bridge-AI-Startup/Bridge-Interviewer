import { expect, test } from "@playwright/test";

test("a visitor starts a coding interview without signing in", async ({ page, browser }) => {
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "Practice an interview" })).toBeVisible();
  await expect(page.getByText("No interviews yet")).toBeVisible();
  await expect(page.getByText(/sign (in|up|out)/i)).toHaveCount(0);

  // Planned modes are visible but cannot be started.
  for (const name of ["Behavioral", "System design"]) {
    const card = page.getByLabel(`${name} interview`);
    await expect(card.getByText("Coming soon")).toBeVisible();
    await expect(card.getByRole("button")).toHaveCount(0);
  }

  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Difficulty").selectOption("hard");
  await coding.getByLabel("Language").selectOption("javascript");
  await coding.getByRole("button", { name: "Start coding interview" }).click();

  await expect(page).toHaveURL(/\/interviews\/[a-f0-9]{24}$/);
  await expect(page.getByRole("heading", { name: /coding · hard · javascript/i })).toBeVisible();
  const interviewUrl = page.url();

  await page.getByRole("link", { name: "← All interviews" }).click();
  await expect(page.getByRole("link", { name: /coding · hard · javascript/i })).toBeVisible();

  // The interview stays private: another browser is a different guest.
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto("/practice");
  await expect(otherPage.getByText("No interviews yet")).toBeVisible();
  await otherPage.goto(interviewUrl);
  await expect(otherPage.getByRole("heading", { name: "Interview not available" })).toBeVisible();
  await other.close();
});
