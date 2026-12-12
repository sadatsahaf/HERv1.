# HERCULES — Known Issues & Status

Updated 12 Dec 2026 from a verified audit of the repo. Status: **PLANNED (T-xxx)** · **ACCEPTED** (known limit of the base) · **FIXED**. Task ids refer to `docs/tasks.md`.

## Fixes planned in the base structure
| ID | Issue | Impact | Status |
|---|---|---|---|
| F-01 | `npm run build` fails: 13 `tsc` errors | cannot deploy via the build script | PLANNED (T-002) |
| F-02 | `vite.config.ts` injects the whole environment into the client bundle | any secret in `.env` would ship to browsers | PLANNED (T-003) |
| F-03 | Gemini key used in the browser; patient data sent from the client | key exposure | PLANNED (T-023) |
| F-04 | Geofence, vitals, fall and SOS events never computed; no live update path | alerts only come from seed data | PLANNED (T-020, T-021, T-022) |
| F-05 | Seeding runs on any empty non-cache snapshot | duplicate seed data | PLANNED (T-013) |
| F-06 | No Firestore rules / `firebase.json` / indexes in the repo | data unprotected by default | PLANNED (T-011) |
| F-07 | Role selection and role-based gating | unneeded complexity | PLANNED (T-004) |
| F-08 | Apple sign-in UI present but unconfigured | fails when used | PLANNED (T-005) |
| F-09 | Settings not persisted | lost on refresh | PLANNED (T-014) |
| F-11 | README env names differ from code | broken setup | PLANNED (T-001) |
| F-12 | Alert id `alert-${Date.now()}` with a 5-second dedupe window | duplicate alerts possible | PLANNED (T-021) |
| F-13 | Stale Gemini model string; docs name a different one | AI calls fail | PLANNED (T-023) |
| F-14 | Patients subscription has no error handler | permission errors invisible | PLANNED (T-014) |

## Known limits of the base (tuned or built on hackathon day)
| Item | Note |
|---|---|
| Placeholder thresholds | Not clinical guidance; tuned with domain input |
| No offline detection, push delivery, invite flow, retention policy | Backlog in `docs/hackathon-day.md` |
| Device pairing UI (F-10) | Simulated in the UI; real devices use the ingest API. Pair/Ping/Device Settings/Filter are UI-dev items |
| History arrays on the patient doc | Capped (50 points, 200 notes) because of Firestore's 1 MiB document limit; full history is in `readings` |
| Rate limits | Best-effort on serverless |

## Code quality (UI dev's domain)
- `App.tsx` is monolithic (~1,000 lines); the UI rework owns its structure.
- Tailwind CDN and the `esm.sh` importmap in `index.html` are not production-grade.
- No React error boundaries around the map/chart sections.

## Resolved
_None yet — entries move here when a task reaches PASS in `docs/logs/LOOP_LOG.md`._
