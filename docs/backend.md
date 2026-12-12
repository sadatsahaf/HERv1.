# backend.md — APIs, Evaluator, Environment, Contracts

## 1. Common conventions (all `/api/*` handlers)
- Vercel serverless functions in `api/`, thin: parse → authenticate → call `lib/` → respond.
- **User endpoints** (`bootstrap`, `reset`, `analyze`): `Authorization: Bearer <Firebase ID token>`, verified with the Admin SDK, then circle membership checked where a `circleId` is involved. **Device endpoint** (`ingest`): `x-device-id` + `x-device-key`.
- JSON in/out. Bodies validated with zod; unknown fields rejected; max body 4 KB (`ingest`), 2 KB (others).
- CORS: allow only origins in `ALLOWED_ORIGINS`; handle `OPTIONS`.
- Error shape: `{ "error": { "code": "unauthorized" | "forbidden" | "not_found" | "invalid_request" | "rate_limited" | "method_not_allowed" | "internal", "message": "…" } }`. Never include stack traces, tokens or keys.

## 2. Client first-run flow (after T-004)
```
onAuthStateChanged(user)
 ├─ none → AUTH
 └─ user → getUserProfile → (missing) createUserProfile(user)   // no role
          → POST /api/bootstrap → { circleId, created }
          → subscribe circles/{circleId}/patients and /alerts → DASHBOARD
logout → unsubscribe all → clear state → AUTH
```
Providers: Email/Password, Google. A bootstrap failure is shown as an error state — there is **no mock fallback**.

## 3. Client error model
`DataError { code, message, cause? }` with codes `permission-denied | unavailable | not-found | invalid-argument | unknown`. Writes throw; subscriptions call `onError`.

## 4. `POST /api/bootstrap` · `POST /api/reset`
- **bootstrap** → `200 { "circleId": "circle-<uid>", "created": true|false }`. Idempotent (see `db.md` §5).
- **reset** → `200 { "circleId": "…", "reset": true }`; `403` unless `ALLOW_RESET=true`. Caller's own circle only.

## 5. `POST /api/ingest` (device → server)

**Headers:** `x-device-id`, `x-device-key`, `Content-Type: application/json`.
**Body (all optional except at least one of location/vitals/batteryLevel/event):**
```json
{ "ts": "2026-12-13T10:00:00Z",
  "location": { "lat": 23.8759, "lng": 90.3795 },
  "vitals": { "heartRate": 82, "oxygenLevel": 97, "stressLevel": 30 },
  "batteryLevel": 64,
  "event": "SOS" }
```
**Validation:** lat −90…90, lng −180…180, heartRate 0…250, oxygenLevel 0…100, stressLevel 0…100, batteryLevel 0…100, `event` ∈ {`SOS`,`FALL`}; `ts` accepted only within ±24 h of server time, otherwise the server time is used.

**Steps:**
1. Method/size/schema checks → 400/405.
2. `deviceIndex/{deviceId}` lookup → 404 if absent; load `devices/{deviceId}`; `revoked` → 403.
3. Recompute the derived key; constant-time compare → 401 on mismatch.
4. Best-effort rate limit: reject (`429`) if the device's `lastSeenAt` is < 500 ms ago.
5. Transaction: read patient → `evaluateReading` (§6) → `set` `readings/{tsMs}` → update patient snapshot (`location`, `locationHistory` ring buffer ≤ 50, `vitals` incl. `lastSync`, `status`, `geofenceState`, `lastEvent`, `device` summary, `updatedAt`) → create each alert **only if absent** (deterministic id) → update `devices/{deviceId}` (`lastSeenAt`, `batteryLevel`, `connectionStatus:'CONNECTED'`).
6. After commit, call `notifyCircle` once per **newly created** alert (§10).

**Response 200:** `{ "status": "SAFE|WARNING|DANGER", "alertsCreated": ["geofence-p3-…"], "deduped": 0 }`.
**Idempotency:** the same reading re-sent changes nothing and creates no extra alert.

## 6. Evaluator (`lib/evaluator.ts`) and thresholds (`config/thresholds.ts`)

Pure functions, no I/O. `evaluateReading(prevPatient, reading, thresholds, nowMs)` → `{ geofenceState, status, alerts[] }`.

**Placeholder thresholds — not clinical guidance; tuned on hackathon day:**
```ts
export const THRESHOLDS = {
  heartRate:   { low: 45, high: 120 },          // bpm
  oxygenLevel: { low: 92, critical: 88 },       // %
  stressLevel: { high: 80 },                    // 0–100
  battery:     { low: 20, critical: 10 },       // %
  eventHoldSec: 600,                            // SOS/FALL keep status DANGER this long
  cooldownSec: { VITALS: 300, BATTERY: 900 },   // per condition bucket
  locationHistoryMax: 50,
  staleAfterSec: 300,                           // used by deviceStatus() helper
};
```

**Rules**
| Condition | Alert | Severity | Id |
|---|---|---|---|
| Geofence: previous state INSIDE or UNKNOWN → now OUTSIDE (needs ≥ 1 zone) | `GEOFENCE` "<name> has left a safe zone" | DANGER | `geofence-{pid}-{tsMs}` |
| Back inside | no alert; state → INSIDE | — | — |
| HR above high / below low | `VITALS` | WARNING | `vitals-hr-{pid}-{floor(tsMs/cooldown)}` |
| SpO₂ below low / below critical | `VITALS` | WARNING / DANGER | `vitals-spo2-{pid}-{bucket}` |
| Stress above high | `VITALS` | WARNING | `vitals-stress-{pid}-{bucket}` |
| Battery ≤ low / ≤ critical | `BATTERY` | WARNING / DANGER | `battery-{level}-{pid}-{bucket}` |
| `event: SOS` | `SOS` | DANGER | `sos-{pid}-{tsMs}` |
| `event: FALL` | `FALL` | DANGER | `fall-{pid}-{tsMs}` |

**Zones:** circle (`center`/`radius` metres via haversine) or polygon (ray casting). Inside = inside **any** zone.
**Status** is recomputed every reading: `DANGER` if OUTSIDE, or an SOS/FALL within `eventHoldSec`, or SpO₂ critical, or battery critical; else `WARNING` if any vitals/battery condition is out of range; else `SAFE`.
Because ids are deterministic, a retried reading or a repeated condition within its cooldown bucket cannot create a duplicate.

## 7. `POST /api/analyze`
**Request:** `{ "circleId": "…", "patientId": "…" }` + Bearer token. **The server loads the patient** (the client cannot inject data).
**Steps:** verify token → `requireMember` → load patient (404 if missing) → build the minimal payload → Gemini (JSON mode) → validate → respond.

**Minimal payload to the model:** `name, age, condition, status, geofenceState, notes (truncated to 500 chars), vitals{heartRate, oxygenLevel, stressLevel, batteryLevel}`. **Never:** coordinates, photo URLs, ids, emails.

**Response 200:** `{ "summary": "…", "threatAnalysis": "…", "recommendations": ["…","…","…"], "source": "gemini" | "fallback" }`.
**Prompt:** HERCULES caregiver-safety assistant, **not a doctor**; no diagnosis/treatment; exactly 3 practical recommendations; one line that insights are informational. Prompt text lives only in `lib/analyze.ts`.
**Failure handling:** any Gemini error/timeout (15 s)/invalid JSON → `200` with the canned fallback (`source:"fallback"`):
```json
{ "summary": "Automated insight is unavailable right now.",
  "threatAnalysis": "Review vitals and location manually.",
  "recommendations": ["Check on the person directly.","Confirm the device is charged and connected.","Contact their doctor if you are concerned."],
  "source": "fallback" }
```
Statuses: 401 / 403 / 404 / 400 / 405 / 429 (soft limit ≤ 10 per minute per user, best effort).
Model id comes from `GEMINI_MODEL`; the builder confirms a current valid id in official docs at T-023 and records it in `logs/DECISIONS.md`.

## 8. Environment variables

| Name | Where | Secret | Purpose |
|---|---|---|---|
| `VITE_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | client build | no (public web config) | Firebase client init |
| `VITE_API_BASE_URL` | client build | no | optional API origin (default same-origin) |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | server only | **yes** | Admin SDK (service account) |
| `GEMINI_API_KEY` | server only | **yes** | Gemini |
| `GEMINI_MODEL` | server only | no | model id (decision logged) |
| `DEVICE_KEY_SECRET` | server only (+ team machines for the simulator) | **yes** | derives device keys |
| `ALLOWED_ORIGINS` | server only | no | comma-separated CORS origins |
| `ALLOW_RESET` | server only | no | `true` enables `/api/reset` (demo/hackathon) |

Never prefix a secret with `VITE_`. `.env` is git-ignored; commit only `.env.example`. `FIREBASE_PRIVATE_KEY` newlines are stored as `\n` and restored in `lib/firebaseAdmin.ts`.

## 9. Service contract (stable — the UI dev depends on it) and UI contract

```ts
// authService (unchanged except as noted)
signInWithGoogle(), register(email, pass), login(email, pass), logout()
getUserProfile(uid): Promise<UserProfile | null>
createUserProfile(user): Promise<UserProfile>                 // no role argument

// apiClient (new) — attaches the ID token
bootstrap(): Promise<{ circleId: string; created: boolean }>
resetDemoData(): Promise<void>

// dataService (circle-aware; return shapes match the old MonitoredIndividual/Alert)
subscribeToPatients(circleId, onData, onError): Unsubscribe
subscribeToAlerts(circleId, onData, onError): Unsubscribe
updatePatient(circleId, patient): Promise<void>               // writes only safeZones/notes/noteHistory
addNote(circleId, patientId, note): Promise<void>
markAlertRead(circleId, alertId): Promise<void>
getSettings(uid) / saveSettings(uid, settings): Promise<…>

// geminiService
analyzePatientStatus(circleId, patientId): Promise<AiInsight & { source: 'gemini' | 'fallback' }>
```
**UI contract:** no `role`; every user sees everything · subscriptions can error (`onError` → non-blocking error state) · "empty" = bootstrap still running (loading state) · patient `locationHistory` is a server-maintained buffer of the last ≤ 50 points · alerts are created by the server (no client-side alert creation) · show a "simulated insight" tag when `source === 'fallback'` · wire a **Reset demo data** control (confirm step) · label buttons that have no backend behaviour · map tiles and styling are the UI dev's call; zone editing still goes through `updatePatient`.

## 10. Notify seam (`lib/notify.ts`)
`notifyCircle(circleId, alert): Promise<void>` — base implementation only logs a redacted line. Called once per newly created alert from `ingest`. FCM delivery uses `users/{uid}/pushTokens/*` and is hackathon-day backlog.
