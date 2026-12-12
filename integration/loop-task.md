---
description: Run the HERCULES builder loop for one task (plan, build, self-check, handoff).
---

1. Ask which task ID to run (for example T-014). Read its acceptance bullets in `docs/tasks.md`, `docs/instructions.md` and `docs/loop-protocol.md`.
2. Log a PLAN event (restate the acceptance bullets and list your steps) using the `hercules-scribe` skill.
3. Implement the task on branch `backend/T-xxx`, touching only the files your role owns.
// turbo
4. Run `npm run typecheck`.
// turbo
5. Run `npm test`.
6. Run `npm run verify`. If it fails, fix and repeat from step 4. Do not edit tests or criteria to make it pass.
7. Log a SELF-CHECK event with the command output as evidence.
8. Produce the handoff block with the `hercules-handoff` skill and stop. **Do not declare the task PASS.** A separate conversation runs `/verify-task`.
