import { expect, test } from "@playwright/test";
import { EASY_SOLUTIONS, replaceCode, openApp } from "./helpers";

test("solve a problem: wrong answer, right answer, hidden tests, final grade", async ({ page }) => {
  test.setTimeout(120_000);
  await openApp(page);

  const coding = page.getByLabel("Coding interview");
  await coding.getByLabel("Difficulty").selectOption("easy");
  await coding.getByLabel("Language").selectOption("javascript");
  await coding.getByRole("button", { name: "Start coding interview" }).click();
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

  await page.getByRole("button", { name: "Run hidden tests" }).click();
  await expect(results).toContainText(/Hidden tests: (\d+) of \1 passed/, { timeout: 30_000 });

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "End interview" }).click();
  await expect(page.getByTestId("test-results")).toContainText(/Final tests: (\d+) of \1 passed/, { timeout: 30_000 });
});
