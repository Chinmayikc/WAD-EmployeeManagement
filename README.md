# Employee Management System

This project is a React/Vite employee-management UI backed by a small Node.js HTTP API. The API persists its data in Supabase when `SUPABASE_URL` and the server-only `SUPABASE_SECRET_KEY` are configured. Without those variables it falls back to `server/data.json` (ignored by Git) for local development.

## Run locally

Install dependencies once:

```bash
npm install
```

Copy `.env.example` to `.env` and fill in the Supabase secret key before starting the backend. Never expose that key through a `VITE_` variable or commit it.

Start the API in one terminal:

```bash
npm run dev:backend
```

Start Vite in another terminal:

```bash
npm run dev
```

The included `vercel.json` deploys the Vite frontend and exposes the Node API through `/api`. Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to the Vercel project environment before production deployment.

The Vite dev server proxies `/api` to `http://localhost:4000`. The seeded account is `admin@orbitpeople.com` / `demo123`.

## Backend resources

- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- Employee profile CRUD: `/api/employees` and `/api/employees/:id`
- Department CRUD: `/api/departments` and `/api/departments/:id`
- Attendance reads and writes: `/api/attendance`, `/api/attendance/:id`, and `/api/employees/:id/attendance`
- Employment history reads and writes: `/api/employees/:id/employment-history` (also accepted as `/api/employees/:id/employment-records`) and `/api/employment-records/:id`
- Notifications: `/api/notifications`, `/api/notifications/:id`, `/api/notifications/read-all`
- Health check: `GET /api/health`

All resources except login and health require the bearer token returned by login. Employee deletion removes related attendance/history records and clears manager/department-head references. Employee updates automatically record department transfers and salary revisions. The Supabase migration enables RLS on all employee-management tables and grants access only to the server `service_role`.

Set `PORT`, `CORS_ORIGIN`, or `EMPLOYEE_DATA_FILE` to configure the API for another environment.
