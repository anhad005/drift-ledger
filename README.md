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
- [ ] Dashboard and asset inventory
<img width="947" height="446" alt="Screenshot 2026-12-14 114819" src="https://github.com/user-attachments/assets/c02af31a-6972-44b0-9bde-27330c175b61" />

- [ ] Asset details and risk explanations
<img width="823" height="410" alt="Screenshot 2026-12-14 115343" src="https://github.com/user-attachments/assets/943cf402-842c-4fd7-a82c-702ae7353005" />

- [ ] Handover and approval workflow
<img width="898" height="435" alt="Screenshot 2026-12-14 115525" src="https://github.com/user-attachments/assets/5ba4c02f-1875-4b3e-8e01-a9ac8b253cf4" />
<img width="842" height="433" alt="Screenshot 2026-12-14 115543" src="https://github.com/user-attachments/assets/3c697b36-07e2-4594-be04-649fd641bc4e" />

- [ ] Departure impact simulation
<img width="947" height="419" alt="Screenshot 2026-12-14 115632" src="https://github.com/user-attachments/assets/d94d6bfe-6b17-4a71-a9d8-91ac423c1a57" />

- [ ] Contact lookup
<img width="705" height="277" alt="Screenshot 2026-12-14 115734" src="https://github.com/user-attachments/assets/68d40d65-934e-41d6-aaef-441c69a73d8e" />
<img width="836" height="385" alt="Screenshot 2026-12-14 115752" src="https://github.com/user-attachments/assets/d3a8b397-0d88-4ebb-ae09-a9fe43448c2a" />

- [ ] CSV import results
<img width="938" height="440" alt="Screenshot 2026-12-14 115855" src="https://github.com/user-attachments/assets/ad80ba7a-c5af-456e-94d5-8caabf56244e" />
<img width="535" height="227" alt="Screenshot 2026-12-14 115903" src="https://github.com/user-attachments/assets/853e7b75-50c4-45c8-b2f0-60b2004076b9" />


Demo video: (https://drive.google.com/file/d/1YA6WCJu4tp7zzdnVlEBcmYfb3ADJjUTA/view?usp=sharing)

## AI Tool Usage — CodeZero (15%)

CodeZero was selected as the AI-assisted development tool for repository exploration, technical analysis and engineering workflow review during Drift Ledger development.

### Tool Configuration

- Tool: Frigga CodeZero
- Version: 2.3.2+50
- AI Provider: OpenRouter
- Provider tier: Free
- Repository: [anhad005/drift-ledger](https://github.com/anhad005/drift-ledger)

### Activity 1: Understanding the Ownership Claim and Handover Workflow

**Objective:** Understand the complete ownership workflow across the MERN application.

**Prompt:** Asked CodeZero to trace the Claim button from the React frontend through the API utility, Express routes, actor middleware, assets controller, claims service, Mongoose model and MongoDB update.

**CodeZero contribution:** Successfully inspected the repository and generated a detailed workflow explanation covering:

- Frontend mutation handling using TanStack Query.
- Express routing and actor middleware.
- Controller-to-service delegation.
- Claim creation and 48-hour expiry.
- Atomic MongoDB updates using `findOneAndUpdate`.
- Concurrent claim protection.
- Handover submission and independent approval.
- Claim release and history recording.

**Independent verification:** Reviewed the referenced source files and checked the concurrent claim and approval tests in `server/tests/api.test.js`.

**Outcome:** Obtained an end-to-end understanding of the ownership lifecycle and the important business rules governing claims and handovers.

### Additional Activities Attempted

| Activity | Objective | Outcome |
|---|---|---|
| API design review | Review validation, HTTP status codes, actor checks, backup validation and atomic updates. | Repository files inspected, but provider error interrupted the analysis. |
| Database concurrency review | Examine atomic claims, race conditions and expired claims. | Prompt submitted; OpenRouter returned HTTP 400. |
| Risk-engine testing review | Identify missing boundary and combination tests in the health-scoring service. | Prompt submitted; provider error prevented completion. |
| Debugging review | Investigate repository inspection and backend integration issues. | Further prompts attempted; provider error persisted. |

### Independent Engineering Verification

The implementation was independently tested through:

- Backend automated testing: 14 tests passing across two test files.
- Frontend ESLint and production build checks.
- Concurrent claim integration testing.
- Browser testing of claim, handover and independent approval.
- Departure simulation and actual departure processing.
- CSV import with partial success and per-row validation errors.
- Backend-offline behaviour testing.

### Tool Integration Limitations

CodeZero authentication and local repository discovery succeeded. However, subsequent OpenRouter requests repeatedly failed because the provider received malformed tool-call JSON arguments.

The failure prevented completion of the additional planned analysis activities. No unverified AI recommendations were incorporated into the application.

### Evidence

The CodeZero conversation log contains the successful repository exploration, workflow explanation, additional attempted activities and provider error diagnostics.

- The Acting as selector is a demo identity mechanism, not authentication.
- Owner activity data is manually entered or seeded.
- Risk-scoring weights are configurable assumptions.
- Asset history is capped at 100 events.
- No email, Slack or automated alerts are implemented.
- The application has not been fully validated on mobile screens.
- Suggested successors are heuristic recommendations and require human review.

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
