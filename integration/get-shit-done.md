# get-shit-done.md — GSD (Optional Planning/Execution Layer)

**What it is:** a meta-prompting, context-engineering and spec-driven development system that installs commands and skills into an agent runtime to fight context degradation in long sessions. The upstream project is `glittercowboy/get-shit-done` (npm package `get-shit-done-cc`).

**Where it fits:** inside a **builder** session, to plan and execute a milestone's tasks in fresh contexts. It does **not** replace our verifier, our task board or our scribe (R-1, R-2).

## 1. Install
```bash
# Antigravity (project-local; writes to ./.agent/)
npx get-shit-done-cc --antigravity --local

# Claude Code (project-local; writes to ./.claude/)
npx get-shit-done-cc --claude --local
```
Verify with the help command for your runtime (`/gsd:help` in Claude Code/Gemini-style runtimes; in Antigravity use the skill names the installer prints). Command names can differ per runtime — confirm with the help output rather than assuming.

Pin the version after install and note it in `logs/DECISIONS.md`. Do not run `npx get-shit-done-cc@latest` after the Sunday freeze (R-7).

## 2. How we use it
1. **Project brief:** give GSD `docs/00-START-HERE.md` and `docs/plan.md` as the brief. Tell it that `docs/tasks.md` is the task source of truth and must not be rewritten.
2. **Phases = milestones:** M0 → phase 1, M1 → phase 2, M2 → phase 3, M3 → phase 4. Plans are seeded from `docs/tasks.md`, with each task's acceptance bullets copied **verbatim**.
3. **Execution:** GSD may run tasks in waves, but only tasks whose files do not overlap (ownership map). Each task still lands on its own `backend/T-xxx` branch.
4. **Verification:** whatever GSD's own check says is the builder's **self-check**. The independent verifier then runs `/verify-task` in a separate session.
5. **Derived state:** GSD writes its planning state under its own folder (community docs describe `.planning/`). Treat it as derived; if it disagrees with `docs/`, `docs/` wins. Do not hand-edit it to "fix" status.
6. **Logging:** each GSD plan/execute step produces a scribe event (R-4); the builder pastes GSD's step summaries into events.

## 3. Guardrails
- **Permissions:** GSD recommends running with permission prompts skipped. **Do not do that on a checkout that holds real secrets** (R-5). If you want unattended runs, use a throwaway checkout with dev-only values.
- **One planning framework only.** Do not combine GSD with another spec/planning framework; they compete for the same phases and files.
- **No scope growth:** if GSD proposes work not in `docs/tasks.md`, record it as a suggestion and send it to the CTM (`DECISIONS.md`); do not execute it.
- It must not touch UI-owned files except the changes named in tasks.

## 4. When not to use it
Tasks of one or two files (T-002, T-003, T-005) — the overhead is larger than the work. Use it for the larger slices (T-013, T-014, T-020, T-021) only if a builder session is hitting context limits.
