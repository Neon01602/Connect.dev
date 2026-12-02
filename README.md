# Connect.dev

An event-based professional networking platform. Participants join event spaces, share event-specific intentions and questionnaire answers, discover relevant people, and build lasting connections.

## Product rules

- A person has one account and one universal profile.
- Any signed-in user can create an event and remain a normal participant on the platform.
- Event creation does not automatically make the creator a participant.
- Event questionnaire answers and networking intentions are scoped to an event participation; they never overwrite the universal profile.
- A mutual match is a recommendation signal, not a connection.
- A connection exists only after a recipient accepts a connection request.
- Dismissing a request hides its notification; it does not decline the request.
- Connections persist beyond the event that introduced the participants.

## Stack

- Next.js App Router, React, TypeScript
- PostgreSQL and Prisma ORM
- Zod request validation
- Node.js scrypt password hashing and signed, HTTP-only session cookies
- Tailwind CSS v4 and Lucide icons

## Current implementation

The initial application commit includes:

- Public marketing landing page with Create account and Sign in entry points
- Account registration and sign-in pages connected to the session-auth APIs
- Authenticated participant dashboard at `/dashboard` (the dashboard cards still use preview data)
- Empty-by-default participant workspace: no demo events, people, matches or connections are shown to new accounts
- First-login guided tour with section-by-section explanations and a repeatable Help entry point
- Responsive mobile navigation, layouts, dialogs and onboarding for phone-sized screens
- Responsive participant dashboard and navigation
- Event list and create-event draft interaction
- Join-by-code interaction placeholder
- Discover-people, mutual-match, connection-request and connections views using preview data
- Universal profile and settings views
- Prisma schema for users, profiles, events, participation, agenda, event intentions, versioned questionnaires, answers, matching runs, recommendations, mutual matches, connection requests, connections, notifications and sessions
- API routes for registration, login, logout, current user, public event discovery, event creation and joining an event
- Reference data seed for networking intentions and matching criteria

**Important:** the dashboard currently uses illustrative in-browser preview data. It is not yet wired to the database APIs. Questionnaire authoring and submission, QR generation/scanning, production matching calculations, connection-request lifecycle, notification delivery, email verification, password reset, uploads and automated tests are follow-on implementation work. Do not treat the preview cards or numbers as real user data.

## Run locally

Requirements: Node.js 20.9+, PostgreSQL 15+.

1. Clone the repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a PostgreSQL database and copy environment variables:

   ```bash
   cp .env.example .env
   ```

4. Set `DATABASE_URL` and a strong random `SESSION_SECRET` in `.env`.
5. Generate Prisma Client and create the database schema:

   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

6. Start the app:

   ```bash
   npm run dev
   ```

Open http://localhost:3000 for the public landing page. Choose **Create account** to register, or **Sign in** if you already have an account.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Secret used to sign session cookies; use a long random value |
| `NEXTAUTH_SECRET` | Development fallback for session signing only |

## API

- `POST /api/auth/register` — create account, universal profile and signed-in session
- `/register` — public account creation form
- `/login` — sign-in form
- `/dashboard` — authenticated participant dashboard
- `POST /api/auth/login` — authenticate
- `POST /api/auth/logout` — revoke current session
- `GET /api/auth/me` — current session user
- `GET /api/events` — discover public published/live events
- `POST /api/events` — create an event draft (authenticated)
- `POST /api/events/:eventId/join` — join an open event (authenticated)

## Before production

Add email verification and password reset, CSRF/origin protections, rate limiting, structured audit logs, request/response tests, transactional capacity enforcement, composite constraints ensuring answers and recommendations belong to the same event, QR access-token hashing, object storage for media, and operational monitoring. Configure secure secrets and database backups. Review the schema and API authorization rules before handling real user data.


## Functional requirements baseline

- Consolidated FRS v2.1: [`docs/CONNECT_DEV_FRS_V2_1.md`](docs/CONNECT_DEV_FRS_V2_1.md)
- Page-by-page implementation audit and remaining gaps: [`docs/FRS_PAGE_IMPLEMENTATION_AUDIT.md`](docs/FRS_PAGE_IMPLEMENTATION_AUDIT.md)
- Settings now includes a Logout action wired to the existing session endpoint.
- QR utilities include browser camera scanning (where `BarcodeDetector` is supported), manual-code fallback, QR generation from an event code, and PNG download. Event publishing/code issuance and server-side join validation remain unfinished; see the audit.
- Install the updated dependencies with `npm install` before running the app.
