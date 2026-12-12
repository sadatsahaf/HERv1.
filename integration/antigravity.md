# antigravity.md — Antigravity Setup

Antigravity (Google's agentic IDE) reads **rules** (always-on or model-decided guardrails), **skills** (agent-triggered expertise in `SKILL.md` folders) and **workflows** (user-triggered `/slash` procedures) from markdown files in the workspace. The ready-to-copy files are in `integrations/antigravity/`.

## 1. Folder name: check which your version uses
Antigravity's documentation and tooling reference **both** `.agent/` (older) and `.agents/` (newer; tools treat `.agent/` as a legacy fallback). I could not tell which your installed version indexes. Open the Rules/Skills/Workflows (Customizations) panel, add a trivial test rule to each candidate folder, and use the one that appears. Below, `<AG>` stands for that folder.

Do **not** put `<AG>/` in `.gitignore` (Antigravity may then skip indexing it). Commit it so the whole team and every agent shares the same rules. Keep personal experiments out via `.git/info/exclude`.

## 2. Install (T-006)
```bash
mkdir -p <AG>/rules <AG>/skills <AG>/workflows
cp integrations/antigravity/rules/*.md          <AG>/rules/
cp -r integrations/antigravity/skills/*         <AG>/skills/
cp integrations/antigravity/workflows/*.md      <AG>/workflows/
```

## 3. What you get

| File | Type | Activation | Purpose |
|---|---|---|---|
| `rules/hercules-core.md` | Rule | always on (kept to ~10 lines) | The six non-negotiables; points at `docs/` |
| `rules/hercules-backend.md` | Rule | model decides (backend code) | Server-side conventions, ownership |
| `rules/hercules-security.md` | Rule | model decides (secrets/auth/rules) | Secret handling, no `VITE_` secrets, stop-the-line |
| `skills/hercules-verifier/` | Skill | agent-triggered | Independent verification and the verdict template |
| `skills/hercules-scribe/` | Skill | agent-triggered | Event format, inbox vs append, redaction |
| `skills/hercules-handoff/` | Skill | agent-triggered | Handoff and FAIL-response format |
| `workflows/loop-task.md` | `/loop-task` | you type it | Builder loop: plan → build → self-check → handoff (never declares PASS) |
| `workflows/verify-task.md` | `/verify-task` | you type it | Verifier loop in a **fresh conversation** |
| `workflows/scribe-digest.md` | `/scribe-digest` | you type it | Ingest inbox, run completeness checks, publish digest |

## 4. Running the roles
- **Builder:** new conversation → `/loop-task` → give a task ID.
- **Verifier:** a **different** new conversation → `/verify-task` → paste the handoff. Never reuse the builder's conversation (R-3).
- **Scribe:** keep one conversation open all day. Run `/scribe-digest` every ~2 hours and at end of day. Builders and the verifier drop events into `docs/logs/inbox/`.
- **CTM:** merges only after a verifier PASS is in the log.

## 5. Notes
- `// turbo` marks a step to auto-run. The workflows use it only on `typecheck`, `test` and `verify` (R-6). Do not add it to anything that deploys, pushes or writes to Firebase.
- Add the `.agent*/` MCP config only if the team agrees on servers; none is required.
- Extensions that install into the same folder: **GSD** (`--antigravity --local` writes to `./.agent/`) and **ponytail** (`agy plugin install …`). See their guides. All three coexist because our files are prefixed `hercules-`.
- Keep rule files concise: too much always-on context degrades results.

## 6. Verification (T-006 evidence)
Screenshot or text of the Customizations panel showing the three rules, three skills and three workflows; `/loop-task` listed in the slash menu; a dry run of `/verify-task` on a trivial task.
