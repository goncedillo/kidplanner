## Summary

<!-- What changes and why. Link the spec. -->

- Spec: `docs/specs/NNN-<slug>/spec.md` (or `not applicable: trivial fix (D-30)`)
- ADRs: `D-XX`
- Requirements/rules: `FR-XX`, `BR-XX` (if any)

## Changes

<!-- Bullet list of the main changes. -->

## Tests and evidence

<!-- Commands run and results. Add screenshots or recordings for UI changes. -->

- [ ] `pnpm format:check`
- [ ] `pnpm nx affected -t lint typecheck test build`
- [ ] `pnpm nx affected -t e2e` (if UI or flow changes)

## Docs

- [ ] `docs/requirements.md`, `docs/domain-model.md` or `docs/decisions.md` updated if the change affects them
- [ ] Spec `spec.md`, `plan.md` and `tasks.md` updated; status is correct
- [ ] UI strings live in i18n locale files (Spanish), not hard-coded
- [ ] Docs updated are listed below

<!-- List the docs updated, or "none". -->

## Risks and rollback

<!-- Known risks, follow-ups and how to revert. -->

Stacked PR note: if this PR is stacked on a parent, merge the parent with a merge commit
so the child keeps a reachable base. If the parent was squashed, merge `main` into the
child before retargeting and merging; do not rebase a child that is already pushed.

Retarget/Copilot note: after retargeting this PR to `main`, push a commit or request
Copilot review again; a retarget alone does not trigger Copilot.

## Checklist

- [ ] Scope matches the approved spec; no unrelated changes
- [ ] Tests added or updated for the new behavior
- [ ] No secrets, tokens or personal data committed
- [ ] No force push or auto-merge; a human merges after CI and review
- [ ] Accessibility and responsive behavior checked (UI changes)
- [ ] PWA impact checked (UI changes)

## Pipeline run (optional)

<!-- /feature NNN: stages, assumptions, open findings and run state. Publish mode (draft/ready) and --watch-pr when used. -->
