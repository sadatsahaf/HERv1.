# scribe.md — The Always-On Recorder

The **scribe** is a dedicated agent that runs for the entire working session and records every step other agents plan or take. It writes nothing but the logs, and nobody else edits them.

## 1. What it guarantees (and what it cannot)
- Guarantees: a complete, ordered, append-only record of every event it **receives**, plus an audit of gaps.
- Cannot: observe something an agent never reported. So the rule is strict: **no step without an event.** A step with no event is treated as not done, and the scribe lists it in `AUDIT.md`.
- Hardest guarantee comes from the runtime: where your tooling supports it (commit hooks, tool-use hooks, session transcripts piped to the scribe), automate event capture instead of relying on agents' discipline. See §7.

## 2. Files (all markdown, in `logs/`)

| File | Content | Written by |
|---|---|---|
| `ACTIVITY_LOG.md` | Every event, in order, append-only | scribe (events sent by agents) |
| `LOOP_LOG.md` | Per task: rounds, verdicts, defects, final result | scribe (derived) |
| `DECISIONS.md` | CTM decisions with reason and date | CTM; scribe transcribes |
| `AUDIT.md` | Gaps, anomalies, integrity checks, daily digest | scribe |

## 3. Event format

```markdown
### EVT-20261210T1005Z-builder-data-003
- time: 2026-12-10T10:05Z (Dhaka UTC+6: 16:05)
- agent: builder-data
- task: T-010
- phase: PLAN | BUILD | SELF-CHECK | HANDOFF | VERIFY | VERDICT | FIX | ACCEPT | ESCALATE | DECISION | NOTE
- intent: why this step
- action: what is being / was done
- files: paths touched (or "none")
- evidence: command + result, test names, links (or "n/a — planning")
- next: what happens after this step
```

Rules: the id is `EVT-<UTC yyyymmddThhmmZ>-<agent>-<seq per agent>`; agents write **two events per step** — one when they plan it, one when they finish it. Planning events must exist **before** the action they describe.

## 4. Capture protocol (agent → scribe)
Agents send the event block to the scribe session (or append it to `logs/inbox` if your runtime has no live channel — the scribe ingests it into `ACTIVITY_LOG.md` within minutes). The scribe appends verbatim, never rewords content, and adds only a line `ingested: <time>` at the end.

## 5. Completeness checks (run every 2 hours and at end of day)
The scribe verifies and records results in `AUDIT.md`:

1. Every `BUILD` has an earlier `PLAN` for the same task.
2. Every `HANDOFF` has a matching `SELF-CHECK` with evidence.
3. Every `VERDICT` has evidence per acceptance bullet and comes from a **different agent** than the builder.
4. Every `ACCEPT` is preceded by a PASS `VERDICT` and a regression result.
5. No task skipped a stage (PLAN → BUILD → SELF-CHECK → HANDOFF → VERIFY → VERDICT → ACCEPT).
6. Every commit on `develop` references an `EVT-` id (`git log --oneline | grep -v EVT` should be empty for task commits).
7. Time gaps longer than 60 minutes within an active task are flagged for the CTM.
8. Round counts: any task with 3 FAILs and no ESCALATE is a gap.

Digest format:

```markdown
## Digest — 2026-12-10 18:00 (Dhaka)
Events: 41 · Tasks PASS: T-001, T-002 · In loop: T-004 (round 1 FAIL) · Escalations: 0
Open gaps: none | G-1 …
```

## 6. Stop conditions the scribe must raise to the CTM immediately
Missing/edited log entries; an agent claiming PASS without a verifier verdict; a secret appearing in any event text (redact in the log, note the redaction, alert CTM).

## 7. Making it automatic (pick what your runtime supports)
- **Git hook:** a `post-commit` hook appends a `NOTE` event with commit sha, author and message to the log.
- **Agent runtime hooks:** if your agent tool supports before/after tool-use hooks, point them at the append snippet below so file edits and commands are captured without agent discipline.
- **Transcript tailing:** run the scribe as a separate session that is sent each agent's output.

Minimal append snippet (bash) for hooks or agents:

```bash
log_event() {  # usage: log_event <agent> <task> <phase> "<intent>" "<action>" "<files>" "<evidence>" "<next>"
  ts=$(date -u +%Y%m%dT%H%MZ); id="EVT-${ts}-$1-$(date +%s)"
  {
    echo ""; echo "### ${id}"
    echo "- time: $(date -u +%Y-%m-%dT%H:%MZ)"
    echo "- agent: $1"; echo "- task: $2"; echo "- phase: $3"
    echo "- intent: $4"; echo "- action: $5"; echo "- files: $6"
    echo "- evidence: $7"; echo "- next: $8"
  } >> logs/ACTIVITY_LOG.md
}
```

## 8. Integrity
`ACTIVITY_LOG.md` is append-only. Commit it with every task commit so git history proves it was never rewritten. Corrections are new events that reference the original id. Nobody, including the CTM, deletes entries.
