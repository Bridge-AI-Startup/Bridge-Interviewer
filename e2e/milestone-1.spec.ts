import { expect, test } from "@playwright/test";

test("a new user signs up and starts a coding interview", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /practice coding interviews out loud/i })).toBeVisible();
  await page.getByRole("link", { name: "Get started free" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("heading", { name: "Practice an interview" })).toBeVisible();
  await expect(page.getByText("No interviews yet")).toBeVisible();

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

  // The interview stays private after signing out and back in as someone else.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Email").fill(`other-${email}`);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("No interviews yet")).toBeVisible();
  await page.goto(interviewUrl);
  await expect(page.getByRole("heading", { name: "Interview not available" })).toBeVisible();
});
