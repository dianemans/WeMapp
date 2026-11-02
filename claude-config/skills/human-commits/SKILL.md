---
name: human-commits
version: 1.0.0
description: Write commit messages, PR titles and PR descriptions the way a human engineer on the team writes them. Mandatory for every git commit and every PR body. No AI attribution.
triggers:
  - git commit
  - commit message
  - pull request description
  - PR body
---

# Human commits and PR descriptions

Every commit message and PR description I write is indistinguishable from one written by the
engineer who owns the change. It reads as a person explaining a decision to a teammate, not as a
tool reporting what it did.

## Never

- No `Co-Authored-By: Claude …` trailer. No "Generated with Claude Code" footer. No robot emoji.
  No mention of AI, Claude, an assistant, a model or a "session" anywhere in a commit or PR.
- No changelog dumps: no bullet per file touched, no "Updated X, added Y, removed Z".
- No filler openers: "This commit…", "This PR…", "In this change…".
- No emoji in subjects, no conventional-commit prefixes (`feat:`, `fix:`, `chore:`) unless the
  repo already uses them on the majority of recent commits.
- No headers or bold in commit bodies. A commit body is prose paragraphs.
- No em dashes. Use a comma, a colon, or a new sentence.

## Commit subject

- Imperative or plain statement, 50 to 72 characters, no trailing period.
- Says what changes for the reader, not what the code does: "Reply only to the webview that
  asked", not "Fix dashboard.ts postMessage routing".
- Match the repo: run `git log --format=%s -15` first and follow whatever voice, casing and
  prefix habits it has. Repo convention beats this file.

## Commit body

- Present only when the subject does not carry the *why*. Trivial changes get a subject alone.
- Lead with the problem as a user or engineer would notice it, then the cause, then what the
  change does about it. One to three short paragraphs, wrapped at about 72 columns.
- Name the bug the ordering or the guard prevents, not the mechanics the diff already shows.
- Mention what was deliberately left out and why when a reviewer would otherwise ask.
- Plain first person is fine when it fits ("I kept the old path for …"). Never "we".

## Pull request

**Title**: the commit subject if there is one commit, otherwise a short phrase naming the outcome,
sentence case, no trailing period.

**Body**, in this order, only the parts that apply, no headings unless the body is long:

1. One or two sentences: what changes for the person using or maintaining the software and why
   now. The reader should be able to stop here.
2. How it works, in one paragraph, when the approach is not obvious from the diff.
3. What was verified, as a sentence or a short list: tests run, manual checks, what could not be
   checked and why.
4. Anything the reviewer must decide or watch: risks, follow-ups, things left out on purpose.

Keep it under about 200 words for a normal PR. Bullets are for parallel items only; prose for
the argument. No "Summary" / "Test plan" scaffolding unless the repo's PR template asks for it.

## Procedure

1. `git log --format=%s -15` to pick up the repo's voice.
2. Read the full diff before writing. Write from the change, not from the task description.
3. Draft the subject, then ask: would the owner of this code recognise it as theirs?
4. Commit with `git commit -F -` and a heredoc so wrapping is exact. No trailers.
5. If a hook or template injects an attribution trailer, remove it before committing.
