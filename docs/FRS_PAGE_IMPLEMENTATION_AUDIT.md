# Connect.dev — FRS v2.1 Page Implementation Audit
**Audited branch:** `fix/prisma-enum-schema`  
**Audit date:** 2026-12-02  
**Source baseline:** `docs/CONNECT_DEV_FRS_V2_1.md` (consolidated from Connect.dev FRS v2.0 PDF)

> Statuses describe repository code inspected during this audit, not design intentions. “Shell/placeholder” is not counted as an implemented page. No post-change build, browser test, or device test has been run.

## Executive result

The branch currently has a public landing page, login, registration, and one authenticated dashboard component with section switching. Most FRS modules are still placeholders or are absent as dedicated routes. The current dashboard itself says event persistence, join validation, QR joining, profile editing and networking integrations are not connected. Therefore the repository is **not yet FRS v2.1 complete**.

## Page-by-page status

| FRS screen | Required location / route | Current repository status | Gap / next implementation |
|---|---|---|---|
| Landing | `/` | Implemented | Verify no unsubstantiated usage claims; add legal/contact destinations |
| Sign in | `/login` | Implemented | Confirm lockout, email verification redirect and session tests |
| Sign up | `/register` | Implemented | Confirm verification mail and all exact validation rules |
| Forgot password | `/forgot-password` | Missing | Build request/reset email workflow |
| Reset password | `/reset-password` | Missing | Build expiring, single-use token flow |
| Email verification | `/verify-email` | Missing | Build resend timer and status polling |
| 403 / 404 | `/403`, `/404` | Missing / framework fallback only | Add branded screens and ownership-denied states |
| Home | `/dashboard` | Shell + empty state | Connect real joined events, counts, Live Now and recent events |
| Events central | `/dashboard/events` | Dashboard section placeholder | Dedicated route/data; Joined and My Created tabs |
| Join Event / QR scanner | Join modal in dashboard | QR camera utility and manual code input added; code submission still shows an explicit not-connected message | Connect scan result to a server-side join validation API; add duplicate join handling and HTTPS/device testing |
| Event Welcome | `/dashboard/events/[eventId]/welcome` | Missing | Event details/agenda and explicit join action |
| Event Questionnaire | `/dashboard/events/[eventId]/questionnaire` | Missing | Dynamic builder rendering, conditional Other and persistence |
| Networking Intentions | `/dashboard/events/[eventId]/intentions` | Missing | Configurable choices and participation-scoped save |
| Recommended People | `/dashboard/events/[eventId]/recommendations` | Empty placeholder | Matching run, ranking, reasons, filters, pagination |
| View Profile | `/dashboard/people/[userId]` | Missing | Privacy-filtered participant profile |
| Mutual Matches | `/dashboard/matches` | Empty placeholder | Reciprocal match query and event context |
| Send Request sheet | Profile/recommendation | Missing | Request creation and duplicate/self/connected safeguards |
| Connection Requests | `/dashboard/requests` | Empty placeholder | Received/Sent tabs, accept/decline/dismiss/withdraw |
| Immediate Request Card | Global overlay | Missing | Online delivery and offline inbox fallback |
| Connections | `/dashboard/connections` | Empty placeholder | Accepted-only list, search and remove |
| My Profile | `/dashboard/profile` | Read-only placeholder | Profile CRUD, uploads, links, visibility and network overview |
| Notifications | `/dashboard/notifications` | Bell toast only | Persistent notifications, filters and read state |
| Settings | Settings dashboard section | Logout action now calls existing `POST /api/auth/logout`; account/privacy sections remain informational | Implement editable account, privacy, verification, social links and delete-account workflows |
| Delete Account | Settings dialog | Missing | Confirmation, live-event policy, deletion/anonymisation |
| Create Event wizard | Events → Create | Basic local-only modal | Full multi-step wizard and server persistence |
| Basic Info & Branding | Wizard steps 1–2 | Missing | Fields, uploads, theme and draft save |
| Details & Agenda | Wizard steps 3–4 | Missing | Dates, format, capacity, sessions and validation |
| Joining Settings | Wizard step 5 | Missing | Visibility, permission, availability and approval flow |
| Questionnaire Builder | Wizard step 6 | Missing | 20-question builder, types, options, Other and preview |
| Matching Configuration | Wizard step 7 | Missing | Categories, question selection, weights and preview |
| Event Preview / Draft / Publish | Wizard steps 8–9 | Missing | Validation, confirmation, publish lifecycle |
| Published QR / Event Code | Post-publish | QR PNG generator utility added for a manually supplied event code; no publish-issued code yet | Generate/store unique code during publish; expose QR from published event, download, poster PDF, share and full-screen display |
| My Created Events | Events tab | Empty placeholder | Persisted created-event list and status actions |
| Manage Event | `/dashboard/events/[eventId]/manage` | Missing | Owner-only statistics, responses, attendee feed, close/export/update |

## Explicit QR and logout checks

### QR generation
- FRS requirement: after publish, generate a unique event code and QR payload; expose Download PNG, Print Poster PDF, Copy/Share Code and Display QR.
- Also expose Show QR from My Created Events and Manage Event.
- Current branch: a QR PNG generator utility now renders a Connect.dev dashboard join URL from a manually entered event code and supports PNG download/copy-code. It is not yet connected to event publishing or persisted event codes; poster PDF, share and full-screen display are not implemented.
- Verdict: **Partially implemented (standalone utility only)**.

### QR scanning
- FRS requirement: Scan QR tab, browser camera viewfinder, explicit permission, HTTPS, rear-camera preference on phones, Connect.dev payload validation, invalid QR rejection, manual code fallback.
- Current branch: a camera scanner utility using ZXing now requests camera access and attempts rear-camera scanning and extracts Connect.dev event codes; unsupported browsers and camera failures show manual-entry fallback. QR URLs open the dashboard Join modal. The final server validation/join endpoint is not connected, and BarcodeDetector availability varies by browser.
- Verdict: **Partially implemented (camera decode/UI only; no server join)**.

### Logout in Settings
- Current branch: Settings now includes a Log out action that POSTs to `/api/auth/logout`, then redirects to `/login`. The endpoint calls `destroySession()`.
- Other Settings controls remain incomplete.
- Verdict: **Logout UI and endpoint wired; end-to-end browser verification pending**.

## Navigation and product-model checks

- The one-account architecture is reflected in registration and the personal-account dashboard; no organizer-specific account is required.
- Create Event is placed on the Events section (correct); it is not on Home.
- The current dashboard is a single client component, not the full FRS page/route inventory.
- Mobile navigation exists, but full-page responsive and camera testing is not complete.
- Guided tour covers Home, Events, Discover, Requests, Matches, Connections, Profile and Settings; it does not yet guide users through QR join, questionnaire, intentions, event creation or QR publishing.

## Required implementation order

1. Make Settings functional: account/privacy controls, verification status, Logout using the existing POST endpoint, delete-account entry.
2. Implement event persistence and the Events central page; finish create wizard, draft/publish and ownership checks.
3. Implement unique event-code issuance and QR generation/download/share/display.
4. Implement Join Event QR scanner and manual code validation against the same backend flow.
5. Implement Welcome → Questionnaire → Intentions → Recommendations.
6. Implement profiles, mutual matches, requests, immediate request card, connections and notifications.
7. Implement password recovery, email verification, 403/404 and account deletion.
8. Add API/integration tests, accessibility checks, responsive tests and camera tests over HTTPS.

## Release gate

Do not describe Connect.dev as production-ready or FRS-complete until every row above is implemented and verified. The current open PR remains a partial foundation.
