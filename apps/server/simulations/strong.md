# Simulated interview: strong candidate

Problem: Longest Unique Stretch (medium, Python). Interviewer and director: openai gpt-6.1-terra. Candidate played by the same model. One candidate turn is about 2.5 minutes.

Final tests: 12 of 12. Hints used: 0.

*0:00 — phase: Intro (by server)*

**0:00 Interviewer:** Hi, thanks for joining. We've got about 40 minutes for a coding problem today. The problem, Longest Unique Stretch, is on your screen, but before we dive in, could you tell me a little about yourself?

**0:00 Candidate:** Hi, thanks for having me. I enjoy solving problems collaboratively and writing clear, reliable code. I typically start with a simple approach, then look for ways to improve it and test the edge cases. I’m looking forward to working through the problem with you.

**0:00 Interviewer:** Great, that sounds like a thoughtful approach. We’ll discuss your plan before you code, then test it and talk about complexity. What questions do you have about the problem or its inputs and outputs?

*2:30 — Director: Move into clarification and give the candidate a moment to consider the question.*

**2:30 Interviewer:** Take a moment to review the problem. Is there anything you’d like to clarify before discussing an approach?

*2:30 — phase: Clarify (by director)*

**2:30 Candidate:** Are characters case-sensitive, so that 'a' and 'A' are distinct? And should spaces and other printable punctuation count as ordinary characters?

**2:30 Interviewer:** Yes, characters are case-sensitive, so `'a'` and `'A'` are distinct. Spaces and punctuation count as ordinary characters too. Is there anything else you’d like to clarify before discussing your approach?

**5:00 Candidate:** That covers my questions. A brute-force approach would start at each position and extend until a character repeats, taking O(n²) time in the worst case.

I’d use a sliding window instead. Keep the last index of each character and a left boundary. When a character repeats inside the current window, move the left boundary just past its previous occurrence. Take the maximum with the current boundary so it never moves backward. Track the largest window length as we scan. An empty string naturally returns 0.

This takes O(n) time and O(min(n, alphabet size)) space. Does that approach sound good before I code it?

**5:00 Interviewer:** That’s a clear plan. Before coding, could you walk me through how the left boundary changes for `"abba"`, especially when you reach the final `"a"`?

*7:30 — Director: Move into the approach discussion with a gentle check-in on the example already posed.*

**7:30 Interviewer:** Take your time. How would your left boundary move through `"abba"`?

*7:30 — phase: Approach (by director)*

**7:30 Candidate:** Starting with left = 0:
- Index 0, 'a': no repeat; left stays 0. Best length is 1.
- Index 1, 'b': no repeat; left stays 0. Best length is 2.
- Index 2, 'b': its previous index is 1, so left moves to 2.
- Index 3, 'a': its previous index is 0, which is outside the current window. We use max(2, 0 + 1), so left stays 2. The window is 'ba'.

The answer is 2. Taking the maximum prevents the boundary from moving backward.

**7:30 Interviewer:** That walkthrough makes sense, including why the boundary stays at 2. Go ahead and implement your approach, and talk me through any decisions as you code.

*10:05 — Ran example tests: 3 of 3 passed.*

**10:05 Candidate:** I’ll store each character’s most recent index. For each character, I move the left boundary only if its previous occurrence is inside the current window, then update the best length and the stored index. I’ll run the examples and check cases such as the empty string and "abba".

**10:05 Interviewer:** The example tests passed. How would you test `longest_unique` beyond those examples, particularly to check that `left` doesn’t move backward?

*12:35 — Director: Acknowledge that the implementation is in place, and give the candidate a moment to continue the testing discussion.*

**12:35 Interviewer:** I can see your implementation is in place, and the example tests passed. Take your time thinking through additional tests.

*12:35 — phase: Code (by director)*

*12:40 — Ran hidden tests: 9 of 9 passed.*

**12:40 Candidate:** I’d test `"abba" → 2` specifically: the final `a` was last seen before the current window, so `left` must not move backward. I’d also check:
- `"" → 0`, `"a" → 1`, and `"aaaa" → 1`
- `"abcde" → 5` and `"dvdf" → 3`
- `"aA !" → 4` for case sensitivity, spaces, and punctuation
- `"a" * 100_000 → 1` for the input-size limit

For broader coverage, I’d compare against a simple brute-force implementation on many short, randomly generated strings. I’ll also run the hidden tests.

**12:40 Interviewer:** Those tests cover a useful range, and the hidden tests passed too. Looking at `last_seen` in your implementation, what are the time and space complexities, and how does the printable ASCII constraint affect the space bound?

*15:10 — Director: Check in gently and invite the candidate to start with how many entries `last_seen` can hold.*

**15:10 Interviewer:** Take your time. To start, how many entries can `last_seen` hold given the input constraints?

**15:10 Candidate:** `last_seen` can hold at most 95 entries, one for each printable ASCII character. More generally, its space is O(min(n, 95)), which is O(1) because the alphabet size is fixed. The scan takes O(n) time, with constant-time dictionary operations on average.

**15:10 Interviewer:** That complexity analysis is clear. How would you adapt `longest_unique` to return the longest substring itself, choosing the earliest one if there’s a tie?

**17:40 Candidate:** I’d track the start and length of the best window. Updating only when a window is strictly longer preserves the earliest substring on ties. For example, "abba" returns "ab", "dvdf" returns "vdf", and "" returns "". The scan and final slice take O(n) time; auxiliary space is O(1) for printable ASCII, plus O(n) for the returned substring.

**17:40 Interviewer:** Your update preserves the earliest window on ties, and the hidden tests passed. How would you adapt this if characters arrived as a stream and you couldn’t slice the original input, but still needed to return the longest substring?

*20:15 — Ran example tests: 0 of 3 passed. Problems: failed.*

**20:15 Candidate:** I’d keep the current unique window in a deque and its characters in a set. When a repeat arrives, I remove characters from the front until the repeat is gone. Whenever the window is strictly longer than the best so far, I save a copy; strict comparison keeps the earliest tie.

For example, a stream yielding `abba` returns `ab`, and an empty stream returns `""`. Each character enters and leaves the deque at most once. Saving improved windows costs O(L²) in total, where L ≤ 95 is the maximum unique-window length. Thus time is O(n + L²), which is O(n) for printable ASCII, and space is O(L), or O(1) under that constraint.

**20:15 Interviewer:** Your stream approach and complexity reasoning are clear. The example tests failed against this version of `longest_unique`; what do you think might explain that, given how its return value changed?

*22:45 — Director: Gently check in and invite the candidate to compare the expected and actual result for one failed example.*

**22:45 Interviewer:** Take your time. For `"abcabd"`, what does the original problem expect, and what does your current `longest_unique` return?

*22:50 — Ran example tests: 3 of 3 passed.*

**22:50 Candidate:** The original problem expects the integer `4` for `"abcabd"`, but the current function returns the string `"cabd"`. The example tests likely still check the original length-returning contract. I’ll restore that contract and keep the streaming substring variant under a separate name. I’ll also check `"abba" → 2` to guard against moving the left boundary backward.

**22:50 Interviewer:** Restoring `longest_unique` to return a length resolves the contract mismatch, and the example tests pass. How would you test `longest_unique_substring_stream` with a one-pass generator, including a repeat that requires multiple removals from `window`?

*25:20 — Director: Gently check in and ask the candidate to think of a stream where a repeat requires removing more than one character from the window.*

**25:20 Interviewer:** Take your time. Can you think of a stream where a repeated character causes the `while` loop to remove more than one character from `window`?

*25:25 — Ran example tests: 3 of 3 passed.*

**25:25 Candidate:** I’d use a generator yielding `abcbde`. When the second `b` arrives, the window is `abc`, so the loop must remove both `a` and `b`. The final longest substring is `cbde`. I’ll also check an empty generator and an earliest-tie case.

**25:25 Interviewer:** `"abcbde"` is a good test for multiple removals, and your generator checks the one-pass interface. If the alphabet weren’t bounded, how might you reduce the cost of repeatedly copying improved windows, and what tradeoff would that involve?

*27:55 — Director: Set aside the streaming optimization question and invite the candidate to run the written generator tests and discuss the results.*

**27:55 Interviewer:** Let’s set that optimization question aside. Could you run the generator tests you wrote for `longest_unique_substring_stream` and talk me through the results?

*27:55 — phase: Test (by director)*

*28:00 — Ran example tests: 3 of 3 passed.*

**28:00 Candidate:** I’ll run the tests. The generator assertions check multiple removals with `abcbde → cbde`, an empty stream, and the earliest tie with `abba → ab`. If the example-test harness only calls `longest_unique`, we’ll also need to run the file directly to execute the generator assertions.

**28:00 Interviewer:** The example harness passed, but it doesn’t show whether the generator assertions ran. Could you run the file directly and tell me what happens?

*30:30 — Director: Mention that about ten minutes are left. If they haven't finished coding and testing, steer them toward that; otherwise carry on with the current discussion.*

**30:30 Interviewer:** We have about ten minutes left. Take your time running the file directly to check the generator assertions.

**30:30 Candidate:** I can’t run the file directly with the available test controls; the example harness doesn’t establish whether these assertions ran. By inspection, all three should pass. Running `python <filename>.py` locally should exit with code 0 and produce no output; an assertion failure would show a traceback.

**30:30 Interviewer:** That’s a fair distinction: the example tests passed, but the generator assertions remain unverified. If the alphabet were unbounded, how might you reduce the cost of copying improved windows, and what tradeoff would that introduce?

*33:00 — Director: Set aside the streaming optimization and move on to complexity. Ask how the original last-seen approach compares with a sliding window that uses a set.*

**33:00 Interviewer:** Let’s set the streaming optimization aside. How does the time and space complexity of your original `last_seen` approach compare with a sliding window that uses a set?

*33:00 — phase: Complexity (by director)*

**33:00 Candidate:** Both approaches take expected O(n) time with hash-based lookups. In the set approach, each character enters and leaves the window at most once; the last-seen approach can jump the left boundary directly.

For space, last_seen retains every distinct character encountered, so it uses O(d), where d is the number of distinct characters in the input. The set holds only the current window, using O(w), where w is the maximum window length. Both are bounded by O(min(n, alphabet size)); with printable ASCII, that’s O(1) space.

**33:00 Interviewer:** That’s a clear comparison, especially the distinction between distinct characters seen and the current window size. For `longest_unique_substring_stream`, what tradeoff might you consider to avoid repeatedly copying improved windows if the alphabet were unbounded?

**35:30 Candidate:** I’d store the stream’s characters in a list, track the current window and the best window’s start and end indices, then join the best slice once at the end. That avoids repeatedly copying improved windows: expected time becomes O(n), including the final join, instead of potentially O(n²) for an unbounded alphabet.

The tradeoff is memory: retaining the whole stream takes O(n) space, whereas the current implementation keeps only the window and best result, using O(w) space, where w is the longest window length.

**35:30 Interviewer:** That’s a clear time-space tradeoff: retaining the stream avoids repeated copies but uses more memory. For your current `longest_unique_substring_stream`, can you construct an input that makes the total cost of joining improved windows quadratic when the alphabet is unbounded?

*38:00 — phase: Wrap up (by clock)*

*38:00 — Director: Time is almost up. Wrap up now: ask them to sum up their solution and its complexity in a sentence or two, then ask if they have any questions.*

**38:00 Interviewer:** We’re almost out of time. Could you sum up your original solution and its complexity in a sentence or two? After that, do you have any questions for me?

**38:00 Candidate:** I use a sliding window and a last-seen index map, moving the left boundary past duplicates while tracking the longest window. This takes expected O(n) time and O(min(n, alphabet size)) space, which is O(1) for printable ASCII.

How does the team typically approach code reviews?

**38:00 Interviewer:** A typical team uses reviews to check correctness, readability, tests, and maintainability, with feedback framed as a collaborative discussion rather than a gatekeeping exercise. I can’t speak for a specific team’s process, but that’s what I’d look for.

Is there a particular part of code review you’re curious about?

*40:30 — Ran final tests: 12 of 12 passed.*

## Final code

```python
from collections import deque


def longest_unique(s):
    last_seen = {}
    left = 0
    best = 0

    for right, char in enumerate(s):
        if char in last_seen:
            left = max(left, last_seen[char] + 1)
        last_seen[char] = right
        best = max(best, right - left + 1)

    return best


def longest_unique_substring_stream(characters):
    window = deque()
    present = set()
    best = ""

    for char in characters:
        while char in present:
            present.remove(window.popleft())

        window.append(char)
        present.add(char)

        if len(window) > len(best):
            best = "".join(window)

    return best


if __name__ == "__main__":
    def stream(text):
        yield from text

    assert longest_unique_substring_stream(stream("abcbde")) == "cbde"
    assert longest_unique_substring_stream(stream("")) == ""
    assert longest_unique_substring_stream(stream("abba")) == "ab"

```
