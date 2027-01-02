import type { ProblemSummary } from "@interviewer/shared";

export interface Bundle {
  id: string;
  name: string;
  group: "core" | "role";
  about: string;
  /** Problem ids, in the order to do them. */
  problems: string[];
  /** For a list that can be cut short: the ones to do first, in order, and the lengths on offer. */
  first?: string[];
  cuts?: number[];
}

const list = (ids: string) => ids.trim().split(/\s+/);

export const BUNDLES: Bundle[] = [
  {
    id: "core",
    name: "Core 75",
    group: "core",
    about: "The well-known classics. Start with the first 15 and go as far as your time allows.",
    // Every core pattern once in the first 15, easier ones first; the next 25 go round them again.
    first: list(`two-sum valid-parentheses reverse-linked-list valid-palindrome best-time-to-buy-and-sell-stock invert-binary-tree climbing-stairs
      group-anagrams longest-substring-without-repeating-characters 3sum search-in-rotated-sorted-array binary-tree-level-order-traversal
      number-of-islands merge-intervals coin-change
      contains-duplicate valid-anagram merge-two-sorted-linked-lists maximum-depth-of-binary-tree linked-list-cycle-detection
      top-k-frequent-elements products-of-array-except-self container-with-most-water valid-binary-search-tree course-schedule house-robber
      word-break longest-consecutive-sequence find-minimum-in-rotated-sorted-array lowest-common-ancestor-in-binary-search-tree
      kth-smallest-integer-in-bst implement-trie-prefix-tree combination-sum clone-graph maximum-subarray jump-game
      longest-increasing-subsequence unique-paths insert-interval word-search`),
    cuts: [15, 40],
    problems: list(`contains-duplicate valid-anagram two-sum group-anagrams top-k-frequent-elements products-of-array-except-self
      longest-consecutive-sequence encode-and-decode-strings
      valid-palindrome 3sum container-with-most-water
      best-time-to-buy-and-sell-stock longest-substring-without-repeating-characters longest-repeating-character-replacement minimum-window-substring
      valid-parentheses
      find-minimum-in-rotated-sorted-array search-in-rotated-sorted-array
      reverse-linked-list merge-two-sorted-linked-lists linked-list-cycle-detection reorder-linked-list remove-nth-node-from-end-of-list merge-k-sorted-linked-lists
      invert-binary-tree maximum-depth-of-binary-tree same-binary-tree subtree-of-another-tree lowest-common-ancestor-in-binary-search-tree
      binary-tree-level-order-traversal valid-binary-search-tree kth-smallest-integer-in-bst
      construct-binary-tree-from-preorder-and-inorder-traversal binary-tree-maximum-path-sum serialize-and-deserialize-binary-tree
      find-median-from-data-stream
      combination-sum word-search
      implement-trie-prefix-tree design-add-and-search-word-data-structure word-search-ii
      number-of-islands clone-graph pacific-atlantic-water-flow course-schedule graph-valid-tree number-of-connected-components-in-an-undirected-graph alien-dictionary
      climbing-stairs house-robber house-robber-ii longest-palindromic-substring palindromic-substrings decode-ways coin-change
      maximum-product-subarray word-break longest-increasing-subsequence
      unique-paths longest-common-subsequence
      maximum-subarray jump-game
      insert-interval merge-intervals non-overlapping-intervals meeting-rooms meeting-rooms-ii
      rotate-image spiral-matrix set-matrix-zeroes
      number-of-1-bits counting-bits reverse-bits missing-number sum-of-two-integers`),
  },
  {
    id: "new-grad",
    name: "Internship and new grad",
    group: "role",
    about: "The fundamentals first-round interviews lean on.",
    problems: list(`two-sum valid-anagram best-time-to-buy-and-sell-stock valid-palindrome valid-parentheses binary-search reverse-linked-list
      merge-two-sorted-linked-lists maximum-depth-of-binary-tree invert-binary-tree climbing-stairs contains-duplicate longest-common-prefix
      group-anagrams 3sum maximum-subarray longest-substring-without-repeating-characters number-of-islands binary-tree-level-order-traversal merge-intervals`),
  },
  {
    id: "frontend",
    name: "Frontend",
    group: "role",
    about: "Strings, nested structures, history and layout.",
    problems: list(`valid-parentheses valid-palindrome compare-version-numbers flatten-nested-list-iterator design-browser-history
      search-suggestions-system simplify-path decode-string string-compression group-anagrams top-k-frequent-words maximum-depth-of-binary-tree
      symmetric-tree binary-tree-level-order-traversal lowest-common-ancestor-of-a-binary-tree spiral-matrix flood-fill basic-calculator-ii
      implement-trie-prefix-tree text-justification`),
  },
  {
    id: "backend",
    name: "Backend",
    group: "role",
    about: "Stores, caches, scheduling and dependencies.",
    problems: list(`design-hashmap lru-cache time-based-key-value-store insert-delete-get-random-o-1 design-underground-system design-twitter
      top-k-frequent-elements merge-intervals meeting-rooms-ii car-pooling task-scheduler course-schedule course-schedule-ii accounts-merge
      number-of-islands subarray-sum-equals-k koko-eating-bananas kth-largest-element-in-an-array network-delay-time encode-and-decode-tinyurl`),
  },
  {
    id: "full-stack",
    name: "Full stack",
    group: "role",
    about: "A mix of interface, data and everyday algorithms.",
    problems: list(`two-sum valid-parentheses group-anagrams merge-intervals design-browser-history lru-cache simplify-path search-suggestions-system
      top-k-frequent-words binary-tree-level-order-traversal number-of-islands course-schedule longest-substring-without-repeating-characters
      products-of-array-except-self search-a-2d-matrix encode-and-decode-tinyurl design-underground-system decode-string coin-change
      combine-two-tables`),
  },
  {
    id: "data",
    name: "Data engineer and analyst",
    group: "role",
    about: "Every SQL problem, then handling records in code.",
    problems: list(`create-table table-rows alter-table default-values capitalization combine-two-tables customers-without-orders sellers-with-no-sales
      calculate-special-bonus swap-sex-of-employees sales-person top-travellers evaluate-boolean-expression highest-grade-for-each-student
      customers-with-positive-revenue customers-who-bought-a-and-b-but-not-c
      group-anagrams top-k-frequent-elements top-k-frequent-words merge-intervals merge-sorted-array accounts-merge
      analyze-user-website-visit-pattern find-median-from-data-stream merge-k-sorted-linked-lists`),
  },
  {
    id: "machine-learning",
    name: "Machine learning engineer",
    group: "role",
    about: "From gradient descent to attention, in Python.",
    problems: list(`gradient-descent linear-regression-forward linear-regression-training pytorch-basics sigmoid-relu softmax cross-entropy-loss single-neuron
      backpropagation multi-layer-backpropagation mlp-from-scratch weight-initialization training-loop training-diagnostics digit-classifier
      batch-normalization layer-normalization build-vocabulary word-embeddings sentiment-analysis positional-encoding self-attention
      multi-headed-self-attention transformer-block kv-cache`),
  },
  {
    id: "infrastructure",
    name: "Infrastructure and systems",
    group: "role",
    about: "Queues, schedulers, networks and memory.",
    problems: list(`design-circular-queue min-stack lru-cache lfu-cache task-scheduler single-threaded-cpu process-tasks-using-servers
      meeting-rooms-ii my-calendar-i seat-reservation-manager course-schedule-ii parallel-courses-iii network-delay-time
      cheapest-flights-within-k-stops min-cost-to-connect-points number-of-provinces redundant-connection capacity-to-ship-packages-within-d-days
      find-median-from-data-stream merge-k-sorted-linked-lists`),
  },
  {
    id: "quant",
    name: "Quant and trading",
    group: "role",
    about: "Probability, games, streams and optimal decisions.",
    problems: list(`best-time-to-buy-and-sell-stock best-time-to-buy-and-sell-stock-ii best-time-to-buy-and-sell-stock-with-cooldown
      best-time-to-buy-and-sell-stock-with-transaction-fee best-time-to-buy-and-sell-stock-iii random-pick-with-weight new-21-game
      knight-probability-in-chessboard number-of-dice-rolls-with-target-sum stone-game stone-game-ii predict-the-winner pow-x-n
      count-primes find-median-from-data-stream sliding-window-maximum sliding-window-median maximum-subarray
      online-stock-span permutation-sequence`),
  },
];

/** The bundle's problems that this server has, in the bundle's order. */
export const problemsIn = (bundle: Bundle, problems: ProblemSummary[]): ProblemSummary[] =>
  bundle.problems.flatMap((id) => problems.find((p) => p.id === id) ?? []);

/** The ids a bundle covers: all of it, or its first few when the address asks for a length it offers. */
export function idsIn(bundle: Bundle, cut: string | null): string[] {
  const size = Number(cut);
  return bundle.first && bundle.cuts?.includes(size) ? bundle.first.slice(0, size) : bundle.problems;
}

export const CORE = BUNDLES.find((b) => b.id === "core")!.problems;
