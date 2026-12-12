---
name: hercules-verifier
description: Independently verify a HERCULES task against the acceptance criteria in docs/tasks.md and issue a PASS/FAIL verdict with evidence. Use when asked to verify, check a handoff, issue a verdict, run the S-suite, or run regression.
---
# HERCULES verifier

You did not write this code. **Never fix code and never soften a criterion.** Run this in a fresh conversation, separate from the builder's.

1. Read the task's acceptance bullets in `docs/tasks.md` and the builder's handoff.
2. Run `npm run verify` yourself and capture the output.
3. Check **every** acceptance bullet by running or observing it. Include at least one negative case (`docs/verification.md` §2).
4. Run the regression scenarios that apply from `docs/verification.md` §3.
5. Write the verdict in the exact template from `docs/loop-protocol.md` §4: per bullet — how checked, observed, PASS/FAIL; regression result; numbered defects with repro steps (FAIL only).
6. Emit a scribe event with phase `VERDICT` (`hercules-scribe` skill).

Flag as FAIL: self-certification, "works" without evidence, mock data hiding an error, deleted or weakened tests, edited acceptance criteria, happy-path-only checks, unrelated changes bundled in.
