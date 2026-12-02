# Roles — decided and implemented

**Decision (2026-12-01): the frontend follows the chaincode's roles and functions.** The judicial "reader" role is
dropped. The roles below are the chaincode's (`main.go` `VerifyRole`), the backend's `users.role` values and the
frontend's, so there is one vocabulary and no translation layer.

This file keeps the comparison that led to the decision (what the frontend had before vs. what the chaincode allows)
and records what changed.

## 1. The roles

| Role (wire value) | Label in the UI | Who | May (on-chain and in the app) | May not |
|---|---|---|---|---|
| `investigator` | Investigator | Police / cybercrime officer | create & update cases, **upload** evidence, **offer** and **accept** custody, run verification, draft reports, see AI analysis | manage users |
| `forensic` | Forensic Examiner | Lab examiner | register case documents, **offer** and **accept** custody, **run verification**, prepare reports | upload evidence, create cases |
| `prosecutor` | Prosecutor | Prosecution | read everything assigned, **accept** custody (receives evidence for trial) | upload, offer custody, run verification, write reports |
| `admin` | Administrator | System administrator | manage users, read the audit log, read-only oversight of all cases and evidence | touch evidence, **hold or offer custody** |

Two rules apply to everyone:
- **Only the current custodian can offer evidence on** (the chaincode's `OfferCustody` compares the custodian), not the case's
  lead investigator and not an admin.
- **Only investigators, forensic examiners and prosecutors can receive custody** (`AcceptCustody`); an admin cannot.

## 2. What the chaincode allows (the source of truth)

| Function | investigator | forensic | prosecutor | admin |
|---|:-:|:-:|:-:|:-:|
| `UploadEvidence` | ✔ | – | – | – |
| `OfferCustody` | ✔ | ✔ | – | – |
| `AcceptCustody` | ✔ | ✔ | ✔ | – |
| `AddForensicReport` | – | ✔ | – | – |
| `ReadEvidence`, `GetEvidenceHistory` | ✔ | ✔ | ✔ | ✔ |

Things the chain never sees — cases, case documents, users, the audit log, and running a verification (a read plus a
hash comparison) — are decided by the backend and the app.

## 3. What changed in the frontend

Before, the frontend had `ADMIN`, `OFFICER`, `CLERK`, `READER`. They now are:

| Before | After | Functional change |
|---|---|---|
| `OFFICER` | `investigator` | none (full match) |
| `CLERK` | `forensic` | **gains** offering custody and running verification (the chaincode lets `forensic` offer custody) |
| `READER` (judicial) | **dropped** → the seeded persona is now a `prosecutor` | a prosecutor **gains** receiving custody (`AcceptCustody`); stays read-only otherwise |
| `ADMIN` | `admin` | **loses** "can hold custody" (the chain rejects an admin accepting) |

Other consequences:
- Demo accounts were renamed to match: `investigator@trace.local`, `forensic@trace.local`, `prosecutor@trace.local`
  (and `admin@trace.local`); the organisation "Judicial Review Division" became "Public Prosecution Office".
- The mock API, the contract stub and the Transfer button now require the **current custodian** to offer evidence.
- `BACKEND_ROLE_MAP` (the provisional bridge used for the `fastapi` flavor) is **gone**: backend roles are used as they are;
  an unknown role (e.g. `judge`) is refused at login with a clear message.
- Role values on the wire are lowercase. The API contract (`API_CONTRACT_V1.md` §2) was updated to match.

## 4. Why these choices

- **The role strings live in Fabric certificates and the database enum** — renaming them means re-enrolling identities and a
  migration. Renaming ours was a few constants. So the frontend adapts, not the backend.
- **A judicial reader was dropped** rather than asking the chaincode for a fifth role: the team's chaincode and backend have four
  roles and no neutral read-only court role. If courts need access later, the clean way is a read-only `judge` role added to
  `ReadEvidence`/`GetEvidenceHistory` in the chaincode, the backend enum (with an Alembic migration) and a seed user —
  roughly an hour of work on their side plus a redeploy. Not needed now.

## 5. Status

- [x] Comparison written.
- [x] Decision: follow the chaincode roles; drop the judicial reader; align functions to the chaincode/backend.
- [x] Frontend: roles, labels, permission matrix, mock users, demo logins, mock API, stub, README, API contract, tests renamed and updated.
- [x] Verified: automated checks (61 / 70 / 120 / 26), the mock-mode browser regression (51/51), a role-by-role browser check
      (20/20), the contract stub in two-step mode (18/18) and the team-backend flavor against a fake shaped like the real one (17/17).
- [ ] Not re-run after this change: the real backend (its responses and roles didn't change; only the UI labels did).
- [ ] Aadi / Mathew to confirm they are happy with the final set above (nothing is needed from them to make it work).
