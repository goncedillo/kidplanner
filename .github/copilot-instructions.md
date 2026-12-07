# Copilot instructions for kidplanner

## Project

Installable PWA (Android and iOS) to plan weekly tasks for children and teenagers. Parents (admins) define tasks and rewards; kids mark tasks done and see their progress. Nx monorepo with pnpm: `apps/` and `libs/`.

- `apps/web`: React + Vite SPA, PWA with `vite-plugin-pwa`, HeroUI v3 with Tailwind v4, react-router, react-i18next.
- `apps/api`: NestJS, no ORM; persistence lives behind repository interfaces.
- Tests: Playwright for frontend integration/e2e; Jest for pure logic; unit and integration tests for the API.

## Source of truth

Read the docs before reviewing behavior:

- `docs/requirements.md`: `FR-*`, `NFR-*`, `BR-*`, `Q-*`.
- `docs/domain-model.md`: entities, relationships and reward calculation.
- `docs/decisions.md`: ADRs (`D-*`), including HeroUI v3 and no ORM.
- `docs/specs/NNN-<slug>/`: the feature spec, plan and tasks. The PR must reference it.

Do not invent requirements or IDs. If the diff contradicts a spec, a business rule or an accepted ADR, flag it.

## Review focus

- Correctness against the spec, the referenced `FR-*` / `BR-*` and the domain model.
- Scope drift: changes outside the approved spec or unrelated refactors.
- Security: no secrets, tokens or personal data; validate admin versus child authorization; avoid unsafe HTML and sensitive logs.
- Data and errors: API validation, error handling, loading and empty states.
- UI: HeroUI v3 and the design guide; no `as` prop (use `onPress` + `useNavigate`); Spanish strings from i18n locale files, never hard-coded; accessibility and responsive layout.
- PWA: offline/update behavior, manifest and service worker impact.
- Tests: new behavior covered; prefer Playwright for user flows and Jest for pure logic.
- Docs: requirements, domain model, ADRs and the spec updated in the same change.

## Conventions

- Documentation, code comments, identifiers and commit messages: English.
- UI strings: Spanish, in i18n locale files.
- Use `pnpm nx ...` for tasks; do not call the underlying tool directly when an Nx target exists.
- Keep PRs small and focused; no force push, no auto-merge, no secrets.
- Reference rule IDs in code or tests when implementing a rule (e.g. `// BR-01`).
- New technical choices need an ADR in `docs/decisions.md`; changing an accepted ADR means a new ADR that supersedes it.
- PR publication is gated (D-33): the pipeline pushes the branch and asks before opening a PR. Draft by default; `--auto-pr` publishes without asking, `--ready-pr` publishes ready (CI only runs after the PR exists, so a draft marked ready after green CI is the safe path). CI and reviews are human-owned unless `--watch-pr` is used.
- Agent failures (D-38; quota, cancelled, timeout, empty result): the orchestrator asks to retry, step one agent up (`pnpm models:boost <agent>`) or stop.
- Each opencode agent runs on GitHub Copilot with its own `model:` (D-39); switch with `pnpm models:base` or `pnpm models:boost` (map in `scripts/switch-models.mjs`).
- Stacked PRs: merge the parent with a merge commit; if the parent was squashed, merge `main` into the child before retargeting and merging (do not rebase a pushed child).
- After retargeting a PR to `main`, push a commit or request Copilot review again; a retarget alone does not trigger Copilot.
- The pipeline sizes each run as `docs`, `small` or `feature` (D-37) and agents run read-only commands without asking.
- CodeRabbit is scoped by `.coderabbit.yaml` to application code; docs, `.opencode/` and `.github/` are reviewed by the internal reviewer and CI.
- A trivial fix may skip a spec per D-30; the spec line may read `not applicable: trivial fix (D-30)`.

## Review style

- Report findings with severity (blocking, should-fix, nit), file and line, and the rule or spec they violate.
- Prefer concrete, minimal fixes.
- Copilot review is advisory: a human maintainer owns the merge decision.
