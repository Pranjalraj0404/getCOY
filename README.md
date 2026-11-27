# getCOY

A standalone, mobile-first discovery app for the Coy SDE Intern Assignment. Explore one profile at a time, like or pass, and discover a connection only when the feeling is mutual.

Built with **React + Vite**, **Node.js + Express**, and **SQLite**. No external authentication, database server, API keys, or paid services are required.

![Discover on desktop](docs/screenshots/desktop.png)

## Assignment coverage

| Requirement                                             | Status                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Blank Home tab and working Discover tab                 | Implemented                                                                    |
| At least 30 mock profiles with all requested fields     | 36 fictional adult profiles                                                    |
| Pre-seeded incoming likes for demo matches              | Implemented on the server                                                      |
| Right/left swipes, desktop buttons, and smooth feedback | Implemented; keyboard controls also included                                   |
| Previously swiped profiles never reappear               | Enforced by persistent backend queries                                         |
| Empty feed state                                        | Implemented                                                                    |
| Mutual-only matching and immediate match screen         | Implemented                                                                    |
| Matches view                                            | Implemented                                                                    |
| Incoming likes stay private until mutual                | Enforced in API responses                                                      |
| GET /feed, POST /swipe, GET /matches                    | Implemented, with /api aliases                                                 |
| Swipes and matches persist across reloads               | SQLite storage; also survives server restarts                                  |
| Part A: two feature suggestions with rationale          | Completed with first-hand evidence; see [Part A](docs/PART_A.md)               |
| Part A: first-hand review of the live authenticated app | Completed on 27 November 2026; see Part A report                               |
| Public GitHub submission                                | Published at [Pranjalraj0404/getCOY](https://github.com/Pranjalraj0404/getCOY) |

**Completion status:** Parts A and B are complete within the assignment's scope. Part A documents the live phone OTP, add-crush, email verification, invitation, and extra-slots walkthrough plus two feature recommendations. The account owner completed authentication directly; the approved crush test used a synthetic address. No purchase was made. Part B's standalone app and all 16 automated tests are verified.

## Prerequisites

- Node.js **22.13 or later**.
- npm, included with Node.js.

SQLite is built into Node. Node 22 may print an experimental SQLite notice; no separate SQLite installation is needed.

## Quick start

From the project directory:

```sh
npm ci
npm run build
npm start
```

Open **[http://localhost:3001](http://localhost:3001)**.

On first launch, the backend creates `data/coy.sqlite` and seeds the demo. The seed does not reset existing decisions. Portraits are bundled locally, so the app does not call an external image service during use.

The downloadable project ZIP also includes `dist/`. You can use that ready-built output after `npm ci`, or regenerate it with `npm run build`.

### Development

```sh
npm run dev
```

Open the Vite URL printed in the terminal, normally **http://localhost:5173**. Vite proxies `/api` requests to Express on port 3001. If 5173 is occupied, Vite chooses the next available frontend port.

Stop an existing production server on port 3001 before starting development.

## Demo walkthrough

1. Start in **Discover**. **Home** is intentionally blank, as required.
2. Like the first profile, **Ananya**, to trigger a seeded mutual match.
3. Select **See your matches** to view the connection. Select the match card to open profile details.
4. Return to Discover. Like **Arjun** to demonstrate a one-sided like: no match is revealed.
5. Pass with **X**, like with the **heart**, drag left/right, or use the left/right arrow keys.
6. Reload the page. Previously swiped profiles remain absent and mutual matches persist.
7. Swipe through all 36 profiles to reach the empty state.

Every profile, biography, age, location, interest list, and incoming like is demo data.

## API reference

Both the assignment paths and their `/api` equivalents are supported.

| Method | Endpoint                     | Result                                        |
| ------ | ---------------------------- | --------------------------------------------- |
| GET    | `/feed` or `/api/feed`       | Profiles the user has not swiped on           |
| POST   | `/swipe` or `/api/swipe`     | Record a like/pass and report mutual matching |
| GET    | `/matches` or `/api/matches` | All mutual matches                            |
| GET    | `/api/health`                | Server health                                 |

### Profile shape

```json
{
  "id": "p01",
  "name": "Ananya",
  "age": 23,
  "photo": "/portraits/01.jpg",
  "bio": "A short fictional biography.",
  "location": "Bengaluru",
  "interests": ["Design", "Coffee", "Slow Sundays"]
}
```

### GET /feed

Returns `{ "profiles": [Profile] }`. An exhausted feed returns `{ "profiles": [] }`.

### POST /swipe

Request:

```json
{ "profileId": "p01", "action": "like" }
```

Use `"pass"` for a left swipe. The response contains `profileId`, `action`, `isMatch`, `matchCreated`, and `match`.

- `match` is `null` unless there is a mutual match.
- A mutual match contains `{ profile, matchedAt }`.
- `matchCreated` is true only for the first successful matching swipe.
- Identical retries return the existing outcome without duplicate writes.
- Changing an already-recorded decision returns HTTP 409.
- Invalid input returns 400; unknown profiles return 404; oversized bodies return 413.
- Errors use `{ "error": "Description" }`.

### GET /matches

Returns `{ "matches": [{ "profile": Profile, "matchedAt": "ISO timestamp" }] }`. With no mutual connections, `matches` is an empty array.

### Example requests

```sh
curl http://localhost:3001/feed
curl -X POST http://localhost:3001/swipe -H "Content-Type: application/json" -d '{"profileId":"p01","action":"like"}'
curl http://localhost:3001/matches
```

These examples use a shell with standard single-quote handling; in Windows PowerShell, `Invoke-RestMethod` is an alternative:

```powershell
Invoke-RestMethod http://localhost:3001/swipe -Method Post -ContentType "application/json" -Body '{"profileId":"p01","action":"like"}'
```

## Persistence and privacy

The assignment assumes one logged-in user. SQLite stores profiles, private incoming likes, decisions, and mutual matches.

A transaction records each decision and its conditional match together. Primary keys prevent duplicate swipes and matches. Feed queries exclude any recorded decision, including passes.

The API serializes an explicit allowlist of public profile fields. It does not return incoming-like flags or lists. Passing someone who already liked the user does not reveal that like. Only production assets under `dist/` are served publicly; server files and database files are not static assets.

This is a single-user assignment prototype. Real authentication, messaging, payments, location tracking, moderation, and multi-user account management are outside the requested implementation.

## Tests and verification

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:e2e
```

After installing the browser, `npm run check` runs the backend tests, production build, and browser tests in sequence.

| Check                                           | Verified result                                                                                      |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Backend tests                                   | 9 passed, 0 failed                                                                                   |
| Production build                                | Passed                                                                                               |
| Browser interaction scenarios                   | All 7 scenarios passed their assertions                                                              |
| Browser process cleanup on this Windows machine | Timed out; full browser command exited nonzero                                                       |
| Linux GitHub Actions workflow                   | [Passed: full build and 16 tests](https://github.com/Pranjalraj0404/getCOY/actions/runs/46028879403) |

The backend suite checks seeding, public-field privacy, one-sided and mutual likes, passes, duplicate and concurrent requests, invalid input, feed exhaustion, database restart persistence, and server-file isolation. Browser scenarios cover desktop, actual mobile touch, drag cancellation, keyboard controls, modal focus, reloads, blank Home, empty states, and request-error recovery.

Tests use isolated databases and do not change the demo database. Screenshots are in `docs/screenshots/`.

The Windows shutdown issue is recorded in [verification notes](docs/VERIFICATION.md). The full `npm run check` command passed in clean Linux GitHub Actions: 9 backend tests, the production build, and 7 browser tests. The local Windows teardown limit remains documented separately. See the [successful verification run](https://github.com/Pranjalraj0404/getCOY/actions/runs/46028879403).

## Project structure

```text
src/                       React UI, styles, gestures, and match views
server/
  app.js                   Express routes, validation, and static serving
  store.js                 SQLite schema, persistence, and matching
  profiles.js              Fictional seed data and private demo likes
  index.js                 Server entry point
public/                    Local portraits, favicon, and image fallback
tests/
  api.test.js              Backend behavior and privacy tests
  browser/                 Playwright interaction scenarios
docs/
  PART_A.md                Two feature proposals and live-review limits
  REQUIREMENTS.md          Assignment checklist
  VERIFICATION.md          Recorded results and limitations
  screenshots/             Desktop, phone, match, and empty-state images
.github/workflows/ci.yml    Linux build and test workflow
```

## Configuration and fresh demos

| Variable        | Default           | Purpose                |
| --------------- | ----------------- | ---------------------- |
| `PORT`          | `3001`            | Backend listening port |
| `DATABASE_PATH` | `data/coy.sqlite` | SQLite file location   |

The server binds to loopback. The development proxy expects backend port 3001.

To create a fresh demo without deleting the existing database, stop the app and choose a new file.

PowerShell:

```powershell
$env:DATABASE_PATH = "data/fresh-demo.sqlite"
npm start
```

macOS/Linux:

```sh
DATABASE_PATH=data/fresh-demo.sqlite npm start
```

Runtime databases, dependencies, generated builds, test traces, and local output archives are excluded from Git.

## Part A: live review and proposals

The five required live journeys were reviewed on 27 November 2026. The report separates observed UI behavior from untested delivery, payments, and referral conversion. It excludes personal account details.

The two recommendations are:

1. **A short undo window before notification**, so an accidental add can be cancelled before notifying someone and consuming a slot permanently.
2. **Independent phone/email discoverability and notification controls**, so users can manage contact-based discovery and anonymous-admirer alerts separately from match and chat notifications.

Each includes first-hand evidence, rationale, expected behavior, privacy edge cases, and a success measure in [PART_A.md](docs/PART_A.md). These are product recommendations; implementing them is not part of the standalone Discover build.

## Assets

Portraits are sourced from [Random User Generator](https://randomuser.me/) and [Unsplash](https://unsplash.com/). Fictional profile details do not describe the people pictured. The download scripts record the image sources; downloaded assets are committed for offline use. Icons are from [Lucide](https://lucide.dev/) under its ISC license.

This is an independent assignment implementation. It does not use Coy's application source code or proprietary image assets.
