# getCOY — Discover

A mobile-first, standalone Coy discovery experience built with React, Vite, Express, and SQLite. Home is intentionally blank; Discover is the default tab.

![Coy Discover on desktop](docs/screenshots/desktop.png)

## Run locally

Requires **Node.js 22.13 or later** and npm. SQLite is built into Node; no database installation, API keys, or external authentication is needed.

```sh
npm ci
npm run build
npm start
```

Open **http://localhost:3001**. The first launch creates `data/coy.sqlite` and seeds 36 fictional adult profiles. Images are bundled locally, so browsing works without an image service.

For development:

```sh
npm run dev
```

Open **http://localhost:5173**. Vite proxies API calls to Express on port 3001. If 5173 is occupied, use the next available URL printed by Vite.

## Try the demo

1. Open Discover. Like the first profile, Ananya, to trigger a mutual match.
2. Choose **See your matches** to see the connection. Select a match to view their profile.
3. Return to Discover. Like Arjun to see a one-sided like without a match.
4. Pass using the X button; like using the heart. Drag right/left on touch screens or desktop, or use the right/left arrow keys.
5. Reload: previous swipes stay out of the feed and mutual matches remain.
6. Swipe through all 36 profiles to see the empty state.

Incoming-like identities are never included in API responses or client assets. Match details appear only after a recorded mutual like. Passing someone who already liked you reveals nothing.

## Verify

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

Or run all checks with `npm run check`. Before the first browser run, install Playwright's isolated Chromium headless shell with `npx playwright install chromium --only-shell`. API tests use isolated databases, and each browser test starts its own in-memory backend; tests never change the demo database.

Tests cover complete seeds, public-field allowlists, mutual versus one-sided likes, passing an incoming like, idempotency, conflicting retries, concurrent submissions, malformed/oversized payloads, persistence across database reopen, exhausted feeds, server-file isolation, desktop controls, actual touch gestures, reload behavior, blank Home, modal focus, keyboard navigation, network-error recovery, and empty states.

## API

All endpoints are available at the exact assignment paths and at `/api/*` for the frontend.

| Method | Path        | Request                                | Response                                              |
| ------ | ----------- | -------------------------------------- | ----------------------------------------------------- |
| GET    | /feed       | —                                      | `{ profiles: Profile[] }`                             |
| POST   | /swipe      | `{ profileId: "p01", action: "like" }` | `{ profileId, action, isMatch, matchCreated, match }` |
| GET    | /matches    | —                                      | `{ matches: [{ profile, matchedAt }] }`               |
| GET    | /api/health | —                                      | `{ status: "ok" }`                                    |

A Profile contains only `id, name, age, photo, bio, location, interests`. Use `"pass"` for a left swipe. `match` is null unless mutual. `matchCreated` is true only on the first successful matching swipe. Identical retries return the existing result without creating duplicates; changing an existing decision returns 409. Invalid input returns 400, unknown profiles 404, oversized payloads 413. Errors use `{ error: "message" }`.

Example:

```sh
curl http://localhost:3001/feed
curl -X POST http://localhost:3001/swipe -H "Content-Type: application/json" -d '{"profileId":"p01","action":"like"}'
curl http://localhost:3001/matches
```

## Architecture and privacy

- `src/`: responsive React UI, pointer gestures, animation, match dialog, and matches view.
- `server/app.js`: Express API, validation, safe errors, security headers, and production assets.
- `server/store.js`: SQLite schema, server-side matching, and transactional writes.
- `server/profiles.js`: 36 seed profiles and private mock incoming likes.
- `data/coy.sqlite`: runtime persistence, excluded from Git.
- `tests/`: API and real Chromium browser tests.
- [Part A feature proposals and review limits](docs/PART_A.md).
- [Requirement-by-requirement checklist](docs/REQUIREMENTS.md).
- [Verified results and environment limits](docs/VERIFICATION.md).

The database uses primary keys for one swipe and match per profile. A single synchronous transaction records the swipe and conditional match together. Queries always exclude previously swiped profiles. Public fields are explicitly selected for serialization; incoming-like data stays on the server. Only `dist/` is served as static content.

This assignment intentionally assumes one logged-in user. There is no real login, chat, location tracking, payment, or claim of production readiness. A public deployment would need authentication, per-user records, rate limiting, backups, and HTTPS. The app binds to loopback by default.

## Data and demo reset

The backend seeds only missing profiles at startup. Reloading or restarting never resets decisions. To get a fresh demo, stop the app and use a new database file:

PowerShell:

```powershell
$env:DATABASE_PATH = "data/fresh-demo.sqlite"
npm start
```

macOS/Linux:

```sh
DATABASE_PATH=data/fresh-demo.sqlite npm start
```

`PORT` overrides the default backend port. The development proxy expects 3001; use the defaults for `npm run dev`.

## Design and assets

A quiet lavender palette, editorial type, local portrait cards, and a persistent tab bar put discovery first. Includes labeled controls, visible focus, a keyboard-trapped match dialog, reduced-motion support, loading/error states, and a fallback illustration.

Demo portrait photos come from [Random User Generator](https://randomuser.me/) and [Unsplash](https://unsplash.com/). Names, ages, biographies, places, interests, and likes are fictional and do not describe the people pictured. `scripts/download-portraits.mjs` and `scripts/upgrade-portraits.mjs` record the deterministic source URLs; the downloaded files are committed so no request to that service is made during use. Icons: [Lucide](https://lucide.dev/), ISC license. No Coy source code or proprietary assets are used.

## Assignment status

Part B is implemented. Part A contains two reasoned proposals and a transparent review checklist. The live OTP, crush, email, invite, and extra-slots flows were not completed; the user chose to finish the build and document that review limit. No purchase or message was made.

Delivery is local at the user's request after a GitHub write-permission error. The build and all 9 backend tests pass. All 7 browser scenarios passed their assertions, but Windows browser teardown timed out; see the verification note for the precise limit. The included Linux CI workflow has not run.
