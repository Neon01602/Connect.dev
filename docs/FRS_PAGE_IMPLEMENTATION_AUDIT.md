# Connect.dev — FRS v2.1 Implementation Audit
**Updated:** 2026-12-03  
**Branch:** `main`

This audit reflects code added in the current milestone. It is not a claim that the application has passed local builds, database migrations, browser testing, or production acceptance tests.

## Implemented in this milestone

### Event creation and publishing
- Dedicated eight-step event builder at `/dashboard/events/new`.
- Basic event information, date/time, format, branding/theme, venue, capacity, objectives, agenda sessions, visibility and joining settings.
- Questionnaire builder with single choice, multiple choice, dropdown, short text, long text, required and optional Other.
- Event-enabled networking intentions and configurable matching weights.
- Draft persistence through `PATCH /api/events/[eventId]`; creators can resume drafts at `/dashboard/events/[eventId]/edit`.
- Publishing validates that at least one networking intention is enabled and creates/updates the event matching configuration.
- Drafts receive unique event codes; QR display remains automatic on published event cards.
- Creator participation is persisted when a draft is created and re-ensured on publish.
- Creator-only event management at `/dashboard/events/[eventId]/manage`, with participation completion statistics, attendee list, joining controls and event lifecycle actions.
- Event cards route owners to management and participants to the event welcome journey.

### Participant journey
- Event welcome page with event summary and agenda.
- Event questionnaire page with persisted answers scoped to the event participation.
- Networking intentions page with participation-scoped selections.
- Recommendations page with ranked scores and explainable reasons.
- Recommendation scoring considers configured weights for skills, interests, networking intentions and questionnaire response overlap.
- Recommendation records and matching runs are persisted.
- Event participant profiles are privacy-filtered and only visible to active participants sharing an event.

### Network and account
- Discover/mutual matching now incorporates event intentions and questionnaire responses alongside universal profile skills/interests.
- Connection request accept/decline/withdraw and dismiss-without-decline behaviour.
- Persistent connection removal.
- Floating incoming-request card and persistent notification inbox with read state.
- Profile discoverability control.
- Account deletion/deactivation requires password confirmation, revokes sessions, anonymises profile details and protects upcoming/live hosted events.
- Branded 403 and 404 pages.\n- Profile social/professional links render as labelled platform buttons on own and participant profiles; URLs are restricted to HTTP/HTTPS.\n- Link scanner imports public GitHub profile/repository metadata and public portfolio metadata after preview/confirmation; LinkedIn link is supported but automatic data import awaits approved LinkedIn OAuth.\n- Participant profile popularity indicator is calculated from accepted connections and profile completeness; total accepted connections are displayed separately.\n- Participant profile exposes event discovery context, mutual-match state and a Connect action that creates a request tied to that event.\n- Connections list supports search by name, designation and organisation.\n- Public participant profiles show a connection total and an explicitly labelled heuristic popularity score.\n- Shared accessible loading skeletons, shimmer indicators and spinners for route transitions and key data/submission states.\n- Event QR supports PNG download, copy code, full-screen display, native share (with copy fallback) and browser print / Save as PDF.\n- Creator can export a privacy-safe participant networking CSV with participation and completion statuses.\n- Home shows a Live Now card for live events and keeps Create Event on the Events section; mobile bottom navigation now follows Home, Events, Matches, Requests and Profile.\n- My Profile shows a mutual-match summary linking to the Mutual Matches section.\n- Notification inbox supports All / Unread / Read filters, day grouping, mark-read and delete actions.

## Remaining gaps

### Event platform
- Approval-based joining is not implemented. Publishing explicitly rejects events configured for approval; choose unique event code.
- Event image/logo/banner uploads are not implemented; the builder currently accepts image URLs.
- A designed poster PDF template and public event landing/preview remain outstanding. Browser print / Save as PDF is available but is not a generated branded PDF artifact.
- Event management still needs an explicit edit-after-publish policy, aggregated questionnaire response distributions and richer analytics. Creator-side participant removal is now implemented with participation deactivation and cleanup of pending event requests/recommendations.
- Capacity enforcement requires concurrent-request/load testing.

### Matching and networking
- Matching is a transparent baseline, not a trained/validated recommendation model.
- Complementary-skill semantics, filters, 20-item pagination and full recommendation tuning UI need refinement.
- Immediate request card is a dashboard inbox overlay; true online presence / push delivery is not implemented.
- Profile-based connection removal confirmation and richer network search/filter controls still need UI polish.
- Mutual-match symmetry and scoring thresholds require product acceptance tests.

### Account and security
- Email verification, resend workflow, forgot-password and reset-password token delivery are not complete. A transactional email provider and verified sending domain/credentials must be configured before implementing delivery; do not expose reset tokens in production responses.
- Login lockout/rate limiting, CSRF/rate-limit hardening and audit logging need implementation and security testing.
- Profile picture upload and granular per-field profile visibility are not implemented.\n- LinkedIn automatic profile import is not implemented; use an approved LinkedIn OAuth integration rather than scraping. Email remains private; the current discoverability toggle is profile-wide.
- Account deletion is soft deactivation/anonymisation; legal retention and event ownership-transfer policy need product review.

### Quality and release
- The latest local typecheck, lint, production build and browser/device tests have not yet been verified for this update. GitHub Actions is running for the latest commits.
- Verify Prisma schema against the target Neon database before applying `db push`.
- Seed reference data before publishing events: `npm run db:seed`.
- Add automated API tests for event ownership, creator participation, questionnaire validation, intention persistence, matching privacy, request lifecycle, deletion and capacity limits.
- Test mobile layouts and QR scanning on HTTPS using physical devices.

## Suggested acceptance sequence

1. Create a new event through all eight wizard steps, save as draft, reload and resume.
2. Publish the event; verify creator participation, unique code and automatic QR.
3. Join with a second account; complete questionnaire and intentions.
4. Complete the same onboarding with a third account and create overlapping profile/event data.
5. Generate recommendations on both accounts; compare ranking, reasons and scores.
6. Send a request, dismiss it without declining, then accept it and verify the connection on both accounts.
7. Remove a connection and verify it no longer appears as active.
8. Test owner-only management, private event access, account deletion restrictions and mobile layouts.

**Release status: partial milestone implementation. Not production-ready or FRS-complete until the remaining gaps and release checks are closed.**


## Page-by-page and feature-by-feature review — 2026-12-03

This review is a source-code and repository-structure audit. It verifies the presence and wiring of routes, UI sections, API handlers and Prisma-backed flows. It is **not** a substitute for a signed-in browser walkthrough, two-account acceptance test, live Neon integration test, or physical-device QR test.

| Surface | Current assessment | Findings / remaining work |
|---|---|---|
| Public landing page `/` | Implemented; visual refinement applied | Hero, product explanation, experience preview and account CTAs are present. Preview is now explicitly labelled illustrative and the unsupported attendee count has been removed. Footer has been redesigned as a minimal responsive brand-and-links layout. Privacy, Terms and Contact destinations are still not published. |
| Sign in `/login` | Partial | Branded login and server-backed session flow exist. Email verification gating, forgot/reset password journey, five-attempt lockout and rate limiting are not complete. |
| Create account `/register` | Partial | Branded registration exists. Verification email delivery and verified-account onboarding are not complete; configure a transactional email provider and verified sender domain first. |
| Dashboard / Home | Mostly aligned | New accounts are intentionally empty; Home shows joined/created event activity and Live Now cards. Create Event remains on Events, not Home. |
| Events section | Partial | Users can see their own created/joined events, create an event and open the join/scan flow. The FRS Joined / My Created tab separation and richer public event discovery need refinement. |
| Join / QR flow | Partial | Manual event-code join and QR scanning UI are present. Server validates event state, access code and capacity. Approval-based joining is explicitly unavailable. Capacity checks need concurrent-request testing. |
| Event builder | Implemented core wizard | Eight steps cover event information, branding, details, agenda, joining, questionnaire, matching and preview/publish. Default event colours now use the Connect.dev lime/black palette. Branding currently accepts image URLs; managed image uploads and crop validation are not implemented. |
| Event welcome | Implemented | Dedicated event welcome page displays event information and agenda. |
| Questionnaire | Implemented core | Event-scoped answers and supported question types are persisted. Validate conditional Other behaviour and all required/optional combinations through browser acceptance tests. |
| Networking intentions | Implemented core | Intentions are stored against event participation, not the universal profile. |
| Recommendations / Discover people | Partial | Same-event candidates, ranked scores and explanation reasons are generated from a transparent heuristic. This is not a trained or validated recommendation model. Advanced filters, robust pagination and complementary-skill interpretation remain incomplete. |
| Public participant profile | Implemented core | Profile view is privacy-filtered to active shared-event participants and displays event context, mutual-match status and connection state. Profile photo upload and field-level visibility are not implemented. |
| Mutual matches | Implemented core | Match is presented as a relevance signal, not an automatic connection. Score symmetry, thresholds and recommendation quality need acceptance testing. |
| Connection requests | Implemented core | Request creation, accept, decline, withdraw and dismiss-without-decline are handled by API flows. Requests retain event context. Duplicate and concurrent lifecycle cases still need automated tests. |
| Connections | Implemented core | Accepted requests create persistent connections; users can search and remove connections. Cross-event duplicate/reconnect behaviour needs product and integration testing. |
| Notifications | Implemented core | Inbox filters, read state, delete and related navigation are present. The incoming request overlay is inbox-driven, not true online presence or push delivery. |
| My Profile / Settings | Partial | Universal profile editing is available from Settings; profile discoverability and account deactivation are present. Password/email changes, granular visibility and image upload are outstanding. |
| Event management | Partial | Creator-only management, participant list/removal, event controls, QR tools and privacy-safe CSV export exist. Aggregated questionnaire analytics and a clear post-publish edit policy remain outstanding. |
| Error / loading states | Partial | Branded 403/404 and reusable loading states exist. A full route-by-route keyboard, screen-reader, error-boundary and empty-state review remains necessary. |
| Mobile | Implemented baseline; not device-certified | Responsive layouts and bottom navigation are present. Real-device checks for narrow widths, QR camera permissions, browser zoom and touch targets remain outstanding. |

### Technical review notes

- The application is a Next.js App Router / React / TypeScript modular monolith using Prisma and PostgreSQL. The repository does not currently define a dedicated automated test script in `package.json`.
- GitHub Actions runs Prisma client generation, TypeScript typecheck, ESLint and a production build. A passing workflow confirms those checks only; it does not prove database migrations, authorization edge cases, accessibility or browser behaviour.
- Several authenticated sections (Home, Events, Discover people, Mutual matches, Connection requests, Connections, My Profile and Settings) are views inside the shared `/dashboard` shell. Dedicated routes exist for the event journey, event management, notifications and public participant profiles. Do not assume every section has a standalone URL.
- Event joining now performs event-state validation, capacity counting and participation upsert inside a PostgreSQL serializable transaction, and returns a conflict on serialization races. This is safer than the earlier count-then-upsert flow, but must still be load-tested against the target Neon database.
- The network endpoint calculates matches across active event participations and writes match records during reads. This should be moved to a bounded matching job or explicit refresh flow before scaling to large events; avoid unbounded per-request database writes.
- Account deletion is implemented as deactivation/anonymisation, not a hard physical delete. Retention, event ownership and legal policy need a product decision.
- LinkedIn import must use approved OAuth access; scraping or bypassing LinkedIn restrictions is not an acceptable substitute.
- No production secrets or Neon connection strings belong in source control. Keep database and provider credentials in deployment environment variables.

### Changes applied in this review

1. Rebuilt the landing-page footer with a restrained two-column layout, clear Platform / Account navigation, responsive spacing and a quiet copyright row.
2. Added a working top-of-page anchor for the footer's Back to top link.
3. Marked the landing event card as an illustrative preview and removed the unsupported fixed attendee count.
4. Changed the event builder's default primary/secondary colours to neon lime and deep black to match the current Connect.dev identity.
5. Switched landing-page logo instances to the repository's local public PNG asset, avoiding a runtime dependency on raw GitHub image hosting.
6. Moved event availability, access-code and capacity validation into a serializable database transaction; concurrent capacity conflicts now return a clear conflict response.

### Release blockers / next engineering milestones

1. Configure and implement transactional email verification, resend, forgot-password and reset-password flows.
2. Add server-side login throttling/lockout, API rate limits, CSRF review, audit logging and security tests.
3. Implement approval-based joining or remove the option from all user-facing builder controls until it is supported.
4. Add managed object storage for profile and event image uploads, including type/size validation.
5. Implement granular profile visibility and password/email account settings.
6. Load-test serializable capacity enforcement and move match generation out of expensive read paths.
7. Add automated API/integration tests for ownership, event lifecycle, participant scoping, matching privacy, request transitions, account deletion and capacity.
8. Complete accessibility, responsive-device and two-account end-to-end acceptance testing.

**Release status remains: partial implementation. Connect.dev is not yet FRS-complete or production-certified.**


## Production-readiness optimisation milestone — 2026-12-03

The first application-code optimisation pass has been committed:

- `GET /api/network` now selects only the fields needed for matching instead of loading full nested records, reuses the active participation's own event-scoped intentions and questionnaire answers (removing a duplicate participation query), and batches newly detected mutual-match inserts with `createMany(skipDuplicates)` instead of awaiting one upsert per pair.
- Connection cards now load all counterpart users in one `user.findMany` query instead of issuing one query per connection.
- Recommendation generation now bounds synchronous candidate evaluation to 500 participants and returns an explicit conflict response above that threshold, rather than allowing an unbounded request to consume application memory and execution time.
- Recommendation rows are inserted in one `createMany` operation rather than an array of per-row upserts.
- Recommendation scoring now respects disabled matching criteria and calculates the weighted score using enabled criteria only.
- Added Prisma indexes for event/status/completion candidate lookup, recommendation retrieval, mutual-match participant lookups and both sides of active connection lookup. The matching SQL migration is at `prisma/migrations/20261203150000_network_matching_query_indexes/migration.sql`.

### Important remaining scale work

- Matching still runs synchronously for events with up to 500 eligible candidates. Events above that limit are deliberately rejected with a clear response until the SQS + worker-Lambda background matching flow is implemented.
- The network endpoint still computes event matches during the dashboard read and bulk-inserts newly detected match pairs. The next milestone should move this calculation to an idempotent background job and make the dashboard read-only.
- The 500-candidate limit is a safety boundary, not a benchmarked capacity claim. Run Prisma validation, typecheck, lint, production build, migration deployment and representative k6 tests before treating these changes as release-ready.
- The new indexes must be applied to the production PostgreSQL database using the migration workflow; updating `schema.prisma` alone does not create them in the live database.
