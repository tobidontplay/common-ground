# Common Ground continuation handoff

Updated: 2026-11-27

## Current implementation checkpoint

The protected recommendation slice is now connected. `generateRecommendation`
checks active trip membership, reads member constraints only in the worker,
calls the pure optimizer, and persists aggregate recommendation fields without
budgets, weights, or member utility arrays. Preference and option writes mark
current recommendations stale. Invite redemption also updates collaborators on
existing shared trip rows.

The public Miami demo now keeps its fixtures and optimizer call in
`src/demo-service.ts`. Its fictional budget and role preview use localStorage
only, with a reset control. This state cannot access real trips or account
identity.

New verification result:

- `npx tsc --noEmit --pretty false` passed.
- `npm run test:unit` passed with 13 files and 48 tests.
- `npm run build` and `npm run dev` still stall before producing normal output.
- `npm run lint` also stalls before producing normal output.
- No browser, two-account, source audit, or deployment verification has run.

## What this project is

Common Ground is a DeepSpace app for helping a group choose a trip plan.
People can keep their own budget and preferences private while the group works
from a shared shortlist.

The public Miami Weekend area is fictional. It is only a demo and cannot read,
write, or change a real account or trip.

## What we have built

### Application structure

- The existing DeepSpace worker and RecordRoom are still the application
  backend.
- The existing React and TypeScript scaffold was preserved.
- DeepSpace schemas remain registered from `worker.ts` through
  `src/schemas.ts`.
- Authenticated server actions are registered in `src/actions/index.ts` and
  reached through `/api/actions/:name`.
- Protected pages live under
  `src/pages/(app)/(protected)/`.

### Real trip setup

An authenticated organizer can now:

1. Create a trip with a name, destination, and optional dates.
2. Add accommodation, transport, and activity options.
3. Edit an option.
4. Archive an option without deleting it.
5. Create an invitation for an email address.
6. Copy a short-lived invitation link.
7. Revoke a pending invitation.

An invited person can:

1. Sign in.
2. Open the invitation link.
3. Redeem it only when the signed-in email matches the invitation email.
4. Join the trip if the trip still has capacity.

### Privacy and authorization

- The worker gets the caller identity from the authenticated session.
- The client cannot choose another user's identity for a write.
- Every trip action checks active membership on the server.
- Only the organizer can manage trip options or invitations.
- Private preference rows are owner-scoped.
- Group views show safe member information only.
- Budgets, weights, raw private constraints, and invite token hashes are not
  returned in group responses.
- Invite tokens are stored as SHA-256 hashes, not as raw tokens.
- The six-member capacity is checked by server actions.
- Schema uniqueness protects trip membership, options, constraints, invites,
  recommendations, rounds, and ballots from duplicate rows where configured.

## Pages that exist

- `/` is the public fictional Miami demo.
- `/home` is the signed-in trip workspace.
- `/create-trip` is the real trip creation form.
- `/preferences` stores the signed-in member's private constraints.
- `/members` shows safe membership information and organizer invite controls.
- `/trip-options` shows options and organizer edit and archive controls.
- `/recommendations` calls the protected optimizer action and displays safe
  aggregate plans, stale states, no-solution states, and errors.
- `/decision` is an honest placeholder. Approval rounds are not connected
  yet.

## Test evidence

These commands have passed:

```sh
npx tsc --noEmit --pretty false
npm run test:unit
git diff --check
```

The unit result was 13 test files and 48 tests passed.

Direct esbuild transforms also passed for the touched routes and action
modules.

These checks have not passed yet:

- `npm run build` stalled during Vite transformation without completing.
- `npm run dev` did not produce a usable server.
- `npm run lint` stalled without completing.
- `npx deepspace app source --json` could not reach the auth service.
- Browser smoke, API, end-to-end, and two-account authorization checks were
  not run.
- No DeepSpace deployment was performed.

Do not describe the stalled checks as passing. The next verification step is to
restart the computer or terminal, run the local server again, and rerun the
full validation matrix.

## How to continue after restarting the computer

Open a terminal in the project directory:

```sh
cd "/Users/sunless/Desktop/common ground/common-ground"
git status --short --branch
npm run test:unit
npm run type-check
npm run build
```

Then start the local DeepSpace app:

```sh
npm run dev
```

If the command asks for authentication, use the normal DeepSpace login flow.
Never put a password, token, or cookie in a command, source file, or log.

After the server works, verify the P07 flow with two signed-in accounts:

1. Organizer creates a trip.
2. Organizer adds an option.
3. Organizer creates an invite.
4. Member redeems the invite.
5. Member refreshes and sees the shared trip and option.
6. Member tries the organizer action directly and receives an authorization
   failure.
7. An unrelated account guesses the trip ID and receives no trip data.

Before any deployment, inspect source ownership and status:

```sh
npx deepspace app source --json
npx deepspace status --json
npx deepspace deploy --help
git remote -v
git status --short --branch
```

The current GitHub remote is `origin`, pointing to the Common Ground
repository. This handoff does not authorize deployment.

## What remains

The next engineering stages are:

1. Make typecheck, build, and local DeepSpace startup return normally.
2. Run browser and two-account P07 validation.
3. Complete browser verification of the protected optimizer and privacy boundary.
4. Diagnose the build, lint, and local server stalls.
5. Implement immutable approval rounds and ballots.
6. Perform the privacy red-team pass.
7. Run the final release audit and ask for explicit deployment approval.

## Important source-control state

The implementation is saved in the Git commit and pushed branch described by
the final assistant handoff. The ignored `docs/` directory is normally not
tracked, so this handoff must be force-added if it should travel with the
repository:

```sh
git add -f docs/CONTINUATION-HANDOFF.md
```

The source files and tests should be added normally. Review `git status` before
committing. Do not use destructive reset commands to clean this worktree.
