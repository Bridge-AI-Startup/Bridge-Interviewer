#!/bin/sh
# Syncs the shared notes branch (`ctx`) with GitHub and tells the AI what is
# new: the other person's notes, and notes from your own other chats.
# Run by hooks in .claude/settings.json; safe by hand.
# The notes live in .ctx/ (git-ignored). Rules are in .ctx/README.md.
#
#   --start       session start: print the rules, everyone's "now" page and
#                 the other person's recent notes
#   --remind      add a one-line reminder to write notes this turn
#   --throttle N  do nothing if this session synced under N seconds ago
#   --json        wrap output for a PostToolUse hook
#   --quiet       sync only, print nothing, and leave "seen" where it was so
#                 the next call still reports what arrived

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

# Hooks pass JSON on stdin. Each session tracks what it has been told (seen)
# and which commits hold notes it wrote itself (mine).
input=""
[ -t 0 ] || input=$(cat)
sid=$(printf %s "$input" | sed -n 's/.*"session_id" *: *"\([A-Za-z0-9_-]*\)".*/\1/p')
mkdir -p "$common/ctx-seen" "$common/ctx-mine"
seen_file="$common/ctx-seen/${sid:-manual}"
mine_file="$common/ctx-mine/${sid:-manual}"

# Did this session's tool call just write into .ctx/? Then the uncommitted
# notes are this session's own, and it should not be told about them again.
wrote=""
if printf %s "$input" | grep -Eq '"tool_name" *: *"(Edit|Write|MultiEdit|Bash)"' &&
  printf %s "$input" | grep -q '\.ctx/'; then
  wrote=1
fi

if [ -n "$throttle" ] && [ -z "$wrote" ] && [ -f "$seen_file" ]; then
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

# Publish my notes, then take everyone else's.
committed=""
if [ -n "$(git status --porcelain)" ]; then
  git add -A && git commit --quiet -m "notes: $me" && committed=1
fi
git pull --quiet --rebase origin "$BRANCH" 2>/dev/null || git rebase --abort 2>/dev/null
[ -n "$committed" ] && [ -n "$wrote" ] && git rev-parse HEAD >> "$mine_file"
if [ -n "$(git rev-list "origin/$BRANCH..HEAD" 2>/dev/null)" ]; then
  git push --quiet origin "HEAD:$BRANCH" 2>/dev/null
fi

[ -n "$quiet" ] && exit 0
head=$(git rev-parse HEAD)
seen=$(cat "$seen_file" 2>/dev/null)
echo "$head" > "$seen_file"

show_now() { # $1 = file, $2 = label
  [ -s "$1" ] || return 0
  echo
  echo "$2"
  cat "$1"
}

out=$(
  if [ -n "$start" ]; then
    echo "Shared notes are in $dir (you are '$me'). Rules:"
    cat README.md
    for f in now/*.md; do
      [ -e "$f" ] || continue
      show_now "$f" "Where $(basename "$f" .md) is now:"
    done
    for f in feed/*.md; do
      [ "$f" = "feed/$me.md" ] && continue
      echo
      echo "Latest notes from $(basename "$f" .md):"
      tail -n 15 "$f"
    done
  elif [ -n "$seen" ] && [ "$seen" != "$head" ] && git cat-file -e "$seen" 2>/dev/null; then
    # The other person.
    for f in feed/*.md; do
      [ "$f" = "feed/$me.md" ] && continue
      who=$(basename "$f" .md)
      new=$(git diff -U0 "$seen" "$head" -- "$f" | grep '^+[^+]' | cut -c2-)
      if [ -n "$new" ]; then
        echo "New shared notes from $who. If one affects the current work, tell the user and adjust:"
        echo "$new"
      fi
      git diff --quiet "$seen" "$head" -- "now/$who.md" || show_now "now/$who.md" "$who updated where they are now:"
    done
    # My own other chats: commits to my files that this session did not make.
    mine_new="" now_changed=""
    for c in $(git rev-list --reverse "$seen..$head" -- "feed/$me.md" "now/$me.md"); do
      grep -qx "$c" "$mine_file" 2>/dev/null && continue
      lines=$(git show -U0 --format= "$c" -- "feed/$me.md" | grep '^+[^+]' | cut -c2-)
      [ -n "$lines" ] && mine_new="$mine_new$lines
"
      git show --format= --name-only "$c" | grep -qx "now/$me.md" && now_changed=1
    done
    if [ -n "$mine_new" ]; then
      echo "Notes from another of $me's chats (same person, different session). Take them into account:"
      printf %s "$mine_new"
    fi
    [ -n "$now_changed" ] && show_now "now/$me.md" "Another of $me's chats updated where $me is now:"
    changed=$(git diff --name-only "$seen" "$head" -- state README.md)
    [ -n "$changed" ] && echo "Shared pages changed in $dir:" && echo "$changed" | sed 's/^/- /'
  fi
  [ -n "$remind" ] && echo "Shared notes: before this turn ends, if it produced a decision, a rejected option, a change of direction, a finding or an ask that the other person would act on, append it to $dir/feed/$me.md, and if what $me is working on, the next step, an open question or an open ask changed, rewrite $dir/now/$me.md (formats in $dir/README.md). Otherwise write nothing."
)
[ -n "$out" ] || exit 0

if [ -n "$json" ]; then
  printf %s "$out" | node -e 'process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:require("fs").readFileSync(0,"utf8")}}))'
else
  echo "$out"
fi
exit 0
