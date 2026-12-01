// Which wire format the HTTP implementation (VITE_API_MODE=http) speaks.
//
//   contract (default) → docs/API_CONTRACT_V1.md — what the stub (npm run stub) implements.
//   fastapi            → the team backend (github.com/Aadi-Perumayan/TRACE, backend/backend) as it
//                        stands today: login by *username*, a bare user from GET /auth/me, FastAPI's
//                        `{"detail": …}` errors, chaincode role names, and no refresh cookie.
//
// This is a transitional switch. Once the team settles the open API questions
// (docs/NEXT_STEPS.md → "Questions that block the above") the contract and the backend converge and
// this file can go away.
const raw = (import.meta.env?.VITE_API_FLAVOR ?? 'contract').toString().trim().toLowerCase()

if (raw !== 'contract' && raw !== 'fastapi') {
  throw new Error(`VITE_API_FLAVOR must be "contract" or "fastapi" (got "${raw}")`)
}

export const API_FLAVOR = raw
export const isFastapi = raw === 'fastapi'
