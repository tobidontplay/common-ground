# Common Ground next steps

Updated: 2026-11-27

This is the easiest way to continue the Common Ground build. It describes the
actual workspace state, not an assumed clean scaffold.

## Current status in plain language

The project is between P07 and P08 of the FORGE prompt sequence.

Implemented in code:

- The DeepSpace React, TypeScript, Hono, Worker, RecordRoom, and schema
  scaffold is preserved.
- The public page has a fictional Miami demo. It uses synthetic fixtures and
  the shared pure optimizer. Its budget slider, role preview, localStorage
  state, and reset control cannot access real accounts or trips.
- Domain types, validation, integer-cent money rules, and the pure optimizer
  are implemented and tested.
- Authenticated trip creation, organizer option management, invitations,
  redemption, revocation, membership checks, capacity checks, and private
  preference saving are implemented.
- The protected recommendation action now reads private constraints in the
  worker, calls the pure optimizer, and persists aggregate results only.
- Preference and option changes mark existing recommendations stale.
- Invite redemption updates collaborator access on existing shared trip rows.

Not verified yet:

- The Vite production build does not finish in the current environment.
- The DeepSpace local development command does not finish startup in the
  current environment.
- ESLint does not finish in the current environment.
- Browser smoke tests and two-account privacy tests have not run.
- DeepSpace source ownership has not been confirmed because the CLI could not
  reach the auth service.
- No deployment has been performed.
- Approval rounds, ballots, realtime trip synchronization, security red-team
  work, and release audit remain future stages after P08.

## Files to understand first

- `FORGE/prompt-sequence.md`: the authoritative P00 to P15 stage sequence.
- `FORGE/product-brief.md`: product, privacy, and interface requirements.
- `worker.ts`: Worker, Durable Object, route, and schema assembly.
- `src/schemas.ts`: registered collections.
- `src/schemas/trips-schema.ts`: trip data columns and permissions.
- `src/server/action-routes.ts`: authenticated action boundary.
- `src/server/trip-access.ts`: trip-scoped membership check.
- `src/domain/trips.ts`: domain types and validators.
- `src/domain/optimizer.ts`: pure recommendation algorithm.
- `src/actions/generate-recommendation.ts`: protected recommendation flow.
- `src/actions/private-constraints.ts`: owner-scoped preference writes.
- `src/demo-service.ts`: fictional demo fixtures and optimizer call.
- `src/pages/index.tsx`: public demo UI.
- `src/pages/(app)/(protected)/recommendations.tsx`: real recommendation UI.

## Step 1: Open a terminal in the project

```sh
# Move into the Common Ground project.
cd "/Users/sunless/Desktop/common ground/common-ground"

# Confirm the branch and see whether any files are unexpectedly changed.
git status --short --branch
```

Success looks like the expected Common Ground branch and only the changes
described in the latest handoff. Do not run a reset command to clean the tree.

## Step 2: Run the checks that currently work

```sh
# Check TypeScript without writing compiled files.
npx tsc --noEmit --pretty false

# Run the deterministic unit and privacy-focused action tests.
npm run test:unit

# Check for whitespace errors in the pending diff.
git diff --check
```

Success currently means typecheck exits with code 0, Vitest reports 13 files
and 48 tests passed, and `git diff --check` prints nothing.

If typecheck fails, fix the first reported TypeScript error before running the
other commands. If a unit test fails, read the failing assertion and do not
describe the suite as passing.

## Step 3: Retry the local development server

```sh
# Stop a previous DeepSpace process if one owns the normal port.
npx deepspace dev kill --port 5173

# Start the React frontend and local DeepSpace Worker together.
npm run dev
```

Success looks like a printed local URL, normally `http://localhost:5173`.
Keep that terminal open while testing. Press Control-C to stop it.

If startup stalls or fails:

```sh
# Remove only generated Vite and Wrangler deployment caches.
rm -rf node_modules/.vite .wrangler/deploy

# Reinstall the exact locked dependencies.
npm ci

# Retry the local server.
npm run dev
```

If this still stalls, record the last printed line, Node version, npm version,
and available disk space. Do not delete source files, `.git`, the package lock,
or local account data.

## Step 4: Retry the production build and lint

```sh
# Build both the React client and the Cloudflare Worker.
WRANGLER_WRITE_LOGS=false npm run build

# Run the repository lint rules.
npm run lint
```

Success means both commands exit with code 0. The build should produce
`dist/client` and `dist/common_ground`.

The current workspace has observed both commands stalling without normal
completion. If that happens again, do not call the build successful. Capture
the last output and investigate the Vite, Cloudflare plugin, or environment
process that is waiting.

## Step 5: Verify the public demo while signed out

Open `/` in a private or signed-out browser window.

1. Confirm the page says the data is fictional or synthetic.
2. Move the fictional budget slider.
3. Confirm the displayed plan or score can change.
4. Change the fictional role preview.
5. Confirm this changes only demo copy and does not sign in, change the URL
   identity, or open a protected trip.
6. Select Reset demo.
7. Confirm the budget and role return to their defaults.
8. In browser developer tools, confirm there are no protected action requests
   or real trip queries from the landing page.

The browser storage key used by this demo is synthetic:
`common-ground-demo-budget-cents`.

## Step 6: Verify the real trip setup with two accounts

Use two separate signed-in test accounts. Do not place their passwords or
tokens in a command, source file, screenshot, or committed document.

Organizer account:

1. Open `/home`.
2. Create a trip with a name and destination.
3. Add one accommodation, one transport, and one activity option.
4. Edit an option and confirm the acknowledged success state.
5. Create an invitation for the member account's email.
6. Copy the invitation link.

Member account:

1. Open the invitation link while signed in with the matching email.
2. Redeem the invitation.
3. Refresh `/home` and confirm the shared trip and options are visible.
4. Save private preferences from `/preferences`.
5. Open `/recommendations` for the trip.

Negative checks:

1. A regular member must not be able to create, edit, or archive options.
2. A regular member must not be able to create or revoke invitations.
3. A different email must not redeem the invitation.
4. An expired, revoked, or already-used invitation must fail safely.
5. A seventh active member must be rejected.
6. An unrelated account guessing the trip ID must not receive trip data.
7. A member must never receive another member's budget, weights, raw
   constraints, or per-member utility in a response or WebSocket message.

## Step 7: Verify the protected recommendation boundary

After at least three active members have saved preferences and the organizer
has added all three option categories:

1. Click Generate recommendation.
2. Confirm the action request contains only the trip ID.
3. Confirm the response contains safe plan labels, aggregate costs, and
   aggregate scores only.
4. Confirm no budget, weight, private constraint, or member utility array is
   present in the response.
5. Change one member's private budget and save it.
6. Confirm the previous recommendation becomes stale.
7. Generate again and confirm a new plan version is persisted.
8. Try the action with an unrelated account and confirm it is denied.
9. Remove a required option category and confirm the user receives a safe
   no-solution or incomplete-shortlist state.

## Step 8: Check DeepSpace source ownership before deployment

These commands are read-only. Run them only after the local checks are clear.

```sh
# Show the app's permanently recorded source provider.
npx deepspace app source --json

# Show what the next deploy would use and the app's current status.
npx deepspace status --json

# Inspect the current deploy flags without deploying.
npx deepspace deploy --help

# Confirm the local Git remote before any source-producing command.
git remote -v
```

Success means the source provider and next-deploy inference are understood.
The current remote is `origin` and points to the Common Ground GitHub
repository. Do not run `deepspace push` before source ownership is understood,
because the first source-producing action can permanently claim DeepSpace
source.

If the command reports that the auth service is unreachable, retry when the
network is available. Do not invent credentials and do not put a password on
the command line.

## Step 9: What remains after P08

Do not skip these stages:

1. P09: authorized realtime synchronization and reconnect behavior.
2. P10: immutable approval rounds, named or private ballots, stale-round
   invalidation, and concurrency tests.
3. P11: privacy and security red-team review with negative tests.
4. P12: visual, keyboard, mobile, contrast, motion, and empty-state QA.
5. P13: public README and FORGE evidence journal.
6. P14: live coding rehearsal without the agent making the modification.
7. P15: release audit, human approval, deployment, logs, and fresh-browser
   verification.

## Secret and data safety reminder

Never place passwords, OAuth codes, bearer tokens, cookies, private constraints,
real email addresses, or account registry files in source, command history,
screenshots, committed docs, or test fixtures. Use the normal DeepSpace OAuth
flow when the CLI asks for authentication.
