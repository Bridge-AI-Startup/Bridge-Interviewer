import { expect, test } from "@playwright/test";

test("the front page starts an interview in one click", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Interviews are spoken/ })).toBeVisible();
  await expect(page.getByText(/sign (in|up|out)/i)).toHaveCount(1); // only "No sign-in"

  // A time in the example report highlights that moment in the timeline.
  await page.getByTestId("score-testing").getByRole("button").first().click();
  await expect(page.locator("#moment-m6")).toHaveClass(/bg-amber-100/);

  await page.getByRole("button", { name: "Start an interview" }).first().click();
  await expect(page).toHaveURL(/\/interviews\//);
  await expect(page.getByRole("button", { name: "Start interview" })).toBeVisible();
});
