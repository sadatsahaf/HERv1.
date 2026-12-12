---
trigger: model_decision
description: Use whenever a task touches environment variables, secrets, API keys, the Firebase service account, auth tokens, device keys, Firestore security rules, or the Gemini key in HERCULES.
---
# HERCULES security rules

- The Firebase service-account key, `GEMINI_API_KEY` and `DEVICE_KEY_SECRET` exist only as server environment variables. Never log, return, commit, or paste them into chat or a log event (redact if one appears).
- Only the Firebase **web** config may be public. Never prefix a secret with `VITE_`. Never add `define: {'process.env': ...}` to Vite config.
- Never read `.env*` or service-account files unless the task requires it, and never copy their values into docs or events.
- Firestore rules must be covered by emulator tests; every allow and deny in `docs/db.md` §6 has a test.
- Thresholds are placeholders, not clinical guidance. No medical claims anywhere.
- If you find a secret in the repo or a bundle, stop and raise a stop-the-line event to the CTM (`docs/loop-protocol.md` §7).
