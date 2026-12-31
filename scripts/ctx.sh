#!/bin/sh
# Syncs the shared notes branch (`ctx`) with GitHub and tells the AI what is
# new: the other person's notes, and notes from your own other chats.
# Run by Claude Code hooks (.claude/settings.json) and by git hooks for every
# other tool (.githooks/, turned on by `npm install`); safe by hand.
# The notes live in .ctx/ (git-ignored). Rules are in .ctx/README.md.
#
#   --start       session start: print the decision and task lists, the rules,
#                 everyone's "now" page and the other person's recent notes
#   --only PART   with --start, print only "lists" or "notes". Claude Code cuts
#                 a hook's output at 10,000 characters, so each gets its own hook
#   --remind      add a one-line reminder to write notes this turn
#   --throttle N  do nothing if this session synced under N seconds ago
#   --json        wrap output for a PostToolUse hook
#   --quiet       sync only, print nothing, and leave "seen" where it was so
#                 the next call still reports what arrived. Does nothing on a
#                 machine that has no .ctx/ yet

BRANCH=ctx
MAX_DECISIONS=50 # lines in state/decisions/index.md
MAX_OUTPUT=9500  # characters, to stay under Claude Code's cut-off
MAX_NOW_LINES=40 # now/<name>.md: several chats share it, so it is checked here
MAX_NOW_CHARS=3500

# Git sets GIT_DIR and friends for its hooks. They would point every command
# below at the code repo instead of .ctx/.
unset $(git rev-parse --local-env-vars 2>/dev/null)
export GIT_TERMINAL_PROMPT=0

common=$(cd "$(dirname "$0")" && git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
root=$(dirname "$common")
dir="$root/.ctx"
me=$(git -C "$root" config ctx.name || git -C "$root" config user.name | awk '{print tolower($1)}')
[ -n "$me" ] || exit 0

start="" remind="" throttle="" json="" quiet="" only=""
while [ $# -gt 0 ]; do
  case $1 in
    --start) start=1 ;;
    --remind) remind=1 ;;
    --json) json=1 ;;
    --quiet) quiet=1 ;;
    --only) only=$2; shift ;;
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
  printf %s "$input" | grep -q '\.ctx'; then
  wrote=1
fi

if [ -n "$throttle" ] && [ -z "$wrote" ] && [ -f "$seen_file" ]; then
  now=$(date +%s)
  last=$(stat -f %m "$seen_file" 2>/dev/null || stat -c %Y "$seen_file" 2>/dev/null || echo 0)
  [ $((now - last)) -lt "$throttle" ] && exit 0
fi

[ -n "$quiet" ] && [ ! -e "$dir/.git" ] && exit 0

# Several hooks can fire at once, so only one sync runs at a time. A lock older
# than a minute or two was left by a sync that died.
lock="$common/ctx-lock"
[ -n "$(find "$lock" -maxdepth 0 -mmin +1 2>/dev/null)" ] && rmdir "$lock" 2>/dev/null
tries=0 locked=1 problem=""
until mkdir "$lock" 2>/dev/null; do
  tries=$((tries + 1))
  [ "$tries" -gt 10 ] && locked="" && problem="another sync is stuck, so these notes may be out of date" && break
  sleep 1
done
[ -n "$locked" ] && trap 'rmdir "$lock" 2>/dev/null' EXIT
trap 'exit 0' HUP INT TERM

fetch() {
  git -C "$root" fetch --quiet origin "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH" 2>/dev/null
}

# First use on this machine: check the branch out into .ctx/.
if [ ! -e "$dir/.git" ]; then
  fetch && git -C "$root" worktree prune &&
    git -C "$root" worktree add --quiet -B "$BRANCH" "$dir" "origin/$BRANCH" 2>/dev/null || {
    echo "Shared notes: could not download them into .ctx/. Tell the user."
    exit 0
  }
fi
cd "$dir" || exit 0
[ -f "feed/$me.md" ] || { mkdir -p feed; echo "# $me" > "feed/$me.md"; }

# Take everyone else's notes, putting mine on top.
take() {
  if ! fetch; then
    problem="could not reach GitHub, so new notes may be missing and yours are not shared yet"
  elif ! git rebase --quiet "origin/$BRANCH" >/dev/null 2>&1; then
    git rebase --abort 2>/dev/null
    # Another chat wrote a note during this sync. The next sync takes both.
    [ -n "$(git status --porcelain)" ] && return 1
    problem="your notes conflict with GitHub's and are not shared. Fix it in $dir with: git rebase origin/$BRANCH"
  else
    problem=""
    return 0
  fi
  return 1
}

unpushed() { [ -n "$(git rev-list "origin/$BRANCH..HEAD" 2>/dev/null)" ]; }

# Publish my notes, then take everyone else's.
publish() {
  committed=""
  if [ -n "$(git status --porcelain)" ]; then
    git add -A && git commit --quiet -m "notes: $me" && committed=1
  fi
  if take; then
    # Create the shared lists if the notes branch lacks them. Read from main, so
    # an unmerged branch can't change the notes.
    git ls-tree -r --name-only origin/main:scripts/ctx-seed 2>/dev/null | while read -r f; do
      [ -e "$f" ] && continue
      mkdir -p "$(dirname "$f")"
      git show "origin/main:scripts/ctx-seed/$f" > "$f" && git add "$f"
    done
    git diff --cached --quiet || git commit --quiet -m "notes: add the shared lists"
    # The other person may push between our pull and push, so try twice.
    if unpushed && ! git push --quiet origin "HEAD:$BRANCH" 2>/dev/null; then
      take && ! git push --quiet origin "HEAD:$BRANCH" 2>/dev/null &&
        problem="GitHub refused your notes, so they are not shared. Check that you can push to $BRANCH"
    fi
  fi
  [ -n "$committed" ] && [ -n "$wrote" ] && git rev-parse HEAD >> "$mine_file"
}

if [ -d "$(git rev-parse --git-path rebase-merge)" ]; then
  # Committing now would publish half-fixed conflicts.
  problem="a rebase is unfinished in $dir, so syncing is paused. Finish it, or run: git rebase --abort"
elif [ -n "$locked" ]; then
  publish
  rmdir "$lock" 2>/dev/null
  trap - EXIT
fi
[ -n "$problem" ] && problem="Shared notes problem: $problem. Tell the user."

[ -n "$quiet" ] && [ -n "$problem" ] && echo "$problem" >&2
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

# Nothing else keeps a now page true: the daily run skips it, and each of a
# person's chats only knows its own part. So say when it is too long, or older
# than that person's newest note.
check_now() {
  page="now/$me.md"
  [ -s "$page" ] || return 0
  lines=$(wc -l < "$page" | tr -d ' ')
  chars=$(wc -c < "$page" | tr -d ' ')
  if [ "$lines" -gt "$MAX_NOW_LINES" ] || [ "$chars" -gt "$MAX_NOW_CHARS" ]; then
    echo "Now page too long: $dir/$page has $lines lines and $chars characters (limits: $MAX_NOW_LINES and $MAX_NOW_CHARS). This turn, shorten this chat's section and drop anything finished or replaced."
  fi
  dated=$(sed -n 's/^Updated: *\([0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]\).*/\1/p' "$page" | head -n 1)
  newest=$(grep -oE '^[0-9]{4}-[0-9]{2}-[0-9]{2}' "feed/$me.md" 2>/dev/null | tail -n 1)
  if [ -z "$dated" ]; then
    echo "Now page has no \"Updated: YYYY-MM-DD\" line: $dir/$page. Add one this turn."
  elif [ -n "$newest" ] && [ "$dated" != "$newest" ] &&
    [ "$(printf '%s\n%s\n' "$dated" "$newest" | sort | head -n 1)" = "$dated" ]; then
    echo "Now page out of date: $dir/$page says $dated and $me's newest note is from $newest. This turn, bring this chat's section, the asks and the code line in step with the feed, then set the date."
  fi
}

# The progress log is only as good as its last line. Say when this person has
# commits on main from a recent day and no line of theirs under that day.
check_progress() {
  [ -f progress.md ] || return 0
  author=$(git -C "$root" config user.name)
  [ -n "$author" ] || return 0
  missing=""
  for d in $(git -C "$root" log main --since="3 days ago" --author="$author" --no-merges --date=short --pretty=%ad 2>/dev/null | sort -u); do
    awk -v d="$d" '/^## /{on=($2==d)} on' progress.md | grep -qi "^- \*\*$me:" || missing="$missing $d"
  done
  [ -n "$missing" ] && echo "Progress log is missing $me's lines for:$missing. This turn, add what $me finished on those days to $dir/progress.md (from the commits on main and $dir/feed/$me.md), by the rules at its top."
  return 0
}

show_lists() {
  index=state/decisions/index.md
  if [ -f "$index" ]; then
    echo "Decisions already made ($dir/$index):"
    cat "$index"
    # Count decisions, which sit under the "##" headings, not the rules on top.
    count=$(sed -n '/^## /,$p' "$index" | grep -c '^- ')
    [ "$count" -gt "$MAX_DECISIONS" ] &&
      echo && echo "The decision list has $count lines and the limit is $MAX_DECISIONS. Before other work, shorten it as its own rules say."
  fi
  [ -f state/tasks.md ] && echo && echo "Task list ($dir/state/tasks.md):" && cat state/tasks.md
}

show_notes() {
  notes=$(
    echo "Shared notes are in $dir (you are '$me'). Rules:"
    cat README.md
    for f in now/*.md; do
      [ -e "$f" ] || continue
      show_now "$f" "Where $(basename "$f" .md) is now:"
    done
  )
  printf '%s\n' "$notes"
  check_now
  check_progress
  # Recent notes get whatever room is left, newest kept.
  room=$((MAX_OUTPUT - $(printf %s "$notes" | wc -c)))
  for f in feed/*.md; do
    [ "$f" = "feed/$me.md" ] && continue
    recent=$(tail -n 15 "$f")
    while [ "$(printf %s "$recent" | wc -c)" -gt "$room" ] && [ -n "$recent" ]; do
      recent=$(printf '%s\n' "$recent" | sed 1d)
    done
    echo
    echo "Latest notes from $(basename "$f" .md) (all of them: $dir/$f):"
    [ -n "$recent" ] && printf '%s\n' "$recent"
    room=$((room - $(printf %s "$recent" | wc -c) - 150))
  done
}

out=$(
  [ -n "$problem" ] && [ -z "$json" ] && echo "$problem"
  if [ -n "$start" ]; then
    [ "$only" = notes ] || show_lists
    [ -n "$only" ] || echo
    [ "$only" = lists ] || show_notes
  elif [ -n "$seen" ] && [ "$seen" != "$head" ] && git cat-file -e "$seen" 2>/dev/null; then
    # The other person.
    for f in feed/*.md; do
      [ "$f" = "feed/$me.md" ] && continue
      who=$(basename "$f" .md)
      new=$(git diff -U0 "$seen" "$head" -- "$f" | grep '^+[^+]' | cut -c2-)
      if [ -n "$new" ]; then
        echo "New shared notes from $who. If one affects the current work, tell the user and adjust. If one answers an open ask on $dir/now/$me.md, delete that ask now, whatever this chat is about:"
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
  [ -n "$remind" ] && echo "Shared notes: before this turn ends, if it produced a decision, a rejected option, a change of direction, a finding or an ask that the other person would act on, append it to $dir/feed/$me.md, and if what $me is working on, the next step, an open question or an open ask changed, rewrite this chat's section of $dir/now/$me.md and its Updated date, leaving other chats' sections as they are (formats in $dir/README.md). If it was a big decision, also update $dir/state/decisions/index.md, and if a task started, got blocked or finished, $dir/state/tasks.md. If this turn finished something (shipped, live, posted, fixed for users, a document someone can open, or a task done), add one plain line for it under today's date in $dir/progress.md, as its top says. Required: if this turn made or changed an artifact or visualization for this project, save its source in $dir/docs/ and list it in $dir/docs/index.md. Otherwise write nothing."
  [ -n "$remind" ] && check_now
)
[ -n "$out" ] || exit 0

if [ -n "$json" ]; then
  printf %s "$out" | node -e 'process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:require("fs").readFileSync(0,"utf8")}}))'
else
  printf '%s\n' "$out"
fi
exit 0
