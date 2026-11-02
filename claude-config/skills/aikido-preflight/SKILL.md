---
name: aikido-preflight
version: 1.0.0
description: Run before every git push. Finds what Aikido's PR checks would comment on (path traversal on file reads and writes, unsafe XML parsing, secrets, vulnerable dependencies) and fixes or scopes it first, so the PR gets no bot comments and no email storm.
triggers:
  - git push
  - before pushing
  - aikido
  - security scan
---

# Aikido preflight

Aikido comments on every finding in a PR, and GitHub mails each one. Most are cheap to avoid
before the push. Run this on the diff about to be pushed, every time, in every repository.

## 1. Scanner pass (mechanical)

`semgrep` is installed (`brew install semgrep` if not). Scan only what changed:

```bash
git diff --name-only --diff-filter=ACMR origin/main...HEAD \
  | grep -E '\.(js|cjs|mjs|ts|tsx|py|go|java|rb|php|cs|yml|yaml|tf|json)$' \
  | xargs -r semgrep scan --metrics=off --quiet --error \
      --config p/secrets --config p/javascript --config p/typescript --config p/python --config p/owasp-top-ten
```

Anything it prints is fixed before the push. Then `npm audit --omit=dev --audit-level=high` in
every touched Node package (CI runs the same). Semgrep's public rules reproduce only part of
Aikido's SAST set, so step 2 is not optional.

## 2. Aikido's own patterns (read the diff for these)

Aikido runs its own rules; these are the ones it flags on this kind of code, in order of noise:

- **File inclusion / path traversal**: any `fs.readFileSync`, `fs.existsSync`, `fs.copyFileSync`,
  `open()`, `Path.write_text`, `Path.read_text` whose path is built from a variable, a CLI
  argument or a directory listing. Fix, not comment: resolve and confine to the root it belongs
  to before the call (`security.confinedPath(root, candidate)` in nxDev; in Python
  `p = p.resolve(); p.relative_to(root.resolve())`). A path built only from constants is fine.
- **XML parsing**: `xml.etree.ElementTree.parse` / `fromstring`, `minidom`, `lxml` on any input.
  Use `defusedxml` when a dependency is allowed; otherwise a parser with entities disabled, and
  `// nosec` / `# nosec` with a one-line reason when the input is a file the program wrote itself.
- **Command execution**: `child_process` / `subprocess` with `shell: true` or a string command
  built from input. Use the array form and a fixed binary.
- **Secrets**: anything that looks like a token, key, password, connection string, or a
  `.env` file in the diff. Never commit; rotate if it was ever committed.
- **Dangerous defaults**: `0.0.0.0` binds, `verify=False`, `rejectUnauthorized: false`,
  `eval`, `innerHTML` from data, `Math.random` for anything security-related, `chmod 777`.
- **Dependencies**: a new or bumped package with a known CVE. `npm audit` / `pip-audit` first.

## 3. Vendored or generated code

Code copied from elsewhere and never edited here (a client's tooling, a build output, a
generated bundle) is excluded from Aikido at the repo root, not fixed line by line:

```yaml
# .aikido  (repo root; paths match by simple string inclusion)
exclude:
  paths:
    - path/to/vendored/dir
```

Say in the file why each path is excluded. Findings on that code belong upstream.

## 4. Suppressions

A finding that is a true false positive on OUR code gets `// nosec` (`# nosec` in Python) on
that line, with the reason in the same comment. Never suppress a real sink on user input.
Never reply `@AikidoSec ignore` on the PR to make a comment go away: the next PR re-flags it.

## 5. Only then push

Order: scanner clean, diff read against the pattern list, `.aikido` covers vendored paths,
tests pass, push. If a push happens anyway with findings, fix them in the next commit on the
same branch rather than in the PR conversation.
