---
name: context-triage
description: Decide whether the user should run /clear or /compact (or nothing) to cut token cost. Use at every task boundary, whenever context passes ~50% of the window, right after an auto-compaction, or when the user asks "should I compact", "context is heavy", "save tokens".
---

# Context triage

Claude cannot run `/clear` or `/compact` itself. This skill decides which one the user should run
and prints the exact command. Output is one short block, never an essay.

## Step 1 — measure

Read the latest `<total_tokens>` / context reminder in the conversation. If unsure, ask the user to
run `/context` and paste the first line. Compute `used% = 100 - remaining/window`.

## Step 2 — decide (first match wins)

| Condition | Verdict | Why |
|---|---|---|
| used% < 50 and task still in flight | **NOTHING** | Compaction costs a summarization pass; not worth it yet. |
| Task delivered and verified, or user is switching topic | **CLEAR** | Summary of finished work is pure waste. Clear costs zero tokens. |
| used% ≥ 50 and >half of context is stale tool output (search results, file dumps, logs) from a finished sub-task | **CLEAR** with handoff | Save state first, then clear, then restore. Cheaper than carrying a summary of junk. |
| used% ≥ 50, mid-task, and the next step depends on decisions / file paths / failing output in context | **COMPACT** with focus | Keep only what the next step needs. |
| used% ≥ 85 regardless | **COMPACT now** | Auto-compact will fire anyway; a focused manual one produces a better summary. |

## Step 3 — print the command

**CLEAR, nothing pending:**
```
/clear
```

**CLEAR with handoff** (unfinished work exists):
```
/context-save
/clear
/context-restore
```
`context-save` / `context-restore` are the existing gstack skills in `~/.claude/skills/`; do not reinvent them.

**COMPACT with focus** — always pass instructions, never a bare `/compact`:
```
/compact keep: <files touched>, <decisions taken>, <next step>, <open errors>. drop: tool outputs, search results, file contents already edited.
```
Fill the placeholders from the conversation. Max two lines.

## Output format

```
Context: ~<used>% used · task: <done | in flight>
Verdict: CLEAR | COMPACT | NOTHING — <one-line reason>
<command block>
```

## Rules

- Never recommend `/compact` for finished work. Finished = `/clear`.
- Never recommend `/clear` mid-task without the `context-save` handoff.
- Never block or delay the user's own request to run triage; answer in one message.
- After an auto-compaction (SessionStart `compact` hook fires), run Step 2 immediately and tell the
  user whether the task is done, so the next compaction is a `/clear` instead.
