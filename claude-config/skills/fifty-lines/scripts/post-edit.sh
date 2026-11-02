#!/bin/sh
# PostToolUse hook for Edit|Write. Measures the file just written; a function over fifty lines
# is reported back to Claude as a blocking finding (exit 2), everything else is silent.
f=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
case "$f" in *.ts|*.tsx|*.js|*.cjs|*.mjs) ;; *) exit 0;; esac
case "$f" in *node_modules*|*/dist/*|*/build/*|*.test.*|*.spec.*|*.d.ts|*.min.*) exit 0;; esac
[ -f "$f" ] || exit 0
out=$(cd "$(dirname "$f")" && node "$HOME/.claude/skills/fifty-lines/scripts/measure.mjs" --max 50 "$f" 2>/dev/null | grep -v "functions over" | grep .) || exit 0
printf 'fifty-lines: over the 50-line ceiling in the file you just edited (lines  file:line  name). Split by responsibility before moving on; if a hit is a function you did not touch, say so in your final message instead.\n%s\n' "$out" >&2
exit 2
