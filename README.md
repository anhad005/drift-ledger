# Drift Ledger

### Ownership Risk & Handover Management for Engineering Teams

Drift Ledger is a MERN-stack application that helps engineering teams identify critical assets without reliable ownership, assess ownership-related risks, simulate team departures, and manage structured ownership handovers.

It provides a centralized view of services, scheduled jobs, domains, certificates, secret references, and technical documents, helping teams prevent resources from becoming orphaned when team members leave.

---

## 1. The Problem

Engineering teams depend on critical resources that are often owned and maintained by individual team members. These include production services, infrastructure, domains, certificates, scheduled jobs, and important technical documentation.

When someone leaves a team, ownership of these resources may become unclear. Access credentials, operational knowledge, documentation, and responsibility can be lost during the transition.

Traditional asset inventories record what exists, but do not necessarily explain what happens when an owner becomes unavailable.

**Drift Ledger addresses this ownership gap by providing:**

- Dynamic ownership-risk assessment.
- Team departure simulation.
- Identification of orphaned and drifting assets.
- Structured ownership claims and handovers.
- Independent approval of ownership transitions.
- An audit history of important changes.
- A contact lookup with a primary-owner and fallback chain.

The application is intended for software teams, agencies managing client infrastructure, IT administrators, and student or non-profit groups. These are potential user groups, not findings from validated user research.

---

## 2. Features

### Ownership and Asset Management

Manage six categories of engineering assets:

- Services
- Scheduled jobs
- Domains
- Certificates
- Secret references
- Technical documents

Each asset maintains its primary owner, backup owner, criticality, review information, activity information, expiry date, and runbook URL.

Create, view, update, filter, and delete assets. People are deactivated rather than permanently deleted to preserve ownership and historical records.

### Dynamic Risk Assessment

Every asset receives a calculated health status and an explainable risk score.

The application identifies four risk signals:

| Risk Signal | Condition | Points |
|---|---|---:|
| Expiring | Expiry date is within 30 days or has passed | 40 |
| Low activity | Owner activity is below 20% and verification is overdue by 90 days | 30 |
| Review overdue | Last review exceeds the configured review interval | 25 |
| No backup | Backup is missing or has departed | 20 |

**Health classification:**

| Status | Condition |
|---|---|
| Healthy | Score below 40 |
| Drifting | Score of 40 or above |
| Orphaned | Missing or departed primary owner; score is 100 |
| Claimed | An unexpired ownership claim exists |

Scores are capped at 100.

Missing activity data contributes no low-activity penalty.

Health is calculated dynamically whenever asset information is retrieved. Health scores and statuses are not persisted in the database, preventing date-dependent information from becoming stale.

The risk weights are configurable and represent judgement-based assumptions rather than scientifically validated measurements.

### Departure Simulator

Simulate the departure of any active team member without changing existing database records.

The simulator:

1. Identifies the assets owned by the selected person.
2. Calculates their current health.
3. Recalculates their health while treating the selected person as departed.
4. Identifies assets that would become orphaned.
5. Suggests a successor for each affected asset.

Successor selection follows this order:

1. An existing active backup owner.
2. The active teammate who currently owns the fewest assets.

The actual departure is a separate operation requiring confirmation.

### Ownership Handover Workflow

Drift Ledger implements a structured ownership transition:

1. **Claim:** An active teammate reserves an orphaned or drifting asset for 48 hours.
2. **Handover:** The claimer confirms access, verifies documentation, and selects an active backup.
3. **Approval:** A different active teammate reviews and approves the handover.
4. **Ownership transfer:** The claimer becomes the primary owner, the selected backup is assigned, and the claim is cleared.
5. **History:** Each important action is recorded in the asset's history.

The claimer cannot approve their own handover.

Claims can also be released by the claimer or a team lead.

Expired claims are ignored during reads and can be reclaimed without requiring a scheduled background job.

### Contact Lookup

Find the appropriate person to contact for an asset.

The lookup follows this fallback chain:

**Primary Owner → Active Backup → Team Lead**

The response explains why a particular person was selected.

### Dashboard

The dashboard provides:

- Total asset count.
- Healthy, drifting, orphaned, and claimed asset counts.
- Asset listings.
- Risk scores and explanations.
- Filtering by status, type, and team.
- Sorting by criticality and risk score.

### CSV Import

Import existing asset information through CSV files, with individual row validation.

The import process reports successful imports and row-level errors without allowing one invalid row to prevent valid rows from being imported.

---

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React.js | User interface |
| Build Tool | Vite | Frontend development and bundling |
| Navigation | React Router | Client-side routing |
| Data Fetching | TanStack Query | API state, caching and synchronization |
| Backend | Node.js | Runtime environment |
| API | Express.js 5 | REST API |
| Database | MongoDB | Persistent application data |
| ODM | Mongoose | Database schemas and operations |
| Validation | Zod | Request validation |
| Unit Testing | Vitest | Testing business logic |
| API Testing | Supertest | Testing HTTP endpoints |
| Database Testing | mongodb-memory-server | Isolated integration testing |
| Version Control | Git and GitHub | Source control and collaboration |

---

## 4. Architecture

Drift Ledger follows a layered client-server architecture.

### High-level architecture

```text
                  USER
                    |
                    v
             REACT FRONTEND
                    |
             React Router
                    |
             TanStack Query
                    |
                    v
              REST API
                    |
                EXPRESS
                    |
          --------------------
          |        |         |
       Routes  Middleware  Controllers
                              |
                              v
                           Services
                              |
                   ---------------------
                   |                   |
              Health Engine       Claims Engine
                   |                   |
                   |              Departure Engine
                   |                   |
                   ---------------------
                              |
                              v
                          MONGOOSE
                              |
                              v
                           MONGODB
```

### Project Structure

```text
drift-ledger/
│
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── hooks/
│       ├── pages/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── validators/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── seed/
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   │
│   └── package.json
│
├── .gitignore
└── README.md
```

### Database Design

The application uses two primary MongoDB collections.

**Person**

| Field | Description |
|---|---|
| name | Person's name |
| email | Unique email address |
| team | Team or department |
| role | Member or lead |
| active | Active status |
| departedAt | Departure timestamp |

**Asset**

| Field | Description |
|---|---|
| name | Unique asset name |
| type | Asset category |
| description | Asset description |
| criticality | Low, medium, or high |
| ownerId | Primary owner reference |
| backupId | Backup owner reference |
| ownerActivityShare | Recent activity percentage |
| reviewEveryDays | Review interval |
| lastReviewedAt | Last review timestamp |
| lastVerifiedAt | Last verification timestamp |
| expiresAt | Expiry date |
| runbookUrl | Operational documentation |
| claim | Current ownership claim |
| history | Embedded ownership event history |

Ownership history is embedded inside the Asset document so that important asset changes and their corresponding history entries can be recorded in a single atomic database update.

History is capped at the latest 100 entries per asset.

---

## 5. Key Technical Decisions

### Dynamic Health Calculation

Asset health depends on changing information, such as expiry dates and employee activity status.

Persisting the calculated status could result in outdated information.

Therefore, the health engine calculates status whenever an asset is read.

The health calculation is implemented as a pure business-logic function that accepts:

- Asset information.
- Team member information.
- Current date and time.
- Optional departure simulation parameters.

It returns a status, score, and human-readable risk reasons without accessing the database.

### Atomic Claim Operations

Concurrent ownership claims must not result in multiple people successfully claiming the same asset.

Drift Ledger uses MongoDB's atomic conditional `findOneAndUpdate()` operation to ensure that only one active claim can be established.

A competing claim receives an HTTP `409 Conflict` response.

### Independent Approval

A person who submits a handover cannot approve their own claim.

Approval also revalidates the selected backup to ensure that the person remains active and is not the claimer.

### Departure Simulation

The simulator reuses the same health-calculation function used by normal asset retrieval.

It temporarily treats a selected team member as departed without modifying database records.

This keeps the simulated health calculations consistent with the actual departure operation.

### Centralized Error Handling

API errors follow a consistent structure:

```json
{
  "error": {
    "code": "CLAIM_CONFLICT",
    "message": "This asset is already claimed.",
    "details": []
  }
}
```

HTTP status codes distinguish invalid requests, missing users, forbidden operations, missing resources, and conflicts.

---

## 6. API Documentation

The backend exposes the following REST endpoints.

### People

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/people` | Retrieve team members |
| POST | `/api/people` | Create a team member |
| PATCH | `/api/people/:id` | Update team member |
| GET | `/api/people/:id/impact` | Simulate departure |
| POST | `/api/people/:id/depart` | Confirm departure |

### Assets

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/assets` | Retrieve and filter assets |
| POST | `/api/assets` | Create an asset |
| GET | `/api/assets/:id` | Retrieve asset details |
| PATCH | `/api/assets/:id` | Update an asset |
| DELETE | `/api/assets/:id` | Delete an asset |
| POST | `/api/assets/import` | Import assets through CSV |

### Ownership Workflow

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/assets/:id/claim` | Claim an asset |
| POST | `/api/assets/:id/handover` | Submit handover checklist |
| POST | `/api/assets/:id/approve` | Approve ownership transition |
| POST | `/api/assets/:id/release` | Release an active claim |

### Other Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/lookup?q=` | Find the appropriate contact |
| GET | `/api/summary` | Retrieve dashboard statistics |
| GET | `/api/health` | Check service availability |

---

## 7. Installation and Setup

### Prerequisites

Install the following:

- Node.js (current LTS)
- npm
- MongoDB Community Server or a MongoDB Atlas database
- Git

### Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/drift-ledger.git

cd drift-ledger
```

### Backend Setup

```bash
cd server

npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/drift_ledger
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

Replace the MongoDB URI with your Atlas connection string if using MongoDB Atlas.

### Frontend Setup

Open another terminal:

```bash
cd client

npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000/api
```

### Running the Application

Start MongoDB if using a local installation.

Start the backend:

```bash
cd server

npm run dev
```

Start the frontend in a separate terminal:

```bash
cd client

npm run dev
```

Open:

```text
http://localhost:5173
```

### Seed Demo Data

From the server directory:

```bash
npm run seed
```

The seed script populates the database with approximately six team members and twenty assets representing different ownership and health conditions.

### Running Tests

From the server directory:

```bash
npm test
```

For watch mode:

```bash
npm run test:watch
```

---

## 8. Testing Strategy

Drift Ledger uses unit and integration testing to verify its core business rules.

### Unit Tests

The health engine is tested independently for:

- Missing primary owners.
- Departed primary owners.
- Expiring assets.
- Low owner activity.
- Overdue reviews.
- Missing or departed backups.
- Combined risk conditions.
- Score boundaries and maximum score.
- Missing activity data.

### API and Integration Tests

The API tests cover:

- Person and asset creation.
- Duplicate records.
- Invalid requests and IDs.
- Missing acting users.
- Asset claim conflicts.
- Concurrent claim attempts.
- Claim expiry.
- Handover validation.
- Prevention of self-approval.
- Backup validation during approval.
- Claim release.
- Departure simulation without database mutation.
- Actual employee departure and claim release.

### Manual Testing

The application should additionally be tested for:

- The complete departure and handover demonstration.
- Empty database behaviour.
- Backend and database unavailability.
- Narrow mobile screens.
- Repeated button clicks.
- Appropriate loading, empty, and error states.

---

## 9. Screenshots and Demo

### Application Screenshots

_Add screenshots of the completed implementation here._

Suggested screenshots:

1. Dashboard showing asset health and risk distribution.
2. Asset detail page showing risk explanations.
3. Team management page.
4. Departure simulator showing before-and-after impact.
5. Ownership handover and approval.
6. Contact lookup results.

### Demo Video

**Video:** [Add demonstration video link]

The demonstration covers:

1. The ownership problem and dashboard.
2. Simulating a team member's departure.
3. Confirming the departure.
4. Claiming an orphaned asset.
5. Submitting the handover checklist.
6. Approving the handover through a different team member.
7. Contact lookup and passing tests.

---

## 10. Code0 and AI-Assisted Development

Frigga Code0 is used as part of the development and verification workflow.

AI assistance is treated as a development aid rather than a substitute for understanding or testing the implementation.

The following activities document the use of Code0:

| Activity | How Code0 Helped | Independent Verification |
|---|---|---|
| Understanding | [Document the claim-flow analysis] | [Trace the same flow through the application] |
| API Creation | [Document the endpoint planning] | [Review and test the implemented endpoints] |
| Database Review | [Document the schema and atomic-update review] | [Run concurrent claim tests] |
| Test Coverage | [Document suggested edge cases] | [Implement and run the corresponding tests] |
| Debugging / Refactoring | [Document a real bug or change] | [Reproduce the issue and verify the fix] |

**Evidence:** Add screenshots, relevant commits, test output, and actual verification results for each activity.

All descriptions should reflect work actually performed during development.

---

## 11. Known Limitations

The current application scope has the following limitations:

- **No real authentication:** The application uses an `X-User-Id` request header and an Acting as dropdown for demonstration. This is not a secure authentication or authorization system.
- **Manual activity data:** Owner activity share is entered or seeded manually rather than collected through real integrations.
- **Judgement-based scoring:** The risk weights are configurable assumptions and have not been validated against real-world operational data.
- **Limited history:** Asset history retains only the latest 100 entries.
- **No automated alerts:** The application does not currently send email, Slack, or other notifications.
- **No actual secret storage:** Secret assets store references and metadata only, never secret values.

The application should only be deployed with demonstration data while the demo identity mechanism is in use.

---

## 12. Credits and Acknowledgements

**Terrain**

Drift Ledger acknowledges [Terrain](https://github.com/kenallangriffin/terrain), which compares declared ownership with contribution history.

Drift Ledger focuses on the subsequent ownership lifecycle: simulating departures, identifying orphaned resources, managing claims, submitting handovers, and obtaining independent approval.

---

## 13. What I Would Build Next

Potential future improvements include:

- Real authentication and role-based authorization.
- GitHub and cloud infrastructure integrations for real ownership and activity data.
- Automated notifications for expiring certificates and ownership risks.
- Pagination and improved database query performance.
- A dedicated audit-history collection for long-term event retention.
- More advanced successor recommendations.
- A read-only MCP tool for external AI agents to retrieve asset ownership information.
- Public deployment with proper authentication and authorization.

---

## 14. License

[Specify the project license before distribution.]

---

**Drift Ledger — Know what you own. Know what could be lost. Never leave critical assets without an owner.**
