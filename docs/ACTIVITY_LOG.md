# ACTIVITY_LOG.md — Append-only. Do not edit past entries.

Format: see `scribe.md` §3. Entries below the line "pre-scribe backfill" were reconstructed by the CTM from the planning conversation of 10 Dec 2026 so the record starts complete. Live entries begin when the scribe starts.

## Pre-scribe backfill (2026-12-10)

### EVT-20261210-ctm-001
- time: 2026-12-10 (exact time not recorded)
- agent: ctm
- task: PLAN
- phase: NOTE
- intent: understand current repo state before planning
- action: cloned `github.com/sadatsahaf/HERv1.`, ran `npm install`, `npx tsc --noEmit`, `vite build`, booted dev server
- files: none
- evidence: `tsc` 13 errors; `vite build` OK (1.07 MB single chunk); dev server HTTP 200
- next: audit source for behaviour vs README claims

### EVT-20261210-ctm-002
- time: 2026-12-10
- agent: ctm
- task: PLAN
- phase: NOTE
- intent: verify README/issues.md claims against code
- action: grepped for breach math, live updates, SOS triggers, role refs, env use, vite config
- files: `App.tsx`, `services/*`, `vite.config.ts`, `types.ts`, components
- evidence: no distance/point-in-polygon code; no live update loop; breach alert only when last history point already typed `GEOFENCE_BREACH`; `vite.config.ts` defines `process.env` = whole env; Gemini key read from `VITE_GEMINI_API_KEY`; role references listed in plan.md F-07
- next: classify findings F-01…F-14

### EVT-20261210-ctm-003
- time: 2026-12-10
- agent: ctm
- task: PLAN
- phase: DECISION
- intent: fix scope against the 14 Dec deadline
- action: scope set to demo (preseeded data), backend-only; UI/UX owned by external dev; role selection removed
- files: none
- evidence: see DECISIONS D-001, D-003, D-004
- next: produce documentation set

### EVT-20261210-ctm-004
- time: 2026-12-10
- agent: ctm
- task: PLAN
- phase: DECISION
- intent: choose base code
- action: base = GitHub repo `main`; any other build is discarded
- files: none
- evidence: see DECISIONS D-002
- next: write plan, tasks, rules, loop protocol, scribe spec

### EVT-20261210-ctm-005
- time: 2026-12-10
- agent: ctm
- task: PLAN
- phase: NOTE
- intent: establish process
- action: adopted loop engineering (builder → independent verifier → fix → re-verify) and an always-on scribe; all documents in markdown
- files: `loop-protocol.md`, `scribe.md`, `agents.md`
- evidence: documents written
- next: await CTM answers to open items O-1…O-4, then start T-001

## Live log (scribe appends below)

### EVT-20261212-ctm-006
- time: 2026-12-12 (exact time not recorded — pre-scribe backfill)
- agent: ctm
- task: PLAN
- phase: DECISION
- intent: correct scope after CTM feedback (demo already exists ~9 months; target is a strong base, tuning on hackathon day)
- action: replaced demo-hardening plan with base-structure plan; documents rewritten (plan, tasks, instructions, db, backend, deploy, verification); `demo-script.md` removed, `hackathon-day.md` added
- files: all docs in `hercules-docs/`
- evidence: DECISIONS D-012…D-018; task IDs cross-referenced
- next: start the scribe, then T-001…T-005 on Sat 12 Dec

### EVT-20261212T0734Z-builder-infra-001
- time: 2026-12-12T07:34Z (Dhaka UTC+6: 13:34)
- agent: builder-infra
- task: T-001, T-002, T-003, T-004, T-005, T-006
- phase: SELF-CHECK
- intent: complete M0 foundation (scripts, env template, CI, build fix, env leakage fix, role removal, Apple sign-in removal, Antigravity agent config install)
- action: unstaged `.env` from git index; updated `package.json` with approved deps and `typecheck`/`test`/`test:rules`/`verify`/`simulate` scripts; created `.env.example`, `.github/workflows/ci.yml`, `vite-env.d.ts`; updated `README.md`, `.gitignore`, `vite.config.ts`; removed role selection and Apple sign-in from `types.ts`, `services/authService.ts`, `components/PatientCard.tsx`, `components/MapWidget.tsx`, `App.tsx`; installed Antigravity rules/skills/workflows into `.agents/`.
- files: `package.json`, `package-lock.json`, `.env.example`, `.github/workflows/ci.yml`, `README.md`, `.gitignore`, `vite.config.ts`, `vite-env.d.ts`, `types.ts`, `services/authService.ts`, `components/PatientCard.tsx`, `components/MapWidget.tsx`, `App.tsx`, `.agents/rules/*`, `.agents/skills/*`, `.agents/workflows/*`
- evidence: `npm run typecheck` exit 0 (0 errors); `npm run build` exit 0 (`dist/assets/index-T-_pktQ3.js`); `npm test` exit 0; `Select-String` on `App.tsx`, `types.ts`, `services/*.ts`, `components/*.tsx` for `UserRole|ROLE_SELECTION|userRole|isStandardUser|\.role\b|signInWithApple` returned 0 matches; `Select-String` on `dist/assets/*.js` for `GEMINI_API_KEY|FIREBASE_PRIVATE_KEY|DEVICE_KEY_SECRET` returned 0 matches.
- next: ready for independent verification of M0 (T-001..T-006) or proceed to M1 (T-010..T-014)

### EVT-20261212T0758Z-verifier-001
- time: 2026-12-12T07:58Z (Dhaka UTC+6: 13:58)
- agent: verifier
- task: T-001, T-002, T-003, T-004, T-005, T-006
- phase: VERDICT
- intent: independently verify M0 foundation tasks (round 1) against docs/tasks.md and docs/verification.md
- action: ran npm run typecheck, npm run build, npm test, git status/branch-a/log, secret scan grep, role leftover grep, Apple sign-in grep, T-003 canary build test (SECRET_CANARY_123 in .env), inspected .env.example vs docs/backend.md §8, and listed .agents/ files.
- files: docs/ACTIVITY_LOG.md
- evidence: typecheck exit 0; build exit 0; vitest exit 0 (no test files yet); canary SECRET_CANARY_123 absent from dist; dist process.env/secret grep 0 hits; secret scan 0 hits; role grep 0 hits; Apple provider/UI grep 0 hits (only Icons.Apple in UI-owned constants.tsx); T-001 FAIL on git branch check (`On branch master`, `No commits yet`, no `main` or `develop` branch).
- next: builder-infra to commit base on `main` and create `develop` branch from `main` (D-1), then re-verify T-001; T-002..T-006 PASS.

### EVT-20261212T0800Z-builder-infra-002
- time: 2026-12-12T08:00Z (Dhaka UTC+6: 14:00)
- agent: builder-infra
- task: T-001
- phase: FIX
- intent: fix D-1 (create main and develop branches)
- action: renamed `master` to `main`, committed M0 base (excluding `.env`, `dist/`, `node_modules/`), and created `develop` branch from `main`.
- files: none (git branch/commit state)
- evidence: `git branch -a` shows `main` and `develop`
- next: re-verify T-001 round 2 with independent verifier

### EVT-20261212T0803Z-verifier-002
- time: 2026-12-12T08:03Z (Dhaka UTC+6: 14:03)
- agent: verifier
- task: T-001
- phase: VERDICT
- intent: re-verify T-001 round 2 after D-1 fix (main and develop branches created)
- action: ran git status, git branch -a, git log -n 2 --oneline, npm run typecheck, npm run build, npm test, and secret scan grep on develop @ 8b4c706.
- files: docs/ACTIVITY_LOG.md
- evidence: git status clean on develop; branches main and develop present; commit 8b4c706 references EVT-20261212T0800Z-builder-infra-002; typecheck exit 0; build exit 0; vitest exit 0; secret scan 0 real secret matches (only regex string in integration/tasks.md:12).
- next: T-001 PASS (M0 complete, ready for M1).

### EVT-20261212T0806Z-builder-data-001
- time: 2026-12-12T08:06Z (Dhaka UTC+6: 14:06)
- agent: builder-data
- task: T-010, T-011, T-012, T-013, T-014
- phase: PLAN
- intent: implement M1 Data Foundation (shared types, Firestore rules + emulator tests, Admin SDK + auth/HTTP helpers, bootstrap/reset endpoints + seed, circle-aware client dataService + App wiring)
- action: planning M1 steps in order: T-010 (types.ts), T-011 (firestore.rules, firestore.indexes.json, firebase.json, tests/rules.test.ts), T-012 (lib/firebaseAdmin.ts, lib/http.ts, lib/auth.ts + unit tests), T-013 (seed/seedData.ts, lib/bootstrap.ts, api/bootstrap.ts, api/reset.ts, services/apiClient.ts), T-014 (firebaseConfig.ts, services/dataService.ts, App.tsx)
- files: none
- evidence: n/a — planning
- next: implement T-010 in types.ts

### EVT-20261212T0818Z-builder-data-002
- time: 2026-12-12T08:18Z (Dhaka UTC+6: 14:18)
- agent: builder-data
- task: T-010, T-011, T-012, T-013, T-014
- phase: SELF-CHECK
- intent: verify M1 Data Foundation implementation before independent verification
- action: ran `npm run verify` (`typecheck` + `build` + `test` + `test:rules`)
- files: `types.ts`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `vitest.config.ts`, `vitest.rules.config.ts`, `package.json`, `tests/rules.test.ts`, `lib/firebaseAdmin.ts`, `lib/http.ts`, `lib/auth.ts`, `tests/auth.test.ts`, `seed/seedData.ts`, `lib/bootstrap.ts`, `api/bootstrap.ts`, `api/reset.ts`, `services/apiClient.ts`, `tests/bootstrap.test.ts`, `firebaseConfig.ts`, `services/dataService.ts`, `App.tsx`
- evidence: `npm run verify` exited 0 (`typecheck` 0 errors; `vite build` exit 0; `vitest run` 9/9 passed across `tests/auth.test.ts` and `tests/bootstrap.test.ts`; `test:rules` 7/7 passed in Firestore emulator).
- next: hand off M1 (T-010..T-014) to independent verifier


### EVT-20261219T1852Z-verifier-003
- time: 2026-12-19T18:52Z (Dhaka UTC+6: 00:52)
- agent: verifier
- task: T-010, T-011, T-012, T-013, T-014
- phase: VERDICT
- intent: independently verify M1 Data Foundation (round 1) against docs/tasks.md, docs/db.md, docs/backend.md, and docs/verification.md
- action: ran `npm run verify` (`typecheck`, `build`, `test`, `test:rules`), checked `git diff 096466f..HEAD --stat`, ran `git grep` for `any` in `api/ lib/ services/`, secrets, role leftovers, and mock fallbacks (`INITIAL_PATIENTS|INITIAL_ALERTS`), diffed `docs/db.md` §2 vs `types.ts` field-for-field, and inspected `firestore.rules`, `lib/firebaseAdmin.ts`, `lib/http.ts`, `lib/auth.ts`, `seed/seedData.ts`, `lib/bootstrap.ts`, `api/bootstrap.ts`, `api/reset.ts`, `services/apiClient.ts`, `firebaseConfig.ts`, `services/dataService.ts`, and `App.tsx`.
- files: `docs/ACTIVITY_LOG.md`
- evidence: `npm run verify` exited 0 (`typecheck` 0 errors; `vite build` exit 0, `dist/assets/index-ByaC0z29.js`; `vitest run` 9/9 passed across `tests/auth.test.ts` (6) and `tests/bootstrap.test.ts` (3); `test:rules` 7/7 passed in Firestore emulator); `git grep` for `\bany\b` in `api/ lib/ services/` returned 0 hits; `git grep` for `INITIAL_PATIENTS|INITIAL_ALERTS` in `services/ App.tsx` returned 0 hits; secret scan and role leftover grep returned 0 code hits; `git diff 096466f..HEAD --stat` confirmed 0 UI-owned files touched.
- next: T-010, T-011, T-012, T-013, T-014 all PASS (M1 complete, ready for M2).

### EVT-20261219T1855Z-builder-engine-001
- time: 2026-12-19T18:55Z (Dhaka UTC+6: 2026-12-20 00:55)
- agent: builder-engine
- task: T-020, T-021, T-022, T-023, T-024
- phase: PLAN
- intent: implement M2 Engine and AI (evaluator + thresholds, notify seam, /api/ingest, device simulator, /api/analyze + client proxy)
- action: planning M2 in order: T-020 (config/thresholds.ts, lib/evaluator.ts, tests/evaluator.test.ts), T-024 (lib/notify.ts), T-021 (lib/deviceAuth.ts, lib/ingest.ts, api/ingest.ts, tests/ingest.test.ts), T-022 (scripts/device-key.ts, scripts/simulate.ts), T-023 (lib/analyze.ts, api/analyze.ts, services/geminiService.ts, App.tsx, tests/analyze.test.ts)
- files: none
- evidence: n/a — planning
- next: implement T-020 (config/thresholds.ts, lib/evaluator.ts, tests/evaluator.test.ts)

### EVT-20261219T1857Z-builder-engine-002
- time: 2026-12-19T18:57Z (Dhaka UTC+6: 2026-12-20 00:57)
- agent: builder-engine
- task: T-020, T-021, T-022, T-023, T-024
- phase: SELF-CHECK
- intent: verify M2 Engine and AI implementation before independent verification
- action: ran `npm run verify` (`typecheck` + `build` + `test` + `test:rules`)
- files: `config/thresholds.ts`, `lib/evaluator.ts`, `lib/notify.ts`, `lib/deviceAuth.ts`, `lib/ingest.ts`, `api/ingest.ts`, `scripts/device-key.ts`, `scripts/simulate.ts`, `lib/analyze.ts`, `api/analyze.ts`, `services/geminiService.ts`, `App.tsx`, `docs/DECISIONS.md`, `tests/evaluator.test.ts`, `tests/ingest.test.ts`, `tests/analyze.test.ts`
- evidence: `npm run verify` exited 0 (`typecheck` 0 errors; `vite build` exit 0; `vitest run` 37/37 passed across 5 test files; `test:rules` 7/7 passed in Firestore emulator).
- next: hand off M2 (T-020..T-024) to independent verifier

### EVT-20261219T1859Z-verifier-004
- time: 2026-12-19T18:59Z (Dhaka UTC+6: 2026-12-20 00:59)
- agent: verifier
- task: T-020, T-021, T-022, T-023, T-024
- phase: VERDICT
- intent: independently verify M2 Engine and AI (round 1) against docs/tasks.md, docs/backend.md, and docs/verification.md
- action: ran `npm run verify` (`typecheck`, `build`, `test`, `test:rules`), checked `git diff 1f4bb04..HEAD --stat`, ran `git grep` for `\bany\b` in `api/ lib/ services/ config/ scripts/ seed/` and secret scan, ran `Select-String` on `dist/` for `VITE_GEMINI|@google/genai|generativelanguage|DEVICE_KEY_SECRET|GEMINI_API_KEY|FIREBASE_PRIVATE_KEY`, tested `scripts/device-key.ts` and `scripts/simulate.ts` against a closed port with `DEVICE_KEY_SECRET=test-secret-xyz`, and inspected `config/thresholds.ts`, `lib/evaluator.ts`, `lib/deviceAuth.ts`, `lib/ingest.ts`, `api/ingest.ts`, `scripts/device-key.ts`, `scripts/simulate.ts`, `lib/analyze.ts`, `api/analyze.ts`, `services/geminiService.ts`, `App.tsx`, `lib/notify.ts`, `docs/DECISIONS.md`, `index.html`, `firestore.rules`, and `tests/*.test.ts`.
- files: `docs/ACTIVITY_LOG.md`
- evidence: `npm run verify` exited 0 (`typecheck` 0 errors; `vite build` exit 0; `vitest run` 37/37 passed across 5 files including `tests/evaluator.test.ts` (20), `tests/ingest.test.ts` (4), `tests/analyze.test.ts` (4); `test:rules` 7/7 passed); `git grep` for `\bany\b` returned 0 hits; secret scan 0 code hits; `scripts/device-key.ts` exit 0 without printing secret; `scripts/simulate.ts` exit 1 on closed port without printing secret; `Select-String` on `dist/` returned 1 match at `dist/index.html:72` (`"@google/genai": "https://esm.sh/@google/genai@^1.41.0"` from `index.html:71`).
- next: T-020, T-021, T-022, T-024 PASS; T-023 FAIL (D-1: `dist/index.html:72` still contains `@google/genai` importmap entry from `index.html:71`).

### EVT-20261219T1903Z-builder-ai-001
- time: 2026-12-19T19:03Z (Dhaka UTC+6: 2026-12-20 01:03)
- agent: builder-ai
- task: T-023
- phase: FIX
- intent: fix D-1 (remove @google/genai from index.html importmap per CTM decision D-025)
- action: recorded D-025 in `docs/DECISIONS.md`, removed `"@google/genai"` line from `index.html`, ran `npm run verify` and audited `dist/`
- files: `index.html`, `docs/DECISIONS.md`
- evidence: `npm run verify` exited 0; `Get-ChildItem -Path dist -Recurse -File | Select-String -Pattern 'VITE_GEMINI|@google/genai|generativelanguage'` returned 0 matches.
- next: re-verify T-023 round 2 with independent verifier

### EVT-20261219T1904Z-verifier-005
- time: 2026-12-19T19:04Z (Dhaka UTC+6: 2026-12-20 01:04)
- agent: verifier
- task: T-023
- phase: VERDICT
- intent: re-verify T-023 round 2 after D-1 fix (removal of @google/genai from index.html importmap per D-025)
- action: ran `npm run verify` (`typecheck`, `build`, `test`, `test:rules`), ran `Select-String` on `dist/` for `VITE_GEMINI|@google/genai|generativelanguage|DEVICE_KEY_SECRET|GEMINI_API_KEY|FIREBASE_PRIVATE_KEY`, and verified `docs/DECISIONS.md` (`D-025`) and `git diff 98197f3..HEAD --stat` on `develop` @ `8734c31`.
- files: `docs/ACTIVITY_LOG.md`
- evidence: `npm run verify` exited 0 (`typecheck` 0 errors; `vite build` exit 0, `dist/index.html` + `dist/assets/index-CJKoQFLZ.js`; `vitest run` 37/37 passed across 5 files; `test:rules` 7/7 passed); `Select-String` on `dist/` returned `0` matches.
- next: T-023 PASS (all M2 tasks T-020..T-024 now PASS).

### EVT-20261225T1658Z-builder-infra-003
- time: 2026-12-25T16:58Z (Dhaka UTC+6: 22:58)
- agent: builder-infra
- task: T-030, T-031
- phase: BUILD
- intent: start M3 Firebase & Vercel setup for hercules-monitor-app-dev and he-rv1
- action: added `.firebaserc` (`hercules-monitor-app-dev`), deployed `firestore.rules` to `hercules-monitor-app-dev`, configured 10 non-secret/public env vars (`VITE_FIREBASE_*`, `FIREBASE_PROJECT_ID`, `GEMINI_MODEL`, `ALLOWED_ORIGINS`, `ALLOW_RESET`) on Vercel project `he-rv1` (`prj_l1aoge16UHhtW4XYFxuv8QvbWiSJ`) for production & preview
- files: `.firebaserc`, `memory.md`
- evidence: `npx firebase deploy --only firestore:rules --project hercules-monitor-app-dev --non-interactive` exited 0 ("Deploy complete!"); Vercel `create_project_env` returned 10 created, 0 failed.
- next: awaiting CTM to set the 4 server secrets (`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `GEMINI_API_KEY`, `DEVICE_KEY_SECRET`) in Vercel and confirm Firebase Auth/Authorized Domains checklist, then merge `develop` -> `main` and deploy.
