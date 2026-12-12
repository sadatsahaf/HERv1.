# db.md — Firestore Model, Rules, Bootstrap

Cloud Firestore, production mode. The model is **circle-based** and **server-owned for telemetry** so hackathon-day work never needs a migration.

## 1. Collections

```
users/{uid}                                     profile + settings + defaultCircleId
users/{uid}/pushTokens/{token}                  FCM tokens (stored only; delivery is backlog)
circles/{circleId}                              care circle: ownerUid, memberUids[]
circles/{circleId}/patients/{patientId}         patient snapshot (+ capped history arrays)
circles/{circleId}/patients/{patientId}/readings/{readingId}   raw telemetry history (server-only)
circles/{circleId}/alerts/{alertId}             alerts (server-created)
circles/{circleId}/devices/{deviceId}           device summary for display
deviceIndex/{deviceId}                          device → {circleId, patientId}  (server-only)
```
Circle id is deterministic: `circle-{uid}` (idempotent bootstrap).

## 2. Document shapes (see `types.ts`; keep existing field names so views don't change)

### `users/{uid}`
`id, name, email, avatarUrl, plan:'FREE', joinedDate, settings, defaultCircleId, isSeeded, seedVersion`
- Client may write: `name, avatarUrl, settings`. **Server-only:** `defaultCircleId, isSeeded, seedVersion`. No `role`.
- `settings`: `{ notifications:true, emailReports:true, locationHistory:true, darkMode:true, units:'metric' }` (defaults).

### `circles/{cid}`
`ownerUid, memberUids: string[], name, createdAt`. Client read-only. (Invites/multi-member is backlog; `memberUids` already supports it.)

### `circles/{cid}/patients/{pid}`
Existing `MonitoredIndividual` fields: `id, name, age, condition, photoUrl, location{lat,lng}, locationHistory[], safeZones[], vitals{heartRate,oxygenLevel,stressLevel,batteryLevel,lastSync}, status, notes, noteHistory[], device{…}` plus **new**: `circleId, geofenceState ('INSIDE'|'OUTSIDE'|'UNKNOWN'), lastEvent {type:'SOS'|'FALL', ts}|null, updatedAt`.
- **Server writes:** `location, locationHistory (ring buffer, ≤ 50), vitals, status, geofenceState, lastEvent, device, updatedAt`.
- **Client writes:** `safeZones, notes, noteHistory` only (`noteHistory` capped at 200 by the client; doc limit is 1 MiB).
- Never write `undefined` (`ignoreUndefinedProperties` is on as a safety net).

### `…/readings/{readingId}` (server-only)
id = reading timestamp in ms (idempotent `set`). `{ ts, location?{lat,lng}, vitals?{heartRate,oxygenLevel,stressLevel}, batteryLevel?, event?, receivedAt }`. Retention/TTL is backlog.

### `…/alerts/{alertId}` (server-created)
`id, patientId, type ('GEOFENCE'|'VITALS'|'BATTERY'|'FALL'|'SOS'|'SYSTEM'), message, timestamp, severity ('SAFE'|'WARNING'|'DANGER'), read, createdAt`.
Ids are deterministic (`backend.md` §6): e.g. `geofence-p3-1765350000000`, `vitals-hr-p2-5883500` (cooldown bucket). Client may change **only** `read`.

### `…/devices/{deviceId}`
`deviceId, patientId, modelName, firmwareVersion, connectionStatus, signalStrength, lastPairDate, lastSeenAt, batteryLevel, keyVersion, revoked`. Client read-only.

### `deviceIndex/{deviceId}` (server-only)
`{ circleId, patientId }`. Lets `/api/ingest` find a device from its id alone. Clients have no access.

## 3. Device keys (no secrets stored)
`key = HMAC-SHA256(DEVICE_KEY_SECRET, "{deviceId}:{keyVersion}")` (hex). The server recomputes and compares in constant time. Rotation = bump `keyVersion`; revoke = `revoked:true`. `scripts/device-key.ts <deviceId>` prints a key for a team member who holds the secret.

## 4. Seed (content unchanged from the repo, moved to `seed/seedData.ts`)

| Patient | id | Age | Condition | Status | Device |
|---|---|---|---|---|---|
| Grandma Jo | `p1` | 78 | Alzheimer's | SAFE | GH-X1-8839 |
| Timmy | `p2` | 9 | Autism | WARNING | GW-KIDS-221 |
| Grandpa Art | `p3` | 82 | Dementia | DANGER | GH-X2-9901 (DISCONNECTED) |

Alerts `a1` (p2, VITALS, WARNING) and `a2` (p3, GEOFENCE, DANGER), both unread. Timestamps are relative to seed time. Each patient has a circle safe zone near its location so the simulator's `wander` scenario has a zone to cross.

## 5. Bootstrap and reset (server, idempotent)
- **Bootstrap** — in one Admin SDK transaction: `create()` `circles/circle-{uid}` (fails harmlessly if present → `created:false`), batch-write patients/alerts/devices/`deviceIndex`, set `users/{uid}.defaultCircleId`, `isSeeded:true`, `seedVersion:1`. Parallel calls converge on exactly one circle.
- **Reset** (`ALLOW_RESET=true` only) — delete the caller's circle subtree and `deviceIndex` entries for its devices, then bootstrap again. Safe to run twice; never touches another user.

## 6. Security rules (`firestore.rules`)

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isMember(cid) {
      return signedIn() &&
        request.auth.uid in get(/databases/$(database)/documents/circles/$(cid)).data.memberUids;
    }

    match /users/{uid} {
      allow read: if signedIn() && request.auth.uid == uid;
      allow create: if signedIn() && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['id','name','email','avatarUrl','plan','joinedDate','settings']);
      allow update: if signedIn() && request.auth.uid == uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['name','avatarUrl','settings']);
      match /pushTokens/{token} {
        allow read, write: if signedIn() && request.auth.uid == uid;
      }
    }

    match /circles/{cid} {
      allow read: if isMember(cid);
      allow write: if false;

      match /patients/{pid} {
        allow read: if isMember(cid);
        allow update: if isMember(cid)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['safeZones','notes','noteHistory']);
        allow create, delete: if false;
        match /readings/{rid} { allow read: if isMember(cid); allow write: if false; }
      }
      match /alerts/{aid} {
        allow read: if isMember(cid);
        allow update: if isMember(cid)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['read']);
        allow create, delete: if false;
      }
      match /devices/{did} { allow read: if isMember(cid); allow write: if false; }
    }

    match /deviceIndex/{id} { allow read, write: if false; }
  }
}
```
The Admin SDK bypasses rules, so server writes are unaffected. `T-011` tests every allow/deny above.

## 7. Indexes
None required for the base: queries are single-collection with at most a single-field `orderBy`. If Firestore reports an index requirement, add it to `firestore.indexes.json` and log the decision.

## 8. Notes
Data is fictional. Recovery path is **reset**. Readings grow with telemetry; retention/TTL is hackathon-day backlog.
