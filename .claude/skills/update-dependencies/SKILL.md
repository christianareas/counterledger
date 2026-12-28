---
name: update-dependencies
description: Takes a Dependabot PR to the latest versions with the repository's update script, checks that the types, linters, and build still pass, and updates the PR to match. Use when updating dependencies or working on a Dependabot PR. Stops for major updates and before merging.
---

# Update Dependencies

Dependabot opens two grouped PRs on Mondays, one for npm and one for GitHub Actions, as `.github/dependabot.yml` sets up. It opens a separate PR for each major update, which can need code changes.

Dependabot often trails the latest release and leaves packages out of its group. This skill takes a PR the rest of the way with the repository's update script, checks it, and updates the PR to match. CI alone can't clear it, because the lint workflows comment on what they find, but pass unless 10 or more findings are in files the PR doesn't change.

Commit and push only when the user says to. Stop before merging, and merge only when the user asks, with the `add-and-remove-worktrees` skill.

Before you push, stop and ask if anything needs the user's attention, such as:

- A new lint finding
- A major version bump
- A change outside `package.json`, `package-lock.json`, and `biome.json`

## Find the PR

```bash
gh pr list --author app/dependabot
```

Work on one PR at a time, and finish it before you start the next. Start with the grouped npm PR, because the update script updates every npm package. If no PR is open, say so and stop. Set up the PR's worktree with the `add-and-remove-worktrees` skill, and read the PR's title and description, which you'll replace later.

## Update an npm PR

Start from a clean `git status`. If there are uncommitted changes, stop and ask.

When the user says to, merge `main` into the PR, so you run the current update script. If the branch is already current, the merge does nothing. If the merge conflicts, stop and ask.

```bash
git fetch origin && git merge origin/main
```

Run the update script:

```bash
npm run update:all
```

It also installs major updates. If it installed one that the PR isn't for, put that package back on its current major version, because Dependabot opens a separate PR for it:

```bash
npm install <package>@<current-major>
```

If the PR is for a major update, read the package's release notes and run the checks. Then stop, tell the user what broke and which code needs to change, and ask whether to go ahead.

Show the user the change. When they say to, commit only the files it changed, with the message `Updated <package> to <version>.`, naming each package that changed.

`update:all` runs `npm outdated` near the end, and a clean run means nothing is left behind. It also runs `biome migrate`, which updates the `$schema` URL in `biome.json` and renames any rule the new version renamed.

## Check an npm PR

1. `npm ci` passes. It's the command CI runs, and it fails if `package.json` and `package-lock.json` disagree.

2. `npm ls --depth=0` matches the versions in `package.json`.

3. `git diff --name-only origin/main...HEAD` lists only `package.json`, `package-lock.json`, and, for a Biome bump, `biome.json`. Every change in `package.json` is in `dependencies` or `devDependencies`.

4. `npm run type-check` passes.

5. `npm run lint:code` and `npm run lint:markdown` report nothing new. A new linter version can add or widen rules. If one reports findings, run the previous version on the same content, with the same arguments, and compare the findings themselves, not just how many there are:

   ```bash
   for v in <old-version> <new-version>; do
     npm install --no-save rumdl@"$v"
     npx rumdl check --color never | grep -E ':[0-9]+:[0-9]+: \[MD' | sort > "/tmp/rumdl-$v.txt"
   done
   diff /tmp/rumdl-<old-version>.txt /tmp/rumdl-<new-version>.txt
   ```

   Install each version, because `npx rumdl@<old-version>` runs the installed version when you're in the repository. For Biome, install `@biomejs/biome` instead, and run `npx biome check --max-diagnostics=none --reporter=github | sort`. If the previous Biome can't read `biome.json`, it reports a configuration error and checks nothing, so use `main`'s `biome.json` for that run.

   Findings both versions report were already there, so leave them. A finding only the new version reports needs the user: fix the content, or change `.rumdl.toml` or `biome.json` in a separate PR.

6. `npm run build` passes.

7. `npm run audit:dependencies` reports its findings. `npm audit` exits 1 on any finding, so report the results instead of stopping. To see which findings affect production, add `-- --omit=dev`, which leaves out the development dependencies.

## Check a GitHub Actions PR

Actions are pinned to commit SHAs, with the version in a comment, such as `actions/checkout@<sha> # v7.0.1`. For each bumped action, check that the SHA matches the version's tag:

```bash
git ls-remote https://github.com/<owner>/<action> 'refs/tags/<version>*'
```

For an annotated tag, compare the line that ends in `^{}`. Then check that the workflows ran on the PR and passed, with `gh pr checks <number>`. An action that fails to start shows up as a workflow error, not a lint or type error.

## Update the PR

Skip this for a GitHub Actions PR, which has no later commits. For an npm PR, push when the user says to. Then update the title and description to match what's in the PR now.

The title names each direct dependency that changed, such as `chore(deps): bump next to 16.6.0 and zod to 4.7.0`. If they're all development dependencies, it starts with `chore(deps-dev)`.

The description follows this template. Keep Dependabot's own description, unchanged, at the end:

```markdown
| Package | From | To |
| --- | --- | --- |
| `<package>` | <old> | <new> |
| `<package>` (indirect) | <old> | <new> |

<The packages already at their latest versions, such as "`rumdl` (0.3.2) is already at latest.">

Changes beyond Dependabot's:

- <One item per later commit, saying what it changed and which script made the change.>

<Anything else a reviewer should know.>

Validation:

- [x] <One item per check, with its result.>

Dependabot no longer rebases this PR. Don't comment `@dependabot recreate`, which would drop the later commits.

<details>
<summary>Dependabot's original description</summary>

<Dependabot's description.>

</details>
```

## Report

Give the user the PR's link, the version table, the check results, and anything that needs their attention. If another Dependabot PR is open, say so. Don't merge either one.

When the user says the PR is ready for review, move it to In Review with the `open-pull-requests` skill.
