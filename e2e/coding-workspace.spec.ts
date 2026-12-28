import { expect, test } from "@playwright/test";
import { EASY_SOLUTIONS, replaceCode, openApp } from "./helpers";

test("solve a problem: wrong answer, right answer, hidden tests, final grade", async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page);

  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Language").selectOption("javascript");
  // One of our own: the database may hold problems EASY_SOLUTIONS doesn't cover.
  await page.getByRole("button", { name: "Start: Balanced Brackets" }).click();
  await page.getByLabel(/Text chat/).check();
  await page.getByRole("button", { name: "Start interview" }).click();

  const title = await page.getByRole("region", { name: "Problem" }).getByRole("heading").first().textContent();
  const solution = EASY_SOLUTIONS[title ?? ""];
  expect(solution, `no e2e solution for ${title}`).toBeTruthy();
  const name = /function (\w+)\(([^)]*)\)/.exec(solution!)!;

  await replaceCode(page, `function ${name[1]}(${name[2]}) { return 12345; }`);
  await page.getByRole("button", { name: "Run examples" }).click();
  const results = page.getByTestId("test-results");
  await expect(results).toContainText(/Examples: 0 of \d+ passed/, { timeout: 30_000 });
  await expect(results).toContainText("Wrong answer");

  await replaceCode(page, solution!);
  await page.getByRole("button", { name: "Run examples" }).click();
  await expect(results).toContainText(/Examples: (\d+) of \1 passed/, { timeout: 30_000 });

  // A test of their own, starting from the first example. A typo is explained and doesn't run.
  await page.getByRole("button", { name: "Custom test", exact: true }).click();
  const custom = page.getByRole("form", { name: "Custom test" });
  await custom.getByRole("button", { name: "Run custom test" }).click();
  await expect(results).toContainText("Custom test: 1 of 1 passed", { timeout: 30_000 });
  await expect(results).toContainText("Expected:");
  await custom.getByRole("textbox").first().fill("oops");
  await custom.getByRole("button", { name: "Run custom test" }).click();
  await expect(custom.getByText("isn't written as a value")).toBeVisible();

  await page.getByRole("button", { name: "Run hidden tests" }).click();
  await expect(results).toContainText(/Hidden tests: (\d+) of \1 passed/, { timeout: 30_000 });

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "End interview" }).click();
  await expect(page.getByTestId("test-results")).toContainText(/Final tests: (\d+) of \1 passed/, { timeout: 30_000 });
});
