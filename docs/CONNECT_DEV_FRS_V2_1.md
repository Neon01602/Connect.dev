# Connect.dev — Functional Requirements Specification
## Version 2.1 · Consolidated implementation baseline
**Status:** Revised from FRS v2.0  
**Product model:** One universal account; event ownership is an event-scoped permission, not a user role.

---

## 1. Purpose and scope

Connect.dev is a mobile-first, event-based professional and social networking platform. A person joins an event by scanning its Connect.dev QR code or entering its unique event code, answers that event's questionnaire, records networking intentions, receives ranked and explainable recommendations, identifies mutual matches, and establishes connections only through an explicit request and acceptance.

This specification is the single product baseline for page design, frontend implementation, backend APIs, validation, security, and acceptance testing. Frontend validation must be repeated on the server. Every page must have loading, empty, success, and error states where applicable.

### 1.1 Universal account
- One registration, login, profile, and session per person.
- Every authenticated user can create events, join events, appear in recommendations, send/receive requests, and manage connections.
- No participant/organizer role selector, separate organizer registration, or separate organizer dashboard.
- Creating an event automatically creates an active event participation for its creator. The creator is included in participant counts and may complete the same event questionnaire and networking intentions as other participants.
- Event questionnaire answers and networking intentions are scoped to that event participation and never overwrite the universal profile.

### 1.2 Product principles
1. Explain recommendations: rank, score, and reasons are visible.
2. A mutual match is a relevance signal, never an automatic connection.
3. A connection exists only after a recipient accepts a request.
4. Every request and connection retains its originating event context.
5. Privacy by default: email, phone, and hidden profile fields are not exposed to other participants or event creators.
6. New accounts start empty: no seeded events, sample attendees, recommendations, requests, matches, or connections in a real user's workspace.

## 2. Global application shell and navigation

### 2.1 Desktop
- Persistent sidebar groups: Overview (Home, Events); Network (Discover people, Mutual matches, Connection requests, Connections); Account (My Profile, Notifications, Settings).
- Top bar: page title/context, global search where applicable, notification bell with unread count, account menu.
- Logout is available in Settings and ends the server session.

### 2.2 Mobile
- Mobile-first responsive layout; bottom navigation: Home, Events, Matches, Requests, Profile.
- Secondary menu contains Discover people, Connections, Notifications, Settings, Help.
- Forms, tables, dialogs, questionnaire controls, event cards, and QR viewfinder must fit narrow screens without horizontal overflow.
- QR scanning requests camera permission only after the user taps Scan QR. HTTPS and a supported browser are required; manual code entry remains available.

### 2.3 Guided onboarding
- First-login guide explains the purpose and click path of each main section.
- Guide is dismissible, can be reopened from Help, supports Back/Next/Skip, and remembers completion per account/browser.
- Guidance must describe implemented behaviour accurately; unfinished actions must be labelled unavailable rather than implying success.

## 3. Public entry and account access

### 3.1 Landing page — `/`
Purpose: explain the product and route visitors to authentication.
- Header: logo, Sign In, Create Account.
- Hero: “Meet the right people at every event”.
- How it works: scan/join → questionnaire and intentions → discover mutual matches → build lasting connections.
- About, features, benefits, privacy/terms/contact footer.
- No invented testimonials, usage figures, or conference counts.
- Authenticated visitors are redirected to Home.

### 3.2 Sign in — `/login`
- Email and password, show/hide password, Sign In/Create Account links, Forgot Password link.
- Verified accounts enter Home; unverified accounts go to Email Verification.
- Five consecutive failures trigger a 60-second lockout/countdown.
- Third-party sign-in is out of scope unless separately approved.

### 3.3 Create account — `/register`
- Required display name, email, password, confirm password.
- One account per email; no role selection.
- Create account sends verification email and routes to verification.

### 3.4 Forgot password — `/forgot-password`
- Email input; neutral confirmation whether account exists; resend after 30 seconds.
- Reset token expires after 15 minutes.

### 3.5 Reset password — `/reset-password`
- New/confirm password, live strength/rule checklist.
- Used/expired token displays recovery action; successful reset returns to Sign In.

### 3.6 Email verification — `/verify-email`
- Show destination email, resend countdown, recheck action and automatic status recheck every five seconds.
- Dashboard is blocked until verified.
- Change-email flow signs out or requires verification of the new address.

### 3.7 Access denied / not found — `/403`, `/404`
- Separate 403 and 404 states, Go to Home, Log Out.
- Unauthenticated access redirects to Sign In.
- Event management routes enforce creator ownership on the server.

## 4. Authenticated dashboard pages

### 4.1 Home — `/dashboard`
- Greeting, joined-event and mutual-match summary.
- Live Now event card when applicable.
- Recently Joined Events ordered newest first; show banner/logo, date, format, status, Open Event.
- Join Another Event opens Join Event.
- Empty account: “You haven’t joined any events yet”, with Find & Join and Enter Event Code actions.
- Create Event is not a Home action; it belongs on Events.

### 4.2 Events central — `/dashboard/events`
- Three capabilities: view joined events, join an event, create an event.
- Tabs: Joined (count), My Created (count).
- Host a New Event opens the event-creation wizard.
- Join via QR Scanner or Code opens Join Event.
- Created event cards show Draft/Published/Live/Completed status, participant and match counts.
- Creator actions: Manage Event, Show QR; drafts offer Resume Setup.
- Same account can create and join events.

### 4.3 Join Event and QR Scanner — `/dashboard/events/join`
- Tabs: Scan QR and Enter Code.
- Scan tab: camera viewfinder, guide frame, automatic detection, rear camera preference on phones.
- Request camera only on explicit user action. Require HTTPS and permission. On denied/unsupported camera, show code entry fallback.
- Accept only Connect.dev event payloads; extract and validate the event code, then call server validation.
- Code field supports uppercase unique codes (example: AIS-2026-X7).
- Server checks: event exists, code valid, published, joining open, capacity available, and user not already joined.
- Duplicate join redirects to the existing event workspace without creating a second participation.
- Invalid/foreign QR is rejected without changing account or participation.
- On successful validation show Event Verified panel and continue to Event Welcome.

### 4.4 Event Welcome — `/dashboard/events/[eventId]/welcome`
- Organizer name, event name/theme/focus/objectives, banner, description, motto, date, venue/format, agenda.
- Explain that questionnaire answers are stored for this event only.
- After joining, participants continue to the questionnaire. The event creator is already enrolled when the draft is created and can open the participant journey from event management.
- Creator participation is automatic and event-scoped; creator participation does not create a separate organiser account or role.

### 4.5 Event Questionnaire — `/dashboard/events/[eventId]/questionnaire`
- Progress Step 1 of 2; ordered questions and required markers.
- Supported: single choice, multiple choice, dropdown, short text, long text.
- Optional Other choice reveals a text field; preserve other selected options for multi-choice.
- Required validation; answers can be edited from the event workspace.
- Persist answers against event participation, never the universal profile.

### 4.6 Networking Intentions — `/dashboard/events/[eventId]/intentions`
- Select one or more permitted intentions: Find Co-founders, Collaborators, Friends, Mentors, Explore Opportunities (event/platform configurable).
- At least one required.
- Save then generate ranked recommendations.

### 4.7 Recommended People — `/dashboard/events/[eventId]/recommendations`
- Same-event eligible participants only; exclude self.
- Ranked cards: picture/initials, name, designation, organisation, rank, score, mutual indicator, reasons.
- Search and filters by interests/intentions; 20 per page.
- View Profile and Connect actions.
- Empty state when no eligible participants; explain why recommendations may not yet exist.

### 4.8 View Profile — `/dashboard/people/[userId]`
- Picture, name, designation, About, recent work/achievements, skills, interests, social links.
- Show mutual-match and discovery-event context where relevant.
- Connect button reflects Request Sent / Connected state.
- Never expose email, phone, or hidden fields.

### 4.9 Mutual Matches — `/dashboard/matches`
- Reciprocal relevance list with count, event context, View Profile and Connect.
- Same status visible to both participants.
- A match moves to Connections only after accepted request.

### 4.10 Send Connection Request — profile/recommendation sheet
- Confirmation sheet names recipient and event and explains mutual match is not automatic.
- Store sender, receiver, event, created time, status, and match context.
- Prevent duplicate pending requests for same person/event; sender can withdraw pending request.
- Prevent self-request and request to existing connection.

### 4.11 Connection Requests — `/dashboard/requests`
- Received and Sent Pending tabs with counts.
- Received cards: sender identity, event of origin, mutual indicator, Accept, Dismiss, Profile; Decline from detail/profile with confirmation.
- Accept creates reciprocal connection and notifies both users.
- Dismiss hides only the notification/card; it does not decline, delete, or alter Pending status.
- Sent requests show recipient, event, date/status, Withdraw.

### 4.12 Immediate request card — global overlay
- Online recipient receives floating bottom card with sender, event, mutual indicator, optional message, Accept, View Profile, Close.
- Close hides only the overlay; request remains Pending.
- Offline recipient sees the request on next login under Requests and Notifications.

### 4.13 Connections — `/dashboard/connections`
- Only accepted requests appear.
- Show name, picture, designation, “Connected via [event]”, profile.
- Search by name; remove requires confirmation.
- Active duplicate connection between the same pair is prevented.
- Connections persist after event completion.

### 4.14 My Profile — `/dashboard/profile`
- Universal identity: picture, name, designation, location, About, recent works/achievements, skills, interests, social/code links, network overview.
- Email visibility controlled separately.
- Edit profile; JPG/PNG picture up to 2 MB; About max 500 characters; validate URLs.
- Event-specific answers and intentions never appear as universal profile fields.

### 4.15 Notifications — `/dashboard/notifications`
- Recent activity grouped by day with type, event, time and status.
- Types: New Connection Request, Request Accepted, New Mutual Match, Event Update, Event Creation Update.
- Filter, mark read/unread, delete, mark all read; click opens related page.
- Bell menu shows five latest; mutual-match alert only on meaningful state change.

### 4.16 Settings — `/dashboard/settings`
- Account information: display name, email (change requires verification), password (old/new/confirm).
- Privacy/profile visibility: event discovery, visible fields, links, participation.
- Email verification status and resend.
- Social links add/edit/remove.
- **Log Out of Session**: explicit Settings action; revoke server session, clear session cookie, redirect to Sign In.
- Delete Account Permanently opens confirmation flow.

### 4.17 Delete Account — Settings confirmation
- Explain removal/anonymisation of profile, participations, answers and connections per retention policy.
- Live created events must be closed/transferred; completed events anonymised.
- Require exact typed confirmation `DELETE`; cancel closes dialog.

## 5. Event creation and management

Available to every authenticated user from Events → Host a New Event. No separate organizer dashboard.

### 5.1 Wizard and navigation
A persistent progress indicator, Back/Continue, and Save Draft preserve data across steps. Canonical steps:
1. Basic Information
2. Branding
3. Event Details
4. Agenda
5. Joining Settings
6. Questionnaire Builder
7. Matching Configuration
8. Event Preview
9. Save as Draft or Publish
10. Published confirmation with QR and event code

Any design reference that labels the wizard “5 steps” or “7 steps” must be normalized to this single sequence.

### 5.2 Basic information
- Event name (3–100 chars), category, description (max 1,000), theme, motto (max 100), objectives.
- Categories include Technology, Education, Research, Entrepreneurship, Business, Networking, Community.

### 5.3 Branding
- Logo and banner/cover (recommended 1200×630); PNG/JPG/WebP up to 5 MB.
- Primary, secondary and accent colours.
- Validate type/size; preview crop.

### 5.4 Details
- Start/end date and time; end after start.
- Format Online/Offline/Hybrid; venue for offline, attendance URL for online; capacity 1–10,000.
- Public/private visibility; joining permission (code/approval); joining availability (Not yet open/Open/Closed).
- Block joining at capacity.

### 5.5 Agenda
- Add/edit/delete/reorder sessions.
- Session title, description, start/end, speaker name/designation, optional image.
- Session end after start; sessions within event dates and no invalid overlap.

### 5.6 Joining settings
- Configure visibility, permission, capacity and opening state.
- Unique event code is server-generated and validated server-side.
- Approval mode must support pending/approved/rejected join decisions if enabled.

### 5.7 Questionnaire Builder
- Up to 20 questions; types: single choice, multiple choice, dropdown, text, long text.
- Required/optional, ordering, answer options; minimum two distinct options for choice questions.
- Optional Other adds an Other choice and conditional text box; Other text max 100 chars.
- Live participant preview; at least one question before publishing.

### 5.8 Matching Configuration
- Categories: skills, interests, professional background, research domains, networking intentions, experience.
- Choose relevant questionnaire questions and assign relative weights totalling 100%.
- Preview example behaviour; creator cannot inspect private participant data.
- Platform safeguards/thresholds are not editable.

### 5.9 Preview, draft and publish
- Preview complete public event page and questionnaire summary.
- Draft is unavailable for joining and can be resumed.
- Publishing requires name, dates, format, capacity and at least one question.
- Confirmation required. Server generates unique event code and signed/opaque QR payload; joining follows configured opening rules.

### 5.10 QR Code and Event Code
- Display QR and unique event code after successful publish.
- QR payload resolves to a Connect.dev join URL carrying an opaque event identifier/code; never encode private participant data or secrets.
- Actions: Download QR PNG, Print Poster PDF, Copy/Share event code, Display QR full-screen.
- QR can be regenerated from the canonical event join URL; invalid/expired/closed events still go through server validation.
- QR generation failure shows retry; copy confirms success.
- QR is also available from My Created Events and Manage Event.

### 5.11 My Created Events
- List Draft/Published/Live/Completed; show participant and mutual-match counts.
- Actions: Manage Event, Show QR, Resume Setup for drafts.
- Only the creator may access management.

### 5.12 Manage Event
- Participant, mutual-match and connection statistics.
- Aggregated questionnaire distribution including Other; individual answers only where privacy and permission allow.
- Joined attendee live feed and questionnaire completion; matching configuration summary.
- Display live QR; close registration; export networking report; edit permitted event details; view join activity and post-event feedback.
- Event changes notify participants.

## 6. Data and business rules

### 6.1 Core concepts
- User/Profile: permanent universal identity.
- Event: creator, branding, schedule, joining policy and lifecycle.
- EventParticipation: one per user/event; questionnaire answers and intentions scoped here.
- Recommendation: ranked directional relevance for a matching run.
- MutualMatch: reciprocal relevance; not a connection.
- ConnectionRequest: pending/accepted/declined/withdrawn, with originating event.
- Connection: created only on acceptance; reciprocal and persistent.
- Notification: user-scoped, read state and target context.
- Session: revocable server-side credential.

### 6.2 Recommendation baseline
Eligible users must belong to the same event and complete questionnaire and intentions. Initial illustrative weights: shared interests 25%, complementary skills 25%, networking goals 30%, questionnaire compatibility 20%. Event configuration may adjust relevant criteria within platform limits. Rank by score; show score and human-readable reasons. Mutuality is reciprocal ranking above threshold.

### 6.3 Status models
- Account: Registered → Email Verified → Active → Deleted.
- Event: Draft → Published → Live → Completed; cancellation supported.
- Joining: Not Yet Open → Open → Closed (also closes at capacity).
- Participation: Not Joined → Joined → Left/Removed.
- Request: Pending → Accepted / Declined / Withdrawn. Dismissal is a separate notification visibility action.
- Connection: Active → Removed.

### 6.4 Permissions
There is one user type. Any authenticated user may create/join events, participate, discover, request, accept/decline/withdraw, edit own profile/settings and delete own account. Only the event creator may edit that event, its questionnaire, QR/code, see aggregate event statistics, or manage registration. No user may access another person's private fields.

## 7. Validation and security

- Email max 50; allowed conventional email characters.
- Password 8–20 chars, at least one lowercase, uppercase, digit and special character, no whitespace; store salted hash only.
- Name 3–50; letters, spaces, dot and hyphen.
- Profile image JPG/PNG max 2 MB; event images PNG/JPG/WebP max 5 MB.
- About max 500 chars; event description max 1,000; motto max 100.
- Event code unique and validated server-side.
- Questionnaire max 20 questions; Other max 100 chars.
- TLS in transit, encryption at rest, expiring verification/reset tokens, server-side authorization and validation.
- QR scanner requires HTTPS and camera permission; manual code entry is always available.
- Creator ownership checked on every management API request.
- Privacy controls respected in profiles, recommendations, analytics and exports.

## 8. Non-functional requirements and exclusions

- Mobile-first responsive design, keyboard access, readable contrast, clear focus states and accessible labels.
- Latest Chrome, Safari, Edge and Firefox on phones/desktops; unsupported camera scanning falls back to code entry.
- Recommendations target under three seconds; request card within a few seconds (targets, not measured claims).
- Regular backups, understandable error states, graceful camera/network failures.
- Out of scope: in-app chat/video, ticketing/payments, third-party calendar integrations, third-party sign-in unless approved.
- Future scope: messaging, advanced analytics, AI icebreakers, professional-network integrations.

## 9. Acceptance checklist

A release is FRS-compliant only when:
- All public/authenticated/contextual/event-management pages in Sections 3–5 exist and are navigable.
- Each form validates on client and server and persists data to PostgreSQL.
- A new account has no sample activity.
- QR generation works for a published event; QR scan and manual code both resolve to the same server-validated join flow.
- Event creator remains a normal account and is not auto-enrolled.
- Questionnaire and intentions remain event-scoped.
- Recommendations are ranked/explainable; mutual match never auto-connects.
- Request dismissal does not change request status; acceptance alone creates connection.
- Connections persist after events.
- Settings contains working Logout and account/privacy controls.
- Desktop and mobile flows pass automated and manual tests.
