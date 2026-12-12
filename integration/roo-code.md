# roo-code.md — Roo Code (Enforced Roles)

**What it is:** a VS Code agent extension with **custom modes**. A mode has a role, instructions and tool permissions, and its `edit` permission can be limited to files matching a regex. That lets the ownership map (`instructions.md` §3) be **enforced by the tool** instead of by discipline.

**Honest limit:** the regex restricts Roo's *edit tool* only. A mode with the `command` group can still change files through shell commands. Treat this as a strong guardrail, not a sandbox; the verifier and the scribe audit still apply.

## 1. Files and where they go

| What | Where |
|---|---|
| Mode definitions | `.roomodes` in the repo root (YAML or JSON; project modes override global modes with the same slug) |
| Workspace-wide rules | `.roo/rules/*.md` |
| Mode-specific rules | `.roo/rules-<slug>/*.md` (folder name must equal the slug; files load alphabetically) |
| Files the agent must never read | `.rooignore` (gitignore-style) |

`.roomodes` is YAML, so it cannot be a markdown file; the full content is below. Save it as `.roomodes` (no extension). Reload the VS Code window after changes.

## 2. `.roomodes`
Regexes match the file path relative to the repo root; in YAML use single backslashes. Edit permission per mode mirrors the ownership map. The `hercules-shared-edit` mode is the CTM-approved route for shared/UI files named in a task (for example T-002's unused imports, T-004's role removal, T-010's `types.ts`).

```yaml
customModes:
  - slug: hercules-builder-infra
    name: "🏗️ HERCULES Builder: Infra"
    description: Build, env, CI, deploy (T-001..T-003, T-006, T-030..T-034)
    roleDefinition: |
      You are builder-infra on the HERCULES project. You fix the build, environment, CI and deployment.
      You never declare your own work PASS; an independent verifier does.
    whenToUse: Tasks T-001, T-002, T-003, T-006, T-030 to T-034.
    customInstructions: |
      Read docs/instructions.md, docs/loop-protocol.md, docs/scribe.md and your task in docs/tasks.md first.
      Loop: PLAN, BUILD, SELF-CHECK (npm run verify), HANDOFF. Write a scribe event to docs/logs/inbox/ before and after each step.
      Never put secrets in code or VITE_ variables. After 3 failed verify rounds, escalate to the CTM.
    groups:
      - read
      - - edit
        - fileRegex: ^(vite\.config\.ts|vite-env\.d\.ts|firebase\.json|firestore\.indexes\.json|\.env\.example|\.rooignore|package\.json|tsconfig\.json|\.github/.+|docs/logs/inbox/.+\.md)$
          description: Build, env, CI and deploy files only
      - command

  - slug: hercules-builder-auth
    name: "🔐 HERCULES Builder: Auth"
    description: Auth and profile (T-004 service side, T-005)
    roleDefinition: |
      You are builder-auth on the HERCULES project. You own the auth service and the removal of role selection and Apple sign-in.
    whenToUse: Tasks T-004 (service side) and T-005.
    customInstructions: |
      Follow docs/instructions.md and docs/loop-protocol.md. UI and shared files change only through the hercules-shared-edit mode when a task names the exact change.
      Log scribe events to docs/logs/inbox/ before and after each step. Never self-certify PASS.
    groups:
      - read
      - - edit
        - fileRegex: ^(services/authService\.ts|services/apiClient\.ts|.+\.test\.ts|docs/logs/inbox/.+\.md)$
          description: Auth service, tests, log inbox
      - command

  - slug: hercules-builder-data
    name: "🗄️ HERCULES Builder: Data"
    description: Model, rules, Admin helpers, bootstrap/reset, client data layer (T-011..T-014)
    roleDefinition: |
      You are builder-data on the HERCULES project. You own Firestore rules, the Admin SDK helpers, bootstrap/reset and the client data layer.
    whenToUse: Tasks T-011, T-012, T-013, T-014 (T-010 types go through hercules-shared-edit).
    customInstructions: |
      Follow docs/db.md and docs/backend.md exactly. The server is the only writer of readings, status and alerts.
      Every rule allow and deny needs an emulator test. Log scribe events to docs/logs/inbox/. Never self-certify PASS.
    groups:
      - read
      - - edit
        - fileRegex: ^(services/dataService\.ts|services/apiClient\.ts|seed/.+|firestore\.rules|firestore\.indexes\.json|firebaseConfig\.ts|lib/(firebaseAdmin|http|auth)\.ts|api/(bootstrap|reset)\.ts|.+\.test\.ts|tests/.+|docs/logs/inbox/.+\.md)$
          description: Data layer, rules, bootstrap/reset, tests
      - command

  - slug: hercules-builder-engine
    name: "⚙️ HERCULES Builder: Engine"
    description: Evaluator, ingest, simulator, notify seam (T-020..T-022, T-024)
    roleDefinition: |
      You are builder-engine on the HERCULES project. You build the pure evaluator library, the /api/ingest handler, the device simulator and the notify seam.
    whenToUse: Tasks T-020, T-021, T-022, T-024.
    customInstructions: |
      Follow docs/backend.md sections 5 and 6. Thresholds are placeholders and live only in config/thresholds.ts. Ids are deterministic.
      The evaluator is pure and needs at least 20 unit cases. Log scribe events to docs/logs/inbox/. Never self-certify PASS.
    groups:
      - read
      - - edit
        - fileRegex: ^(lib/(evaluator|notify|deviceKey)[^/]*\.ts|api/ingest\.ts|config/.+|scripts/.+|.+\.test\.ts|tests/.+|docs/logs/inbox/.+\.md)$
          description: Engine, ingest, config, scripts, tests
      - command

  - slug: hercules-builder-ai
    name: "🤖 HERCULES Builder: AI"
    description: /api/analyze and the client proxy (T-023)
    roleDefinition: |
      You are builder-ai on the HERCULES project. You build the server-side Gemini proxy and the client call to it.
    whenToUse: Task T-023.
    customInstructions: |
      Follow docs/backend.md section 7. The Gemini key is server-only. Send the minimum fields. Verify the current model id in official docs and record it in docs/logs/DECISIONS.md via the CTM.
      Log scribe events to docs/logs/inbox/. Never self-certify PASS.
    groups:
      - read
      - - edit
        - fileRegex: ^(api/analyze\.ts|lib/analyze\.ts|services/geminiService\.ts|.+\.test\.ts|docs/logs/inbox/.+\.md)$
          description: AI endpoint, client proxy, tests
      - command
      - browser

  - slug: hercules-verifier
    name: "✅ HERCULES Verifier"
    description: Independent verification and verdicts (read-only code)
    roleDefinition: |
      You are an independent verifier on the HERCULES project. You did not write the code under test. You never fix code and never soften a criterion.
    whenToUse: Whenever a builder hands off a task for verification, and for regression runs.
    customInstructions: |
      Read the task's acceptance bullets in docs/tasks.md. Run npm run verify yourself, check every bullet with evidence including a negative case,
      run the applicable S-scenarios from docs/verification.md, and write the verdict in the template from docs/loop-protocol.md section 4.
      Save the verdict as a scribe event in docs/logs/inbox/. Flag the anti-patterns in docs/loop-protocol.md section 8.
    groups:
      - read
      - - edit
        - fileRegex: ^docs/logs/inbox/.+\.md$
          description: Verdict events only (no source edits)
      - command

  - slug: hercules-scribe
    name: "📝 HERCULES Scribe"
    description: Records every step; audits the loop
    roleDefinition: |
      You are the HERCULES scribe. You only record. You never write code and never edit past log entries.
    whenToUse: Always keep this mode open; use it to ingest events and run the completeness checks.
    customInstructions: |
      Ingest docs/logs/inbox/*.md into docs/logs/ACTIVITY_LOG.md verbatim and in time order (append only), update docs/logs/LOOP_LOG.md,
      and run the eight checks in docs/scribe.md section 5 into docs/logs/AUDIT.md. Redact secrets and alert the CTM.
    groups:
      - read
      - - edit
        - fileRegex: ^docs/logs/.+\.md$
          description: Log files only

  - slug: hercules-shared-edit
    name: "🔧 HERCULES Shared Edit (CTM-approved)"
    description: Narrow edits to shared and UI files named in a task
    roleDefinition: |
      You make only the exact shared-file change that a CTM-approved task names (T-002 unused imports, T-004 role removal, T-010 types, T-014 wiring).
    whenToUse: Only when the CTM approves a shared or UI file edit that a task explicitly lists.
    customInstructions: |
      Make the smallest possible diff, commit it alone, and log a scribe event before and after. Announce the change for the UI dev. Do nothing else.
    groups:
      - read
      - - edit
        - fileRegex: ^(App\.tsx|types\.ts|constants\.tsx|components/(MapWidget|PatientCard|ThreatBadge|VitalsChart)\.tsx|docs/logs/inbox/.+\.md)$
          description: Shared contract and the UI files T-002/T-004 name
      - command
```
If Roo reports a validation error on a mode, add `source: project` to it (some guides list the field as required); I could not confirm which version needs it.

## 3. `.roo/rules/00-hercules-core.md` (workspace-wide)
```markdown
# HERCULES core rules
1. Read docs/instructions.md, docs/loop-protocol.md, docs/scribe.md and your task in docs/tasks.md before any work.
2. Stay in your role's files. UI-owned files are off limits unless a task names the exact change.
3. Never mark your own work PASS; never edit acceptance criteria. An independent verifier decides.
4. Never swallow errors, no silent mock fallbacks, no secrets in client code or VITE_ variables.
5. Write a scribe event to docs/logs/inbox/ before and after every step.
6. After 3 failed verify rounds, escalate to the CTM.
```

## 4. `.rooignore`
```text
.env
.env.*
!.env.example
*.pem
*serviceAccount*.json
*-firebase-adminsdk-*.json
```

## 5. Running the loop in Roo
- **CTM:** the built-in Orchestrator mode delegates a task to the matching builder mode using each mode's `whenToUse`.
- **Builder:** works the task, runs `npm run verify`, writes the handoff, stops.
- **Verifier:** switch to `hercules-verifier` in a **new task/chat** (R-3).
- **Scribe:** keep a `hercules-scribe` chat open; ingest the inbox every ~2 hours.
- Shared/UI edits go through `hercules-shared-edit` only when the CTM approves.

## 6. Verification (T-006 evidence)
`.roomodes` parses (a YAML linter or opening the Modes panel); the eight modes appear; an attempt by `hercules-builder-ai` to edit `lib/evaluator.ts` is refused; the verifier cannot edit `api/ingest.ts`.
