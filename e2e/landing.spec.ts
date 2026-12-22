import { expect, test } from "@playwright/test";

test("the front page starts an interview in one click", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Interviews are out loud/ })).toBeVisible();

  // The walkthrough answers back when you pick what to say.
  await page.getByRole("button", { name: /Sort by start time/ }).click();
  await expect(page.getByRole("button", { name: "Start coding" })).toBeVisible();

  await page.getByRole("button", { name: "Start an interview" }).first().click();
  await expect(page).toHaveURL(/\/interviews\//);
  await expect(page.getByRole("button", { name: "Start interview" })).toBeVisible();
});
