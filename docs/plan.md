# plan.md — Base Structure Plan

## 1. Objective
By **end of Sun 13 Dec 2026**, HERv1 has a **strong, verified base structure** on top of the existing demo: every feature in the README works as a real vertical slice through the production architecture. **Nothing is tuned.** On **Mon 14 Dec (hackathon day)** the team fine-tunes thresholds, prompts, UI and data on top of a base that does not need to be re-architected.

**Success = the Structure Gate in §9 passes on the production URL.**

## 2. What "strong base" means (the checklist the gate uses)
1. **Data model is final-shaped** (circle-based, server-owned telemetry) so hackathon work never needs a migration.
2. **Server owns truth:** only the server writes readings, status and alerts; clients cannot forge them (rules + tests).
3. **One real data path:** device/simulator → `/api/ingest` → evaluator → Firestore → dashboard updates live.
4. **Secrets are server-side only;** the build is clean and deployable.
5. **Every feature has a seam:** a named file/config where tuning happens (`hackathon-day.md`).
6. **Verified, logged, reproducible:** loop protocol + scribe, CI green, deploy repeatable.

## 3. Scope

| In (base structure) | Out (hackathon day or later) |
|---|---|
| Auth (email, Google), automatic profile, **no role picker** | UI/UX design, styling, map tiles (UI dev) |
| Care circle (single owner, multi-member-ready) | Invite flow, multi-member UX |
| Server-side ingest, evaluator (placeholder thresholds), alerts | Threshold/clinical tuning, ML anomaly detection |
| Device simulator + device auth (derived keys) | Real wearables / MQTT / Bluetooth |
| Live dashboard via Firestore listeners | Push delivery, SMS, email reports |
| Notes, safe zones, alert read, settings persisted | Offline-detection cron, retention/TTL |
| Gemini insight via server proxy | Payments / subscriptions, mobile app |
| Rules + tests, CI, deploy, seed/reset | Apple sign-in |

## 4. Principles
1. Extend the demo; do not rewrite it. Keep view components and the service signatures stable.
2. No silent failure; no mock fallback in the data layer.
3. Server is the only writer of telemetry, status and alerts.
4. Verified, not claimed (`loop-protocol.md`). Everything recorded (`scribe.md`).
5. Placeholders are labelled as placeholders. No medical claims.

## 5. Verified baseline (audit of the repo)

| ID | Finding | Task |
|---|---|---|
| F-01 | `npm run build` fails: 13 `tsc` errors (8× `import.meta.env` types, 5× unused imports) | T-002 |
| F-02 | `vite.config.ts` defines `process.env` = the whole environment → every env var ships in the bundle | T-003 |
| F-03 | Gemini key used in the browser; patient data sent from client | T-023 |
| F-04 | Geofence/vitals/SOS never computed; alerts only if the last history point is already typed `GEOFENCE_BREACH`; no live update loop | T-020, T-021 |
| F-05 | Seeding runs on any empty non-cache snapshot (duplicate risk) | T-013 |
| F-06 | No `firestore.rules`, `firebase.json`, indexes | T-011 |
| F-07 | Role picker + role gating in `types.ts`, `authService.ts`, `App.tsx`, `PatientCard.tsx`, `MapWidget.tsx` | T-004 |
| F-08 | Apple sign-in UI/provider unconfigured | T-005 |
| F-09 | Settings only in React state | T-014 |
| F-10 | Ping/Device Settings/Filter/Clear-all/Pair are inert or simulated | UI dev labels; Pair → simulator |
| F-11 | README env names differ from code (`FIREBASE_*` vs `VITE_FIREBASE_*`) | T-001 |
| F-12 | Alert id `alert-${Date.now()}`; 5-second dedupe window | T-021 |
| F-13 | Stale model id (`gemini-1.5-flash`); docs name another model | T-023 |
| F-14 | `subscribeToPatients` has no error handler | T-014 |

## 6. Feature slice matrix — every README feature works through the architecture

| Feature | Base slice (built by Sun) | Tuned / extended on hackathon day |
|---|---|---|
| Authentication | Email + Google, auto profile, no roles | Branding, copy |
| Care circle & access | Circle per user, `memberUids`, member-only rules | Invites, multi-member UX |
| Dashboard / patients | Live patient list from Firestore, status, vitals, battery | Layout, cards (UI dev) |
| Live location & geofence | Ingest → point-in-zone check → breach alert + status | Thresholds, hysteresis, zone shapes, real map tiles |
| Vitals monitoring | Ingest → range checks → vitals alerts with cooldown | Ranges, clinical input, trends |
| Alerts (SOS/fall/battery/geofence/vitals) | Server-created, idempotent ids, member can mark read | Severity mapping, grouping, clear-all |
| Device management | Devices per circle, derived keys, simulator, last-seen/battery | Real pairing UX, rotation, offline cron |
| Care notes | Persist + history on patient doc (capped) | Attachments, authorship |
| AI insight | `/api/analyze`: membership check, minimal payload, validated JSON, fallback | Prompt tuning, trends |
| Settings | Persisted per user | Delivery wiring |
| Notifications | Token registration + `notify()` interface (stub) | FCM delivery |
| Subscription plans | `plan` field only | Payments |

## 7. Architecture

```
Browser SPA (UI dev) ──Firebase Auth──►  Firestore (client: read circle data; write only notes, zones, settings, alert.read)
      │  Bearer ID token
      ├─ POST /api/bootstrap ─ create circle + seed (idempotent)          ┐
      ├─ POST /api/reset     ─ restore seed (guarded)                      │ Vercel serverless
      └─ POST /api/analyze   ─ membership check → Gemini → JSON            │ + Firebase Admin SDK
Device / simulator ─ POST /api/ingest (x-device-id, x-device-key) ────────┘
        validate → verify device key → write reading → evaluate (lib/evaluator) → update patient snapshot → upsert alerts
```

## 8. Workstreams

| Stream | Agent | Tasks |
|---|---|---|
| Foundation, deploy | `builder-infra` | T-001–T-003, T-030–T-034 |
| Auth | `builder-auth` | T-004, T-005 |
| Data model, rules, bootstrap, client data layer | `builder-data` | T-010–T-014 |
| Engine (evaluator, ingest, simulator, notify stub) | `builder-engine` | T-020–T-022, T-024 |
| AI | `builder-ai` | T-023 |
| Independent checking | `verifier` | every task |
| Recording | `scribe` | everything |
| Integration | CTM + `verifier` | T-033 |

## 9. Schedule (Dhaka)

| Day | Goal | End-of-day gate |
|---|---|---|
| **Sat 12 Dec** | M0 foundation + M1 data foundation (T-001–T-014) | `npm run verify` green; rules tests green; bootstrap idempotent; client reads circle data |
| **Sun 13 Dec** | M2 engine (T-020–T-023, T-024 if ahead) + M3 deploy/integrate (T-030–T-034) | **Structure Gate** passed on production; tag `base-v1` |
| **Mon 14 Dec** | Hackathon: tune and extend per `hackathon-day.md` | — |

**Cut line:** if behind by Sun 12:00, drop in this order — T-024, extra simulator scenarios, CI workflow (T-001 part), T-014 settings persistence. Never cut verification, rules, ingest, or the evaluator.

## 10. Structure Gate (go / no-go, Sun 13 Dec night)
On the production URL, twice, with two fresh accounts:
- [ ] `verification.md` S-01…S-15 all PASS
- [ ] Simulator `wander` scenario produces exactly one geofence alert and the status recovers when back inside (S-10)
- [ ] Client cannot forge readings/alerts; cross-circle access denied (S-08)
- [ ] No secrets or service-account material in `dist` (S-14)
- [ ] CI/`verify` green; deploy reproducible from `main`
- [ ] `hackathon-day.md` seams exist (thresholds file, prompt, seed, scenarios)
- [ ] Scribe audit shows **0 open gaps**

## 11. Risks

| Risk | Mitigation |
|---|---|
| Two days is tight | Cut line (§9); P0/P1 split in `tasks.md`; parallel builders on disjoint files |
| UI dev and backend collide in `App.tsx` | Ownership map, tiny commits, daily merge to `develop`; dataService keeps return shapes |
| Rules block legitimate writes / allow forged ones | Emulator rules tests (T-011) + S-08 |
| Admin credentials mishandled | Env-only service account, never `VITE_`, bundle audit S-14 |
| Gemini/model drift | Model from env, fallback response, decision logged |
| Agents "mark done" without proof | Independent verifier, evidence standard, scribe audit |

## 12. Change control
Scope changes go through the CTM and `logs/DECISIONS.md`. Agents never expand scope.
