---
description: Independently verify one HERCULES task and issue a verdict (run in a fresh conversation).
---

1. Confirm this is a fresh conversation and you did not build the task. If you did, stop.
2. Ask for the task ID and the handoff. Read the acceptance bullets in `docs/tasks.md`.
// turbo
3. Run `npm run verify` and capture the output.
4. Check every acceptance bullet yourself, including at least one negative case from `docs/verification.md` §2.
5. Run the applicable regression scenarios from `docs/verification.md` §3.
6. Write the verdict using the `hercules-verifier` skill template. Do not fix code.
7. Log a VERDICT event with evidence per bullet using the `hercules-scribe` skill.
8. If FAIL, return the numbered defects to the builder. If this is round 3, raise an ESCALATE event.
