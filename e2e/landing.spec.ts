import { expect, test } from "@playwright/test";

test("the front page starts an interview in one click", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Interviews are out loud/ })).toBeVisible();

  // Picking what goes wrong for you shows the line it becomes in the report.
  await page.getByRole("button", { name: /I don't test my own code/ }).click();
  await expect(page.getByText(/try the case at the edge/)).toBeVisible();

  await page.getByRole("button", { name: "Start an interview" }).first().click();
  await expect(page).toHaveURL(/\/interviews\//);
  await expect(page.getByRole("button", { name: "Start interview" })).toBeVisible();
});
