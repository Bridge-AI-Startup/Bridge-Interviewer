#!/bin/sh
# Syncs the shared notes branch (`ctx`) with GitHub and tells the AI what the
# other person wrote. Run by hooks in .claude/settings.json; safe by hand.
# The notes live in .ctx/ (git-ignored). Rules are in .ctx/README.md.
#
#   --start       session start: print the rules and everyone's recent notes
#   --remind      add a one-line reminder to write notes this turn
#   --throttle N  do nothing if this session synced under N seconds ago
#   --json        wrap output for a PostToolUse hook
#   --quiet       sync only, print nothing

BRANCH=ctx
common=$(cd "$(dirname "$0")" && git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
root=$(dirname "$common")
dir="$root/.ctx"
me=$(git -C "$root" config ctx.name || git -C "$root" config user.name | awk '{print tolower($1)}')
[ -n "$me" ] || exit 0

start="" remind="" throttle="" json="" quiet=""
while [ $# -gt 0 ]; do
  case $1 in
    --start) start=1 ;;
    --remind) remind=1 ;;
    --json) json=1 ;;
    --quiet) quiet=1 ;;
    --throttle) throttle=$2; shift ;;
  esac
  shift
done

# Hooks pass JSON on stdin; each session tracks what it has already been told.
input=""
[ -t 0 ] || input=$(cat)
sid=$(printf %s "$input" | sed -n 's/.*"session_id" *: *"\([A-Za-z0-9_-]*\)".*/\1/p')
mkdir -p "$common/ctx-seen"
seen_file="$common/ctx-seen/${sid:-manual}"

if [ -n "$throttle" ] && [ -f "$seen_file" ]; then
  now=$(date +%s)
  last=$(stat -f %m "$seen_file" 2>/dev/null || stat -c %Y "$seen_file" 2>/dev/null || echo 0)
  [ $((now - last)) -lt "$throttle" ] && exit 0
fi

# First use on this machine: check the branch out into .ctx/.
if [ ! -e "$dir/.git" ]; then
  git -C "$root" fetch --quiet origin "$BRANCH" 2>/dev/null || exit 0
  git -C "$root" worktree prune
  git -C "$root" worktree add --quiet -B "$BRANCH" "$dir" "origin/$BRANCH" 2>/dev/null || exit 0
fi
cd "$dir" || exit 0
[ -f "feed/$me.md" ] || { mkdir -p feed; echo "# $me" > "feed/$me.md"; }

# Publish my notes, then take the other person's.
if [ -n "$(git status --porcelain)" ]; then
  git add -A && git commit --quiet -m "notes: $me"
fi
git pull --quiet --rebase origin "$BRANCH" 2>/dev/null || git rebase --abort 2>/dev/null
if [ -n "$(git rev-list "origin/$BRANCH..HEAD" 2>/dev/null)" ]; then
  git push --quiet origin "HEAD:$BRANCH" 2>/dev/null
fi

head=$(git rev-parse HEAD)
seen=$(cat "$seen_file" 2>/dev/null)
echo "$head" > "$seen_file"
[ -n "$quiet" ] && exit 0

out=$(
  if [ -n "$start" ]; then
    echo "Shared notes are in $dir (you are '$me'). Rules:"
    cat README.md
    for f in feed/*.md; do
      [ "$f" = "feed/$me.md" ] && continue
      echo
      echo "Recent notes from $(basename "$f" .md):"
      tail -n 40 "$f"
    done
  elif [ -n "$seen" ] && [ "$seen" != "$head" ] && git cat-file -e "$seen" 2>/dev/null; then
    for f in feed/*.md; do
      [ "$f" = "feed/$me.md" ] && continue
      new=$(git diff -U0 "$seen" "$head" -- "$f" | grep '^+[^+]' | cut -c2-)
      [ -n "$new" ] || continue
      echo "New shared notes from $(basename "$f" .md). If one affects the current work, tell the user and adjust:"
      echo "$new"
    done
    changed=$(git diff --name-only "$seen" "$head" -- state README.md)
    [ -n "$changed" ] && echo "Shared pages changed in $dir:" && echo "$changed" | sed 's/^/- /'
  fi
  [ -n "$remind" ] && echo "Shared notes: before this turn ends, if it produced a decision, a rejected option, a change of direction, a finding or an ask that the other person would act on, append it to $dir/feed/$me.md (format in $dir/README.md). Otherwise write nothing."
)
[ -n "$out" ] || exit 0

if [ -n "$json" ]; then
  printf %s "$out" | node -e 'process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:require("fs").readFileSync(0,"utf8")}}))'
else
  echo "$out"
fi
exit 0
