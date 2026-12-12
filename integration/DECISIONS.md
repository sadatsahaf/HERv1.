# DECISIONS.md — CTM decisions (append-only)

| ID | Date | Decision | Reason | Status |
|---|---|---|---|---|
| D-001 | 2026-12-10 | HERCULES for 14 Dec is a **demo with preseeded data**; no real telemetry, algorithms or product claims | Deadline Mon 14 Dec; purpose is to show people the concept | Active |
| D-002 | 2026-12-10 | **Base code = GitHub repo `main`**; no other build is used | Single source of truth for UI dev and agents | Active |
| D-003 | 2026-12-10 | **Remove role selection** (Guardian/Caregiver/User) and role gating | Not needed for the demo; reduces surface | Active (T-004) |
| D-004 | 2026-12-10 | **UI/UX is owned by an external dev**; backend agents do not edit UI files | Avoid conflicts, focus on backend reliability | Active |
| D-005 | 2026-12-10 | Gemini is called **server-side via a Vercel function**; key never in the client | Key exposure (F-03); no paid Firebase plan needed | Active — host assumed (O-2) |
| D-006 | 2026-12-10 | **Apple sign-in removed** from the demo | Needs Apple developer setup; would fail on stage | Active (T-005) |
| D-007 | 2026-12-10 | **No Cloud Functions, no custom server, no telemetry pipeline** | Out of scope and out of time | Active |
| D-008 | 2026-12-10 | "Run demo scenario" button is **parked** (T-050) pending CTM answer O-1 | Optional; schedule protection | Parked |
| D-009 | 2026-12-10 | **All documentation is markdown** | CTM instruction | Active |
| D-010 | 2026-12-10 | **Loop engineering** (builder → independent verifier → fix, max 3 rounds) and an **always-on scribe** govern all agent work | CTM instruction; reduces false "done" | Active |
| D-011 | 2026-12-10 | Gemini model id is **not hard-coded**; builder verifies a current valid id from official docs at T-022 and records it here | Model names change; current string likely retired | Pending (T-022) |
| D-012 | 2026-12-12 | **Re-scope (supersedes D-001, D-007, D-008):** target is a **strong base structure** on the existing demo by end of Sun 13 Dec; every feature works through the real architecture, untuned; **fine-tuning happens on hackathon day (Mon 14 Dec)**. Not production-ready in two days. | CTM clarification; demo is kept and extended, not remade | Active |
| D-013 | 2026-12-12 | **Server owns telemetry, status and alerts.** Clients may write only notes, safe zones, alert `read`, own settings/profile | Prevents forged data; makes alerts trustworthy | Active |
| D-014 | 2026-12-12 | **Circle-based data model** (`circles/{id}/…`, `memberUids`), deterministic circle id `circle-{uid}`; history arrays on patient doc are capped, full history in `readings` | Final-shaped model so hackathon work needs no migration | Active |
| D-015 | 2026-12-12 | **Vercel functions + Firebase Admin SDK** for `bootstrap`, `reset`, `ingest`, `analyze` (refines D-005); no Firebase Cloud Functions | Avoids paid plan; one deploy unit | Active |
| D-016 | 2026-12-12 | **Device auth = derived HMAC key** `HMAC(DEVICE_KEY_SECRET, deviceId:keyVersion)`; no device secrets stored | Simple, rotatable, no secret storage | Active |
| D-017 | 2026-12-12 | **Evaluator is a pure library with placeholder thresholds** in `config/thresholds.ts`; tuned on hackathon day; not clinical guidance | Clear tuning seam; testable | Active |
| D-018 | 2026-12-12 | Cut line: T-024, extra simulator scenarios, CI workflow, then settings persistence are dropped first if behind on Sun 12:00 | Protect verification, rules, ingest, evaluator | Active |
| D-019 | 2026-12-12 | **Antigravity is the default agent runtime**; rules/skills/workflows in `integrations/antigravity/` encode the loop | CTM request; native markdown config | Active (T-006) |
| D-020 | 2026-12-12 | **Roo Code** is the alternative runtime when tool-enforced file permissions are wanted; modes mirror the ownership map | Enforces ownership by regex (edit tool only; not a sandbox) | Active |
| D-021 | 2026-12-12 | **get-shit-done** is optional, inside a builder session only; never a second source of truth; no unattended runs with secrets | Avoids planning-framework collision and permission-skipping risk | Active |
| D-022 | 2026-12-12 | **ponytail** is the over-build governor (`full`; `lite` on security/correctness code); acceptance criteria and security rules always win; `/ponytail-debt` feeds the hackathon backlog | Fits "extend, don't remake" and the two-day window | Active |
| D-023 | 2026-12-12 | **ralph-loop** automates only a builder's inner retry in Claude Code; always `--max-iterations`; its promise is not a verdict | Keeps independent verification intact | Active |
| D-024 | 2026-12-12 | Ownership exception widened from "T-004 removals" to "exact changes named in T-002 and T-004" | T-002 removes unused imports in UI component files; the earlier wording contradicted it | Active |
