# tasks.md — Task Board

Status: `TODO` · `BUILDING` · `VERIFYING` · `FIXING` · `PASS` · `BLOCKED` · `PARKED`. A task is `PASS` only through the loop in `loop-protocol.md`. Acceptance criteria are the **contract the verifier checks**; builders may not edit them (only the CTM, logged in `DECISIONS.md`).
Priority: **P0** must ship · **P1** should ship · **P2** only if ahead. Cut line: `plan.md` §9.

## M0 — Foundation (Sat 12 Dec)

### T-001 · P0 · `builder-infra` · Branches, scripts, env template, CI · TODO
- `develop` from `main`; feature branches `backend/T-xxx`. Scripts: `typecheck`, `test` (vitest), `test:rules`, `verify` (= typecheck + build + test + test:rules), `simulate`.
- `.env.example` with every variable from `backend.md` §8; fix README env section (F-11).
- (P1) `.github/workflows/ci.yml` running `verify` on push/PR.
- **Accept:** `npm run verify` exits 0 on `develop`; every variable the code reads is in `.env.example`; `git grep -nE "AIza[0-9A-Za-z_-]{20,}|BEGIN PRIVATE KEY"` finds nothing outside placeholders.

### T-002 · P0 · `builder-infra` · Fix the build (F-01) · TODO
- Add `vite-env.d.ts`; remove unused imports (`App.tsx` INITIAL_PATIENTS; `MapWidget` ThreatLevel, LocationPoint; `ThreatBadge`/`VitalsChart` THEME_COLORS).
- **Accept:** `npx tsc --noEmit` → 0 errors; `npm run build` → exit 0.

### T-003 · P0 · `builder-infra` · Stop env leakage (F-02) · TODO
- Remove `define: {'process.env': …}` and the blanket `loadEnv`.
- **Accept:** after build, a planted `SECRET_CANARY_123` in `.env` is absent from `dist`; no `process.env` object dump in `dist` (S-14).

### T-004 · P0 · `builder-auth` · Remove role selection (F-07) · TODO
- `types.ts`: delete `UserRole`, `UserProfile.role`. `authService.createUserProfile(user)` has no role argument.
- `App.tsx`: remove `ROLE_SELECTION`, `handleRoleSelect`, the role view and role labels; first login with no profile → create profile → call bootstrap (T-013 wiring) → `DASHBOARD`.
- `PatientCard`/`MapWidget`: remove `userRole`/`isStandardUser`; everyone gets the full view.
- Keep diffs minimal; announce in the scribe log before merging (UI dev touches the same files).
- **Accept:** fresh account lands on Dashboard with no role screen; `git grep -nE "UserRole|ROLE_SELECTION|userRole|isStandardUser|\.role\b"` → 0 code hits; profile doc has no `role`; typecheck green.

### T-005 · P1 · `builder-auth` · Remove Apple sign-in (F-08) · TODO
- **Accept:** no Apple UI or provider code; Google + email still work.

### T-006 · P1 · `builder-infra` · Install agent-tool configs · TODO
- Install from `integrations/`: Antigravity rules/skills/workflows into the folder your version indexes (`integrations/antigravity.md` §1–2); Roo Code `.roomodes`, `.roo/rules/00-hercules-core.md`, `.rooignore` (`integrations/roo-code.md`); add `.claude/ralph-loop.local.md` to `.gitignore`. Install **ponytail**, **GSD** and **ralph-loop** only if the team will use them, pinning versions.
- **Accept:** Antigravity's Customizations panel lists 3 rules, 3 skills and 3 workflows and `/loop-task` appears in the slash menu; `.roomodes` parses and lists 8 modes; `hercules-builder-ai` is refused when it tries to edit `lib/evaluator.ts`; `.rooignore` blocks `.env`; no secret appears in any installed config; pinned versions are in `logs/DECISIONS.md`. Evidence: screenshots or text captures.

## M1 — Data foundation (Sat 12 Dec)

### T-010 · P0 · `builder-data` · Types and shared model · TODO
- Update `types.ts` to `db.md` shapes: `Circle`, `Device`, `Reading`, `geofenceState`, `lastEvent`, `circleId` on patients; keep existing field names so views keep working. (CTM-approved shared change.)
- **Accept:** typecheck green; no view component needed a prop rename; `db.md` and `types.ts` agree field-for-field (verifier diffs them).

### T-011 · P0 · `builder-data` · Firestore rules + rules tests · TODO
- `firestore.rules` per `db.md` §6, `firestore.indexes.json`, `firebase.json`; emulator tests with `@firebase/rules-unit-testing`.
- **Accept (all tested):** unauthenticated denied everywhere; non-member cannot read any `circles/{id}/**`; member can read; member can update **only** `safeZones`/`notes`/`noteHistory` on a patient and **only** `read` on an alert; member **cannot** create/delete alerts, write readings, devices, circles, or change `vitals`/`location`/`status`; `deviceIndex` fully denied; user can edit own `name/avatarUrl/settings` but not `defaultCircleId`/`isSeeded`. `npm run test:rules` green.

### T-012 · P0 · `builder-data` · Admin SDK + auth helpers · TODO
- `lib/firebaseAdmin.ts` (init from env, handles `\n` in private key), `lib/http.ts` (method guard, JSON body parse, CORS from `ALLOWED_ORIGINS`, error shape), `lib/auth.ts` (`requireUser(req)` verifies the ID token; `requireMember(uid, circleId)`).
- **Accept:** unit tests with a stubbed verifier: missing/invalid token → 401; non-member → 403; member → ok; CORS allows listed origin only; no secret is logged.

### T-013 · P0 · `builder-data` · `/api/bootstrap` and `/api/reset` · TODO
- `POST /api/bootstrap`: idempotent; creates `circles/circle-{uid}` with `create()` inside a transaction, seeds patients/alerts/devices/`deviceIndex`, sets `users/{uid}.defaultCircleId`, `isSeeded`, `seedVersion`. Seed moves to `seed/seedData.ts` with timestamps relative to seed time.
- `POST /api/reset`: guarded by `ALLOW_RESET=true`; deletes the caller's circle data and reseeds.
- **Accept:** new user → 1 circle, 3 patients, 2 alerts, 3 devices, 3 `deviceIndex` docs; 5 parallel bootstrap calls → still exactly that; second login → `created:false`, no reseed; reset after edits restores exact seed, twice in a row; reset never touches another user's circle; with `ALLOW_RESET` unset → 403.

### T-014 · P0 · `builder-data` · Client data layer on the new model · TODO
- `dataService`: subscriptions on `circles/{cid}/patients` and `/alerts` with `(onData, onError)`; `updatePatient` limited to allowed keys (zones/notes); `addNote`; `markAlertRead`; `getSettings`/`saveSettings` (P1 for settings); `initializeFirestore(..., {ignoreUndefinedProperties:true})`; **no mock fallback**; return shapes unchanged for the UI (`backend.md` §9).
- **Accept:** permission-denied (rules) → `onError` fires, no mock data delivered; notes, zones, alert-read survive reload and appear in a second browser; settings persist (P1); a write the rules deny rejects visibly.

## M2 — Engine and AI (Sat night – Sun 13 Dec)

### T-020 · P0 · `builder-engine` · Evaluator library + thresholds · TODO
- `lib/evaluator.ts` (pure): `distanceMeters`, `pointInCircle`, `pointInPolygon`, `isInsideAnyZone`, `evaluateReading(prev, reading, thresholds, now)` → `{ geofenceState, status, alerts[] }`; `config/thresholds.ts` with **placeholder** values (`backend.md` §6). Alert ids deterministic.
- **Accept (vitest, ≥ 20 cases):** inside→outside yields exactly one `GEOFENCE` alert; repeated outside readings yield none; outside→inside restores state; polygon and circle zones; no zones → no geofence alerts; HR/SpO₂/stress/battery boundaries at, just below and just above thresholds; SOS and FALL; cooldown bucketing makes the same condition idempotent; invalid coordinates rejected; same input → same output (pure).

### T-021 · P0 · `builder-engine` · `/api/ingest` · TODO
- Spec `backend.md` §5: zod validation, derived device-key check (timing-safe), best-effort rate limit, transaction (read patient → evaluate → write reading with `set` → update patient snapshot + `locationHistory` ring buffer → create alerts only if absent → update device `lastSeenAt`/battery/connection).
- **Accept:** no/bad key → 401; unknown device → 404; revoked device → 403; malformed/oversized/unknown-field body → 400; valid → 200 with `{status, alertsCreated, deduped}`; same reading POSTed twice → one reading doc and no duplicate alerts; patient doc shows new vitals/location/status; reading appears under `readings`.

### T-022 · P0 · `builder-engine` · Device simulator · TODO
- `scripts/simulate.ts` (`npm run simulate -- --device <id> --scenario <name> [--url] [--interval]`); scenarios `normal`, `wander`, `highhr`, `lowbattery`, `sos`, `fall`; derives the key from `DEVICE_KEY_SECRET` or takes `--key`; `scripts/device-key.ts <deviceId>` prints a key.
- **Accept:** `wander` against a seeded device with a circle zone → exactly one breach alert, status DANGER, then returns to SAFE after re-entry; each other scenario produces its expected alert once; script exits non-zero on HTTP errors and never prints secrets.

### T-023 · P0 · `builder-ai` · `/api/analyze` + client proxy · TODO
- Spec `backend.md` §7: verify token, check membership, load the patient server-side, send the **minimum** fields, JSON output validated against the schema, 15 s timeout, labelled fallback; client `geminiService` posts `{circleId, patientId}`; remove all client Gemini code/keys; model from `GEMINI_MODEL` (builder verifies a current id in official docs and records it in `DECISIONS.md`).
- **Accept:** no token → 401; non-member → 403; unknown patient → 404; valid → 200 with `source:"gemini"` or `"fallback"`; forced Gemini failure → fallback 200; `grep -rE "VITE_GEMINI|@google/genai|generativelanguage" dist` → 0.

### T-024 · P1 · `builder-engine` · Notify seam + push token storage · TODO
- `lib/notify.ts` exposing `notifyCircle(circleId, alert)` (logs only, called from ingest after alert creation); `users/{uid}/pushTokens/{token}` writable by owner; no delivery.
- **Accept:** a created alert calls `notifyCircle` exactly once (unit-tested); tokens persist under rules; nothing is sent.

## M3 — Deploy and integrate (Sun 13 Dec)

### T-030 · P0 · CTM + `builder-infra` · Firebase setup · TODO
- Enable Email/Password + Google; authorized domains; Firestore production mode; **service account key** created and stored only as Vercel env; rules deployed.
- **Accept:** `deploy.md` §2 checklist fully ticked with evidence in the log.

### T-031 · P0 · `builder-infra` · Vercel project, env, CORS · TODO
- Import repo; set env (`backend.md` §8); deploy `main`; preview deployments for the UI dev.
- **Accept:** production URL loads; `GET /api/ingest` → 405; env vars present and absent from `dist`.

### T-032 · P0 · `verifier` · Production smoke run · TODO
- **Accept:** S-01…S-15 PASS on the production URL with evidence logged.

### T-033 · P0 · CTM + `verifier` · Merge UI dev work · TODO
- **Accept:** `npm run verify` green after the merge; S-suite passes on the merged build; no service signature broken.

### T-034 · P0 · `builder-infra` + CTM · Freeze and tag · TODO
- Tag `base-v1`; protect `main`; run each simulator scenario once on production; confirm `hackathon-day.md` seams exist.
- **Accept:** tag exists and production serves it; scenarios logged; scribe audit has 0 open gaps.

## Hackathon-day backlog (not built in the base)
Threshold and clinical tuning · prompt tuning · invites and multi-member UX · FCM push delivery · offline-detection cron · retention/TTL for `readings` · real map tiles and UI (UI dev) · alert grouping/clear-all (server endpoint) · key rotation UI · payments · real hardware/MQTT. Details in `hackathon-day.md`.
