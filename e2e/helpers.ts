import { expect, type Page } from "@playwright/test";

export async function signUp(page: Page, prefix = "e2e") {
  const email = `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Practice an interview" })).toBeVisible();
  return email;
}

/** One-line JavaScript solutions to the easy problems, so typing into the editor is simple. */
export const EASY_SOLUTIONS: Record<string, string> = {
  "Pair Sum":
    "function pairSum(nums, target) { const seen = new Map(); for (let i = 0; i < nums.length; i++) { if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i]; if (!seen.has(nums[i])) seen.set(nums[i], i); } return []; }",
  "Balanced Brackets":
    "function isBalanced(s) { const p = { ')': '(', ']': '[', '}': '{' }; const st = []; for (const c of s) { if ('([{'.includes(c)) st.push(c); else if (st.pop() !== p[c]) return false; } return st.length === 0; }",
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
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("ControlOrMeta+V");
}
