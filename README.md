# P-Latte Gym

Full-stack gym membership management app:

- **Frontend** — React + TypeScript + Vite (`frontend/`), dev server on `http://localhost:5173`
- **Backend** — FastAPI + SQLAlchemy + Alembic + PostgreSQL (`backend/`), API on `http://localhost:8003` (dev) / `http://localhost:8000`
- **Legacy demo** — old Node/Express + SQLite app (`server.js`), optional, on `http://localhost:3000`

---

## Run for development

Requires Docker with Docker Compose (for the database), Python 3.12+ and Node 20+.

### 1. Start only the database

`docker-compose.dev.yml` runs **only** the PostgreSQL database — backend and
frontend run natively on your machine.

```bash
cp .env.dev.example .env.dev
docker compose -f docker-compose.dev.yml up -d
```

Postgres is exposed on `localhost:5434`.

### 2. Backend (FastAPI)

Set your database connection in `backend/.env` (or an environment variable):

```
DATABASE_URL=postgresql+psycopg2://gym:gym@localhost:5434/gym
SECRET_KEY=dev-secret-change-me
CORS_ORIGINS=http://localhost:5173
```

Then:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows (use `source .venv/bin/activate` on macOS/Linux)
pip install -r requirements.txt
alembic upgrade head              # create schema
python -m scripts.seed            # optional: seed demo data
uvicorn app.main:app --reload --port 8000
```

Backend runs on `http://localhost:8000` (docs at `http://localhost:8000/docs`).

### 3. Frontend (React + Vite)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

> Make sure `frontend/.env.development` points at the backend, e.g.:
> `VITE_API_BASE_URL=http://localhost:8000`

### 4. Telegram bot for leads (optional)

The bot asks new people a few questions in English or Khmer, and adds them to the **Leads** page.

1. In Telegram, open **@BotFather**, send `/newbot` and follow its steps.
2. Paste the token into `backend/.env` as `TELEGRAM_BOT_TOKEN=...`. Never commit it.
3. Restart the backend. The bot's link and QR code appear on the Leads page.

Run only one backend per bot: Telegram gives each message to a single program.

**On Vercel:** add `TELEGRAM_BOT_TOKEN` under Settings > Environment Variables (Production only), redeploy, then
press **Connect** on the Leads page. Use a different bot on your computer, because a connected bot only answers online.

### 5. Stop the database

```bash
docker compose -f docker-compose.dev.yml down
```

Add `-v` to also delete the database volume.

---

## Demo login (from `backend/scripts/seed.py`)

| Role | Username | Password |
| --- | --- | --- |
| Management (full access) | `manager` | `manager123` |

---

## Legacy demo (Node/Express + SQLite) — optional

Not part of the main app; kept for reference.

```bash
npm install
npm start
```

Open http://localhost:3000/index.html (database file `gym.db` is created in the project root).

---

## Useful commands

| Task | Command |
| --- | --- |
| Run migrations | `cd backend && alembic upgrade head` |
| Seed demo data | `cd backend && python -m scripts.seed` |
| Frontend build | `cd frontend && npm run build` |
| Frontend lint | `cd frontend && npm run lint` |

## Project structure

```
backend/            FastAPI app (routers, models, schemas, services, alembic migrations)
frontend/           React + TypeScript + Vite app
scripts/            misc helper scripts
migration/          SQLite -> Postgres migration helper
server.js, db.js    legacy Node/Express + SQLite demo
docker-compose*.yml Docker orchestration (dev / prod)
```
