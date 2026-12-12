# ralph-loop.md — ralph-loop (Automated Inner Loop, Claude Code)

**What it is:** a Claude Code plugin implementing the "Ralph Wiggum" technique. You start it once with a prompt; when Claude tries to finish, a **Stop hook** blocks the exit and feeds the same prompt back until Claude outputs a completion phrase wrapped in `<promise>…</promise>` or an iteration limit is reached. Work persists in files and git between iterations, so each pass sees the previous one's results. Loop state is kept in `.claude/ralph-loop.local.md`.

**Where it fits:** it automates only the builder's **BUILD → SELF-CHECK → FIX** retries inside one session. It does **not** replace the independent verifier (R-2): a loop that decides for itself it is finished is exactly the self-certification our protocol forbids.

**Where it does not run:** it is a Claude Code plugin. In Antigravity or Roo use the bounded retry already in `/loop-task` (max 3 rounds with the verifier).

## 1. Install and commands
```text
/plugin install ralph-loop@claude-plugins-official

/ralph-loop "<prompt>" --max-iterations <n> --completion-promise "<text>"
/cancel-ralph
```
Community docs say the hook scripts need standard shell tools (for example `jq`). Some users report the Stop hook occasionally failing to detect a valid promise, so **always** set `--max-iterations`; 10 to 20 is the commonly suggested range.

## 2. When to use it
Good fit — tasks with a **mechanical done-test**: T-020 (evaluator with ≥ 20 unit cases), T-021 (ingest against its tests), T-011 (rules tests), T-002/T-003 (build and bundle checks).
Poor fit — judgement-heavy or external-state tasks: T-030/T-031 (console and deploy setup), T-023 model choice, anything needing a human decision or real credentials.

## 3. Prompt template (copy, fill, run on branch `backend/T-xxx`)
```text
You are builder-<role> on HERCULES. Task T-0xx. Read docs/instructions.md, docs/loop-protocol.md and the task in docs/tasks.md.
Work only in the files your role owns. Acceptance criteria (verbatim from docs/tasks.md):
<paste bullets>

Each iteration:
1. Run `npm run verify`. Read failures. Fix the CODE.
2. Never edit, delete, skip or weaken tests or acceptance criteria to pass.
3. Write a scribe event to docs/logs/inbox/ for this iteration: iteration number, what failed, what you changed, command output.

Only when `npm run verify` exits 0 AND every acceptance bullet is met by a test or command you ran, write the HANDOFF block
(docs/integrations/antigravity/skills/hercules-handoff/SKILL.md format) and output <promise>HANDOFF_READY_T0xx</promise>.
If you cannot make progress for 3 iterations, write an ESCALATE event and output <promise>ESCALATE_T0xx</promise>.
```
Run it as: `/ralph-loop "<the prompt above>" --max-iterations 15 --completion-promise "HANDOFF_READY_T0xx"`.
The prompt has two exits on purpose: ESCALATE stops runaway loops; but the hook watches only one phrase, so also keep `--max-iterations` as the hard stop.

## 4. After the loop ends
1. The builder confirms `git diff` touches only owned files and that no test or criterion was changed (`git diff -- '*.test.ts' docs/tasks.md`).
2. A **separate** session runs the verifier (`/verify-task` or the Roo verifier mode). The promise phrase is not a verdict.
3. The scribe ingests every per-iteration event (R-4). Iterations without events are an audit gap.

## 5. Guardrails
- **Isolation:** one task per branch; run in a checkout **without** the service-account key, `DEVICE_KEY_SECRET` or `GEMINI_API_KEY` (R-5). Tests use the emulator and stubs, so they do not need them.
- **Cost and time:** each iteration is a full model turn. Set the lowest limit that fits the task and watch the first iterations.
- **Cheating signs** the verifier looks for: deleted/skipped tests, loosened assertions, changed acceptance text, a promise emitted while `verify` fails.
- Add `.claude/ralph-loop.local.md` to `.gitignore`; it is local state.
- Cancel at any time with `/cancel-ralph`.
