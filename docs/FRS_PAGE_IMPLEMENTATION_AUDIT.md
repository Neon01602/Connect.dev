# Connect.dev — FRS v2.1 Implementation Audit
**Updated:** 2026-12-02  
**Branch:** `fix/prisma-enum-schema`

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
- Branded 403 and 404 pages.

## Remaining gaps

### Event platform
- Approval-based joining is not implemented. Publishing explicitly rejects events configured for approval; choose unique event code.
- Event image/logo/banner uploads are not implemented; the builder currently accepts image URLs.
- Poster PDF export, full-screen QR, native share sheet and public event landing/preview remain outstanding.
- Event management needs CSV export, edit-after-publish policy, participant removal and richer analytics.
- Capacity enforcement requires concurrent-request/load testing.

### Matching and networking
- Matching is a transparent baseline, not a trained/validated recommendation model.
- Complementary-skill semantics, filters, 20-item pagination and full recommendation tuning UI need refinement.
- Immediate request card is a dashboard inbox overlay; true online presence / push delivery is not implemented.
- Connection search and profile-based connection removal confirmation need further UI polish.
- Mutual-match symmetry and scoring thresholds require product acceptance tests.

### Account and security
- Email verification, resend workflow, forgot-password and reset-password token delivery are not complete. A transactional email provider and verified sending domain/credentials must be configured before implementing delivery; do not expose reset tokens in production responses.
- Login lockout/rate limiting, CSRF/rate-limit hardening and audit logging need implementation and security testing.
- Profile picture upload and granular profile-field visibility are not implemented.
- Account deletion is soft deactivation/anonymisation; legal retention and event ownership-transfer policy need product review.

### Quality and release
- No local typecheck, lint, production build, migration, integration test or browser/device test was executed as part of this repository update.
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
