#!/bin/bash
# Mechanical pass over the STAGED files only. Runs whichever scanners are installed, names the
# missing ones, and exits non-zero if any scanner reports a finding. Bash 3.2 safe (stock macOS).
set -u
cd "$(git rev-parse --show-toplevel)" || exit 2
fail=0
staged() { git diff --cached --name-only --diff-filter=ACMR -- "$@"; }
some() { [ -n "$(staged "$@")" ]; }
have() { command -v "$1" >/dev/null 2>&1 || { echo "skip: $1 not installed"; return 1; }; }
each() { staged "${@:2}" | tr '\n' '\0' | xargs -0 $1 || fail=1; }

echo "== gitleaks"
have gitleaks && { gitleaks git --pre-commit --staged --redact --no-banner -v || fail=1; }

CODE=('*.js' '*.cjs' '*.mjs' '*.ts' '*.tsx' '*.jsx' '*.py' '*.yml' '*.yaml' '*.sh' '*.json' '*.tf' '*Dockerfile*')
if some "${CODE[@]}" && have semgrep; then
  echo "== semgrep"
  each "semgrep scan --error --metrics=off --quiet --config p/secrets --config p/owasp-top-ten --config p/javascript --config p/typescript --config p/react --config p/nodejs --config p/python --config p/github-actions" "${CODE[@]}"
fi

WF=('.github/workflows/*.yml' '.github/workflows/*.yaml')
if some "${WF[@]}"; then
  echo "== workflows"
  have actionlint && each actionlint "${WF[@]}"
  have zizmor && each "zizmor --offline --min-severity medium" "${WF[@]}"
fi

some '*.sh' '*.bash' && have shellcheck && { echo "== shellcheck"; each "shellcheck -S warning" '*.sh' '*.bash'; }
some '*.py' && have bandit && { echo "== bandit"; each "bandit -q -ll" '*.py'; }

for lf in $(staged '*package-lock.json'); do
  echo "== npm audit $(dirname "$lf")"
  (cd "$(dirname "$lf")" && npm audit --omit=dev --audit-level=high) || fail=1
done

if [ $fail -eq 0 ]; then echo "scan: clean"; else echo "scan: FINDINGS above, fix before committing"; fi
exit $fail
