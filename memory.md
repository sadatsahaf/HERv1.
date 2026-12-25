# HERCULES (`HERv1.-main`) — Session Memory

**Current Branch:** `develop` @ `650ed65` (branched from `main` @ `8b4c706`)
**Completed & Independently Verified Milestones:** **M0 (`T-001`–`T-006`)**, **M1 (`T-010`–`T-014`)**, **M2 (`T-020`–`T-024`)**
**Remaining:** **M3 (`T-030`–`T-034`)** — Firebase setup, Vercel deploy/env/CORS, production smoke run, UI merge, freeze & tag `base-v1`.

---

## 1. M0 — Foundation (`T-001` through `T-006`) — ALL PASS

- **T-001 (Branches, scripts, env template, CI)** — Round 2 **PASS** (`EVT-20261212T0803Z-verifier-002`)
  - Unstaged `.env` from git index (`git rm --cached -f .env`) and updated `.gitignore` (`.env`, `.env.local`, `.env.*.local`, `.claude/ralph-loop.local.md`).
  - Updated `package.json` with approved packages (`firebase-admin`, `zod`, `vitest`, `tsx`, `@vercel/node`, `@firebase/rules-unit-testing`, `firebase-tools`, `@google/genai@^3.9.0`) and scripts (`typecheck`, `test`, `test:rules`, `verify`, `simulate`).
  - Added `.env.example` (14 variables matching `docs/backend.md` §8), `.github/workflows/ci.yml`, and updated `README.md`.
  - Renamed `master` → `main`, committed M0 base (`8b4c706`), and created `develop` from `main`.
- **T-002 (Fix the build)** — Round 1 **PASS** (`EVT-20261212T0758Z-verifier-001`)
  - Added `vite-env.d.ts` and removed unused imports in `App.tsx`, `components/MapWidget.tsx`, `components/ThreatBadge.tsx`, and `components/VitalsChart.tsx`.
- **T-003 (Stop env leakage)** — Round 1 **PASS** (`EVT-20261212T0758Z-verifier-001`)
  - Removed `loadEnv` and `define: { 'process.env': ... }` from `vite.config.ts`. Verified `SECRET_CANARY_123` is absent from `dist/`.
- **T-004 (Remove role selection)** — Round 1 **PASS** (`EVT-20261212T0758Z-verifier-001`)
  - Removed `UserRole`, `UserProfile.role`, `ROLE_SELECTION`, `userRole`, `isStandardUser`, and role gating from `types.ts`, `services/authService.ts`, `components/PatientCard.tsx`, `components/MapWidget.tsx`, and `App.tsx`.
- **T-005 (Remove Apple sign-in)** — Round 1 **PASS** (`EVT-20261212T0758Z-verifier-001`)
  - Removed Apple Sign-In UI and `OAuthProvider('apple.com')` from `App.tsx` and `services/authService.ts`.
- **T-006 (Install agent-tool configs)** — Round 1 **PASS** (`EVT-20261212T0758Z-verifier-001`)
  - Installed 3 rules (`hercules-core.md`, `hercules-backend.md`, `hercules-security.md`), 3 skills (`hercules-handoff`, `hercules-scribe`, `hercules-verifier`), and 3 workflows (`loop-task.md`, `verify-task.md`, `scribe-digest.md`) from `integration/` into `.agents/`.

---

## 2. M1 — Data Foundation (`T-010` through `T-014`) — ALL PASS

Verified in round 1 (`EVT-20261219T1852Z-verifier-003`):

- **T-010 (`types.ts`)**: Aligned shared types with `docs/db.md` (`Circle`, `Device`, `DeviceIndex`, `Reading`, `UserSettings`, `GeofenceState`, `LastEvent`, `DataError`, `DataErrorCode`, and `BATTERY` alert type) without breaking UI component props.
- **T-011 (`firestore.rules`, `firestore.indexes.json`, `firebase.json`, `tests/rules.test.ts`)**:
  - Enforced member-only circle reads, client writes restricted to patient `safeZones`/`notes`/`noteHistory` and alert `read`, server-only telemetry/alerts/readings/devices/`deviceIndex`, and user profile/pushToken ownership.
  - Added `vitest.config.ts` and `vitest.rules.config.ts`; `npm run test:rules` runs 7/7 emulator tests in Firestore Emulator.
- **T-012 (`lib/firebaseAdmin.ts`, `lib/http.ts`, `lib/auth.ts`, `tests/auth.test.ts`)**:
  - Admin SDK initialization from env (restoring `\n` in `FIREBASE_PRIVATE_KEY`).
  - Strict CORS allowlist (`ALLOWED_ORIGINS`), `requireMethod`, `parseJsonBody` (max bytes + zod `.strict()`), standard `{ error: { code, message } }` shape, `requireUser` (401), `requireMember` (403).
- **T-013 (`seed/seedData.ts`, `lib/bootstrap.ts`, `api/bootstrap.ts`, `api/reset.ts`, `services/apiClient.ts`, `tests/bootstrap.test.ts`)**:
  - Idempotent transactional `POST /api/bootstrap` creating `circles/circle-{uid}` with 3 patients, 2 alerts, 3 devices, 3 `deviceIndex` docs, and updating `users/{uid}`.
  - `POST /api/reset` guarded by `ALLOW_RESET=true` (returns 403 otherwise).
- **T-014 (`firebaseConfig.ts`, `services/dataService.ts`, `App.tsx`)**:
  - Enabled `initializeFirestore(app, { ignoreUndefinedProperties: true })`.
  - Circle-aware `dataService` with `onError` callbacks, `DataError` mapping, `addNote` (200-item cap), `getSettings`/`saveSettings`, and **no mock fallback**.

---

## 3. M2 — Engine and AI (`T-020` through `T-024`) — ALL PASS

Verified in round 1 (`EVT-20261219T1859Z-verifier-004`) and `T-023` round 2 (`EVT-20261219T1904Z-verifier-005`):

- **T-020 (`config/thresholds.ts`, `lib/evaluator.ts`, `tests/evaluator.test.ts`)**:
  - Pure evaluator (`distanceMeters`, `pointInCircle`, `pointInPolygon`, `isInsideAnyZone`, `deviceStatus`, `evaluateReading`) with placeholder thresholds and 20 unit tests.
- **T-021 (`lib/deviceAuth.ts`, `lib/ingest.ts`, `api/ingest.ts`, `tests/ingest.test.ts`)**:
  - HMAC-SHA256 derived key verification (`timingSafeEqual`), zod validation (4 KB max), 500 ms per-device rate limit, atomic transaction updating readings/patient snapshot/ring buffer (`<= 50`)/deterministic idempotent alerts/device status.
- **T-022 (`scripts/device-key.ts`, `scripts/simulate.ts`)**:
  - Derived-key generator and CLI simulator (`normal`, `wander`, `highhr`, `lowbattery`, `sos`, `fall`), exiting non-zero on HTTP/network errors and never printing secrets.
- **T-023 (`lib/analyze.ts`, `api/analyze.ts`, `services/geminiService.ts`, `App.tsx`, `index.html`, `tests/analyze.test.ts`)**:
  - Server-side Gemini proxy sending minimal patient fields (`notes` ≤ 500 chars; no coords/photoUrl/ids/emails), 15 s timeout, zod validation, labelled `fallback` response, `GEMINI_MODEL` recorded in `docs/DECISIONS.md` (`D-011`: `gemini-2.5-flash`).
  - Round 1 caught `@google/genai` in `index.html` importmap (`D-1`); fixed under CTM approval `D-025` in `8734c31` and passed round 2 (`0` matches in `dist/`).
- **T-024 (`lib/notify.ts`)**:
  - `notifyCircle(circleId, alert)` redacted log seam called once per newly created alert from `lib/ingest.ts`.

---

## 4. Verification & Live Browser Check

- **Automated Suite (`npm run verify`):**
  - `npm run typecheck`: `0` errors
  - `npm run build`: exit `0`
  - `npm test`: `5` test files, `37/37` tests passed
  - `npm run test:rules`: `1` test file, `7/7` tests passed in Firestore emulator
- **Live Browser Check (`http://localhost:5174/` via `npm run dev`):**
  - Logged in with `sadatsahafxyz@gmail.com` / `demo123`: Firebase client auth succeeded, then `POST /api/bootstrap` returned `HTTP 404` because `vite` (`npm run dev`) does not serve `/api/*` Vercel functions (`vercel` CLI is not installed/linked yet — part of **M3 / T-031**).
  - Also observed a UX gap in `App.tsx`: `dataError` set during `onAuthStateChanged` is not rendered while `currentView === 'AUTH'`.

---

## 5. Next Steps (M3 — Deploy & Integrate)

1. Optional quick UX fix in `App.tsx` to display `dataError` on the `'AUTH'` screen if `/api/bootstrap` fails.
2. **T-030**: Firebase production setup (Auth providers, authorized domains, service account key in Vercel env, deploy `firestore.rules`).
3. **T-031**: Vercel project import, env vars, CORS (`ALLOWED_ORIGINS`), deploy `main`.
4. **T-032 – T-034**: Production `S-01…S-15` smoke run, UI dev merge, freeze & tag `base-v1`.
