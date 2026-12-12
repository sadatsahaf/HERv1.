---
name: hercules-scribe
description: Record HERCULES agent steps as scribe events and keep the append-only logs in docs/logs. Use when logging a plan, build step, handoff, verdict, fix, decision or escalation, or when acting as the scribe.
---
# HERCULES scribe

Event format (one block per step; two per step: when planned and when finished):

```markdown
### EVT-<UTC yyyymmddThhmmZ>-<agent>-<seq>
- time: <ISO UTC>
- agent: <role>
- task: T-0xx
- phase: PLAN | BUILD | SELF-CHECK | HANDOFF | VERIFY | VERDICT | FIX | ACCEPT | ESCALATE | DECISION | NOTE
- intent: why
- action: what
- files: paths or "none"
- evidence: command + result, or "n/a — planning"
- next: what follows
```

- **Not the scribe:** save the block as `docs/logs/inbox/<agent>-<seq>.md`.
- **The scribe:** append blocks verbatim to `docs/logs/ACTIVITY_LOG.md` (append-only, never edit past entries), update `docs/logs/LOOP_LOG.md`, and run the completeness checks in `docs/scribe.md` §5 into `docs/logs/AUDIT.md`.
- Redact any secret that appears in event text and alert the CTM.
