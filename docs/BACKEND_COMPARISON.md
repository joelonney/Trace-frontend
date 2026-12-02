# Backend repo vs the frontend API contract

Read-only clone of <https://github.com/Aadi-Perumayan/TRACE>, kept at `../backend/` next to this repo
(its FastAPI app is in `../backend/backend/`). Nothing from it has been run — this is a read of the
code and docs. Compared against [`API_CONTRACT_V1.md`](./API_CONTRACT_V1.md) and the frontend.

- **Update 2026-12-01** (backend at `33d345f`) is below and supersedes §1 where they differ.
- §1–§6 describe the **2026-11-24** review (backend at `a488e88`); they still apply unless the
  update says otherwise.

## Update 2026-12-02 — the team repo moved on

The team repo is now at `a632793` (4 commits since the review below). **New:** a Go **Fabric Gateway proxy**
(`gateway-proxy/`) — a small HTTP sidecar between the FastAPI backend and the Fabric test network, with
`POST /evaluate` (read) and `POST /submit` (write), protected by a shared `X-Internal-Secret`, using **one Fabric identity
per user** (`<user_id>@org1.example.com`; the chaincode's certificate attributes stay authoritative for RBAC). It is for
the backend only — **not** for the browser. It also adds a **pull request template** (`.github/pull_request_template.md`),
so changes are expected to arrive as pull requests. This answers two of our open questions (see §3 items 4 and 7).
**Unchanged:** the chaincode (`main.go`) — so the custodian-identity issue, `RejectCustody` and block numbers are still
open — and the FastAPI app still only has `health`, `login` and `me`.
## Update 2026-12-01 — the backend now has code

Mathew merged three PRs (#4–#6, 2026-11-30 → 12-01). `main.go` (the chaincode) is **unchanged** since
24 Nov.

### What exists now
| Piece | State |
|---|---|
| FastAPI app (`backend/app/`) | ✅ `GET /api/v1/health`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`. Nothing else. |
| Database | ✅ **PostgreSQL 16** (SQLAlchemy 2 + Alembic, migration `0001_create_users_table`). Answers contract **D2**. |
| Users | ✅ `id` (int), `username`, `password_hash` (Argon2id via `pwdlib`), `did` (nullable, for future DID login), `role`, `is_active`, `created_at`. |
| Auth | ✅ JWT (HS256, 60 min), `Authorization: Bearer`. **No** refresh token/cookie, **no** logout, **no** self-registration. Dev users from `scripts/seed_users.py` (one per role). |
| Roles | ✅ The **chaincode names**: `investigator`, `forensic`, `prosecutor`, `admin` (lowercase). |
| Infra | `docker-compose.yml` runs PostgreSQL + IPFS (kubo). **No Dockerfile for the API itself.** |
| Mock switches | `USE_MOCK_IPFS`, `USE_MOCK_FABRIC`, `USE_MOCK_AI` (all default `true`) — same idea as our stub's mock ledger. |
| Tests | auth, health, user model (need a running PostgreSQL). |
| Not started | users CRUD, cases, evidence, files/storage, custody, transfers, verification, reports, audit, ledger status, AI, CORS, refresh. |

### Gaps against the contract (login is the only overlap)
| Contract / frontend expects | Backend does today |
|---|---|
| Login with **`email`** + password | **`username`** + password |
| Login returns `{access_token, token_type:"Bearer", expires_in, user, permissions}` + `HttpOnly` refresh cookie | Returns `{access_token, token_type:"bearer"}` only |
| `GET /auth/me` → `{user, permissions}` | Bare user: `{id:int, username, did, role, is_active, created_at}` |
| User has `name`, `email`, `organization`, `status` (`ACTIVE`/`INACTIVE`), UUID `id` | No name/email/organization; `is_active` boolean; integer id |
| Roles (was `ADMIN`/`OFFICER`/`CLERK`/`READER`) | `admin`/`investigator`/`forensic`/`prosecutor` — **now the same in the frontend** (2026-12-01) |
| `/auth/refresh`, `/auth/logout` | Missing |
| Errors `{error:{code,message,details}}` | FastAPI default `{"detail": …}` (422: `{"detail":[{loc,msg,type}]}`) |
| CORS for the browser | No CORS middleware |

### What would happen if the UI were pointed at it today
1. **Login fails**: the UI sends `email`; the backend expects `username` (→ 422).
2. Even then the UI would crash on `data.user` (not in the response) and show **no name/organization**.
3. The role `investigator` is not a UI role, so **every permission check fails** → empty app.
4. Error messages would be generic ("Request failed (401)") because the UI only reads `error`.
5. The browser would block every request (**no CORS**).
6. A page reload would sign you out (**no refresh**). Every non-auth page would 404.

### Verified for real (2026-12-01)
The backend was actually run (PostgreSQL via their compose, Python 3.14, `alembic upgrade head`, seed users)
— see `RUN_REAL_BACKEND.md`. Their 6 tests pass. The real responses are exactly what this document predicted:
`login` → `{access_token, token_type:"bearer"}`; `me` → `{id (int), username, did, role, is_active, created_at}`;
errors are `{"detail": …}` (422 is a list of `{type, loc, msg, input}`); unbuilt endpoints return `404 {"detail":"Not Found"}`;
a CORS preflight gets `405` (no CORS). The frontend (`VITE_API_FLAVOR=fastapi`, through the Vite proxy) signs in
as `investigator`, `forensic`, `prosecutor` and `admin` and shows the right role for each. Extra login fields are
ignored, and there is no `/auth/logout` or `/auth/refresh`.

**Windows finding:** with Docker Desktop, `DATABASE_URL=…@localhost…` made every database connection take
~8 s (IPv6 `::1` is tried first and Docker publishes IPv4 only), so their test suite looked frozen.
`127.0.0.1` takes 0.03 s. Their `.env.example` uses `localhost`.

### New open question from their docs
`ARCHITECTURE.md`: *"`UploadEvidence` currently accepts only one `fileHash`, while the backend planning
documents propose separate plaintext/ciphertext hashes and a CID."* That changes what the evidence
screen shows (one hash vs two + a CID) and revives the **client-side AES** question. Needs a decision.

### Still unanswered (no commits touch them)
The chaincode custodian-identity issue, `RejectCustody`, block numbers, and the role-mapping question
for Aadi (§3 and §6 below).

## 1. What actually exists

| Piece | State |
|---|---|
| **Fabric chaincode** (Go, `main.go`, `fabric-contract-api-go v1.2.2`) | ✅ Real and substantial. Per `context(new).md`: v4.0 deployed as `trace` on `mychannel` of Fabric `test-network` (Aadi's Ubuntu WSL2 + Docker Desktop), endorsed by Org1 **and** Org2. |
| **FastAPI backend** | ❌ **No code in the repo.** `backend/` holds only docs. `DEVELOPMENT.md` tells you to run `uvicorn app.main:app` and install `requirements.txt`, but neither `app/` nor `requirements.txt` nor `.env.example` is committed. The scaffold described in `API.md` may exist only on someone's machine. |
| Database, Alembic, auth, storage, AI | ❌ Not started (docs only). |
| Their `README.md` | Cut off mid-setup (ends at `cp .env.example .env`, a file that isn't there). |

So there is **nothing to run the frontend against yet**. The contract stub (`npm run stub`) remains the
integration target.

## 2. Chaincode functions → contract endpoints

| Chaincode function | Maps to | Notes |
|---|---|---|
| `UploadEvidence(id, fileHash, uploader, timestamp)` | `POST /cases/{id}/evidence` (ledger step) | `fileHash` is not validated as 64-hex SHA-256. |
| `OfferCustody(id, currentOwner, pendingOwner)` | `POST /evidence/{id}/transfers` | Sets `TRANSFER_PENDING`. |
| `AcceptCustody(id, receivingOwner)` | `POST /transfers/{id}/accept` | Back to `IN_CUSTODY`. |
| *(none)* | `POST /transfers/{id}/reject` | **Missing.** No way to reject/cancel an offer on-chain (evidence stays `TRANSFER_PENDING` forever). |
| `GetEvidenceHistory(id)` | `GET /evidence/{id}/ledger` | Returns `txId` + `timestamp` per state write. **No block number** (contract has `block`). |
| `ReadEvidence(id)` | verification (compare `fileHash` with the re-hashed file) | Fine. |
| `AddForensicReport(id, report)` | reports | One overwritable string on the evidence record; the contract models reports as separate DRAFT/FINAL resources in the database. Decide whether chaincode stores only a report **hash**. |
| *(none)* | `GET /transfers?status=PENDING&direction=incoming` | **No on-chain query/index.** The backend database must track pending transfers. |
| *(none)* | `INTEGRITY_VERIFIED`, `ACCESSED`, `DOWNLOADED` events | Not recordable on-chain today. Keep them in the database/audit log, or add a generic `RecordEvent`. |

Good news: the chaincode is a **two-step offer → accept handshake**, which is exactly what the contract
recommends in decision **D5**. The stub already supports it (`STUB_TRANSFER_MODE=two-step`).

## 3. Mismatches that need a team decision

1. **[decided 2026-12-01 — see `docs/ROLES.md`] Roles.** The frontend now uses the chaincode's roles and functions (`investigator`, `forensic`, `prosecutor`, `admin`); the judicial reader was dropped. Offering custody is limited to the current custodian, a forensic examiner may offer and verify, a prosecutor may accept custody, and an admin cannot hold custody — all as the chaincode allows. Nothing is needed from Aadi or Mathew.
2. **[open — chaincode unchanged since 24 Nov] Identity is caller-supplied, not taken from the certificate.** `OfferCustody` and
   `AcceptCustody` compare `currentOwner` / `receivingOwner` — plain string **arguments** — with the
   stored custodian (`main.go:95-147`). The caller's real identity (`ctx.GetClientIdentity().GetID()`)
   is never compared. Any `investigator`-role identity can offer custody *as* the current custodian,
   and any allowed role can accept *as* the pending custodian. `uploader` and `timestamp` are also
   caller-supplied (the ledger's own transaction timestamp is more trustworthy). This undermines the
   chain-of-custody guarantee and is worth fixing before integration. *(Observation from reading the
   code; Aadi should confirm.)*
3. **[open] What string is a "custodian"?** The contract uses app user UUIDs. Decide whether chaincode
   stores the app user UUID or the Fabric enrollment id, and who maps between them.
4. **[answered 2026-12-02: one Fabric identity per user] Which Fabric identity does the backend sign with?** One per app user, or one service identity per
   role? This decides how `role=` certificate attributes (and the manual NodeOU `config.yaml` copy
   step in `context(new).md`) are handled.
5. **[answered 2026-12-01: PostgreSQL ✅] Database: PostgreSQL or SQLite?** Their own docs disagree: `ARCHITECTURE.md` and `agents.md` say
   PostgreSQL + SQLAlchemy + Alembic (matches contract **D2**); `README.md` and the context files say
   SQLite. Pick one and record it.
6. **[leaning IPFS — kubo is in their compose, "not used by current endpoints"] Evidence storage: MinIO vs IPFS** is still open in their docs (contract **D3** recommends MinIO).
   Client-side AES-256 (README "Application Layer") also conflicts with server-side hashing and AI —
   contract proposes deferring it.
7. **[answered 2026-12-02: a Go HTTP sidecar, `gateway-proxy/`] Python ↔ Fabric.** The chaincode is Go. To my knowledge the Fabric Gateway client libraries are
   officially provided for Go, Node.js and Java, and `fabric-sdk-py` is a community project — worth
   verifying before committing. The study plan already lists "fabric-sdk-py vs a small Node bridge" as
   an early decision; it is still open.

## 4. Smaller API-shape notes (for when Mathew's code lands)

- ✅ **Trailing slashes.** Fixed: their routes have none (`/api/v1/auth/login`). `API.md` documented `/api/v1/users/`; the contract and our client use
  `/users`. FastAPI redirects (307) between the two, which breaks cross-origin `POST`s from the
  browser. Define routes **without** a trailing slash (or disable slash redirects).
- ❌ **User model.** Still differs: the backend takes `{username, password}`; contract takes
  `{name, email, role, organization, temporary_password}` and logs in by **email**.
- Base URL `http://localhost:8000` + `/api/v1/...` already matches our default
  `VITE_API_BASE_URL`. ✅
- JWT auth is planned (matches **D4**). ✅
- ❌ CORS: still missing in the backend. **Worked around on our side** with the Vite dev proxy (`VITE_API_BASE_URL=/api/v1`); the nginx/compose equivalent is task #14. CORS must allow the frontend origin (`http://localhost:5173` in dev, `:3000` in Docker).

## 5. Impact on the frontend (new work)

- ✅ **Two-step transfers need new UI — done** (Incoming transfers page, pending state, dashboard tile). Original note: Today "Transfer Custody" changes the custodian immediately. With
  the chaincode's offer → accept flow, the recipient needs an inbox with **Accept** (and **Reject**,
  once the chaincode has it), the evidence page needs a "transfer pending" state, and the dashboard tile
  becomes "Pending custody transfers". Added to the task list.
- [ ] Show **"Ledger: mock"** vs **"Fabric test-network"** from `GET /ledger/status` (planned; plan step I-5).
- ✅ Keep the stub as the contract reference until the backend's first real endpoints exist (it is, and the `fastapi` flavor covers what exists).

## 6. Questions to send

Status as of 2026-12-01. I have **not confirmed these were sent**; the repo shows what was answered by
code. `[x]` answered, `[~]` partly, `[ ]` open.

**To Aadi (chaincode)** — `main.go` has not changed since 24 Nov, so none of these is answered in code.
- [ ] 1. Can `OfferCustody`/`AcceptCustody` derive the caller from the client certificate instead of
   trusting `currentOwner`/`receivingOwner`, and use the transaction timestamp? **(raise first)**
- [ ] 2. Can you add `RejectCustody` (and a way to cancel an offer)?
- [ ] 3. Can history entries include the block number, and can `fileHash` be validated as 64-hex?
- [x] 4. Roles — settled on our side (`docs/ROLES.md`): the frontend adopted the chaincode roles and functions and dropped the judicial reader, so nothing is needed from Aadi. (Optional later: a read-only `judge` role if courts need access.)
- [ ] 5. Is there any on-chain way to list evidence with a pending transfer, or does the backend track it?
- [ ] 6. One `fileHash`, or plaintext + ciphertext hashes + CID? (raised by their own `ARCHITECTURE.md`)

**To Mathew (backend)**
- [x] 1. Is the FastAPI scaffold on a branch or a laptop? — **pushed** (PRs #4–#6, 2026-11-30/12-01).
- [x] 2a. PostgreSQL or SQLite? — **PostgreSQL**.
- [~] 2b. MinIO or IPFS? — IPFS (kubo) is in their compose, not used yet; unconfirmed.
- [x] 3. Python SDK vs a Node bridge, and which identity signs? — **answered 2026-12-02**: a Go HTTP sidecar (`gateway-proxy/`) between FastAPI and Fabric, with one Fabric identity per user (`<user_id>@org1.example.com`).
- [~] 4. Follow `API_CONTRACT_V1.md`? — trailing slashes ✅ and JWT ✅; but `username` not email, int ids,
   no `name`/`organization`, `{detail}` errors, no CORS, no refresh. Open items are in
   `docs/NEXT_STEPS.md` → "Questions that block the above". The frontend now tolerates what exists
   (`VITE_API_FLAVOR=fastapi`), so none of them blocks login testing.
- [ ] 5. Add a `Dockerfile` for the API (or accept ours as a PR).
- [ ] 6. Change `DATABASE_URL` in `.env.example` from `localhost` to `127.0.0.1` (8 s per connection on Windows + Docker Desktop).