# HERCULES — Base Structure Plan: Start Here

**Owner:** Chief Technical Manager (CTM) · **Today:** Sat 12 Dec 2026 · **Base structure due:** end of Sun 13 Dec · **Hackathon day:** Mon 14 Dec (fine-tuning happens there)
**Base code:** `github.com/sadatsahaf/HERv1.` (`main`) — the existing demo is **kept and extended, never remade.**

The goal is **not** a production-ready app in two days. The goal is a **strong base structure**: every product feature works end to end through the real architecture (data model, rules, server-side engine, auth, AI proxy, deploy), left **untuned**, with clear seams where fine-tuning happens on hackathon day. UI/UX belongs to the external UI dev.

## Document map

| File | Read it to know… | Who |
|---|---|---|
| `plan.md` | Goal, "strong base" definition, feature-by-feature slice matrix, architecture, schedule, cut line, Structure Gate | everyone |
| `tasks.md` | Every task with acceptance criteria | builders, verifier |
| `instructions.md` | Binding rules: stack, ownership, security, conventions | every agent, every session |
| `loop-protocol.md` | Build → independent Verify → Fix loop | every agent |
| `agents.md` | Roster, ready-to-paste prompts, handoff format | CTM, every agent |
| `scribe.md` | The always-on recorder and log format | scribe, every agent |
| `db.md` | Firestore model, rules, bootstrap/reset | data/engine builders, verifier |
| `backend.md` | API specs (`bootstrap`, `ingest`, `analyze`), evaluator spec, env vars, service + UI contracts | all builders, UI dev |
| `deploy.md` | Firebase + Vercel setup, release, rollback | infra builder, CTM |
| `verification.md` | Automated checks and the S-01…S-15 suite | verifier |
| `hackathon-day.md` | What to tune on Mon 14 Dec, where, and the guardrails | CTM, everyone on the day |
| `repo/README.md`, `repo/issues.md` | Replacement repo docs | publish to repo |
| `logs/*.md` | Live records kept by the scribe | scribe writes, CTM reads |

## How to run a session
1. **Start the Scribe first** (`scribe.md`).
2. CTM assigns the next task from `tasks.md` to a builder (handoff schema in `agents.md`).
3. Builder plans → builds → `npm run verify`. A **different** agent (verifier) then checks it independently.
4. FAIL → fix → re-verify, max 3 rounds, then escalate (`loop-protocol.md`).
5. PASS → scribe logs it → CTM merges to `develop`.

## Assumptions (change any of them and I'll update the pack)

| # | Assumption |
|---|---|
| A-1 | **Dec 14 = hackathon day.** The base must be done and frozen by Sun night; tuning happens on the day. |
| A-2 | Hosting is **Vercel** for the web app and `/api/*` serverless functions; **Firebase Admin SDK** inside them does the server-side writes. No Firebase Cloud Functions (would need a paid plan). |
| A-3 | Detection thresholds are **placeholders**, not clinical guidance; they live in one config file for hackathon-day tuning. |
| A-4 | UI dev owns all UI, including the real map tiles; backend provides the data contract. |
| A-5 | Real hardware/MQTT is out; a **device simulator** drives the same ingest API real devices will use. |
