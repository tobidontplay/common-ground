# Common Ground | FORGE Engineering Guide

## Method

- Frame: freeze roles, invariants, and boundaries.
- Own: track source control, configuration, decisions, and agent contributions.
- Realize: implement one vertical feature using DeepSpace rather than simulated infrastructure.
- Guard: test correctness, authorization, concurrency, privacy, and failure states.
- Explain: record evidence and practice tracing the code.

## Architecture

Preserve the official DeepSpace scaffold: Vite, React, TypeScript, Cloudflare Worker, Hono,
Durable Objects, file-based routes, providers, schemas, and worker registration. Keep the
static landing outside the dynamic `(app)` route group. Keep authenticated pages under the
existing protected group.

Recommended app-owned boundaries are domain rules and optimizer, synthetic demo service,
typed record adapters, server actions, and route experiences. Do not create a second generic
backend. Do not invent SDK signatures. Inspect installed types and official documentation when
the scaffold does not answer a question.

## Security invariants

Global app membership does not prove membership in a particular trip. Every sensitive path
must check trip-scoped membership. Sensitive server actions must derive identity from the
authenticated session, not a client-supplied user ID. Private rows must be owner-scoped or
returned only through guarded projections. A fake demo role switcher must never impersonate a
real account.

## Optimizer policy

The optimizer is a pure deterministic function. It enumerates atomic packages and bounded
component bundles, rejects malformed prices and scores, applies the conservative budget check,
and ranks feasible candidates using weighted utility plus a documented fairness adjustment.
Shared results contain only redacted labels, aggregate facts, revisions, and safe status.

## Verification

Run the actual package scripts and DeepSpace test commands available in `package.json`. Test
the public demo, 375px layout, independent authenticated browsers, private-row denial,
outsider denial, invitation states, stale recommendations, round immutability, duplicate
ballots, reconnect behavior, and exact budget boundaries. Never claim success without output.

## Release

The GitHub remote is the intended source of truth. Do not run `deepspace push` before the first
GitHub-owned deploy. Inspect `deepspace app source --json` and `deepspace status --json` before
the first source-producing deploy. Commit and review locally before release.
