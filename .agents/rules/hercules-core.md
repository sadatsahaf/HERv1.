---
trigger: always_on
---
# HERCULES core rules

Keep this short. Details live in `docs/`.

1. Before any task read `docs/instructions.md`, `docs/loop-protocol.md`, `docs/scribe.md` and your task in `docs/tasks.md`.
2. Work only on the task you were given, only in the files your role owns (`docs/instructions.md` §3). The UI dev's files are off limits unless the task names the exact change.
3. You may **not** mark your own work PASS and may not edit acceptance criteria. An independent verifier decides.
4. Never swallow errors, never add silent mock fallbacks, never put a secret in client code or a `VITE_` variable.
5. Log a scribe event **before and after** every step (`docs/scribe.md` §3). No event, no step.
6. After 3 failed verify rounds, stop and escalate to the CTM.
