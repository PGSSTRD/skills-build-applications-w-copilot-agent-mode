# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep API access in the shared frontend client and data-loading hook; pages render loading, empty, and error states as well as returned data.
- Logic tier decision: Keep request handling in Express routes and validation and application behavior in service functions. Service inputs are treated as untrusted and validated before database writes.
- Data tier decision: Use Mongoose models for persistence and queries, including aggregation pipelines for derived results; keep database access out of the presentation tier.
- Activity tracking approach: Require a non-empty type, positive finite minutes, and well-formed IDs that reference existing users and teams. Store those references with the submitted activity, set points from minutes, and timestamp the record at creation.
- Team management approach: Require a non-empty name and mascot; default omitted members to an empty list. Validate member IDs against existing users and preserve the submitted team fields.
- Leaderboard approach: Aggregate activity points by team, look up team names, sort by total points descending (then name ascending for ties), and assign 1-based ranks.
- Workout suggestions approach: Find the user by email or return 404. Rank their activity types by frequency, using recency to break ties; normalize common activity names to workout focus categories and prioritize an available matching workout. Fall back to an available workout matching the user's fitness goal, and include a reason with each suggestion.

## Test plan

Latest verification (December 21, 2026): all listed commands passed. The backend data and API suites passed (9 tests total), the frontend suite passed (15 tests), and both builds completed successfully.

- Data-tier: `npm run test:data --prefix octofit-tracker/backend` — a failure indicates a regression in model, persistence, or data-contract behavior.
- API: `npm run test:api --prefix octofit-tracker/backend` — a failure indicates a regression in route or service behavior, including request validation and response contracts.
- Frontend: `npm test --prefix octofit-tracker/frontend` — a failure indicates a regression in API-driven rendering, loading/empty states, or accessible error handling.
- Backend build: `npm run build --prefix octofit-tracker/backend` — a failure indicates a TypeScript type-check error.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` — a failure indicates a TypeScript or Vite production-build error.
