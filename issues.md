# HERCULES — Known Issues & Technical Debt

This document tracks known bugs, limitations, and improvement areas identified in the current MVP codebase. Issues are grouped by file and categorized by priority.

---

## 🔴 High Priority (Functional Bugs)

### `services/geminiService.ts`

**Wrong model name**
- Issue: `gemini-3-flash-preview` is not a valid Gemini model identifier.
- Impact: All AI analysis calls will fail silently and fall back to the error response.
- Fix: Replace with a valid model string such as `gemini-1.5-flash` or `gemini-2.0-flash`.

**Prompt references wrong app name**
- Issue: The AI system prompt refers to the app as `"Guardian"` instead of `"HERCULES"`.
- Impact: AI responses may use inconsistent branding.
- Fix: Update the prompt string to reference HERCULES.

---

### `services/dataService.ts`

**Missing Firestore composite index**
- Issue: `orderBy('timestamp', 'desc')` on the alerts collection requires a Firestore composite index that may not be deployed.
- Impact: Alert subscriptions silently fall back to unsorted fetching with a warning.
- Fix: Create the required index in Firebase Console or deploy it via `firestore.indexes.json`. The console error log will contain a direct link to create it.

**Seed data runs on every empty snapshot, including cache**
- Issue: `seedData` is called whenever the patients collection is empty and `!snapshot.metadata.fromCache`. Under poor network conditions or race conditions, this could trigger multiple seed operations.
- Impact: Duplicate seeded data entries for new users.
- Fix: Add a Firestore flag (e.g., `users/{uid}.isSeeded`) and check it before seeding.

---

### `App.tsx`

**Geofence breach alert deduplication is time-based only**
- Issue: Duplicate alert prevention uses a 5-second window (`Math.abs(...) < 5000`). If a breach event arrives slightly delayed or replays, duplicate alerts can still be created.
- Impact: Alert feed may show repeated entries for the same event.
- Fix: Use a deterministic alert ID based on patient ID + event timestamp hash instead of a time window.

**`currentView === 'DASHBOARD'` empty state is unhandled**
- Issue: The comment `// We can show a skeleton or just let it render empty state` is left as a placeholder — no loading skeleton or empty state UI is implemented.
- Impact: Newly logged-in users briefly see a blank dashboard before Firestore data arrives.
- Fix: Add a loading skeleton or spinner while `patients.length === 0` and data is being fetched.

---

## 🟡 Medium Priority (UX & Quality)

### `App.tsx`

**Settings are not persisted**
- Issue: Notification toggles, email report preference, and unit selection are stored in local React state only.
- Impact: All settings reset on page refresh.
- Fix: Persist settings to the user's Firestore profile document via `authService` or a dedicated settings service.

**"Clear All Alerts" UI exists but is not implemented**
- Issue: The Alerts view has a placeholder `Filter: All` button and a comment noting "Clear all not implemented."
- Impact: Users cannot bulk-clear alerts.
- Fix: Implement a `clearAllAlerts` method in `dataService` using a Firestore batch delete.

**Device pairing is simulated only**
- Issue: `simulateScan` sets `isScanning` to `true` for 3 seconds with no real Bluetooth or MQTT integration.
- Impact: "Connect Device" and "Pair New Device" buttons are non-functional beyond the UI animation.
- Fix: Integrate MQTT or Web Bluetooth API for actual device pairing in a future sprint.

**"Ping Device" and "Settings" buttons in Devices view are non-functional**
- Issue: Both buttons render with no `onClick` handlers.
- Impact: Dead UI elements that may confuse users.
- Fix: Either implement the handlers or hide the buttons behind a "coming soon" state.

---

### `services/geminiService.ts`

**`process.env.API_KEY` may not be available in Vite**
- Issue: Vite exposes environment variables via `import.meta.env`, not `process.env`. `process.env.API_KEY` will be `undefined` at runtime in the browser.
- Impact: AI features will always fall back to the "API Key not configured" mock response.
- Fix: Replace `process.env.API_KEY` with `import.meta.env.VITE_API_KEY` and rename the env var to `VITE_API_KEY` in `.env`.

---

### `firebaseConfig.ts`

**Environment variables may not be prefixed correctly for Vite**
- Issue: Vite only exposes env variables prefixed with `VITE_` to the client bundle. Variables like `FIREBASE_API_KEY` will be `undefined` in the browser.
- Impact: Firebase will fail to initialize, breaking auth and Firestore entirely.
- Fix: Rename all env vars to `VITE_FIREBASE_*` in `.env` and update `firebaseConfig.ts` to use `import.meta.env.VITE_FIREBASE_*`.

---

## 🟢 Low Priority (Code Quality & Maintenance)

### `App.tsx`

**Monolithic component — all views in one file**
- Issue: All 8 views (Auth, Role Selection, Dashboard, Patient Detail, Map, Devices, Alerts, Settings, Profile) are rendered inline in a single `App.tsx` file exceeding 900 lines.
- Impact: Difficult to maintain, test, or extend individual views.
- Fix: Extract each view into its own component file (e.g., `views/DashboardView.tsx`, `views/AlertsView.tsx`).

**`INITIAL_PATIENTS` imported but noted as for type inference only**
- Issue: Comment says `// Keep INITIAL_PATIENTS for type inference if needed, but not usage` — suggests a refactor was started but not completed.
- Impact: Unused import adds minor bundle bloat.
- Fix: Remove the import if unused; use TypeScript type imports only where needed.

---

### `services/dataService.ts`

**`MOCK_ALERTS` seeded directly from constants**
- Issue: Mock alert data references hardcoded `patientId` values that must match seeded patient IDs. If patient IDs change, alerts will be orphaned.
- Impact: Alert-to-patient linking may break during development.
- Fix: Generate alert seed data dynamically based on seeded patient IDs.

---

### General



**No TypeScript strict mode**
- Issue: `tsconfig.json` should be checked for `"strict": true`. Without it, many type safety issues go undetected.
- Fix: Enable strict mode and resolve any resulting type errors.

**No error boundaries**
- Issue: Unhandled errors in child components (e.g., map rendering, chart rendering) will crash the entire app.
- Fix: Add React `ErrorBoundary` wrappers around major view sections.

---

## ✅ Resolved / Working As Expected

- Firebase Authentication (email + Google OAuth) — functional
- Firestore real-time subscriptions for patients and alerts — functional
- Alert generation on geofence breach — functional
- Role-based access control (USER role cannot access patient detail) — functional
- Alert read/unread state persistence to Firestore — functional
- Timestamp conversion from Firestore `Timestamp` to JS `Date` — functional