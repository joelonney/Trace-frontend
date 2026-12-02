# TRACE — Frontend

Frontend foundation for **TRACE**, a final-year project building a secure blockchain-based
platform for smart forensic evidence management.

> **Status:** the UI is complete against mock data and against the API contract stub. The team's FastAPI
> backend (`backend/`) currently offers only **login**, so by default everything here runs on local,
> synthetic mock data. Blockchain (Hyperledger Fabric), AI/NLP and real evidence storage are **not yet
> connected**.

## Quick start in VS Code (2 minutes, no backend needed)

1. **File → Open Folder…** and choose this `frontend` folder (not its parent).
2. Open the terminal: **Terminal → New Terminal** (or <kbd>Ctrl</kbd>+<kbd>`</kbd>). Check `node -v` is 20.19+ or 22.12+.
3. `npm install` (first time only), then `npm run dev`.
4. <kbd>Ctrl</kbd>+click the `http://localhost:5173` link it prints. Sign in with any demo account below.
5. Stop it with <kbd>Ctrl</kbd>+<kbd>C</kbd> in the terminal.

Handy: `npm run check` runs every automated test; `docs/MANUAL_TEST_CHECKLIST.md` is the click-through list.

### Try the other modes (two terminals: **Terminal → Split Terminal**)

| Goal | Terminal 1 | Terminal 2 |
|---|---|---|
| Contract stub (every screen works) | `npm run stub` | `$env:VITE_API_MODE="http"; $env:VITE_API_BASE_URL="/api/v1"; npm run dev` |
| Team backend (login only so far) | start it with `docs/RUN_REAL_BACKEND.md` (needs Docker + PostgreSQL) | `$env:VITE_API_MODE="http"; $env:VITE_API_FLAVOR="fastapi"; $env:VITE_API_BASE_URL="/api/v1"; npm run dev` |

(PowerShell syntax; in bash use `VAR=value npm run dev`. `/api/v1` goes through the Vite dev proxy to
`127.0.0.1:8000`, so no CORS setup is needed. Or put the variables in a git-ignored `.env.local` — see
`.env.example`.) Mixed modes are not supported: restart `npm run dev` after changing a variable.

## Install & Run

Requires Node.js **20.19+ or 22.12+** (Vite 8).

```bash
npm install
npm run dev       # start the dev server (http://localhost:5173)
npm run build     # production build to dist/
npm run preview   # preview the production build locally
npm run lint      # oxlint static checks
npm run check     # check:api (mock API, 61) + check:adapters (70) + check:stub (contract stub, 120) + check:backend (team-backend shapes, 26)
npm run stub      # contract stub server on http://127.0.0.1:8000/api/v1 (see stub/README.md)
```

### Docker

```bash
docker compose up --build     # http://localhost:3000 (mock-data mode)
```

`Dockerfile` (Node build → non-root nginx on port 8080) and `docker-compose.yml` (frontend only;
backend/Fabric are commented placeholders). **Built and tested 2026-12-01** (Docker Desktop 29.10, WSL 2): the image
is 74 MB, runs as the unprivileged `nginx` user, reports healthy, serves deep links and hard refreshes
(SPA fallback), sets `no-store` on `index.html` and a one-year `immutable` cache on `/assets`, and the app
works in a browser at <http://localhost:3000>. `VITE_*` values are baked in at build time, so pass them as
build args. Stop it with `docker compose down`.

### API mode (mock vs HTTP)

The data layer is selected once at startup by `VITE_API_MODE` (see `.env.example`; copy it to
`.env.local`, which is git-ignored):

| Mode | What happens | Status |
|---|---|---|
| `mock` (default when unset) | In-memory demo data from `src/api/mock/*` + `src/mock/*`. No backend needed. | Working; covered by `npm run check:api` |
| `http` + `VITE_API_FLAVOR=contract` (default) | Real requests to `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`) following `docs/API_CONTRACT_V1.md`, mapped to the UI shapes by `src/api/adapters.js`. | **Verified against the contract stub** (`npm run stub`, see `stub/README.md`) in a real browser: login, session restore after reload, cases, evidence upload, custody transfers (immediate and two-step), verification, reports, users and audit. **Not yet tested against the real FastAPI backend** (none is available yet). Also covered by `npm run check:adapters` with a fake `fetch`. |

`VITE_API_FLAVOR` picks the wire format used in `http` mode: **`contract`** (default; `docs/API_CONTRACT_V1.md`,
what the stub speaks) or **`fastapi`** (the team backend as it is today: sign in by *username*, chaincode role
names, which are the app's own roles, FastAPI error format, no refresh cookie so a reload signs you
out). Features the backend hasn't built yet show a clear "Could not load … Not Found" message instead of
spinning. Verified with `npm run check:backend` (25 assertions against a fake shaped like their code) and **in a real
browser against the real backend** (2026-12-01, all four seeded users). To repeat it, follow
`docs/RUN_REAL_BACKEND.md`. See `docs/ROLES.md` for the roles.

Pages import only `src/api/<feature>.js`; each of those is a facade that picks the mock or HTTP
implementation. Shared enums live in `src/constants/`. A typo in `VITE_API_MODE` throws at startup
rather than silently falling back to mock.

## Demo accounts (local mock environment ONLY)

Sign in at `/login` with one of four fictional demonstration identities. The roles are the chaincode's (and the backend's) roles.

| User | Role | Organization | Email | Password |
|---|---|---|---|---|
| Alex Morgan | `admin` | TRACE System Administration | `admin@trace.local` | `Admin@123` |
| Sarah Thomas | `investigator` | Cybercrime Investigation Unit | `investigator@trace.local` | `Investigator@123` |
| Daniel Mathew | `forensic` | Digital Forensic Laboratory | `forensic@trace.local` | `Forensic@123` |
| Priya Nair | `prosecutor` | Public Prosecution Office | `prosecutor@trace.local` | `Prosecutor@123` |

These credentials are public, documented here, and exist only for the local demo. Do not reuse
them anywhere and do not deploy this build as if it were secured.

**Real backend accounts are different.** The team's backend signs in by **username** (not email) with the users made
by its `scripts/seed_users.py`: `investigator`, `forensic`, `prosecutor`, `admin`, password `<username>-dev-password`.

### Is the frontend connected to the backend?

Look at the **bottom of the left sidebar**:

| Sidebar says | Meaning |
|---|---|
| 🟠 *Demo data — no backend connected* | Built-in sample data. Nothing is sent anywhere. Default. |
| 🟢 *Connected: contract stub (all screens)* | Talking to `npm run stub`. |
| 🟢 *Connected: team backend (sign-in only so far)* | Talking to the FastAPI backend; only sign-in is real. |
| 🔴 *Backend unreachable — is it running?* | API mode is on, but nothing answers `GET /health` (checked every 30 s). |

Also check F12 → **Network** while signing in: no `/api/v1` calls on demo data; `POST /api/v1/auth/login` then
`GET /api/v1/auth/me` against the real backend. "Could not load … Not Found" on a page means the backend lacks that
feature yet. Roles, custody offer/accept and verification are tested against demo data and the stub, not the real
backend (which only has sign-in).

### Mock authentication limitations

- **This is not production-grade authentication.** There is no identity provider, DID login, token,
  or backend. Passwords are checked in the browser against salted SHA-256 digests in
  `src/mock/demoAuth.js` — anyone with the source can read or bypass them. The digests only keep
  plaintext out of the user records.
- The "session" is the signed-in user's id in `sessionStorage`. It survives a refresh in the same
  tab and is cleared on logout or when the tab closes. A refresh re-reads the seeded user list, so
  accounts created at runtime are gone after a reload (and their stored session is discarded).
- Unauthenticated visits to any protected route redirect to `/login`. Logout clears the session.
- All demo-only auth logic is isolated in `src/mock/demoAuth.js` and `src/api/auth.js` so it can be
  replaced by Mathew's FastAPI authentication without touching components.

## Architecture

The guiding principle: **UI components never talk to mock data directly.** Everything goes
through an API abstraction layer, so swapping mock data for Mathew's FastAPI backend later only
means changing `src/api/*.js` — no component changes required.

```
React component
      │
      ▼
src/api/*.js   (getCases, getEvidence, login, ...)
      │
      ▼ (today)                     ▼ (future)
src/mock/*.js  (synthetic data)     FastAPI → database / blockchain / IPFS
```

Each function in `src/api/*.js` is `async` and currently resolves data from `src/mock/*.js`
after a short simulated delay (`src/api/client.js`). Later, these functions become
`fetch(`${BASE_URL}/...`)` calls — the function signatures and return shapes are designed to stay
the same.

## Folder Structure

```
src/
  components/
    layout/       AppLayout, Sidebar, Header, Breadcrumbs
    common/        Card, Button, Table, Tabs, Modal, Alert, StatusBadge,
                    LoadingState, EmptyState, PageHeader
    dashboard/     StatCard, RecentActivityList, VerificationSummary
    cases/         CaseFilters, CaseTable
    evidence/      EvidenceTable, EvidenceUploadForm, EvidenceDetailPanel
    custody/       CustodyTimeline, CustodyEventCard
  pages/
    Login/, Dashboard/, Cases/, Evidence/, Custody/, Verification/, Reports/, NotFound/
  api/             client.js, auth.js, cases.js, evidence.js, custody.js,
                   verification.js, reports.js, ai.js, session.js, guard.js
  mock/            users.js, cases.js, evidence.js, custody.js, verification.js, reports.js
  hooks/           useAuth.js
  context/         AuthContext.jsx (mock auth/session state)
  routes/          AppRoutes.jsx, ProtectedRoute.jsx
  utils/           formatters.js, permissions.js, hash.js
```

### Routing

| Path | Page |
|---|---|
| `/login` | Mock sign-in (email + password) |
| `/dashboard` | Overview stats, recent activity |
| `/cases` | Case list, search + filters |
| `/cases/:caseId` | Case detail tabs (Overview, Evidence, Timeline, Chain of Custody, Documents, Reports) |
| `/evidence` | Evidence list, upload (simulated) |
| `/evidence/:evidenceId` | Evidence detail, custody history |
| `/custody` | Pick an evidence item to view its custody chain |
| `/custody/:evidenceId` | Chain-of-custody timeline for one evidence item |
| `/transfers` | Incoming custody transfers to accept or reject (API mode only; custody transfers are two-step against the real backend) |
| `/verification` | Pick an evidence item to check integrity |
| `/verification/:evidenceId` | Mocked hash comparison / verification result |
| `/reports` | Report list, draft creation |
| `/users` | User management (ADMIN only) |
| `/audit` | Audit log (ADMIN only) |

All routes except `/login` are behind `ProtectedRoute`, which checks the mock `AuthContext` and
redirects to `/login` if no user is signed in.

### Roles and permissions

The policy lives in one place: `src/utils/permissions.js` (`hasPermission`, `canViewCase`,
`canAccessEvidence`, `canUpdateCase`, `canUploadToCase`). Sidebar items, route guards
(`ProtectedRoute permission=…`), buttons and forms all call these helpers. Navigating directly to a
page your role cannot use shows an **Access denied** page.

| Capability | admin | investigator | forensic | prosecutor |
|---|:-:|:-:|:-:|:-:|
| Dashboard | ✔ | ✔ | ✔ | ✔ |
| View cases | all | assigned | assigned | assigned |
| Create cases | – | ✔ | – | – |
| Update case details | – | ✔ (assigned) | – | – |
| Register case documentation | – | – | ✔ (assigned) | – |
| View evidence metadata + SHA-256 | all | assigned | assigned | assigned |
| Upload evidence | – | ✔ (assigned case) | – | – |
| View chain of custody | ✔ | ✔ | ✔ | ✔ |
| Offer a custody transfer (only of evidence you hold) | – | ✔ | ✔ | – |
| Receive (accept) custody | – | ✔ | ✔ | ✔ |
| View verification results | ✔ | ✔ | ✔ | ✔ |
| Run integrity verification | – | ✔ | ✔ | – |
| View AI analysis | – | ✔ | – | – |
| View reports | ✔ | ✔ | ✔ | ✔ |
| Create draft reports | – | ✔ | ✔ | – |
| Manage users / roles / status | ✔ | – | – | – |
| View audit log | ✔ | – | – | – |

These mirror what the chaincode allows (`main.go`): `UploadEvidence` → investigator; `OfferCustody` →
investigator, forensic; `AcceptCustody` → investigator, forensic, prosecutor; `AddForensicReport` → forensic;
reading → all four (admin is read-only on evidence). Cases, case documents, users and the audit log never reach the
chain, so the backend decides those. A judicial "reader" role was dropped because the chaincode has none; the
reasoning is in `docs/ROLES.md`.

No role can edit an evidence file, rewrite a recorded hash, delete evidence, or bypass
verification — those permissions simply do not exist.

Case assignment is defined in `src/mock/cases.js` (`assigned_user_ids`). Evidence visibility follows
its parent case. **Only the current custodian can offer evidence on** (like the chaincode's `OfferCustody`), and
only investigators, forensic examiners and prosecutors can receive it (`custody.hold`) — an admin cannot.
### Security limitations of frontend-only access control

**Hiding buttons and guarding routes is not security.** Anyone can open dev tools, edit state or
call functions directly. The mock API layer re-checks the same rules (`src/api/guard.js`) purely so
the demo behaves consistently — it runs in the browser and is equally bypassable. Real authorization
must be enforced by the FastAPI backend and by the Hyperledger Fabric chaincode/policies.

### User management (ADMIN only, `/users`)

Lists the four mock users with search and role/status filters; supports create, edit, role
assignment and activate/deactivate. Validation covers required fields, email format and duplicate
emails. The signed-in admin cannot deactivate themselves or drop their own admin role, and the last
active admin cannot be deactivated or demoted.

**Creating a user:** the admin must type a *temporary demo password* (min 8 chars); none is invented.
It is held only in browser memory (as a digest), is not secure, and both the account and password
vanish on page reload. Changes go through `src/api/auth.js` and the shared `src/mock/db.js`.

### Evidence upload (mock registration)

On `/evidence` (Officer only, assigned cases): pick a case, evidence type and description, then choose
or drag a real local file. The file is validated (extension allow-list per type, non-empty, max
100 MB), then:

1. Its SHA-256 is **genuinely calculated in the browser** with the Web Crypto API.
2. A new synthetic evidence ID is generated and a mock record is added to the in-memory store, along
   with a `REGISTERED` custody event. Lists and dashboard counts update.
3. The file is then discarded.

Not performed: no upload, encryption, IPFS pinning, blockchain transaction or permanent storage. New
records have **no CID** and **no transaction reference**, and are labelled "calculated locally in
browser · not blockchain-recorded". They are lost on page reload.

### Verification clarity

The verification page labels each result by source:

- **Synthetic demonstration result** — seed data; nothing was actually hashed or looked up.
- **Locally calculated file hash** — an Officer picks a file; its SHA-256 is compared with the mock
  record. Not backend-confirmed, not blockchain-verified.
- **Backend-confirmed verification** and **blockchain transaction references** — *not available yet*
  (pending Mathew and Aadi). Placeholder `TXN-…` values in seed data are labelled as non-real.

Verification can never change a recorded hash.

## Mock Data

All data in `src/mock/*.js` is synthetic and fictional (fake names, fabricated seed hashes/CIDs and `TXN-…` references, a placeholder AI summary).
Key shapes:

**Evidence** (`src/mock/evidence.js`):
```js
{
  id, case_id, filename, file_type, description, size,
  sha256, cid, uploaded_by, upload_timestamp,
  current_custodian, status  // VERIFIED | PENDING_VERIFICATION | UNDER_REVIEW | FLAGGED
}
```

**Custody event** (`src/mock/custody.js`):
```js
{
  id, evidence_id, event_type, actor, organization,
  timestamp, reason, status, transaction_id
}
```

**User** (`src/mock/users.js`, no passwords):
```js
{ id, name, email, role, organization, status }  // status: ACTIVE | INACTIVE
```

## Current Limitations

- **Nothing persists.** All mock data lives in memory (`src/mock/db.js`). A page reload resets every
  created user, case, evidence record, custody event, report, document and audit entry to the seed
  data. Only the sign-in session id survives a refresh (in `sessionStorage`).
- **Mock authentication and authorization** — see above; not secure.
- **No real file storage, encryption, IPFS, or blockchain.**
- **Seed hashes, CIDs, transaction references and AI text are synthetic.** Only SHA-256 values for
  files registered or checked locally in this session are genuinely calculated.
- Case "Documents" registered by a Clerk are metadata only. Draft reports are records, not documents.
- The audit log is session-only and is not tamper-evident.
- Organization management and access-policy editing are not implemented.

## Future FastAPI Integration

When Mathew's backend is ready, integration should only require:

1. Setting `VITE_API_BASE_URL` (see `src/api/client.js`) to the FastAPI base URL.
2. Replacing the mock-resolving implementation inside each `src/api/*.js` function with a real
   `fetch`/HTTP call, keeping the same function names and return shapes.
3. Replacing mock login in `src/api/auth.js` with a real authentication call.

No page or component code should need to change.

## Team / Dependencies

- **Mathew** — FastAPI backend and security: real authentication (replace `src/mock/demoAuth.js` and
  login/session in `src/api/auth.js`), server-side authorization of every action, user and case
  persistence, file ingestion/hash recording, backend-confirmed verification. Needs to confirm the
  permission matrix above (especially Clerk access) and the case-assignment model.
- **Aadi** — Hyperledger Fabric: chain-of-custody and hash-recording transactions, real transaction
  references, on-chain audit trail and chaincode access policies.
- **Jijo** — AI/NLP: replaces the placeholder analysis in `src/api/ai.js`.
- **Joe** — Frontend & DevOps (this project).

### API abstraction (current surface)

`src/api/`: `auth.js` (login, restoreSession, logout, getUsers, createUser, updateUser,
setUserStatus, getUserDirectory, getAuditLog), `cases.js`, `evidence.js`, `custody.js`,
`verification.js`, `reports.js`, `ai.js`, plus `session.js`/`guard.js` (mock session and
server-style authorization stand-ins). Each function is async and returns/throws like a REST client
would (`ApiError` with HTTP-like status codes).
