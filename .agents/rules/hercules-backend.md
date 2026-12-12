---
trigger: model_decision
description: Use when editing api/, lib/, config/, seed/, scripts/, services/, firestore.rules, firebase.json or any server-side or data-layer code in HERCULES.
---
# HERCULES backend rules

- Handlers in `api/` stay thin: parse, authenticate, call `lib/`, respond. Logic lives in `lib/` and is unit-tested.
- Verify identity first (Firebase ID token for users, derived device key for devices), then circle membership. Deny by default.
- Validate every body with zod; reject unknown fields and oversized bodies.
- The **server is the only writer** of readings, patient status/vitals/location and alerts. Clients may write only notes, safe zones, alert `read`, own settings/profile.
- Alert and reading ids are deterministic so retries are idempotent.
- No `any` in `api/`, `lib/`, `services/`. Tuning values live only in `config/`.
- Run `npm run verify` before every handoff. Specs: `docs/db.md`, `docs/backend.md`.
