# loop-protocol.md — Loop Engineering

**Principle:** no feature is "done" because its author says so. Every task runs through a closed loop: *build → independently verify → if it fails, fix and verify again.* The loop only exits on verified evidence or on escalation.

## 1. The loop

```
        ┌────────────┐
        │   PLAN     │ builder restates task + acceptance criteria, lists steps
        └─────┬──────┘
              ▼
        ┌────────────┐
        │   BUILD    │ builder implements on backend/T-xxx
        └─────┬──────┘
              ▼
        ┌────────────┐
        │ SELF-CHECK │ builder runs `npm run verify`; must be green to proceed
        └─────┬──────┘
              ▼
        ┌────────────┐      FAIL (report with evidence)
        │   VERIFY   │─────────────────────────────┐
        │ (verifier) │                             ▼
        └─────┬──────┘                       ┌────────────┐
              │ PASS                         │    FIX     │ builder addresses
              ▼                              │ (round n)  │ every listed defect
        ┌────────────┐                       └─────┬──────┘
        │  REGRESS   │ verifier reruns suite       │
        └─────┬──────┘                             └──► back to SELF-CHECK → VERIFY
              ▼
        ┌────────────┐
        │   ACCEPT   │ CTM merges to `develop`; scribe logs PASS
        └────────────┘
```

Round limit: **3 verify rounds per task.** After the third FAIL → ESCALATE (§6).

## 2. Roles in the loop

| Role | Does | Must not |
|---|---|---|
| Builder (`builder-*`) | Plan, build, self-check, fix | Mark own work PASS; edit acceptance criteria |
| Verifier | Independently check against `tasks.md` acceptance, collect evidence, issue verdict | Fix code; soften criteria |
| Scribe | Record every event; audit loop integrity | Alter content of what others did |
| CTM | Approve plans, resolve escalations, merge, change scope | Skip the verifier |

The verifier for a task **must be a different agent session** than the builder, with no access to the builder's reasoning — only the repo, the task text and the handoff.

## 3. Evidence standard
A verdict is valid only if it includes, per acceptance bullet: **what was run/observed, the actual output, and PASS/FAIL.**

Acceptable evidence: command + captured output; test names and results; Firestore document paths and contents after an action; before/after screenshots with paths; grep results. Not acceptable: "looks good", "should work", logs the builder pasted without the verifier re-running them.

## 4. Verdict template

```markdown
### VERDICT — T-0xx — round N — PASS | FAIL
Verifier: verifier-1 · Build: <commit sha> · Env: local|prod
| # | Acceptance criterion | How checked | Observed | Result |
|---|---|---|---|---|
| 1 | … | `npm run build` | exit 0 | PASS |
| 2 | … | two parallel seeds | 4 patients found | FAIL |
Regression (full suite): PASS | FAIL (list)
Defects for builder (FAIL only): D-1 …, D-2 …  (each reproducible, with steps)
```

## 5. Fix discipline
- The builder addresses **every** listed defect, then reruns `npm run verify`, then requests re-verification.
- A fix must not break previously passing tasks → the verifier reruns the **regression suite** (`verification.md` §3) on every PASS candidate, not just the task's own checks.
- Fixing means changing code, never the test or the criterion. If the criterion itself is wrong, **stop and escalate**; the CTM may amend it (logged in `DECISIONS.md`).

## 6. Escalation
Escalate to the CTM when: 3 FAIL rounds; a criterion is ambiguous or wrong; the fix needs a file outside the builder's ownership; a new dependency or scope change is needed; verifier and builder disagree.
Escalation message: *task, rounds so far, root-cause hypothesis, options with trade-offs, recommendation.* The CTM decides and logs it; the loop restarts at PLAN with the decision attached.

## 7. Stop-the-line conditions
Any agent must stop work and notify the CTM immediately if it finds: a secret in the repo or bundle, cross-user data exposure, data loss in the reset/seed path, or the scribe log being incomplete or edited.

## 8. Anti-patterns (the verifier flags these as FAIL)
- Self-certification; "verified" without evidence.
- Mock fallback hiding an error (violates `instructions.md` §6).
- Deleted/skipped/weakened tests; acceptance edited to match behaviour.
- Verifying only the happy path — every task needs at least one negative case (denied access, bad input, double call).
- Bundling unrelated changes into one task.

## 9. Scribe integration
Every arrow in the diagram above is an event in `logs/ACTIVITY_LOG.md`. The scribe maintains `logs/LOOP_LOG.md` (rounds, verdicts, defects per task) and flags any task that jumped a stage (e.g. ACCEPT without a VERDICT) in `logs/AUDIT.md`.

## 10. Worked example (T-013, one failing round)

1. `builder-data` logs **PLAN**: restates the acceptance bullets, lists steps.
2. Builds `/api/bootstrap`, runs `npm run verify` green, hands off with the diff and test notes.
3. `verifier` fires five parallel bootstrap calls → finds **2** circle documents → **FAIL** (D-1: existence check happens outside the transaction).
4. Builder logs **FIX round 1**: moves the check and the `create()` into one transaction, reruns `verify`.
5. Verifier reruns the five-call check → exactly one circle, 3 patients, 2 alerts → all bullets **PASS**; regression suite **PASS**.
6. CTM merges; scribe records PASS and updates `LOOP_LOG.md`.
