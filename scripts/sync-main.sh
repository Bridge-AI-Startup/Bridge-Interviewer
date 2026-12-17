#!/bin/sh
# Brings local main up to date with GitHub and prints what is new, so an AI
# session starts from the other person's latest work. Safe to run any time:
# it only fast-forwards, and never touches a branch with unpushed work.
# Usage: scripts/sync-main.sh [minimum seconds between runs]

cd "$(dirname "$0")/.." || exit 0
stamp="$(git rev-parse --git-common-dir 2>/dev/null)/sync-main-seen" || exit 0

# Skip if we synced recently.
if [ -n "$1" ] && [ -f "$stamp" ]; then
  now=$(date +%s)
  then=$(stat -f %m "$stamp" 2>/dev/null || stat -c %Y "$stamp" 2>/dev/null || echo 0)
  [ $((now - then)) -lt "$1" ] && exit 0
fi

git fetch --quiet origin main 2>/dev/null || exit 0
new=$(git rev-parse --quiet --verify origin/main) || exit 0
seen=$(cat "$stamp" 2>/dev/null)
echo "$new" > "$stamp"

branch=$(git symbolic-ref --quiet --short HEAD)
if [ "$branch" = main ]; then
  git merge --quiet --ff-only origin/main 2>/dev/null ||
    echo "GitHub sync: could not fast-forward main (local commits or edits are in the way). Tell the user."
else
  git fetch --quiet origin main:main 2>/dev/null
  behind=$(git rev-list --count HEAD..origin/main 2>/dev/null)
  [ "${behind:-0}" -gt 0 ] && [ "$seen" != "$new" ] &&
    echo "GitHub sync: branch $branch is $behind commits behind main. Run /context-merge before opening a PR."
fi

# Nothing to report the first time, or when main has not moved.
[ -z "$seen" ] || [ "$seen" = "$new" ] && exit 0
git cat-file -e "$seen" 2>/dev/null || exit 0

echo "GitHub sync: main has new commits since this machine last looked:"
git log --format='- %h %an: %s' "$seen..$new" | head -20
changed=$(git diff --name-only "$seen" "$new" -- context | head -20)
[ -n "$changed" ] && echo "Shared context that changed (read what is relevant before working):" && echo "$changed" | sed 's/^/- /'
git diff --quiet "$seen" "$new" -- package-lock.json || echo "Dependencies changed: run npm install."
exit 0
