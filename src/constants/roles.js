// Shared role/user enums. Safe to import from UI code (no mock data here).
export const ROLES = {
  ADMIN: 'ADMIN',
  OFFICER: 'OFFICER',
  CLERK: 'CLERK',
  READER: 'READER',
}

export const ROLE_LABELS = {
  ADMIN: 'Administrator',
  OFFICER: 'Investigating Officer',
  CLERK: 'Forensic Clerk',
  READER: 'Judicial Reader',
}

export const USER_STATUS = { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE' }

export const ORGANIZATIONS = [
  'TRACE System Administration',
  'Cybercrime Investigation Unit',
  'Digital Forensic Laboratory',
  'Judicial Review Division',
]

// The chaincode and the backend name roles differently from this UI (see docs/ROLES.md). This is the
// ONE place that translates them, so renaming roles later is a one-line change. PROVISIONAL: it is
// the closest functional match, not an agreed decision — in particular `prosecutor` may accept
// custody on-chain while a UI READER can never hold custody.
export const BACKEND_ROLE_MAP = {
  investigator: ROLES.OFFICER,
  forensic: ROLES.CLERK,
  prosecutor: ROLES.READER,
  admin: ROLES.ADMIN,
}