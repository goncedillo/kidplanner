# Project context

> Installable web app (PWA) for Android and iOS to plan weekly tasks for children and teenagers. Admins (parents) define tasks and rewards; kids mark tasks as done and see their progress.

## Docs (source of truth)

Requirements, business rules and the domain model live in `docs/`. Do not duplicate them here.

- [docs/requirements.md](./docs/requirements.md): roles, functional and non-functional requirements (`FR-*`, `NFR-*`), business rules (`BR-*`) and open questions (`Q-*`).
- [docs/domain-model.md](./docs/domain-model.md): entities, relationships and reward calculation.
- [docs/decisions.md](./docs/decisions.md): ADRs (`D-*`) with status: proposed, accepted, superseded.
- [docs/specs/](./docs/specs/README.md): one spec per feature, with `spec.md`, `plan.md` and `tasks.md`.

Working rules with the docs:

- Before implementing a feature, read its spec in `docs/specs/` and the related `FR-*` / `BR-*` and the domain model.
- Resolve the relevant `Q-*` questions before coding the affected part.
- Reference IDs in code and tests when they implement a rule (e.g. `// BR-01`).

## Documentation maintenance (mandatory)

- Every change or improvement agreed in the conversation must be reflected in `docs/` in the same change. This is not optional.
- Requirements and rules go to `requirements.md`. Entities and relationships go to `domain-model.md`. Technical choices go to `decisions.md` as an ADR.
- Changing an accepted decision means a new ADR that marks the old one `superseded by D-XX`. Never delete ADRs.
- Keep IDs stable. Change the text, not the ID.
- At the end of each task, list which docs were updated.

## Spec-driven development (mandatory)

Every feature starts as a spec before code. Specs live in `docs/specs/` (see [docs/specs/README.md](./docs/specs/README.md)); one numbered folder per feature, `NNN-<slug>/`, copied from `docs/specs/_template/`.

- Phases: Specify → Clarify → Plan → Tasks → Implement → Verify → Close.
- `spec.md` references `FR-*` / `BR-*` / `NFR-*` / `Q-*`. `requirements.md` is the source of truth: specs never duplicate or invent IDs.
- Resolve the related `Q-*` before coding and record the answers in `requirements.md`.
- New technical choices go to `decisions.md` as an ADR, not only in `plan.md`.
- Use the `sdd-workflow` skill when planning or implementing a feature.
- At close, set the spec status to `done`, update the affected docs and list them.

## Multi-agent workflow

Feature execution runs through the `/feature NNN` command (see D-31). The orchestrator coordinates specialized subagents and only it talks to the user.

- Roles: `planner` (plan and tasks, read-only), `coder` (implementation, tests, branch and commits), `reviewer` (PR-style review on the branch/diff, read-only), `qa` (Playwright and regression, read-only), `designer` (Stitch to HEROUI mapping, read-only).
- Sized runs (D-37): `docs`, `small` or `feature` decide which stages run; read-only commands never ask for permission.
- Pipeline: planner → (designer) → coder → reviewer → qa → publish gate → optional watch. Each stage returns a structured result; the orchestrator records it and applies the guardrails.
- The coder owns the branch, the commits and the tests, not the PR. The orchestrator publishes the PR after the publish gate.
- Gates (D-37): by default after the plan (`feature`) and at the publish gate, plus on `request-changes` or a blocking question; each gate asks: advance, auto the rest, repeat with changes, or stop. `--auto` skips gates, does not publish a PR and does not watch CI; it stops at the publish gate unless `--auto-pr`, every `--gate-every` stages (default 3), before destructive actions and when the budget is exhausted.
- Publication: the default is to ask before opening a PR. `--auto-pr` publishes automatically (draft by default), `--ready-pr` creates it ready, and `--watch-pr` opts into CI and AI review monitoring. The orchestrator creates the PR with the repository template.
- Handoff: do not wait for CI or reviews by default; the human owns the PR after handoff. The user can ask to resume the watch later from the run state.
- Guardrails: max 2 iterations per loop unless `--max-iterations` overrides it (it also bounds watch fixes); `--budget-minutes` bounds the run; non-blocking gaps become recorded assumptions, blocking gaps stop the run. Never merge, never force push, never commit secrets.
- Run state lives in `.opencode/state/` (gitignored) and in the PR description. The detailed protocol is the `feature-pipeline` skill.
- Changing agents or `opencode.json` requires restarting opencode.
- On a subagent failure (quota, cancelled, timeout, empty result) the orchestrator asks instead of waiting (D-38); `pnpm models:copilot <agent>` switches one agent.
- Each agent sets its own `model:` (D-36). Switch every agent between the free OpenCode models and the cheapest Copilot models with `pnpm models:free`, `pnpm models:copilot` or check with `pnpm models:status`; the map lives in `scripts/switch-models.mjs`.

## Git and PR workflow

Feature work lands through small PRs (D-32, D-33). The process and tasks live in `docs/specs/003-dev-workflow/`.

- Branch from `main` as `feat/NNN-<slug>`, `fix/NNN-<slug>` or `chore/<slug>`.
- Use conventional English commit messages; keep commits focused and never commit secrets.
- The orchestrator opens the PR after the publish gate unless `--auto-pr` was passed. Draft by default; use `--ready-pr` for a ready PR (CI only runs after the PR exists, so the human still waits for green CI before merging; the safe path is a draft marked ready after CI passes). Use `.github/pull_request_template.md` and link the spec and IDs.
- Do not wait for CI or reviews unless `--watch-pr` or the user asks. By default the PR is a handoff artifact and the human owns CI, review and merge.
- CI (`.github/workflows/ci.yml`) must pass before a human marks the PR ready and merges: format, affected lint/typecheck/test/build and affected e2e.
- The `PRs` ruleset requires a pull request, the CI check and resolved review threads, requests Copilot review, and blocks branch deletion and non-fast-forward pushes. Human approvals are `0` while the repository has a single maintainer.
- CodeRabbit is scoped by `.coderabbit.yaml` (application code only, no draft or per-push reviews; ask for a pass with `@coderabbitai review`).
- Copilot review is advisory; the `reviewer` agent and the human merge decision are still required.
- Never merge and never force push from an agent; a human merges after review.
- Copilot reads `.github/copilot-instructions.md`; keep it in sync with `AGENTS.md` and the docs.
- Stacked PRs: branch from the parent while it is open. When the parent merges, merge it into the child with a merge commit so the child keeps a reachable base. If the parent was squashed, merge `main` into the child before retargeting and merging; do not rebase a child that is already pushed.
- Trivial fix exception: a trivial fix may skip a spec per D-30; in the PR template use the spec line `not applicable: trivial fix (D-30)`.
- Retargeting a PR to `main` does not trigger Copilot by itself; after retargeting, push a commit or request Copilot review again.

## Open questions workflow

Product questions live in `docs/requirements.md` as `Q-*`. Technical questions are ADRs in `docs/decisions.md`.

- Never delete a question when it is answered. Change its status and record the answer under it.
- Statuses: `open`, `resolved`, `superseded by Q-XX`.
- A resolved question records: date, answer, rationale and impact (the FR/BR/entity/ADR it changes).
- The answer must also update the affected requirement, rule or entity in the same change.
- If an answer changes later, add a new answer entry and mark the old one `superseded`.
- Discuss in chat, but the chat is not the record: write every answer in `docs/`.
- Ask one question at a time, with options and a recommendation.

## Language

- Documentation, code comments, identifiers and commit messages: English.
- UI strings: Spanish, stored in i18n locale files, never hard-coded in components.
- Chat responses with the user: Spanish.

## Active participation

- Propose ideas and improvements to the workflow and architecture proactively.
- Point out risks and disagreements with reasons, without waiting to be asked.
- Record relevant proposals in `decisions.md` as `proposed` until they are validated.

## Technology

Web app in React.js (SPA) that consumes an API. Everything lives in an Nx monorepo with pnpm (`apps/` and `libs/`).

- Git versioned, repository hosted on GitHub
- CI/CD with GitHub Actions
- React + Vite as UI, PWA with `vite-plugin-pwa`
- Node.js API with NestJS, no ORM

## DESIGN

We use [HEROUI](./HEROUI.md) and its [DESIGN GUIDE](./DESIGN.md) to build the UI.

## TESTING

We cover our work with tests:

- Frontend: integration or e2e tests with Playwright as the main tool. Jest only for utilities and pure logic.
- Backend: unit and integration tests.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
