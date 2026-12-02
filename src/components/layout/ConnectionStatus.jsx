import { useEffect, useState } from 'react'
import { useMock } from '../../api/mode'
import { isFastapi } from '../../api/flavor'
import { http } from '../../api/http'

// Shows where the data comes from, and in API modes whether the server answers `GET /health`
// (both the contract stub and the team's FastAPI backend provide it). Re-checked every 30 s.
const CHECK_EVERY_MS = 30_000

const describe = (health) => {
  if (String(health?.version ?? '').startsWith('stub')) return 'Connected: contract stub (all screens)'
  if (isFastapi) return 'Connected: team backend (sign-in only so far)'
  return 'Connected: API server'
}

export const ConnectionStatus = () => {
  // null = checking, otherwise { ok, label }
  const [state, setState] = useState(null)

  useEffect(() => {
    if (useMock) return undefined
    let cancelled = false
    const check = async () => {
      try {
        const health = await http.get('/health')
        if (!cancelled) setState({ ok: true, label: describe(health) })
      } catch {
        if (!cancelled) setState({ ok: false, label: 'Backend unreachable — is it running?' })
      }
    }
    check()
    const timer = setInterval(check, CHECK_EVERY_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  let dot = 'bg-status-warning'
  let label = 'Demo data — no backend connected'
  if (!useMock) {
    if (state === null) label = 'Checking the backend…'
    else {
      dot = state.ok ? 'bg-status-success' : 'bg-status-danger'
      label = state.label
    }
  }

  return (
    <div className="flex items-center gap-2 px-5 py-4 border-t border-slate-100 text-[11px] text-slate-500" role="status">
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
      {label}
    </div>
  )
}
