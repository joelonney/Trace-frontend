// Checks the "fastapi" flavor against a FAKE backend that answers exactly the way the team's code
// does (read from backend/backend/app: LoginRequest{username,password} → {access_token,
// token_type:"bearer"}; /auth/me → UserRead; FastAPI `{detail}` errors; everything else 404).
// This is NOT the real backend (that needs PostgreSQL), but on 2026-12-01 the real backend was run and
// answered exactly like this fake (docs/RUN_REAL_BACKEND.md). It proves the frontend handles those shapes.
//
// Run:  node scripts/backend-compat-check.mjs .      (also part of `npm run check`)
process.env.VITE_API_MODE = 'http'
process.env.VITE_API_FLAVOR = 'fastapi'
process.env.VITE_API_BASE_URL = 'http://backend.test/api/v1'
import { createServer } from 'vite'

const root = process.argv[2]
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })

let pass = 0
let fail = 0
const ok = (cond, label) => {
  if (cond) pass += 1
  else fail += 1
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`)
}
const eq = (a, b, label) => ok(JSON.stringify(a) === JSON.stringify(b), `${label}${JSON.stringify(a) === JSON.stringify(b) ? '' : `  (got ${JSON.stringify(a)})`}`)
const rejects = async (fn) => {
  try {
    await fn()
    return null
  } catch (err) {
    return err
  }
}

// ---- the fake backend
const calls = []
let lastLoginBody = null
const USERS = {
  investigator: { id: 2, password: 'investigator-dev-password', role: 'investigator' },
  forensic: { id: 3, password: 'forensic-dev-password', role: 'forensic' },
  prosecutor: { id: 4, password: 'prosecutor-dev-password', role: 'prosecutor' },
  admin: { id: 5, password: 'admin-dev-password', role: 'admin' },
  judge: { id: 6, password: 'judge-dev-password', role: 'judge' }, // a role this UI doesn't know
}
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
globalThis.fetch = async (url, init = {}) => {
  const path = new URL(url).pathname.replace('/api/v1', '')
  calls.push(`${init.method ?? 'GET'} ${path}`)
  const auth = init.headers?.Authorization ?? ''
  if (path === '/health') return json(200, { status: 'ok' })
  if (path === '/auth/login' && init.method === 'POST') {
    const body = JSON.parse(init.body)
    lastLoginBody = body
    const missing = ['username', 'password'].filter((k) => typeof body[k] !== 'string')
    if (missing.length) {
      return json(422, { detail: missing.map((k) => ({ type: 'missing', loc: ['body', k], msg: 'Field required', input: body })) })
    }
    const rec = USERS[body.username]
    if (!rec || rec.password !== body.password) return json(401, { detail: 'Incorrect username or password' })
    return json(200, { access_token: `tok-${body.username}`, token_type: 'bearer' })
  }
  if (path === '/auth/me') {
    const m = /^Bearer tok-(.+)$/.exec(auth)
    if (!m) return json(401, { detail: 'Invalid or expired token' })
    const rec = USERS[m[1]]
    return json(200, { id: rec.id, username: m[1], did: null, role: rec.role, is_active: true, created_at: '2026-12-01T10:00:00Z' })
  }
  if (path === '/secure') return json(401, { detail: 'Invalid or expired token' })
  return json(404, { detail: 'Not Found' })
}

try {
  const authApi = await server.ssrLoadModule('/src/api/auth.js')
  const { http, createHttp } = await server.ssrLoadModule('/src/api/http.js')
  const flavor = await server.ssrLoadModule('/src/api/flavor.js')
  const roles = await server.ssrLoadModule('/src/constants/roles.js')
  const A = await server.ssrLoadModule('/src/api/adapters.js')

  console.log('--- flavor + roles')
  ok(flavor.isFastapi === true && flavor.API_FLAVOR === 'fastapi', 'VITE_API_FLAVOR=fastapi selects the fastapi flavor')
  eq(Object.values(roles.ROLES).sort(), ['admin', 'forensic', 'investigator', 'prosecutor'], 'the roles ARE the chaincode/backend roles (no translation table)')
  eq([roles.normalizeRole(' Investigator '), roles.normalizeRole('JUDGE'), roles.normalizeRole(null)], ['investigator', null, null], 'normalizeRole is case-insensitive and rejects unknown roles')

  console.log('--- login (username, then GET /auth/me)')
  const seen = {}
  for (const name of ['investigator', 'forensic', 'prosecutor', 'admin']) {
    const user = await authApi.login(name, USERS[name].password)
    seen[name] = user.role
    if (name === 'investigator') {
      eq([user.name, user.username, user.organization, user.status, user.id, user.permissions], ['investigator', 'investigator', null, 'ACTIVE', '2', []], 'user falls back to username for the name; no organization; integer id becomes a string')
    }
  }
  eq(seen, { investigator: 'investigator', forensic: 'forensic', prosecutor: 'prosecutor', admin: 'admin' }, 'each seeded backend user logs in with the same role in the UI')
  eq(Object.keys(lastLoginBody).sort(), ['password', 'username'], 'login body is exactly {username, password} (no email)')
  ok(calls.includes('POST /auth/login') && calls.includes('GET /auth/me'), 'login = POST /auth/login then GET /auth/me')
  eq(http.getAccessToken(), 'tok-admin', 'access token is kept in memory after login')

  console.log('--- errors in FastAPI format')
  const bad = await rejects(() => authApi.login('investigator', 'wrong'))
  ok(bad?.status === 401 && bad.message === 'Incorrect username or password', 'wrong password → 401 with the backend\'s own message')
  eq(http.getAccessToken(), 'tok-admin', 'a failed login does not clobber an existing session token')
  const unprocessable = await rejects(() => http.post('/auth/login', { username: 'x' }))
  ok(unprocessable?.status === 422 && unprocessable.code === 'VALIDATION_ERROR' && unprocessable.message === 'Some fields are invalid.', '422 {detail:[…]} becomes a validation ApiError')
  eq(unprocessable?.details, [{ field: 'password', message: 'Field required' }], '422 details carry the field name and message')
  const e404 = await rejects(() => http.get('/cases'))
  ok(e404?.status === 404 && e404.message === 'Not Found', 'an endpoint the backend lacks fails with a clear 404 (pages show it instead of spinning)')

  console.log('--- unsupported role')
  const judge = await rejects(() => authApi.login('judge', USERS.judge.password))
  ok(judge?.status === 403 && judge.code === 'UNSUPPORTED_ROLE' && /"judge"/.test(judge.message), 'a role the UI does not know is refused with a clear message')
  eq(http.getAccessToken(), null, '…and its token is discarded')

  console.log('--- no refresh endpoint')
  await authApi.login('investigator', USERS.investigator.password)
  const before = calls.length
  const unauth = await rejects(() => http.get('/secure'))
  ok(unauth?.status === 401, '401 on a protected route surfaces as an ApiError')
  ok(!calls.slice(before).includes('POST /auth/refresh'), 'the client does not try POST /auth/refresh (the backend has none)')
  eq(await authApi.restoreSessionAsync(), null, 'restoreSessionAsync resolves to null (reload = sign in again)')
  eq(authApi.restoreSession(), null, 'restoreSession is null')

  console.log('--- logout and unavailable features')
  await authApi.login('admin', USERS.admin.password)
  const beforeLogout = calls.length
  await authApi.logout()
  eq(calls.length, beforeLogout, 'logout makes no network call (the backend has no /auth/logout)')
  eq(http.getAccessToken(), null, 'logout clears the token')
  const noUsers = await rejects(() => authApi.getUsers())
  ok(noUsers?.status === 501 && noUsers.code === 'NOT_IMPLEMENTED', 'user management reports "not available on the backend yet"')
  eq(await authApi.getUserDirectory(), {}, 'the user directory is empty rather than failing')

  console.log('--- adapters and relative base URL')
  const u = A.toBackendUser({ id: 9, username: 'zed', role: 'ADMIN', is_active: false })
  ok(u.role === 'admin' && u.status === 'INACTIVE' && u.name === 'zed', 'role matching is case-insensitive; is_active=false → INACTIVE')
  eq(A.toBackendUser({ id: 1, username: 'x', role: 'nope' }).role, null, 'an unknown backend role maps to null')
  globalThis.location = { origin: 'http://localhost:5173' }
  let requested = null
  const rel = createHttp({ baseUrl: '/api/v1', fetchImpl: async (url) => { requested = url; return json(200, { status: 'ok' }) } })
  await rel.get('/health', { page: 2 })
  eq(requested, 'http://localhost:5173/api/v1/health?page=2', 'a relative base URL (dev proxy / same origin) resolves against the page origin')
} finally {
  await server.close()
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
