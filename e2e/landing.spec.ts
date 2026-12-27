import { expect, test } from "@playwright/test";

test("the front page starts an interview in one click", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Interviews are out loud/ })).toBeVisible();

  // Picking what goes wrong for you shows the line it becomes in the report.
  await page.getByRole("button", { name: /I keep missing edge cases/ }).click();
  await expect(page.getByText(/one booking starts exactly where another ends/).first()).toBeVisible();

  await page.getByRole("button", { name: "Start an interview" }).first().click();
  await expect(page).toHaveURL(/\/interviews\//);
  await expect(page.getByRole("button", { name: "Start interview" })).toBeVisible();
});
