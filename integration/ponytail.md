# ponytail.md — ponytail (Over-Build Governor)

**What it is:** an agent skill/plugin that makes the agent stop at the simplest rung before writing code: *does it need to exist? is it already in this codebase (reuse)? does the standard library do it?* Shortcuts it takes are marked in code with a `ponytail:` comment naming the upgrade path. The repository is `DietrichGebert/ponytail` (several forks and look-alikes exist; use that one and check the URL you install from).

**Why it fits HERCULES:** our rule is *extend the demo, never remake it*, and the deadline is two days. Ponytail's reuse-first, YAGNI behaviour pushes in that direction and keeps builders from adding scope. Its "deferred shortcut" markers feed the hackathon-day backlog.

## 1. Install
```text
# Claude Code
/plugin marketplace add DietrichGebert/ponytail
/plugin install ponytail@ponytail

# Antigravity CLI (agy)
agy plugin install https://github.com/DietrichGebert/ponytail

# Antigravity IDE, as an always-on rule instead of a plugin:
# copy the ruleset into <AG>/rules/ (see antigravity.md §1 for <AG>)
```
Claude Code and Codex plugins run small Node.js lifecycle hooks, so `node` must be on the PATH of the shell the agent uses. Pin the version and record it in `DECISIONS.md` (R-7).

## 2. Commands (from the project's README)
`/ponytail [lite | full | ultra | off]` sets intensity (no argument reports the current level) · `/ponytail-review` · `/ponytail-audit` · `/ponytail-debt` (ledger of deferred shortcuts) · `/ponytail-gain` · `/ponytail-help`.

## 3. How we use it
| Use | Setting |
|---|---|
| Builder sessions (most tasks) | `full` |
| Security- and correctness-critical code (rules, auth, ingest validation, evaluator) | `lite`, and the acceptance criteria always win |
| Before every handoff | run `/ponytail-review` on the diff; fix over-building the reviewer finds |
| End of Saturday and Sunday | run `/ponytail-debt`; the CTM merges the ledger into `hackathon-day.md` §3 (backlog) and logs a `DECISION` |

## 4. Boundaries — ponytail never overrides these
- **Acceptance criteria in `tasks.md`**: the evaluator's ≥ 20 unit cases, rules tests for every allow/deny, validation on every endpoint. "Less code" is never a reason to drop a required test or check.
- **`instructions.md` §5 security rules** and the error-handling rule (no swallowed errors).
- **The data model and contracts** in `db.md` / `backend.md` §9: "simpler" does not mean changing them.
- Any `ponytail:` shortcut in code must appear in the debt ledger; the verifier flags unlisted ones as a Minor defect.

## 5. Caveats
The performance figures in the project's README are the author's own benchmarks on specific models; treat them as claims, not guarantees. The verifier still checks the result against our criteria.
