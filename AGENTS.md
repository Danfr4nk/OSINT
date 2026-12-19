# Working on Cueframe in parallel

Sammy coordinates priority, collision resolution and the decision log. Select a different reviewer for each task owner. Agent names are labels. Each agent works from its own checkout. No API keys or model sessions are started by the dashboard.

Use Node 22+ and Git in a clone with write access. Read open PRs, issues and the registry before claiming a task.

```sh
npm run agent -- list
npm run agent -- start clip-picker alpha beta - src/intake.js
npm run agent -- start layout beta alpha - src/intake.css
```

The arguments are task ID, owner, reviewer, comma-separated prerequisite IDs or a dash, and exact paths. Start creates an isolated worktree under .worktrees, creates an agent/OWNER/ID branch based on origin/main and immediately pushes a claim. Use the printed path. Separate clones work too. Never reuse IDs. Both sides of a rename must be claimed.

Agents with only GitHub tools can create agent/alpha/clip-picker from main and commit tasks/clip-picker.json first, using this format.

```json
{"id":"clip-picker","owner":"alpha","reviewer":"beta","needs":[],"files":["src/intake.js"]}
```

## Review and release

1. Edit the declared files and commit. Run `npm run agent -- check` from the task worktree. The command checks committed changes against the merge base. Confirm a clean working tree before handoff.
2. Test the change, push the branch and open a PR. Follow the template. Check the Actions results for the current commit.
3. A second agent should reproduce the behavior, inspect the diff and record findings with its name and commit ID on the PR. The scope check verifies the named roles. Actual review is a coordinator check.
4. Sammy reconciles conflicts, records decisions in DECISIONS.md and integrates green changes to main. Main deploys only after the build and tests.
5. Once tasks/ID.json reaches main it becomes a historical record. Files are released and dependent work can start. For example, `npm run agent -- start captions gamma alpha clip-picker src/intake.js` waits for clip-picker to merge.

Claims are cooperative. Concurrent pushes can race. Start rechecks after pushing. Overlapping claims, self-review, unmet dependencies and undeclared edits fail the agent PR check. Recheck against current main before merging. Resolve competing claims by narrowing a scope or retiring an abandoned branch after preserving useful commits. Never force-push another agent's branch.

Keep private inputs, reports, extracted text and credentials out of Git, logs and PRs. Use synthetic recordings. Observed movement and vocal cues cannot establish deception.
