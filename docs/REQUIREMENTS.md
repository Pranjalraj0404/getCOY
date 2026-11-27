# Assignment requirements

## Part A

- [x] Reviewed phone OTP login; the account owner completed sign-in and the authenticated result was inspected.
- [x] Added one explicitly approved synthetic test crush; confirmed the saved entry and 1/3 slot count.
- [x] Reviewed email verification; the account owner completed verification and the resulting Profile state was inspected.
- [x] Copied the invite link and inspected its signed-out, prefilled-code landing page.
- [x] Inspected the extra-slots packs and referral alternative without starting checkout or purchasing.
- [x] Wrote two specific feature recommendations with observed evidence and rationale. See [PART_A.md](PART_A.md).

## Part B

- [x] Standalone React frontend with Express backend.
- [x] Mobile-first responsive layout; blank Home tab and functional Discover tab.
- [x] 36 complete fictional adult profiles; all images bundled locally.
- [x] Some profiles have private, pre-seeded incoming likes.
- [x] One card at a time with left/right drag, touch, buttons, and keyboard controls.
- [x] Animated decisions and clear like/pass feedback.
- [x] Previously swiped profiles excluded by the backend after reload and restart.
- [x] A clear exhausted-feed state.
- [x] Match only after mutual likes, with an immediate match dialog.
- [x] Matches view lists only mutual connections.
- [x] One-sided admirers are never exposed in feed or matches responses.
- [x] GET /feed, POST /swipe, and GET /matches, plus /api aliases.
- [x] SQLite persistence for swipes and matches.
- [x] Automated tests for backend behavior, privacy, persistence, and real browser interactions.
- [x] Setup instructions, demo sequence, API documentation, and design notes.
- [x] Public GitHub upload: source, tests, screenshots, and README are published at https://github.com/Pranjalraj0404/getCOY.

## Deliberate boundaries

One assumed logged-in user, as specified. Home is blank. No authentication, payment, chat, real proximity lookup, or live Coy integration is required or simulated. There is no reset API that can erase decisions during normal use; a fresh database is an explicit local development action.
