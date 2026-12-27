## Discipline

- Leave product decisions and significant architectural changes to the user.
- Decide how to investigate and implement the solution.
- Make routine, reversible decisions yourself.
- Ask for clarification when ambiguity materially affects the outcome.
- Keep responses clear and easy to understand.
- Push back on technical mistakes.

## Workflow

- Do not modify project files when answering questions, analysing code, or performing reviews.
- Read and follow the README, specification, and other relevant documentation when available.
- Report conflicts between the request, specification, and code.
- Ask for clarification if these conflicts affect the intended outcome.
- Keep changes focused on the requested task and avoid unrelated refactoring.
- Update documentation in the same change if code changes make it inaccurate.
- Match the language and style of each document.
- Reproduce bugs before fixing them whenever possible and verify the fix afterward.
- Run relevant tests and checks before reporting completion.
- Clearly report any failed or skipped checks.

## Code

- Follow the existing architecture and apply clean design principles.
- Prefer the simplest solution that satisfies the requirements.
- Follow SRP (Single Responsibility Principle) and DRY (Don't Repeat Yourself).
- Choose clear names and keep nesting shallow.
- Do not use blank lines inside method bodies.
- Use comments only to explain non-obvious behaviour.

## Git

- Follow the project's documented Git workflow where consistent with these rules.
- Check the current branch and working tree status before editing.
- Preserve existing user changes unless explicitly instructed otherwise.
- Never edit, commit, or push directly to main or the default branch.
- Reuse the current working branch if it matches the task.
- Otherwise, propose a new working branch and wait for approval.
- Once approved, create the branch, push it to the remote, and set its upstream.
- Keep secrets, credentials, and local environment files out of commits.
- Stage only changes within the agreed scope and review them.
- Stop before committing if unrelated changes cannot be separated safely.
- Commit each completed and verified change autonomously.
- Write short English commit messages without trailers.
- Push each commit to the remote working branch immediately.
- For rejected pushes or divergent histories, propose a fix and await approval.
- Never force-push without explicit user approval.
- Merge branches only with explicit user approval.
- Merge approval includes publishing the merge to the remote.
- For merge conflicts, propose a resolution and wait for approval.
- Once the temporary branch is fully merged on the remote, delete it locally and remotely.
