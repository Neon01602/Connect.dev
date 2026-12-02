# Connect.dev

Connect.dev is an event-based professional networking platform. People create or join events, share event-specific questionnaire answers and networking intentions, discover relevant participants, and build lasting connections.

## Product rules

- One account and one universal profile per person; there is no separate organiser account.
- Any signed-in user can create events, join events, participate, and build a network.
- **An event creator is automatically enrolled as a participant** when the event draft is created. Publishing ensures that participation remains active.
- Event questionnaire answers and networking intentions belong to an event participation and never overwrite the universal profile.
- Recommendations and mutual matches are relevance signals, not automatic connections.
- A connection exists only after a recipient accepts a connection request.
- Dismissing a request hides it from the recipient's inbox without declining it.
- Accepted connections persist beyond the event that introduced the participants.

## Stack

- Next.js App Router, React, TypeScript
- PostgreSQL and Prisma ORM
- Zod request validation
- Node.js scrypt password hashing and signed, HTTP-only session cookies
- Tailwind CSS v4 and Lucide icons

## Current implementation

### Accounts and workspace
- Public landing, registration, sign-in and authenticated dashboard.
- Empty-by-default accounts; no seeded events, attendees, matches or connections.
- Eight-step first-login guide and responsive desktop/mobile navigation.
- Universal profile editing in Settings and read-only profile display.
- Profile discoverability setting.
- Account deactivation/anonymisation with password confirmation and protection for upcoming/live hosted events.
- Branded 403 and 404 pages.

### Event creation and publishing
- Eight-step event builder at `/dashboard/events/new`.
- Event basics, branding/theme, event details, agenda, joining settings, questionnaire builder, matching intentions/weights and preview/publish.
- Draft saving and resuming at `/dashboard/events/[eventId]/edit`.
- Creator automatically enrolled as an event participant.
- Unique event code reserved on draft creation and QR generated automatically for published events.
- Owner event-management workspace at `/dashboard/events/[eventId]/manage`.
- Event cards route owners to management and participants to their event welcome page.

### Participant journey
- Event welcome and agenda page.
- Event-scoped questionnaire with single choice, multiple choice, dropdown, short text, long text and optional Other.
- Persisted event-specific answers and networking intentions.
- Ranked recommendations with explainable score reasons using skills, interests, intentions and questionnaire answer overlap.
- Participant profile view restricted to active participants sharing an event.

### Network
- Event-aware mutual matching.
- Send, accept, decline, dismiss and withdraw connection requests.
- Accepting a request creates a persistent connection; users can remove connections.
- Dashboard incoming-request overlay and persistent notification inbox.

## Important limitations

This is an active implementation branch, not a production-ready or FRS-complete release.

- Approval-based event joining is not enabled; the publish API currently requires unique-code joining.
- Logo/banner fields currently accept URLs; image uploads are not implemented.
- QR poster PDF, full-screen QR and native share are outstanding.
- Matching is a transparent baseline, not a validated or trained recommendation model. Complementary skill semantics, advanced filters and pagination need refinement.
- True online presence/push delivery is not implemented; the incoming request card is driven by the authenticated dashboard inbox.
- Email verification and password recovery/reset delivery are not implemented. A transactional email provider and verified sender domain must be configured first.
- Profile image upload, granular field visibility, event CSV export and participant removal are outstanding.
- API, integration, accessibility, load, browser and physical-device tests have not yet been completed.

See the [FRS v2.1 baseline](docs/CONNECT_DEV_FRS_V2_1.md) and [current implementation audit](docs/FRS_PAGE_IMPLEMENTATION_AUDIT.md).

## Run locally

Requirements: Node.js 20.9+ and PostgreSQL 15+ (or a compatible hosted PostgreSQL database such as Neon).

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure `DATABASE_URL` and a strong random `SESSION_SECRET`.
3. Generate Prisma Client, apply the schema and seed the networking reference data:

   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

Open http://localhost:3000.

## Validation

Before treating this branch as release-ready, run:

```bash
npm run typecheck
npm run lint
npm run build
```

Then test the event lifecycle and networking workflow with at least two separate accounts. Apply `db:push` only after verifying that `.env` points to the intended database.

## Key routes and APIs

- `/dashboard/events/new` — create an event
- `/dashboard/events/[eventId]/edit` — resume a draft
- `/dashboard/events/[eventId]/manage` — owner management
- `/dashboard/events/[eventId]/welcome` — participant welcome
- `/dashboard/events/[eventId]/questionnaire` — event questionnaire
- `/dashboard/events/[eventId]/intentions` — networking intentions
- `/dashboard/events/[eventId]/recommendations` — ranked recommendations
- `/dashboard/people/[userId]` — privacy-filtered participant profile
- `/dashboard/notifications` — notification inbox
- `POST /api/events` — create draft and enrol creator
- `PATCH /api/events/[eventId]` — save event setup
- `PUT /api/events/[eventId]/questionnaire` — publish questionnaire version
- `PUT /api/events/[eventId]/responses` — save participant answers
- `PUT /api/events/[eventId]/intentions` — save participant intentions
- `POST /api/events/[eventId]/recommendations` — generate recommendations
- `POST /api/connections/requests` — send connection request
- `PATCH /api/connections/requests/[requestId]` — accept, decline, dismiss or withdraw

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Secret used to sign session cookies; use a long random value |
| `NEXTAUTH_SECRET` | Development fallback for session signing only |

