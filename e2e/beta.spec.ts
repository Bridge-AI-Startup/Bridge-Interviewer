import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test("home shows free uses, and history deletes an interview", async ({ page }) => {
  await signUp(page, "history");
  await expect(page.getByTestId("usage")).toContainText("3 of 3 interviews left");

  await page.getByLabel("Coding interview").getByRole("button", { name: "Start coding interview" }).click();
  await expect(page).toHaveURL(/\/interviews\/[a-f0-9]{24}$/);

  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: /^Delete coding/i }).click();
  await expect(page.getByText("No interviews yet")).toBeVisible();

  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy" })).toBeVisible();
});
