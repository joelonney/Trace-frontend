# TRACE frontend — next steps (Joe)

Ranked easiest → hardest. Status key: `[ ]` to do · `[~]` partly done · `[x]` done.

| # | Status | Task | Effort | Depends on |
|---|---|---|---|---|
| 1 | [x] | Check Custody and Reports pages (and every other page) for console errors; tick the last checklist item | 5 min | nothing |
| 2 | [x] | Add a `Dockerfile` (Node build, then nginx), `.dockerignore`, and an nginx SPA config. **Built and tested 2026-12-01**: 74 MB image, non-root, healthy, SPA fallback and cache headers verified, app works in a browser on port 3000 | 1–2 h | nothing |
| 3 | [x] | Add `docker-compose.yml` with the frontend service and placeholders for backend and Fabric. **Run and verified 2026-12-01** (`docker compose up --build`, healthy, then `down`) | 1 h | #2 |
| 4 | [x] | Clone the team's backend repo into `backend/` (next to `frontend/`) and compare its API with `docs/API_CONTRACT_V1.md`. **Done, re-done 2026-12-01 against the new code** — see `docs/BACKEND_COMPARISON.md` | 1–2 h | friends' repo |
| 5 | [x] | Fix the 6 lint warnings by moving data loading into a small `useAsyncState` hook. **Done** — `npm run lint` is now 0 warnings, and the `no-undef` rule is enabled (it would have caught a missing-import bug found during this work) | 2–3 h | nothing |
| 6 | [x] | Build the contract stub server (plan step I-2) so `VITE_API_MODE=http` can be tested without the real backend. **Done** — see `stub/README.md`; `npm run stub`, `npm run check:stub` (118 assertions) | 4–6 h | nothing |
| 7 | [x] | Fix the UI/contract mismatches found by running the real UI against the stub (all six fixed — see below). Verified in a real browser against the stub, and mock mode re-verified (50/50 browser checks, 26 pages × 4 roles clean) | 3–4 h | #6 ✔ |
| 8 | [ ] | Wire auth, users and cases to the real FastAPI (plan steps I-3, I-4). **Only auth exists in the backend so far** (login, me, health); see #13 and #16 | 1–2 days | Mathew's backend (users/cases endpoints) |
| 9 | [ ] | Wire evidence upload/download, custody, verification, ledger banner and polling (plan steps I-4 to I-6) | 2–4 days | backend + Aadi's chaincode |
| 10 | [ ] | Stretch goals: DID login and client-side AES-256 encryption | 1+ week | backend |

## Findings from running the real UI against the stub (all fixed in task #7)

Tested 2026-11-24 in a real browser, `VITE_API_MODE=http` → stub. Login, cases, evidence, upload,
custody transfer, verification, reports, user management and audit all work end to end. What's
wrong or misleading in http mode:

1. **UUIDs are shown to users.** Tables, headers and breadcrumbs show `id` (e.g.
   `b6df8190-b6d0-…`) where `display_id` (`TRC-2026-0114`) should be shown. Links must keep using `id`.
2. **Hidden resource → wrong page.** The API returns `404` for a case/evidence the user can't see
   (contract §2.3). Pages only treat `403` as "denied", so a Reader sees "could not be found"
   instead of the Access denied page. Treat `403` and `404` the same ("not available to you").
3. **Mock wording appears in http mode.** On backend evidence the UI still says "SYNTHETIC DEMO
   VALUE" for the hash, "None — file was not stored anywhere" for storage, "Evidence registered
   (mock environment)" after upload, and "Run mock verification" on the verification page. It
   should say "Calculated by backend", show the storage reference, "Ledger pending/recorded/mock",
   and "Run backend verification".
4. **Temporary-password rule.** The UI accepts 8 characters; the contract (D4) requires 12. The
   server's `422` shows only the generic "Some fields are invalid" — field-level `details` aren't
   mapped onto the form fields.
5. **Session restore.** Reloading in http mode signs you out (`restoreSession` is a stub until
   plan step I-3 wires `/auth/refresh` + `/auth/me` into `AuthContext`).
6. **Dashboard tile.** "Pending Access Requests" should become "Pending custody transfers"
   (`GET /transfers?status=PENDING&direction=incoming`, decision D5).
7. **Two-step transfer UI (from `docs/BACKEND_COMPARISON.md`).** The chaincode is offer → accept, so
   the UI needs a recipient inbox with Accept/Reject, a "transfer pending" state on the evidence page,
   and the dashboard tile above. Once the team confirms D5, make `two-step` the stub default.

## After the backend's 2026-12-01 update

The backend now has FastAPI + PostgreSQL + JWT login (see the "Update 2026-12-01" section of
`docs/BACKEND_COMPARISON.md`). Only `health`, `login` and `me` exist, so just **login** can be
integrated for real. Ranked easiest → hardest:

| # | Status | Task | Effort | Depends on |
|---|---|---|---|---|
| 11 | [x] | Rename the folders to `frontend/` and `backend/` and update paths in docs/compose. **Done 2026-12-01** (the backend clone now sits at `backend/`, so its app is `backend/backend/`) | 15 min | — |
| 12 | [x] | **Docker Desktop + WSL 2 installed and working 2026-12-01** (`docker run hello-world` OK; our frontend image built and ran — see #2/#3). The backend's PostgreSQL was started from their compose file and used for #16 (IPFS skipped — no endpoint uses it yet) | 1 h | — |
| 13 | [x] | **Done 2026-12-01** (`VITE_API_FLAVOR=fastapi`; `npm run check:backend`, 25 assertions; UI verified in a browser against a fake shaped like their code — **not** against the real backend yet, that is #16). Make the HTTP auth layer accept the real backend's login: `username` login then `GET /auth/me`; fall back to `username` when there is no `name`/`organization`; use the chaincode roles as they are (this started as a provisional mapping table, removed when the roles were aligned — see #20); read FastAPI's `{"detail": …}` error format. Keep the contract path working. Add tests | 2–3 h | role mapping confirmed by Aadi |
| 14 | [~] | **Vite proxy done and verified** (`VITE_API_BASE_URL=/api/v1`); the nginx proxy and the compose `backend` service are still to do (they need Docker). Same-origin dev setup so CORS isn't needed: Vite dev proxy `/api` → `127.0.0.1:8000`, and an `nginx` `/api/` proxy in the Docker image + a `backend` service in `docker-compose.yml` | 1–2 h | #12 |
| 15 | [ ] | Offer a `backend/backend/Dockerfile` (and an API service in compose) to the TRACE repo as a PR — the backend has none (DevOps) | 1–2 h | Mathew agrees |
| 16 | [x] | **Done 2026-12-01 against the REAL backend** (`33d345f`): PostgreSQL via their compose, `alembic upgrade head`, seed users, their 6 tests pass, `uvicorn`, then the UI signed in as all four seeded users in a real browser through the Vite proxy (16/16 checks). The real responses matched the fake the frontend was tested against. Steps: `docs/RUN_REAL_BACKEND.md`. Findings: `localhost` is ~8 s/connection on Windows (use `127.0.0.1`); no CORS (preflight → 405) | 1–2 h | #12, #13, #14 |
| 17 | [ ] | Update the API contract to **v1.1** with the team's answers (username vs email, roles, refresh cookie, user fields, hash/CID fields) and make the stub follow it | 2 h | team answers |
| 18 | [ ] | Decide where the frontend lives: its own repo (today) or `frontend/` inside the TRACE repo (the backend repo already has a `backend/` folder). If merged, move it by PR with history | 1 h + discussion | team |
| 19 | [x] | **Decided 2026-12-01:** follow the chaincode roles, drop the judicial reader, align the functions with what the chaincode/backend allow (`docs/ROLES.md`) | 30 min | — |
| 20 | [x] | **Done 2026-12-01:** roles renamed to `admin`/`investigator`/`forensic`/`prosecutor` everywhere; permission matrix, mock users and demo logins, mock API, stub, tests, README and API contract updated; only the current custodian can offer custody. Verified: checks 61/70/120/26, browser regression 51/51, role-by-role check 20/20, stub two-step 18/18, team-backend flavor 17/17 | 3–4 h | #19 |
| 21 | [ ] | Open the PR that adds `frontend/` to the TRACE repo. **Prepared 2026-12-02** on the latest team `main` (`a632793`): branch `feat/frontend` = our full history under `frontend/` (121 files) plus a 13-line quick start in the root README; no conflicts; a fresh `npm ci` + lint + build + all four check suites + `npm audit` pass inside the merged tree; a push dry run succeeded (the account appears to have write access). Waiting on the go-ahead to push the branch and open the PR (the team's PR template applies) | 30 min | #18 decided, push access |

### Questions that block the above (send to Aadi and Mathew)
Not confirmed as sent. `[x]` settled on our side, `[~]` partly, `[ ]` open.
1. [ ] **Login by `username` or `email`?** The backend uses `username`. Easiest for everyone: the contract adopts `username`. *(Frontend works with `username` today via `VITE_API_FLAVOR=fastapi`, so this no longer blocks testing.)*
2. [ ] **Refresh cookie / `POST /auth/refresh`?** Without it a reload signs you out and tokens last 60 min.
3. [ ] **User profile fields:** will users get `name` and `organization` (the UI shows both in the header)? *(The UI falls back to the username meanwhile.)*
4. [x] **Roles:** the frontend adopted the chaincode roles and functions and dropped the judicial reader (`docs/ROLES.md`) — nothing needed from the backend team.
5. [x] **Errors:** the frontend now reads both the contract's `{error:{…}}` and FastAPI's `{detail}`, so nothing is needed from the backend.
6. [~] **CORS vs same-origin proxy:** the Vite dev proxy is done (#14); the backend still has no CORS, which only matters if the browser calls it directly.
7. [ ] **One `fileHash` or plaintext + ciphertext hashes + CID?** Decides the evidence screen and whether client-side AES is back.
8. [ ] Still open from before: the chaincode custodian-identity issue (**raise first**), `RejectCustody`, block numbers.
## Suggested order

Done so far: **1 → 7, 11, 12, 13, 16** (login against the real backend works) and the dev-proxy half of 14. Also done: **19** and **20** (roles now follow the chaincode) and `npm audit fix` (2026-12-02: 0 known vulnerabilities, lockfile only; all checks and the browser regression re-run green). Next: send the questions above. **8**, **9**, **17**
wait on those answers and on Mathew's next endpoints; **21** (merge into the TRACE repo) needs **18** decided
and push access.
## Related docs

- `docs/MANUAL_TEST_CHECKLIST.md` — browser test checklist (all items passed 2026-11-24; §6–§7 cover API mode)
- `docs/ROLES.md` — the role decision (frontend follows the chaincode) and what changed
- `docs/BACKEND_COMPARISON.md` — what the team backend has vs our contract, with tracked questions
- `docs/API_CONTRACT_V1.md` — API contract the backend must follow
- `docs/INTEGRATION_PLAN.md` — step-by-step plan for switching from mock to real backend (I-0 … I-7)
