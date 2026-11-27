# Assignment requirements

## Part A

- [ ] Complete live phone OTP, crush, email, invite, and extra-slots journeys. Not completed; [review limits are explicit](PART_A.md).
- [x] Prepare two feature proposals, rationale, privacy edge cases, and success measures. These remain provisional until first-hand review.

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
- [ ] Public GitHub upload: pending repository write access. The latest push retry returned HTTP 403. Source and the complete README are committed locally.

## Deliberate boundaries

One assumed logged-in user, as specified. Home is blank. No authentication, payment, chat, real proximity lookup, or live Coy integration is required or simulated. There is no reset API that can erase decisions during normal use; a fresh database is an explicit local development action.
