# Run the real backend and the frontend together (Windows / PowerShell)

Verified end to end on 2026-12-01: Docker Desktop 29.10 (WSL 2), Python 3.14, the team backend at `33d345f`.
Their own tests pass (6/6) and the frontend signs in as all four seeded users.

You need Docker Desktop **running**, Python 3.11+, and Node 20.19+/22.12+.

## 1. Start PostgreSQL

```powershell
cd backend\backend            # the team repo's FastAPI folder (path may differ on your machine)
$env:POSTGRES_USER = "trace"; $env:POSTGRES_DB = "trace"
$env:POSTGRES_PASSWORD = "<pick a throwaway local password>"
docker compose up -d postgres  # IPFS (the 'ipfs' service) isn't used by any endpoint yet
```

The first run downloads the image; if it dies with `unexpected EOF`, just run it again.

## 2. Set up Python and the database

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# IMPORTANT: use 127.0.0.1, not localhost (see "Windows gotcha" below)
$env:DATABASE_URL = "postgresql+psycopg://trace:<the same password>@127.0.0.1:5432/trace"
$env:JWT_SECRET_KEY = "<any long random string>"

alembic upgrade head
python scripts/seed_users.py   # creates investigator, forensic, prosecutor, admin
pytest -q                      # optional: their 6 tests
uvicorn app.main:app --reload  # http://127.0.0.1:8000/api/v1/health
```

(You can put these values in `backend\backend\.env` instead, as their `DEVELOPMENT.md` says — it is git-ignored.)

## 3. Start the frontend against it

In a second terminal, in the `frontend` folder:

```powershell
$env:VITE_API_MODE = "http"; $env:VITE_API_FLAVOR = "fastapi"; $env:VITE_API_BASE_URL = "/api/v1"
npm run dev                    # http://localhost:5173
```

Sign in with a seeded user — **username**, not email — password `<username>-dev-password`:

| Username | Role in the UI |
|---|---|
| `investigator` | Investigating Officer |
| `forensic` | Forensic Clerk |
| `prosecutor` | Judicial Reader |
| `admin` | Administrator |

Only login exists on the backend so far: every other page shows "Could not load … Not Found", and a reload
signs you out (no refresh endpoint yet).

## 4. Stop and clean up

`Ctrl+C` in both terminals, then in `backend\backend`: `docker compose down -v` (removes the database).

## Windows gotcha: `localhost` is slow, `127.0.0.1` is fast

With Docker Desktop on Windows, connecting to PostgreSQL via `localhost` took **~8 seconds per connection**
(Windows tries IPv6 `::1` first; Docker publishes only IPv4). Their test run looked frozen for that reason.
The backend's `.env.example` uses `localhost` — use `127.0.0.1` instead. (Suggest to Mathew: change the example.)

## Other things worth knowing

- The browser can't call the backend directly: it has **no CORS** (a preflight gets `405`). The Vite dev proxy
  (`VITE_API_BASE_URL=/api/v1`) avoids that.
- Extra JSON fields in the login body are accepted, so the frontend's body `{username, password}` is exact.
- Seeded passwords are fixed dev values in `scripts/seed_users.py` — local use only.
