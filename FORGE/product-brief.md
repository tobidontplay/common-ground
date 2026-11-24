# Common Ground | Obsidian Concierge Product Brief

## Purpose

Common Ground helps friends select a trip plan everyone can afford and reasonably enjoy
without displaying personal budget limits or preference weights to other members.

## Visual identity

- Theme: Obsidian Concierge, dark, futuristic, warm, and refined.
- Background: `#090A0F`.
- Elevated surface: `#11131A`.
- Hover surface: `#181B24`.
- Fine border: `rgba(255, 255, 255, 0.08)`.
- Primary accent: champagne gold `#E2B979`.
- Privacy and consensus: emerald `#10B981`.
- Recommendation and intelligence: indigo `#6366F1`.
- Headings: Plus Jakarta Sans.
- Interface copy: Inter.
- Prices and percentages: JetBrains Mono with tabular figures.

Avoid generic SaaS grids, default starter branding, bright white backgrounds, cluttered travel
portal aesthetics, and decorative elements without meaning. Support responsive layouts from
375px through 1440px and wider, keyboard use, visible focus, semantic labels, contrast, and
reduced motion.

## Roles and privacy

- Visitor: landing page and fictional Miami Weekend sandbox.
- Organizer: manages trip metadata, options, invitations, rounds, and personal constraints.
- Member: sees authorized group details, edits only personal constraints, and votes.
- Trusted server: reads private inputs only after checking identity and active trip membership,
  then returns group-safe results.

Never expose another member's budget, weights, individual utility, or private ballot. UI hiding
is not a privacy boundary. This is owner-scoped application privacy, not end-to-end encryption
or guaranteed anonymity.

## Planning rules

- Real groups support 3 to 6 active members.
- Prices are organizer estimates in integer cents, not live inventory or guarantees.
- Complete proposals are atomic and must not double-count components.
- Component candidates contain exactly one accommodation, one transport, and one or two distinct
  activities.
- Conservative affordability uses `ceil(groupCostCents / activeMemberCount)` and every active
  member's maximum budget is a hard requirement.
- Comfort, convenience, and experience scores are integers from 1 through 10.
- Weights are nonnegative integers totaling 100 and rank eligible candidates.
- A recommendation is a suggestion, not a reservation, payment, or binding agreement.

## Required surfaces

Public landing and fictional demo; My Trips; Create Trip; Group Room; Trip Options; My Private
Preferences; Recommendations; Group Decision; Members and Invitations; Account and Trip Settings.

Every relevant surface needs honest empty, loading, saving, success, error, disabled, stale,
and disconnected states. Real operations require confirmed backend results.

## Out of scope

Live hotels and flights, automated bookings, payments, price guarantees, live event discovery,
unlimited activity scheduling, arbitrary fee estimation, bank integrations, and nonessential
social features.
