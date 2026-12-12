# hackathon-day.md — Fine-Tuning Playbook (Mon 14 Dec)

The base structure is frozen as tag `base-v1`. Today's work is **tuning and extension on top of it**, not re-architecture. The loop protocol and the scribe still apply.

## 1. Rules for the day
1. Branch from `base-v1`: `hackathon/<topic>`. One topic per branch.
2. **Do not change** the data model (`db.md`), rules (`firestore.rules`), the device auth scheme, or service signatures without a CTM decision — the UI dev and the simulator depend on them.
3. Every change still goes through build → independent verify → regress; run `npm run verify` before every merge.
4. Placeholders stay labelled until someone with domain knowledge replaces them. No medical claims.
5. Merge to `main` only after the S-suite passes on a preview deployment.

## 2. Tuning seams — where each thing is tuned

| To tune… | Edit | Verified by |
|---|---|---|
| Heart-rate / SpO₂ / stress / battery ranges, cooldowns, event hold | `config/thresholds.ts` | evaluator unit tests (update expected values), S-11 |
| Geofence logic (hysteresis, GPS-accuracy tolerance, zone shapes) | `lib/evaluator.ts` | unit tests + S-10 |
| Alert wording and severity mapping | `lib/evaluator.ts` (messages) | unit tests |
| AI prompt, tone, output | `lib/analyze.ts` (prompt text only) | S-12 + a manual read of 3 outputs |
| Seed people, zones, alert history | `seed/seedData.ts` | S-04, S-07 |
| Simulator paths and scenarios | `scripts/simulate.ts` | S-10, S-11 |
| Push delivery | `lib/notify.ts` + `users/{uid}/pushTokens` | new test, then S-suite |
| UI, map tiles, copy | UI dev's files | UI dev's checks + S-02…S-07 |

## 3. Extension backlog (pick by value, smallest first)
1. Threshold tuning with real domain input; hysteresis to stop boundary flapping.
2. Offline detection (scheduled check using `deviceStatus()` + `staleAfterSec`).
3. FCM push delivery through `notifyCircle`.
4. Circle invites and multi-member UX (`memberUids` already supports it; add an invite collection and a server endpoint).
5. History/trend views from `readings`; retention/TTL.
6. Server endpoint for clear-all/group alerts; key rotation UI (`keyVersion`).
7. Real device protocol (MQTT/HTTPS from hardware) using the same `/api/ingest` contract.
8. Payments / plan enforcement.

## 4. Known limits of the base (say so honestly)
Detection uses placeholder thresholds and simple geometry; there is no offline detection, push delivery, invite flow or retention policy yet; device pairing in the UI is simulated, real devices use the ingest API; the rate limit and AI limit are best-effort on serverless.

## 5. Morning checklist
- [ ] `base-v1` deploys cleanly; production S-suite spot check (S-02, S-04, S-10)
- [ ] Scribe running; `logs/AUDIT.md` has no open gaps
- [ ] Branches created; owners per topic assigned; verifier available
- [ ] Simulator works from a teammate's machine
