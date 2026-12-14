# Drift Ledger

**Engineering asset ownership risk and handover management.**

Drift Ledger helps engineering teams identify critical assets without reliable ownership, understand the risks associated with employee departures, and manage structured ownership handovers.

## The Problem

Engineering teams depend on services, scheduled jobs, domains, certificates, secrets and documentation. When an employee leaves, critical assets can become orphaned because nobody knows who owns them or how to maintain them.

Drift Ledger makes this ownership risk visible and provides a controlled process for transferring responsibility.

## Features

- Asset inventory with search and filtering.
- Explainable risk scoring with human-readable risk signals.
- Ownership claims with a 48-hour expiry.
- Structured handover with access and documentation confirmation.
- Independent approval by another team member.
- Employee departure simulation with suggested successors.
- Employee departure processing and orphan detection.
- Contact lookup with owner, backup and team-lead fallback.
- CSV asset import with per-row validation errors.
- Asset history and audit events.
- Read-only MCP tool for asset contact lookup.

## Risk Scoring

Asset health is calculated dynamically rather than stored.

| Risk signal | Condition | Points |
|---|---|---:|
| Expiring | Expired or expiring within 30 days | 40 |
| Low activity | Activity below 20% and verification overdue by 90 days | 30 |
| Review overdue | Review interval exceeded | 25 |
| No backup | Backup is missing or inactive | 20 |

The score is capped at 100.

- Healthy: score below 40.
- Drifting: score of 40 or above.
- Orphaned: no owner or departed owner, with score 100.
- Claimed: an active claim overlays the underlying health status.

The scoring weights are configurable project assumptions, not empirically validated industry standards.

## Ownership Workflow

1. A team member claims an asset.
2. The claim remains valid for 48 hours.
3. The claimer confirms access and documentation.
4. The claimer selects an active backup.
5. A different person approves the handover.
6. Ownership is transferred and history is recorded.

A claim cannot be approved by its own claimer. Concurrent claims are protected by an atomic database operation.

## Departure Simulation

The departure simulator predicts which assets would be affected if an employee left.

It suggests an active existing backup when available. Otherwise, it selects an active teammate with the fewest owned assets.

The simulation is read-only. Actual departure processing is a separate action.

## Technology Stack

### Frontend
- React
- Vite
- React Router
- TanStack Query
- Zod
- Lucide React

### Backend
- Node.js
- Express
- MongoDB
- Mongoose
- Zod
- PapaParse
- Helmet
- MCP SDK

### Testing
- Vitest
- Supertest
- MongoDB Memory Server

## Architecture

```text
React Frontend
      |
      | HTTP / REST
      v
Express API
      |
      +---- Routes
      |
      +---- Controllers
      |
      +---- Middleware
      |
      +---- Services
      |       |
      |       +---- Health Scoring
      |       +---- Claims Workflow
      |       +---- Departure Simulation
      |
      v
MongoDB
      |
      +---- Person
      +---- Asset
```

The health calculation is separated from database operations, allowing the same business logic to be reused by the asset dashboard and departure simulator.

The MCP integration exposes a read-only `who_owns` tool that uses the contact lookup API.

## Local Setup

### Prerequisites

- Node.js and npm
- MongoDB Community Server
- Git

### 1. Clone the repository

```bash
git clone https://github.com/anhad005/drift-ledger.git
cd drift-ledger
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` as a reference.

```env
MONGODB_URI=mongodb://127.0.0.1:27017/drift-ledger
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
CLAIM_TTL_HOURS=48
```

### 3. Seed the database

```bash
npm run seed
```

This creates six demo people and twenty demo assets.

**Warning:** The seed script clears existing Person and Asset records in the configured database before inserting demo data. Use only a development database.

### 4. Start the backend

```bash
npm run dev
```

The API runs at:

```text
http://localhost:5000
```

### 5. Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs at:

```text
http://localhost:5173
```

### 6. Run backend tests

```bash
cd server
npm test
```

### 7. Build and lint the frontend

```bash
cd client
npm run lint
npm run build
```

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | API health |
| GET, POST | /api/people | List and create people |
| PATCH | /api/people/:id | Update a person |
| GET | /api/people/:id/impact | Simulate departure |
| POST | /api/people/:id/depart | Mark as departed |
| GET, POST | /api/assets | List and create assets |
| GET, PATCH, DELETE | /api/assets/:id | Read, update and delete assets |
| POST | /api/assets/:id/claim | Claim an asset |
| POST | /api/assets/:id/handover | Submit handover |
| POST | /api/assets/:id/approve | Approve handover |
| POST | /api/assets/:id/release | Release claim |
| POST | /api/assets/import | Import CSV |
| GET | /api/summary | Dashboard counts |
| GET | /api/lookup?q= | Contact lookup |

## CSV Import

The import endpoint accepts CSV content and processes up to 500 rows per request.

Example headers:

```csv
name,type,criticality,description,ownerEmail,backupEmail,ownerActivityShare,reviewEveryDays,lastReviewedAt,expiresAt,runbookUrl
```

Each row is validated independently. Successful rows are saved while invalid rows are returned with their corresponding CSV row number and error message.

## Screenshots and Demo
 Dashboard and asset inventory
<img width="947" height="446" alt="Screenshot 2026-12-14 114819" src="https://github.com/user-attachments/assets/c02af31a-6972-44b0-9bde-27330c175b61" />

 Asset details and risk explanations
<img width="823" height="410" alt="Screenshot 2026-12-14 115343" src="https://github.com/user-attachments/assets/943cf402-842c-4fd7-a82c-702ae7353005" />

 Handover and approval workflow
<img width="898" height="435" alt="Screenshot 2026-12-14 115525" src="https://github.com/user-attachments/assets/5ba4c02f-1875-4b3e-8e01-a9ac8b253cf4" />
<img width="842" height="433" alt="Screenshot 2026-12-14 115543" src="https://github.com/user-attachments/assets/3c697b36-07e2-4594-be04-649fd641bc4e" />

 Departure impact simulation
<img width="947" height="419" alt="Screenshot 2026-12-14 115632" src="https://github.com/user-attachments/assets/d94d6bfe-6b17-4a71-a9d8-91ac423c1a57" />



 Contact lookup
<img width="705" height="277" alt="Screenshot 2026-12-14 115734" src="https://github.com/user-attachments/assets/68d40d65-934e-41d6-aaef-441c69a73d8e" />
<img width="836" height="385" alt="Screenshot 2026-12-14 115752" src="https://github.com/user-attachments/assets/d3a8b397-0d88-4ebb-ae09-a9fe43448c2a" />

 CSV import results
<img width="938" height="440" alt="Screenshot 2026-12-14 115855" src="https://github.com/user-attachments/assets/ad80ba7a-c5af-456e-94d5-8caabf56244e" />
<img width="535" height="227" alt="Screenshot 2026-12-14 115903" src="https://github.com/user-attachments/assets/853e7b75-50c4-45c8-b2f0-60b2004076b9" />


Demo video: (https://drive.google.com/file/d/1YA6WCJu4tp7zzdnVlEBcmYfb3ADJjUTA/view?usp=sharing)

## AI Tool Usage — CodeZero (15%)

CodeZero was used as an AI-assisted engineering tool for repository exploration, workflow tracing, backend API review, database-concurrency analysis and test-coverage review.

### Tool Configuration

- Tool: Frigga CodeZero
- Version: 2.3.2+50
- AI Provider: OpenRouter
- Provider tier: Free
- Repository: [anhad005/drift-ledger](https://github.com/anhad005/drift-ledger)

### Activity 1: Trace the Ownership Claim and Handover Workflow

**Objective:** Understand the complete ownership workflow across the MERN application.

**Prompt:** Asked CodeZero to trace the Claim action from the React frontend through the API utility, Express routes, actor middleware, controller, claims service, Mongoose model and MongoDB update.

**CodeZero contribution:** Inspected the repository and explained frontend mutation handling, API routing, actor identification, claim creation and expiry, atomic updates, concurrent claim protection, handover submission, independent approval, release and history recording.

**Independent verification:** Followed the referenced source files and checked the related integration tests in `server/tests/api.test.js`.

**Outcome:** Established an end-to-end understanding of the ownership lifecycle and its business rules.

### Activity 2: REST API Contract and Backend Review

**Objective:** Review the Claim, Handover, Approve and Release endpoints for validation, status codes, actor checks, claim expiry, backup validation, atomic updates and error handling.

**CodeZero contribution:** Inspected the Express routes, step controller, Zod validators, actor middleware, claims service and error middleware. It identified that Handover uses a strict request schema, while Claim, Approve and Release currently ignore request bodies. It also flagged the broad `err.type` handling branch in the error middleware for closer review. The report found the actor checks, self-approval check, backup checks and main claim-conflict handling in place.

**Independent verification:** Cross-checked the findings against `server/src/controllers/assets.js`, `server/src/validators/index.js`, `server/src/services/claims.js` and `server/src/middleware/errors.js`. The frontend sends no body for Claim, Approve and Release, so a strict optional empty-object schema can reject unexpected fields without breaking the current UI. The error middleware's `err.type` branch should be narrowed to known body-parser error types rather than removed without checking its purpose.

**Outcome:** Produced a concrete API-hardening review with file locations and trade-offs. No source code was changed by this activity.

### Activity 3: MongoDB Atomic Claim and Concurrency Review

**Objective:** Understand how the ownership claim uses MongoDB's atomic update operation and assess race-condition handling.

**CodeZero contribution:** Traced `Asset.findOneAndUpdate()` in `server/src/services/claims.js`. The availability filter matches an asset with no claim or an expired claim; the update writes the new claim and appends a history event in the same document operation. A competing request that no longer matches receives a conflict response. CodeZero also explained claim expiry, the bounded history array and the risks of separating availability checks from writes.

**Independent verification:** Checked the implementation and `server/tests/api.test.js`. The existing suite already tests two simultaneous claimers (one success and one conflict), claiming again after expiry, and prevention of self-approval. These existing tests were not incorrectly duplicated. Additional useful coverage would verify history consistency under competing requests, invalid or inactive backups, missing/inactive actors and release authorization.

**Outcome:** Confirmed the core single-document atomic-claim approach and identified focused test opportunities. No database code was changed by this activity.

### Activity 4: Risk-Scoring Test-Coverage Review

**Objective:** Compare the risk-scoring rules with the tests in `server/tests/health.test.js`, without changing the scoring rules.

**CodeZero contribution:** Reviewed `computeHealth()`, its configuration and the health tests. It identified untested boundaries and combinations involving the 30-day expiry window, 90-day verification grace period, 20% activity threshold, missing activity data, score capping and active-claim status overlay.

**Independent verification and corrections:**

- The current `expiring` test already asserts a score of exactly 40 and a `drifting` status, so a separate exact-40 test would be redundant unless the existing case is renamed for clarity.
- The existing `no backup and overdue` case already checks a combined score of 45. A new test should specifically combine enough signals to exceed 100 and verify the cap.
- The existing expired-claim test uses an orphaned asset. A separate case with an active owner and an expired claim would better prove that the underlying health status is restored.
- The 30-day, 90-day and 20% equality boundaries, missing activity data, and an active claim overlaying an unhealthy asset still merit explicit tests.

**Execution result:** CodeZero reported 8 health-test cases passing in `server/tests/health.test.js`. This activity did not add tests and did not report a complete test-suite run; the full suite result is recorded separately under Independent Engineering Verification.

**Outcome:** Produced a targeted test-coverage plan without changing business rules or claiming unimplemented tests as complete.

### Independent Engineering Verification

The implementation was independently checked through:

- Backend automated testing: 14 tests passing across two test files.
- Frontend ESLint and production build checks.
- Concurrent claim integration testing.
- Browser testing of claim, handover and independent approval.
- Departure simulation and actual departure processing.
- CSV import with partial success and per-row validation errors.
- Backend-offline behaviour testing.

### Tool Integration Limitations

CodeZero successfully authenticated and discovered the local repository. Some earlier OpenRouter requests failed with a malformed tool-call JSON error. The four activities documented above are the analyses that produced usable results. CodeZero's reports were treated as suggestions and checked against the actual source and tests; no recommendations are represented as implemented unless they are already present in the repository.


## Credits

Inspired in part by the ownership and commit-history problem explored by [Terrain](https://github.com/kenallangriffin/terrain).

Drift Ledger focuses on the subsequent ownership lifecycle: departure simulation, claims, handovers and independent approvals.

## Future Improvements

- Real authentication and authorization.
- Pagination for larger inventories.
- Automated alerts for expiring or orphaned assets.
- Integration with real engineering activity data.
- A dedicated audit history collection.
- Further responsive design and accessibility testing.
