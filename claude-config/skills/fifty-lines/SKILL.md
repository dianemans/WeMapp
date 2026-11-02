---
name: fifty-lines
version: 2.0.0
description: Every function fifty lines or less, one responsibility per function and per module, comments only for the why. Applies to EVERY code change in every project, new code and edits alike, not only to refactor requests. Also the refactor procedure for "clean up", "split this file", "too long", "remove comments". Behaviour-preserving, measured by a script, gated by tests.
triggers:
  - any code edit
  - new function
  - refactor
  - clean up
  - code smell
  - too long
  - split by responsibility
  - remove comments
  - fifty lines
---

# Fifty lines

A function is read top to bottom in one screen. If it does not fit, the reader is holding state
the code should be holding for them. Every function is **fifty lines or less**, does one thing,
lives in a module that does one kind of thing, and carries no comment that says what the code
already says. Behaviour does not change when this skill touches existing code. Ever.

Pairs with ponytail: reuse before writing, delete before adding, stdlib before helper. A split that
needs a new abstraction to exist is the wrong split.

## Two modes

**Write mode: every code change, always on.** New code is born under the ceiling. Before writing
a function, name its one job; if the name needs "and", it is two functions. While editing an
existing function, leave it no longer than you found it; if your change pushes it past fifty,
extract the block you touched (or the one next to it) before you finish. The
`fifty-lines/post-edit.sh` hook measures every `.ts/.tsx/.js/.cjs/.mjs` file you edit and
reports what is over the ceiling; treat that report as a failing test, not as advice. The hook
parses with the `typescript` package found above the edited file; in a repo that has none it is
silent, and the ceiling holds by reading. A hit on a
function you did not touch is noted in the final message, not silently fixed inside an unrelated
change (that is a refactor commit of its own).

**Refactor mode: on request.** "Clean up", "split this file", "too long", "remove comments": take
a target and leave it with an empty over-ceiling list, following the procedure below.

## Measure

```bash
node ~/.claude/skills/fifty-lines/scripts/measure.mjs --max 50 --comments <dir|file>...
```

Lists every function over the ceiling (longest first, `file:line name`) and comment lines per
file. Run it before and after. A function's length is signature to closing brace, blank lines
included. Tests, goldens, generated files, `dist/` and `node_modules/` are not counted and not
touched. `scripts/strip-comments.mjs` deletes every non-directive comment from a target;
`scripts/move-components.mjs` moves files and rewrites their imports. Both are for refactor mode.

## The rules

**Length.** Fifty lines is the ceiling, not the target. A function that reads as one thought at
twelve lines is done. Never satisfy the rule by joining lines, deleting blank lines, or moving a
body into an inline arrow that the measure still counts.

**One responsibility.** Split by *what changes together*, never by line count. `runJobPart1` and
`runJobPart2` are worse than the original. The right cut is where the function switches from one
kind of work to another: parsing then validating then writing; fetching then rendering; deciding
then acting. After the split the parent reads as a table of contents and each child's name is
the line that used to be a comment above the block. The same applies one level up: a module
holds one concern, and pure decision logic (a filter, a table, a state rule) lives in its own
module so it can be tested without the framework, the network or the UI around it.

**Comments.** Write the fewest that survive this table:

| Delete | Keep |
|---|---|
| Restates the line below it (`// increment the counter`) | Names the bug the ordering or guard prevents |
| Section headers inside a function (`// --- validation ---`): extract the section instead | Records a constraint from outside the code: an API quirk, a platform bug, a spec clause |
| Describes what a function does when the name could: rename it | Says why the obvious alternative was rejected |
| Narrates history (`// used to be…`, `// moved from…`) | `ponytail:` markers naming a ceiling and its upgrade path |
| Commented-out code | A TODO that names a ticket or a concrete condition |
| A module header that lists the file's contents | A module header that states the design decision the file embodies |
| JSDoc that repeats the types the signature already declares | A one-line JSDoc on a public export whose contract the name cannot carry |

The test: cover the comment. If the reader loses nothing, delete it. If they lose the *why*,
keep it and make it one or two lines. Never delete a comment that names an invariant a test does
not already pin. New code follows the same table: no comment is the default, a why-comment is
the exception you can defend.

**Smells and their one fix.**

| Smell | Fix |
|---|---|
| Function over fifty lines | Extract by responsibility (above) |
| Parameter list over four | One options object, destructured in the signature |
| Boolean flag argument that forks the body | Two functions, or the caller passes the behaviour |
| Same five lines in two places | One helper next to the first caller; three places means it was already overdue |
| Nesting deeper than two | Guard clauses and early returns first; then extract the inner block |
| Dead code, unused export, unreachable branch | Delete. Version control remembers |
| A `switch` or `if` chain mapping a key to a value | A table (`const X = { … }`) and one lookup |
| Component that fetches, derives and renders several regions | A `useX` hook for the data, one sub-component per region, handlers that use no state hoisted to module level |
| Route registrar that declares twenty routes | One function per resource, called in order from the registrar |
| IPC or HTTP handler with a body | A named function the handler calls, so a loop or a test can call it too |
| Magic number the name would explain | Named constant. A number the name would not explain stays a number |
| Speculative generality: an option nobody passes, an interface with one implementation | Delete it |
| Mutable module state read from several functions | Pass it in; if that is not possible, one accessor that owns it |

## Procedure (refactor mode)

1. Measure the target. Pick the longest function first: it hides the most.
2. Read the **whole file** and every caller of what you are about to move. Understand the flow
   before cutting. A split in the wrong place is a second bug.
3. Refactor top-down. Extract, name from the comment or the block's intent, delete the comment.
   Keep the extracted function next to its only caller, below it. Move it to its own module only
   when a second file needs it or when the file's responsibilities have visibly diverged; then the
   new module's name is its responsibility (`trigger-lease.cjs`, not `utils.cjs`).
4. Preserve the surface: exported names, IPC channel names, CLI flags, log and error strings,
   JSON shapes, HTTP routes, CSS class names. Files that another package mirrors byte for byte
   stay identical to their twin, or are changed together.
5. Run the package's tests and typecheck after every file. Red means revert that file's change,
   not patch forward.
6. Commit per file or per coherent unit, message in the repo's voice, the *why* in the body when a
   reviewer would ask. Never mix a behaviour change into a refactor commit; if you find a bug,
   note it and leave it.
7. Measure again. Report per target: functions split, comment lines removed, tests run and their
   result, anything left over the ceiling and why.

## Never

- Change behaviour in a refactor. A refactor that "also fixes" something is two commits, and the
  fix is not this skill's job.
- Remove validation at a trust boundary, error handling that prevents data loss, security checks,
  accessibility attributes, or logging that an operator depends on.
- Edit tests beyond updating an import path for a moved symbol. Tests are the gate, not the
  target.
- Reformat lines you did not otherwise touch. The diff is the review.
- Leave a function over fifty lines without a `ponytail:` comment saying why it stays and what
  would let it shrink. A React component whose JSX is one region can be the exception; a
  function with three phases is not.
- Widen a change's scope to fix a long function you did not need to touch. Name it in the final
  message and leave it.

## Report

Write mode: one line in the final message only when something is over the ceiling, either fixed
or left with its reason. Refactor mode: one line per file, then the totals:

```
electron/updates.cjs: 0 split, 9 comment lines removed, node --test green
electron/main.cjs: 14 split (runFeature, createFeatureRecord, …), 61 comment lines removed, npm test green
left: src/components/Settings.tsx Settings (118 lines, one form, ponytail comment added)
```
