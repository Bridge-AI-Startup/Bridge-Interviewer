import { expect, type Page } from "@playwright/test";

/**
 * Opens the app as the test user: an email and password account made by hand in the
 * Supabase dashboard (Authentication > Users > Add user) and named in E2E_EMAIL and
 * E2E_PASSWORD. Google sign-in can't be driven by a test. Finishes account setup the first time.
 */
export async function openApp(page: Page) {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) throw new Error("Set E2E_EMAIL and E2E_PASSWORD to a test user in the Supabase project. See e2e/helpers.ts.");
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in as test user" }).click();
  const home = page.getByRole("heading", { name: "Your next interview" });
  const setup = page.getByRole("button", { name: "Continue" });
  await expect(home.or(setup)).toBeVisible();
  if (await setup.isVisible()) {
    await page.getByLabel("Your name").fill("Test User");
    await setup.click();
  }
  await expect(home).toBeVisible();
}

/** Sets up a JavaScript interview on a named problem, from the Problems page. */
export async function startProblem(page: Page, title: string) {
  // The app has no language picker outside account setup; this is where it remembers a choice.
  await page.evaluate(() => localStorage.setItem("bridge.language", "javascript"));
  await page.getByRole("link", { name: "Problems", exact: true }).click();
  await page.getByLabel("Search problems").fill(title);
  await page.getByRole("button", { name: new RegExp(`^(Start|Practice again): ${title}$`) }).click();
}

/** One-line JavaScript solutions to the easy problems, so typing into the editor is simple. */
export const EASY_SOLUTIONS: Record<string, string> = {
  "Pair Sum":
    "function pairSum(nums, target) { const seen = new Map(); for (let i = 0; i < nums.length; i++) { if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i]; if (!seen.has(nums[i])) seen.set(nums[i], i); } return []; }",
  "Balanced Brackets":
    "function isBalanced(s) { const p = { ')': '(', ']': '[', '}': '{' }; const st = []; for (const c of s) { if ('([{'.includes(c)) st.push(c); else if (st.pop() !== p[c]) return false; } return st.length === 0; }",
  "Largest Number": "function largestNumber(nums) { return nums.reduce((a, b) => (b > a ? b : a)); }",
  "Longest Run":
    "function longestRun(nums) { let best = 0, cur = 0; for (let i = 0; i < nums.length; i++) { cur = i > 0 && nums[i] === nums[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); } return best; }",
};

/** Replaces everything in the Monaco editor by pasting, so auto-closing brackets don't interfere. */
export async function replaceCode(page: Page, code: string) {
  const editor = page.getByTestId("code-editor").locator(".monaco-editor").first();
  await expect(editor).toBeVisible({ timeout: 20_000 });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate((text) => navigator.clipboard.writeText(text), code);
  await editor.click();
  // The test browser says it is Windows, so the editor expects Control even on a Mac.
  await page.keyboard.press("Control+A");
  await page.keyboard.press("ControlOrMeta+V");
}
