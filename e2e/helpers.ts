import { expect, type Page } from "@playwright/test";

/** Opens the app. There is no sign-in: each browser context is its own guest. */
export async function openApp(page: Page) {
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "Practice an interview" })).toBeVisible();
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
