# AGENTS.md

Read <https://docs.deep.space/llms.txt>, then fetch the relevant documentation
page as Markdown by appending `.md`. The installed package types and CLI
`--help` describe the exact version in this project. Use your existing HTTP,
shell, and browser tools; no skill, plugin, connector, or session restart is
required. Installing the optional skill is a separate explicit choice.

## About this project

This is a **DeepSpace** app — a real-time collaborative app built on the
[`deepspace`](https://www.npmjs.com/package/deepspace) SDK and deployed to
Cloudflare Workers via `npx deepspace deploy`.

## Version control

The app's **cloud repo** on the DeepSpace platform is the default version
control; no external account is needed. The first DeepSpace push/pull/deploy
command installs its Git remote as `space`. **Don't set up GitHub (or another
git host) unless the developer explicitly asks.** With the default DeepSpace
source, commit before you deploy: the release records that commit and refuses
a dirty worktree. When the app ships from GitHub (latched from the checkout's
remote at the app's first release, permanently), deploy instead ships the
current checkout, including dirty or unpushed bytes, and records no commit
lineage for that release; use ordinary Git to decide what should be committed
and pushed. For parallel DeepSpace-source work: `workspace new -t "<task>"` →
commit → `workspace sync` → `workspace land`. Use `status`, `activity`,
`releases`, and `rollback` to recover context and inspect what is live.

## Project commands

```sh
npx deepspace auth login   # authenticate with app.space
npx deepspace dev start    # local dev server (vite + miniflare)
npx deepspace deploy       # deploy to <app>.app.space
npx deepspace push         # sync code to the app's cloud repo
npx deepspace agent tools <app> --json # discover tools and their input schemas
npx deepspace agent invoke <app> <tool> --input-file tool-input.json --json
npx deepspace add --list   # list optional features (messaging, etc.)
npx deepspace add <feature>
```

`worker.ts` already exposes the tools from `src/ai/tools.ts` over HTTP, MCP and
browser tools; add tools there instead of registering the routes again. For
local app tools, always run `agent tools` first and follow the returned
description and input schema rather than guessing arguments. `agent invoke`
reuses the current CLI login and requires no separate connection. If it reports
`not_authenticated`, run the refusal's action when present. In a
headless shell without an action, run `npx deepspace auth login --help` and use
the operator-supplied credential path it names; never invent credentials or put
a password on the command line.

## Local plain-language documentation

The `docs/` folder is intentionally ignored by Git and is for this workspace's
local operating notes.

When the user asks for commands, troubleshooting, a plain-language explanation,
or a repeatable verification procedure, create or update a short document in
`docs/` as well as replying in chat. Write for a reader who may copy and paste
the commands without knowing the tooling.

Each procedure document should include:

- The exact command to copy and paste.
- A short comment explaining what each command does.
- What success looks like.
- What to do when the command fails.
- Current limitations or steps that are not implemented yet.
- A reminder not to place passwords, tokens, or other secrets in source or
  command history.

Agents should check `docs/` for relevant local instructions before repeating a
workflow. Because `docs/` is ignored, these notes stay on this machine unless
the user explicitly force-adds a file with `git add -f docs/...`.

## Common Ground P00 contract

Common Ground is a React and TypeScript build exercise intended to be understandable and
modifiable during a live technical interview. The product brief in `FORGE/product-brief.md`
governs interface requirements, but never overrides secure DeepSpace architecture.

Work on one bounded feature at a time. Before edits, state the files to touch, constraints,
and acceptance criteria. After edits, report changed files, commands actually run and their
results, observed bugs, remaining risks, and a short interview-oriented explanation.
Never report a test as passed unless it ran. Do not silently replace the scaffold or change
the pinned DeepSpace version.

Use no em dash characters in source, comments, visible copy, prompts, tests, or documentation.
Use explicit types, pure business logic, integer cents for money, controlled form state,
real validation, and safe error states.

The signed-out demo may use clearly synthetic local state and localStorage. Real trips,
memberships, budgets, preferences, recommendations, invitations, and ballots must use
DeepSpace persistence and server-enforced authorization. A demo role switcher must never
change real identity or permissions. Protect private constraints from group views, payloads,
and logs. Do not implement bookings, payments, live hotel or flight search, or fabricated
current prices.
