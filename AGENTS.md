# Agent Instructions

This project is CounterLedger's source. CounterLedger is a personal-finance dashboard inspired by Mint and Monarch. It aggregates financial data from connected financial institutions into a single view. Each connection is one [Plaid Item](https://plaid.com/docs/quickstart/glossary/#item).

To learn more, see the [README](README.md).

It's built with:

- Next.js (App Router)
- TypeScript
- Drizzle
- PostgreSQL on Neon
- Plaid (chosen over Teller for its SoFi support)

It's for personal use only, not a multi-user product, but follow best practices anyway. For example:

- Reuse what the codebase already has.
- Prefer the standard library or the platform to a new dependency.
- Don't skip validation, error handling, or security.

It's local-first and deployed to Vercel. A SwiftUI iOS app is a longer-term goal, so keep the API layer clean and well structured.

## Directories and Files

The following sections list this project's main directories and files. The API and database are separate concerns, and the adapters map data from one to the other.

### API

The following files define the API routes, the Plaid client and sync they use, their error responses, and their request and response schemas:

- `src/app/api/plaid/create-link-token/route.ts`:
  The route that creates the Link token, which opens Plaid Link.

- `src/app/api/plaid/exchange-public-token/route.ts`:
  The route that exchanges the public token for an access token, creates the institution and connection, and runs the connection's initial sync.

- `src/app/api/plaid/sync/route.ts`:
  The route that syncs every connection's accounts and transactions on demand.

- `src/app/api/plaid/webhook/route.ts`:
  The route that verifies each webhook's JWT and syncs one connection.

- `src/lib/plaid/index.ts`:
  The Plaid client.

- `src/lib/plaid/sync.ts`:
  The per-connection sync that `exchange-public-token/route.ts`, `sync/route.ts`, and `webhook/route.ts` share.

- `src/lib/api/errors.ts`:
  The reusable functions that handle caught errors.

- `src/lib/schemas/api.ts`:
  The Zod schemas for API requests and responses.

### Adapters

The `src/lib/plaid/adapters.ts` file maps Plaid fields to database fields.

### Database

The following files define the Drizzle client, database schema, and database operations, respectively:

- `src/lib/db/index.ts`
- `src/lib/db/schema.ts`
- `src/lib/db/plaid/sql.ts`

### Configuration

The following directories and files set the agent's permissions and skills, hold its worktrees, list the environment variables, adjust Next.js's defaults, and store Postman's files:

- `.claude/settings.json`:
  Claude Code's project settings, which make it ask before it copies `.env*` files, commits, pushes, merges, opens a PR, or marks one ready. They also block Claude Code from reading `.env*` files (other than `.env.example`) or moving worktrees.

- `.claude/skills/`:
  Skills for recurring tasks, one folder per skill. To learn more, see [Rules and Skills](#rules-and-skills).

- `.claude/worktrees/`:
  One worktree per task. Git ignores `.claude/worktrees/`.

- `.env.example`:
  Every environment variable, with placeholder values. When you create, update, or delete a variable, update `.env.example` to match.

- `next.config.ts`:
  Only the settings that Next.js doesn't apply by default, such as loading Tailwind with `@tailwindcss/turbopack`.

- `postman/` and `.postman/`:
  The files that Postman's Git sync writes.

## Rules and Skills

A rule is a constraint or convention you should always follow. A skill is a procedure, or set of procedures, that may also include scripts and resources. To learn more, see:

- [Steering Claude Code: When to Use `CLAUDE.md`, Skills, Hooks, and Subagents](https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more)
- [Agent Skills](https://agentskills.io)

For this project, rules belong in this file (`AGENTS.md`). And skills belong in `.claude/skills/`. If a rule increases in scope (for example, from one step to several, or from a concise sentence to a convoluted one -- or a paragraph), consider migrating it to a skill. Propose any such change to a human for approval.

Rules and skills are listed in the following sections, organized by the type of task. If you add a new rule or skill, follow this project's patterns.

Write rules and skills so any agent can follow them, and address the agent as "you." Give the generic steps, such as changing to a directory. When a Claude tool helps, mention it after the generic step, with a lead-in such as "For example, Claude can...” or "With Claude, you can also...” `.claude/settings.json` works only in Claude Code, so don't rely on it alone.

Don't document something that's documented elsewhere. Link to it instead. For example, don't document how to use [Drizzle's transactions](https://orm.drizzle.team/docs/transactions). However, you can add further guidance. For example, you can say to name the transaction variable `tx` and why.

### Manage Issues

- Before you get started, find or ask for an issue on the [CounterLedger board](https://github.com/users/christianareas/projects/5). If there's none, create one. Dependabot PRs have no issue. The board adds each one on its own, by its `dependencies` label.
- To create an issue, update one, or change its status, use the [`create-and-manage-issues`](.claude/skills/create-and-manage-issues/SKILL.md) skill.
- Status is To Do when the issue or Dependabot PR is added, In Progress when its worktree is created and while its PR is a draft, In Review when its PR is ready for review, and Done when the PR merges. The board sets To Do and Done; humans and agents set In Progress and In Review.
- If a task's scope changes, update the issue and PR to match.
- If a PR handles something another open issue lists, remove it from that issue, and say what you removed.
- When an issue moves to In Review, ask whether to review the PR. Run a review only when the user asks for one. For example, Claude can use `/code-review`.

### Work in a Worktree

- A human starts each task's session in the main checkout, not in a worktree.
- To set up and enter a worktree for an issue or Dependabot PR, or to remove it after the merge, use the [`add-and-remove-worktrees`](.claude/skills/add-and-remove-worktrees/SKILL.md) skill.
- Name a task's worktree `.claude/worktrees/<issue-number>/`, on branch `<issue-number>-<short-name>`. A Dependabot PR's worktree uses the PR number, on Dependabot's branch. Issues and PRs share one number sequence, so a PR's number never matches an issue's.
- Give each worktree its own `.env.local`, copied from the main checkout, and its own `npm install`.
- Change to the worktree before you edit anything. Until then, your edits land in the main checkout.
- If you can name sessions, title a task's session `#<number> <PR title>`, with the issue's number, or the PR's for a Dependabot PR. Until there's a PR, use the issue's title.
- Don't move a worktree that was created for your session. Your session stays tied to the old path.
- All worktrees share one Neon database and one ngrok tunnel, so only one worktree at a time runs migrations or tests webhooks.
- Claude reads `.claude/settings.json` from the main checkout, and may read `.claude/skills/` from there too, so test changes to them after they merge.

### Write Code

- When one thing is done a certain way, do it that way everywhere.
- Have routes own the Plaid SDK calls, adapters own the field mapping, and `src/lib/db/plaid/sql.ts` own the database operations, so only routes and adapters change if the Plaid SDK does. Map Plaid data to the schema's shape as soon as a route receives it.
- Keep the initial sync in `exchange-public-token`. Plaid requires it to activate webhooks.
- Prefer inline, flat code that reads top to bottom over extracted helper functions. For example, webhook verification stays inline in its route.
- Use section comment banners (`// ----`) as visual separators.
- Import with the `@/*` path alias, which maps to `src/*`.
- Spell out variable names, and name them for what they represent in the domain, such as `plaidAccount`, not `a`.
- Name a Drizzle transaction variable `tx`, not `transaction`, to avoid confusion with financial transactions.
- Say created, updated, and deleted, not added, modified, and removed.

### Write API Routes

- Throw a separate error for each missing environment variable.
- Keep snake_case keys in Zod schemas for external payloads, such as Plaid webhooks.
- Keep auth and verification error messages generic, so they don't leak specifics.
- Make responses reflect what happened. For example, report 0 updated if nothing changed.
- Return 204 for a webhook event that's received but not acted on.
- Use try/catch in every API route, and return an explicit error response with status 500.

### Use the Database

- The app stores financial institutions, accounts, balances, and transaction history, along with each connection's `plaidAccessToken`. Bank logins go through Plaid and never touch this app.
- Generate UUID primary keys in application code with `randomUUID()`, not `defaultRandom()`, and point foreign keys at UUID primary key columns.
- Prefix Plaid-sourced fields with `plaid`, such as `plaidItemId`.
- Have query helpers return `undefined`, not `null`, when there's no result, with no null coalescing.
- Use explicit create and update branches instead of upserts when you need to track which operation happened.

### Manage Dependencies

- Use npm. #11 tracks whether to change package managers.
- To update dependencies or work on a Dependabot PR, use the [`update-dependencies`](.claude/skills/update-dependencies/SKILL.md) skill.
- Before you adopt a dependency, explain the trade-offs and ask.
- Write every `package.json` dependency as `^<full version>`, such as `"jose": "^6.2.15"`, not `^6` or an exact pin.

### Add Scripts

- If a human or agent runs a command often, you should propose adding it to `scripts` in `package.json`. Its name and order should follow the file's pattern.
- If the script or command needs further context, add a rule to this file in an appropriate location.

### Name Things

- Use CMoS (18th edition) title case and Merriam-Webster for headings, issue and PR titles, statuses, and workflow names. For example, write "To Do" and "Auto-Add". Dependabot PRs are the exception. Their titles use `chore(deps): bump …`, as the `update-dependencies` skill describes.

### Run the Development Server

- Humans run the development server on ports 3200–3209. You use 3210–3219, one per worktree, with `npx next dev -p <port>`.
- Before you start, see what's running. `lsof -nP -iTCP:3210-3219 -sTCP:LISTEN` lists what's listening on the agents' ports.
- `dev:tunnel` forwards the shared ngrok tunnel to port 3200, where Plaid's webhooks arrive. Before you test webhooks, ask the user.
- When you're done, stop your server. You can also stop a server in the agents' range that's no longer in use, but don't stop, restart, or reuse one outside it, which a human may be using.

### Lint and Validate

- If you edit Markdown, run `npm run lint:markdown`.
- If you edit code or config files, run `npm run lint:code`. If you edit `.ts` or `.tsx` files, also run `npm run type-check`.
- Before you open a PR or push, run `npm run type-check`, `npm run lint:all`, and `npm run build`.
- Biome is the only code linter. Don't add ESLint back, or turn on Biome's YAML or Markdown handling, without asking. Biome's Markdown formatter rewrites rumdl's tables.
- Biome skips the files the repository's `.gitignore` lists, but not the ones a global excludes file lists. List a tool's local files, such as `.claude/settings.local.json`, in `.gitignore`, or Biome lints them.
- Add each new linter to `lint:all`.

### Branch and Commit

- Make one logical change at a time, and propose its commit message with it. Give each change its own commit, so its diff is small enough to review quickly and its message describes the whole commit.
- Stage each change once you've made it, so `git diff --staged` shows exactly what its commit will contain. Before you start a change for a different commit, ask whether to commit the staged one.
- Write commit messages in the past tense, short and ending with a period, such as "Limited PLAID_ENV to sandbox and production."
- Don't commit or push unless asked. Each set of changes needs its own go-ahead. Humans ask for a change and then review the diff, and there's no diff to review once it's committed.
- Run `git commit`, `git push`, and `git merge` from the worktree, without `-C` or `-c`. With Claude, `.claude/settings.json` asks before these commands only in that form.
- Don't commit debugging code, such as `console.log` calls, or secrets, such as `.env*` files other than `.env.example`, API keys, or tokens.
- Don't read `.env*` files, except `.env.example`. To copy one, give the user the `cp` command to run.
- This repository is public. Don't name private repositories or organizations in it, or in issues, PRs, or commits.

### Open and Merge Pull Requests

- To push a task's branch and open its PR, or to mark a draft ready for review and move its issue to In Review, use the [`open-pull-requests`](.claude/skills/open-pull-requests/SKILL.md) skill. Open the PR as a draft unless the user asks otherwise, and push, open, or mark it ready only when the user says to.
- When a PR is ready for review, say so. Don't say it needs the owner's approval, because GitHub doesn't let anyone approve their own PR.
- When you resolve a review conversation, leave a reply that explains why. For example, name the commit that fixed the problem, or say why you didn't fix it.
- Merge only when the user says to, using the `add-and-remove-worktrees` skill. `main` requires one approval as a deliberate self-review checkpoint, so don't suggest dropping it.

## Accepted Risks

Don't raise these in reviews:

- `plaid/legacy`:
  Four files import it until #13 migrates to the new Plaid SDK.

- The open-ended `engines.node` range (`>=26`):
  It's deliberate, to run the latest Node.js. If a new major version breaks something, that gets looked into then.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
