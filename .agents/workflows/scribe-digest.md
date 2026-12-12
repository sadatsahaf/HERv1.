---
description: Run the HERCULES scribe completeness checks and publish a digest.
---

1. Ingest every file in `docs/logs/inbox/` into `docs/logs/ACTIVITY_LOG.md`, verbatim and in time order, then move the ingested files to `docs/logs/inbox/done/`.
2. Run the eight completeness checks in `docs/scribe.md` §5 against the log.
3. Update `docs/logs/LOOP_LOG.md` from the verdict events.
4. Append the results and a digest to `docs/logs/AUDIT.md`: events, tasks PASS, tasks in loop, escalations, open gaps.
5. Report any stop-the-line condition (missing or edited entries, PASS without a verdict, a secret in an event) to the CTM immediately.
