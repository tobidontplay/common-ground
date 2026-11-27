# Common Ground progress audit

## Exact checks

```sh
npm run type-check
npm run test:unit
npm run build
```

The first command checks TypeScript without emitting files. The second runs the
unit suite. The third builds the Vite application.

Success means each command exits with status 0. If type checking or the build
does not finish, rerun the command directly from the project root and inspect
the first diagnostic. If a DeepSpace test requires authentication, record it
as skipped rather than calling it passed.

The reliable local unit invocation for this workspace is:

```sh
npm run test:unit -- --pool=threads --maxWorkers=1 --no-file-parallelism
```

This avoids the default worker startup issue and currently passes all 12 unit
test files and 46 tests. Vitest inlines `@base-ui/react` for the SSR test path
through `vitest.config.ts`.

## Current scope

The current slice includes organizer-owned trip creation, organizer-only
curated option creation and editing, expiring email-bound invite redemption,
invite revocation, owner-scoped private preference persistence, an isolated
fictional demo, and a protected server-side recommendation action.

Approval rounds, ballots, realtime trip synchronization, and the final security
red-team pass are not implemented yet.

Never put passwords, bearer tokens, or other secrets in source files or shell
history.
