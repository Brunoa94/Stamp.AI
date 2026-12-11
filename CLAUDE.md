# Claude Code Instructions

Docs index: `docs/README.md`. Every enforced rule: `docs/guardrails.md`.

## Where things live

- `.claude/rules/`: conventions, loaded when you read a matching file: `components.md` (`src/**/*.tsx`), `architecture.md` (`src/**`), `types.md` (`src/**/*.{ts,tsx}`). Read the relevant one before planning a change you haven't opened files for yet.
- `.claude/skills/`: task workflows, loaded by their descriptions.
- `.claude/hooks/`: guardrails registered in `.claude/settings.json`. Change a hook together with its test in `hooks/tests/` and run `npm run test:hooks`.

## Workflow

Before editing code under `src/`, load the `test-driven-development` skill and write the failing test first (the hooks reject edits otherwise). Before committing or pushing, delete the unit tests the feature added (the skill's "Before Committing" section; a hook rejects new unit tests under `src/`). Update the existing doc a change affects instead of adding a markdown file per change. Before opening a PR, run `/review-frontend changes`. A PR that changes an existing acceptance spec ends its description with a `## Why the acceptance tests changed` section (the skill's "Changing an Acceptance Spec" section). Once the branch is pushed and the PR is open, remove the worktree it was built in: from the main checkout, check `git -C <worktree> status` is clean, then `git worktree remove <worktree>` (no `--force`; if it refuses, show the user what is left and ask). The branch stays on the remote, so recreate the worktree if review asks for changes.

## Pre-Commit Validation

Run `npm run knip` and `npm run fallow`, then check the change against `.claude/rules/`. ESLint, the pre-commit hook and the Claude Code hooks enforce the rest. Fix the code when a check fails; never use `--no-verify`.
