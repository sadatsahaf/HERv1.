# deploy.md — Setup, Release, Rollback

## 1. Prerequisites
Node ≥ 18, npm, Git, Firebase CLI (`npm i -g firebase-tools`), Vercel CLI (`npm i -g vercel`), Java (Firestore emulator for `test:rules`).

## 2. Firebase console checklist (T-030) — tick each, log evidence
- [ ] Project chosen; web app registered; web config copied into `VITE_FIREBASE_*`
- [ ] **Authentication:** Email/Password **on**, Google **on**, Apple **off**
- [ ] **Authorized domains:** `localhost` + the production domain + the Vercel preview domain pattern the UI dev uses
- [ ] **Firestore** created in **production mode**
- [ ] **Service account key** generated (Project settings → Service accounts). Copy `project_id`, `client_email`, `private_key` into the Vercel env vars **only**. Delete the downloaded JSON file afterwards; never commit it.
- [ ] Rules deployed: `firebase deploy --only firestore:rules`; published rules in the console match `db.md` §6
- [ ] Two test accounts (A, B) created for isolation and regression checks

## 3. Vercel (T-031)
1. Import the repo; preset **Vite**; build `npm run build`; output `dist`; `api/` is picked up automatically.
2. Set env vars from `backend.md` §8 for **Production** and **Preview**. Set `ALLOWED_ORIGINS` to the production and preview origins. Set `ALLOW_RESET=true` for the demo/hackathon environment.
3. Deploy `main`. Check `GET /api/ingest` → 405 and `POST /api/bootstrap` without a token → 401.
4. Local API testing: `vercel dev` (plain `npm run dev` does not serve `/api`). The UI dev may instead point `VITE_API_BASE_URL` at a preview deployment (CORS is configured for it).

## 4. Release procedure
1. Tasks in scope are PASS; CTM merges `develop` → `main`; Vercel deploys.
2. Verifier runs the S-suite on the **production URL** (`verification.md` §3).
3. Run each simulator scenario once against production (`npm run simulate -- …`).
4. Structure Gate passes (Sun 13 Dec night) → tag `base-v1`, protect `main`.

## 5. Rollback
- **App/API:** promote the previous good deployment in Vercel (or redeploy the previous tag).
- **Rules:** `git checkout <tag> -- firestore.rules && firebase deploy --only firestore:rules`.
- **Secrets:** if a secret is ever exposed, rotate it (service account key, Gemini key, `DEVICE_KEY_SECRET` — rotating the last invalidates all device keys) and log it.
- **Data:** run **Reset demo data** for affected accounts.
Every rollback is a scribe event and a `DECISIONS.md` entry.

## 6. Freeze
From Sun 13 Dec night only CTM-approved hotfixes reach `main`, and each still goes through the loop. Hackathon-day tuning happens on branches off `base-v1` (`hackathon-day.md`).

## 7. Hackathon-day readiness checklist
- [ ] Production URL loads on the presenting device and a phone
- [ ] Two accounts reset to seed state shortly before use
- [ ] A teammate holds `DEVICE_KEY_SECRET` and has run `npm run simulate` successfully from their machine
- [ ] `hackathon-day.md` open; branch `hackathon/*` created from `base-v1`
