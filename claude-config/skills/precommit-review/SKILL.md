---
name: precommit-review
description: Review the staged diff for security risks (XSS, injection, path traversal, authz/IDOR, secrets, SSRF, Electron/webview, CI, LLM-agent risks) and code smells before EVERY git commit, in every project. A PreToolUse hook blocks `git commit` until this skill has stamped the staged tree. Use whenever you are about to commit, or when asked to review code for smells or security.
---

# Pre-commit review

Runs on the **staged** diff, before every commit, in every repository. A PreToolUse hook
(`scripts/commit-gate.py`) refuses `git commit` until this review has stamped the exact staged
tree, so restaging anything after the review means reviewing again. Stage explicitly
(`git add <paths>`); `git commit -a` is refused because the reviewed tree would not be the
committed one.

Sources the checklist is drawn from: OWASP Top 10:2025, OWASP ASVS 5.0, CWE Top 25 (2025), OWASP
Top 10 for LLM Applications 2025, the Electron security checklist, OWASP Cheat Sheets (XSS, query
parameterization, OS command injection, SSRF, redirects, prototype pollution, deserialization,
Node.js, logging, CI/CD, LLM prompt injection), GitHub Actions hardening, refactoring.guru smells,
and the Sonar JS rule set.

## Procedure

1. `git add` exactly the files for this commit. Then `git diff --cached --stat` and read the
   **full** staged diff (`git diff --cached`). Don't review from memory of what you meant to write.
2. Mechanical pass: `bash ~/.claude/skills/precommit-review/scripts/scan.sh`. It runs gitleaks,
   semgrep, actionlint, zizmor, shellcheck, bandit and npm audit, but only on staged files, and
   only the scanners that are installed; it names the ones it skipped. Any finding is fixed, not
   suppressed, unless it is a proven false positive on our own code (then `// nosec: <reason>` on
   the line).
3. Read the diff against **section A** (security) and **section B** (smells). Only added or changed
   lines are in scope; a problem in untouched code is named in the final message, not fixed in
   this commit.
4. Run the tests of every package the diff touches.
5. Fix every security finding. Fix every smell the change introduced. A smell that is deliberate
   gets a one-line why (`// ponytail: …`).
6. Restage, then, from the repository root, stamp it:
   `python3 ~/.claude/skills/precommit-review/scripts/commit-gate.py --stamp`
   as its **own** command. The hook checks before the command runs, so `--stamp && git commit` in
   one command is refused.
7. Commit (the `human-commits` skill still governs the message). Report the review in one line:
   `precommit-review: scan clean, N checks read, fixed: …` (or "nothing to fix").

## A. Security checks (on added or changed lines)

**Injection**
1. **DOM XSS:** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `srcdoc`, `.html(`.
   Use `textContent` or build DOM nodes; if HTML is truly needed, run it through DOMPurify.
2. **React XSS:** `dangerouslySetInnerHTML`; `href={…}` or `src={…}` from data, which allows
   `javascript:` URLs. Sanitize, and allow only `http:`, `https:` and `mailto:` via `new URL(x).protocol`.
3. **Reflected text served as HTML:** a response body that interpolates a query param, an error
   message or an IdP `error_description` (`reply.send(\`…${req.…}\`)`, `res.end(str)`, Lambda@Edge
   `body:`) and has no explicit `Content-Type`. Browsers sniff it as HTML and run its script. Set the
   `Content-Type` (JSON by default), HTML-escape `& < > " '`, add `X-Content-Type-Options: nosniff`
   and a restrictive CSP. Show the client generic errors and log the details.
4. **SQL:** `` `SELECT … ${x}` ``, string `+` inside `query(`, `ORDER BY ${…}`, `IN (${ids.join…})`.
   Use `$1` params and `= ANY($1)`. Identifiers come from an allowlist map, never from input.
5. **OS command:** `exec`/`execSync`, `spawn(…, {shell: true})`, template strings in `child_process`,
   bash `eval`, unquoted `$VAR`, `sh -c "$x"`, Python `shell=True`. Use `execFile` or `spawn(cmd, [args])`
   without a shell. Put `--` before user args (git especially), and validate refs and branch names.
6. **Path traversal / zip-slip:** `path.join(base, input)`, `fs.*` on a path from IPC, HTTP, a CLI
   argument, an LLM, a directory listing or an archive entry, `sendFile`. Resolve the path, then
   confine it to the root (`p.startsWith(root + path.sep)`). Use `realpath` against symlinks.
7. **Code / template injection:** `eval`, `new Function`, `vm.run*` (vm is not a sandbox),
   string `setTimeout`, `require(variable)`, unescaped template output (`<%-`, `{{{`, `| safe`).
   Remove it, or dispatch through an allowlist table.

**AuthN / AuthZ**
8. **Missing server-side check:** a new route or handler with no auth hook or preHandler, or a
   check that exists only in the UI or desktop. The server gate is the one that counts.
9. **IDOR:** `WHERE id = $1` with no tenant or owner predicate (`AND team_id = $2`). Scope every
   query by the caller; "not found" and "not yours" are the same 404.
10. **Mass assignment:** `{...req.body}` into an insert, or SET columns built from `Object.keys(body)`.
    Use an explicit allowlist and a schema with `additionalProperties: false`.
11. **Tokens and sessions:** `jwt.decode` used as verification; no pinned `algorithms`, `iss` or
    `aud`; `==` on secrets (use `crypto.timingSafeEqual`); no expiry.
12. **CSRF / OAuth:** a GET that changes state; cookie auth without `SameSite`, `HttpOnly` or
    `Secure`; OAuth with no `state` or PKCE.

**Secrets and crypto**
13. **Secrets in the diff:** `AKIA`, `ghp_`, `sk-`, `-----BEGIN`, `password=`, a `.env` file, a
    token in a URL. Remove it, and rotate it if it was ever committed.
14. **Weak crypto:** `Math.random` for anything security-related; md5 or sha1 for passwords;
    `createCipher`; fixed IVs; ECB. Use `crypto.randomBytes`/`randomUUID`, scrypt or argon2,
    and AES-GCM with a random IV.
15. **Over-broad reads:** `select *` on a table that holds secrets, or whole DB rows returned to a
    client. Name the columns, and use a response schema.

**SSRF and redirects**
16. **SSRF:** `fetch`, `axios`, `got` or `http.get` on a URL that came from a user, a webhook, a
    repo or an LLM. Allowlist the scheme and host, reject private and link-local addresses after
    resolution (`169.254.169.254`, `10/8`, `::1`), re-check after redirects, and set a timeout.
17. **Open redirect:** `redirect(req.query.next)`, `location.href = params.get(…)`, `returnTo`.
    Accept only paths that start with a single `/` (not `//` or `/\`), or check against an allowlist.

**Parsing**
18. **Prototype pollution:** a recursive merge or `obj[key] =` with external keys, or `_.merge` on
    input. Reject `__proto__`, `constructor` and `prototype`, or use `Map` / `Object.create(null)`.
19. **Unsafe deserialization:** `node-serialize`, js-yaml `load` before v4, Python `yaml.load`
    or `pickle`, an XML parser with entities enabled. Use `JSON.parse` with a schema, `safe_load`,
    or defusedxml.
20. **ReDoS:** a nested quantifier (`(a+)+`, `(.*)*`) on input, or `new RegExp(userText)`. Rewrite
    the pattern so it runs in linear time, cap the input length, and escape user text.

**Electron and webviews**
21. **Window settings:** `nodeIntegration: true`, `contextIsolation: false`, `sandbox: false`,
    `webSecurity: false`, `allowRunningInsecureContent`, `<webview allowpopups>`. Navigation and
    `window.open` must be denied by handlers.
22. **Preload and IPC:** exposing `ipcRenderer`, or a generic `invoke(channel, …)` passthrough;
    an `ipcMain.handle` that doesn't check the sender or validate its arguments. Expose one narrow
    function per action and validate in main.
23. **`shell.openExternal` and file loads:** a URL from untrusted content. Allow only `https:`
    (plus `mailto:`) after `new URL()`. Avoid `file://` loads of untrusted content.
24. **VS Code webviews:** no CSP; scripts enabled without a nonce; `localResourceRoots` missing or
    too broad; trusting `onDidReceiveMessage` fields. Validate every message.

**Transport and headers**
25. **CORS:** `origin: true`, or `*` together with credentials, or echoing `Origin` back. Also
    cookies without their flags, and a CSP with `unsafe-inline` or `unsafe-eval`. Use an explicit
    allowlist.

**Supply chain and CI**
26. **Dependencies:** a new dependency (check for typosquats, install scripts and maintenance
    status); a lockfile entry pointing at a non-registry or `http:` URL; `curl | sh`; an image
    pinned to `:latest`. Justify every new dependency, run `npm ci`, and pin by digest.
27. **GitHub Actions:** `${{ github.event.* }}`, `head_ref` or `inputs.*` inside `run:` (pass them
    through `env:` and quote them); `pull_request_target` or `workflow_run` together with a
    checkout of the PR head; actions not pinned to a SHA; no `permissions:` block.

**LLM / agent**
28. **Prompt injection and output handling:** untrusted text (issues, PR bodies, web pages, repo
    files) going into a prompt that has tools or secrets; model output reaching `exec`, SQL, paths,
    `innerHTML`, URLs or git args. Model output is untrusted input, and rules 1-7 apply to it.
29. **Excessive agency:** broad tools, a shell, writes outside the worktree, a long-lived token in
    the agent env, auto-push or auto-merge without a gate, no turn, token, cost or time cap. Give
    least privilege, scoped short-lived tokens, caps, and human approval for irreversible steps.

**Errors, logs, limits, races**
30. Each of these is a finding:
    - Logging headers, bodies, tokens or env.
    - Newlines from input in log lines.
    - Stack traces sent to clients.
    - A `catch` around auth that fails open.
    - No body limit, pagination cap or outbound timeout.
    - Unbounded `Promise.all` over input.
    - Check-then-act races: SELECT then INSERT, `existsSync` then write, an in-memory "claimed" set.

    Fail closed, redact, cap, and arbitrate in the database (unique constraint plus
    `ON CONFLICT`, `FOR UPDATE SKIP LOCKED`, `fs.open(…, 'wx')`).

## B. Code smells (introduced by this diff)

| Smell | Look for | Do |
|---|---|---|
| Long function | > 50 lines, cognitive complexity > 15 | Extract by step (`fifty-lines` skill) |
| Duplicated code | A block pasted in the diff, or one that re-implements a helper that already exists | Reuse or extract |
| Dead code | Unused vars or exports, commented-out code, unreachable branches | Delete it |
| Magic values | Bare `3600000`, `'admin'` in logic | A named constant |
| Swallowed errors | `catch {}`, `.catch(() => {})`, `except: pass`, logging and carrying on in a path that matters | Handle the error, rethrow with `{ cause }`, or comment why it is safe |
| Floating promises | A missing `await`, `async` inside `forEach`, an unhandled `.then` | `await`, `for…of`, or `void p.catch(…)` |
| Unbounded concurrency | `Promise.all(items.map(…))` over input-sized lists | A bounded pool or chunks |
| Leaked resources | `setInterval`, listeners or watchers that are never cleared; a pg client released outside `finally` | Dispose and clean up |
| God module | A file over 400 lines grown further, or one concern smeared across modules | Split by responsibility |
| Feature envy | A function that mostly reads another module's data | Move it there |
| Primitive obsession | Raw strings (ids, URLs, keys) re-parsed everywhere | Parse once at the boundary |
| Deep nesting | More than 3 levels | Guard clauses |
| Boolean flag params | `fn(x, true, false)` | Two functions, or an options object |
| Comments restating code | `// increment i`, JSDoc that repeats the signature | Delete it, keep the why |
| Inconsistent error contract | One module mixing throw, `null` and `{error}`; the same failure returned with different status codes | One contract per layer (in nxDev: DEFINITE 4xx vs AMBIGUOUS 5xx) |

Also flag long parameter lists (more than 4), `any` or `as` casts at a trust boundary, and
shotgun surgery (one concept forcing edits in many files).

## Never

- Never stamp a tree you haven't read, and never stamp it with findings still open.
- Never bypass the gate by committing through another tool or with `--no-verify` tricks. If the
  gate itself is wrong, say so to the user.
- Never "fix" a finding by deleting the test that exposed it.
