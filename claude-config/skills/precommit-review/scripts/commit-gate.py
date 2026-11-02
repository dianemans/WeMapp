#!/usr/bin/env python3
"""PreToolUse gate: a `git commit` from Claude goes through only after precommit-review has
stamped the exact staged tree. `--stamp` (run by the skill once the review is clean) writes the
stamp. Keyed on `git write-tree`, so restaging anything after the review asks for a new one."""
import json, os, re, shlex, subprocess, sys

STAMPS = os.path.expanduser("~/.claude/state/precommit-review")
COMMIT = re.compile(r"(?:^|[;&|(]\s*|\s)git((?:\s+-[cC]\s+(?:\"[^\"]*\"|'[^']*'|\S+)|\s+--?[\w-]+(?:=\S+)?)*)\s+commit\b(.*)", re.S)
CD = re.compile(r"\bcd\s+(?:\"([^\"]+)\"|'([^']+)'|([^\s;&|]+))")
GIT_C = re.compile(r"\s-C\s+(?:\"([^\"]+)\"|'([^']+)'|(\S+))")


def tree(repo):
    r = subprocess.run(["git", "-C", repo, "write-tree"], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def repo_for(command, cwd, match):
    before = command[: match.start()]
    cds = [next(g for g in m.groups() if g) for m in CD.finditer(before)]
    base = os.path.expanduser(cds[-1]) if cds else cwd
    base = base if os.path.isabs(base) else os.path.join(cwd, base)
    gc = GIT_C.search(match.group(1) or "")
    if gc:
        p = os.path.expanduser(next(g for g in gc.groups() if g))
        base = p if os.path.isabs(p) else os.path.join(base, p)
    return base


def commits_all(args):
    try:
        toks = shlex.split(re.split(r"[;&|]", args)[0])
    except ValueError:
        toks = args.split()
    skip = False
    for tok in toks:
        if skip:
            skip = False
        elif tok == "--all":
            return True
        elif tok.startswith("-") and not tok.startswith("--"):
            for i, ch in enumerate(tok[1:]):
                if ch == "a":
                    return True
                if ch in "mFCcS":  # these take a value: the rest of the token, or the next one
                    skip = i == len(tok) - 2
                    break
    return False


def deny(reason):
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse",
          "permissionDecision": "deny", "permissionDecisionReason": reason}}))
    sys.exit(0)


def gate():
    data = json.load(sys.stdin)
    command = (data.get("tool_input") or {}).get("command") or ""
    m = COMMIT.search(command)
    if not m:
        return
    if commits_all(m.group(2) or ""):
        deny("precommit-review: stage files explicitly (`git add <paths>`) instead of `git commit -a`, so the reviewed tree is the committed tree.")
    repo = repo_for(command, data.get("cwd") or os.getcwd(), m)
    t = tree(repo)
    if t is None:
        return  # not a repo or index unreadable: let git report it
    if not os.path.exists(os.path.join(STAMPS, t)):
        deny("precommit-review: run the `precommit-review` skill on the staged diff before committing. "
             "When it is clean it stamps this staged tree with `python3 ~/.claude/skills/precommit-review/scripts/commit-gate.py --stamp`.")


def stamp():
    t = tree(os.getcwd())
    if not t:
        sys.exit("not a git repository")
    os.makedirs(STAMPS, exist_ok=True)
    open(os.path.join(STAMPS, t), "w").close()
    print(f"precommit-review: staged tree {t[:12]} stamped")


if __name__ == "__main__":
    stamp() if sys.argv[1:] == ["--stamp"] else gate()
