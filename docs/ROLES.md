# Roles — what the frontend has vs what the chaincode/backend has

Compared on **2026-12-01** from `src/utils/permissions.js` (frontend) and `main.go` + `backend/app/db/models.py`
(team repo, commit `33d345f`). The chaincode is the source of truth for what is allowed *on-chain*.

## 1. The two role sets

| Frontend (what we built) | Chaincode / backend (what the others built) |
|---|---|
| `ADMIN` — "Administrator" | `admin` |
| `OFFICER` — "Investigating Officer" | `investigator` |
| `CLERK` — "Forensic Clerk" | `forensic` |
| `READER` — "Judicial Reader" | `prosecutor` |
| — | — *(no read-only judicial role exists)* |

The chaincode reads the role from the caller's certificate (`role=` attribute); the backend stores the
same lowercase names in `users.role`. Renaming them means re-enrolling Fabric identities and a database
migration. Renaming ours is a few lines of constants.

## 2. What each side lets a role do

Chaincode (enforced on-chain by `VerifyRole` in `main.go`):

| Function | investigator | forensic | prosecutor | admin |
|---|:-:|:-:|:-:|:-:|
| `UploadEvidence` (register a hash) | ✔ | – | – | – |
| `OfferCustody` (start a transfer) | ✔ | ✔ | – | – |
| `AcceptCustody` (receive evidence) | ✔ | ✔ | ✔ | – |
| `AddForensicReport` | – | ✔ | – | – |
| `ReadEvidence`, `GetEvidenceHistory` | ✔ | ✔ | ✔ | ✔ |

Frontend (`ROLE_PERMISSIONS`):

| Capability | ADMIN | OFFICER | CLERK | READER |
|---|:-:|:-:|:-:|:-:|
| View cases / evidence / custody / verification / reports | all | assigned | assigned | assigned |
| Create / update cases | – | ✔ | – | – |
| Register case documents | – | – | ✔ | – |
| Upload evidence | – | ✔ | – | – |
| Offer a custody transfer | – | ✔ | – | – |
| Be a custody recipient (accept) | ✔ | ✔ | ✔ | – |
| Run verification | – | ✔ | – | – |
| Create draft reports | – | ✔ | ✔ | – |
| View AI analysis | – | ✔ | – | – |
| Manage users / view audit log | ✔ | – | – | – |

## 3. Do they match?

| Pair | Verdict | The differences |
|---|---|---|
| `OFFICER` ↔ `investigator` | ✅ **Match** | Upload, offer, accept and read are identical. |
| `ADMIN` ↔ `admin` | ⚠️ **Almost** | The UI lets ADMIN *receive* custody; on-chain `admin` cannot `AcceptCustody`. Everything else (read-only on evidence) matches. |
| `CLERK` ↔ `forensic` | ⚠️ **Mostly** | Both accept custody; both write reports (CLERK drafts reports in the UI, `forensic` is the only role that can write the on-chain report). **`forensic` can *offer* custody; CLERK cannot.** |
| `READER` ↔ `prosecutor` | ❌ **Differ** | `prosecutor` can **accept custody**; READER can never hold custody. Both are read-only otherwise. |
| `READER` (judicial) | ❌ **No equivalent** | The chaincode has no read-only judicial role. `prosecutor` is a *party* to the case, not a neutral reviewer. |

Functions that are off-chain only (case create/update, case documents, user management, audit log) never
reach the chaincode, so the chaincode has no opinion on them — the backend decides.

## 4. Recommendation

**Principle: one vocabulary across the project, and it should be the chaincode's.** Those names are baked
into certificates and the database; ours are not.

1. **Frontend adopts the chaincode names** (`investigator`, `forensic`, `prosecutor`, `admin`; labels can stay
   friendly, e.g. "Investigating Officer"). Until then `BACKEND_ROLE_MAP` in `src/constants/roles.js` is the
   one bridge.
2. **Fix the frontend's *functions* to match what the chain allows** (these are the sensible versions for
   the project's purpose):

   | Role | Change |
   |---|---|
   | `investigator` | none |
   | `forensic` | **add** offer-custody (a lab hands evidence on) and run-verification (integrity checks are the lab's job); keep documents, accept, reports |
   | `prosecutor` | **make it a real role**: read + **accept custody** (receives evidence for trial); no upload/offer/reports |
   | `admin` | **remove** "can hold custody" (the chain rejects it); users + audit + read-only oversight |

3. **Ask Aadi for one small addition:** a read-only **judicial** role (e.g. `judge`) — add it to the allowed
   lists of `ReadEvidence` and `GetEvidenceHistory`, add the value to the backend enum with an Alembic
   migration, and add a seed user. The project's own target users include courts, and today the only way to
   give a judge read access is to make them a `prosecutor` or `admin`. **If the team doesn't want a fifth role,
   drop the judicial reader from the UI** and keep four.

So: **mostly change the frontend, and ask for one addition on the chaincode/backend side.** Do not add or
remove roles on the backend just to mirror our old names.

## 5. Proposed final set (for the team to confirm)

| Role | Who | May | May not |
|---|---|---|---|
| `investigator` | Police / cybercrime officer | create & update cases, upload evidence, offer & accept custody, run verification, draft reports, see AI analysis | manage users |
| `forensic` | Forensic lab examiner | register case documents, **offer** & accept custody, run verification, write forensic reports | upload evidence, create cases |
| `prosecutor` | Prosecution | read, **accept** custody | upload, offer custody, write reports |
| `judge` *(new, optional)* | Court / judicial reviewer | read-only (cases, evidence, custody history, verification, reports) | everything else |
| `admin` | System administrator | manage users, read audit log, read-only oversight | touch evidence, hold custody |

## 6. Work, once the team agrees

| Where | Change | Effort |
|---|---|---|
| Frontend | rename role constants/labels, update the permission matrix, mock users, the stub, tests, README matrix | 3–4 h |
| Backend | add `judge` to `UserRole` + Alembic migration + seed user | 30 min |
| Chaincode | add `judge` to the two read functions' allowed roles; redeploy | 30 min + redeploy |

## 7. Status

- [x] Comparison written (this file).
- [x] Provisional bridge in code: `BACKEND_ROLE_MAP` (`investigator→OFFICER`, `forensic→CLERK`, `prosecutor→READER`,
      `admin→ADMIN`), used by the `fastapi` API flavor; unknown roles are refused with a clear message.
- [ ] Team decision on the final role set (§5), especially `prosecutor` and the optional `judge`.
- [ ] Frontend rename + matrix changes (§4.2, §6).
- [ ] Backend/chaincode additions (§4.3, §6).
