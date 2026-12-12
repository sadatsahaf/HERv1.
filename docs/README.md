# HERCULES — Care Monitoring Platform (Base Structure)

> HERCULES helps families keep people with Alzheimer's and other memory impairments safe. This repository is the **base structure** of the platform: the working demo UI on top of a real backend architecture. Detection thresholds are **placeholders for tuning**, not clinical guidance, and the product makes **no medical claims**. All data in the project is fictional.

## What works today (base structure)
- Email and Google sign-in, automatic profile creation
- Care circles with member-only access enforced by Firestore rules
- **Server-side telemetry pipeline:** device or simulator → `/api/ingest` → evaluator → live dashboard
- Geofence, vitals, battery, SOS and fall alerts created by the server, idempotently
- Notes, safe zones, alert read-state and settings persisted
- AI insight generated server-side (Gemini) with a labelled fallback
- One-click seed and reset for demos

## What is intentionally not done yet
Threshold tuning · push delivery · invites and multi-member UX · offline-detection job · history retention · real hardware/MQTT · payments. See `docs/hackathon-day.md`.

## Architecture
```
React SPA ── Firebase Auth ──► Firestore (read circle data; write only notes, zones, settings, alert.read)
   └─ /api/bootstrap · /api/reset · /api/analyze   (Vercel functions + Firebase Admin SDK)
Device / simulator ── /api/ingest (device key) ──► evaluator ──► readings · patient snapshot · alerts
```
Details: `docs/db.md`, `docs/backend.md`.

## Getting started
```bash
git clone https://github.com/sadatsahaf/HERv1..git
cd HERv1.
npm install
cp .env.example .env        # fill in values (see docs/backend.md §8)
vercel dev                  # serves the app and /api/*
```
Simulate a device (needs `DEVICE_KEY_SECRET`):
```bash
npm run simulate -- --device GH-X2-9901 --scenario wander
```

## Scripts
`npm run typecheck` · `npm test` · `npm run test:rules` · `npm run build` · `npm run verify` (all of them).

## Security notes
Secrets (`GEMINI_API_KEY`, the Firebase service-account key, `DEVICE_KEY_SECRET`) are **server-side only** and must never use a `VITE_` prefix. Clients cannot write readings, status or alerts; this is enforced by rules and tests.

## Project documentation
`docs/` holds the plan, task board, rules for contributors and agents (`instructions.md`, `loop-protocol.md`, `scribe.md`), data model, API specs, deployment and verification.

## License
Private — Hercules Startup Project. All rights reserved.
