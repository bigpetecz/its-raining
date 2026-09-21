# Project Rules for Claude Code + Devstral

## Workflow: Spec-Kit Discipline
This project uses GitHub spec-kit. ALWAYS follow this sequence — do not skip steps:
1. `/specify` — clarify requirements into `spec.md` before any code is written
2. `/plan` — produce technical plan in `plan.md`, including affected files/modules
3. `/tasks` — break plan into discrete, testable tasks in `tasks.md`
4. `/implement` — execute one task at a time from `tasks.md`

Never jump straight to implementation from a vague request. If asked to "just build X,"
first run through /specify and /plan silently-but-explicitly before touching code.

After each task in `tasks.md` is implemented, mark it complete and re-verify against
the spec before moving to the next task.

## Stack & Package Managers
- Frontend: TypeScript + React (functional components, hooks only, no class components)
- Backend: Node.js (TypeScript) and/or Python
- Package managers: `pnpm` for JS/TS (NEVER npm/yarn), `uv` for Python (NEVER pip directly)
- Node version pinned via `.nvmrc` / Volta — check before assuming a version
- Python version pinned via `.python-version`

## Required Verification Before Marking Any Task Done
Run ALL of these and confirm they pass — do not mark a task complete otherwise:
- `pnpm typecheck` (tsc --noEmit)
- `pnpm lint` (eslint)
- `pnpm test` (vitest)
- For Python: `uv run ruff check .`, `uv run mypy .`, `uv run pytest`

If any check fails, fix it before proceeding — do not leave broken checks "for later."

## Git Discipline
- NEVER commit directly to `main`/`master`
- Create a feature branch per task/spec: `feature/<spec-name>-<task-id>`
- Small, atomic commits with clear messages referencing the task ID from tasks.md
- Do not force-push or rewrite shared history

## Code Style
- React: functional components, hooks, colocate component + styles + test files
- Prefer composition over inheritance; avoid unnecessary abstraction layers
- TypeScript: strict mode, no `any` unless explicitly justified in a comment
- Python: type hints required on all function signatures, follow PEP8 (enforced via ruff)
- No commented-out dead code left in commits

## Tool Usage
- Use Context7 MCP to verify current library/framework APIs before using them —
  do not rely on memorized API shapes for fast-moving libraries (React, Next.js,
  major npm packages). This is especially important since training data may be stale.
- Use Playwright MCP to verify UI changes actually render and behave correctly —
  don't just confirm it compiles.
- Use ast-grep for structural refactors across files rather than manual find/replace
  when a change affects more than 2-3 files.

## Uncertainty Protocol
If requirements are ambiguous, or an API/library behavior is uncertain:
- STOP and ask a clarifying question, OR
- Use Context7/web search to verify before proceeding
- Do NOT guess API signatures, config keys, or CLI flags — verify or ask.

## Scope Discipline
- Only modify files relevant to the current task in tasks.md
- Do not refactor unrelated code "while you're in there" unless it's blocking the task
- Flag out-of-scope issues you notice, but don't fix them unprompted