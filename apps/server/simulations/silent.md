# Simulated interview: silent candidate

Problem: Longest Unique Stretch (medium, Python). Interviewer and director: openai gpt-6.1-terra. Candidate played by the same model. One candidate turn is about 2.5 minutes.

Final tests: 12 of 12. Hints used: 0.

*0:00 — phase: Intro (by server)*

**0:00 Interviewer:** Hi, thanks for joining. We've got about 40 minutes for a coding problem today. The problem, Longest Unique Stretch, is on your screen, but before we dive in, could you tell me a little about yourself?

**0:00 Candidate:** Hi! I enjoy solving problems and writing Python.

**0:00 Interviewer:** Great, we’ll use Python. The task is to return the length of the longest contiguous stretch of `s` with no repeated characters. What would you like to clarify before you start?

*2:30 — Director: Move into clarification by asking what the function should return for an empty string and whether there are any input assumptions to check.*

**2:30 Interviewer:** What should `longest_unique` return for an empty string, and are there any input assumptions you’d want to check?

*2:30 — phase: Clarify (by director)*

**2:30 Candidate:** It should return 0. I’ll assume the input is a string containing only printable ASCII.

**2:30 Interviewer:** That matches the constraints. What would you expect the result to be for `"abba"`, and why?

**5:00 Candidate:** 2, because "ab" and "ba" are the longest stretches without repeats.

**5:00 Interviewer:** Exactly. How would you approach solving this, and what time and space complexity would you expect?

*7:30 — Director: Move into the approach phase with a gentle check-in; invite them to start with a simple idea.*

**7:30 Interviewer:** Take your time. What’s a simple approach you might start with, even if it isn’t the most efficient?

*7:30 — phase: Approach (by director)*

**7:30 Candidate:** Start at each index and extend a substring until a character repeats, tracking the longest length. That takes O(n²) time and O(min(n, alphabet size)) space.

**7:30 Interviewer:** That’s a clear baseline. How might you reuse work between starting positions to avoid rescanning characters?

**10:00 Candidate:** Use a sliding window and track each character’s last index. Move the left edge past repeats. This takes O(n) time and O(min(n, alphabet size)) space.

**10:00 Interviewer:** I see you’ve implemented that approach in `longest_unique`. Can you walk me through why you use `max` when updating `left`, perhaps using `"abba"` as an example?

**12:30 Candidate:** In "abba", the second "b" moves left to 2. When we reach the final "a", its previous index is 0, which is already outside the window. Using max keeps left at 2 rather than moving it backward.

**12:30 Interviewer:** That makes sense: `max` prevents `left` from moving backward. How would you test `longest_unique` to check its behavior, including edge cases?

*15:00 — Director: Acknowledge that the implementation is in place, then invite them to try the edge-case tests you just discussed.*

**15:00 Interviewer:** Your implementation is in place. Would you like to try some edge-case tests and talk me through what you expect?

*15:00 — phase: Code (by director)*

*15:05 — Ran example tests: 3 of 3 passed.*

**15:05 Candidate:** I’d test empty string → 0, "a" → 1, "aaaa" → 1, "abba" → 2, and "abcde" → 5.

**15:05 Interviewer:** Those cover several useful cases. Could you run those tests and tell me what you observe?

*17:35 — Director: Acknowledge the three passing examples and check whether they ran into trouble with the remaining cases.*

**17:35 Interviewer:** The three example tests passed. Did you run into any trouble running the remaining cases you suggested?

*17:35 — phase: Test (by director)*

*17:40 — Ran example tests: 3 of 3 passed.*

**17:40 Candidate:** I'll run the edge-case checks.

**17:40 Interviewer:** Those assertions cover the cases you listed. What happened when you ran them?

*20:10 — Director: If running the assertions is inconvenient, invite them to walk through one of their edge cases by hand.*

**20:10 Interviewer:** Take your time. If running the assertions is inconvenient, you can walk through an edge case by hand instead.

**20:10 Candidate:** The example tests passed; I can’t confirm the assertions ran. By hand, for "abba", the window’s left edge moves to 2 at the second "b" and stays there at the final "a", so the result is 2.

**20:10 Interviewer:** Your walkthrough of `"abba"` checks out, and we know the three example tests passed. How could you use your earlier brute-force approach to test `longest_unique` more broadly?

**22:40 Candidate:** Compare it with brute force on all short strings over a small alphabet.

**22:40 Interviewer:** Your `brute_force` comparison covers every string of length 0 through 6 over `"abc"`. Can you run those checks and let me know whether any assertions fail?

*25:10 — Director: Acknowledge the testing strategy without assuming the checks ran, then ask them to justify the sliding window’s time and space complexity.*

**25:10 Interviewer:** Comparing against `brute_force` on all short strings is a useful testing strategy; we don’t yet know whether those checks passed. Can you justify the time and space complexity of your sliding-window implementation?

*25:10 — phase: Complexity (by director)*

**25:10 Candidate:** Each character is processed once, so time is O(n). The dictionary uses O(min(n, 95)) space for printable ASCII, which is O(1) for the fixed alphabet.

**25:10 Interviewer:** That complexity analysis makes sense for a fixed ASCII alphabet. What assumption about dictionary operations underlies your O(n) time bound?

**27:40 Candidate:** Dictionary lookups and updates are O(1) on average.

**27:40 Interviewer:** Right, the O(n) bound relies on average-case constant-time dictionary operations. Given the fixed ASCII alphabet, what alternative to `last_seen` could you use, and what tradeoffs would it have?

*30:10 — Director: Let them know there are about ten minutes left, and steer toward finishing the code and testing it.*

**30:10 Interviewer:** We have about ten minutes left. Your implementation and additional checks are in place; could you run the assertions and the `brute_force` comparison and let me know what happens?

*30:15 — Ran example tests: 3 of 3 passed.*

**30:15 Candidate:** I'll run the assertions and comparison.

**30:15 Interviewer:** Sounds good. Let me know what the assertions and comparison report.

*32:45 — Director: Acknowledge the complexity discussion and note that the additional test results remain unconfirmed. Move to wrap-up and invite the candidate’s questions.*

**32:45 Interviewer:** Thanks for walking through the complexity: O(n) expected time and O(1) space for the fixed ASCII alphabet. The example tests passed, though the additional assertions and brute-force comparison remain unconfirmed. That brings us to the end of the interview—what questions do you have for me?

*32:45 — phase: Wrap up (by director)*

**32:45 Candidate:** What kinds of projects would I work on in this role?

**32:45 Interviewer:** That’s a good question. I don’t have details about a specific role or team, so I don’t want to guess. A hiring manager would be best placed to describe current projects and what you’d own.

**35:15 Candidate:** Thanks for your time.

**35:15 Interviewer:** Thank you for your time too! You explained your reasoning clearly, particularly around `"abba"` and the complexity tradeoffs. The example tests passed; the additional checks were written but their results weren’t confirmed.

*37:45 — Director: Time is almost up. Wrap up now: ask them to sum up their solution and its complexity in a sentence or two, then ask if they have any questions.*

**37:45 Interviewer:** Before we finish, could you sum up your solution and its complexity in a sentence or two? Then, is there anything else you’d like to ask?

**37:45 Candidate:** I use a sliding window and last-seen positions to skip repeated characters. It takes O(n) expected time and O(1) space for fixed ASCII; no further questions, thanks.

**37:45 Interviewer:** Thanks for the clear summary, and for your time today. Best of luck with your interviews!

*40:15 — Ran final tests: 12 of 12 passed.*

## Final code

```python
def longest_unique(s):
    last_seen = {}
    left = 0
    longest = 0

    for right, char in enumerate(s):
        if char in last_seen:
            left = max(left, last_seen[char] + 1)
        last_seen[char] = right
        longest = max(longest, right - left + 1)

    return longest


assert longest_unique("") == 0
assert longest_unique("a") == 1
assert longest_unique("aaaa") == 1
assert longest_unique("abba") == 2
assert longest_unique("abcde") == 5


def brute_force(s):
    longest = 0
    for start in range(len(s)):
        for end in range(start + 1, len(s) + 1):
            part = s[start:end]
            if len(set(part)) == len(part):
                longest = max(longest, len(part))
    return longest


from itertools import product

for length in range(7):
    for chars in product("abc", repeat=length):
        s = "".join(chars)
        assert longest_unique(s) == brute_force(s), s
```
