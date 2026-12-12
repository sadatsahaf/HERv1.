---
name: hercules-handoff
description: Prepare or read a HERCULES builder-to-verifier handoff or a verifier-to-builder defect report. Use when finishing a task build, requesting verification, or responding to a FAIL verdict.
---
# HERCULES handoff

Builder to verifier:

```markdown
### HANDOFF — T-0xx — round N
From: <builder> → To: verifier
Branch/commit: backend/T-0xx @ <sha>
What changed: <files and a one-line reason each>
How to run/verify: <commands>
Self-check: npm run verify → exit 0 (attach output path)
Known limits: <anything not covered>
Scribe event ids: <EVT-…>
```

Rules: `npm run verify` must be green first; rebase on `develop`; one task per branch. On a FAIL verdict fix **every** listed defect, rerun verify, hand off again. After 3 FAIL rounds escalate to the CTM (`docs/loop-protocol.md` §6).
