# EVOLVE

Habit tracking web app that recommends weekly improvements so you can evolve your routines.

## Stack

- **Web:** React, TypeScript, Tailwind CSS (Vite)
- **API:** NestJS
- **DB:** PostgreSQL + Prisma

## Quick start

### 1. Start Postgres

**Option A — Docker:**

```bash
docker compose up -d
```

Default URL: `postgresql://evolve:evolve@localhost:5432/evolve?schema=public`

**Option B — Local Postgres (no Docker):**

```bash
# one-time init (already done if .pgdata exists)
initdb -D .pgdata --username=evolve --pwfile=<(echo evolve) --auth=md5
pg_ctl -D .pgdata -o "-p 5433" -l .pgdata/logfile start
PGPASSWORD=evolve createdb -h 127.0.0.1 -p 5433 -U evolve evolve
```

Then set `DATABASE_URL` in `apps/api/.env` to port `5433`.

Update `apps/api/.env` `DATABASE_URL` to match your instance.
### 2. Install & migrate

```bash
npm install
cd apps/api && npx prisma generate && npx prisma db push
```

### 3. Run

```bash
# from repo root
npm run dev:api
npm run dev:web
```

- Web: http://localhost:5173  
- API: http://localhost:3001/api  

