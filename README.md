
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

Add screenshots of the following screens:

- [ ] Dashboard and asset inventory
- [ ] Asset details and risk explanations
- [ ] Handover and approval workflow
- [ ] Departure impact simulation
- [ ] Contact lookup
- [ ] CSV import results

Demo video: Add your recording link here.

## AI Tool Usage

Document each AI-assisted activity with:
- What you asked the tool to do.
- What the tool suggested.
- What you independently checked.
- What you changed or rejected.
- The verified outcome and supporting evidence.

### Code0 Activities

Add 3–5 genuine Code0 activities with evidence. Do not claim activities that were not performed.

| Activity | What was requested | What was independently verified | Evidence |
|---|---|---|---|
| Understanding | Fill in from actual Code0 session | Fill in | Add screenshot |
| API design | Fill in from actual Code0 session | Fill in | Add screenshot |
| Database review | Fill in from actual Code0 session | Fill in | Add test evidence |
| Testing | Fill in from actual Code0 session | Fill in | Add test evidence |
| Debugging/refactoring | Fill in from actual Code0 session | Fill in | Add before/after evidence |

## Known Limitations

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
