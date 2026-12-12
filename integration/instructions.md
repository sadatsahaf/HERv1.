# instructions.md — Rules for Every Agent

Binding rules. If a rule conflicts with a task, stop and escalate to the CTM. Every agent reads this file, `loop-protocol.md` and `scribe.md` at the start of every session.

## 1. Mission
Build a **strong base structure** on the existing HERv1 demo by end of Sun 13 Dec 2026, so fine-tuning on hackathon day (Mon 14 Dec) needs no re-architecture. **Extend the demo; never remake it.** Placeholders are fine; fakes that hide failure are not.

## 2. Stack (no changes without CTM approval)
React 18 + TypeScript (strict) + Vite 5 · Firebase Auth + Firestore (client SDK) · Vercel serverless functions in `api/` using **firebase-admin** · Gemini via `@google/genai` (server only) · Tailwind CDN (UI dev's concern) · npm.
Approved additions: `firebase-admin`, `zod`, `vitest`, `tsx`, `@vercel/node` (types), `@firebase/rules-unit-testing`, `firebase-tools` (dev). Anything else needs a logged decision.

## 3. Ownership map

| Area | Paths | Owner | Others may… |
|---|---|---|---|
| Backend | `api/**`, `lib/**`, `config/**`, `seed/**`, `scripts/**`, `services/**`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `firebaseConfig.ts`, `vite.config.ts`, `.env.example`, `docs/**`, `.github/**` | backend agents | read |
| UI | `components/**`, `pages/**`, `index.html`, `index.tsx`, `Icons`/`THEME_COLORS` in `constants.tsx` | **external UI/UX dev** | **never edit** (except the exact changes named in T-002 and T-004) |
| Shared contract | `types.ts`, `App.tsx`, `package.json` | CTM-approved changes only | edit only inside a task that names the exact change |

`api/` and `lib/` are one deploy unit: `api/*.ts` are thin handlers; logic lives in `lib/` and is unit-tested.

## 4. Git
Branches: `main` (protected) ← `develop` ← `backend/T-xxx`; UI dev uses `ui/*`, merges to `develop` daily. Commit: `T-021: short summary [EVT-<id>]`. One task per branch; rebase on `develop` before requesting verification. Never force-push `develop`/`main`. Never commit `.env*` (only `.env.example`).

## 5. Security (non-negotiable)
1. **No secret in client code or any `VITE_*` variable.** Only the Firebase *web* config is public.
2. The Firebase **service-account key**, `GEMINI_API_KEY` and `DEVICE_KEY_SECRET` exist only as server environment variables; never log them; never return them in a response.
3. **The server is the only writer** of readings, patient status/vitals/location and alerts. Clients may write only: notes, safe zones, alert `read`, own settings/profile (enforced by rules, tested).
4. Never put a blanket `define: {'process.env': …}` in Vite config.
5. Every endpoint verifies identity first (ID token for users, derived key for devices) and membership second. Deny by default.
6. Validate every request body with an explicit schema; reject unknown fields and oversized bodies.
7. Send the AI the minimum fields (`backend.md` §7). No real patient data in the project — seed data is fictional.
8. Detection thresholds are **placeholders, not clinical guidance**; the product makes **no medical claims**.

## 6. Code conventions
- TypeScript strict; **no `any`** in `api/**`, `lib/**`, `services/**`.
- **Never swallow errors.** No `catch` that only logs. Return/throw typed errors; subscriptions deliver to `onError`. **No silent mock fallback.**
- Pure logic (evaluator, validators, derivation) has unit tests; handlers stay thin.
- Alert and reading ids are **deterministic** so retries are idempotent.
- Tuning values live in `config/` and nowhere else (hackathon-day seam).
- Keep the service signatures in `backend.md` §9 stable; changing one needs a CTM decision and a scribe note for the UI dev.

## 7. Commands
```bash
npm install
npm run dev            # Vite (UI + Firebase client)
vercel dev             # also serves /api/*  (needed for bootstrap, ingest, analyze)
npm run typecheck      # tsc --noEmit
npm test               # vitest (evaluator, validators, auth helpers)
npm run test:rules     # Firestore emulator rules tests (needs Java)
npm run build          # must pass
npm run verify         # typecheck + build + test + test:rules — run before every handoff
npm run simulate -- --device <id> --scenario wander
```

## 8. Communication and recording
Emit a scribe event **before and after every step** (plan, build, fix, verify, decision). No event, no step. Hand off with the schema in `agents.md`. No "it works" without attached evidence. Blocked more than one iteration → escalate.

## 9. Forbidden
Declaring your own work `PASS` · editing acceptance criteria or weakening tests · touching UI-owned files · adding scope · committing secrets · rewriting the log · hiding a failing backend behind mock data · letting a client write telemetry or alerts.

## 10. Agent tooling (Antigravity, GSD, ponytail, Roo Code, ralph-loop)
Any runtime may be used, but none changes this process. Full rules in `integrations/README.md`:
- `tasks.md` owns task IDs and acceptance; tool-generated plans are derived and `docs/` wins on conflict.
- A tool's "done" signal is a builder self-check only; the independent verifier alone issues PASS, in a separate session.
- Every auto-run step or loop iteration produces a scribe event.
- **Never disable permission prompts** on a checkout that holds the service-account key, `DEVICE_KEY_SECRET` or `GEMINI_API_KEY`.
- Auto-run commands are limited to `typecheck`, `test`, `verify`, `build`. Pin tool-extension versions before the Sunday freeze.
