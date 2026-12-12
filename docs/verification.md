# verification.md — What "Works" Means

The verifier uses this file for task checks and regression. Evidence format: `loop-protocol.md` §3–4.

## 1. Automated checks (every handoff and PASS candidate)

| Check | Command | Pass condition |
|---|---|---|
| Typecheck | `npm run typecheck` | 0 errors |
| Build | `npm run build` | exit 0 |
| Unit tests | `npm test` | all green (evaluator ≥ 20 cases, validators, auth helpers) |
| Rules tests | `npm run test:rules` | all green |
| One-shot | `npm run verify` | exit 0 |
| Secret scan | `git grep -nE "AIza[0-9A-Za-z_-]{20,}\|BEGIN PRIVATE KEY\|GEMINI_API_KEY *=" -- . ':!.env.example' ':!docs'` | no match outside placeholders |
| Role leftovers | `git grep -nE "UserRole\|ROLE_SELECTION\|userRole\|isStandardUser"` | no match (after T-004) |

## 2. Negative cases (every task needs at least one)
Unauthenticated access · other circle's data · forged write from the client · malformed/oversized body · duplicate delivery of the same reading · double bootstrap · backend error surfaced (not hidden).

## 3. Smoke / regression suite (S-01 … S-15)
Clean browser profile, in order. "Console" = Firebase console or emulator UI.

| ID | Scenario | Expected |
|---|---|---|
| S-01 | `npm run verify` | exit 0 |
| S-02 | Sign up with a fresh email | Dashboard; **no role screen** |
| S-03 | Sign in with Google | Dashboard |
| S-04 | First login | Console: 1 circle `circle-{uid}`, 3 patients, 2 alerts, 3 devices, 3 `deviceIndex`; `users/{uid}` has `defaultCircleId`, `isSeeded`, **no `role`** |
| S-05 | 5 parallel `POST /api/bootstrap`; then refresh/logout/login | Still exactly one circle and the same counts; `created:false` after the first |
| S-06 | Add a note, add and delete a zone, mark an alert read; hard reload; open a second browser | All persisted in both |
| S-07 | Settings toggles persist; new account gets defaults; **Reset** (twice) | Persisted; defaults; exact seed state each time |
| S-08 | Forgery and isolation: as a member, try to write `vitals`, `status`, create an alert, write a reading; as account B read circle A | All denied; B gets `permission-denied` |
| S-09 | `POST /api/ingest`: no key; wrong key; unknown device; malformed body; oversized body; valid | 401; 401; 404; 400; 400; 200. Same valid reading twice → one reading doc, no duplicate alerts |
| S-10 | Simulator `wander` on a seeded device | Exactly **one** geofence alert; status DANGER; dashboard updates live; back inside → SAFE; no alert spam while outside |
| S-11 | Simulator `highhr`, `lowbattery`, `sos`, `fall` | Each produces its expected alert exactly once; repeats inside the cooldown add none |
| S-12 | `/api/analyze`: no token; non-member; unknown patient; valid; forced Gemini failure | 401; 403; 404; 200 `gemini`; 200 `fallback` |
| S-13 | Break access (deny-all rules in emulator / revoked session) | `onError` fires, error state shown, **no mock data appears** |
| S-14 | Bundle audit: plant `SECRET_CANARY_123` in `.env`, build, inspect `dist` | canary absent; no Gemini key, service-account material, `DEVICE_KEY_SECRET`, `generativelanguage`, or `process.env` dump |
| S-15 | Switch accounts without reload | Account B never sees A's data; state cleared on logout |

## 4. When to run what
Task handoff: its acceptance + `npm run verify`. PASS candidate from M1 on: full S-suite locally (S-09…S-12 once the engine exists). After deploy (T-032) and before the gate (T-033/T-034): full S-suite on **production**, two fresh accounts, twice.

## 5. Defects
Each defect: ID, task, repro steps, expected vs actual, evidence path, severity (**Blocker** gate fails · **Major** · **Minor**). Blockers and Majors close before the gate; Minors may be deferred by the CTM with a `DECISIONS.md` note.
