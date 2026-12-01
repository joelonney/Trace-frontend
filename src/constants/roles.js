// Shared role/user enums. Safe to import from UI code (no mock data here).
//
// The roles are the CHAINCODE's roles (main.go `VerifyRole`) and the backend's `users.role` values,
// so the whole project speaks one vocabulary and no translation layer is needed. A judicial
// "reader" role was dropped: the chaincode has no read-only judicial role. See docs/ROLES.md.
export const ROLES = {
  ADMIN: 'admin',
  INVESTIGATOR: 'investigator',
  FORENSIC: 'forensic',
  PROSECUTOR: 'prosecutor',
}

export const ROLE_LABELS = {
  admin: 'Administrator',
  investigator: 'Investigator',
  forensic: 'Forensic Examiner',
  prosecutor: 'Prosecutor',
}

export const USER_STATUS = { ACTIVE: 'ACTIVE', INACTIVE: 'INACTIVE' }

export const ORGANIZATIONS = [
  'TRACE System Administration',
  'Cybercrime Investigation Unit',
  'Digital Forensic Laboratory',
  'Public Prosecution Office',
]

// A role string from an API, normalised to one of ROLES' values — or null if the app doesn't know it.
export const normalizeRole = (value) => {
  const role = String(value ?? '').trim().toLowerCase()
  return Object.values(ROLES).includes(role) ? role : null
}
