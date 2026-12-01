// DEMO-ONLY credential check for the local mock environment.
//
// This is NOT secure authentication. The salted SHA-256 digests below exist only so the mock user
// records do not carry plaintext passwords; anyone reading this source can still guess them, and a
// fast unsalted-per-user digest is not a password hash. Delete this file when the FastAPI
// authentication endpoint replaces src/api/auth.js.
const PREFIX = 'trace-demo-only'

const toHex = (buffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')

const digest = async (userId, password) => {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure crypto is unavailable in this browser context (use localhost or HTTPS).')
  }
  const bytes = new TextEncoder().encode(`${PREFIX}:${userId}:${password}`)
  return toHex(await globalThis.crypto.subtle.digest('SHA-256', bytes))
}

// userId -> digest. Created users are added at runtime (in memory only).
const digests = new Map([
  ['USR-001', '9c4188c566e4c98c76ba1295c984b19f0b12c68cddb7669bff2fd70e2ea23574'],
  ['USR-002', '769ab4a7584cc150e8271ab7d702d7c9d86a4bbdba0367105e84fdb9e7fd34aa'],
  ['USR-003', '016a2411e4231a503aa16d103887899b05f287d00ce2b405d04998dde93f3f9d'],
  ['USR-004', 'bf9072d93bce0ef1625043d28a587241624a98c133c2fd2ef7431afcfebfbb39'],
])

export const checkDemoPassword = async (userId, password) => {
  const candidate = await digest(userId ?? 'unknown', password)
  const expected = digests.get(userId)
  return Boolean(expected) && expected === candidate
}

export const registerDemoPassword = async (userId, password) => {
  digests.set(userId, await digest(userId, password))
}

export const DEMO_LOGIN_HINTS = [
  { role: 'admin', email: 'admin@trace.local', password: 'Admin@123' },
  { role: 'investigator', email: 'investigator@trace.local', password: 'Investigator@123' },
  { role: 'forensic', email: 'forensic@trace.local', password: 'Forensic@123' },
  { role: 'prosecutor', email: 'prosecutor@trace.local', password: 'Prosecutor@123' },
]
